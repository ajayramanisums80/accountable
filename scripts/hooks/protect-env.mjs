// The coding agent's guard for files it must not open (a Claude Code PreToolUse
// hook, set up in .claude/settings.json):
// - .env and .env.*, this computer's own keys, apart from .env.example;
// - *.pem and *.key, private keys;
// - data/accountable.db, the person's own data. data/e2e.db is the tests' own.
// .gitignore keeps the same files out of git. The hook blocks:
// - the file tools reading, editing or writing one of them;
// - shell commands that read or write one: a redirection to or from it, or
//   any program given it, other than a few that only look at its name;
// - copying, moving, searching or deleting the whole data folder.
// Commands that only name a file, such as ls .env or ls data, are allowed.
// It guards against mistakes; it isn't a sandbox (SEC-AGT-02).
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "../install-if-needed.mjs";

const WHY = {
  env:
    "which holds this computer's own keys (.env and .env.*, apart from .env.example). " +
    "The coding agent doesn't open it; the person edits .env by hand.",
  key: "which is a private key (*.pem and *.key). The coding agent doesn't open it; the person handles keys.",
  database:
    "where the app keeps the person's own data. The coding agent doesn't open it. " +
    "Use test data instead, or ask the person to run the query and paste the result.",
};

export function blockedMessage(file) {
  return `Blocked: this would read or write ${file}, ${WHY[kindOf(file) ?? "database"]} (scripts/hooks/protect-env.mjs)`;
}

// The file tools, and which of their inputs names a file.
const FILE_TOOLS = {
  Read: ["file_path"],
  Edit: ["file_path"],
  MultiEdit: ["file_path"],
  Write: ["file_path"],
  NotebookEdit: ["notebook_path"],
  Grep: ["path", "glob"],
};

// Programs that only look at a file's name or whether it exists.
const NAME_ONLY = new Set([
  "ls",
  "test",
  "[",
  "[[",
  "stat",
  "echo",
  "printf",
  "realpath",
  "readlink",
  "dirname",
  "basename",
]);
const GIT_NAME_ONLY = new Set(["status", "ls-files", "check-ignore"]);
const FIND_ACTIONS = new Set(["-exec", "-execdir", "-ok", "-okdir", "-delete", "-fprint", "-fprintf", "-fls"]);
const WRAPPERS = new Set(["sudo", "command", "builtin", "exec", "nohup", "time", "nice", "env"]);
const SHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh"]);
const GREPS = new Set(["grep", "egrep", "fgrep", "rg"]);
// Their first argument is a filter, such as .items.key, and not a file.
const FILTERS = new Set(["jq", "yq"]);
// Programs that take a whole folder.
const FOLDER_PROGRAMS = new Set([...GREPS, "rm", "cp", "mv", "rsync", "ditto", "tar", "zip", "find"]);

function baseName(path) {
  return path.replace(/\\/g, "/").replace(/\/+$/, "").split("/").pop() ?? "";
}

// The names are compared in lower case, since .ENV opens .env on a Mac or
// Windows.
export function isEnvName(name) {
  const lower = name.toLowerCase();
  return lower === ".env" || (lower.startsWith(".env.") && lower !== ".env.example");
}

function isKeyName(name) {
  return /\.(pem|key)$/i.test(name);
}

// The database, and the files SQLite keeps beside it, such as -wal.
function isDatabaseName(name) {
  return /^accountable\.db(-\w+)?$/i.test(name);
}

// A shell glob in a file name, such as .en* or .env.?, as a regular expression.
function globToRegExp(glob) {
  const body = glob
    .replace(/[.+^${}()|\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/\?/g, ".");
  return new RegExp(`^${body}$`, "i");
}

// Whether a word is the path of an env file, or a glob that could match one.
// A glob matches a dotfile only when its name starts with a dot.
export function isEnvPath(word) {
  const name = baseName(word);
  if (isEnvName(name)) return true;
  if (!/[*?[]/.test(name) || !name.startsWith(".")) return false;
  try {
    const pattern = globToRegExp(name);
    return [".env", ".env.local"].some((candidate) => pattern.test(candidate));
  } catch {
    return true;
  }
}

// Whether a word is the database's path, or a glob that could match it. A glob
// counts in the data folder, or when it names .db files, so dist/* is left alone.
function isDatabasePath(word) {
  const name = baseName(word);
  if (isDatabaseName(name)) return true;
  if (!/[*?[]/.test(name)) return false;
  const folder = baseName(word.replace(/\\/g, "/").split("/").slice(0, -1).join("/"));
  if (folder !== "data" && !name.includes(".db")) return false;
  try {
    return globToRegExp(name).test("accountable.db");
  } catch {
    return true;
  }
}

function isDataFolder(word) {
  return resolve(ROOT, word) === join(ROOT, "data");
}

// What a path holds that the agent must not open, or null.
export function kindOf(path) {
  if (isEnvPath(path)) return "env";
  if (isKeyName(baseName(path))) return "key";
  return isDatabasePath(path) ? "database" : null;
}

// The protected file a piece of text mentions, such as inline code in node -e,
// or null. In code, s.key is a property, so a key file counts only in quotes.
export function protectedFileIn(text) {
  const mentions = text.matchAll(/(?:^|[^\w.])(\.env(?:\.[\w.-]+)?)(?![\w-])/gi);
  for (const [, name] of mentions) if (isEnvName(name)) return name;
  const database = /(?:^|[^\w.-])(accountable\.db(?:-\w+)?)(?![\w.])/i.exec(text);
  if (database) return database[1];
  const isCode = /[\s()'"`;]/.test(text);
  if (!isCode) return kindOf(text) ? text : null;
  const quotedKey = /(["'`])([^"'`\s]+\.(?:pem|key))\1/i.exec(text);
  return quotedKey ? quotedKey[2] : null;
}

// Splits a command line into words, redirections and separators, the way a
// shell would for this purpose: quotes are removed, and $( ), backticks,
// pipes, ; and && start a new command.
export function tokenize(command) {
  const state = { command, tokens: [], word: null };
  for (let i = 0; i < command.length; i += 1) i = readChar(state, i);
  endWord(state);
  return state.tokens;
}

function endWord(state) {
  if (state.word !== null) state.tokens.push({ word: state.word });
  state.word = null;
}

function append(state, text) {
  state.word = (state.word ?? "") + text;
}

function readQuoted(command, i, quote) {
  let text = "";
  let j = i + 1;
  for (; j < command.length && command[j] !== quote; j += 1) {
    if (quote === '"' && command[j] === "\\" && j + 1 < command.length) j += 1;
    text += command[j];
  }
  return { text, end: j };
}

// Reads one character, quoted part or operator at i, and returns the index of
// the last character it used.
function readChar(state, i) {
  const { command } = state;
  const ch = command[i];
  if (ch === "'" || ch === '"') {
    const { text, end } = readQuoted(command, i, ch);
    append(state, text);
    return end;
  }
  if (ch === "\\" && i + 1 < command.length) {
    append(state, command[i + 1]);
    return i + 1;
  }
  if (/\s/.test(ch) && ch !== "\n") {
    endWord(state);
    return i;
  }
  return readOperator(state, i);
}

function readOperator(state, i) {
  const { command } = state;
  const ch = command[i];
  const redirect = /^(&>>?|>>|>\||>&|>|<<<|<<-?|<>|<&|<)/.exec(command.slice(i));
  if (redirect && (ch !== "&" || command[i + 1] === ">")) {
    // A file descriptor, such as the 2 in 2>.env, belongs to the redirection.
    if (/^\d+$/.test(state.word ?? "")) state.word = null;
    endWord(state);
    state.tokens.push({ redirect: redirect[0] });
    return i + redirect[0].length - 1;
  }
  if ("\n;&|()`".includes(ch) || (ch === "$" && command[i + 1] === "(")) {
    endWord(state);
    state.tokens.push({ separator: true });
    return ch === "$" ? i + 1 : i;
  }
  append(state, ch);
  return i;
}

// Groups the tokens into simple commands: { words, redirects }.
export function simpleCommands(tokens) {
  const commands = [];
  let current = { words: [], redirects: [] };
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.separator) {
      commands.push(current);
      current = { words: [], redirects: [] };
    } else if (token.redirect) {
      const target = tokens[i + 1]?.word;
      if (target !== undefined) i += 1;
      current.redirects.push({ op: token.redirect, target: target ?? "" });
    } else {
      current.words.push(token.word);
    }
  }
  commands.push(current);
  return commands.filter((c) => c.words.length || c.redirects.length);
}

// The protected file a redirection reads or writes, or null. Here-documents,
// here-strings and descriptor copies such as 2>&1 don't name a file.
function redirectedFile({ op, target }) {
  if (op.startsWith("<<") || op.endsWith("&")) return null;
  return kindOf(target) ? target : null;
}

// The program and its arguments, after variable settings and wrappers such as
// sudo or env.
function programAndArgs(words) {
  let i = 0;
  while (i < words.length && (/^\w+=/.test(words[i]) || WRAPPERS.has(words[i]) || words[i].startsWith("-"))) i += 1;
  return { program: baseName(words[i] ?? ""), args: words.slice(i + 1) };
}

// grep's first argument is the pattern, unless -e or -f gives it, so ".env" in
// grep .env .gitignore is text to find, not a file.
function grepFiles(args) {
  if (args.some((a) => /^(-[a-zA-Z]*[ef]|--regexp|--file)/.test(a))) return args;
  const patternAt = args.findIndex((a) => !a.startsWith("-"));
  return args.filter((_, i) => i !== patternAt);
}

function onlyLooksAtNames(program, args) {
  if (NAME_ONLY.has(program)) return true;
  if (program === "git") return GIT_NAME_ONLY.has(args.find((a) => !a.startsWith("-")) ?? "");
  if (program === "find") return !args.some((a) => FIND_ACTIONS.has(a));
  return false;
}

// The arguments that can be files, for the program they're given to.
function fileArgs(program, args) {
  if (GREPS.has(program)) return grepFiles(args);
  if (!FILTERS.has(program)) return args;
  const filterAt = args.findIndex((a) => !a.startsWith("-"));
  return args.filter((_, i) => i !== filterAt);
}

// The code a shell or eval runs, so it can be checked as a command too.
function innerCommand(program, args) {
  if (program === "eval") return args.join(" ");
  if (!SHELLS.has(program)) return null;
  const flag = args.findIndex((a) => /^-[a-zA-Z]*c[a-zA-Z]*$/.test(a));
  return flag >= 0 ? (args[flag + 1] ?? "") : null;
}

function checkSimpleCommand({ words, redirects }, depth) {
  for (const redirect of redirects) {
    const file = redirectedFile(redirect);
    if (file) return file;
  }
  const { program, args } = programAndArgs(words);
  const inner = innerCommand(program, args);
  if (inner !== null) return depth < 3 ? protectedFileTouchedBy(inner, depth + 1) : protectedFileIn(inner);
  if (onlyLooksAtNames(program, args)) return null;
  const files = fileArgs(program, args);
  for (const arg of files) {
    const file = protectedFileIn(arg);
    if (file) return file;
  }
  return (FOLDER_PROGRAMS.has(program) && files.find(isDataFolder)) || null;
}

// The protected file a shell command reads or writes, or null if it touches none.
export function protectedFileTouchedBy(command, depth = 0) {
  for (const simple of simpleCommands(tokenize(command))) {
    const file = checkSimpleCommand(simple, depth);
    if (file) return file;
  }
  return null;
}

// The protected file a tool call would read or write, or null.
export function protectedFileForTool(toolName, toolInput = {}) {
  if (toolName === "Bash") return protectedFileTouchedBy(String(toolInput.command ?? ""));
  for (const field of FILE_TOOLS[toolName] ?? []) {
    const value = toolInput[field];
    if (typeof value !== "string") continue;
    if (field === "glob" ? protectedFileIn(value) : kindOf(value)) return value;
    if (field === "path" && isDataFolder(value)) return value;
  }
  return null;
}

// The hook's answer: a denial for Claude Code, or null to let the call go on.
export function decide(input) {
  const file = protectedFileForTool(input?.tool_name, input?.tool_input);
  if (!file) return null;
  return {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: blockedMessage(file),
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    // Not a tool call this hook understands, so there's nothing to block.
  }
  const answer = decide(input);
  if (answer) process.stdout.write(JSON.stringify(answer));
  process.exit(0);
}

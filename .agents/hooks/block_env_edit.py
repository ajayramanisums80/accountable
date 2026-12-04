"""PreToolUse hook that blocks any agent edit to a `.env` file."""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path
from typing import Any

PATH_TOOL_NAMES = {
    "write_file",
    "edit_file",
    "write_to_file",
    "replace_file_content",
    "multi_replace_file_content",
    "create_file",
    "delete_file",
    "patch_file",
}

SHELL_TOOL_NAMES = {"run_command", "execute_command", "bash", "shell"}

PATH_ARG_KEYS = (
    "Path",
    "path",
    "TargetFile",
    "targetFile",
    "file_path",
    "FilePath",
    "target_file",
)

CMD_ARG_KEYS = ("CommandLine", "commandLine", "command", "cmd")

# Matches `.env` as a standalone path/filename token (not `.env.example`, etc.).
ENV_TOKEN_RE = re.compile(r"""(?:^|[\s"'=><;|&(])(?:\./|[^\s"'=><;|&]*/)?\.env(?:$|[\s"'&;|)])""")

# Matches shell redirection or mutating file commands/interpreters.
MUTATING_SHELL_RE = re.compile(
    r"""(?:>>?|<<?\s*[^\n]*>>?|\b(?:tee|cp|mv|rm|touch|truncate|dd|install|ln|chmod|chown|patch|sed|ed|vi|vim|nano|python(?:3(?:\.\d+)?)?|node|ruby|perl|awk|sh|bash|zsh)\b)"""
)

GIT_READONLY_OR_META_RE = re.compile(
    r"""^\s*git\s+(?:status|diff|log|show|commit|add|tag|branch)\b"""
)


def is_env_file_path(raw_path: str, cwd: str | None = None) -> bool:
    """Return True if *raw_path* normalizes or resolves to a `.env` file."""
    if not raw_path:
        return False
    normalized = os.path.normpath(raw_path.replace("\\", "/"))
    if Path(normalized).name == ".env":
        return True
    base = Path(cwd) if cwd else Path.cwd()
    candidate = Path(raw_path)
    if not candidate.is_absolute():
        candidate = base / candidate
    try:
        return candidate.resolve(strict=False).name == ".env"
    except OSError:
        return False


def collect_paths(args: dict[str, Any]) -> list[str]:
    """Extract candidate file path strings from a tool's argument dict."""
    paths: list[str] = []
    for key in PATH_ARG_KEYS:
        val = args.get(key)
        if isinstance(val, str):
            paths.append(val)
    return paths


def shell_edits_env(command: str) -> bool:
    """Return True if *command* appears to create, modify, or delete `.env`."""
    if not command or GIT_READONLY_OR_META_RE.match(command):
        return False
    return bool(ENV_TOKEN_RE.search(command) and MUTATING_SHELL_RE.search(command))


def evaluate_hook(payload: dict[str, Any]) -> dict[str, str]:
    """Evaluate a PreToolUse JSON payload and return a hook decision."""
    tool_call = payload.get("toolCall")
    if not isinstance(tool_call, dict):
        return {"decision": "ask"}
    name = str(tool_call.get("name", "")).lower()
    args = tool_call.get("args")
    if not isinstance(args, dict):
        return {"decision": "ask"}
    cwd = payload.get("cwd") if isinstance(payload.get("cwd"), str) else None

    if name in PATH_TOOL_NAMES:
        for raw_path in collect_paths(args):
            if is_env_file_path(raw_path, cwd=cwd):
                return {
                    "decision": "deny",
                    "reason": "Blocked edit to .env: edits to .env files are prohibited.",
                }

    if name in SHELL_TOOL_NAMES:
        for key in CMD_ARG_KEYS:
            cmd = args.get(key)
            if isinstance(cmd, str) and shell_edits_env(cmd):
                return {
                    "decision": "deny",
                    "reason": "Blocked shell edit to .env: modifying .env files is prohibited.",
                }

    return {"decision": "ask"}


def main() -> int:
    """Read hook input from stdin and print the JSON decision to stdout."""
    try:
        payload = json.load(sys.stdin)
    except json.JSONDecodeError:
        print(json.dumps({"decision": "ask"}))
        return 0
    if not isinstance(payload, dict):
        print(json.dumps({"decision": "ask"}))
        return 0
    print(json.dumps(evaluate_hook(payload)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

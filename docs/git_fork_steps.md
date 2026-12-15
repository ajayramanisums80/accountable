# Git steps: push a branch to your fork and run CI

How to get a branch onto your own fork on GitHub, where CI runs. First used on 2026-12-15 to push `harness`.

You don't fork a branch. A fork is a copy of the whole repo, and you push your local branches into it. Two remotes are involved:

| Remote | Whose repo | What you do with it |
|---|---|---|
| `origin` | The course's: `https://github.com/ed-donner/accountable.git` | Fetch only. Never push. |
| `fork` | Yours: `https://github.com/ajayramanisums80/accountable.git` | Push your branches. CI runs here. |

## Set up, once for each computer

1. **Fork the repo** on GitHub, with the **Fork** button on the course's repo. Skip this if you already have the fork.

2. **Add the fork as a remote,** from the project folder:
   ```bash
   git remote add fork https://github.com/ajayramanisums80/accountable.git
   git remote -v
   ```

3. **Block accidental pushes to the course's repo.** You can still fetch from it.
   ```bash
   git remote set-url --push origin no-push
   ```

4. **Allow Actions on the fork.** On GitHub, open the fork's **Settings > Actions > General** and choose **Allow all actions and reusable workflows**. If the **Actions** tab shows a button to enable workflows, select it.

5. **Check what will become public.** A fork of a public repo is public. That includes every file you commit, and the name and email address on each commit. To see the address git uses:
   ```bash
   git config user.email
   ```
   To keep your address private, use the no-reply address from GitHub's **Settings > Emails** before you commit. Changing commits you've already made means rewriting them, so do it before the first push.

## Push a branch, each time

1. **Run the checks first.** It's quicker than finding a failure on GitHub.
   ```bash
   npm run check
   ```

2. **Commit.** Read the list of files before you commit. The pre-commit hook runs for a few seconds.
   ```bash
   git add .
   git status
   git commit -m "Say what changed"
   ```

3. **Push.** The first time for each branch:
   ```bash
   git push -u fork <branch>
   ```
   `-u` links the branch to your fork, so after that `git push` is enough.

4. **Watch the runs** in the fork's **Actions** tab. There are two, "CI" and "Security scans", and each run's title starts with that name. **All workflows** in the list on the left shows both; choosing one there hides the other. If "Security scans" says it's disabled, select **Enable workflow**. GitHub switches scheduled workflows off in forks.

5. **Read CodeQL's findings** in the fork's **Security** tab, under **Code scanning**. Filter by your branch, because it shows the default branch first.

Ignore GitHub's offer to open a pull request. Merges happen on your computer.

To run CI again without changing anything:
```bash
git commit --allow-empty -m "Run CI"
git push
```

## Run what CI runs, without pushing

This makes a temporary copy of the repo, with your uncommitted changes, installs from the lock files as CI does, runs the steps in CI's order, and deletes the copy. It stops at the first step that fails. It takes about two minutes.

```bash
(
  D=$(mktemp -d) &&
  git clone -q . "$D" &&
  git ls-files -co --exclude-standard -z | rsync -a --from0 --files-from=- ./ "$D"/ &&
  cd "$D" &&
  npm run check:secrets-history && npm run check:secrets-folder &&
  CI=true npm run check &&
  UV_LOCKED=1 npm run audit
  code=$?; rm -rf "$D"; exit $code
)
```

It doesn't cover CodeQL, Linux, or the workflow files themselves. Only a push tests those.

## Delete a branch you no longer need

On your computer, then on the fork:
```bash
git branch -D <branch>
git push fork --delete <branch>
```
`-D` deletes the branch even if it was never merged, so check its name first.

## If the push is refused

| Message | Cause | Fix |
|---|---|---|
| `refusing to allow ... to create or update workflow ... without workflow scope` | Your saved GitHub token can't change workflow files | Create a token with the `repo` and `workflow` scopes |
| `Permission denied` or `403` | Another GitHub account is saved on the computer | Sign in as the fork's owner |
| `GH007: ... publish a private email address` | GitHub is protecting your email address | Switch to the no-reply address, and rewrite the commits that carry the old one |
| `'no-push' does not appear to be a git repository` | You pushed to `origin` | That's the block from the setup working. Push to `fork`. |
| `rejected ... fetch first` | The fork has commits you don't | `git fetch fork`, then look at them before merging. Don't force the push. |

Type a token only at git's own password prompt. Never put one in a file, a command or a chat.

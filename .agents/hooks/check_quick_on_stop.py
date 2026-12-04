"""Stop hook that runs `npm run check:quick` once per turn and feeds failures back."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path
from typing import Any

SKIP_REASONS = {
    "USER_CANCELED",
    "MAX_INVOCATIONS",
    "MAX_FORCED_INVOCATIONS",
    "MAX_TOKEN_BUDGET_EXCEEDED",
    "TERMINAL_CUSTOM_HOOK",
}

MAX_OUTPUT_CHARS = 8000


def resolve_workdir(payload: dict[str, Any]) -> Path:
    """Determine the workspace root directory from the hook payload."""
    cwd = payload.get("cwd")
    if isinstance(cwd, str) and cwd:
        return Path(cwd)
    workspaces = payload.get("workspacePaths")
    if isinstance(workspaces, list) and workspaces and isinstance(workspaces[0], str):
        return Path(workspaces[0])
    return Path(__file__).resolve().parents[2]


def run_check_quick(workdir: Path) -> subprocess.CompletedProcess[str]:
    """Execute `npm run check:quick` in *workdir* capturing combined output."""
    return subprocess.run(
        ["npm", "run", "check:quick"],
        cwd=workdir,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        check=False,
    )


def evaluate_stop(payload: dict[str, Any]) -> dict[str, str]:
    """Run `npm run check:quick` unless already continuing or canceled/capped."""
    if payload.get("continuationActive") is True:
        return {"decision": "allow"}
    execution_num = payload.get("executionNum")
    if isinstance(execution_num, int) and not isinstance(execution_num, bool) and execution_num > 0:
        return {"decision": "allow"}
    if payload.get("terminationReason") in SKIP_REASONS:
        return {"decision": "allow"}

    workdir = resolve_workdir(payload)
    proc = run_check_quick(workdir)
    if proc.returncode == 0:
        return {"decision": "allow"}

    output = (proc.stdout or "").strip()
    if len(output) > MAX_OUTPUT_CHARS:
        output = "... (truncated)\n" + output[-MAX_OUTPUT_CHARS:]

    return {
        "decision": "continue",
        "reason": (
            f"`npm run check:quick` failed with exit code {proc.returncode}. "
            f"Please fix these issues:\n\n{output}"
        ),
    }


def main() -> int:
    """Read Stop hook payload from stdin and emit a JSON decision to stdout."""
    try:
        payload = json.load(sys.stdin)
    except json.JSONDecodeError:
        print(json.dumps({"decision": "allow"}))
        return 0
    if not isinstance(payload, dict):
        print(json.dumps({"decision": "allow"}))
        return 0
    print(json.dumps(evaluate_stop(payload)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

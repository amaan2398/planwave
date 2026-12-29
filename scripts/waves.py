#!/usr/bin/env python3
"""Check a plan.json and group its tasks into waves that can run in parallel.

A task goes in the first wave after everything it depends on, and never shares
a wave with a task that owns one of the same files. Standard library only.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path, PurePosixPath


class PlanError(ValueError):
    """The plan can't be built as written."""


def _strings(value: object, where: str) -> list[str]:
    if not isinstance(value, list) or not all(isinstance(v, str) and v.strip() for v in value):
        raise PlanError(f"{where} must be a list of non-empty strings")
    return value


def _clean_path(raw: str, task_id: str) -> str:
    path = PurePosixPath(raw.replace("\\", "/"))
    if path.is_absolute() or ".." in path.parts or ":" in raw:
        raise PlanError(f"{task_id}: '{raw}' must be a path inside the project")
    if "*" in raw or "?" in raw:
        raise PlanError(f"{task_id}: '{raw}' is a pattern; list files, or a directory ending in '/'")
    if not path.parts:
        raise PlanError(f"{task_id}: '{raw}' covers the whole project; be specific")
    return str(path) + ("/" if raw.endswith(("/", "\\")) else "")


def overlaps(a: str, b: str) -> bool:
    """True if two owned paths could be the same file. Case is ignored, as on macOS and Windows."""
    a, b = a.casefold(), b.casefold()
    return (
        a.rstrip("/") == b.rstrip("/")
        or (a.endswith("/") and b.startswith(a))
        or (b.endswith("/") and a.startswith(b))
    )


def load_tasks(plan: object) -> list[dict]:
    if not isinstance(plan, dict):
        raise PlanError("the plan must be a JSON object")
    raw_tasks = plan.get("tasks")
    if not isinstance(raw_tasks, list) or not raw_tasks:
        raise PlanError("the plan needs a non-empty 'tasks' list")
    tasks, ids = [], set()
    for number, raw in enumerate(raw_tasks, 1):
        if not isinstance(raw, dict):
            raise PlanError(f"task {number} must be an object")
        for key in ("id", "title", "description"):
            if not isinstance(raw.get(key), str) or not raw[key].strip():
                raise PlanError(f"task {number} needs a non-empty '{key}'")
        task_id = raw["id"]
        if task_id in ids:
            raise PlanError(f"duplicate task id '{task_id}'")
        ids.add(task_id)
        files = [_clean_path(f, task_id) for f in _strings(raw.get("files"), f"{task_id}: 'files'")]
        done_when = _strings(raw.get("done_when"), f"{task_id}: 'done_when'")
        if not files or not done_when:
            raise PlanError(f"{task_id}: 'files' and 'done_when' can't be empty")
        depends_on = _strings(raw.get("depends_on", []), f"{task_id}: 'depends_on'")
        tasks.append({**raw, "files": files, "done_when": done_when, "depends_on": depends_on})
    for task in tasks:
        unknown = [d for d in task["depends_on"] if d not in ids]
        if unknown:
            raise PlanError(f"{task['id']} depends on unknown task(s): {', '.join(unknown)}")
    return tasks


def compute_waves(tasks: list[dict]) -> list[list[dict]]:
    waves: list[list[dict]] = []
    placed: dict[str, int] = {}
    remaining = list(tasks)
    while remaining:
        ready = [t for t in remaining if all(d in placed for d in t["depends_on"])]
        if not ready:
            raise PlanError("circular dependency among: " + ", ".join(t["id"] for t in remaining))
        for task in ready:
            index = max((placed[d] + 1 for d in task["depends_on"]), default=0)
            while index < len(waves) and any(
                overlaps(mine, theirs)
                for other in waves[index]
                for mine in task["files"]
                for theirs in other["files"]
            ):
                index += 1
            while index >= len(waves):
                waves.append([])
            waves[index].append(task)
            placed[task["id"]] = index
        remaining = [t for t in remaining if t["id"] not in placed]
    return waves


def build(plan: object) -> dict:
    tasks = load_tasks(plan)
    verify = _strings(plan.get("verify", []), "'verify'")
    return {
        "goal": plan.get("goal", ""),
        "spec": plan.get("spec", ""),
        "verify": verify,
        "waves": compute_waves(tasks),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("plan", type=Path)
    parser.add_argument("--json", action="store_true", help="print input for the build-waves workflow")
    args = parser.parse_args(argv)
    try:
        result = build(json.loads(args.plan.read_text(encoding="utf-8")))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError, PlanError) as error:
        print(f"plan error: {error}", file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(result, indent=2))
        return 0
    waves = result["waves"]
    print(f"{sum(map(len, waves))} tasks in {len(waves)} waves, up to {max(map(len, waves))} at once")
    for number, wave in enumerate(waves, 1):
        print(f"\nWave {number}")
        for task in wave:
            needs = f"  (needs {', '.join(task['depends_on'])})" if task["depends_on"] else ""
            print(f"  {task['id']}  {task['title']}{needs}")
    if not result["verify"]:
        print("\nwarning: no 'verify' commands, so waves can only be checked by reading")
    return 0


if __name__ == "__main__":
    sys.exit(main())

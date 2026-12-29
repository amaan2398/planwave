import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import waves  # noqa: E402


def task(id, files, needs=()):
    return {"id": id, "title": id, "description": "d", "files": files,
            "depends_on": list(needs), "done_when": ["ok"]}


def ids(*tasks):
    return [[t["id"] for t in w] for w in waves.build({"tasks": list(tasks)})["waves"]]


class WavesTest(unittest.TestCase):
    def test_example_plan(self):
        plan = json.loads((ROOT / "examples/plan.json").read_text())
        got = [[t["id"] for t in w] for w in waves.build(plan)["waves"]]
        self.assertEqual(got, [["T1"], ["T2", "T3"], ["T4"]])

    def test_independent_tasks_share_a_wave(self):
        self.assertEqual(ids(task("a", ["a"]), task("b", ["b"])), [["a", "b"]])

    def test_order_in_file_does_not_matter(self):
        self.assertEqual(ids(task("b", ["b"], ["a"]), task("a", ["a"])), [["a"], ["b"]])

    def test_shared_files_are_separated(self):
        self.assertEqual(ids(task("a", ["x.py"]), task("b", ["./x.py"])), [["a"], ["b"]])
        self.assertEqual(ids(task("a", ["src/"]), task("b", ["src/x.py"])), [["a"], ["b"]])
        self.assertEqual(ids(task("a", ["X.py"]), task("b", ["x.py"])), [["a"], ["b"]])

    def test_similar_names_do_not_clash(self):
        self.assertEqual(ids(task("a", ["src/"]), task("b", ["src2/x.py"])), [["a", "b"]])

    def test_dependents_follow_a_task_moved_by_a_clash(self):
        got = ids(task("a", ["x"]), task("b", ["x"]), task("c", ["c"], ["b"]))
        self.assertEqual(got, [["a"], ["b"], ["c"]])

    def test_bad_plans_are_rejected(self):
        bad = {
            "cycle": [task("a", ["a"], ["b"]), task("b", ["b"], ["a"])],
            "unknown": [task("a", ["a"], ["zzz"])],
            "duplicate": [task("a", ["a"]), task("a", ["b"])],
            "no files": [task("a", [])],
            "escape": [task("a", ["../x"])],
            "absolute": [task("a", ["/etc/x"])],
            "pattern": [task("a", ["src/*.py"])],
            "everything": [task("a", ["./"])],
            "empty": [],
        }
        for name, tasks in bad.items():
            with self.subTest(name), self.assertRaises(waves.PlanError):
                waves.build({"tasks": tasks})

    def test_command_line_errors_are_readable(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "plan.json"
            path.write_text("{not json")
            err = io.StringIO()
            with contextlib.redirect_stderr(err):
                self.assertEqual(waves.main([str(path)]), 1)
            self.assertIn("plan error", err.getvalue())


if __name__ == "__main__":
    unittest.main()

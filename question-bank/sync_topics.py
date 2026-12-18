"""Run after rebuilding the AS and A2 indexes. Uses only the Python standard library."""
import csv
import json
from pathlib import Path

here = Path(__file__).resolve().parent
data = here / "data.js"
questions = json.loads(data.read_text(encoding="utf8").removeprefix("const bank=").strip().removesuffix(";"))
by_id = {q["id"]: q for q in questions}
updated = []
for level, paper in [("AS", 1), ("A2", 3)]:
    index = here.parent / f"{level}_PAPER_{paper}_MCQ_BY_UNIT" / "Question index.csv"
    with index.open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            q = by_id.pop(row["Exam reference"])
            if q["level"] != level or not (here / "images" / (q["id"] + ".png")).is_file():
                raise ValueError(q["id"])
            q.update(unit=row["Unit"], topic=row["Topic"], page=int(row["Page"]), sequence=int(row["Sequence"]))
            updated.append(q)
if by_id or len(updated) != len(questions):
    raise ValueError("Question indexes and bank disagree")
data.write_text("const bank=" + json.dumps(updated, ensure_ascii=False) + ";", encoding="utf8")

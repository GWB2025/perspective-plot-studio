"""Alternative feature-labelled protocol. Separate from the frozen v0.7 comparison.

Inner boiler casing corners are read independently at the four deck rows.
Fit uses aft and forward boiler only; reserve No. 2 boiler, engine aft, and
staircase pairs as diagnostics. No perimeter/room-dimension targets fitted.
"""
from pathlib import Path
import json

HERE = Path(__file__).parent
data = json.loads((HERE / "control-data.json").read_text())


def corners(x0, x1, y0, y1):
    return [[x0, y0], [x0, y1], [x1, y0], [x1, y1]]


features = {
    "boiler-aft": {
        "a": corners(877, 947, 855, 897),
        "b": corners(880, 951, 158, 201),
        "c": corners(878, 949, 394, 435),
        "d": corners(879, 952, 612, 654),
    },
    "boiler-forward": {
        "a": corners(1370, 1438, 853, 895),
        "b": corners(1374, 1443, 155, 197),
        "c": corners(1368, 1437, 390, 432),
        "d": corners(1364, 1435, 608, 650),
    },
    "boiler-no2": {
        "a": corners(1125, 1195, 853, 895),
        "b": corners(1127, 1195, 157, 200),
        "c": corners(1126, 1193, 393, 435),
        "d": corners(1120, 1192, 610, 652),
    },
    # Aft inner boundary only; machinery/casing enclosure could change level
    # to level. Reserve as a diagnostic, never fit.
    "engine-inner-aft": {
        "a": [[792, 855], [792, 897]],
        "b": [[795, 159], [795, 202]],
        "c": [[792, 394], [792, 435]],
        "d": [[793, 613], [793, 655]],
    },
}
ties = []
for feature, rows in features.items():
    for lower in "bcd":
        split = "fit" if feature in ("boiler-aft", "boiler-forward") else "check"
        for i, (a, b) in enumerate(zip(rows["a"], rows[lower])):
            side = ["aft port", "aft starboard", "forward port", "forward starboard"][i]
            ties.append(dict(name=feature+" inner "+side, upper="a", lower=lower,
                             upper_pixel=a, lower_pixel=b, split=split,
                             origin="audited visual reading", group=feature))
# Independent features, but legacy stair geometry may vary by level.
# No reuse of the old casing controls in the fitting protocol.
for t in data["ties"]:
    if t["origin"] == "legacy" and t["group"].startswith("stair"):
        ties.append({**t, "split": "check"})
data["ties"] = ties
data["protocol_note"] = ("Exploratory second protocol: direct A-to-B/C/D ties, "
                          "same two inner boiler casing features (4 corners each); "
                          "No.2, engine aft and old stairs held out. New readings "
                          "not survey-grade, and A observations shared across ties.")
(HERE/"audited-data.json").write_text(json.dumps(data, indent=2)+"\n")

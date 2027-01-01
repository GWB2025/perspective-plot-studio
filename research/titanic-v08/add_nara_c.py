"""Factual readings of independent NARA C row, no scan redistributed."""
from pathlib import Path
import json

HERE = Path(__file__).parent
c = {
    "fit": [
        {"name":"aft staircase aft end","source":[1032,1930],"deck_pixel":[752,412]},
        {"name":"forward staircase aft end","source":[1610,1934],"deck_pixel":[1239,412]},
    ],
    "check": [
        {"name":"engine inner aft port","source":[1084,1905],"deck_pixel":[792,394]},
        {"name":"engine inner aft starboard","source":[1083,1955],"deck_pixel":[792,435]},
        {"name":"No. 2 inner aft port","source":[1475,1908],"deck_pixel":[1126,393]},
        {"name":"No. 2 inner aft starboard","source":[1475,1958],"deck_pixel":[1126,435]},
        {"name":"No. 2 inner forward port","source":[1556,1908],"deck_pixel":[1193,393]},
        {"name":"No. 2 inner forward starboard","source":[1556,1958],"deck_pixel":[1193,435]},
        {"name":"stern outline at centreline","source":[239,1925],"deck_pixel":[68,420]},
        {"name":"bow outline at centreline","source":[2412,1941],"deck_pixel":[1913,410]},
    ]
}
for name in ["control-data.json","audited-data.json"]:
    p=HERE/name
    data=json.loads(p.read_text())
    data["nara"]["c"]=c
    data["nara_metadata"]={
        "catalogue":"NARA 5722336, court record; catalogue 1912, scan c.1910; exact revision unclear, not as-fitted survey.",
        "sha256":"835da376c58c7232b58d9bff1f7aa854ef7e42fc017b003ce2c4c6bd30d27775",
        "original_size":[13249,11481],"reading_size":[2650,2296],
        "resize":"Pillow Lanczos; factual coordinates only. Reference-only scan, no scan redistributed.",
        "profile_hull_horizontal_extrema":[237,2426],
        "c_centreline_extrema":[[239,1925],[2412,1941]],
        "profile_note":"Approximate profile hull extremities, excluding flagstaffs; does not constrain any model. Scan distortion, sheer and drawing revision remain."
    }
    p.write_text(json.dumps(data,indent=2)+"\n")

"""Prepare an auditable small input manifest from the recovered v0.7 exports."""
from pathlib import Path
import json
import numpy as np

HERE = Path(__file__).parent
r = json.loads((HERE / "recovered.json").read_text())
base = r["baseline"]
ties = []

def tie(name, upper, lower, p, q, split, origin, group):
    ties.append(dict(name=name, upper=upper, lower=lower, upper_pixel=p,
                     lower_pixel=q, split=split, origin=origin, group=group))

def recover_pixel(deck, target):
    t = base[deck]
    p = np.linalg.solve(t["matrix"], np.array(target)-t["translation"])
    px = np.rint(p).astype(int)
    if np.max(np.abs(p-px)) > 1e-7:
        raise ValueError((deck, p))
    return px.tolist()

# Two original A-B pairs plus exact inverse of v0.7 metre targets.
tie("aft staircase aft extremity", "a", "b", [743,876],[752,178],
    "fit","legacy","stair-aft")
tie("forward staircase aft extremity","a","b",[1240,876],[1241,178],
    "fit","legacy","stair-forward")
for lower,upper in [("c","b"),("d","c")]:
    for key,split in [("controls","fit"),("checks","check")]:
        for c in r["v7"]["registration"][lower][key]:
            nm=c["name"]
            grp=("engine" if "engine" in nm else "boiler-no2" if "No. 2" in nm
                 else "boiler-forward" if "boiler" in nm else
                 "stair-second" if "second class" in nm else
                 "stair-aft" if "aft first" in nm else "stair-forward")
            tie(nm,upper,lower,recover_pixel(upper,c["target"]),c["source"],
                split,"legacy",grp)

# New pixel readings of clearly labelled inner casing boundaries (centre of
# printed line; visually read to ~2-3 px, not survey-grade). A/B forward
# boiler corners expand the transverse spread; all other new points check.
# Coordinates from exact PDF SHA in manifest, PyMuPDF at 1.5 px/PDF point.
def corners(x0,x1,y0,y1):
    return [[x0,y0],[x0,y1],[x1,y0],[x1,y1]]

def add_corners(label,group,upper,lower,up,lo,split):
    for suffix,p,q in zip(["aft port","aft starboard","forward port","forward starboard"],up,lo):
        tie(f"{label}, {suffix}",upper,lower,p,q,split,"new visual reading",group)

add_corners("forward boiler inner casing","boiler-forward","a","b",
            corners(1370,1438,853,895),corners(1374,1443,155,197),"fit")
mid = {"a":corners(877,947,855,897),"b":corners(880,951,158,201),
       "c":corners(878,949,394,435),"d":corners(879,952,612,654)}
for d in "bcd":
    add_corners("aft boiler inner casing","boiler-aft","a",d,mid["a"],mid[d],"check")
for side,p,q in [("port",[792,855],[795,159]),("starboard",[792,897],[795,202])]:
    tie("engine inner aft "+side,"a","b",p,q,"check","new visual reading","engine")
add_corners("No. 2 boiler inner casing","boiler-no2","a","b",
            corners(1125,1195,853,895),corners(1127,1195,157,200),"check")

# Original NARA independent drawing, factual pixel readings only. Re-fit its
# two existing stair pairs to each candidate deck; never feed into network.
nara = {}
for d in "ab":
    c=r["v7"]["nara"][d]
    fit=[]
    for p in c["controls"]:
        fit.append(dict(name=p["name"],source=p["source"],deck_pixel=recover_pixel(d,p["target"])))
    check=[]
    scale=c["fit"]["scale"]
    a=c["fit"]["rotation"]
    mat=scale*np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
    for v in c["checks"]["residuals"]:
        pred=np.array(v["predicted"])
        s=np.linalg.solve(mat,pred-c["fit"]["translation"])
        if np.max(np.abs(s-np.rint(s)))>1e-7:
            raise ValueError(s)
        check.append(dict(name=v["name"],source=np.rint(s).astype(int).tolist(),
                          deck_pixel=recover_pixel(d,pred-v["error"])))
    nara[d]=dict(fit=fit,check=check)

data=dict(
    source_commit="e53a4346476c1a0e25ce088f27d719a999d108b3",
    pdf_sha256="522bb57f8ce8348f01069da95e6c8d7ffb2a95b4d2f7de15b24e6d216dcea518",
    source_note="The Shipbuilder June 1911, plates III/IV; PDF indices 316/318 (page numbers 317/319), 1.5 pixels/PDF point. Coordinates top-left origin. Target order [forward,starboard] metres.",
    baseline=base, ties=ties, nara=nara,
    figure76=dict(controls=r["v7"]["figure76"]["controls"],checks=r["v7"]["figure76"]["checks"],fit={k:r["v7"]["figure76"]["fit"][k] for k in ("scale","rotation","translation")}),
    outlines={d["id"]:d["outline"] for d in r["survey"]["decks"]},
    legacy_survey_sheets=r["survey"]["sheets"],
    legacy_survey_rows=[{k:d[k] for k in ("id","sheet","origin","forward","elevationPixel")} for d in r["survey"]["decks"]],
    reference={"loa":269.06,"beam":28.194,"dining_1912":112*.3048,
               "dining_1911":114*.3048,"reception_stairs_1912":83*.3048},
    room_spans={"dining":[[910,630],[1150,630]],"reception_stairs_proxy":[[1150,630],[1320,630]]},
    nominal_elevations=r["nominalElevations"],
    original_stair_routes=r["stairs"],
    variant_counts=r["variantCounts"],
)
(HERE/"control-data.json").write_text(json.dumps(data,indent=2)+"\n")

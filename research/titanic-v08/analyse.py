"""Reproducible review outputs. Run with Python 3.11+, NumPy, Matplotlib."""
from dataclasses import replace
from pathlib import Path
import csv
import json

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from calibration import Calibration, rms

HERE = Path(__file__).parent
OUT = HERE / "results"
OUT.mkdir(exist_ok=True)
plt.rcParams.update({"svg.fonttype": "none", "svg.hashsalt": "titanic-v08",
                     "font.size": 10, "axes.spines.top": False,
                     "axes.spines.right": False})
BASE = "#6b7280"
NEW = "#146c94"
AFF = "#d97706"


class Review:
    """Evaluate both protocols with identical test sets inside each."""

    def __init__(self):
        self.strict = Calibration(json.loads((HERE/"control-data.json").read_text()))
        self.audit = Calibration(json.loads((HERE/"audited-data.json").read_text()))
        self.residual_rows = []
        self.models = {}
        self.summary = {}

    def run_models(self, name, cal):
        models = {"v0.7": (cal.baseline, None)}
        if name == "legacy-plus":
            for model in ["similarity", "affine"]:
                models["sequential_"+model] = (cal.sequential(model), None)
            for model in ["similarity", "affine", "shared_similarity", "shared_affine"]:
                network = cal.joint(model)
                models[model] = (network.transforms, network)
            legacy = cal.joint("shared_similarity", ties=cal.select("fit", origin="legacy"))
            models["shared_similarity_legacy_only"] = (legacy.transforms, legacy)
        else:
            for model in ["similarity", "affine", "shared_similarity", "shared_affine"]:
                network = cal.joint(model)
                models[model] = (network.transforms, network)
        self.models[name] = models
        self.summary[name] = {}
        for model, (maps, network) in models.items():
            row = {
                "fit_rms_m": rms(cal.residuals(maps, "fit")),
                "check_rms_m": rms(cal.residuals(maps, "check")),
                "check_max_m": float(np.max(np.linalg.norm(cal.residuals(maps, "check"),axis=1))),
                "fit_count": len(cal.select("fit")), "check_count": len(cal.select("check")),
                "check_by_link": {},
                "check_by_group": {},
                "dimensions_m": cal.dimensions(maps),
                "maps": {d: m.as_dict() for d,m in maps.items()},
                "normalised_design": (dict(rank=network.rank, columns=network.unknowns,
                                             condition=network.condition,
                                             singular_values=network.singular_values)
                                      if network else None),
                "nara_free_similarity": {d: cal.nara_residuals(maps,d) for d in "abc"},
                "nara_fixed_profile_scale": {d: cal.nara_residuals(maps,d,True) for d in "abc"},
                "legacy_bc_cd_check_rms_m": {
                    link:rms(self.strict.residuals(maps,"check",link,"legacy"))
                    for link in ["bc","cd"]},
            }
            for link in sorted({t.link for t in cal.select("check")}):
                checks = cal.select("check",link)
                errs = cal.residuals(maps,"check",link)
                row["check_by_link"][link] = dict(count=len(checks),rms_m=rms(errs),
                                                  max_m=float(np.max(np.linalg.norm(errs,axis=1))))
            for group in sorted({t.group for t in cal.select("check")}):
                errors = [t.error(maps) for t in cal.select("check") if t.group == group]
                row["check_by_group"][group] = dict(count=len(errors),rms_m=rms(errors))
            for t in cal.ties:
                error = t.error(maps)
                point = maps[t.upper].map(t.upper_pixel)
                self.residual_rows.append(dict(protocol=name,model=model,split=t.split,
                                               origin=t.origin,link=t.link,name=t.name,
                                               group=t.group,upper_u=t.upper_pixel[0],
                                               upper_v=t.upper_pixel[1],lower_u=t.lower_pixel[0],
                                               lower_v=t.lower_pixel[1],reference_z=point[0],
                                               reference_x=point[1],dz=error[0],dx=error[1],
                                               radial_m=np.linalg.norm(error)))
            self.summary[name][model] = row

    def sensitivity(self, samples=1000, sigma=2.0):
        """Known 2 px noise stress test, NOT a historical confidence interval.

        Repeated deck/coordinate observations get the same simulated noise.
        Fit jitter only; A's absolute metric datum remains fixed by construction.
        """
        out = {}
        rng = np.random.default_rng(20270101)
        fit = self.audit.select("fit")
        perturbed = []
        for _ in range(samples):
            noise = {}
            ties = []
            for t in fit:
                def jitter(deck, p):
                    key=(deck,*p)
                    if key not in noise:
                        noise[key]=rng.normal(0,sigma,size=2)
                    return np.asarray(p)+noise[key]
                ties.append(replace(t,upper_pixel=jitter(t.upper,t.upper_pixel),
                                    lower_pixel=jitter(t.lower,t.lower_pixel)))
            perturbed.append(ties)
        for model in ["similarity","affine","shared_similarity","shared_affine"]:
            results = []
            failures = 0
            for ties in perturbed:
                try:
                    m = self.audit.joint(model,ties=ties).transforms
                    results.append({**self.audit.dimensions(m),
                                    "check_rms":rms(self.audit.residuals(m,"check")),
                                    "b_scale_u":m["b"].as_dict()["scale_u"],
                                    "b_scale_v":m["b"].as_dict()["scale_v"]})
                except ValueError:
                    failures += 1
            out[model] = {
                "trials":samples,"failed":failures,"sigma_px_per_axis":sigma,
                "quantiles_2.5_50_97.5": {
                    k: np.quantile([r[k] for r in results],[.025,.5,.975]).tolist()
                    for k in results[0]}}
        return out

    def group_sensitivity(self):
        trials={}
        for model in ("shared_similarity","shared_affine"):
            trials[model]={}
            for excluded in ("boiler-aft","boiler-forward"):
                ties=[t for t in self.audit.select("fit") if t.group!=excluded]
                try:
                    n=self.audit.joint(model,ties=ties)
                    m=n.transforms
                    trials[model][excluded]=dict(condition=n.condition,
                        excluded_feature_rms_m=rms([t.error(m) for t in self.audit.select("fit")
                                                   if t.group==excluded]),
                        dimensions_m=self.audit.dimensions(m))
                except ValueError as e:
                    trials[model][excluded]={"error":str(e)}
        return trials

    @staticmethod
    def save(fig, name):
        fig.savefig(OUT/(name+".svg"), bbox_inches="tight", metadata={"Date":None})
        fig.savefig(OUT/(name+".png"), dpi=150, bbox_inches="tight")
        plt.close(fig)

    def plots(self):
        # Same frozen validation links, compared only within each protocol.
        fig, axes=plt.subplots(1,2,figsize=(12,4.7),layout="constrained",sharey=True)
        for ax,protocol,title in zip(axes,["legacy-plus","audited"],
                                   ["1 · Original ties + new A–B readings",
                                    "2 · Consistently identified inner casings"]):
            rs=self.summary[protocol]
            links=sorted(rs["v0.7"]["check_by_link"])
            x=np.arange(len(links))
            for j,(model,label,color) in enumerate([
                ("v0.7","v0.7",BASE),("similarity","Independent similarity", "#9ba4ac"),
                ("affine","Independent affine","#a4b9c7"),
                ("shared_similarity","Shared similarity",NEW),
                ("shared_affine","Shared affine",AFF)]):
                h=[rs[model]["check_by_link"][link]["rms_m"] for link in links]
                ax.bar(x+(j-2)*.16,h,.15,label=label,color=color)
            ax.set_xticks(x,[s.upper()[0]+"–"+s.upper()[1] for s in links])
            ax.set_title(title,fontsize=11,loc="left",weight="bold")
            ax.set_xlabel("Held-out link (different sets between panels)")
            ax.grid(axis="y",alpha=.25)
        axes[0].set_ylabel("Radial RMS (m)")
        axes[1].legend(loc="upper left",fontsize=8)
        fig.suptitle("Registration model comparison · training points excluded",weight="bold")
        self.save(fig,"residual-rms")

        # Signed components for audit checks. Different symbols identify links;
        # plot residuals against the reference forward coordinate, not row pixels.
        fig,axes=plt.subplots(2,1,figsize=(10.4,6.9),sharex=True,layout="constrained")
        for ax,key,name in zip(axes,["dz","dx"],["Longitudinal error ΔZ","Transverse error ΔX"]):
            for model,color,marker in [("v0.7",BASE,"o"),("shared_similarity",NEW,"^")]:
                rows=[r for r in self.residual_rows if r["protocol"]=="audited" and
                      r["model"]==model and r["split"]=="check"]
                ax.scatter([r["reference_z"] for r in rows],[r[key] for r in rows],
                           c=color,marker=marker,alpha=.8,s=36,label=model.replace("_"," "))
            ax.axhline(0,color="black",linewidth=.7)
            ax.set_ylabel(name+" (m)")
            ax.grid(alpha=.25)
        axes[0].legend(loc="upper right")
        axes[-1].set_xlabel("Reference longitudinal Z (m); bow positive")
        fig.suptitle("Audit check residual components · v0.7 versus shared similarity",weight="bold")
        self.save(fig,"residual-components")

        fig,axes=plt.subplots(1,2,figsize=(12,4.8),layout="constrained",sharey=True)
        for ax,key,title in zip(axes,["nara_free_similarity","nara_fixed_profile_scale"],
                                ["Free similarity (scale absorbed)","Fixed scale from NARA profile LOA"]):
            rs=self.summary["audited"]
            for j,(m,lab,color) in enumerate([("v0.7","v0.7",BASE),
                          ("shared_similarity","Shared similarity",NEW),
                          ("shared_affine","Shared affine",AFF)]):
                vals=[rs[m][key][d]["rms"] for d in "abc"]
                ax.bar(np.arange(3)+(j-1)*.23,vals,.21,label=lab,color=color)
            ax.set_xticks(range(3),list("ABC"))
            ax.set_xlabel("Deck · NARA has no D plan")
            ax.set_title(title,loc="left",weight="bold",fontsize=11)
            ax.grid(axis="y",alpha=.25)
        axes[0].set_ylabel("Independent-drawing check RMS (m)")
        axes[1].legend(fontsize=9)
        fig.suptitle("NARA reference-only comparison · two stair anchors per deck",weight="bold")
        self.save(fig,"nara-validation")

        fig,ax=plt.subplots(figsize=(10,5.5),layout="constrained")
        keys=["c_length","c_width","d_dining","d_reception"]
        ref=self.audit.data["reference"]
        refs=[ref["loa"],ref["beam"],ref["dining_1912"],ref["reception_stairs_1912"]]
        rs=self.summary["audited"]
        for j,(m,lab,color) in enumerate([("v0.7","v0.7",BASE),
                          ("shared_similarity","Shared similarity",NEW),
                          ("shared_affine","Shared affine",AFF)]):
            vals=[rs[m]["dimensions_m"][k]-r for k,r in zip(keys,refs)]
            bars=ax.bar(np.arange(4)+(j-1)*.24,vals,.22,label=lab,color=color)
            ax.bar_label(bars,labels=[f"{v:+.2f}" for v in vals],fontsize=8,padding=3)
        ax.axhline(0,color="black",linewidth=.7)
        ax.set_xticks(range(4),["C outline\nvs ship LOA","C outline\nvs ship beam",
                                 "D dining\nvs 112 ft","D reception +\nstair proxy vs 83 ft"])
        ax.set_ylabel("Model minus reference (m)")
        ax.set_ylim(-.75,6.4)
        ax.grid(axis="y",alpha=.25)
        ax.legend()
        ax.set_title("Dimensional diagnostics only — none used as fitting constraints",loc="left",weight="bold")
        self.save(fig,"dimension-comparison")

    def write(self):
        self.run_models("legacy-plus",self.strict)
        self.run_models("audited",self.audit)
        self.summary["sensitivity"] = self.sensitivity()
        self.summary["leave_one_audited_casing_out"] = self.group_sensitivity()
        (OUT/"summary.json").write_text(json.dumps(self.summary,indent=2)+"\n")
        with (OUT/"residuals.csv").open("w",newline="") as f:
            writer=csv.DictWriter(f,fieldnames=list(self.residual_rows[0]))
            writer.writeheader()
            writer.writerows(self.residual_rows)
        candidate=self.models["audited"]["shared_similarity"][0]
        def simple(maps):
            return {d:{"matrix":v.matrix.tolist(),"translation":v.translation.tolist()}
                    for d,v in maps.items()}
        params={"status":"REVIEW ONLY; not historical certification",
                "datum":"v0.7 A fixed; [Z forward,X starboard] metres",
                "protocol":"audited shared_similarity", "source_commit":self.audit.data["source_commit"],
                "baseline":simple(self.audit.baseline),"candidate":simple(candidate)}
        (OUT/"candidate.json").write_text(json.dumps(params,indent=2)+"\n")
        (HERE/"candidate-data.mjs").write_text(
            "// Generated by analyse.py. Experimental, not used by published application.\n"
            +"export const DATA = "+json.dumps(params,indent=2)+";\n")
        self.plots()


if __name__ == "__main__":
    Review().write()

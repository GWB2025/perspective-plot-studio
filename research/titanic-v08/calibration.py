"""Planar deck registration: fixed 1911 A datum, no historical dimensions fitted."""
from dataclasses import dataclass
from typing import Iterable

import numpy as np


def rms(errors):
    """Euclidean radial RMS, in the units of the input residuals."""
    errors = np.asarray(errors, dtype=float)
    if errors.ndim != 2 or errors.shape[1] != 2 or not len(errors):
        raise ValueError("Expected nonempty Nx2 residual array")
    return float(np.sqrt(np.mean(np.sum(errors ** 2, axis=1))))


@dataclass
class Transform:
    """Maps image [u,v] to [forward, starboard] metres."""
    matrix: np.ndarray
    translation: np.ndarray

    def __post_init__(self):
        self.matrix = np.array(self.matrix, dtype=float)
        self.translation = np.array(self.translation, dtype=float)
        if (self.matrix.shape != (2, 2) or self.translation.shape != (2,)
                or not np.all(np.isfinite(self.matrix))
                or not np.all(np.isfinite(self.translation))
                or np.linalg.det(self.matrix) <= 0
                or np.linalg.cond(self.matrix) > 1e6):
            raise ValueError("Invalid, reflected or degenerate transform")

    def map(self, pixels):
        p = np.asarray(pixels, dtype=float)
        if p.shape[-1:] != (2,) or not np.all(np.isfinite(p)):
            raise ValueError("Expected finite image coordinate pairs")
        return p @ self.matrix.T + self.translation

    def inverse(self, metres):
        return (np.asarray(metres) - self.translation) @ np.linalg.inv(self.matrix).T

    def world(self, pixels):
        return self.map(pixels)[..., ::-1]  # application's [X,Z]

    def as_dict(self):
        u, v = self.matrix.T
        scale_u, scale_v = np.linalg.norm(u), np.linalg.norm(v)
        cos_angle = np.clip(u @ v / (scale_u * scale_v), -1, 1)
        return dict(matrix=self.matrix.tolist(), translation=self.translation.tolist(),
                    scale_u=float(scale_u), scale_v=float(scale_v),
                    angle_degrees=float(np.degrees(np.arccos(cos_angle))),
                    orientation_degrees=float(np.degrees(np.arctan2(u[1], u[0]))),
                    determinant=float(np.linalg.det(self.matrix)),
                    singular_values=np.linalg.svd(self.matrix, compute_uv=False).tolist())


@dataclass(frozen=True)
class Tie:
    name: str
    upper: str
    lower: str
    upper_pixel: tuple
    lower_pixel: tuple
    split: str
    origin: str
    group: str

    @property
    def link(self):
        return self.upper + self.lower

    def error(self, maps):
        return maps[self.lower].map(self.lower_pixel) - maps[self.upper].map(self.upper_pixel)


@dataclass
class NetworkResult:
    transforms: dict
    rank: int
    condition: float
    unknowns: int
    singular_values: list


def solve(matrix, targets):
    matrix = np.asarray(matrix, dtype=float)
    targets = np.asarray(targets, dtype=float)
    if not np.all(np.isfinite(matrix)) or not np.all(np.isfinite(targets)):
        raise ValueError("Non-finite least-squares system")
    sol, _, rank, sv = np.linalg.lstsq(matrix, targets, rcond=None)
    if rank < matrix.shape[1] or sv[-1] <= 0 or sv[0] / sv[-1] > 1e8:
        raise ValueError("Rank-deficient or ill-conditioned calibration")
    return sol, int(rank), float(sv[0] / sv[-1]), sv.tolist()


def linear_block(p, model):
    x, y = p
    if model == "similarity":
        return np.array([[x, -y], [y, x]])
    if model == "affine":
        return np.array([[x, y, 0, 0], [0, 0, x, y]])
    raise ValueError("Unknown transformation model")


def unpack_linear(params, model):
    if model == "similarity":
        a, b = params
        return np.array([[a, -b], [b, a]])
    return np.asarray(params).reshape(2, 2)


def fit_local(source, target, model):
    """Fit a single map using centred and scaled coordinates (SVD LS)."""
    source, target = np.asarray(source, float), np.asarray(target, float)
    if (source.ndim != 2 or source.shape[1] != 2 or source.shape != target.shape
            or len(source) < 2):
        raise ValueError("Expected corresponding point arrays")
    centre = source.mean(axis=0)
    norm = float(np.sqrt(np.mean(np.sum((source-centre)**2, axis=1))))
    if norm <= 1e-12:
        raise ValueError("Coincident controls")
    rows = np.vstack([np.column_stack((linear_block(p, model), np.eye(2)))
                      for p in (source-centre)/norm])
    params, *_ = solve(rows, target.ravel())
    m = unpack_linear(params[:-2], model) / norm
    return Transform(m, params[-2:] - m @ centre)


class Calibration:
    """All-deck registration with A fixed to the existing metric datum.

    Independent networks have a linear block per deck. Shared networks impose
    exact equality M_B=M_C=M_D, appropriate as a hypothesis for single Plate IV.
    Each row has its own origin/translation. Neither hull nor room dimensions
    participate in the objective. Source coordinates are normalised to improve
    conditioning (one 500-pixel characteristic length; fixed raster centres).
    """

    CENTRES = {"a": np.array([1000, 876]), "b": np.array([1000, 178]),
               "c": np.array([1000, 412]), "d": np.array([1000, 630])}
    NORM = 500.0

    def __init__(self, data):
        self.data = data
        self.baseline = {d: Transform(**v) for d, v in data["baseline"].items()}
        self.ties = [Tie(**t) for t in data["ties"]]

    def select(self, split=None, link=None, origin=None):
        return [t for t in self.ties if (split is None or t.split == split)
                and (link is None or t.link == link)
                and (origin is None or t.origin == origin)]

    def sequential(self, model, origin=None):
        maps = {"a": self.baseline["a"]}
        for u, l in zip("abc", "bcd"):
            ties = self.select("fit", u+l, origin)
            maps[l] = fit_local([t.lower_pixel for t in ties],
                                maps[u].map([t.upper_pixel for t in ties]), model)
        return maps

    def joint(self, model, ties: Iterable[Tie] | None = None, weighting="point"):
        shared = model.startswith("shared_")
        base_model = model.removeprefix("shared_")
        count = {"similarity": 2, "affine": 4}.get(base_model)
        if count is None:
            raise ValueError("Unknown transformation model")
        ties = list(self.select("fit") if ties is None else ties)
        if not ties or any(t.split != "fit" for t in ties):
            raise ValueError("Joint solve requires training ties only")
        keys = ["plate-IV"] if shared else list("bcd")
        offsets = {k: i*count for i, k in enumerate(keys)}
        trans = {d: len(keys)*count+2*i for i, d in enumerate("bcd")}
        n = len(keys)*count+6

        def design(deck, p):
            out = np.zeros((2, n))
            key = "plate-IV" if shared else deck
            i = offsets[key]
            out[:, i:i+count] = linear_block((np.asarray(p)-self.CENTRES[deck]) /
                                               self.NORM, base_model)
            j = trans[deck]
            out[:, j:j+2] = np.eye(2)
            return out

        matrix, targets = [], []
        for t in ties:
            # Residual T_lower(p)-T_upper(q)=0; T_A held fixed.
            l = design(t.lower, t.lower_pixel)
            if t.upper == "a":
                rhs = self.baseline["a"].map(t.upper_pixel)
            else:
                l -= design(t.upper, t.upper_pixel)
                rhs = np.zeros(2)
            if weighting == "point":
                w = 1.0
            elif weighting == "feature":
                w = 1 / np.sqrt(sum(q.group == t.group and q.link == t.link
                                    for q in ties))
            else:
                raise ValueError("Unknown weighting")
            matrix.extend(w*l)
            targets.extend(w*rhs)
        coef, rank, cond, sv = solve(matrix, targets)
        maps = {"a": self.baseline["a"]}
        for d in "bcd":
            i = offsets["plate-IV" if shared else d]
            m = unpack_linear(coef[i:i+count], base_model)/self.NORM
            j = trans[d]
            maps[d] = Transform(m, coef[j:j+2]-m@self.CENTRES[d])
        return NetworkResult(maps, rank, cond, n, sv)

    def residuals(self, maps, split=None, link=None, origin=None):
        return np.asarray([t.error(maps) for t in self.select(split, link, origin)])

    def dimensions(self, maps):
        c = maps["c"].map(np.concatenate(self.data["outlines"]["c"]))
        span = np.ptp(c, axis=0)
        rooms = self.data["room_spans"]
        distance = lambda p: float(np.linalg.norm(np.diff(maps["d"].map(p), axis=0)))
        # Use exactly the v0.7 horizontal pixel segments, not projected
        # bounding-box lengths of a sloped compartment.
        return dict(c_length=float(span[0]), c_width=float(span[1]),
                    d_dining=distance(rooms["dining"]),
                    d_reception=distance(rooms["reception_stairs_proxy"]))

    def nara_residuals(self, maps, deck, fixed_profile_scale=False):
        data = self.data["nara"][deck]
        fit = fit_local([p["source"] for p in data["fit"]],
                        maps[deck].map([p["deck_pixel"] for p in data["fit"]]),
                        "similarity")
        if fixed_profile_scale:
            # An independent *diagnostic* metre proxy from the archive profile.
            # Preserve the fitted rotation, replace scale, refit translation.
            u0, u1 = self.data["nara_metadata"]["profile_hull_horizontal_extrema"]
            scale = self.data["reference"]["loa"] / (u1-u0)
            matrix = fit.matrix * (scale / np.linalg.norm(fit.matrix[:,0]))
            centre = np.mean([p["source"] for p in data["fit"]], axis=0)
            target = maps[deck].map([p["deck_pixel"] for p in data["fit"]]).mean(axis=0)
            fit = Transform(matrix, target-matrix@centre)
        fit_errors = fit.map([p["source"] for p in data["fit"]]) - maps[deck].map(
            [p["deck_pixel"] for p in data["fit"]])
        errors = fit.map([p["source"] for p in data["check"]]) - maps[deck].map(
            [p["deck_pixel"] for p in data["check"]])
        return {"fit_rms": rms(fit_errors), "rms": rms(errors), "max": float(np.max(np.linalg.norm(errors, axis=1))),
                "residuals": errors.tolist(), "map": fit.as_dict()}

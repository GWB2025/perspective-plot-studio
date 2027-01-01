"""Test-first contract for source-pixel registration; no historical claim."""
import json
from pathlib import Path
import unittest

import numpy as np

from calibration import Calibration, Tie, Transform, fit_local, rms

DATA = json.loads((Path(__file__).parent / "control-data.json").read_text())


class TransformTests(unittest.TestCase):
    def test_similarity_recovers_known_transform(self):
        p = np.array([[0, 0], [7, 4], [1, 8], [-2, 2]])
        exact = Transform([[2, -0.4], [0.4, 2]], [7, -3])
        fitted = fit_local(p, exact.map(p), "similarity")
        np.testing.assert_allclose(fitted.map(p), exact.map(p), atol=1e-10)

    def test_affine_recovers_shear_and_anisotropy(self):
        p = np.array([[0, 0], [7, 4], [1, 8], [-2, 2]])
        exact = Transform([[2, 0.3], [0.4, 1.4]], [7, -3])
        fitted = fit_local(p, exact.map(p), "affine")
        np.testing.assert_allclose(fitted.matrix, exact.matrix, atol=1e-10)

    def test_affine_rejects_collinear_controls(self):
        p = np.array([[0, 0], [1, 1], [2, 2]])
        with self.assertRaises(ValueError):
            fit_local(p, p, "affine")

    def test_reflection_rejected(self):
        with self.assertRaises(ValueError):
            Transform([[-1, 0], [0, 1]], [0, 0])

    def test_inverse_and_axis_swap(self):
        t = Transform([[0.14, 0.002], [-0.003, 0.15]], [-100, 5])
        p = np.array([[1000, 412], [650, 450]])
        np.testing.assert_allclose(t.inverse(t.map(p)), p, atol=1e-10)
        np.testing.assert_allclose(t.world(p), t.map(p)[:, ::-1])

    def test_rms_is_euclidean_per_landmark(self):
        self.assertAlmostEqual(rms([[3, 4], [0, 0]]), 5 / np.sqrt(2))


class NetworkTests(unittest.TestCase):
    def setUp(self):
        self.cal = Calibration(DATA)

    def test_v7_recovery(self):
        old = self.cal.baseline
        for link, expected in [("bc", 0.680672658287), ("cd", 1.115460070974)]:
            el = self.cal.residuals(old, "check", link, "legacy")
            self.assertAlmostEqual(rms(el), expected, places=9)
        dims = self.cal.dimensions(old)
        self.assertAlmostEqual(dims["c_length"], 274.721559, places=5)
        self.assertAlmostEqual(dims["c_width"], 29.146787, places=5)
        self.assertAlmostEqual(dims["d_dining"], 35.746877, places=5)
        self.assertAlmostEqual(dims["d_reception"], 25.320704, places=5)

    def test_sequential_legacy_fit_recreates_baseline(self):
        fit = self.cal.sequential("similarity", origin="legacy")
        for d in "abcd":
            np.testing.assert_allclose(fit[d].matrix, self.cal.baseline[d].matrix,
                                       atol=1e-12)
            np.testing.assert_allclose(fit[d].translation,
                                       self.cal.baseline[d].translation, atol=1e-9)

    def test_network_respects_shared_plate_constraints(self):
        for model in ("shared_similarity", "shared_affine"):
            f = self.cal.joint(model).transforms
            for d in "cd":
                np.testing.assert_allclose(f[d].matrix, f["b"].matrix, atol=1e-12)
            np.testing.assert_array_equal(f["a"].matrix, self.cal.baseline["a"].matrix)

    def test_rank_deficient_network_rejected(self):
        with self.assertRaises(ValueError):
            self.cal.joint("affine", ties=[self.cal.ties[0]])

    def test_heldout_never_enters_default_solve(self):
        fit = self.cal.joint("shared_similarity").transforms
        altered = json.loads(json.dumps(DATA))
        for tie in altered["ties"]:
            if tie["split"] == "check":
                tie["lower_pixel"][0] += 9999
        fit2 = Calibration(altered).joint("shared_similarity").transforms
        for d in "abcd":
            np.testing.assert_array_equal(fit[d].matrix, fit2[d].matrix)
            np.testing.assert_array_equal(fit[d].translation, fit2[d].translation)

    def test_historical_dimensions_not_constraints(self):
        altered = json.loads(json.dumps(DATA))
        altered["reference"] = {k: 1 for k in altered["reference"]}
        x = self.cal.joint("shared_similarity").transforms
        y = Calibration(altered).joint("shared_similarity").transforms
        for d in "abcd":
            np.testing.assert_array_equal(x[d].matrix, y[d].matrix)

    def test_joint_objective_not_worse_than_sequential(self):
        for model in ("similarity", "affine"):
            serial = self.cal.sequential(model)
            joint = self.cal.joint(model).transforms
            self.assertLessEqual(rms(self.cal.residuals(joint, "fit")),
                                 rms(self.cal.residuals(serial, "fit")) + 1e-10)

    def test_synthetic_four_deck_network(self):
        data = json.loads(json.dumps(DATA))
        origin = Transform(data["baseline"]["a"]["matrix"], data["baseline"]["a"]["translation"])
        true = {"a":origin, "b":Transform([[.14,.001],[-.001,.14]],[-150,-25]),
                "c":Transform([[.14,.001],[-.001,.14]],[-150,-58]),
                "d":Transform([[.14,.001],[-.001,.14]],[-150,-90])}
        points = np.array([[0,0],[8,4],[-7,5],[3,-2]])
        ties=[]
        for u,l in zip("abc","bcd"):
            for i,p in enumerate(points):
                ties.append(Tie(str(i),u,l,true[u].inverse(p),
                                true[l].inverse(p),"fit","synthetic","g"))
        solution=Calibration(data).joint("shared_similarity",ties=ties).transforms
        for d in "abcd":
            np.testing.assert_allclose(solution[d].matrix,true[d].matrix,atol=1e-10)
            np.testing.assert_allclose(solution[d].translation,true[d].translation,atol=1e-9)

    def test_nara_baseline_reproduction(self):
        self.assertAlmostEqual(self.cal.nara_residuals(self.cal.baseline,"a")["rms"],
                               1.615, places=3)
        self.assertAlmostEqual(self.cal.nara_residuals(self.cal.baseline,"b")["rms"],
                               1.869, places=3)

    def test_audited_features_are_separated(self):
        audit = Calibration(json.loads((Path(__file__).parent / "audited-data.json").read_text()))
        self.assertFalse({t.group for t in audit.select("fit")} &
                         {t.group for t in audit.select("check")})
        self.assertEqual(len(audit.select("fit")), 24)
        self.assertEqual(len(audit.select("check")), 24)
        for m in ("similarity", "affine", "shared_similarity", "shared_affine"):
            sol = audit.joint(m)
            self.assertEqual(sol.rank, sol.unknowns)
            self.assertTrue(np.isfinite(sol.condition))

    def test_nara_fixed_scale_is_not_absorbed_by_two_anchors(self):
        a = self.cal.nara_residuals(self.cal.baseline, "a", True)
        scale = DATA["reference"]["loa"] / 2189
        self.assertAlmostEqual(a["map"]["scale_u"], scale, places=12)
        self.assertGreater(a["fit_rms"], 0.5)
        self.assertLess(self.cal.nara_residuals(self.cal.baseline,"a")["fit_rms"],1e-9)

    def test_audited_external_c_matches_reference_manifest(self):
        n = self.cal.nara_residuals(self.cal.baseline, "c")
        self.assertAlmostEqual(n["rms"],1.032534400540,places=9)
        self.assertEqual(len(n["residuals"]),8)

    def test_feature_weighting_and_point_weighting_agree_on_balanced_audit(self):
        a = Calibration(json.loads((Path(__file__).parent/"audited-data.json").read_text()))
        for d in "abcd":
            x=a.joint("shared_similarity",weighting="feature").transforms[d]
            y=a.joint("shared_similarity").transforms[d]
            np.testing.assert_allclose(x.matrix,y.matrix,atol=1e-12)
            np.testing.assert_allclose(x.translation,y.translation,atol=1e-9)

    def test_holdout_split_unique(self):
        keys = [(t.upper, t.lower, tuple(t.upper_pixel), tuple(t.lower_pixel))
                for t in self.cal.ties]
        self.assertEqual(len(keys),len(set(keys)))


if __name__ == "__main__":
    unittest.main()

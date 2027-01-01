# Titanic World v0.8 — planar registration research review

**1 January 2027 · Review candidate only. Do not merge or deploy.**

Base: release v0.7, commit [e53a4346476c1a0e25ce088f27d719a999d108b3](https://github.com/GWB2025/perspective-plot-studio/commit/e53a4346476c1a0e25ce088f27d719a999d108b3). No existing geometry, application code, historical variant, workflow, release tag or Pages settings changed. The work in this directory is an isolated research prototype.

## 1. Executive finding

An audited shared **similarity** transform for the three Plate IV rows (B, C, D), with A retained as the fixed world datum, is the preferred **experimental candidate**. It improves the alternative feature-held-out RMS from **0.746 to 0.441 m** (40.9%) and reduces the C outline's excess relative to the ship's LOA from 5.662 to 2.373 m. An affine fit gives no meaningful extra held-out benefit and substantially increases sensitivity of transverse scale to reading noise.

This is not a validation of April 1912 geometry. The original C–D held-out RMS becomes **1.207 m, worse than v0.7's 1.115 m**, and the new C outline is still implausibly long relative to the hull. A different landmark protocol makes the alternative result informative but not a direct improvement on the original C/D validation set. Keep the published version at v0.7. The new method and extra independent-source checks merit review, then a wider, separately read control network before integration.

## 2. Recovering the historical evidence and v0.7 transformations

### Source records and provenance

- [v0.7 source validation](../../reference/titanic/v0.7-validation.md), [v0.6](../../reference/titanic/v0.6-validation.md), [v0.5](../../reference/titanic/v0.5-validation.md), [catalogue](../../reference/titanic/catalogue.json).
- Original *Shipbuilder*, June 1911, Plates III–IV, public-domain-marked Internet Archive item [source](https://archive.org/details/the_shipbuilder_special_numbers_images_201909). The previously acquired PDF was byte-verified: SHA-256 `522bb57f8ce8348f01069da95e6c8d7ffb2a95b4d2f7de15b24e6d216dcea518`. Source images were inspected at 1.5 raster pixels/PDF point. No scan is included here.
- **Page-index correction:** PyMuPDF zero-based indices **316** and **318** reproduce the recorded Plate III 1983×1008 and Plate IV 2001×1008 rasters. Indices 317 and 319 instead give 726×1008 pages. The prior values correspond to one-based page numbers. Figure 76 really is zero-based index 264; verified visually. Preserve original records rather than rewriting v0.7 history.
- A is metric-calibrated to the Plate III profile's approximate stern/bow span, 1840 px, with 269.06 m LOA. Plate III A row origin (1012,876), forward vector (1140,-4). It is an approximate datum, not a survey. The outline survey's Plate IV scale 28.194/195.5 = 0.144214834 m/px is **different** from the B/C/D walkable registration chain. We did not mix those calibrations.
- Existing NARA 5722336 scan, [archive record](https://catalog.archives.gov/id/5722336), [DPLA](https://dp.la/item/d1f1d1cb8d7c33ec4579d41f41f74802), checked against prior digest `835da376c58c7232b58d9bff1f7aa854ef7e42fc017b003ce2c4c6bd30d27775`. 13,249×11,481 px; measured reference image resized to 2650×2296 px with Lanczos. This court drawing is independently sourced from the Shipbuilder plates, not necessarily independently surveyed/drafted (may share an underlying design). Catalogue 1912 vs scan c.1910; labelled S.S. TITANIC, altered A/B arrangements. Rights outside the US and revision not established; reference-only, factual sample coordinates, no scan or derived architectural geometry redistributed.
- [British inquiry: dimensions](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepTitanic.php), [accommodation](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php), [Royal Museums Greenwich fact sheet](https://www.rmg.co.uk/collections/research-guides/research-guide-d1-rms-titanic-fact-sheet), [1911 Shipbuilder accommodation transcription](https://www.encyclopedia-titanica.org/passenger-accommodation.html). The 1912 registered length is 852.5 ft, not LOA; the RMG LOA is 882.75 ft (~269.06 m). The 1912 dining saloon occupies 112 ft longitudinally; reception and staircase together occupy 83 ft. The 1911 text gives 114 ft dining and 54 ft reception alone, supporting distinction in edition and measurement scope.

### Existing controls

The existing code stores points in source-pixel coordinates, converting the target through the preceding deck. [control-data.json](control-data.json) recovers every relevant original coordinate pair, name, fit/held-out split, original maps, v0.3 survey calibration metadata, source outline rings, Figure 76 control/check table, A/B NARA point tables, nominal heights and original interpreted stair endpoints. [extract-v07.mjs](extract-v07.mjs) reads the actual v0.7 modules; [prepare_data.py](prepare_data.py) mathematically inverts the existing metre-valued targets, checks that the recovered values are integral to 1e-7 px, and checks source identities. No recreated missing deck layout.

Old A->B two points:

| Feature | Plate III A px | Plate IV B px |
|---|---|---|
| Aft staircase aft end | (743,876) | (752,178) |
| Forward staircase aft end | (1240,876) | (1241,178) |

The 497 px A baseline / 489 px B baseline forces B scale ~1.636% higher than A (two-point exact fit). B->C then uses these staircase positions and four casing corners; C->D uses two stairs and two No. 2 boiler forward corners. Original C and D checks each contain 4 points. Figures reproduced by code (radial RMS):

| Deck | v0.7 scale (m/px) | Rotation (deg) | Translation [Z, X] (m) | Fit RMS (m) | Original check RMS (m) |
|---|---:|---:|---|---:|---:|
| A | 0.146228261 | +0.201037 | (-147.532632, -128.614403) | datum | — |
| B | 0.148620543 | +0.201037 | (-151.004299, -26.984459) | 0 by construction | none in original fit |
| C | 0.148898719 | +0.189568 | (-151.125887, -61.995777) | 0.155 | 0.680673 |
| D | 0.148945320 | +0.297178 | (-150.853092, -94.628936) | 0.177 | 1.115460 |

Original fit and held-out metrics are independently reproduced from the code, not reverse-engineered from rounded published RMS. Original Figure 76 local map remains unchanged (0.217824739 Plate IV px/Figure px; 2.408 px check RMS from the prior report). It must be composed with a candidate D map, not recalibrated by matching a room dimension.

## 3. Mathematical model

Source point p=(u,v) (pixel top-left origin); target q=(Z,X), longitudinal forward; transverse starboard. The browser's coordinate order is [X,Z], so explicitly swap at the interface. Heights Y are independent.

A general transform is q = M_d p + t_d for deck d.

- **Similarity:** M = [[a,-b],[b,a]], where scale s=sqrt(a²+b²), rotation θ=atan2(b,a), translation t; 4 unknowns per deck. Orientation-preserving and angle-preserving.
- **Affine:** M = [[a,b],[c,d]], t unrestricted; 6 unknowns per deck. Allows different column norms (axis scales) and nonorthogonal axes (shear). Reject singular or reflected maps. A low fit residual is not evidence that the historical deck is physically sheared.
- **Constrained least squares:** keep A fixed. Minimise the sum of squared Euclidean tie residuals over fitted tie set F:

  `min Σ_(i,j,k in F) || M_j p_jk + t_j − M_i p_ik − t_i ||²`

  with M_B=M_C=M_D as an exact constraint for the single Plate IV scan. Distinct deck-row translations remain free. Shared similarity has 2 common matrix parameters plus 6 translations (8 unknowns); shared affine has 4 plus 6 (10 unknowns). Independent simultaneous similarity and affine have 12 and 18 unknowns. Sequential fits are included separately for the chain protocol.

  The equality constraints are implemented by reusing one design block, equivalent to eliminating the equality-constrained variables. SVD-backed least squares (NumPy) operates on p'=(p−row centre)/500 to reduce numerical conditioning, with explicit rank and orientation checks. For a similarity the point design block is [[u',−v'],[v',u']]; for an affine it is [[u',v',0,0],[0,0,u',v']]. A lower row enters with positive sign, the upper row negative; fixed A moves to the right-hand side. No LOA, beam, dining, reception or staircase *dimension* is fitted.

- Residual e = lower mapped point − upper mapped point, in [ΔZ,ΔX]. RMS = sqrt(Σ||e||²/n). Distances are per correspondence, not per coordinate. Point weighting is equal for primary results; optional equal-feature/link weighting gives identical audited shared similarity because every fitting feature has four corners. Common A observations introduce correlation, so unweighted LS is a transparent geometric comparison, not a calibrated stochastic estimator. Rank and condition are reported for the normalised design, not an unscaled normal matrix.

## 4. Two comparison protocols (do not pool them)

### 4.1 Legacy-plus: preserve original fitting and checks

12 original fit pairs (2 A–B, 6 B–C, 4 C–D) and eight original held-out C/D checks preserved. Add four A–B fit pairs at the *inner* forward boiler casing, ten A–B check pairs at the aft boiler/engine/No. 2 casing, and eight direct A–C/A–D check pairs at the aft boiler casing: 16 fit and 26 held-out pairs in total. Coordinates are recorded by point in the manifest. Same source, same physical feature may recur on different links; these are distinct link observations, not independent surveys. All models use exactly the same check set inside a protocol.

| Model | Fit RMS (m) | Held-out RMS (m) | Max held-out (m) | Normalised condition |
|---|---:|---:|---:|---:|
| v0.7 (evaluated on expanded points, not refitted) | 0.481 | 0.733 | 1.541 | — |
| Sequential similarity | 0.208 | 0.776 | 1.525 | — |
| Sequential affine | 0.207 | 0.775 | 1.519 | — |
| Joint independent similarity | 0.208 | 0.775 | 1.525 | 9.21 |
| Joint independent affine | 0.207 | 0.775 | 1.520 | 123.76 |
| Constrained shared similarity | 0.214 | 0.768 | 1.515 | 5.77 |
| Constrained shared affine | 0.214 | 0.767 | 1.515 | 50.34 |
| Shared similarity, legacy fit only | 0.481* | 0.725 | 1.530 | 5.77 |

*Fit column evaluated on the same expanded fit points for comparability; legacy-only uses 12 fitting points, not the four new A–B pairs. Improved fit does NOT imply improved predictive performance. A conventional switch to affine is not justified.

### 4.2 Audited homologous-feature protocol (exploratory)

Visual inspection suggests some older corner labels refer to adjacent ventilation/service partitions rather than exactly the same vertical casing boundary. Notable examples:
- In Plate IV the D old No. 2 aft check (1118,610) is near the inner casing boundary at x≈1120; corresponding C x=1108 is at a neighbouring fan/vent partition, not the inner edge at x≈1126. An ~10 px longitudinal mismatch can create ~1.5 m error without scale being wrong.
- The old forward boiler-space check x=1478 can designate different outside service/cabin boundaries across rows. The new inner boiler corners use the enclosing rectangular casing itself. Engine outer and inner aft edges also differ.
- Stair outlines change across floors. Retain old stair features as diagnostics, not unquestioned vertical control points. The interpreted stairs themselves are not historical measurements.

Use direct A->B/C/D ties from **two consistently identifiable inner boiler casings** (aft and forward), each four corners; 24 fit ties. Hold out entire other features (No. 2 boiler, engine inner aft and legacy stairs): 24 held-out ties, none of their groups appears in the training set. See [audited-data.json](audited-data.json) and [prepare_audit.py](prepare_audit.py) for every point and split. This avoids serial propagation of metre coordinates and ensures no fit on held-out feature groups. Candidate development was prompted by initial residuals, so this is an exploratory model-selection validation, not an untouched prospective test. Approximate readings (centre of printed lines; roughly 2–3 px) are from the same historical drawing and not surveyed control points.

| Model | Fit RMS (m) | Feature-held-out RMS (m) | Max (m) | Normalised condition |
|---|---:|---:|---:|---:|
| v0.7 | 0.625 | 0.746 | 1.257 | — |
| Joint independent similarity | 0.195 | 0.499 | 0.918 | 2.30 |
| Joint independent affine | 0.191 | 0.499 | 0.913 | 25.66 |
| **Shared similarity** | 0.324 | **0.441** | 0.717 | 1.83 |
| Shared affine | 0.324 | 0.440 | 0.707 | 17.22 |

Shared affine's 0.001 m check improvement is not meaningful at the digitisation resolution. Shared similarity preserves plan shape and uses two fewer parameters. Neither model should yet replace v0.7.

![Held-out radial RMS for the two distinct protocols](results/residual-rms.svg)

![Signed longitudinal and transverse audit residuals](results/residual-components.svg)

The candidate improves the audited A-D direct checks (1.042 -> 0.469 m) and engine-inner-aft group (1.115 -> 0.355 m), but the held-out aft staircase group worsens from 0.101 to 0.548 m. Important original v0.7 held-out diagnostics (same original points, no replacement): B–C **0.681 -> 0.584 m**, C–D **1.115 -> 1.207 m**. The latter is a real regression on the original metric even if the correspondence is questionable. The original check sets overlap broader features with the new protocol; call them diagnostics, not untouched independent validation.

## 5. Independent NARA drawing and absolute scale proxy

The recovered A/B NARA data (two staircase fit points and four held-out perimeter points each) replicate v0.5. Newly read C has two staircase fit pairs, six inner casing checks and two C outline bow/stern checks. NARA has no D row. C NARA fit samples (1032,1930) and (1610,1934) vs Shipbuilder C (752,412) and (1239,412). The eight held-out points, exact sample resize, provenance and labels are in [control-data.json](control-data.json) and [add_nara_c.py](add_nara_c.py). Only the original Shipbuilder controls enter the calibration objective; no NARA data influence it.

Two diagnostics:
1. fit a separate free similarity to the two stair pairs on each candidate deck; that absorbs longitudinal scale differences and cannot prove absolute metre accuracy;
2. estimate independently from the NARA *profile* LOA (approximate x=237 to 2426, excluding flagstaffs): 269.06/2189 = 0.1229146 m/px. Keep that scale fixed, fit only rotation/translation to the same stair pairs, and hold out the same checks. This is a diagnostic of absolute scale using a scope-compatible **hull profile** span, not a constraint involving the C deck outline. The NARA C centreline ends (239,1925) to (2412,1941) yield rough 267.10 m at that proxy scale. This is an approximate second-source comparison, not a measured as-built length or a correction target. The scale depends on hand-read profile ends, scan distortion and drawing revision.

| Deck | N / checks | Free v0.7 RMS | Free candidate RMS | Fixed proxy v0.7 RMS | Fixed proxy candidate RMS |
|---|---:|---:|---:|---:|---:|
| A | 2 / 4 | 1.615 | 1.615 | 0.849 | 0.849 |
| B | 2 / 4 | 1.869 | 1.850 | 2.884 | 2.269 |
| C | 2 / 8 | 1.033 | 1.020 | 2.186 | 1.427 |
| D | — | — | — | — | — |

Free C internal six-point RMS is 0.480 -> 0.474 m; outline 2-point RMS 1.890 -> 1.868 m. NARA C remains poor at the ends; improves with the fixed proxy, not enough for historical certification. Fixed proxy fit-anchor RMS is nonzero by design (A unchanged 0.815, B 0.815 -> 0.448, C 0.734 -> 0.300 m). No absolute survey accuracy is implied.

![Independent-drawing validation](results/nara-validation.svg)

## 6. Before-and-after dimensions and root-cause assessment

All candidates transform the exact existing pixel geometry. C extents are axis-aligned Z span and X span of the original C outline ring, not full ship dimensions. D dining uses (910,630)->(1150,630), 240 px; reception/entrance-plus-stair proxy (1150,630)->(1320,630), 170 px. Report Euclidean horizontal segment lengths as v0.7 did. Approximate proxy endpoints are not independently established architectural surfaces; 1912 inquiry gives longitudinal room occupation.

| Quantity | Reference and scope | v0.7 (m) | Shared similarity (m) | Shared affine (m) | Similarity − ref (m) |
|---|---|---:|---:|---:|---:|
| C outline Z extent | 269.060 ship LOA | 274.722 | 271.433 | 271.447 | +2.373 |
| C outline X extent | 28.194 ship beam | 29.147 | 28.905 | 28.724 | +0.711 |
| D dining span | 34.138 (112 ft), 1912 | 35.747 | 35.308 | 35.310 | +1.170 |
| D dining span | 34.747 (114 ft), 1911 | 35.747 | 35.308 | 35.310 | +0.561 |
| D reception/stair proxy | 25.298 (83 ft), 1912 | 25.321 | 25.010 | 25.011 | -0.289 |

![Differences against reference values (never fitted)](results/dimension-comparison.svg)

**Identified:** common scale propagation through v0.7's two-point B fit is important. A scale is 0.146228261 m/px, B 0.148620543, C 0.148898719 and D 0.148945320. Candidate Plate IV scale 0.147116382 is ~1.2% below old C/D. It reduces the C LOA excess by 58%, C beam excess by 25%, and 1912 dining excess by 27%. Rotation also changes the outline's axis-aligned spans; not all these reductions are pure scale effects.

**Not one uniform scale problem:** v0.7 dimension-specific scale multipliers required to force agreement are 0.97939 (length), 0.96731 (width), 0.95498 (dining), 0.99912 (reception). They cannot simultaneously be a common similarity, even ignoring scope. A different reference 1911 dining length alone shifts comparison by 0.6096 m. Reception of 54 ft in 1911 explicitly excludes the staircase; 83 ft in 1912 includes it. The 1911 plan and 1912 inquiry also represent potentially different arrangements. The full C deck should not physically exceed the ship's hull envelope in plan, but the LOA/beam are only bounds here, not equalities. The deck outline measurement and hull's moulded/extreme beam or sheer surface cannot be assumed identical. No forced squeeze or invented trace.

**Source drawing distortion/registration ambiguity:** both plates show visibly imperfect scans/folds. Slight anisotropy of the fitted affine matrix is plausible, not uniquely attributable to scanning, printing, drawing scale, real casing changes, or point reading. In the audited affine fit, common longitudinal scale 0.147126 and transverse 0.146194 m/px, axes near 89.875°; no significant held-out improvement over similarity. The old C/D check discrepancy contains possible landmark definition errors, evidenced by visible ventilation walls. More independent evidence required before asserting systematic affine distortion or precise final dimensions.

## 7. Robustness and extrapolation

1000 seeded trials, 2 px Gaussian perturbations per axis on **fit readings only**, correlated when the same deck pixel is reused (including shared A readings), exact A metric datum preserved. Distinct observations assumed independent for stress testing, not a calibrated error distribution. 2.5–97.5% quantiles are *sensitivity ranges, not confidence intervals*. No failed solves.

| Candidate | C length range (m) | C width range (m) | D dining range (m) | Held-out RMS range (m) |
|---|---|---|---|---|
| Shared similarity | 269.688–273.221 | 28.631–29.634 | 35.081–35.540 | 0.373–0.673 |
| Shared affine | 269.739–273.287 | 26.396–30.808 | 35.086–35.551 | 0.388–0.693 |

Independent affine C width 26.410–31.830 m. The transverse measurements are particularly weak because fitting samples are concentrated near the centreline. Leave one entire fitted casing group out: shared similarity predicts C length **265.03–265.06 m**, excluded-feature RMS **1.84–1.85 m**; shared affine **263.29–263.47 m**, excluded-feature RMS **2.24–2.29 m**. This demonstrates severe scale leverage and the danger of interpreting a small local residual as full-deck accuracy. Do not prefer an extrapolation just because it coincides with LOA.

Absolute accuracy requires appropriate independently measured transverse and fore/aft station references and a stable datum. Consider a source-level scanner calibration (if a scale bar/dimensioned frame grid is available), separately estimate page distortion using repeated consistent frame lines, wider controls near ends and sides, independent re-digitisation by a second reader, and matched 1912 engineering dimensions only where the measurement definitions and revision agree. Record confidence/weight per feature, not just each corner. No higher-order warp recommended on current evidence.

## 8. Proposed source change (review only)

Generated candidate matrices and translations: [candidate-data.mjs](candidate-data.mjs) and [results/candidate.json](results/candidate.json). In [Z,X] order, shared matrix:

```
[ 0.147112925826  -0.001008415148 ]
[ 0.001008415148   0.147112925826 ]
```

Scale 0.147116382 m/px, rotation +0.392739°. Translations:
- B: (-149.416266, -27.392419)
- C: (-148.590837, -61.959923)
- D: (-148.297194, -94.066815)

A unchanged. [candidate-registration.mjs](candidate-registration.mjs) implements pure map/inverse and proposed source-to-app wrappers. For existing world geometry p, invert T_old to source pixels and apply T_new; heading must use transformed look direction. Preserve original pixels and provenance rather than repeatedly warping world data. Never apply a blanket transform to explicitly metre-dimensioned historical constraints, elevations, schematic furniture widths/radii, clearance, stair widths, vertical risers, or 192 ft A weather screens. Maintain the 1911 and separate indicative 1912 A/B variants and keep the v0.3 outline survey unchanged pending its own calibration.

[dry-run.mjs](dry-run.mjs) clones both v0.7 variants, transforms the plan only, checks original observer radius against mapped segments, obstacles and boundaries, and checks wall locations/obstacle vertices. It does not change application state or export paths. All 47 1911 and 44 indicative 1912 viewpoints pass standability; no mapped wall sample/obstacle vertices outside deck boundaries, counts and fixed heights unchanged. This is a horizontal clearance stress test, not a production model or a proof of perfect navigation. No UI, furniture rendering, stair walklines or sections have been migrated.

Original landing positions move by up to 0.378 m, greater than the existing 0.35 m enter-stair tolerance. C–D landing plan separation changes 1.998 -> 1.743 m. See [dry-run results](results/dry-run.json). Do not simply swap a new transform into the app: if approved, rebuild interpreted stair runs and common B–C turn using new endpoints; deduplicate shared flights; retest reversible transitions, route clearance, section and SVG exports. Keep the nominal levels A 26.470946, B 23.537139, C 20.636670, D 17.436270 m unchanged. The A/B and B/C 9 ft reported separations vs existing 2.934 and 2.900 m remain a separate vertical-calibration matter; C/D central 3.2004 m is by design (10 ft 6 in), not evidence of resolved sheer.

## 9. Reproduce and review

From the repository root, use Python 3.11+ and Node 22+ (analysis tested with Python 3.12, NumPy 2.3.5, Matplotlib 3.10.8, Node 24.24.0). Python is used for the offline numerical investigation and plots; dependency-free JavaScript fits the existing browser workflow. No runtime dependencies added to the application.

```sh
cd research/titanic-v08
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
# Optional: reconstruct the recorded inputs from the unchanged v0.7 modules.
node extract-v07.mjs > recovered.json
python prepare_data.py
python prepare_audit.py
python add_nara_c.py
# Test first, then reproduce results.
python -m unittest -v test_calibration
python analyse.py
node --test test-candidate.mjs test-dry-run.mjs
node dry-run.mjs > results/dry-run.json
cd ../..
node --test tests/titanic-world-v7.test.mjs
```

Outputs: [all residuals CSV](results/residuals.csv) (signed components, link, point ID, role, both pixel positions), [full numerical summary JSON](results/summary.json) (transforms, rank, condition, all models, NARA results and sensitivity); four SVG plots above. [Verification log](results/verification.txt). These are numerical results on the recorded coordinate tables; no original/private scans are required to reproduce the fit. To independently repeat digitisation, obtain the checksummed source editions using the catalogue; a second reader should not see current candidate residuals until the new controls are frozen.

**Review gate:** approve the methodology (not publication); gather truly independent and wider engineering control points and resolve the C outline scope/error and C–D old landmark conflicts; only then implement an isolated v0.8 browser model and run the whole existing regression suite, generated-example comparisons and real Safari/iPad tests. No historical variant or geometry has been discarded or altered in the published version.

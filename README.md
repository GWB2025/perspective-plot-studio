# Perspective Plot Studio

A small, dependency-free browser application for walking through original
architectural worlds and turning the current perspective into pen-plotter
drawings. Version 0.7.0.

## Run

- Hosted: https://gwb2025.github.io/perspective-plot-studio/ (once Pages is deployed).
- Local: clone this repository, then serve its root with Python 3:

```sh
git clone https://github.com/GWB2025/perspective-plot-studio.git
cd perspective-plot-studio
python3 -m http.server 8000
```

Open http://localhost:8000/ in your browser. Modern Safari, Chrome or Firefox
supports the required ES modules and Canvas APIs. Do not open index.html directly
from Finder: the browser may block local module imports. No npm install is
required for the application.

## Titanic World (v0.7)
 
Open **Titanic World** from the Studio header, or visit [the demonstration](https://gwb2025.github.io/perspective-plot-studio/titanic.html) when Pages is deployed. The exterior is an original procedural 3D mesh in metres, with hull stations, stepped superstructure, four raked funnels, masts, lifeboats and aperture linework. Main dimensions are based on the [Titanic International Society's fact sheet](https://titanicinternationalsociety.org/wp-content/uploads/2020/02/titanic-fact-sheet.pdf): overall length 882 ft 9 in (269.06 m), beam 92 ft 6 in (28.194 m), keel to funnel top 175 ft (53.34 m).

- Drag the exterior to orbit, scroll to change distance, use the keyboard arrows
  when the canvas is focused, or use the sliders (including on an iPad).
- Select bow quarter, broadside, stern quarter or high view. These are perspective
  viewpoints, not orthographic engineering drawings.
- Toggle hidden-line and wireframe modes and export the current viewpoint at
  physical page size. A4 landscape with a 0.36 mm nib is recommended initially.
- Walk inside two **schematic partial deck sections** via the Go inside links:
  A Deck promenade/cabins/lounge; D Deck reception/cabins/dining area. They are
  also available in the main Studio environment menu. Their collision-aware
  plans reuse the established rectangular world format and can be saved/imported
  as JSON. Each interior is a separate model; there are no actual stair
  connections or automatic transitions between interior and exterior.
- Ready-to-plot [bow](examples/titanic-bow.svg), [broadside](examples/titanic-broadside.svg),
  [stern](examples/titanic-stern.svg), and [high view](examples/titanic-above.svg)
  A4 samples are provided, plus [A Deck](examples/titanic-deck-a.json) and
  [D Deck](examples/titanic-deck-d.json) JSON.

### v0.7: full-length C study, D reception and dining, four connected decks

Open [Historical interiors](https://gwb2025.github.io/perspective-plot-studio/a-deck.html).
Select C or D Deck, or use the A–B–C–D interpreted Grand Staircase. C Deck now
covers the continuous outline bow to stern, with sixteen viewpoints including
the aft third-class rooms, second-class library and both wells. Unverified
crew machinery, hatches and cabin/service groups are blocked. The forward
well is accessible via its named viewpoint, not an invented door through
the first-class house. This is a compartment-level study, not a complete
cabin inventory or class-access simulation.

D Deck covers the first-class dining/reception, entrance and adjacent cabin
slice. The 1912 inquiry's central 10 ft 6 in separation from C is used for the
new level. The earlier levels and plate geometry remain approximate.
At C landing choose either B branch or descend to D; both directions work.

The 1911 *Shipbuilder* Figure 76 (PDF page index 264) is an independently
drawn room-scale plan, registered against Plate IV. It supplies 27 sampled
table centres and shapes (23 dining, four reception), two inner aisle
openings and four recessed bay dividers. Chair placements (105 sample
chairs), dimensions, other furnishings, glazing patterns and stair detail
are illustrative, not a claim to reconstruct all seats or historic ornament.
The figure's caption calls the room C Deck but the matching casing and
stair geometry and report place these rooms on Saloon Deck D.

C and D alignment now uses six and four fit controls respectively, with
held-out checks. C's held-out RMS improved from 0.728 m to 0.681 m; D's is
1.115 m. These are visual checks within a single contemporary publication,
not independent 1912 survey data. Full-outline scale discrepancies are
documented rather than hidden. Both historical variants share the new C/D
studies; 1912 A/B modifications remain separately labelled.

Try the new plots:
- [C Deck plan](examples/titanic-v07-c-deck-plan.svg),
  [library](examples/titanic-v07-c-library.svg),
  [forward well](examples/titanic-v07-c-forward-well.svg),
  [aft well](examples/titanic-v07-c-aft-well.svg),
  [C cabin](examples/titanic-v07-c-cabin.svg)
- [D Deck plan](examples/titanic-v07-d-deck-plan.svg),
  [reception](examples/titanic-v07-d-reception.svg),
  [dining saloon](examples/titanic-v07-d-dining.svg),
  [D cabin](examples/titanic-v07-d-cabin.svg),
  [C–D stairs](examples/titanic-v07-cd-staircase.svg)
- [Full section](examples/titanic-v07-section-full.svg),
  [staircase section](examples/titanic-v07-section-staircase.svg),
  [dining section](examples/titanic-v07-section-dining.svg)

See the [v0.7 source and validation record](reference/titanic/v0.7-validation.md)
for trace decisions, registration results, dimensional comparisons,
licensing enquiry and software verification.

### v0.6: C Deck, branching Grand Staircase and the 1912 evidence study

Open [Historical interiors](https://gwb2025.github.io/perspective-plot-studio/a-deck.html).
Select A, B or **C Deck · forward accommodation**. C is a deliberately limited
forward first-class entrance/accommodation slice registered to Plate IV. Walk
around the purser/enquiry office frontage, either cabin corridor, and a single
illustrative furnished cabin. The remaining C Deck and exact cabin numbers
are not reconstructed.

- **Navigation:** choose a Grand Staircase landing; at B starboard, choose
  A or C. At C, select which branch to ascend. The two lower flights share a
  return path; treads, landings and geometric balustrade motifs are interpreted.
- **Historical model:** switch between the 1911 shared-design trace and a
  separately labelled 1912 evidence study. The latter adds 58.5216 m A Deck
  weather screens per side and indicative blocked B accommodation/restaurant
  extensions. It is NOT an authenticated 1912 deck plan. No archive scan is
  reproduced or traced into this study.
- **Fittings:** simplified tables, writing furniture, bed and wardrobe with
  collision footprints. Type and location context are historically supported;
  dimensions and exact placements are illustrative.
- **Section:** move the transverse cut across the three modelled deck levels.
  The orthographic section preserves metric scale, shows the projected observer
  and dashed stair guides, and can be exported as an SVG.
- **Samples:** [C Deck plan](examples/titanic-v06-c-deck-plan.svg),
  [C cabin](examples/titanic-v06-c-cabin.svg),
  [B–C staircase](examples/titanic-v06-bc-staircase.svg),
  [section](examples/titanic-v06-section.svg),
  [1912 A promenade](examples/titanic-v06-1912-a-promenade.svg),
  [1912 B study plan](examples/titanic-v06-1912-b-study.svg).

See the [v0.6 validation and evidence record](reference/titanic/v0.6-validation.md)
for independent archival facts, trace decisions, registration and limitations.
Prior v0.5 example files and modules remain reproducible.

### Connected historical decks (v0.5 baseline)

Open [Historical A & B Decks](https://gwb2025.github.io/perspective-plot-studio/a-deck.html).
Select A or B and a named viewpoint. B Deck is the central bridge portion of
Plate IV, not the disconnected poop/forecastle. Its 52 wall segments, 19
nominal openings and 33 blocked areas represent the principal 1911 public
spaces, service casings, cabin bands and promenades. There are 22 viewpoints
across both decks, including the two staircase landings.

B is locally registered to A by common fore/aft staircase controls. Their
alignment is provisional and not a change to the v0.3 outline survey. The
forward A–B Grand Staircase has a 2.934 m nominal drop, two flights (nine
estimated risers each), a turning platform, treads, railings and balusters.
Choose **Grand Staircase · A landing** or **B landing**, click the enabled
stair access button and hold W / the forward touch arrow. S reverses movement.
The camera follows the actual 3D connector continuously; lateral navigation
is constrained to its walk line. At the other landing normal collision-aware
walking resumes. All other stairs and lift shafts remain blocked.

The view includes estimated door lintels, window apertures on B's
documented promenade screens, stair columns and public-room panelling.
Enable panel hatching for more plot detail. Single-pen export remains the
default; architectural stroke grouping is optional. Physical line width
requires the relevant nib(s), not simply SVG stroke-width settings.

**Independent archive comparison:** NARA 5722336, a court record labelled
S.S. TITANIC, is catalogued 1912 (scan metadata circa 1910). The original
33.2 MiB image was acquired and checksummed. It shows revised A/B
arrangements, including the enclosed forward A promenade and private
promenades on B. Toggle the comparison markers on the map. They are
indicative, not model input or plot geometry. Two fit points per deck and
four independent controls per deck produce RMS check errors of 1.61 m
(A) and 1.87 m (B); not adequate for an engineering survey or 1912 as-fitted
certification. The digital record is marked US public domain, with other
jurisdictions not established here, so the original scan is retained privately
and only factual registration measurements published. See
[v0.5 source and validation record](reference/titanic/v0.5-validation.md).

Try the new SVG samples:
[B Deck plan](examples/titanic-1911-b-deck-plan.svg),
[B restaurant](examples/titanic-1911-b-deck-restaurant.svg),
[B promenade](examples/titanic-1911-b-deck-promenade.svg),
[A lounge panelling](examples/titanic-1911-a-deck-lounge-detail.svg),
[Grand Staircase](examples/titanic-1911-grand-staircase.svg).
The 1911 baseline is deliberately retained; the revised 1912 B Deck layout
has **not** been adopted, and no actual Titanic stair detail or furniture
is claimed. Original v0.4 plan and perspective examples remain available.

### Walkable historical A Deck (v0.4 baseline)

Open [Historical A Deck · 1911](https://gwb2025.github.io/perspective-plot-studio/a-deck.html)
from the Go inside panel. This is the first source-traced walkable interior:
195 wall segments, 61 nominal door gaps (14 discernible door symbols and
47 interpreted openings), 11 blocked spaces and 11 starting viewpoints.
Explore the Smoking Room, Lounge, Reading and Writing Room, palm court,
first-class entrances, corridors and promenade. A Deck is registered to the
v0.3 survey in global metres; arbitrary-angle walls now permit non-rectangular
bays and stepped partitions. Swept-disc collision handles continuous movement,
wall sliding, door gaps and deck-perimeter barriers.

The plan tracks the observer and heading, differentiates blocked spaces from
walls and distinguishes discernible doors from interpreted gaps. The perspective
and orthographic plan export at physical paper size. Ready-to-plot A4 samples:
[whole deck plan](examples/titanic-1911-a-deck-plan.svg),
[Smoking Room](examples/titanic-1911-a-deck-smoking.svg),
[Lounge](examples/titanic-1911-a-deck-lounge.svg) and
[Reading and Writing Room](examples/titanic-1911-a-deck-reading.svg).

This is an interpretation of the 1911 shared design, **not a verified April
1912 as-fitted model**. Cabin subdivisions, door widths and wall heights are
approximate; the forward promenade enclosure specific to Titanic in 1912 is
not represented. In the v0.4 baseline, staircases are barriers; the v0.5 historical walkthrough now adds one guided forward A–B connector. Furniture,
windows, deck sheer, camber and fine architectural details are not represented.
The [validation record](reference/titanic/a-deck-validation.md) separates
evidence, estimates and known omissions. The earlier illustrative models and
historical outline survey remain available.

### Historical deck survey (v0.3)

Select **Historical deck survey · 1911** in the model selector or open the
[historical survey directly](https://gwb2025.github.io/perspective-plot-studio/titanic.html?model=survey).
Ten nominal levels (Boat, A–G, Orlop and tank top) are drawn from the actual
1911 *Shipbuilder* general arrangement plates III–V; nominal elevations
are estimated using Plate VII. Select a single deck or the whole stack.
The first measured A/D room footprints are included. The 1911 drawings
represent the shared Olympic/Titanic design, not confirmed April 1912 geometry.
The survey linework is approximate, flat, and not itself walkable; it does not replace the
schematic exterior or original interior demos. Exported SVGs preserve the
source and accuracy note. Samples: [all levels](examples/titanic-1911-survey-all.svg)
and [A Deck](examples/titanic-1911-survey-a.svg).

The [historical source register](reference/titanic/) includes acquisition
digests, licence status, plate/page references, registration procedure and
remaining research. Only the public-domain-marked 1911 plates were traced;
permission-pending sources are not redistributed. An enquiry for original
Titanic-specific yard 401 plans has been sent to the Harland & Wolff archive.

**Accuracy and provenance:** The original exterior/interior models remain
a schematic software demonstration, not a historically accurate digital twin. The hull stations, deck levels, fittings,
and room layout were authored specifically for this project and are illustrative;
no third-party meshes, game geometry, textures or archival scan files are
distributed. The original schematic partial interiors do not share a global coordinate frame
with the exterior yet. The v0.4 historical A Deck uses the survey datum. Detailed historical research, general 3D model import,
orthographic/section views and inter-deck navigation remain future work.

## Walk and plot

1. Select **North Gallery** or **Lightwell** from Environment.
2. Use W/S to walk forwards/backwards, A/D to strafe, arrows or Q/E to turn,
   R/F to look up/down, or drag in the perspective canvas. Click the canvas
   if a form control has keyboard focus. The on-screen controls also work with touch;
   press and hold to move. Level restores horizontal gaze.
3. The floor plan tracks position, heading, a viewing cone and optional trail.
4. Choose Hidden line for clean projected edges, or Wireframe to study the
   underlying structure. Near geometry masks more distant edges in Hidden line.
   If a featureless wall covers the view, there may be no visible lines.
5. Choose paper, orientation, margin and pen width. Export SVG captures only
   the projected geometry, with dimensions in millimetres. The display is
   proportionally fitted into the page without distortion.
6. Open the exported SVG in [SVG Plotter TA4](https://github.com/GWB2025/svg-plotter-ta4)
   or another SVG-compatible plotting program. Select actual size, verify the
   preview, calibrate and plot. Suggested first experiment: A6 landscape
   (148 × 105 mm), 5 mm margin, 0.36 mm EF nib.

## Original world format

Import JSON using the toolbar. A world describes a rectangular plan with
cells of equal size. Hash characters represent solids; capital letters refer
to zones which define the floor and ceiling heights in metres. X increases
to the right on the plan, Z downwards, and Y upwards. Yaw is in degrees,
clockwise from positive Z in the camera convention (+90° faces positive X).
The map has a maximum size of 24 × 24 cells and 180 open cells; cell size
is 1–5 m. The start position must accommodate the observer. The input is
validated and unsupported formats are rejected.

```json
{
  "name": "Study",
  "cellSize": 2,
  "zones": {"A": {"floor": 0, "ceiling": 3}},
  "rows": ["#####", "#AAA#", "#AAA#", "#####"],
  "start": {"x": 3, "z": 3, "yaw": 0}
}
```

Save world downloads the selected definition, not the current camera position.
See [examples](examples/) for both original worlds and their starting SVG views.

## Architecture and TDD

The core is written in JavaScript ES modules, chosen for an immediately
available Mac/iPad browser workflow without a build tool or runtime packages.
A Rust/WASM core remains an option if profiling identifies a need.

- `src/world.mjs`: schema validation, disc collision with wall sliding,
  step height (0.24 m) and headroom, architectural geometry and feature edges.
- `src/projection.mjs`: world-to-camera transformation, perspective projection,
  six-plane view-frustum clipping, projected polygon occlusion, visible edge intervals.
- `src/export.mjs`: physical page fitting, SVG path serialisation, duplicate
  removal and pen-down distance.
- `src/worlds.mjs`: original test environments.
- `src/app.mjs`: browser interaction, rendering, navigation and downloads.
- `src/titanic.mjs`: general triangle-based mesh builder, procedural Titanic exterior,
  constrained orbit camera and two validated interior definitions.
- `src/titanic-app.mjs`: exterior and historical survey controls, canvas rendering and physical SVG export.
- `src/titanic-survey-data.mjs` / `src/titanic-survey.mjs`: source-traced survey control points, calibration, validation and linework.
- `src/interior-geometry.mjs`: arbitrary-angle wall paths, gap compilation, swept-disc collision and polygon barriers.
- `src/titanic-a-deck-data.mjs` / `src/titanic-a-deck.mjs`: hand-traced Plate III wall paths, source evidence, metric model, viewpoint stations, plan projection and provenance-aware SVGs.
- `src/registration.mjs`: metric similarity registration and independent residuals.
- `src/staircase.mjs`: vertical connector, physical treads/risers and guided bidirectional movement.
- `src/titanic-b-deck-data.mjs` / `src/titanic-decks.mjs`: B Deck source trace, shared registration, A/B staircase, archival comparisons and exports.
- `src/architectural-detail.mjs`: actual window apertures, panel geometry, hatch strokes and lintels.
- `src/a-deck-app.mjs`: historical A/B browser controller, continuous level/stair walking, plan and perspective exports.
- `tests/titanic-survey.test.mjs`: calibration, provenance, levels, bounds, selection and physical SVG output.
- `tests/titanic.test.mjs`: test-first hull dimensions, triangulation, camera aim,
  clipping, occlusion, SVG output and interior coverage/collision.

Camera coordinates are transformed with yaw and pitch; a camera-space point
(X,Y,Z) projects as (fx X/Z, fy Y/Z), with Z positive and the focal scale
derived from field of view. Reciprocal depth 1/Z is affine within a planar
projected face. Hidden-line removal intersects each edge with projected
convex face half-planes and removes the intervals whose face depth is strictly
nearer. Adjacent coplanar tessellation edges are discarded during mesh
construction. This produces vector geometry directly, rather than tracing
raster pixels.

Tests were written first for projection, clipping, occlusion, collision and
export, followed by implementations and integration tests. With Node.js 22+
installed, run:

```sh
npm test
npm run example
```

74 unit/integration tests currently cover the mathematical components,
two original environments, Titanic exterior and both partial decks, a range of headings and pitches, navigation,
historical A Deck door/route collision and browser-controller tests,
and physical SVG exports. The example command regenerates the JSON and SVG
files deterministically. GitHub Actions runs the regression suite.

## Scope and next steps

This is a first prototype, not a full 3D game engine. Original walkable interior geometry is
rectilinear 2.5D (one floor and ceiling per cell). The historical A Deck engine
adds arbitrary-angle walls, two flat nominal levels and a guided vertical connector, but not general-purpose multi-floor navigation, curved walls or textures. The exterior uses unrestricted
triangles and explicit feature edges, but is not a walkable 3D mesh. There is no direct USB plotter
control; SVG Plotter TA4 performs hardware communication. Browser responsiveness
and physical plotting should be validated on the target Mac/iPad and T-A4.
Next steps: validate the archival drawing revision and improve frame-control registration, build Titanic-specific A/B arrangements, refine room openings and fit-out, add C Deck and an independently measured branching stair connector. A visual plan
editor, saved camera views, hatching and plot-path ordering remain useful.

## Acknowledgements

Inspired by Dan Catt's exploration of perspective views as a pen-plotting
medium. This is a distinct, original implementation, developed by Gordon
Brindle with the assistance of ChatGPT. The example plans and geometry were
created for this project; no existing game maps, game assets, game data or
Dan's software have been included. No endorsement or affiliation is implied.

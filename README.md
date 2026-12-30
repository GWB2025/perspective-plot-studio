# Perspective Plot Studio

A small, dependency-free browser application for walking through original
architectural worlds and turning the current perspective into pen-plotter
drawings. Version 0.3.0.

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

## Titanic World (v0.3)
 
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

### Historical deck survey (new in v0.3)

Select **Historical deck survey · 1911** in the model selector or open the
[historical survey directly](https://gwb2025.github.io/perspective-plot-studio/titanic.html?model=survey).
Ten nominal levels (Boat, A–G, Orlop and tank top) are drawn from the actual
1911 *Shipbuilder* general arrangement plates III–V; nominal elevations
are estimated using Plate VII. Select a single deck or the whole stack.
The first measured A/D room footprints are included. The 1911 drawings
represent the shared Olympic/Titanic design, not confirmed April 1912 geometry.
The linework is approximate, flat, and not walkable; it does not replace the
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
distributed. The partial interiors do not share a global coordinate frame
with the exterior yet. Detailed historical research, general 3D model import,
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

49 unit/integration tests currently cover the mathematical components,
two original environments, Titanic exterior and both partial decks, a range of headings and pitches, navigation,
and physical SVG exports. The example command regenerates the JSON and SVG
files deterministically. GitHub Actions runs the regression suite.

## Scope and next steps

This is a first prototype, not a full 3D game engine. Original walkable interior geometry is
rectilinear 2.5D (one floor and ceiling per cell; no stacked rooms, curved
walls, arbitrary oblique walls or textures). The exterior uses unrestricted
triangles and explicit feature edges, but is not a walkable 3D mesh. There is no direct USB plotter
control; SVG Plotter TA4 performs hardware communication. Browser responsiveness
and physical plotting should be validated on the target Mac/iPad and T-A4.
Next steps might include a visual plan editor, saved camera views, oblique walls,
hatching, and plot-path ordering.

## Acknowledgements

Inspired by Dan Catt's exploration of perspective views as a pen-plotting
medium. This is a distinct, original implementation, developed by Gordon
Brindle with the assistance of ChatGPT. The example plans and geometry were
created for this project; no existing game maps, game assets, game data or
Dan's software have been included. No endorsement or affiliation is implied.

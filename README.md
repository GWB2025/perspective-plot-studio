# Perspective Plot Studio

A small, dependency-free browser application for walking through original
architectural worlds and turning the current perspective into pen-plotter
drawings. Version 0.1.0.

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

29 unit/integration tests currently cover the mathematical components,
two complete environments, a range of headings and pitches, navigation,
and physical SVG exports. The example command regenerates both JSON and SVG
files deterministically. GitHub Actions runs the regression suite.

## Scope and next steps

This is a first prototype, not a full 3D game engine. The geometry is
rectilinear 2.5D (one floor and ceiling per cell; no stacked rooms, curved
walls, arbitrary oblique walls or textures). There is no direct USB plotter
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

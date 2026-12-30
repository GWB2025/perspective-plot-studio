# A Deck preliminary walkable trace — v0.4

Dated 30 December 2026. This is a software and source-trace validation record,
not a certification of the ship's April 1912 configuration.

## Source and transform

- SB1911, *The Shipbuilder*, June 1911, Plate III, PDF page 317; archived
  [bound volume](https://archive.org/details/the_shipbuilder_special_numbers_images_201909).
  See catalogue for original acquisition digest and Public Domain Mark 1.0.
- The trace follows the same 1983 × 1008 px coordinate system and calibration as
  v0.3 (render at 108 dpi, unrotated). Increasing u points towards the bow.
  Nominal A Deck height uses Plate VII. X starboard, Y upwards, Z forward.
- Source pixels, path names, opening fractions, evidence classes and obstacle
  rings are retained in [the data module](../../src/titanic-a-deck-data.mjs).
  The geometry is constructed at runtime in metres.
- Trace follows the major longitudinal and transverse division lines and
  stepped/oblique public-room bay outlines. Cabin group partitions are
  schematic simplifications. No modern reconstruction was traced.

## Evidence and approximations

| Component | Treatment |
|---|---|
| Deck perimeter | Same preliminary trace as v0.3, not a fresh certified survey |
| Smoking Room / veranda, Lounge, Reading and Writing Room | Principal wall lines and bays hand traced from Plate III |
| Entrances, passages, cabin bands | Principal lines traced; fine subdivisions simplified |
| 195 wall segments | Approximate centre-lines (zero wall thickness) |
| 61 door gaps | 14 discernible door symbols; 47 inferred/interpreted openings; all widths nominal and not measured against door schedules |
| 11 blocked areas | Stair, lift, casing, service or insufficiently detailed areas; no interiors or vertical access |
| 11 viewpoints | Author-selected valid starting positions and headings, not historical camera locations |
| Vertical model | Flat nominal deck; 2.65 m default partition height, 1.10 m perimeter rails, 1.65 m eye level; estimated, not individually surveyed |
| Detail | No ceiling surfaces, furnishings, glazing, wall thickness, decorative fittings, true sheer or camber |

The 'drawn' opening class means a door symbol is discernible in the 1911 scan,
not a guaranteed measurement or verified 1912 door. Inferred openings may be
historically wrong and are displayed separately in the interactive plan.
The published SVG is a single-colour line drawing, with source and approximation
warning embedded in the description.

## 1912 corroboration

Consulted catalogue and descriptive sources. No 1912 geometry or asset has
been copied into this model.

- [Steamship Historical Society of America, first-class deck plan](https://shiphistory.org/first-class-deck-plan-steamship-titanic/),
  L2021.003.002, circa 1912, covers first-class accommodation (A–E). Catalogue
  identified; reuse rights and engineering precision not established.
- [Royal Museums Greenwich, first-class accommodation plan](https://www.rmg.co.uk/collections/archive/rmgc-object-484148),
  LMQ/1/14/23, dated 20 March 1912. Catalogue identified; request a suitable
  scan and reuse terms before adapting.
- [Encyclopedia Titanica, A Deck](https://www.encyclopedia-titanica.org/titanic-deckplans/a-deck.html)
  corroborates the named public rooms, entrances and promenade. Its account of
  the partly enclosed forward promenade on Titanic indicates an important
  difference from the shared 1911 arrangement. That enclosure is not yet
  modelled. This is an independent descriptive check, not a registered
  plan-to-plan overlay or a source of traced geometry.

The archive enquiry of 29 December remains pending (no relevant reply found
at the time of this update). The layout is labelled 1911, and all 1912
corrections await suitable evidence and clearance.

## Test-driven development and verification

The general segment engine was developed before the source trace.
Tests cover oblique swept-disc intersections, endpoint collisions, door gaps,
wall sliding, valid boundaries and obstacle exclusion, and reproducible mesh
construction. A Deck tests cover source eligibility, perimeter registration,
all station positions and hidden-line rendering, large movements at all
stations, blocked enclosures, physical SVG sizing, and explicit routes:

1. Port promenade to aft entrance and Smoking Room.
2. Port promenade to forward entrance and along the corridor into the Lounge.
3. First-class corridor into Reading and Writing Room.

The browser-controller smoke test runs the real application module using a
minimal DOM and canvas harness, selecting viewpoints, advancing the camera,
and exercising both download modes. It does not replace a layout or touch
test on a physical iPad or Mac. A4 plan and three public-room perspective
SVG examples are generated deterministically, and their rendered plots were
visually checked.

Next: independent 1912 plan comparison with a recorded registration error,
review cabin and door geometry, refine forward enclosure and windows,
then develop a second measured deck and genuine stair transitions.

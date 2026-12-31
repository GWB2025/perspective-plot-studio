# Titanic World historical source register

This register records source identity, exact acquisition checksums (SHA-256),
historical scope and reuse status. Download URLs are retained for reproducibility;
large files and permission-pending scans are deliberately not committed to GitHub.

**Primary reconstruction source:** *The Shipbuilder*, June 1911, special number
for Olympic and Titanic. The [digitised bound volume](https://archive.org/details/the_shipbuilder_special_numbers_images_201909)
is marked [Public Domain Mark 1.0](https://creativecommons.org/publicdomain/mark/1.0/)
by the Internet Archive uploader, and the plans were published in 1911.
Use plates III–V for layouts, and VII for engine-room elevations. PDF page
numbers are one-based in the 342-page bound volume, not printed page numbers.
Archive credit: original publisher The Shipbuilder Press / Gilbert-Wood Press;
digitised copy from the collection of João Gonçalves.

| Plate | PDF page | Content |
|---|---:|---|
| III | 317 | Side elevation, Boat and A decks |
| IV | 319 | B, C, D and E; poop and forecastle |
| V | 321 | F, G, Orlop, Lower Orlop, tank top |
| VI | 323 | Boiler rooms |
| VII | 325 | Engine-room elevation, deck elevations |
| VIII | 327 | Engine-room plan |

**Important:** the plates depict the shared 1911 design, principally Olympic,
not a verified record of Titanic as completed in April 1912. No 1912 layout
changes are inferred without evidence. The plan scans show folds, skew and
possible non-uniform scale; measurements are preliminary.

## Rights boundary

Only SB1911 and ENG1911 are cleared in this register as eligible sources for
public derived geometry. The latter is a PD-labelled 26 May 1911 *Engineering*
side elevation. The cleaned A Deck by Ningyou is CC BY-SA 2.5: it is retained
separately for reference, with credit and licence, not traced into our geometry.
Swiss Society PDFs, museum catalogue and modern plans are **reference only**,
not published assets and not model inputs without explicit clearance.
A catalogue entry is not itself a drawing or permission.

On 29 December 2026 we requested the archive's advice on already-digitised,
Titanic-specific (yard 401) drawings, with licence terms and a quotation for
derived vector/3D geometry and publicly downloadable plots. No fee or terms
were accepted. Pending response, 1911 geometry must always be labelled as such.

See [catalogue.json](catalogue.json) for source links and exact file digests.

## Preliminary measured geometry (v0.3)

The survey is independent of the v0.2 schematic exterior and collision-aware
interiors. Hand-traced pixel control points are in
[`src/titanic-survey-data.mjs`](../../src/titanic-survey-data.mjs); the transform,
validator, and provenance-aware SVG export are in
[`src/titanic-survey.mjs`](../../src/titanic-survey.mjs). Render original PDF
pages at 1.5 px/PDF point (108 dpi, unrotated) to reproduce their coordinate
system: III 1983×1008, IV 2001×1008, V 1968×1008, VII 1409×1008.

- Plate III: scale derived from the hull's apparent extremities (u=92 and
  1932) and published length overall 269.06 m; origin u=1012.
- Plate IV: representative maximum beam of 195.5 px and published beam
  28.194 m, origin near the C Deck longitudinal midpoint u=990.5.
- Plate V: same representative 195.5 px beam, origin near the F Deck
  midpoint u=976.5. Registration across plates IV and V is provisional.
- Plate VII: vertical ratio transferred from the Plate III midship
  Boat-to-keel distance (approximately 202 px) to the engine section
  (v=61 through 947). Each deck uses its nominal level, not true sheer
  or camber. The lower Orlop is catalogued but not plotted separately
  because its independent height and extent are not yet established.
- The centreline on each plan is fitted visually and rotated out before
  translating to metres (X starboard, Y up, Z forward). These measurements
  are hand digitisation estimates, not exact survey control points.

All outlines are closed linework; the model explicitly contains no faces
or walkable floors. In particular, boiler/engine casings and discontinuous
lower decks are not incorrectly made solid. B's bridge, poop and forecastle
are separate components assigned to one nominal level. Three named A Deck
room footprints plus two D Deck dining compartment footprints are first
passes, with detailed walls, doors, floor openings and furnishings omitted.
This is not a direct conversion of the Ningyou image.

Choose **Historical deck survey · 1911** on Titanic World, then select one
deck or all levels. The survey uses wireframe linework; existing camera
presets/controls and SVG export remain available. Exported files contain
source attribution and an explicit 1911/1912 accuracy warning in SVG
descriptions; the descriptions add no plotter strokes.

**Validation:** automated tests cover source eligibility, sheet identity,
calibration axes, valid coordinate bounds, ordered levels, ring validation,
deduplicated edges, per-deck filtering, projection and SVG dimensions/
provenance. These are software checks, not a certification of historical
accuracy. A subsequent pass should register original yard 401 plan sheets
using common structural frames, trace openings, separate rooms, validate
door/stair connections, and compare the 1911 design with verified 1912
revisions before any new deck is presented as walkable.


## Walkable A Deck (v0.4)

The first preliminary wall trace, door openings and blocked stair/service
enclosures reuse Plate III and the v0.3 metric coordinate transform. This
separate model is navigable; the ten-level survey remains linework.
See [A Deck validation and limitations](a-deck-validation.md) for the
transcription and 1912 comparison. Catalogue records at the Steamship
Historical Society of America and Royal Museums Greenwich identify 1912
passenger plans; both are reference-only pending verification of reuse rights
and structural precision. Neither was traced into the published model.

## v0.5: registered decks and independent archive comparison

The [new validation record](v0.5-validation.md) documents the acquired NARA
court-record drawing 5722336, its provenance, digest, control points and
independent residuals. It is a comparison source only, not geometry or
bundled imagery. The new B Deck trace uses the 1911 *Shipbuilder* Plate IV,
and the provisional A–B stair is a separately identified engineering
interpretation. No response to the 29 December archive enquiry was found
at the time of release.

## v0.6: source-constrained extension

See [v0.6-validation.md](v0.6-validation.md) for the limited C Deck trace,
the 1912 inquiry evidence study, fittings and section drawing. The archived
NARA image is still reference-only and no new museum reuse clearance has been
received. The catalogue now identifies the 1912 inquiry and 1911 descriptive
text as additional factual sources.

## v0.7: C/D alignment, D Deck and Figure 76

See [v0.7-validation.md](v0.7-validation.md) for held-out registration checks,
C Deck full-length compartment-level geometry, D Deck first-class slice and
the original Fig. 76 room/furniture study. The catalogue identifies the
acquired 1911 figure within the checksummed book (zero-indexed PDF page
264). An enquiry was sent to Royal Museums Greenwich on 31 December 2026
for LMQ/1/14/23; no permission or charges have yet been agreed.

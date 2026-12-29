# TukangKit Asset Source Register

Audit date: 2026-12-29

This register separates assets that are actually bundled from external libraries approved for reference or future import. A source being listed here does **not** mean its downloadable files have already been copied into the application.

## Approved reference sources

| Source | Licence | Permitted use | TukangKit status |
|---|---|---|---|
| [FreeSVG – Interior Design Floor Plan Symbols Set](https://freesvg.org/interior-design-floor-plan-symbols-set) | CC0 / Public Domain | Personal and commercial use; modification and redistribution permitted without attribution according to the source page | Used as a visual reference for conventional floor-plan symbol coverage. The new symbols added in this commit are drawn procedurally in TukangKit code; the source SVG is not bundled. |
| [Poly Haven asset licence](https://polyhaven.com/license) | CC0 | Commercial use, modification, and redistribution, including in a product for sale | Approved source for future offline 3D model/texture imports. No Poly Haven model file is bundled by this commit. |
| [Google Material Symbols](https://developers.google.com/fonts/docs/material_symbols) | Apache-2.0 | Commercial use and redistribution subject to Apache-2.0 notice and licence conditions | Approved for future UI icon use. Not used for the architectural symbols added in this commit. |

## This update

The 2D plan editor palette now exposes 35 selectable symbol types, including site/landscape (tree, swimming pool, fish pond, carport, gate, garden, stairs), home-service (washing machine, shower, TV), electrical/ventilation (ceiling light, ceiling fan, switch, socket, vent grille), and bedroom/interior components (mattress, pillow, nightstand, mirror, curtain).

The electrical/ventilation symbols are drawn as original canvas vector geometry. Their existing asset codes are already mapped by `TukangKitAssetPlanBridge` to the 3D scene:
- `LMP-LED-001`
- `KIP-PLF-001`
- `SKR-LST-001`
- `STP-LST-001`
- `GRL-VNT-001`

The site and room-service symbols use existing bridge mappings and existing procedural 3D assemblies. No external API, runtime download, paid service, or new network dependency is introduced.

## Legal and technical safeguards

- Do not claim CC0 source assets as original TukangKit artwork.
- Keep source, author, licence, original download URL, and checksum for every third-party file that is actually bundled.
- Do not import assets whose individual licence or redistribution rights cannot be verified.
- Do not bundle trademarks, logos, or identifiable commercial product designs without permission.
- Architectural and structural geometry is visual/planning support only; it is not a construction-ready engineering design.

## Roof and rainwater reference candidates

The following public sources advertise CC0 assets suitable for future offline inspection and import. These entries are **reference candidates only**; no third-party roof or gutter binary is bundled by this update.

| Candidate | Advertised licence | Useful components | TukangKit status |
|---|---|---|---|
| [Innerscene – Eaves corner with gutter and downpipe](https://www.innerscene.com/tools/library/3d-parts/eaves-corner-with-gutter-and-downpipe-assembled-9c5cf65b) | CC0 | Eaves, fascia, gutter, outlet, offset bend, downpipe and clips | Reference only; GLB not downloaded/inspected. |
| [Grab3D – Roof Tile Section](https://grab3d.com/models/buildings/roof-tile-section/) | CC0 1.0 | Modular tile surface, battens and rafters | Reference only; GLB not downloaded/inspected. |
| [Mint – Wooden Roof Truss](https://mint.gg/free-3d-models/collection/roofs-balconies-and-porches) | CC0 1.0 (collection statement) | Timber truss reference | Reference only; model file not downloaded/inspected. |
| [GetAssetPack – Modular Metal Gutter](https://getassetpack.com/asset/modular_metal_gutter) | CC0 (as listed) | Gutter runs, downpipe, elbows, outlets and brackets | Reference only; verify original source and file hash before import. |
| [Mint – House Roof](https://mint.gg/free-3d-models/house-roof) | CC0 1.0 | Tiled gable roof, ridge and gutter appearance | Reference only; static whole-roof model, not parametric. |

### Import gate for roof assets

Before any binary is shipped, the team must inspect its geometry, real-world scale, embedded textures, topology/performance on Android, and licence provenance; record author, exact download URL, licence text, and SHA-256 checksum. The current 3D viewer has no GLTF/GLB loader, so importing these files requires a separately tested loader integration or conversion to the existing procedural-geometry pipeline. Do not add a runtime download dependency.

### Roof-system coverage to build

The intended TukangKit-authored parametric set is: roof planes and tile finish; ridge/nok and jurai; rafters/kaso, battens/reng, purlins/gording, trusses/kuda-kuda and bracing; fascia/lisplang and overhang; horizontal gutters, valley gutters, outlets, elbows, downpipes, shoes and discharge points. Roof pitch, overhang, material and drainage path must be explicit parameters; visual assets must not imply structural sizing or drainage capacity without engineering inputs.

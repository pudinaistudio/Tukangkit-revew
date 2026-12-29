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

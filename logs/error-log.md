# Error Log

- **`src/modules/sims-npc-ai.js`:** Fixed mangled `||` token and collapsed constructor/goal lines caught by `scripts/smoke-check.mjs`.
- **`src/modules/customization-studio.js`:** Fixed `PetRendererV2.draw` patch injection that had landed inside the default parameter object.
- **`index.html`:** Added inline SVG favicon to clear `/favicon.ico` 404 noise.
- **Open — Map Coordinate Desync:** `2640x1760` expansion still leaves misalignments across terrain, paths, plots, nodes, sandbar/barge anchors, and NPC schedules; deferred until the full map overhaul.

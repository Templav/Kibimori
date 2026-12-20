# Kibimori / Suncrest Isle

A browser-based ES-module island and management simulator built with HTML5 Canvas and vanilla JavaScript.

## Current State (Checkpoint)
- **Systems wired:** Civ progression, districts, policy trade-offs, Commodities Exchange, Cargo Contracts, Traveling Merchant Barge, Seaside Bistro, Dockside fishing bar, Timber Workshop, Spore Eco-Farm, Town Bulletin & Courier runs, Lighthouse Night Shift, Suncrest Downs Derby, Velvet Casino Den, Archivist Wing, Cottage mantel, Touch Pad, ambient coastal audio, and the **Read Me / Credits** tab.
- **Known issue (deferred):** Expanding the island bounds to `2640x1760` left coordinate desyncs across terrain, paths, plots, resource nodes, sandbar/barge anchors, and NPC schedules. A full map rebuild is queued for the next session.
- **Customization Studio WIP:** Customizations are not final due to missing bespoke model/texture assets and rig-vs-avatar parity.

## Contribute & Feedback
If you want to help with music, designs, 3D/2D models, textures, audio, or systems, contact me at **github.com/Templav**. Backend server support for ideas and proper feedback is being set up soon.

## Quick Verification
```powershell
node .\scripts\smoke-check.mjs
npx --yes serve . -l 8080
```

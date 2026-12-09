# Kibimori Devlog

## [v0.1.0] - 2026-12-09 — Initial Single-Player Care & Autonomous Sandbox
### Added
- **Unified Pet DNA Schema:** Parametric JSON representation (`body`, `ears`, `eyes`, `mouth`, `scaleX`, `scaleY`, `color`, `voicePitch`) designed for future 2D ↔ 3D projection.
- **2D Paper-Doll Renderer:** Procedural HTML5 Canvas rendering with squash-and-stretch locomotion, dirt overlays, and speech bubbles.
- **Care & Vitals Engine:** Real-time decay and interactive care actions (Feed, Scrub Clean, Toss Ball physics, Nap).
- **Personality Drift & Episodic Memory:** 5-axis personality matrix that shifts dynamically based on player care, paired with a persistent `localStorage` memory log and custom catchphrase trainer.
- **Procedural Synth Voice:** Web Audio API pitch-modulated voice blips tied to personality chaos levels.
- **2026-12-10 02:17:** Consolidated 2D island rendering, time/weather cycles, modular input bindings (js/ui/inputBindings.js), and Node ES-module smoke verification (scripts/smoke-check.mjs).

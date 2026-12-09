# Kibimori

Browser-based virtual pet and island life sandbox inspired by *Tamagotchi* and *Tomodachi Life*.

## Features (v0.2)
- Multi-pet island cast with click-to-select and tab switching
- Vitals decay, care actions (feed, clean, play ball, nap), and custom catchphrases
- Personality traits, pair affection/rivalry tracking, and event history persisted in `localStorage`
- Modular ES modules (`js/`) designed to later support a 3D renderer and room-code multiplayer

## Run Locally
ES modules require serving over HTTP rather than `file://`:

```powershell
cd C:\Projects\Kibimori
python -m http.server 5500
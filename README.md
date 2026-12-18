# Antonio Fallea — Digital Citadel 3D Portfolio

![Antonio Fallea Digital Citadel](public/renders/render_hero_citadel.png)

An interactive 3D architectural portfolio world built with **Three.js**, **Vite**, and **Blender 4.5 LTS** (19 custom sculpted PBR `.glb` models + 2 procedural animated cyber-monuments + 12 studio renders). Every pavilion in the metropolis represents one of Antonio Fallea's **11 public open-source repositories** on GitHub (`@antofallea`).

## Highlights

- **Bespoke 3D Architecture & Graphics Overhaul v2**:
  - 19 custom Blender 4.5 PBR `.glb` models (`blender/build_assets.py`) + 2 procedural animated PBR monuments (**VaultCloud** & **CyberDeck Pentest OS**) framing the Central Citadel Inner Promenade.
  - Animated GLSL cyber-aurora twilight sky shader, soft glowing radial starfield & multi-color atmospheric cyber-motes, glowing neon avenue energy rails, holographic radar sweep minimap, PMREM reflections, and ACES Filmic `UnrealBloomPass`.
- **Studio Showcase Renders**: 12 high-resolution promotional renders (`public/renders/*.png`) powering the cinematic intro backdrop, archive directory cards, and project deep-dive modals.
- **All 11 Public GitHub Projects Included**:
  1. **ChronoWeave** — Temporal & evidence-aware pluggable vector index (Python / LSH / FAISS)
  2. **Relational Identity Structure (RIS)** — Entity-resolution research & reproducible benchmarks (Python)
  3. **RISC-TO Architecture Processor** — Custom RISC CPU hardware description (Verilog HDL)
  4. **Concurrent Cafeteria OS Simulation** — Multi-process concurrency with Unix System V IPC (C)
  5. **Blinkin’ Park Relational Database** — Conceptual E-R, I/O optimization & PostgreSQL DDL/DML (SQL)
  6. **OraPerOra (TWEB)** — Neighborhood Digital Time Bank (Java Spring Boot + React 19 / TypeScript)
  7. **RAM Ricambi Pro (Vue 3 + Vuex 4)** — Enterprise B2B/B2C automotive parts storefront with modular Vuex 4 store, quick-order matrix, promo codes & VAT checkout
  8. **ELO Clan War Discord Bot System** — Competitive matchmaking, ELO seasons & voice queues (Node.js / Discord.js v14 / SQLite)
  9. **Antonio Fallea 3D Portfolio World** — Meta WebGL + Blender showcase observatory
  10. **VaultCloud** — Self-hosted personal cloud with dynamic Linux disk selector, WireGuard VPN QR provisioning, FastAPI/Argon2/JWT, Mobile PWA & Flutter Android/iOS app
  11. **CyberDeck Pentest OS** — Modular Ubuntu ethical hacking workstation with automated Kali Linux KVM/QEMU lab, 3D Matrix wallpaper engine & GNOME Shell 50 HUD
- **Polished WebGL & UX**:
  - PMREM studio reflections, ACES Filmic tone mapping, `UnrealBloomPass` + `OutputPass`, soft shadows, adaptive `HIGH` / `ECO` quality toggle.
  - Third-person exploration (`WASD` / Arrows + `Shift` sprint), smooth drag-to-orbit camera, raycast click-to-travel, interactive warp radar minimap, filterable project archive (`M` / `Tab`), bilingual **EN / IT** switcher, and Web Audio procedural synth ambience + SFX.

## Controls

- `W A S D` / Arrow keys — Move Antonio
- `Shift` — Sprint
- `E` — Inspect nearby pavilion
- `M` or `Tab` — Toggle Full Public Projects Archive
- Drag mouse / touch — Orbit camera (Scroll to zoom)
- Click any 3D pavilion or radar pin — Walk / Warp directly there

## Development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

Regenerate all 19 Blender 4.5 `.glb` models & 10 Cycles studio renders:

```bash
blender --background --python blender/build_assets.py
```

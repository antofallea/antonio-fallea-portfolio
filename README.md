# ROOT_CITADEL — Interactive 3D Cyber-Noir WebGL Portfolio

<p align="left">
  <a href="https://antoniofallea.pages.dev">
    <img src="https://img.shields.io/badge/Live_3D_World-antoniofallea.pages.dev-00c835?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/antofallea/antonio-fallea-portfolio/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/antofallea/antonio-fallea-portfolio/ci.yml?style=for-the-badge&label=CI&logo=githubactions" alt="Portfolio Build CI" />
  </a>
  <img src="https://img.shields.io/badge/Three.js-WebGL-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Blender-4.5_LTS-F5792A?style=for-the-badge&logo=blender&logoColor=white" alt="Blender 4.5" />
  <img src="https://img.shields.io/badge/Vite-SPA-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <a href="https://github.com/antofallea/antonio-fallea-portfolio/releases">
    <img src="https://img.shields.io/github/v/release/antofallea/antonio-fallea-portfolio?style=for-the-badge&color=0ea5e9" alt="Release" />
  </a>
  <img src="https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge" alt="MIT License" />
</p>

<p align="center">
  <a href="https://antoniofallea.pages.dev">
    <img src="public/renders/render_hero_citadel.png" alt="Antonio Fallea Digital Citadel — Click to Explore Live 3D World" width="95%" />
  </a>
  <br/>
  <strong><a href="https://antoniofallea.pages.dev">Explore the Live Interactive 3D World → antoniofallea.pages.dev</a></strong>
</p>

An interactive third-person 3D architectural portfolio world built with **Three.js**, **custom GLSL shaders**, **Vite**, and **Blender 4.5 LTS** (19 custom sculpted PBR `.glb` models + 2 procedural animated cyber-monuments + 12 studio renders). Every pavilion in the metropolis represents one of Antonio Fallea's **11 public open-source repositories** on GitHub (`@antofallea`).

---

## Studio Showcase Gallery

| VaultCloud Monument | CyberDeck Pentest OS Monument |
| :---: | :---: |
| ![VaultCloud Pavilion](public/renders/render_vaultcloud.png) | ![CyberDeck Pavilion](public/renders/render_cyberdeck.png) |

| ChronoWeave Helix Pavilion | Digital Citadel World Observatory |
| :---: | :---: |
| ![ChronoWeave Pavilion](public/renders/render_chronoweave.png) | ![Portfolio World](public/renders/render_portfolio_world.png) |

---

## Highlights

- **Bespoke 3D Architecture & Graphics Overhaul v2**:
  - 19 custom Blender 4.5 PBR `.glb` models (`blender/build_assets.py`) + 2 procedural animated PBR monuments (**VaultCloud** & **CyberDeck Pentest OS**) framing the Central Citadel Inner Promenade.
  - Animated GLSL cyber-aurora twilight sky shader, soft glowing radial starfield & multi-color atmospheric cyber-motes, glowing neon avenue energy rails, holographic radar sweep minimap, PMREM reflections, and ACES Filmic `UnrealBloomPass`.
- **Studio Showcase Renders**: 12 high-resolution promotional renders (`public/renders/*.png`) powering the cinematic intro backdrop, archive directory cards, and project deep-dive modals.
- **All 11 Public GitHub Projects Included**:
  1. [**ChronoWeave**](https://github.com/antofallea/ChronoWeave) — Temporal & evidence-aware pluggable vector index (Python / LSH / FAISS)
  2. [**Relational Identity Structure (RIS)**](https://github.com/antofallea/relational-identity-structure) — Entity-resolution research & reproducible benchmarks (Python)
  3. [**RISC-TO Architecture Processor**](https://github.com/antofallea/RISC-TO-Architecture-Processor) — Custom RISC CPU hardware description (Verilog HDL)
  4. [**Concurrent Cafeteria OS Simulation**](https://github.com/antofallea/Concurrent-Simulation-of-a-Cafeteria-Service-System-Using-System-V-IPC) — Multi-process concurrency with Unix System V IPC (C)
  5. [**Blinkin’ Park Relational Database**](https://github.com/antofallea/DB-Linking-Park-Project) — Conceptual E-R, I/O optimization & PostgreSQL DDL/DML (SQL)
  6. [**OraPerOra (TWEB)**](https://github.com/antofallea/TWEB-project) — Neighborhood Digital Time Bank (Java Spring Boot + React 19 / TypeScript)
  7. [**RAM Ricambi Pro (Vue 3 + Vuex 4)**](https://github.com/antofallea/VueWebSite-With-Vuex-Integration) — Enterprise B2B/B2C automotive parts storefront with modular Vuex 4 store, quick-order matrix, promo codes & VAT checkout
  8. [**ELO Clan War Discord Bot System**](https://github.com/antofallea/ELO-Clan-War-Discord-BOT-System) — Competitive matchmaking, ELO seasons & voice queues (Node.js / Discord.js v14 / SQLite)
  9. [**Antonio Fallea 3D Portfolio World**](https://github.com/antofallea/antonio-fallea-portfolio) — Meta WebGL + Blender showcase observatory
  10. [**VaultCloud**](https://github.com/antofallea/vaultcloud) — Self-hosted personal cloud with dynamic Linux disk selector, WireGuard VPN QR provisioning, FastAPI/Argon2/JWT, Mobile PWA & Flutter Android/iOS app
  11. [**CyberDeck Pentest OS**](https://github.com/antofallea/cyberdeck-pentest-os) — Modular Ubuntu ethical hacking workstation with automated Kali Linux KVM/QEMU lab, 3D Matrix wallpaper engine & GNOME Shell 50 HUD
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

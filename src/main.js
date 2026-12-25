import { Engine } from './core/Engine.js';
import { AssetManager } from './core/AssetManager.js';
import { AudioManager } from './core/AudioManager.js';
import { Environment } from './world/Environment.js';
import { CityBuilder } from './world/CityBuilder.js';
import { Player } from './entities/Player.js';
import { UIManager } from './ui/UIManager.js';
import {
  PINNED_PROJECTS,
  ARCHIVE_PROJECTS,
  DISTRICTS,
  INFO_PLACE,
  ARCHIVE_VAULT_PLACE,
  hydrateLiveGitHubStats,
} from './data/portfolioData.js';
import './style.css';

// Ultra quality on Desktop by default, Eco on narrow mobile screens
const isMobile = window.innerWidth < 780;
const savedQuality = localStorage.getItem('citadelQuality');
const highQuality = savedQuality ? savedQuality === 'high' : !isMobile;

const canvas = document.querySelector('#world');
const audio = new AudioManager();
const engine = new Engine(canvas, highQuality);
const assets = new AssetManager(engine.renderer, highQuality);
const environment = new Environment(engine.scene, highQuality);
const city = new CityBuilder(engine.scene, assets, highQuality);

const player = new Player(
  engine.scene,
  engine.camera,
  assets,
  city.colliders,
  highQuality,
  (pos) => city.setWaypoint(pos)
);

const ui = new UIManager({
  engine,
  player,
  city,
  camera: engine.camera,
  audio,
  projects: PINNED_PROJECTS,
  archiveProjects: ARCHIVE_PROJECTS,
  infoPlace: INFO_PLACE,
  archiveVaultPlace: ARCHIVE_VAULT_PLACE,
  districts: DISTRICTS,
  highQuality,
  onToggleQuality: () => {
    localStorage.setItem('citadelQuality', highQuality ? 'eco' : 'high');
    window.location.reload();
  },
});

// Start real-time loop immediately so the storm sky & rain animate smoothly while assets mount
engine.addUpdateCallback((delta, time) => {
  environment.update(delta, time);
  player.update(delta);
  city.update(delta, time);
  ui.update();
});
engine.start();

// Hydrate live GitHub stars/forks without blocking startup
hydrateLiveGitHubStats().then((updated) => {
  if (updated) ui.refreshLiveStats();
});

// Mount the 6 pinned flagship monuments + WHOAMI + secluded NW archive bunker
city
  .build(PINNED_PROJECTS, INFO_PLACE, ARCHIVE_VAULT_PLACE, (pct) => ui.setLoadingProgress(pct))
  .catch((err) => {
    console.error('Failed to initialize Citadel 3D world:', err);
    ui.setLoadingProgress(100);
  });

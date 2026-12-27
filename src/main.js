import { Engine } from './core/Engine.js';
import { AssetManager } from './core/AssetManager.js';
import { AudioManager } from './core/AudioManager.js';
import { Environment } from './world/Environment.js';
import { CityBuilder } from './world/CityBuilder.js';
import { Player } from './entities/Player.js';
import { UIManager } from './ui/UIManager.js';
import { RealmManager } from './realms/RealmManager.js';
import { QUALITY_PRESETS } from './config/citadelConfig.js';
import {
  PINNED_PROJECTS,
  ARCHIVE_PROJECTS,
  DISTRICTS,
  INFO_PLACE,
  ARCHIVE_VAULT_PLACE,
  hydrateLiveGitHubStats,
} from './data/portfolioData.js';
import './style.css';

// Determine initial quality tier: ULTRA on Desktop, HIGH on tablet, ECO on narrow mobile
function resolveInitialQuality() {
  const saved = localStorage.getItem('citadelQuality');
  if (saved === 'ultra' || saved === 'high' || saved === 'eco') return saved;
  if (saved === 'low') return 'eco';
  if (window.innerWidth < 780) return 'eco';
  if (window.innerWidth < 1100) return 'high';
  return 'ultra';
}

const initialTier = resolveInitialQuality();
document.body.dataset.quality = initialTier;

const canvas = document.querySelector('#world');
const audio = new AudioManager();
const engine = new Engine(canvas, initialTier);
const assets = new AssetManager(engine.renderer, initialTier);
const environment = new Environment(engine.scene, initialTier);
const city = new CityBuilder(engine.scene, assets, initialTier, environment);

const player = new Player(
  engine.scene,
  engine.camera,
  assets,
  city.colliders,
  initialTier,
  (pos) => city.setWaypoint(pos),
  engine
);

// Zero-reload runtime quality hot-swap across Citadel & any active 3D Realm (ULTRA -> HIGH -> ECO)
let realmManager = null;
function hotSwapQuality() {
  const nextTier = engine.cycleQuality();
  localStorage.setItem('citadelQuality', nextTier);
  assets.setQuality(nextTier);
  environment.setQuality(nextTier);
  city.setQuality(nextTier);
  player.setQuality(nextTier);
  ui.setQualityTier(nextTier);
  realmManager?.setQuality(nextTier);
  return nextTier;
}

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
  qualityTier: initialTier,
  onToggleQuality: hotSwapQuality,
});

// Single-WebGL2-Context Realm Manager hosting all 7 Dedicated 3D Project Worlds
realmManager = new RealmManager({
  engine,
  player,
  city,
  audio,
  ui,
  projects: PINNED_PROJECTS,
});
ui.setRealmManager(realmManager);

// Expose runtime debug/tuning handle on window for instant tuning & memory leak verification
window.__CITADEL__ = {
  engine,
  assets,
  environment,
  city,
  player,
  ui,
  realms: realmManager,
  setQuality: (tier) => {
    if (!QUALITY_PRESETS[tier]) return;
    engine.setQuality(tier);
    localStorage.setItem('citadelQuality', tier);
    assets.setQuality(tier);
    environment.setQuality(tier);
    city.setQuality(tier);
    player.setQuality(tier);
    ui.setQualityTier(tier);
    realmManager.setQuality(tier);
  },
};

// Single unified RAF loop: runs either the active 3D Project Realm or ROOT_CITADEL (zero wasted GPU/CPU!)
engine.addUpdateCallback((delta, time) => {
  if (realmManager.isActive()) {
    realmManager.update(delta);
    return;
  }
  environment.update(delta, time);
  player.update(delta, time);
  city.update(delta, time);
  ui.update();
});
engine.start();

// Hydrate live GitHub stars/forks without blocking startup
hydrateLiveGitHubStats().then((updated) => {
  if (updated) ui.refreshLiveStats();
});

// Progressive Two-Phase Loading (fast Phase-A unlock <2s, Phase-B non-blocking streaming)
city
  .build(PINNED_PROJECTS, INFO_PLACE, ARCHIVE_VAULT_PLACE, {
    playerReadyPromise: player.modelReadyPromise,
    onProgress: (pct, stage) => ui.setLoadingProgress(pct, stage),
    onCoreReady: () => ui.setCoreReady(),
  })
  .catch((err) => {
    console.error('Failed to initialize Citadel 3D world:', err);
    ui.setCoreReady();
    ui.setLoadingProgress(100);
  });

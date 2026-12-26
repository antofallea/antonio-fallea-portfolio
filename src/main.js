import { Engine } from './core/Engine.js';
import { AssetManager } from './core/AssetManager.js';
import { AudioManager } from './core/AudioManager.js';
import { Environment } from './world/Environment.js';
import { CityBuilder } from './world/CityBuilder.js';
import { Player } from './entities/Player.js';
import { UIManager } from './ui/UIManager.js';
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

// Zero-reload runtime quality hot-swap across every subsystem (ULTRA -> HIGH -> ECO)
function hotSwapQuality() {
  const nextTier = engine.cycleQuality();
  localStorage.setItem('citadelQuality', nextTier);
  assets.setQuality(nextTier);
  environment.setQuality(nextTier);
  city.setQuality(nextTier);
  player.setQuality(nextTier);
  ui.setQualityTier(nextTier);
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

// Expose runtime debug/tuning handle on window for instant visual inspection
window.__CITADEL__ = {
  engine,
  assets,
  environment,
  city,
  player,
  ui,
  setQuality: (tier) => {
    if (!QUALITY_PRESETS[tier]) return;
    engine.setQuality(tier);
    localStorage.setItem('citadelQuality', tier);
    assets.setQuality(tier);
    environment.setQuality(tier);
    city.setQuality(tier);
    player.setQuality(tier);
    ui.setQualityTier(tier);
  },
};

// Start live 3D loop immediately so the nocturnal storm Citadel orbits smoothly behind the boot screen
engine.addUpdateCallback((delta, time) => {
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

// Progressive Two-Phase Loading:
// Phase A unlocks ./ENTER_CITADEL in ~1.5-2.5s once central core + operative mount;
// Phase B streams remaining GLB sectors, skyline, traffic & flora seamlessly in background!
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

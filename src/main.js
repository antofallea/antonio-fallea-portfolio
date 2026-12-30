import { AudioManager } from './core/AudioManager.js';
import { UIManager } from './ui/UIManager.js';
import { createNavigation } from './realms/navigation.js';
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

function resolveInitialQuality() {
  const saved = localStorage.getItem('citadelQuality');
  if (Object.hasOwn(QUALITY_PRESETS, saved)) return saved;
  if (saved === 'low' || window.innerWidth < 780) return 'eco';
  return window.innerWidth < 1100 ? 'high' : 'ultra';
}

const body = document.body;
const canvas = document.querySelector('#world');
const shot = new URLSearchParams(location.search).get('shot');
// A full-height landmark in the plaza, a three-quarter view of all 16 exits
// in NEXUS. Keep the two art studies available for side-by-side inspection.
const previewShot = ['a', 'b'].includes(shot) && shot;
body.dataset.shot = previewShot || 'a';
body.dataset.nexusShot = previewShot || 'b';
body.dataset.runtime = 'loading';
body.dataset.quality = resolveInitialQuality();
const audio = new AudioManager();
const projects = [...PINNED_PROJECTS, ...ARCHIVE_PROJECTS];

// The HTML routes, audio preferences and dossiers live for the entire visit.
// Nothing in their startup path needs a GL context or a loaded model.
const ui = new UIManager({
  engine: null, player: null, city: null, camera: null, audio,
  projects: PINNED_PROJECTS,
  archiveProjects: ARCHIVE_PROJECTS,
  infoPlace: INFO_PLACE,
  archiveVaultPlace: ARCHIVE_VAULT_PLACE,
  districts: DISTRICTS,
  qualityTier: body.dataset.quality,
  onToggleQuality: () => runtime?.cycleQuality() ?? body.dataset.quality,
});
let runtime = null;
ui.navigation = createNavigation(ui, projects);
performance.mark('citadel-catalog');

function fallback(reason) {
  if (body.dataset.runtime === 'lost' || body.dataset.runtime === 'unavailable') return;
  body.dataset.runtime = reason;
  runtime?.stop();
  if (audio.on) audio.stopMusic();
  ui.coreReady = false;
  ui.enterWorldBtn.disabled = true;
  ui.showIntro();
  ui.navigation.setReady(null);
}

canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  fallback('lost');
});
document.querySelector('#retryRuntime')?.addEventListener('click', () => location.reload());

async function boot() {
  if (!canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' })) {
    fallback('unavailable');
    return;
  }
  const { createRuntime } = await import('./runtime.js');
  if (body.dataset.runtime !== 'loading') return;
  runtime = createRuntime({ canvas, ui, audio, projects, initialTier: body.dataset.quality });
  window.__CITADEL__ = runtime;
  await runtime.start(() => {
    if (body.dataset.runtime !== 'loading') return;
    body.dataset.runtime = 'ready';
    ui.setCoreReady();
    performance.mark('citadel-core');
    ui.navigation.setReady(runtime.realms);
  });
}

// Let the first interactive HTML frame paint before driver and shader setup.
requestAnimationFrame(() => requestAnimationFrame(() => {
  boot().catch((error) => {
    console.warn('ROOT_CITADEL', error);
    if (body.dataset.runtime === 'loading') fallback('unavailable');
  });
}));

hydrateLiveGitHubStats().then((updated) => {
  if (updated) ui.refreshLiveStats();
});

import { Engine } from './core/Engine.js';
import { AssetManager } from './core/AssetManager.js';
import { AudioManager } from './core/AudioManager.js';
import { Environment } from './world/Environment.js';
import { CityBuilder } from './world/CityBuilder.js';
import { Player } from './entities/Player.js';
import { UIManager } from './ui/UIManager.js';
import { PROJECTS, DISTRICTS, INFO_PLACE } from './data/portfolioData.js';
import './style.css';

// Clean, intuitive Quality Mode (High on Desktop by default, Eco on Mobile)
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
  player,
  city,
  camera: engine.camera,
  audio,
  projects: PROJECTS,
  infoPlace: INFO_PLACE,
  districts: DISTRICTS,
  highQuality,
  onToggleQuality: () => {
    localStorage.setItem('citadelQuality', highQuality ? 'eco' : 'high');
    window.location.reload();
  },
});

// Start real-time loop right away so the sky & plaza animate smoothly while GLBs stream in
engine.addUpdateCallback((delta, time) => {
  environment.update(delta, time);
  player.update(delta);
  city.update(delta, time);
  ui.update();
});
engine.start();

// Build all 19 sculpted Blender 4.5 GLB landmarks, towers & living traffic
city
  .build(PROJECTS, INFO_PLACE, (pct) => ui.setLoadingProgress(pct))
  .catch((err) => {
    console.error('Failed to initialize Citadel 3D world:', err);
    ui.setLoadingProgress(100);
  });

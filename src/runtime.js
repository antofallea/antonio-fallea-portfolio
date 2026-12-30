import { Raycaster, Vector2, Vector3 } from 'three';
import { Engine } from './core/Engine.js';
import { AssetManager } from './core/AssetManager.js';
import { Environment } from './world/Environment.js';
import { CityBuilder } from './world/CityBuilder.js';
import { Player } from './entities/Player.js';
import { RealmManager } from './realms/RealmManager.js';
import { QUALITY_PRESETS } from './config/citadelConfig.js';
import { PINNED_PROJECTS, INFO_PLACE, ARCHIVE_VAULT_PLACE } from './data/portfolioData.js';

export function createRuntime({ canvas, ui, audio, projects, initialTier }) {
  // Numerical positions suffice for the catalogue and its map. Upgrade them in
  // place on the project records only when the spatial runtime is requested.
  for (const item of [...projects, INFO_PLACE, ARCHIVE_VAULT_PLACE]) {
    if (item.position) item.position = new Vector3().copy(item.position);
  }
  const engine = new Engine(canvas, initialTier);
  const assets = new AssetManager(engine.renderer, initialTier);
  const environment = new Environment(engine.scene, initialTier);
  const city = new CityBuilder(engine.scene, assets, initialTier, environment);
  const player = new Player(
    engine.scene, engine.camera, assets, city.colliders, initialTier,
    (pos) => city.setWaypoint(pos), engine
  );
  ui.attachRuntime({ engine, player, city, camera: engine.camera, THREE: { Vector2, Vector3, Raycaster } });

  const realms = new RealmManager({ engine, player, city, audio, ui, projects: PINNED_PROJECTS });
  ui.setRealmManager(realms);
  engine.addUpdateCallback((delta, time) => {
    if (realms.isActive()) {
      realms.update(delta);
      return;
    }
    environment.update(delta, time);
    player.update(delta, time);
    city.update(delta, time);
    ui.update();
  });

  function applyQuality(tier) {
    localStorage.setItem('citadelQuality', tier);
    for (const part of [assets, environment, city, player]) part.setQuality(tier);
    ui.setQualityTier(tier);
    realms.setQuality(tier);
    return tier;
  }

  let stopped = false;
  return {
    engine, assets, environment, city, player, ui, realms,
    setQuality(tier) {
      if (stopped || !Object.hasOwn(QUALITY_PRESETS, tier)) return;
      if (tier !== engine.qualityTier) engine.setQuality(tier);
      return applyQuality(tier);
    },
    cycleQuality() {
      return stopped ? engine.qualityTier : applyQuality(engine.cycleQuality());
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(engine._rafId);
    },
    async start(onCoreReady) {
      // Compile materials against the same target as the geometry pass. With
      // KHR_parallel_shader_compile the driver can work while the remaining
      // GLBs stream in and the catalogue stays usable.
      let drawn = false;
      let coreReady;
      const core = new Promise((resolve) => { coreReady = resolve; });
      const cityReady = city.build(PINNED_PROJECTS, INFO_PLACE, ARCHIVE_VAULT_PLACE, {
        playerReadyPromise: player.modelReadyPromise,
        onProgress: (pct, stage) => {
          if (!stopped) ui.setLoadingProgress(drawn ? pct : Math.min(pct, 94), stage);
        },
        onCoreReady: coreReady,
      });
      // Coalesce shader variants that arrive together on a fast connection.
      // Slow scenery must never gate access to a working plaza.
      await Promise.race([cityReady, core.then(() => new Promise(resolve => setTimeout(resolve, 420)))]);
      if (stopped) return;
      const { renderer, scene, camera, composer } = engine;
      const previous = renderer.getRenderTarget();
      let pending;
      try {
        if (composer) renderer.setRenderTarget(composer.readBuffer);
        pending = renderer.compileAsync(scene, camera);
      } finally {
        renderer.setRenderTarget(previous);
      }
      await pending;
      if (stopped) return;
      engine.start();
      drawn = true;
      onCoreReady();
      await cityReady;
      if (!stopped) ui.setLoadingProgress(100);
    },
  };
}

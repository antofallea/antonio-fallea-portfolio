import * as THREE from 'three';
import { CITADEL_CONFIG } from '../config/citadelConfig.js';
import { REALM_META } from './realmNarratives.js';
import { WorldDirector } from './WorldDirector.js';
import { disposeObject3D } from './realmHelpers.js';

// Lazy dynamic imports for all 7 dedicated 3D realms (Vite code-splits each world cleanly!)
const REALM_LOADERS = {
  meridian: () => import('./worlds/meridianRealm.js'),
  nexus: () => import('./worlds/nexusRealm.js'),
  chronoweave: () => import('./worlds/chronoweaveRealm.js'),
  ris: () => import('./worlds/risRealm.js'),
  vaultcloud: () => import('./worlds/vaultcloudRealm.js'),
  cyberdeck: () => import('./worlds/cyberdeckRealm.js'),
  portfolio3d: () => import('./worlds/citadelXrayRealm.js'),
};

const REALM_ORDER = ['meridian', 'nexus', 'chronoweave', 'ris', 'vaultcloud', 'cyberdeck', 'portfolio3d'];

export class RealmManager {
  constructor({ engine, player, city, audio, ui, projects }) {
    this.engine = engine;
    this.player = player;
    this.city = city;
    this.audio = audio;
    this.ui = ui;
    this.projects = projects;

    this.activeRealmId = null;
    this.activeRealm = null;
    this.activeProject = null;
    this.transitioning = false;
    this.infoCollapsed = false;
    this._uiTickAccum = 0;
    this._cameraOffsetRatio = 0;
    this._targetOffsetRatio = 0;

    this.realmCamera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / window.innerHeight,
      0.1,
      220
    );

    this.director = new WorldDirector(this.realmCamera, this.engine.canvas, {
      onStateChange: (state) => this.syncDirectorUI(state),
      onChapterChange: (idx) => this.syncChapterNarrative(idx),
    });

    // DOM handles (populated cleanly after DOM is ready)
    this.overlay = document.querySelector('#realmOverlay');
    this.portalIris = document.querySelector('#portalIris');
    this.exitBtn = document.querySelector('#realmExitBtn');
    this.prevBtn = document.querySelector('#realmPrevBtn');
    this.nextBtn = document.querySelector('#realmNextBtn');
    this.topIndexEl = document.querySelector('#realmTopIndex');
    this.topTitleEl = document.querySelector('#realmTopTitle');
    this.langBtn = document.querySelector('#realmLangBtn');
    this.qualityBtn = document.querySelector('#realmQualityBtn');
    this.infoToggleBtn = document.querySelector('#realmInfoToggle');

    this.narrativeCard = document.querySelector('#realmNarrativeCard');
    this.narrEyebrow = document.querySelector('#realmNarrEyebrow');
    this.narrChapTag = document.querySelector('#realmNarrChapTag');
    this.narrTitle = document.querySelector('#realmNarrTitle');
    this.narrBody = document.querySelector('#realmNarrBody');
    this.narrMetricLabel = document.querySelector('#realmNarrMetricLabel');
    this.narrMetricVal = document.querySelector('#realmNarrMetricVal');
    this.narrSignals = document.querySelector('#realmNarrSignals');
    this.narrTags = document.querySelector('#realmNarrTags');
    this.narrGithub = document.querySelector('#realmNarrGithub');
    this.narrLive = document.querySelector('#realmNarrLive');
    this.narrLiveLabel = document.querySelector('#realmNarrLiveLabel');
    this.narrCliWrap = document.querySelector('#realmNarrCliWrap');
    this.narrCliCode = document.querySelector('#realmNarrCliCode');
    this.narrCliCopy = document.querySelector('#realmNarrCliCopy');

    this.playBtn = document.querySelector('#realmPlayBtn');
    this.continueBtn = document.querySelector('#realmContinueBtn');
    this.resumeBtn = document.querySelector('#realmResumeBtn');
    this.modeBadge = document.querySelector('#realmModeBadge');
    this.scrubber = document.querySelector('#realmScrubber');
    this.paceBar = document.querySelector('#realmPaceBar');

    this.bindUIEvents();
    window.addEventListener('resize', () => {
      if (this.activeRealmId) this.applyRealmViewOffset();
    });
  }

  isActive() {
    return Boolean(this.activeRealmId);
  }

  hasRealm(projectId) {
    return Boolean(REALM_LOADERS[projectId]);
  }

  getLang() {
    return this.ui?.lang || 'en';
  }

  bindUIEvents() {
    this.exitBtn?.addEventListener('click', () => this.exitToCitadel());
    this.prevBtn?.addEventListener('click', () => this.stepRealm(-1));
    this.nextBtn?.addEventListener('click', () => this.stepRealm(1));

    this.infoToggleBtn?.addEventListener('click', () => this.toggleInfoPanel());

    this.langBtn?.addEventListener('click', () => {
      this.ui?.toggleLanguage?.();
      this.refreshLanguage();
    });

    this.qualityBtn?.addEventListener('click', () => {
      this.ui?.cycleQualityFromUI?.();
      this.syncTopControls();
    });

    this.playBtn?.addEventListener('click', () => {
      this.audio?.playClick?.();
      this.director.togglePlay();
    });

    this.continueBtn?.addEventListener('click', () => {
      this.audio?.playClick?.();
      this.director.continueStep();
    });

    this.resumeBtn?.addEventListener('click', () => {
      this.audio?.playClick?.();
      this.director.resumeDirector();
    });

    this.modeBadge?.addEventListener('click', () => {
      this.audio?.playClick?.();
      this.director.toggleFreeExplore();
    });

    this.scrubber?.addEventListener('click', (e) => {
      const seg = e.target.closest('[data-chapter]');
      if (!seg) return;
      const idx = Number(seg.dataset.chapter);
      if (Number.isFinite(idx)) {
        this.audio?.playClick?.();
        this.director.jumpToChapter(idx, true);
      }
    });

    this.paceBar?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pace]');
      if (!btn) return;
      const raw = btn.dataset.pace;
      const pace = raw === 'step' ? 'step' : Number(raw);
      this.audio?.playClick?.();
      this.director.setPace(pace);
    });

    this.narrCliCopy?.addEventListener('click', async () => {
      const cmd = this.activeProject?.cliCmd;
      if (!cmd) return;
      try {
        await navigator.clipboard.writeText(cmd);
        this.audio?.playDiscover?.();
        this.narrCliCopy.classList.add('copied');
        setTimeout(() => this.narrCliCopy.classList.remove('copied'), 1200);
        this.ui?.showToast?.(this.ui?.t?.().copiedToast || 'Copied CLI command');
      } catch {
        this.ui?.showToast?.(cmd);
      }
    });

    // Dedicated keyboard controls while inside any of the 7 Realms
    window.addEventListener('keydown', (e) => {
      if (!this.activeRealmId || this.transitioning) return;
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      if (e.code === 'Escape') {
        e.preventDefault();
        this.exitToCitadel();
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.audio?.playClick?.();
        this.director.togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        this.audio?.playClick?.();
        this.director.nextChapter();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        this.audio?.playClick?.();
        this.director.prevChapter();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        this.audio?.playClick?.();
        this.director.toggleFreeExplore();
      } else if (e.code === 'KeyI') {
        e.preventDefault();
        this.toggleInfoPanel();
      } else if (e.code === 'BracketRight') {
        e.preventDefault();
        this.stepRealm(1);
      } else if (e.code === 'BracketLeft') {
        e.preventDefault();
        this.stepRealm(-1);
      }
    });
  }

  toggleInfoPanel() {
    this.infoCollapsed = !this.infoCollapsed;
    this.audio?.playClick?.();
    this.narrativeCard?.classList.toggle('collapsed', this.infoCollapsed);
    if (this.infoToggleBtn) {
      this.infoToggleBtn.classList.toggle('active', !this.infoCollapsed);
      this.infoToggleBtn.setAttribute('aria-pressed', String(!this.infoCollapsed));
    }
    this._targetOffsetRatio = !this.infoCollapsed && window.innerWidth >= 900 ? 1 : 0;
  }

  applyRealmViewOffset() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this._cameraOffsetRatio <= 0.004 || w < 900) {
      this.realmCamera.clearViewOffset();
      this.realmCamera.aspect = w / h;
      this.realmCamera.updateProjectionMatrix();
      return;
    }
    // Shift frustum slightly right so 3D centerpiece frames cleanly in the unobstructed left-center area
    const xOffset = Math.min(185, w * 0.125) * this._cameraOffsetRatio;
    this.realmCamera.setViewOffset(w, h, xOffset, 0, w, h);
    this.realmCamera.updateProjectionMatrix();
  }

  stepRealm(dir) {
    if (!this.activeRealmId || this.transitioning) return;
    const idx = REALM_ORDER.indexOf(this.activeRealmId);
    const nextId = REALM_ORDER[(idx + dir + REALM_ORDER.length) % REALM_ORDER.length];
    this.enterRealm(nextId, { fromRealmSwitch: true });
  }

  // Luminous colored Portal Iris transition (ZERO flat black dead frames!)
  async playPortalIris(accentHex, midCallback, totalMs = 1050) {
    const dur = CITADEL_CONFIG.reducedMotion ? 220 : totalMs;
    const half = Math.floor(dur * 0.48);

    if (this.portalIris) {
      this.portalIris.style.setProperty('--portal-accent', accentHex || '#00ff66');
      this.portalIris.classList.remove('closing');
      this.portalIris.classList.add('opening');
    }
    this.engine?.triggerGlitch?.(0.42, dur / 1000);

    await new Promise((r) => setTimeout(r, half));
    await midCallback();

    if (this.portalIris) {
      this.portalIris.classList.remove('opening');
      this.portalIris.classList.add('closing');
    }
    await new Promise((r) => setTimeout(r, dur - half));
    if (this.portalIris) {
      this.portalIris.classList.remove('closing');
    }
  }

  disposeActiveRealm() {
    this.director.detach();
    if (this.activeRealm) {
      try {
        this.activeRealm.dispose?.();
      } catch {
        // fallback below
      }
      const protectedTextures = new Set();
      if (this.engine.envRT?.texture) protectedTextures.add(this.engine.envRT.texture);
      disposeObject3D(this.activeRealm.scene, protectedTextures);
      this.activeRealm = null;
    }
  }

  async enterRealm(projectOrId, { fromRealmSwitch = false } = {}) {
    const projectId = typeof projectOrId === 'string' ? projectOrId : projectOrId?.id;
    const loader = REALM_LOADERS[projectId];
    if (!loader || this.transitioning) return false;
    if (this.activeRealmId === projectId) return true;

    const project = this.projects.find((p) => p.id === projectId);
    if (!project) return false;

    this.transitioning = true;
    this.audio?.playWarp?.();

    // Ensure intro overlay & any open modals/shell are closed cleanly
    this.ui?.enterWorldImmediate?.();
    if (this.ui?.directoryDialog?.open) this.ui.directoryDialog.close();
    if (this.ui?.projectDialog?.open) this.ui.projectDialog.close();
    if (this.ui?.infoDialog?.open) this.ui.infoDialog.close();
    if (this.ui?.terminal?.isOpen) this.ui.terminal.close();

    // Start lazy module fetch concurrently with camera portal dive!
    const modPromise = loader();
    const portalMs = Math.round((CITADEL_CONFIG.portalDuration || 1.1) * 1000);

    if (!fromRealmSwitch && !this.activeRealmId) {
      // Launch dramatic Citadel camera dive toward the monument core before portal iris peak
      this.city?.triggerMonumentAwakening?.(projectId);
      await this.player?.portalDive?.(project, CITADEL_CONFIG.reducedMotion ? 0.12 : 0.44);
    }

    const accent = REALM_META[projectId]?.accentHex || project.colorHex || '#00ff66';

    await this.playPortalIris(
      accent,
      async () => {
        // Dispose any previous realm strictly BEFORE mounting the new realm -> zero GPU memory growth!
        this.disposeActiveRealm();

        const mod = await modPromise;
        const realmInstance = mod.createRealm({
          engine: this.engine,
          project,
          qualityTier: this.engine.qualityTier,
        });

        this.activeRealmId = projectId;
        this.activeRealm = realmInstance;
        this.activeProject = project;
        this.infoCollapsed = false;

        // Swap shared WebGL2 renderer & EffectComposer cleanly onto the Realm scene
        this.realmCamera.aspect = window.innerWidth / window.innerHeight;
        this.realmCamera.fov = 50;
        this._targetOffsetRatio = window.innerWidth >= 900 ? 1 : 0;
        this._cameraOffsetRatio = this._targetOffsetRatio;
        this.applyRealmViewOffset();
        this.engine.setActiveScene(realmInstance.scene, this.realmCamera);

        document.body.classList.add('realm-active');
        if (this.overlay) {
          this.overlay.hidden = false;
          this.overlay.style.setProperty('--realm-accent', accent);
          this.overlay.style.setProperty('--realm-secondary', REALM_META[projectId]?.secondaryHex || '#38bdf8');
          requestAnimationFrame(() => this.overlay.classList.add('visible'));
        }
        this.narrativeCard?.classList.remove('collapsed');

        // Mark flagship visited immediately so counter & Citadel conduits stay synced!
        this.ui?.markVisited?.(project);

        // Attach WorldDirector to this realm's 4 chapter camera keyframes
        this.director.attach(realmInstance.keyframes, CITADEL_CONFIG.defaultRealmPace);
        this.populateRealmStaticUI(project);
        this.syncChapterNarrative(0);
        this.syncTopControls();
      },
      fromRealmSwitch ? Math.round(portalMs * 0.72) : Math.round(portalMs * 0.68)
    );

    this.transitioning = false;
    return true;
  }

  async exitToCitadel() {
    if (!this.activeRealmId || this.transitioning) return;
    this.transitioning = true;
    const prevId = this.activeRealmId;
    const accent = REALM_META[prevId]?.accentHex || '#00ff66';
    this.audio?.playWarp?.();

    await this.playPortalIris(
      accent,
      async () => {
        this.disposeActiveRealm();
        this.activeRealmId = null;
        this.activeProject = null;

        // Restore shared WebGL2 renderer cleanly back to ROOT_CITADEL
        this.realmCamera.clearViewOffset();
        this._cameraOffsetRatio = 0;
        this._targetOffsetRatio = 0;
        if (this.player) {
          this.player.camera.position.copy(this.player.computeThirdPersonCamPos());
          this.player.currentLookAt.copy(this.player.group.position).add(new THREE.Vector3(0, 2.0, 0));
          this.player.camera.lookAt(this.player.currentLookAt);
        }
        this.engine.setActiveScene(this.engine.scene, this.engine.camera);

        if (this.overlay) {
          this.overlay.classList.remove('visible');
          this.overlay.hidden = true;
        }
        document.body.classList.remove('realm-active');

        // Pulse the returning monument's golden-emerald conduit in the Citadel plaza!
        this.city?.triggerMonumentAwakening?.(prevId);
      },
      Math.round((CITADEL_CONFIG.portalDuration || 1.1) * 720)
    );

    this.transitioning = false;
  }

  populateRealmStaticUI(project) {
    const lang = this.getLang();
    const meta = REALM_META[project.id];
    const idxNum = REALM_ORDER.indexOf(project.id) + 1;

    if (this.topIndexEl) this.topIndexEl.textContent = `0${idxNum} / 07`;
    if (this.topTitleEl) this.topTitleEl.textContent = project.short;
    if (this.narrEyebrow && meta) this.narrEyebrow.textContent = meta.subtitle[lang] || meta.subtitle.en;

    // Build 4 interactive chapter scrubber segments
    if (this.scrubber && meta) {
      this.scrubber.innerHTML = meta.chapters
        .map(
          (ch, idx) => `
          <button type="button" class="realm-chap-seg ${idx === 0 ? 'active' : ''}" data-chapter="${idx}">
            <span class="chap-seg-head">
              <b>0${idx + 1}</b>
              <em>${ch.short[lang] || ch.short.en}</em>
            </span>
            <span class="chap-seg-track"><i class="chap-seg-fill"></i></span>
          </button>`
        )
        .join('');
    }

    // Signals & tags
    if (this.narrSignals && this.ui) {
      this.narrSignals.innerHTML = this.ui.renderSignalPills(project, 4);
    }
    if (this.narrTags) {
      this.narrTags.innerHTML = project.tags.slice(0, 5).map((t) => `<span>${t}</span>`).join('');
    }

    // Real links
    if (this.narrGithub) this.narrGithub.href = project.link;
    if (this.narrLive && project.liveUrl) {
      this.narrLive.href = project.liveUrl;
      if (this.narrLiveLabel) this.narrLiveLabel.textContent = project.liveLabel?.[lang] || 'LIVE / MCP';
      this.narrLive.hidden = false;
    } else if (this.narrLive) {
      this.narrLive.hidden = true;
    }

    // CLI copy bar
    if (this.narrCliWrap && this.narrCliCode && project.cliCmd) {
      this.narrCliCode.textContent = `$ ${project.cliCmd}`;
      this.narrCliWrap.hidden = false;
    } else if (this.narrCliWrap) {
      this.narrCliWrap.hidden = true;
    }

    // Update localized labels on exit / resume / continue buttons
    if (this.exitBtn) {
      this.exitBtn.querySelector('span').textContent = lang === 'it' ? 'CITTADELLA' : 'CITADEL';
    }
    if (this.continueBtn) {
      this.continueBtn.textContent = lang === 'it' ? 'CONTINUA ▶' : 'CONTINUE ▶';
    }
    if (this.resumeBtn) {
      this.resumeBtn.textContent = lang === 'it' ? '↻ RIPRENDI REGIA' : '↻ RESUME DIRECTOR';
    }
  }

  syncChapterNarrative(chapterIdx) {
    if (!this.activeProject) return;
    const lang = this.getLang();
    const meta = REALM_META[this.activeProject.id];
    const ch = meta?.chapters[chapterIdx];
    if (!ch) return;

    if (this.narrChapTag) {
      this.narrChapTag.textContent =
        lang === 'it' ? `CAPITOLO 0${chapterIdx + 1} / 04` : `CHAPTER 0${chapterIdx + 1} / 04`;
    }
    if (this.narrTitle) this.narrTitle.textContent = ch.title[lang] || ch.title.en;
    if (this.narrBody) this.narrBody.textContent = ch.body[lang] || ch.body.en;
    if (this.narrMetricLabel) this.narrMetricLabel.textContent = ch.metricLabel[lang] || ch.metricLabel.en;

    // Trigger crisp chapter text transition
    this.narrativeCard?.classList.remove('chapter-swap');
    void this.narrativeCard?.offsetWidth;
    this.narrativeCard?.classList.add('chapter-swap');

    this.updateLiveMetric(chapterIdx, this.director.chapterProgress);
  }

  updateLiveMetric(chapterIdx, progress) {
    if (!this.activeProject || !this.narrMetricVal) return;
    const meta = REALM_META[this.activeProject.id];
    const ch = meta?.chapters[chapterIdx];
    if (!ch || typeof ch.metricValue !== 'function') return;
    const stats = this.engine.getStats();
    this.narrMetricVal.textContent = ch.metricValue(progress, stats);
  }

  syncDirectorUI(state) {
    const lang = this.getLang();

    if (this.playBtn) {
      const playing = state.playing && !state.freeExplore && !state.awaitingStepContinue;
      this.playBtn.innerHTML = playing ? '<span>❚❚</span>' : '<span>▶</span>';
      this.playBtn.setAttribute('aria-label', playing ? 'Pause director (Space)' : 'Play director (Space)');
      this.playBtn.classList.toggle('paused', !playing);
    }

    if (this.continueBtn) {
      this.continueBtn.hidden = !state.awaitingStepContinue;
    }

    if (this.resumeBtn) {
      this.resumeBtn.hidden = !state.freeExplore;
    }

    if (this.modeBadge) {
      if (state.freeExplore) {
        this.modeBadge.textContent = lang === 'it' ? 'ESPLORAZIONE LIBERA (IN PAUSA)' : 'FREE EXPLORE (PAUSED)';
        this.modeBadge.classList.add('free');
      } else if (state.awaitingStepContinue) {
        this.modeBadge.textContent = lang === 'it' ? 'STEP · IN ATTESA' : 'STEP · PAUSED';
        this.modeBadge.classList.remove('free');
      } else if (!state.playing) {
        this.modeBadge.textContent = lang === 'it' ? 'REGIA IN PAUSA' : 'DIRECTOR PAUSED';
        this.modeBadge.classList.remove('free');
      } else {
        this.modeBadge.textContent = lang === 'it' ? 'REGIA GUIDATA [F]' : 'GUIDED DIRECTOR [F]';
        this.modeBadge.classList.remove('free');
      }
    }

    // Highlight active speed/pace button
    if (this.paceBar) {
      this.paceBar.querySelectorAll('[data-pace]').forEach((btn) => {
        const val = btn.dataset.pace === 'step' ? 'step' : Number(btn.dataset.pace);
        btn.classList.toggle('active', val === state.pace);
      });
    }

    // Highlight active chapter scrubber segment
    if (this.scrubber) {
      this.scrubber.querySelectorAll('.realm-chap-seg').forEach((seg, idx) => {
        seg.classList.toggle('active', idx === state.chapterIndex);
        seg.classList.toggle('done', idx < state.chapterIndex);
        const fill = seg.querySelector('.chap-seg-fill');
        if (fill) {
          const pct = idx < state.chapterIndex ? 100 : idx === state.chapterIndex ? state.chapterProgress * 100 : 0;
          fill.style.width = `${pct.toFixed(1)}%`;
        }
      });
    }
  }

  syncTopControls() {
    if (this.langBtn) this.langBtn.textContent = this.getLang().toUpperCase();
    if (this.qualityBtn) this.qualityBtn.textContent = this.ui?.getQualityLabel?.() || this.engine.qualityTier.toUpperCase();
  }

  refreshLanguage() {
    this.syncTopControls();
    if (!this.activeProject) return;
    this.populateRealmStaticUI(this.activeProject);
    this.syncChapterNarrative(this.director.chapterIndex);
    this.syncDirectorUI(this.director.getState());
  }

  setQuality(tier) {
    this.syncTopControls();
    this.activeRealm?.setQuality?.(tier);
  }

  update(delta) {
    if (!this.activeRealm || !this.activeRealmId) return;

    // Smoothly keep 3D centerpiece framed in unobstructed area when narrative card toggles or viewport resizes
    const desiredOffset = !this.infoCollapsed && window.innerWidth >= 900 ? 1 : 0;
    this._targetOffsetRatio = desiredOffset;
    if (Math.abs(this._cameraOffsetRatio - this._targetOffsetRatio) > 0.002) {
      const k = CITADEL_CONFIG.reducedMotion ? 1 : 1 - Math.exp(-delta * 8);
      this._cameraOffsetRatio = THREE.MathUtils.lerp(this._cameraOffsetRatio, this._targetOffsetRatio, k);
      this.applyRealmViewOffset();
    }

    const dirFrame = this.director.update(delta);
    this.activeRealm.update(delta, dirFrame);

    // Update live chapter progress bar & tabular metric readout smoothly (~12Hz)
    this._uiTickAccum += delta;
    if (this._uiTickAccum >= 0.08) {
      this._uiTickAccum = 0;
      const activeFill = this.scrubber?.querySelector(
        `.realm-chap-seg[data-chapter="${dirFrame.chapterIndex}"] .chap-seg-fill`
      );
      if (activeFill) {
        activeFill.style.width = `${Math.min(100, dirFrame.chapterProgress * 100).toFixed(1)}%`;
      }
      this.updateLiveMetric(dirFrame.chapterIndex, dirFrame.chapterProgress);
    }
  }
}

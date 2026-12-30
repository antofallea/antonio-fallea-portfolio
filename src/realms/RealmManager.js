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
    this.request = null;
    this.failed = null;
    this.pace = CITADEL_CONFIG.defaultRealmPace;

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

    this.topBar = this.overlay.querySelector('.realm-top-bar');
    this.directorBar = document.querySelector('#realmDirectorBar');
    this.demoActions = document.querySelector('#realmDemoActions');
    this.status = document.querySelector('#portalStatus');
    this.retry = document.querySelector('#portalRetry');
    this.cancel = document.querySelector('#portalCancel');
    this.bindUIEvents();
    const measure = () => this.applyRealmViewOffset();
    const observer = new ResizeObserver(measure);
    for (const el of [this.topBar, this.narrativeCard, this.directorBar]) observer.observe(el);
    window.addEventListener('resize', measure);
    this.overlay.addEventListener('transitionend', measure);
  }

  isActive() {
    return Boolean(this.activeRealmId);
  }

  hasRealm(projectId) {
    return Object.hasOwn(REALM_LOADERS, projectId);
  }

  getLang() {
    return this.ui?.lang || 'en';
  }

  bindUIEvents() {
    this.retry.addEventListener('click', () => {
      if (!this.failed) return;
      const { id, chapter, reload } = this.failed;
      if (reload) this.ui.navigation.retry(id, chapter);
      else this.enterRealm(id, { chapter });
    });
    this.cancel.addEventListener('click', () => this.cancelEntry());
    document.querySelector('#realmCatalogBtn').addEventListener('click', () => this.ui.navigation.catalog());
    this.demoActions.addEventListener('click', (e) => {
      const button = e.target.closest('button[data-demo]');
      if (!button || !this.activeRealm) return;
      const id = button.dataset.demo;
      this.activeRealm.act?.(id, this.director.chapterIndex);
      if (id === 'replay') this.jumpTo(0);
      else this.syncDemo();
    });
    this.exitBtn?.addEventListener('click', () => this.exitToCitadel());
    this.prevBtn?.addEventListener('click', () => this.stepRealm(-1));
    this.nextBtn?.addEventListener('click', () => this.stepRealm(1));

    this.infoToggleBtn?.addEventListener('click', () => this.toggleInfoPanel());

    this.langBtn?.addEventListener('click', () => this.ui.toggleLanguage());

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
        this.jumpTo(idx);
      }
    });

    this.paceBar?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pace]');
      if (!btn) return;
      const raw = btn.dataset.pace;
      const pace = raw === 'step' ? 'step' : Number(raw);
      this.audio?.playClick?.();
      this.pace = pace;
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

    window.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (!this.activeRealmId && !this.request && !this.failed) return;
      if (e.target.closest?.('input,textarea,select,[contenteditable],dialog[open]')) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        if (this.failed || this.request) this.cancelEntry();
        else this.exitToCitadel();
        return;
      }
      if (e.code === 'BracketRight' || e.code === 'BracketLeft') {
        e.preventDefault();
        if (!e.repeat) this.stepRealm(e.code === 'BracketRight' ? 1 : -1);
        return;
      }
      if (!this.activeRealmId) return;
      if (['Space', 'ArrowRight', 'ArrowLeft'].includes(e.code) &&
          e.target.closest?.('button,a,summary,[role="slider"]')) return;
      switch (e.code) {
        case 'Space': if (!e.repeat) this.director.togglePlay(); break;
        case 'ArrowRight': this.jumpTo(this.director.chapterIndex + 1); break;
        case 'ArrowLeft': this.jumpTo(this.director.chapterIndex - 1); break;
        case 'KeyF': if (!e.repeat) this.director.toggleFreeExplore(); break;
        case 'KeyI': if (!e.repeat) this.toggleInfoPanel(); break;
        default: return;
      }
      e.preventDefault();
    });
  }

  jumpTo(index) {
    this.manualChapter = true;
    try {
      this.director.jumpToChapter(index, true);
    } finally {
      this.manualChapter = false;
    }
  }

  toggleInfoPanel() {
    this.audio?.playClick?.();
    this.setInfo(!this.infoCollapsed);
  }

  setInfo(collapsed) {
    this.infoCollapsed = collapsed;
    if (collapsed && this.narrativeCard.contains(document.activeElement)) this.infoToggleBtn.focus();
    this.narrativeCard.inert = collapsed;
    this.narrativeCard.classList.toggle('collapsed', collapsed);
    this.narrativeCard.setAttribute('aria-hidden', String(collapsed));
    this.infoToggleBtn.classList.toggle('active', !collapsed);
    this.infoToggleBtn.setAttribute('aria-pressed', String(!collapsed));
    this.applyRealmViewOffset();
  }

  applyRealmViewOffset() {
    if (!this.activeRealmId) return;
    const fullWidth = window.innerWidth;
    const fullHeight = window.innerHeight;
    const top = this.topBar.getBoundingClientRect().bottom;
    let bottom = this.directorBar.getBoundingClientRect().top;
    let right = fullWidth;
    if (!this.infoCollapsed) {
      const card = this.narrativeCard.getBoundingClientRect();
      if (card.left > fullWidth * 0.4) right = card.left;
      else bottom = Math.min(bottom, card.top);
    }
    const width = Math.max(1, right);
    const height = Math.max(1, bottom - top);
    this.director.setViewport({ width, height, fullWidth, fullHeight });
    this.realmCamera.setViewOffset(
      fullWidth, fullHeight, (fullWidth - width) / 2, (fullHeight - height) / 2 - top,
      fullWidth, fullHeight
    );
  }

  stepRealm(dir) {
    const idx = REALM_ORDER.indexOf(this.request?.id || this.failed?.id || this.activeRealmId);
    if (idx >= 0) return this.enterRealm(REALM_ORDER[(idx + dir + REALM_ORDER.length) % REALM_ORDER.length]);
  }

  syncDemo() {
    const demo = this.activeRealm?.getDemo?.(this.director.chapterIndex, this.getLang());
    document.querySelector('#realmDemo').hidden = !demo;
    const focus = document.activeElement?.dataset.demo;
    this.demoActions.replaceChildren();
    if (!demo) {
      if (focus) this.engine.canvas.focus({ preventScroll: true });
      return;
    }
    document.querySelector('#realmDemoNote').textContent = demo.note;
    for (const action of demo.actions) {
      const link = action.id === 'code';
      const el = document.createElement(link ? 'a' : 'button');
      if (link) {
        el.href = this.activeProject.link;
        el.target = '_blank';
        el.rel = 'noreferrer';
      } else {
        el.type = 'button';
        if (typeof action.pressed === 'boolean') el.setAttribute('aria-pressed', String(action.pressed));
      }
      el.dataset.demo = action.id;
      el.textContent = action.label;
      this.demoActions.append(el);
      if (focus === action.id) el.focus({ preventScroll: true });
    }
    if (focus && !this.demoActions.contains(document.activeElement)) this.demoActions.firstChild?.focus();
  }

  // Only the owner of the current request may commit a scene or touch the iris.
  // Import is intentionally not awaited inside the opaque part of the animation.
  async playPortalIris(req, accent, swap) {
    if (CITADEL_CONFIG.reducedMotion) {
      swap();
      return;
    }
    const half = Math.round(CITADEL_CONFIG.portalDuration * 310);
    const iris = this.portalIris;
    iris.style.setProperty('--portal-accent', accent);
    iris.style.setProperty('--portal-ms', half + 'ms');
    iris.style.setProperty('--portal-x', '50%');
    iris.style.setProperty('--portal-y', '50%');
    iris.classList.add('opening');
    await new Promise((resolve) => setTimeout(resolve, half));
    if (this.request !== req) return;
    swap();
    const anchor = this.activeRealm?.portalAnchor;
    if (anchor) {
      this.realmCamera.updateMatrixWorld();
      const p = anchor.clone().project(this.realmCamera);
      if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1) {
        iris.style.setProperty('--portal-x', (p.x + 1) * 50 + '%');
        iris.style.setProperty('--portal-y', (1 - p.y) * 50 + '%');
      }
    }
    iris.classList.replace('opening', 'closing');
    await new Promise((resolve) => setTimeout(resolve, half));
  }

  disposeRealm(realm) {
    if (!realm) return;
    try {
      realm.dispose?.();
    } catch (error) {
      console.warn('World cleanup', error);
    }
    if (realm.scene?.isScene) disposeObject3D(realm.scene, new Set([this.engine.envRT?.texture]));
  }

  disposeActiveRealm() {
    this.director.detach();
    this.disposeRealm(this.activeRealm);
    this.activeRealm = this.activeProject = this.activeRealmId = null;
  }

  clearTransition() {
    clearTimeout(this.request?.notice);
    clearTimeout(this.request?.timeout);
    this.request?.cancelImport?.();
    this.request = this.failed = null;
    this.transitioning = false;
    this.player.cancelPortalDive();
    this.portalIris.classList.remove('opening', 'closing');
    this.engine.canvas.classList.remove('dragging');
    this.status.hidden = true;
    document.body.classList.remove('realm-loading');
  }

  cancelEntry() {
    const closing = this.request?.committed;
    const direct = (this.failed || this.request)?.fromHistory;
    this.clearTransition();
    if (closing) return;
    if (direct) this.exitToCitadel();
    else if (!this.isActive()) this.ui.navigation.show();
    else this.engine.canvas.focus({ preventScroll: true });
  }

  showStatus(project, failed) {
    const it = this.getLang() === 'it';
    const message = failed
      ? (it ? 'Impossibile aprire' : 'Could not open')
      : (it ? 'Apertura in corso' : 'Opening');
    this.status.hidden = false;
    document.querySelector('#portalMessage').textContent = message + ' · ' + project.short;
    this.retry.hidden = !failed;
    if (failed) this.retry.focus();
  }

  async enterRealm(projectOrId, { chapter = 1, fromHistory = false } = {}) {
    const id = typeof projectOrId === 'string' ? projectOrId : projectOrId?.id;
    const project = this.projects.find((p) => p.id === id);
    if (!project || !this.hasRealm(id) || !this.ui.coreReady) return false;
    if (!Number.isInteger(chapter) || chapter < 1 || chapter > 4) chapter = 1;
    this.clearTransition();
    const nav = this.ui.navigation;
    if (!fromHistory) nav.capture();
    nav.closeDialogs();
    this.ui.terminal?.close();
    this.ui.toggleMap(false);
    if (id === this.activeRealmId) {
      if (fromHistory) this.director.jumpToChapter(chapter - 1, true, { direct: true });
      else nav.open('world', id, this.director.chapterIndex + 1);
      this.engine.canvas.focus({ preventScroll: true });
      return true;
    }

    const req = this.request = { id, chapter, fromHistory };
    this.transitioning = true;
    document.body.classList.add('realm-loading');
    req.notice = setTimeout(() => this.showStatus(project, false), 350);
    let next;
    let imported = false;
    try {
      const mod = await Promise.race([
        REALM_LOADERS[id](),
        // Dynamic import cannot be aborted, but its caller can finish now.
        new Promise((resolve) => { req.cancelImport = () => resolve(null); }),
        new Promise((_, reject) => {
          req.timeout = setTimeout(() => reject(new Error('World loading timed out')), 20000);
        }),
      ]);
      if (this.request !== req) return false;
      req.cancelImport = null;
      imported = true;
      clearTimeout(req.notice);
      clearTimeout(req.timeout);
      this.status.hidden = true;
      next = mod.createRealm({ engine: this.engine, project, qualityTier: this.engine.qualityTier });
      if (!next?.scene?.isScene || typeof next.update !== 'function' || next.keyframes?.length !== 4)
        throw new Error('Invalid scene');
      this.audio?.playWarp?.();
      if (!this.isActive()) {
        this.ui.enterWorldImmediate();
        this.city?.triggerMonumentAwakening?.(id);
        await this.player.portalDive(project, 0.53);
      }
      if (this.request !== req) return false;
      await this.playPortalIris(req, REALM_META[id].accentHex, () => {
        this.mountRealm(project, next, chapter);
        next = null;
        req.committed = true;
        if (!fromHistory) nav.open('world', id, chapter);
        this.ui.markVisited(project);
      });
      return this.activeRealmId === id;
    } catch (error) {
      if (this.request !== req) return false;
      if (next && this.activeRealm === next) {
        next = null;
        this.resetToCity();
      } else this.clearTransition();
      this.failed = { ...req, reload: !imported };
      this.showStatus(project, true);
      console.warn('World unavailable', id, error);
      return false;
    } finally {
      if (this.request === req) this.clearTransition();
      this.disposeRealm(next);
    }
  }

  mountRealm(project, instance, chapter) {
    const meta = REALM_META[project.id];
    this.disposeActiveRealm();
    this.activeRealm = instance;
    this.activeRealmId = project.id;
    this.activeProject = project;
    this.engine.setActiveScene(instance.scene, this.realmCamera);
    document.body.classList.add('realm-active');
    this.overlay.hidden = false;
    this.overlay.style.setProperty('--realm-accent', meta.accentHex);
    this.overlay.style.setProperty('--realm-secondary', meta.secondaryHex || '#38bdf8');
    this.overlay.classList.add('visible');
    document.querySelector('#realmDetails').open = false;
    this.populateRealmStaticUI(project);
    this.setInfo(this.infoCollapsed);
    this.director.attach(instance.keyframes, this.pace);
    if (chapter > 1) this.director.jumpToChapter(chapter - 1, true, { direct: true });
    this.syncTopControls();
    this.applyRealmViewOffset();
    this.engine.canvas.tabIndex = 0;
    this.engine.canvas.focus({ preventScroll: true });
    this.update(0);
  }

  unmountRealm() {
    const previous = this.activeRealmId;
    this.disposeActiveRealm();
    this.realmCamera.clearViewOffset();
    this.engine.setActiveScene(this.engine.scene, this.engine.camera);
    this.overlay.classList.remove('visible');
    this.overlay.hidden = true;
    document.body.classList.remove('realm-active');
    if (previous) this.city?.triggerMonumentAwakening?.(previous);
  }

  resetToCity() {
    this.clearTransition();
    if (this.activeRealm) this.unmountRealm();
  }

  async exitToCitadel() {
    this.clearTransition();
    const req = this.request = {};
    this.transitioning = true;
    const leave = () => {
      this.unmountRealm();
      this.ui.enterWorldImmediate();
      this.ui.navigation.open('base');
      req.committed = true;
      this.engine.canvas.focus({ preventScroll: true });
    };
    try {
      if (this.activeRealm) {
        this.audio?.playWarp?.();
        await this.playPortalIris(req, REALM_META[this.activeRealmId].accentHex, leave);
      } else leave();
    } finally {
      if (this.request === req) this.clearTransition();
    }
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
      this.resumeBtn.textContent = lang === 'it' ? 'RIPRENDI' : 'RESUME';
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
    document.querySelector('#realmMetricSource').href = ch.sourceUrl || this.activeProject.link;
    this.syncDemo();
    if (!this.transitioning) this.ui.navigation.chapter(this.activeRealmId, chapterIdx + 1, this.manualChapter);
  }

  updateLiveMetric(chapterIdx, progress) {
    if (!this.activeProject || !this.narrMetricVal) return;
    const meta = REALM_META[this.activeProject.id];
    const ch = meta?.chapters[chapterIdx];
    if (!ch || typeof ch.metricValue !== 'function') return;
    const stats = this.engine.getStats();
    const value = String(ch.metricValue(progress, stats, this.getLang()));
    if (value !== this.narrMetricVal.textContent) this.narrMetricVal.textContent = value;
  }

  syncDirectorUI(state) {
    const lang = this.getLang();

    if (this.playBtn) {
      const playing = state.playing && !state.freeExplore && !state.awaitingStepContinue;
      this.playBtn.innerHTML = playing ? '<span>❚❚</span>' : '<span>▶</span>';
      const label = lang === 'it' ? (playing ? 'Pausa' : 'Riproduci') : (playing ? 'Pause' : 'Play');
      this.playBtn.setAttribute('aria-label', label);
      this.playBtn.classList.toggle('paused', !playing);
    }

    if (this.continueBtn) {
      this.continueBtn.hidden = !state.awaitingStepContinue;
      if (this.continueBtn.hidden && document.activeElement === this.continueBtn) this.engine.canvas.focus();
    }

    if (this.resumeBtn) {
      this.resumeBtn.hidden = !state.freeExplore;
      if (this.resumeBtn.hidden && document.activeElement === this.resumeBtn) this.engine.canvas.focus();
    }

    if (this.modeBadge) {
      this.modeBadge.textContent = state.freeExplore
        ? (lang === 'it' ? 'Regia' : 'Director') : (lang === 'it' ? 'Esplora' : 'Explore');
      this.modeBadge.classList.toggle('free', state.freeExplore);
      this.modeBadge.setAttribute('aria-pressed', String(state.freeExplore));
    }

    // Highlight active speed/pace button
    if (this.paceBar) {
      this.paceBar.querySelectorAll('[data-pace]').forEach((btn) => {
        const val = btn.dataset.pace === 'step' ? 'step' : Number(btn.dataset.pace);
        btn.classList.toggle('active', val === state.pace);
        btn.setAttribute('aria-pressed', String(val === state.pace));
      });
    }

    // Highlight active chapter scrubber segment
    if (this.scrubber) {
      this.scrubber.querySelectorAll('.realm-chap-seg').forEach((seg, idx) => {
        seg.classList.toggle('active', idx === state.chapterIndex);
        seg.classList.toggle('done', idx < state.chapterIndex);
        seg.setAttribute('aria-current', idx === state.chapterIndex ? 'step' : 'false');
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
    if (!this.status.hidden) {
      const state = this.failed || this.request;
      const project = this.projects.find((p) => p.id === state?.id);
      if (project) this.showStatus(project, Boolean(this.failed));
    }
    if (!this.activeProject) return;
    this.populateRealmStaticUI(this.activeProject);
    this.syncChapterNarrative(this.director.chapterIndex);
    this.syncDirectorUI(this.director.getState());
  }

  setQuality(tier) {
    this.syncTopControls();
    this.activeRealm?.setQuality?.(tier);
    if (this.activeRealm) this.syncDemo();
  }

  update(delta) {
    if (!this.activeRealm || !this.activeRealmId) return;

    const dirFrame = this.director.update(delta);
    this.activeRealm.update(dirFrame.paused || dirFrame.reducedMotion ? 0 : delta, dirFrame);

    // Update live chapter progress bar & tabular metric readout smoothly (~12Hz)
    this._uiTickAccum += delta;
    if (this._uiTickAccum >= 0.08) {
      this._uiTickAccum = 0;
      const activeFill = this.scrubber?.querySelector(
        `.realm-chap-seg[data-chapter="${dirFrame.chapterIndex}"] .chap-seg-fill`
      );
      if (activeFill) {
        activeFill.style.width = `${Math.min(100, this.director.chapterProgress * 100).toFixed(1)}%`;
      }
      this.updateLiveMetric(dirFrame.chapterIndex, this.director.chapterProgress);
    }
  }
}

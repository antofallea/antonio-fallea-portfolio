import * as THREE from 'three';
import { UI_COPY } from '../data/portfolioData.js';
import { CITADEL_CONFIG } from '../config/citadelConfig.js';
import { HackerTerminal } from './HackerTerminal.js';

const FORK_SVG = `<svg class="icon-fork" viewBox="0 0 16 16" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"/></svg>`;
const DECODE_GLYPHS = '01ABCDEF#$%λ∀∃⊢/_';

export class UIManager {
  constructor({
    engine = null,
    player,
    city,
    camera,
    audio,
    projects,
    archiveProjects = [],
    infoPlace,
    archiveVaultPlace = null,
    districts,
    qualityTier = 'ultra',
    onToggleQuality,
  }) {
    this.engine = engine;
    this.player = player;
    this.city = city;
    this.camera = camera;
    this.audio = audio;
    this.projects = projects;
    this.archiveProjects = archiveProjects;
    this.infoPlace = infoPlace;
    this.archiveVaultPlace = archiveVaultPlace;
    this.districts = districts;
    this.qualityTier = qualityTier;
    this.highQuality = qualityTier !== 'eco';
    this.onToggleQuality = onToggleQuality;

    this.lang = localStorage.getItem('portfolioLang') || 'en';
    this.visited = new Set();
    this.activeFilter = 'all';
    this.archiveExpanded = false;
    this.activeDialogProject = null;
    this.nearbyPlace = null;
    // Start in 'hq' so entering Citadel does not triple-duplicate SEC-00 announcement
    this.currentDistrict = 'hq';
    this.toastTimer = null;
    this.districtTimer = null;
    this.coreReady = false;
    this.hudCompact = false;
    this.hoveredRadarPlace = null;
    this.realmManager = null;

    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this._projVec = new THREE.Vector3();
    this._visionLabelEls = new Map();
    this._trafficBlipPool = [];
    this._trafficFrame = 0;

    // DOM references
    this.canvas = document.querySelector('#world');
    this.topHud = document.querySelector('#topHud');
    this.sideHud = document.querySelector('#sideHud');
    this.controlsHud = document.querySelector('#controlsHud');
    this.zoneName = document.querySelector('#zoneName');
    this.zoneDot = document.querySelector('#zoneDot');
    this.coordsReadout = document.querySelector('#coordsReadout');
    this.fpsReadout = document.querySelector('#fpsReadout');
    this.streamBadge = document.querySelector('#streamBadge');
    this.streamBadgeText = document.querySelector('#streamBadgeText');
    this.visionToggle = document.querySelector('#visionToggle');
    this.visionLabelsContainer = document.querySelector('#visionLabels');
    this.openTerminalBtn = document.querySelector('#openTerminal');
    this.missionText = document.querySelector('#missionText');
    this.interactionPrompt = document.querySelector('#interactionPrompt');
    this.nearbyName = document.querySelector('#nearbyName');
    this.toast = document.querySelector('#toast');

    this.miniPlayer = document.querySelector('#miniPlayer');
    this.miniFovWrap = document.querySelector('#miniFovWrap');
    this.minimapPins = document.querySelector('#minimapPins');
    this.miniTraffic = document.querySelector('#miniTraffic');
    this.miniTooltip = document.querySelector('#miniTooltip');
    this.miniTrajSvg = document.querySelector('#miniTrajSvg');
    this.miniTrajLine = document.querySelector('#miniTrajLine');
    this.miniSonar = document.querySelector('#miniSonar');
    this.visitedCount = document.querySelector('#visitedCount');
    this.totalCount = document.querySelector('#totalCount');
    this.topCount = document.querySelector('#topCount');

    this.introScreen = document.querySelector('#introScreen');
    this.introLoader = document.querySelector('#introLoader');
    this.loaderStage = document.querySelector('#loaderStage');
    this.loaderPct = document.querySelector('#loaderPct');
    this.loaderFill = document.querySelector('#loaderFill');
    this.enterWorldBtn = document.querySelector('#enterWorld');
    this.introDirBtn = document.querySelector('#introOpenDirectory');

    this.projectDialog = document.querySelector('#projectDialog');
    this.directoryDialog = document.querySelector('#directoryDialog');
    this.infoDialog = document.querySelector('#infoDialog');
    this.directoryGrid = document.querySelector('#directoryGrid');
    this.archiveList = document.querySelector('#archiveList');
    this.archiveVaultToggle = document.querySelector('#archiveVaultToggle');
    this.archiveVaultDrawer = document.querySelector('#archiveVaultDrawer');
    this.archiveTogglePrefix = document.querySelector('#archiveTogglePrefix');
    this.archiveToggleText = document.querySelector('#archiveToggleText');
    this.profileDomains = document.querySelector('#profileDomains');

    this.langToggle = document.querySelector('#langToggle');
    this.qualityToggle = document.querySelector('#qualityToggle');
    this.sysMenuBtn = document.querySelector('#sysMenuBtn');
    this.sysPopover = document.querySelector('#sysPopover');
    this.popLangToggle = document.querySelector('#popLangToggle');
    this.popLangState = document.querySelector('#popLangState');
    this.popQualityToggle = document.querySelector('#popQualityToggle');
    this.popQualityState = document.querySelector('#popQualityState');
    this.popAudioToggle = document.querySelector('#popAudioToggle');
    this.popHudToggle = document.querySelector('#popHudToggle');
    this.popHudState = document.querySelector('#popHudState');
    this.toggleSideHudBtn = document.querySelector('#toggleSideHud');

    // Register compact popover audio button with AudioManager
    if (this.popAudioToggle) {
      this.audio?.registerButton?.(this.popAudioToggle);
    }

    // Sleek non-obstructive top-left laser-line sector telemetry strip (replaces huge center overlay!)
    this.districtUI = document.createElement('div');
    this.districtUI.className = 'district-announcement';
    this.districtUI.innerHTML = `<span class="d-laser"></span><div class="d-copy"><strong class="d-title"></strong><p class="d-sub"></p></div>`;
    document.body.appendChild(this.districtUI);

    if (this.totalCount) this.totalCount.textContent = String(this.projects.length);
    if (this.topCount) this.topCount.textContent = `0/${this.projects.length}`;

    this.setupTopHudObserver();
    this.buildMinimapPins();
    this.terminal = new HackerTerminal({
      projects: this.projects,
      archiveProjects: this.archiveProjects,
      infoPlace: this.infoPlace,
      archiveVaultPlace: this.archiveVaultPlace,
      ui: this,
      engine: this.engine,
      audio: this.audio,
      city: this.city,
      player: this.player,
    });
    this.startBootMatrix();
    this.animateBootConsole();
    this.setupListeners();
    this.applyLanguage(false);
    this.scheduleIdleRenderPreload();
  }

  // Keep --top-hud-h synced so .toast and .district-announcement NEVER overlap .top-hud
  setupTopHudObserver() {
    if (!this.topHud) return;
    const sync = () => {
      const h = Math.ceil(this.topHud.getBoundingClientRect().height || 68);
      document.documentElement.style.setProperty('--top-hud-h', `${h}px`);
    };
    sync();
    if (typeof ResizeObserver !== 'undefined') {
      this._hudRO = new ResizeObserver(sync);
      this._hudRO.observe(this.topHud);
    }
    window.addEventListener('resize', sync);
  }

  // Preload all project renders lazily in browser idle time so Directory / Dossier never flash black boxes
  scheduleIdleRenderPreload() {
    const urls = [...this.projects, ...this.archiveProjects].map((p) => p.render).filter(Boolean);
    const preload = () => {
      urls.forEach((src) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      });
    };
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(preload, { timeout: 3500 });
    } else {
      setTimeout(preload, 1200);
    }
  }

  animateBootConsole() {
    const lines = document.querySelectorAll('#bootConsole .boot-line');
    if (!lines.length || CITADEL_CONFIG.reducedMotion) {
      lines.forEach((l) => l.classList.add('typed'));
      return;
    }
    lines.forEach((line, idx) => {
      setTimeout(() => {
        line.classList.add('typed');
      }, 140 + idx * 240);
    });
  }

  startBootMatrix() {
    const canvas = document.querySelector('#bootMatrix');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const glyphs = '01∀∃λ⊢□◇→∧∨MERIDIANAXIOMLEAN4';
    const fontSize = 14;
    let drops = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const cols = Math.ceil(canvas.width / fontSize);
      drops = Array.from({ length: cols }, () => Math.random() * -35);
    };
    resize();
    this._bootMatrixResize = resize;
    window.addEventListener('resize', resize);

    const intervalMs = CITADEL_CONFIG.reducedMotion ? 160 : 58;
    this._bootMatrixTimer = setInterval(() => {
      if (this.introScreen?.classList.contains('hidden')) {
        clearInterval(this._bootMatrixTimer);
        window.removeEventListener('resize', resize);
        return;
      }
      ctx.fillStyle = 'rgba(3, 6, 10, 0.16)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
      for (let i = 0; i < drops.length; i++) {
        const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
        const isViolet = i % 7 === 0;
        ctx.fillStyle = isViolet ? 'rgba(168, 85, 247, 0.50)' : 'rgba(0, 255, 102, 0.36)';
        ctx.fillText(ch, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i] += 0.85;
      }
    }, intervalMs);
  }

  // Cyber glyph-decode micro-animation (~200ms) for live EN <-> IT swaps & sector banners
  glyphDecodeElement(el, targetText, durationMs = 200) {
    if (!el) return;
    if (CITADEL_CONFIG.reducedMotion || durationMs <= 0) {
      el.textContent = targetText;
      return;
    }
    const start = performance.now();
    const len = targetText.length;
    const step = (now) => {
      const p = Math.min(1, (now - start) / durationMs);
      const locked = Math.floor(p * len);
      let out = targetText.slice(0, locked);
      for (let i = locked; i < len; i++) {
        const ch = targetText[i];
        out += ch === ' ' || ch === '/' || ch === '·' ? ch : DECODE_GLYPHS[(i + Math.floor(now * 0.08)) % DECODE_GLYPHS.length];
      }
      el.textContent = out;
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = targetText;
      }
    };
    requestAnimationFrame(step);
  }

  toggleVision() {
    if (!this.engine) return false;
    const origin = this.player?.group?.position?.clone?.() || new THREE.Vector3(0, 1.4, 13.8);
    origin.y += 1.4;
    const active = this.engine.toggleNetrunnerVision(origin);
    this.player?.setVisionState?.(active);
    document.body.classList.toggle('netrunner-vision', active);
    if (this.visionToggle) {
      this.visionToggle.classList.toggle('active', active);
      this.visionToggle.setAttribute('aria-pressed', String(active));
    }
    if (this.visionLabelsContainer) {
      this.visionLabelsContainer.classList.toggle('active', active);
      this.visionLabelsContainer.setAttribute('aria-hidden', String(!active));
    }
    this.audio.playVisionSonar?.(active);
    this.showToast(active ? 'NETRUNNER 3D VISION // SCAN WAVE ENGAGED' : 'OPTICS // AGX PHOTOREAL NOIR');
    return active;
  }

  t() {
    return UI_COPY[this.lang] || UI_COPY.en;
  }

  getQualityLabel(tier = this.qualityTier) {
    const copy = this.t();
    if (tier === 'ultra') return copy.qualityHigh;
    if (tier === 'high') return copy.qualityMed || 'HIGH';
    return copy.qualityPerf;
  }

  // Called by main.js after live runtime quality hot-swap (zero page reload!)
  setQualityTier(tier) {
    this.qualityTier = tier;
    this.highQuality = tier !== 'eco';
    const label = this.getQualityLabel(tier);
    if (this.qualityToggle) this.glyphDecodeElement(this.qualityToggle, label, 170);
    if (this.popQualityState) this.popQualityState.textContent = label;
    document.body.dataset.quality = tier;
    this.showToast(`GFX PRESET // ${label} (LIVE HOT-SWAP)`);
  }

  // Called as soon as Phase A critical core mounts (<2s) -> unlocks ./ENTER_CITADEL immediately!
  setCoreReady() {
    if (this.coreReady) return;
    this.coreReady = true;
    if (this.enterWorldBtn) this.enterWorldBtn.disabled = false;
    if (this.introDirBtn) this.introDirBtn.disabled = false;
    if (this.introLoader) this.introLoader.classList.add('ready');
  }

  setLoadingProgress(pct, stageText = '') {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (this.loaderPct) this.loaderPct.textContent = `${clamped}%`;
    if (this.loaderFill) this.loaderFill.style.width = `${clamped}%`;
    if (stageText && this.loaderStage) {
      this.loaderStage.textContent = stageText;
    }

    // Update discreet background streaming indicator once user is inside the 3D world
    if (this.streamBadge) {
      if (clamped < 100 && this.coreReady) {
        this.streamBadge.hidden = false;
        if (this.streamBadgeText) {
          this.streamBadgeText.textContent = `${this.t().streamingSectors || 'STREAMING'} ${clamped}%`;
        }
      } else if (clamped >= 100) {
        this.streamBadge.hidden = true;
      }
    }

    if (clamped >= 100) {
      if (this.introLoader) this.introLoader.classList.add('done');
      this.setCoreReady();
    }
  }

  setRealmManager(realmManager) {
    this.realmManager = realmManager;
  }

  enterProjectRealm(projectOrId) {
    if (this.realmManager?.hasRealm(typeof projectOrId === 'string' ? projectOrId : projectOrId?.id)) {
      this.realmManager.enterRealm(projectOrId);
      return true;
    }
    if (projectOrId && typeof projectOrId === 'object') {
      this.openProject(projectOrId);
    }
    return false;
  }

  enterWorldImmediate() {
    if (this.introScreen && !this.introScreen.classList.contains('hidden')) {
      this.introScreen.classList.add('hidden');
      this.introScreen.classList.remove('exiting');
      this.player.cameraIntroPhase = false;
      this.player.cameraMode = 'thirdPerson';
      document.body.classList.add('hud-revealed', 'citadel-entered');
    }
  }

  toggleLanguage() {
    this.lang = this.lang === 'en' ? 'it' : 'en';
    localStorage.setItem('portfolioLang', this.lang);
    this.audio.playClick();
    this.applyLanguage(true);
    this.realmManager?.refreshLanguage?.();
  }

  cycleQualityFromUI() {
    this.audio.playClick();
    if (this.onToggleQuality) this.onToggleQuality();
  }

  enterWorld() {
    if (!this.introScreen || this.introScreen.classList.contains('hidden')) return;

    // 1. Trigger clip-path + glitch-out exit animation on intro overlay
    this.engine?.triggerGlitch?.(0.55, 0.38);
    this.introScreen.classList.add('exiting');
    setTimeout(() => {
      this.introScreen.classList.add('hidden');
      this.introScreen.classList.remove('exiting');
    }, CITADEL_CONFIG.reducedMotion ? 80 : 620);

    // 2. Launch continuous Catmull-Rom crane dive into third-person operative view + staggered HUD reveal!
    this.player.startIntroSwoop(() => {
      document.body.classList.add('citadel-entered');
      this.showToast(this.t().welcomeToast);
    });
    // Start staggered HUD entry slightly before swoop settles (60ms cadence via CSS vars)
    setTimeout(() => {
      document.body.classList.add('hud-revealed');
    }, CITADEL_CONFIG.reducedMotion ? 40 : 420);
  }

  toggleHudCompact() {
    this.hudCompact = !this.hudCompact;
    document.body.classList.toggle('hud-compact', this.hudCompact);
    if (this.popHudState) this.popHudState.textContent = this.hudCompact ? 'MINI' : 'FULL';
    this.audio?.playClick?.();
  }

  toggleSysPopover(forceState = null) {
    if (!this.sysPopover || !this.sysMenuBtn) return;
    const next = forceState !== null ? Boolean(forceState) : this.sysPopover.hidden;
    this.sysPopover.hidden = !next;
    this.sysMenuBtn.setAttribute('aria-expanded', String(next));
    this.sysMenuBtn.classList.toggle('active', next);
  }

  triggerRadarSonar() {
    if (!this.miniSonar) return;
    this.miniSonar.classList.remove('pinging');
    void this.miniSonar.offsetWidth;
    this.miniSonar.classList.add('pinging');
  }

  buildMinimapPins() {
    if (!this.minimapPins) return;
    this.minimapPins.innerHTML = '';

    const toNumPct = (val) => THREE.MathUtils.clamp(50 + (val / 50) * 44, 6, 94);
    const visiblePlaces = [...this.projects, this.infoPlace];

    visiblePlaces.forEach((place) => {
      const px = toNumPct(place.position.x);
      const pz = toNumPct(place.position.z);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-pin ${place.id === 'info' ? 'info-pin' : 'unvisited'}`;
      btn.dataset.placeId = place.id;
      btn.dataset.px = String(px);
      btn.dataset.pz = String(pz);
      btn.style.left = `${px}%`;
      btn.style.top = `${pz}%`;
      btn.style.background = place.colorHex;
      btn.style.color = place.colorHex;
      btn.setAttribute('aria-label', `Warp to ${place.short}`);

      btn.addEventListener('pointerenter', () => {
        this.hoveredRadarPlace = { place, px, pz };
        this.audio?.playHover?.();
        this.showMiniTooltip(place, px, pz);
        this.updateMiniTrajectory();
      });

      btn.addEventListener('pointerleave', () => {
        this.hoveredRadarPlace = null;
        if (this.miniTooltip) this.miniTooltip.hidden = true;
        if (this.miniTrajSvg) this.miniTrajSvg.classList.remove('visible');
      });

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.hoveredRadarPlace = null;
        if (this.miniTooltip) this.miniTooltip.hidden = true;
        if (this.miniTrajSvg) this.miniTrajSvg.classList.remove('visible');
        this.warpToPlace(place, false);
      });

      this.minimapPins.appendChild(btn);
    });
  }

  showMiniTooltip(place, px, pz) {
    if (!this.miniTooltip) return;
    const isVisited = this.visited.has(place.id);
    const signal = place.holoSignal || (place.id === 'info' ? 'ENGINEER DOSSIER' : '');
    this.miniTooltip.innerHTML = `<strong>${place.short}</strong><span>${signal}${isVisited ? ' · ✓' : ''}</span>`;
    this.miniTooltip.style.left = `${THREE.MathUtils.clamp(px, 24, 76)}%`;
    this.miniTooltip.style.top = pz > 68 ? `${pz - 16}%` : `${pz + 14}%`;
    this.miniTooltip.style.borderColor = place.colorHex;
    this.miniTooltip.hidden = false;
  }

  updateMiniTrajectory() {
    if (!this.miniTrajSvg || !this.miniTrajLine || !this.hoveredRadarPlace) return;
    const px = THREE.MathUtils.clamp(50 + (this.player.group.position.x / 50) * 44, 4, 96);
    const pz = THREE.MathUtils.clamp(50 + (this.player.group.position.z / 50) * 44, 4, 96);
    this.miniTrajLine.setAttribute('x1', px.toFixed(1));
    this.miniTrajLine.setAttribute('y1', pz.toFixed(1));
    this.miniTrajLine.setAttribute('x2', this.hoveredRadarPlace.px.toFixed(1));
    this.miniTrajLine.setAttribute('y2', this.hoveredRadarPlace.pz.toFixed(1));
    this.miniTrajLine.style.stroke = this.hoveredRadarPlace.place.colorHex || '#00ff66';
    this.miniTrajSvg.classList.add('visible');
  }

  refreshLiveStats() {
    this.renderDirectoryCards();
    if (this.projectDialog.open && this.activeDialogProject) {
      this.populateProjectDialog(this.activeDialogProject);
    }
  }

  setArchiveExpanded(expanded, scrollIntoView = false) {
    this.archiveExpanded = expanded;
    const copy = this.t();
    if (this.archiveVaultDrawer) {
      if (expanded) {
        this.archiveVaultDrawer.hidden = false;
        requestAnimationFrame(() => this.archiveVaultDrawer.classList.add('open'));
      } else {
        this.archiveVaultDrawer.classList.remove('open');
        setTimeout(() => {
          if (!this.archiveExpanded) this.archiveVaultDrawer.hidden = true;
        }, 280);
      }
    }
    if (this.archiveVaultToggle) {
      this.archiveVaultToggle.setAttribute('aria-expanded', String(expanded));
      this.archiveVaultToggle.classList.toggle('expanded', expanded);
    }
    if (this.archiveTogglePrefix) {
      this.archiveTogglePrefix.textContent = expanded ? '[−]' : '[+]';
    }
    if (this.archiveToggleText) {
      this.archiveToggleText.textContent = expanded ? copy.archiveToggleOpenLabel : copy.archiveToggleLabel;
    }
    if (expanded) {
      this.renderArchiveList();
      if (scrollIntoView) {
        requestAnimationFrame(() => {
          document.querySelector('#archiveVaultSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    }
  }

  openArchiveVault() {
    this.enterWorld();
    this.openDirectory();
    this.setArchiveExpanded(true, true);
    this.showToast(this.t().vaultToast);
  }

  applyLanguage(animateDecode = true) {
    const copy = this.t();
    document.documentElement.lang = this.lang;
    const langUpper = this.lang.toUpperCase();
    if (this.langToggle) {
      if (animateDecode) this.glyphDecodeElement(this.langToggle, langUpper, 170);
      else this.langToggle.textContent = langUpper;
    }
    if (this.popLangState) this.popLangState.textContent = langUpper;

    const qualLabel = this.getQualityLabel();
    if (this.qualityToggle) this.qualityToggle.textContent = qualLabel;
    if (this.popQualityState) this.popQualityState.textContent = qualLabel;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (typeof copy[key] === 'string') {
        const isHudLabel = Boolean(el.closest('.hud'));
        if (animateDecode && isHudLabel) {
          this.glyphDecodeElement(el, copy[key], 200);
        } else {
          el.textContent = copy[key];
        }
      }
    });

    if (this.archiveToggleText) {
      this.archiveToggleText.textContent = this.archiveExpanded
        ? copy.archiveToggleOpenLabel
        : copy.archiveToggleLabel;
    }

    if (this.profileDomains) {
      this.profileDomains.innerHTML = copy.profileDomains
        .map(
          (d) => `
          <div class="domain-tile">
            <strong>${d.title}</strong>
            <span>${d.detail}</span>
          </div>`
        )
        .join('');
    }

    if (this.nearbyPlace && this.missionText) {
      const txt = `${copy.promptAction}: ${this.nearbyPlace.short}`;
      if (animateDecode) this.glyphDecodeElement(this.missionText, txt, 200);
      else this.missionText.textContent = txt;
    } else if (this.missionText) {
      const txt = this.visited.size >= this.projects.length ? copy.allExploredMission : copy.defaultMission;
      if (animateDecode) this.glyphDecodeElement(this.missionText, txt, 200);
      else this.missionText.textContent = txt;
      if (this.zoneName) {
        const activeDistrict = this.districts.find((d) => d.id === this.currentDistrict);
        const zText = activeDistrict
          ? activeDistrict.name[this.lang]
          : this.player.group.position.length() < 14
            ? copy.baseCamp
            : copy.openWorld;
        if (animateDecode) this.glyphDecodeElement(this.zoneName, zText, 200);
        else this.zoneName.textContent = zText;
      }
    }

    this.renderDirectoryCards();
    if (this.archiveExpanded) this.renderArchiveList();
    if (this.projectDialog.open && this.activeDialogProject) {
      this.populateProjectDialog(this.activeDialogProject);
    }
  }

  renderSignalPills(project, maxCount = 3) {
    const signals = project.signals?.[this.lang] || [];
    if (!signals.length) return '';
    return signals
      .slice(0, maxCount)
      .map((s) => `<span class="sig-pill sig-${s.kind}">${s.kind === 'fork' ? FORK_SVG : ''}${s.label}</span>`)
      .join('');
  }

  // Wire smooth blur-up decode transition on render images (eliminates black boxes!)
  attachBlurUpLoader(imgEl) {
    if (!imgEl) return;
    const wrap = imgEl.parentElement;
    const markLoaded = () => {
      imgEl.classList.add('loaded');
      wrap?.classList.add('img-ready');
    };
    imgEl.classList.remove('loaded');
    wrap?.classList.remove('img-ready');

    if (imgEl.complete && imgEl.naturalWidth > 0) {
      markLoaded();
      return;
    }
    const onDone = () => {
      if (typeof imgEl.decode === 'function') {
        imgEl.decode().catch(() => {}).finally(markLoaded);
      } else {
        markLoaded();
      }
    };
    imgEl.addEventListener('load', onDone, { once: true });
    imgEl.addEventListener('error', markLoaded, { once: true });
  }

  // Editorial cursor-tracking specular spotlight & controlled 3D micro-tilt (max 4deg) on directory cards
  bindDirectoryCardMotion() {
    if (!this.directoryGrid || CITADEL_CONFIG.reducedMotion) return;
    const cards = this.directoryGrid.querySelectorAll('.dir-card');
    cards.forEach((card, idx) => {
      card.style.setProperty('--stagger-idx', String(idx));
      const img = card.querySelector('.dir-card-thumb img');
      this.attachBlurUpLoader(img);

      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const nx = (x / rect.width) * 2 - 1;
        const ny = (y / rect.height) * 2 - 1;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
        card.style.setProperty('--tilt-y', `${(nx * 3.8).toFixed(2)}deg`);
        card.style.setProperty('--tilt-x', `${(-ny * 3.8).toFixed(2)}deg`);
      });

      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      });
    });
  }

  renderDirectoryCards() {
    if (!this.directoryGrid) return;
    const copy = this.t();
    const list =
      this.activeFilter === 'all'
        ? this.projects
        : this.projects.filter((p) => p.category === this.activeFilter);

    this.directoryGrid.innerHTML = list
      .map((p) => {
        const isVisited = this.visited.has(p.id);
        const hasFork = (p.stats?.forks || 0) > 0;
        return `
          <article class="dir-card ${hasFork ? 'has-traction' : ''}" style="--card-accent: ${p.colorHex}">
            <div class="dir-card-thumb shimmer-box">
              <img src="${p.render}" alt="${p.title[this.lang]}" decoding="async" />
              <div class="dir-card-badges">
                <span class="dir-idx">${p.index} · ${p.primaryLang}</span>
                <div class="dir-badge-right">
                  ${hasFork ? `<span class="dir-fork-pill">${FORK_SVG} ${p.stats.forks} ${p.stats.forks === 1 ? 'FORK' : 'FORKS'}</span>` : ''}
                  ${isVisited ? `<span class="dir-explored">${copy.exploredBadge}</span>` : ''}
                </div>
              </div>
            </div>
            <div class="dir-card-body">
              <div class="dir-card-meta">${p.type[this.lang]}</div>
              <h3>${p.title[this.lang]}</h3>
              <div class="dir-card-signals">${this.renderSignalPills(p, 3)}</div>
              <p>${p.tagline[this.lang]}</p>
              <div class="dir-card-actions">
                <button type="button" class="dir-btn primary" data-action="inspect" data-id="${p.id}">
                  ${copy.inspectCard}
                </button>
                <button type="button" class="dir-btn" data-action="warp" data-id="${p.id}">
                  ${copy.warpCard}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    this.bindDirectoryCardMotion();
  }

  renderArchiveList() {
    if (!this.archiveList) return;
    const copy = this.t();
    this.archiveList.innerHTML = this.archiveProjects
      .map(
        (p) => `
        <article class="archive-row" style="--row-accent: ${p.colorHex}">
          <div class="archive-row-left">
            <span class="archive-idx">${p.index}</span>
            <div class="archive-row-info">
              <div class="archive-row-top">
                <span class="archive-course">${p.courseTag[this.lang]}</span>
                <span class="archive-lang">${p.primaryLang} · ${p.year}</span>
              </div>
              <h4>${p.title[this.lang]}</h4>
              <p>${p.tagline[this.lang]}</p>
            </div>
          </div>
          <div class="archive-row-actions">
            <button type="button" class="archive-btn" data-archive-inspect="${p.id}">
              ${copy.archiveDossier}
            </button>
            <a class="archive-btn subtle" href="${p.link}" target="_blank" rel="noreferrer">
              ${copy.archiveOpenRepo} ↗
            </a>
          </div>
        </article>
      `
      )
      .join('');
  }

  openInfoModal() {
    this.audio.playClick();
    if (!this.infoDialog.open) this.infoDialog.showModal();
  }

  setupListeners() {
    this.enterWorldBtn?.addEventListener('click', () => {
      this.audio.playClick();
      this.enterWorld();
    });

    this.introDirBtn?.addEventListener('click', () => {
      this.audio.playClick();
      this.enterWorld();
      this.openDirectory();
    });

    document.querySelector('#returnBase')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.audio.playWarp();
      this.enterWorld();
      this.player.resetToBase();
    });

    document.querySelector('#openDirectory')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openDirectory();
    });

    document.querySelector('#openInfo')?.addEventListener('click', () => {
      this.openInfoModal();
    });

    this.openTerminalBtn?.addEventListener('click', () => {
      this.enterWorld();
      this.terminal?.toggle();
    });

    this.visionToggle?.addEventListener('click', () => {
      this.enterWorld();
      this.toggleVision();
    });

    this.toggleSideHudBtn?.addEventListener('click', () => this.toggleHudCompact());

    // Compact SYS popover controls
    this.sysMenuBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.playClick();
      this.toggleSysPopover();
    });
    document.addEventListener('click', (e) => {
      if (this.sysPopover && !this.sysPopover.hidden && !e.target.closest('#sysPopoverWrap')) {
        this.toggleSysPopover(false);
      }
    });

    const handleLangSwitch = () => this.toggleLanguage();
    this.langToggle?.addEventListener('click', handleLangSwitch);
    this.popLangToggle?.addEventListener('click', handleLangSwitch);

    const handleQualitySwitch = () => this.cycleQualityFromUI();
    this.qualityToggle?.addEventListener('click', handleQualitySwitch);
    this.popQualityToggle?.addEventListener('click', handleQualitySwitch);

    this.popHudToggle?.addEventListener('click', () => {
      this.toggleHudCompact();
      this.toggleSysPopover(false);
    });

    // Subtle mechanical hover audio tick across HUD controls
    document.addEventListener('pointerover', (e) => {
      if (e.target.closest?.('.hud-btn, .dir-btn, .filter-pill, .term-quick button')) {
        this.audio?.playHover?.();
      }
    });

    // Discreet archive vault entry points
    document.querySelector('#hudArchiveTrigger')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openArchiveVault();
    });

    document.querySelector('#profileArchiveBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.infoDialog.close();
      this.openArchiveVault();
    });

    this.archiveVaultToggle?.addEventListener('click', () => {
      this.audio.playClick();
      this.setArchiveExpanded(!this.archiveExpanded, !this.archiveExpanded);
    });

    this.archiveList?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-archive-inspect]');
      if (!btn) return;
      const proj = this.archiveProjects.find((p) => p.id === btn.dataset.archiveInspect);
      if (!proj) return;
      this.audio.playClick();
      this.directoryDialog.close();
      this.openProject(proj);
    });

    // Copy CLI command inside Dossier
    document.querySelector('#dialogCliCopy')?.addEventListener('click', async () => {
      const cmd = this.activeDialogProject?.cliCmd;
      if (!cmd) return;
      try {
        await navigator.clipboard.writeText(cmd);
        this.audio.playDiscover();
        const btn = document.querySelector('#dialogCliCopy');
        if (btn) {
          btn.classList.add('copied');
          setTimeout(() => btn.classList.remove('copied'), 1200);
        }
        this.showToast(this.t().copiedToast || 'Copied CLI command');
      } catch {
        this.showToast(cmd);
      }
    });

    document.querySelector('#closeProjectDialog')?.addEventListener('click', () => this.projectDialog.close());
    document.querySelector('#closeDirectoryDialog')?.addEventListener('click', () => this.directoryDialog.close());
    document.querySelector('#closeInfoDialog')?.addEventListener('click', () => this.infoDialog.close());

    // Smooth camera return from 3D-to-UI inspect mode whenever Project Dossier closes (ESC, button, backdrop)
    this.projectDialog?.addEventListener('close', () => {
      document.body.classList.remove('inspect-3d-active');
      this.projectDialog.classList.remove('split-3d-mode');
      this.player.exitInspect();
    });

    [this.projectDialog, this.directoryDialog, this.infoDialog].forEach((dlg) => {
      dlg?.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    });

    document.querySelector('#dialogWarp')?.addEventListener('click', () => {
      if (!this.activeDialogProject || !this.activeDialogProject.position) return;
      const target = this.activeDialogProject;
      this.projectDialog.close();
      this.warpToPlace(target, false);
    });

    document.querySelector('#directoryFilters')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      this.activeFilter = btn.dataset.filter;
      document.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b === btn));
      this.audio.playClick();
      this.directoryGrid?.classList.add('filtering');
      setTimeout(() => {
        this.renderDirectoryCards();
        this.directoryGrid?.classList.remove('filtering');
      }, CITADEL_CONFIG.reducedMotion ? 0 : 90);
    });

    this.directoryGrid?.addEventListener('click', (e) => {
      const btn = e.target.closest('.dir-btn');
      if (!btn) return;
      const proj = this.projects.find((p) => p.id === btn.dataset.id);
      if (!proj) return;
      this.directoryDialog.close();
      if (btn.dataset.action === 'inspect') {
        this.enterProjectRealm(proj);
      } else {
        this.warpToPlace(proj, false);
      }
    });

    document.querySelector('#exploreTouch')?.addEventListener('click', () => this.exploreNearby());
    window.addEventListener('keydown', (e) => {
      if (this.realmManager?.isActive()) return;
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (this.player.cameraIntroPhase) {
        if (e.code === 'Enter' && !this.enterWorldBtn.disabled) this.enterWorld();
        return;
      }
      if (e.code === 'Escape') {
        if (this.terminal?.isOpen) {
          e.preventDefault();
          this.terminal.close();
          return;
        }
        if (this.sysPopover && !this.sysPopover.hidden) this.toggleSysPopover(false);
        return;
      }
      if (e.code === 'KeyE') {
        this.exploreNearby();
      } else if (e.code === 'KeyT' || e.code === 'Backquote') {
        e.preventDefault();
        this.terminal?.toggle();
      } else if (e.code === 'KeyV') {
        e.preventDefault();
        this.toggleVision();
      } else if (e.code === 'KeyM' || e.code === 'KeyH') {
        e.preventDefault();
        this.toggleHudCompact();
      }
    });

    document.querySelectorAll('[data-dir]').forEach((b) => {
      const dir = b.dataset.dir;
      const start = (e) => {
        e.preventDefault();
        this.player.touch.add(dir);
      };
      const end = () => this.player.touch.delete(dir);
      b.addEventListener('pointerdown', start);
      b.addEventListener('pointerup', end);
      b.addEventListener('pointerleave', end);
      b.addEventListener('pointercancel', end);
    });

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let totalDrag = 0;

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.realmManager?.isActive() || this.player.cameraIntroPhase || e.button !== 0) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      totalDrag = 0;
      this.canvas.classList.add('dragging');
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.realmManager?.isActive() || this.player.cameraIntroPhase) return;

      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        totalDrag += Math.hypot(dx, dy);

        const sens = e.pointerType === 'mouse' ? 0.0052 : 0.0075;
        this.player.orbitBy(dx * sens, dy * 0.0038);
        return;
      }

      if (e.pointerType === 'mouse' && this.player.cameraMode === 'thirdPerson') {
        const hit = this.pickClickable(e.clientX, e.clientY);
        this.canvas.classList.toggle('hovering-hub', Boolean(hit));
        this.city.setHighlightedHub(hit ? hit.object.userData.hubGroup : null);
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      this.canvas.classList.remove('dragging');

      if (!this.realmManager?.isActive() && !this.player.cameraIntroPhase && this.player.cameraMode === 'thirdPerson' && totalDrag < 7) {
        const hit = this.pickClickable(e.clientX, e.clientY);
        if (hit && hit.object.userData.targetPlace) {
          this.handlePavilionClick(hit.object.userData.targetPlace);
        }
      }
    });
  }

  pickClickable(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.city.clickables, false);
    return hits.length > 0 ? hits[0] : null;
  }

  handlePavilionClick(place) {
    const dist = this.player.group.position.distanceTo(place.position);
    if (dist < 11.5) {
      this.triggerPlaceInteraction(place);
      return;
    }

    const toPlayer = this.player.group.position.clone().sub(place.position);
    toPlayer.y = 0;
    if (toPlayer.lengthSq() < 0.01) toPlayer.set(0, 0, 1);
    toPlayer.normalize();
    const stopPoint = place.position.clone().addScaledVector(toPlayer, 5.8);

    this.audio.playClick();
    this.showToast(`→ ${place.short}`);
    this.player.travelTo(stopPoint, () => this.triggerPlaceInteraction(place));
  }

  triggerPlaceInteraction(place) {
    if (place.id === 'info') {
      this.openInfoModal();
    } else if (place.id === 'archive_vault') {
      this.audio.playDiscover();
      this.openArchiveVault();
    } else if (place.pinned && this.realmManager?.hasRealm(place.id)) {
      this.enterProjectRealm(place);
    } else {
      this.openProject(place);
    }
  }

  warpToPlace(place, openAfter = false) {
    this.enterWorld();
    this.audio.playWarp();
    this.engine?.triggerGlitch?.(0.58, 0.3);
    this.showToast(this.t().warpedToast(place.short));

    // Parabolic high-speed spline flight -> monument awakening on landing!
    this.player.warpTo(place, () => {
      this.city.triggerMonumentAwakening(place.id);
      if (openAfter) {
        this.triggerPlaceInteraction(place);
      }
    });
  }

  openDirectory() {
    this.renderDirectoryCards();
    if (!this.directoryDialog.open) {
      this.directoryDialog.showModal();
    }
  }

  showToast(text) {
    if (!this.toast) return;
    this.toast.textContent = text;
    this.toast.classList.add('visible');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.classList.remove('visible'), 2500);
  }

  // Non-obstructive upper-left telemetry strip with laser bar + fast decode (auto-dismiss in 2.2s)
  announceDistrict(district) {
    const titleEl = this.districtUI.querySelector('.d-title');
    const subEl = this.districtUI.querySelector('.d-sub');
    const laserEl = this.districtUI.querySelector('.d-laser');
    const title = district.name[this.lang];

    if (laserEl) laserEl.style.background = district.color;
    if (titleEl) {
      titleEl.style.color = district.color;
      this.glyphDecodeElement(titleEl, title, 210);
    }
    if (subEl) subEl.textContent = district.subtitle[this.lang];

    this.districtUI.style.setProperty('--sector-accent', district.color);
    this.districtUI.classList.remove('show');
    void this.districtUI.offsetWidth;
    this.districtUI.classList.add('show');

    if (this.districtTimer) clearTimeout(this.districtTimer);
    this.districtTimer = setTimeout(() => {
      this.districtUI.classList.remove('show');
    }, 2200);
  }

  markVisited(project) {
    if (!project.pinned) return;
    if (this.visited.has(project.id)) return;
    this.visited.add(project.id);
    this.city.markHubVisited(project.id);
    this.audio.playDiscover();

    if (this.visitedCount) {
      this.visitedCount.textContent = String(this.visited.size);
      this.visitedCount.classList.add('pop');
      setTimeout(() => this.visitedCount.classList.remove('pop'), 350);
    }
    if (this.topCount) {
      this.topCount.textContent = `${this.visited.size}/${this.projects.length}`;
    }

    const pin = this.minimapPins?.querySelector(`[data-place-id="${project.id}"]`);
    if (pin) {
      pin.classList.remove('unvisited');
      pin.classList.add('visited');
    }

    this.showToast(this.t().discoveredToast(project.title[this.lang]));
  }

  // Subtle tabular-nums metric roll-up inside Dossier badges
  animateDossierCounters() {
    if (CITADEL_CONFIG.reducedMotion) return;
    const pills = document.querySelectorAll('#dialogSignals .sig-pill');
    pills.forEach((pill) => {
      const text = pill.textContent;
      const match = text.match(/(\d+(?:[.,]\d+)?)/);
      if (!match) return;
      const rawNum = match[1];
      const numeric = parseFloat(rawNum.replace(',', '.'));
      if (!Number.isFinite(numeric) || numeric <= 1 || numeric > 100000) return;

      const decimals = rawNum.includes('.') ? rawNum.split('.')[1].length : rawNum.includes(',') ? rawNum.split(',')[1].length : 0;
      const sep = rawNum.includes(',') ? ',' : '.';
      const prefix = text.slice(0, match.index);
      const suffix = text.slice(match.index + rawNum.length);
      const start = performance.now();
      const dur = 480;

      // Preserve SVG child if fork pill
      const hasSvg = Boolean(pill.querySelector('svg'));
      if (hasSvg) return;

      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = (numeric * eased).toFixed(decimals).replace('.', sep);
        pill.textContent = `${prefix}${val}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
        else pill.textContent = text;
      };
      requestAnimationFrame(tick);
    });
  }

  populateProjectDialog(project) {
    const lang = this.lang;
    const copy = this.t();
    const renderImg = document.querySelector('#dialogRender');
    renderImg.src = project.render;
    renderImg.alt = `${project.title[lang]} 3D render`;
    this.attachBlurUpLoader(renderImg);

    const idxPill = document.querySelector('#dialogIndex');
    idxPill.textContent = project.index;
    idxPill.style.background = project.colorHex;
    idxPill.style.borderColor = project.colorHex;

    document.querySelector('#dialogLang').textContent = project.primaryLang;
    document.querySelector('#dialogYear').textContent = project.year;
    document.querySelector('#dialogType').textContent = project.pinned
      ? project.type[lang]
      : `${project.courseTag?.[lang] || copy.archiveBadge} · ${project.type[lang]}`;
    document.querySelector('#dialogType').style.color = project.colorHex;
    document.querySelector('#dialogTitle').textContent = project.title[lang];

    const signalsEl = document.querySelector('#dialogSignals');
    if (signalsEl) {
      const pills = this.renderSignalPills(project, 6);
      const starPill =
        (project.stats?.stars || 0) > 0
          ? `<span class="sig-pill sig-star">★ ${project.stats.stars} ${copy.starsLabel}</span>`
          : '';
      signalsEl.innerHTML = `${pills}${starPill}`;
      signalsEl.hidden = !signalsEl.innerHTML.trim();
    }

    const proofBox = document.querySelector('#dialogProof');
    const proofText = document.querySelector('#dialogProofText');
    const proofLinks = document.querySelector('#dialogProofLinks');
    if (proofBox && project.communityHighlight) {
      proofBox.hidden = false;
      proofText.textContent = project.communityHighlight[lang];
      const links = [];
      if (project.forksUrl) {
        links.push(
          `<a class="proof-link" href="${project.forksUrl}" target="_blank" rel="noreferrer">${FORK_SVG} ${copy.viewForks} (${project.stats?.forks || 1}) ↗</a>`
        );
      }
      if (project.externalProofUrl) {
        links.push(
          `<a class="proof-link" href="${project.externalProofUrl}" target="_blank" rel="noreferrer">${copy.viewPr} ↗</a>`
        );
      }
      proofLinks.innerHTML = links.join('');
    } else if (proofBox) {
      proofBox.hidden = true;
    }

    // Quick copy CLI snippet for flagships
    const cliWrap = document.querySelector('#dialogCliWrap');
    const cliCode = document.querySelector('#dialogCliCode');
    if (cliWrap && cliCode && project.cliCmd) {
      cliCode.textContent = `$ ${project.cliCmd}`;
      cliWrap.hidden = false;
    } else if (cliWrap) {
      cliWrap.hidden = true;
    }

    document.querySelector('#dialogTagline').textContent = project.tagline[lang];
    document.querySelector('#dialogDescription').textContent = project.description[lang];
    document.querySelector('#dialogHighlights').innerHTML = project.highlights[lang]
      .map((item) => `<li>${item}</li>`)
      .join('');
    document.querySelector('#dialogTags').innerHTML = project.tags
      .map((tag) => `<span>${tag}</span>`)
      .join('');
    document.querySelector('#dialogLink').href = project.link;

    const liveBtn = document.querySelector('#dialogLiveLink');
    const liveLabel = document.querySelector('#dialogLiveLabel');
    if (liveBtn && project.liveUrl) {
      liveBtn.href = project.liveUrl;
      liveLabel.textContent = project.liveLabel?.[lang] || 'LIVE DEMO';
      liveBtn.hidden = false;
    } else if (liveBtn) {
      liveBtn.hidden = true;
    }

    const warpBtn = document.querySelector('#dialogWarp');
    if (warpBtn) {
      warpBtn.hidden = !project.position;
    }
  }

  openProject(project) {
    this.activeDialogProject = project;
    this.markVisited(project);
    this.populateProjectDialog(project);

    // 3D-to-UI Inspection Mode for flagship 3D monuments on desktop (>= 900px)!
    const canSplit3D = Boolean(project.position) && !this.player.cameraIntroPhase;
    if (canSplit3D) {
      this.projectDialog.classList.add('split-3d-mode');
      document.body.classList.add('inspect-3d-active');
      this.player.enterInspect(project);
      this.city.triggerMonumentAwakening(project.id);
    } else {
      this.projectDialog.classList.remove('split-3d-mode');
      document.body.classList.remove('inspect-3d-active');
    }

    if (!this.projectDialog.open) {
      this.projectDialog.showModal();
    }
    this.animateDossierCounters();
  }

  exploreNearby() {
    if (!this.nearbyPlace) return;
    if (this.nearbyPlace.id === 'info') {
      if (!this.infoDialog.open) this.openInfoModal();
    } else if (this.nearbyPlace.id === 'archive_vault') {
      this.audio.playDiscover();
      this.openArchiveVault();
    } else if (this.nearbyPlace.pinned && this.realmManager?.hasRealm(this.nearbyPlace.id)) {
      this.enterProjectRealm(this.nearbyPlace);
    } else if (!this.projectDialog.open) {
      this.openProject(this.nearbyPlace);
    }
  }

  getNearestPlace() {
    let closest = null;
    let bestDist = Infinity;
    const places = [...this.projects, this.infoPlace];
    if (this.archiveVaultPlace) places.push(this.archiveVaultPlace);
    for (const p of places) {
      const dist = this.player.group.position.distanceTo(p.position);
      if (dist < bestDist) {
        bestDist = dist;
        closest = p;
      }
    }
    return bestDist < 8.4 ? closest : null;
  }

  checkDistricts() {
    const pos = this.player.group.position;
    let found = null;
    for (const d of this.districts) {
      const dist = Math.hypot(pos.x - d.x, pos.z - d.z);
      if (dist < d.radius) {
        found = d;
        break;
      }
    }
    if (found && found.id !== this.currentDistrict) {
      this.currentDistrict = found.id;
      this.announceDistrict(found);
    } else if (!found && this.currentDistrict) {
      this.currentDistrict = null;
    }
    return found;
  }

  // Project live floating 3D holographic telemetry labels over visible monuments in Netrunner Vision [V]
  updateVision3DLabels() {
    if (!this.visionLabelsContainer || !this.engine?.netrunnerVision) return;
    const anchors = this.city.getTelemetryAnchors();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const playerPos = this.player.group.position;

    for (const a of anchors) {
      let el = this._visionLabelEls.get(a.project.id);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'vision-3d-tag';
        el.style.setProperty('--tag-accent', a.project.colorHex);
        el.innerHTML = `<span class="vtag-head"><b>${a.project.index}</b><em>${a.project.short}</em></span><small class="vtag-meta">${a.project.holoSignal || a.project.primaryLang}</small><i class="vtag-dist"></i>`;
        el.addEventListener('click', () => {
          this.audio.playClick();
          this.enterProjectRealm(a.project);
        });
        this.visionLabelsContainer.appendChild(el);
        this._visionLabelEls.set(a.project.id, el);
      }

      this._projVec.copy(a.worldPos).project(this.camera);
      const inFront = this._projVec.z < 1.0 && this._projVec.z > -1.0;
      const sx = (this._projVec.x * 0.5 + 0.5) * w;
      const rawSy = (-this._projVec.y * 0.5 + 0.5) * h;
      const onScreen = inFront && sx > 20 && sx < w - 20 && rawSy > -40 && rawSy < h + 20;

      if (!onScreen) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      const sy = THREE.MathUtils.clamp(rawSy, 136, h - 48);
      const halfW = Math.max(106, (el.offsetWidth || 180) * 0.5 + 14);
      const clampedSx = THREE.MathUtils.clamp(sx, halfW, Math.max(halfW, w - halfW));
      const dist = playerPos.distanceTo(a.project.position);
      const distEl = el.querySelector('.vtag-dist');
      if (distEl) distEl.textContent = `${dist.toFixed(1)}m${a.visited ? ' · ✓' : ''}`;
      el.style.transform = `translate3d(${clampedSx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
    }
  }

  // Update live drone & hovercar blips on the radar every 3 frames
  updateRadarTraffic() {
    if (!this.miniTraffic || this.hudCompact) return;
    this._trafficFrame += 1;
    if (this._trafficFrame % 3 !== 0) return;

    const blips = this.city.getLiveTrafficBlips();
    while (this._trafficBlipPool.length < blips.length) {
      const dot = document.createElement('i');
      dot.className = 'mini-blip';
      this.miniTraffic.appendChild(dot);
      this._trafficBlipPool.push(dot);
    }

    for (let i = 0; i < this._trafficBlipPool.length; i++) {
      const dot = this._trafficBlipPool[i];
      if (i >= blips.length) {
        dot.style.display = 'none';
        continue;
      }
      const b = blips[i];
      const px = THREE.MathUtils.clamp(50 + (b.x / 50) * 44, 3, 97);
      const pz = THREE.MathUtils.clamp(50 + (b.z / 50) * 44, 3, 97);
      dot.style.display = 'block';
      dot.className = `mini-blip blip-${b.kind}`;
      dot.style.left = `${px.toFixed(1)}%`;
      dot.style.top = `${pz.toFixed(1)}%`;
    }
  }

  update() {
    if (this.coordsReadout) {
      const x = this.player.group.position.x;
      const z = this.player.group.position.z;
      const sx = `${x >= 0 ? '+' : ''}${x.toFixed(1)}`;
      const sz = `${z >= 0 ? '+' : ''}${z.toFixed(1)}`;
      this.coordsReadout.textContent = `POS[${sx}, ${sz}]`;
    }
    if (this.fpsReadout && this.engine) {
      this.fpsReadout.textContent = `${this.engine.fps} FPS`;
      const st = this.engine.getStats();
      this.fpsReadout.dataset.memGeo = String(st.geometries);
      this.fpsReadout.dataset.memTex = String(st.textures);
    }

    if (this.miniPlayer) {
      const px = THREE.MathUtils.clamp(50 + (this.player.group.position.x / 50) * 44, 4, 96);
      const pz = THREE.MathUtils.clamp(50 + (this.player.group.position.z / 50) * 44, 4, 96);
      this.miniPlayer.style.left = `${px}%`;
      this.miniPlayer.style.top = `${pz}%`;
      const playerDeg = 180 - (this.player.group.rotation.y * 180) / Math.PI;
      this.miniPlayer.style.transform = `translate(-50%, -50%) rotate(${playerDeg}deg)`;

      // Live Camera FOV Cone oriented cleanly with third-person camera yaw!
      if (this.miniFovWrap) {
        const camDeg = -(this.player.cameraYaw * 180) / Math.PI;
        this.miniFovWrap.style.left = `${px}%`;
        this.miniFovWrap.style.top = `${pz}%`;
        this.miniFovWrap.style.transform = `translate(-50%, -50%) rotate(${camDeg}deg)`;
      }
      if (this.hoveredRadarPlace) {
        this.updateMiniTrajectory();
      }
    }

    this.updateRadarTraffic();

    if (this.player.cameraIntroPhase) return;

    this.updateVision3DLabels();

    const district = this.checkDistricts();
    const nearby = this.getNearestPlace();
    const copy = this.t();

    if (nearby !== this.nearbyPlace) {
      this.nearbyPlace = nearby;
      this.interactionPrompt.classList.toggle('show', Boolean(nearby));

      if (nearby) {
        this.nearbyName.textContent = nearby.short;
        this.zoneName.textContent = nearby.short;
        this.zoneDot.style.background = nearby.colorHex;
        this.zoneDot.style.boxShadow = `0 0 10px ${nearby.colorHex}`;
        this.missionText.textContent = `${copy.promptAction}: ${nearby.short}`;
      } else {
        const label = district
          ? district.name[this.lang]
          : this.player.group.position.length() < 14
            ? copy.baseCamp
            : copy.openWorld;
        const dotColor = district ? district.color : '#00ff66';
        this.zoneName.textContent = label;
        this.zoneDot.style.background = dotColor;
        this.zoneDot.style.boxShadow = `0 0 10px ${dotColor}`;
        this.missionText.textContent =
          this.visited.size >= this.projects.length ? copy.allExploredMission : copy.defaultMission;
      }
    }
  }
}

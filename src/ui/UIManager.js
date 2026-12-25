import * as THREE from 'three';
import { UI_COPY } from '../data/portfolioData.js';
import { HackerTerminal } from './HackerTerminal.js';

const FORK_SVG = `<svg class="icon-fork" viewBox="0 0 16 16" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"/></svg>`;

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
    highQuality,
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
    this.highQuality = highQuality;
    this.onToggleQuality = onToggleQuality;

    this.lang = localStorage.getItem('portfolioLang') || 'en';
    this.visited = new Set();
    this.activeFilter = 'all';
    this.archiveExpanded = false;
    this.activeDialogProject = null;
    this.nearbyPlace = null;
    this.currentDistrict = null;
    this.toastTimer = null;
    this.districtTimer = null;

    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();

    // DOM references
    this.canvas = document.querySelector('#world');
    this.zoneName = document.querySelector('#zoneName');
    this.zoneDot = document.querySelector('#zoneDot');
    this.coordsReadout = document.querySelector('#coordsReadout');
    this.fpsReadout = document.querySelector('#fpsReadout');
    this.visionToggle = document.querySelector('#visionToggle');
    this.openTerminalBtn = document.querySelector('#openTerminal');
    this.missionText = document.querySelector('#missionText');
    this.interactionPrompt = document.querySelector('#interactionPrompt');
    this.nearbyName = document.querySelector('#nearbyName');
    this.toast = document.querySelector('#toast');
    this.miniPlayer = document.querySelector('#miniPlayer');
    this.minimapPins = document.querySelector('#minimapPins');
    this.visitedCount = document.querySelector('#visitedCount');
    this.totalCount = document.querySelector('#totalCount');
    this.topCount = document.querySelector('#topCount');

    this.introScreen = document.querySelector('#introScreen');
    this.introLoader = document.querySelector('#introLoader');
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

    // Dynamic District Banner
    this.districtUI = document.createElement('div');
    this.districtUI.className = 'district-announcement';
    this.districtUI.innerHTML = `<h2 class="d-title"></h2><p class="d-sub"></p>`;
    document.body.appendChild(this.districtUI);

    if (this.totalCount) this.totalCount.textContent = String(this.projects.length);
    if (this.topCount) this.topCount.textContent = `0/${this.projects.length}`;

    this.buildMinimapPins();
    this.terminal = new HackerTerminal({
      projects: this.projects,
      archiveProjects: this.archiveProjects,
      infoPlace: this.infoPlace,
      archiveVaultPlace: this.archiveVaultPlace,
      ui: this,
      engine: this.engine,
      audio: this.audio,
    });
    this.startBootMatrix();
    this.setupListeners();
    this.applyLanguage();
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

    this._bootMatrixTimer = setInterval(() => {
      if (this.introScreen?.classList.contains('hidden')) {
        clearInterval(this._bootMatrixTimer);
        window.removeEventListener('resize', resize);
        return;
      }
      ctx.fillStyle = 'rgba(3, 6, 8, 0.14)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
      for (let i = 0; i < drops.length; i++) {
        const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
        const isViolet = i % 7 === 0;
        ctx.fillStyle = isViolet ? 'rgba(168, 85, 247, 0.55)' : 'rgba(0, 255, 102, 0.42)';
        ctx.fillText(ch, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i] += 0.85;
      }
    }, 55);
  }

  toggleVision() {
    if (!this.engine) return false;
    const active = this.engine.toggleNetrunnerVision();
    document.body.classList.toggle('netrunner-vision', active);
    if (this.visionToggle) {
      this.visionToggle.classList.toggle('active', active);
      this.visionToggle.setAttribute('aria-pressed', String(active));
    }
    this.audio.playGlitch?.();
    this.showToast(active ? 'NETRUNNER CYBER-VISION // ENGAGED' : 'OPTICS // STANDARD ACES NOIR');
    return active;
  }

  t() {
    return UI_COPY[this.lang] || UI_COPY.en;
  }

  setLoadingProgress(pct) {
    if (this.loaderPct) this.loaderPct.textContent = `${pct}%`;
    if (this.loaderFill) this.loaderFill.style.width = `${pct}%`;
    if (pct >= 100) {
      if (this.introLoader) this.introLoader.classList.add('done');
      if (this.enterWorldBtn) this.enterWorldBtn.disabled = false;
      if (this.introDirBtn) this.introDirBtn.disabled = false;
    }
  }

  enterWorld() {
    if (!this.introScreen.classList.contains('hidden')) {
      this.introScreen.classList.add('hidden');
      this.player.setIntroPhase(false);
      this.showToast(this.t().welcomeToast);
    }
  }

  buildMinimapPins() {
    if (!this.minimapPins) return;
    this.minimapPins.innerHTML = '';

    const toPct = (val) => `${50 + (val / 50) * 44}%`;

    // Main radar shows ONLY the 6 pinned flagship beacons + WHOAMI (keeps archive vault discreetly hidden)
    const visiblePlaces = [...this.projects, this.infoPlace];
    visiblePlaces.forEach((place) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-pin ${place.id === 'info' ? 'info-pin' : ''}`;
      btn.dataset.placeId = place.id;
      btn.style.left = toPct(place.position.x);
      btn.style.top = toPct(place.position.z);
      btn.style.background = place.colorHex;
      btn.style.color = place.colorHex;
      btn.title = `${place.index ? `${place.index} · ` : ''}${place.short}`;
      btn.setAttribute('aria-label', `Warp to ${place.short}`);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.warpToPlace(place, false);
      });
      this.minimapPins.appendChild(btn);
    });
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
      this.archiveVaultDrawer.hidden = !expanded;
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

  applyLanguage() {
    const copy = this.t();
    document.documentElement.lang = this.lang;
    if (this.langToggle) this.langToggle.textContent = this.lang.toUpperCase();
    if (this.qualityToggle) {
      this.qualityToggle.textContent = this.highQuality ? copy.qualityHigh : copy.qualityPerf;
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (typeof copy[key] === 'string') {
        el.textContent = copy[key];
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
      this.missionText.textContent = `${copy.promptAction}: ${this.nearbyPlace.short}`;
    } else if (this.missionText) {
      this.missionText.textContent =
        this.visited.size >= this.projects.length ? copy.allExploredMission : copy.defaultMission;
      if (this.zoneName) {
        const activeDistrict = this.districts.find((d) => d.id === this.currentDistrict);
        this.zoneName.textContent = activeDistrict
          ? activeDistrict.name[this.lang]
          : this.player.group.position.length() < 14
            ? copy.baseCamp
            : copy.openWorld;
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
            <div class="dir-card-thumb">
              <img src="${p.render}" alt="${p.title[this.lang]}" loading="lazy" />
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
      this.showToast(this.t().baseCamp);
    });

    document.querySelector('#openDirectory')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openDirectory();
    });

    document.querySelector('#openInfo')?.addEventListener('click', () => {
      this.audio.playClick();
      this.infoDialog.showModal();
    });

    this.openTerminalBtn?.addEventListener('click', () => {
      this.enterWorld();
      this.terminal?.toggle();
    });

    this.visionToggle?.addEventListener('click', () => {
      this.enterWorld();
      this.toggleVision();
    });

    // Discreet archive vault entry points (bottom HUD micro-link, profile modal subtle button, drawer toggle)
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

    this.langToggle?.addEventListener('click', () => {
      this.lang = this.lang === 'en' ? 'it' : 'en';
      localStorage.setItem('portfolioLang', this.lang);
      this.audio.playClick();
      this.applyLanguage();
    });

    this.qualityToggle?.addEventListener('click', () => {
      if (this.onToggleQuality) this.onToggleQuality();
    });

    document.querySelector('#closeProjectDialog')?.addEventListener('click', () => this.projectDialog.close());
    document.querySelector('#closeDirectoryDialog')?.addEventListener('click', () => this.directoryDialog.close());
    document.querySelector('#closeInfoDialog')?.addEventListener('click', () => this.infoDialog.close());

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
      this.renderDirectoryCards();
    });

    this.directoryGrid?.addEventListener('click', (e) => {
      const btn = e.target.closest('.dir-btn');
      if (!btn) return;
      const proj = this.projects.find((p) => p.id === btn.dataset.id);
      if (!proj) return;
      this.directoryDialog.close();
      if (btn.dataset.action === 'inspect') {
        this.openProject(proj);
      } else {
        this.warpToPlace(proj, false);
      }
    });

    document.querySelector('#exploreTouch')?.addEventListener('click', () => this.exploreNearby());
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (this.player.cameraIntroPhase) {
        if (e.code === 'Enter' && !this.enterWorldBtn.disabled) this.enterWorld();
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
      } else if (e.code === 'KeyM' || e.code === 'Tab') {
        e.preventDefault();
        if (this.directoryDialog.open) this.directoryDialog.close();
        else this.openDirectory();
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
      if (this.player.cameraIntroPhase || e.button !== 0) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      totalDrag = 0;
      this.canvas.classList.add('dragging');
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.player.cameraIntroPhase) return;

      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        totalDrag += Math.hypot(dx, dy);

        const sens = e.pointerType === 'mouse' ? 0.0052 : 0.0075;
        this.player.cameraYaw -= dx * sens;
        this.player.cameraPitch = THREE.MathUtils.clamp(
          this.player.cameraPitch + dy * 0.0038,
          0.16,
          0.74
        );
        return;
      }

      if (e.pointerType === 'mouse') {
        const hit = this.pickClickable(e.clientX, e.clientY);
        this.canvas.classList.toggle('hovering-hub', Boolean(hit));
        this.city.setHighlightedHub(hit ? hit.object.userData.hubGroup : null);
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      this.canvas.classList.remove('dragging');

      if (!this.player.cameraIntroPhase && totalDrag < 7) {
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
    if (dist < 10.5) {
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
      this.audio.playClick();
      this.infoDialog.showModal();
    } else if (place.id === 'archive_vault') {
      this.audio.playDiscover();
      this.openArchiveVault();
    } else {
      this.openProject(place);
    }
  }

  warpToPlace(place, openAfter = false) {
    this.enterWorld();
    this.audio.playWarp();
    this.engine?.triggerGlitch?.(0.72, 0.32);
    this.player.warpTo(place);
    this.showToast(this.t().warpedToast(place.short));
    if (openAfter) {
      this.triggerPlaceInteraction(place);
    }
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
    this.toastTimer = setTimeout(() => this.toast.classList.remove('visible'), 2600);
  }

  announceDistrict(district) {
    const titleEl = this.districtUI.querySelector('.d-title');
    const subEl = this.districtUI.querySelector('.d-sub');
    titleEl.textContent = district.name[this.lang];
    titleEl.style.color = district.color;
    subEl.textContent = district.subtitle[this.lang];

    this.districtUI.classList.add('show');
    if (this.districtTimer) clearTimeout(this.districtTimer);
    this.districtTimer = setTimeout(() => {
      this.districtUI.classList.remove('show');
    }, 3400);
  }

  markVisited(project) {
    // Only pinned flagships count toward the main 0/6 progress counter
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
    if (pin) pin.classList.add('visited');

    this.showToast(this.t().discoveredToast(project.title[this.lang]));
  }

  populateProjectDialog(project) {
    const lang = this.lang;
    const copy = this.t();
    const renderImg = document.querySelector('#dialogRender');
    renderImg.src = project.render;
    renderImg.alt = `${project.title[lang]} 3D render`;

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

    // Signals strip (releases, metrics, live forks/stars)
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

    // Community Proof Callout (e.g., ChronoWeave fork & awesome-mcp-servers merge)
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

    document.querySelector('#dialogTagline').textContent = project.tagline[lang];
    document.querySelector('#dialogDescription').textContent = project.description[lang];
    document.querySelector('#dialogHighlights').innerHTML = project.highlights[lang]
      .map((item) => `<li>${item}</li>`)
      .join('');
    document.querySelector('#dialogTags').innerHTML = project.tags
      .map((tag) => `<span>${tag}</span>`)
      .join('');
    document.querySelector('#dialogLink').href = project.link;

    // Optional Live Demo / Playground / Site link
    const liveBtn = document.querySelector('#dialogLiveLink');
    const liveLabel = document.querySelector('#dialogLiveLabel');
    if (liveBtn && project.liveUrl) {
      liveBtn.href = project.liveUrl;
      liveLabel.textContent = project.liveLabel?.[lang] || 'LIVE DEMO';
      liveBtn.hidden = false;
    } else if (liveBtn) {
      liveBtn.hidden = true;
    }

    // Only show "WARP TO NODE" for pinned 3D monuments (not archived university projects)
    const warpBtn = document.querySelector('#dialogWarp');
    if (warpBtn) {
      warpBtn.hidden = !project.position;
    }
  }

  openProject(project) {
    this.activeDialogProject = project;
    this.markVisited(project);
    this.populateProjectDialog(project);
    if (!this.projectDialog.open) {
      this.projectDialog.showModal();
    }
  }

  exploreNearby() {
    if (!this.nearbyPlace) return;
    if (this.nearbyPlace.id === 'info') {
      if (!this.infoDialog.open) {
        this.audio.playClick();
        this.infoDialog.showModal();
      }
    } else if (this.nearbyPlace.id === 'archive_vault') {
      this.audio.playDiscover();
      this.openArchiveVault();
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
    return bestDist < 8.2 ? closest : null;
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
    }

    if (this.miniPlayer) {
      const px = 50 + (this.player.group.position.x / 50) * 44;
      const pz = 50 + (this.player.group.position.z / 50) * 44;
      this.miniPlayer.style.left = `${THREE.MathUtils.clamp(px, 4, 96)}%`;
      this.miniPlayer.style.top = `${THREE.MathUtils.clamp(pz, 4, 96)}%`;
      const deg = 180 - (this.player.group.rotation.y * 180) / Math.PI;
      this.miniPlayer.style.transform = `translate(-50%, -50%) rotate(${deg}deg)`;
    }

    if (this.player.cameraIntroPhase) return;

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

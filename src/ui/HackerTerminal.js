export class HackerTerminal {
  constructor({ projects, archiveProjects, infoPlace, archiveVaultPlace, ui, engine, audio, city, player }) {
    this.projects = projects;
    this.archiveProjects = archiveProjects;
    this.infoPlace = infoPlace;
    this.archiveVaultPlace = archiveVaultPlace;
    this.ui = ui;
    this.engine = engine;
    this.audio = audio;
    this.city = city;
    this.player = player;

    this.root = document.querySelector('#hackerTerminal');
    this.output = document.querySelector('#terminalOutput');
    this.input = document.querySelector('#terminalInput');
    this.closeBtn = document.querySelector('#closeTerminal');
    this.quickBar = document.querySelector('#terminalQuickCmds');

    this.isOpen = false;
    this.history = [];
    this.historyIndex = -1;
    this.activeTimers = [];

    if (!this.root || !this.output || !this.input) return;
    this.bindEvents();

  }

  bindEvents() {
    this.closeBtn?.addEventListener('click', () => this.close());

    this.quickBar?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cmd]');
      if (!btn) return;
      this.audio?.playKey?.();
      this.execute(btn.dataset.cmd);
      if (this.isOpen) this.input?.focus();
    });

    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        e.preventDefault();
        e.stopPropagation();
        this.close();
      }
    });

    this.input.addEventListener('keydown', (e) => {
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        const raw = this.input.value.trim();
        this.input.value = '';
        if (raw) {
          this.history.unshift(raw);
          this.historyIndex = -1;
          this.execute(raw);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.history.length > 0) {
          this.historyIndex = Math.min(this.historyIndex + 1, this.history.length - 1);
          this.input.value = this.history[this.historyIndex];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.historyIndex > 0) {
          this.historyIndex -= 1;
          this.input.value = this.history[this.historyIndex];
        } else {
          this.historyIndex = -1;
          this.input.value = '';
        }
      } else if (e.key === 'Tab' && !e.shiftKey && this.input.value.trim()) {
        if (this.autocomplete()) e.preventDefault();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });
  }

  autocomplete() {
    const val = this.input.value.trim().toLowerCase();
    const candidates = [
      'help',
      'ls /pinned',
      'ls /var/archive',
      'lean verify',
      'nmap citadel',
      'vision',
      'whoami',
      'warp meridian',
      'warp nexus',
      'warp chronoweave',
      'warp ris',
      'warp vaultcloud',
      'warp cyberdeck',
      'warp portfolio3d',
      'enter meridian',
      'enter nexus',
      'enter chronoweave',
      'enter ris',
      'enter vaultcloud',
      'enter cyberdeck',
      'enter portfolio3d',
      'cat meridian',
      'cat nexus',
      'clear',
      'exit',
    ];
    const match = candidates.find((c) => c.startsWith(val));
    if (match && match !== val) {
      this.input.value = match;
      this.audio?.playKey?.();
      return true;
    }
  }

  clearTimers() {
    for (const id of this.activeTimers) clearTimeout(id);
    this.activeTimers = [];
  }

  open() {
    if (!this.root) return;
    this.isOpen = true;
    this.previousFocus = document.activeElement;
    this.root.inert = false;
    if (!this.output.childElementCount) this.printBanner();
    this.input.placeholder = this.ui.lang === 'it' ? 'Scrivi help o cat nexus' : 'Type help or cat nexus';
    this.root.classList.add('open');
    this.root.setAttribute('aria-hidden', 'false');
    // Subtle upward camera pitch so operative & monolith remain visible above the terminal glass
    this.player?.setTerminalOpen?.(true);
    this.audio?.playClick?.();
    requestAnimationFrame(() => { if (this.isOpen) this.input.focus(); });
  }

  close() {
    if (!this.root || !this.isOpen) return;
    this.root.inert = true;
    this.previousFocus?.focus({ preventScroll: true });
    this.isOpen = false;
    this.root.classList.remove('open');
    this.root.setAttribute('aria-hidden', 'true');
    this.player?.setTerminalOpen?.(false);
    this.input?.blur();
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  appendLine(text, cls = 'term-line') {
    if (!this.output) return;
    const div = document.createElement('div');
    div.className = cls;
    div.textContent = text;
    this.output.appendChild(div);
    this.output.scrollTop = this.output.scrollHeight;
  }

  streamLines(items, intervalMs = 65, onStep = null) {
    this.clearTimers();
    items.forEach((item, idx) => {
      const id = setTimeout(() => {
        this.appendLine(item.text, item.cls || 'term-line');
        if (onStep) onStep(item, idx);
      }, idx * intervalMs);
      this.activeTimers.push(id);
    });
  }

  printBanner() {
    this.appendLine('ROOT_CITADEL  /  Antonio Fallea', 'term-line term-accent');
    this.appendLine(this.ui.lang === 'it'
      ? 'Shell simulata. Scrivi help o scegli un comando. Tab completa la parola.'
      : 'Simulated shell. Type help or choose a command. Tab completes a command.', 'term-line term-dim');
  }

  resolveProject(query) {
    const q = (query || '').toLowerCase().trim();
    if (!q) return null;
    if (q === 'info' || q === 'whoami') return this.infoPlace;
    if (q === 'archive' || q === 'vault' || q === 'sec-99') return this.archiveVaultPlace;
    return (
      this.projects.find(
        (p) =>
          p.id.toLowerCase() === q ||
          p.short.toLowerCase().includes(q) ||
          p.repoName.toLowerCase().includes(q)
      ) ||
      this.archiveProjects.find(
        (p) =>
          p.id.toLowerCase() === q ||
          p.short.toLowerCase().includes(q) ||
          p.repoName.toLowerCase().includes(q)
      ) ||
      null
    );
  }

  execute(rawCommand) {
    const cmdLine = rawCommand.trim();
    const it = this.ui.lang === 'it';
    if (!cmdLine) return;
    this.appendLine(`root@citadel:~# ${cmdLine}`, 'term-line term-cmd');
    this.audio?.playKey?.();

    const parts = cmdLine.split(/\s+/);
    const verb = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ').toLowerCase();

    if (verb === 'clear') {
      this.clearTimers();
      this.output.innerHTML = '';
      return;
    }

    if (verb === 'exit' || verb === 'quit') {
      this.close();
      return;
    }

    if (verb === 'help' || verb === '?') {
      const help = [
        ['ls /pinned', 'Sette progetti', 'Seven featured projects'],
        ['ls /var/archive', 'Archivio', 'Archive'],
        ['lean verify', 'Risultati riportati da MERIDIAN', 'Results reported by MERIDIAN'],
        ['nmap citadel', 'Sonar simulato sulla mappa', 'Simulated map sonar'],
        ['warp nexus', 'Raggiungi il monumento', 'Travel to the monument'],
        ['enter nexus', 'Entra nel mondo', 'Enter the world'],
        ['cat nexus', 'Leggi la scheda', 'Read the project details'],
        ['vision', 'Cambia vista', 'Switch view'],
        ['whoami', 'Profilo e CV', 'Profile and CV'],
        ['clear / exit', 'Pulisci o chiudi', 'Clear or close'],
      ];
      this.streamLines(help.map(([cmd, italian, english]) => ({
        text: cmd.padEnd(19) + (it ? italian : english),
      })), 22);
      return;
    }

    if (verb === 'ls') {
      if (arg.includes('archive') || arg.includes('unito')) {
        const lines = [
          { text: 'total 6 // /var/archive/unito (read-only)', cls: 'term-line term-amber' },
          ...this.archiveProjects.map((p) => ({
            text: `  [${p.index}] ${p.id.padEnd(11)} ${p.primaryLang.padEnd(20)} ${p.short}`,
          })),
        ];
        this.streamLines(lines, 30);
      } else {
        const lines = [
          { text: `total ${this.projects.length} // /pinned (flagship open-source systems)`, cls: 'term-line term-accent' },
          ...this.projects.map((p) => ({
            text: `  [${p.index}] ${p.id.padEnd(12)} ${p.primaryLang.padEnd(18)} ${p.holoSignal || p.short}`,
            cls: p.id === 'meridian' ? 'term-line term-violet' : 'term-line',
          })),
        ];
        this.streamLines(lines, 30);
      }
      return;
    }

    if (verb === 'whoami') {
      this.close();
      this.ui.openInfoModal();
      return;
    }

    if ((verb === 'lean' && (!arg || arg.includes('verify') || arg.includes('audit'))) || verb === 'axiom') {
      this.streamLines([
        { text: it ? 'MERIDIAN · riepilogo del progetto' : 'MERIDIAN · project summary', cls: 'term-line term-violet' },
        { text: it
          ? '92 teoremi Lean 4 in 11 moduli. Il browser non esegue Lean.'
          : '92 Lean 4 theorems across 11 modules. Lean does not run in this browser.' },
        { text: 'github.com/antofallea/meridian#verification', cls: 'term-line term-cyan' },
      ]);
      this.city?.triggerMonumentAwakening?.('meridian');
      return;
    }

    if (verb === 'nmap' || verb === 'scan') {
      this.audio?.playSonarPing?.();
      this.city?.triggerSonarWave?.(this.player?.group?.position);
      this.ui?.triggerRadarSonar?.();
      this.streamLines([
        { text: it ? 'Sonar simulato · coordinate dei monumenti' : 'Simulated sonar · monument coordinates', cls: 'term-line term-cyan' },
        ...this.projects.map(({ short, position }) => ({ text: short.padEnd(22) + ' X ' + position.x + '   Z ' + position.z })),
      ], 55);
      return;
    }

    if (verb === 'vision' || verb === 'netrunner') {
      const state = this.ui.toggleVision();
      this.appendLine(
        state
          ? (it ? 'Vision attiva' : 'Vision on')
          : (it ? 'Vision disattivata' : 'Vision off'),
        state ? 'term-line term-cyan' : 'term-line term-dim'
      );
      return;
    }

    if (verb === 'warp' || verb === 'ssh' || verb === 'cd' || verb === 'goto') {
      const target = this.resolveProject(arg);
      if (!target || !target.position) {
        this.appendLine(it ? `Mondo sconosciuto «${arg}». Prova ls /pinned` : `Unknown world “${arg}”. Try ls /pinned`, 'term-line term-amber');
        return;
      }
      this.appendLine(`[WARP] ${target.short}`, 'term-line term-accent');
      this.close();
      this.ui.warpToPlace(target, false);
      return;
    }

    if (verb === 'enter' || verb === 'realm' || verb === 'world') {
      const target = this.resolveProject(arg);
      if (!target || !target.pinned) {
        this.appendLine(it ? `Mondo sconosciuto «${arg}». Prova ls /pinned` : `Unknown world “${arg}”. Try ls /pinned`, 'term-line term-amber');
        return;
      }
      this.appendLine(`[PORTAL] ${target.short}`, 'term-line term-cyan');
      this.close();
      this.ui.enterProjectRealm(target);
      return;
    }

    if (verb === 'cat' || verb === 'inspect' || verb === 'open') {
      const target = this.resolveProject(arg);
      if (!target) {
        this.appendLine(it ? `Progetto sconosciuto «${arg}». Prova ls /pinned` : `Unknown project “${arg}”. Try ls /pinned`, 'term-line term-amber');
        return;
      }
      if (target.id === 'info') {
        this.close();
        this.ui.openInfoModal();
        return;
      }
      if (target.id === 'archive_vault') {
        this.close();
        this.ui.openArchiveVault();
        return;
      }
      this.appendLine(`[DOSSIER] ${target.short}`, 'term-line term-cyan');
      this.close();
      this.ui.openProject(target);
      return;
    }

    this.appendLine(it ? `Comando sconosciuto «${verb}». Prova help` : `Unknown command “${verb}”. Try help`, 'term-line term-amber');
  }
}

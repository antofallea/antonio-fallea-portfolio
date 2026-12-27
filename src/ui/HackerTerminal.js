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
    this.printBanner();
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
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.autocomplete();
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
    if (match) {
      this.input.value = match;
      this.audio?.playKey?.();
    }
  }

  clearTimers() {
    for (const id of this.activeTimers) clearTimeout(id);
    this.activeTimers = [];
  }

  open() {
    if (!this.root) return;
    this.isOpen = true;
    this.root.classList.add('open');
    this.root.setAttribute('aria-hidden', 'false');
    // Subtle upward camera pitch so operative & monolith remain visible above the terminal glass
    this.player?.setTerminalOpen?.(true);
    this.audio?.playClick?.();
    requestAnimationFrame(() => this.input?.focus());
  }

  close() {
    if (!this.root) return;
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
    this.appendLine('CITADEL_OS v5.0 // tty0 — ROOT SHELL & FORMAL AUDIT CONSOLE', 'term-line term-accent');
    this.appendLine('Mounted: 7 flagship nodes (incl. MERIDIAN + AXIOM Lean 4) + /var/archive/unito', 'term-line term-dim');
    this.appendLine('Type "help" or click a quick command below. [V] toggles Netrunner Vision.', 'term-line term-dim');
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
      this.streamLines([
        { text: 'AVAILABLE COMMANDS:', cls: 'term-line term-violet' },
        { text: '  ls [/pinned | /var/archive]  List mounted flagship or UniTO archive nodes' },
        { text: '  lean verify                  Run live Lean 4.16.0 kernel audit on MERIDIAN (92 proofs)' },
        { text: '  nmap citadel                 Launch 3D sonar & port recon across all 7 Citadel nodes' },
        { text: '  warp <node>                  Cinematic spline flight to node (meridian, nexus, chronoweave, ...)' },
        { text: '  enter <node>                 Portal-dive directly into a project\'s dedicated 3D World' },
        { text: '  cat <node>                   Print node specs & open technical dossier' },
        { text: '  vision                       Toggle Netrunner 3D Shockwave Cyber-Vision [V]' },
        { text: '  whoami                       Engineer profile, UniTO OS TA & CV' },
        { text: '  clear | exit                 Clear terminal or close console' },
      ], 22);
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
      this.streamLines([
        { text: 'uid=0(antofallea) gid=0(systems_ai) groups=unito_os_ta,studioquattrolab,open_source', cls: 'term-line term-accent' },
        { text: '  Name     : Antonio Fallea (Turin, Italy)' },
        { text: '  Role     : CS Undergraduate & OS Teaching Assistant (UniTO) · Full-Stack Dev' },
        { text: '  Flagship : MERIDIAN + AXIOM (12 exact engines, Lean 4 MCTS prover, 92 proofs, 17-tool MCP)' },
        { text: '  MCP Stack: 4x indexed on TensorBlock, abordage & Sagargupta16 Awesome MCP' },
        { text: '  Links    : github.com/antofallea · antoniofallea.pages.dev/Antonio_Fallea_CV.pdf', cls: 'term-line term-cyan' },
      ], 35);
      return;
    }

    if ((verb === 'lean' && (!arg || arg.includes('verify') || arg.includes('audit'))) || verb === 'axiom') {
      this.engine?.triggerGlitch?.(0.45, 0.25);
      const verifyLines = [
        { text: '[AXIOM] Launching Lean 4.16.0 kernel verification on lean/PvsNP/ ...', cls: 'term-line term-violet' },
        { text: '  ✓ Foundations.lean         20 theorems  [propext, Quot.sound]  0 sorry', cls: 'term-line term-accent' },
        { text: '  ✓ BooleanCircuits.lean     11 theorems  [clean]                0 sorry', cls: 'term-line term-accent' },
        { text: '  ✓ CircuitLowerBounds.lean   9 theorems  [PARITY 2^(n-1) DNF]   0 sorry', cls: 'term-line term-accent' },
        { text: '  ✓ DecisionTrees.lean        8 theorems  [D(PARITY_n) >= n]     0 sorry', cls: 'term-line term-accent' },
        { text: '  ✓ CookLevin.lean            3 theorems  [Circuit-SAT <=p 3SAT] 0 sorry', cls: 'term-line term-accent' },
        { text: '  ✓ Diagonalization.lean      5 theorems  [P != EXP Hierarchy]   0 sorry', cls: 'term-line term-accent' },
        { text: '  ✓ ProofComplexity.lean      7 theorems  [Resolution/Cook-Reck] 0 sorry', cls: 'term-line term-accent' },
        { text: '  ✓ ProofWidth.lean           6 theorems  [Width foundations]    0 sorry', cls: 'term-line term-accent' },
        { text: '  ✓ BSWTradeoff.lean          9 theorems  [Ben-Sasson-Wig 3.3]   0 sorry', cls: 'term-line term-violet' },
        { text: '  ✓ WilliamsMethod.lean       7 theorems  [branchSAT 6,009x]     0 sorry', cls: 'term-line term-violet' },
        { text: '  ✓ Barriers.lean             7 theorems  [BGS · RR · AW · KL]   0 sorry', cls: 'term-line term-accent' },
        { text: '[CERTIFIED] 92/92 theorems kernel-verified · 0 sorry · 0 custom axioms.', cls: 'term-line term-cyan' },
      ];
      // Sync live emerald/gold light pulses on MERIDIAN + AXIOM monolith & harmonic chimes during verification!
      this.streamLines(verifyLines, 68, (item, idx) => {
        if (idx > 0 && idx < verifyLines.length - 1) {
          this.city?.triggerMeridianVerifyPulse?.(idx);
          this.audio?.playVerifyStep?.(idx - 1);
        } else if (idx === verifyLines.length - 1) {
          this.city?.triggerMonumentAwakening?.('meridian');
          this.audio?.playDiscover?.();
        }
      });
      return;
    }

    if (verb === 'nmap' || verb === 'scan') {
      this.engine?.triggerGlitch?.(0.55, 0.28);
      this.audio?.playSonarPing?.();
      // Launch a real 3D expanding sonar ring across the wet ground AND on the radar!
      this.city?.triggerSonarWave?.(this.player?.group?.position);
      this.ui?.triggerRadarSonar?.();

      this.streamLines([
        { text: 'Starting Nmap 7.95 ( https://citadel.antofallea.local ) — 3D SONAR ACTIVE', cls: 'term-line term-cyan' },
        { text: 'HOST             SERVICE               STATE     SIGNAL', cls: 'term-line term-dim' },
        { text: 'sec-02/meridian  mcp-stdio / lean4     OPEN      17 tools · 92 proofs · 4x MCP', cls: 'term-line term-violet' },
        { text: 'sec-01/nexus-ai  8000/tcp + grpc/mcp   OPEN      -59.8% tokens · 256->16 GPU', cls: 'term-line term-accent' },
        { text: 'sec-01/chrono    chronoweave-mcp       OPEN      0.979 trusted@1 · 0.057ms p50', cls: 'term-line term-accent' },
        { text: 'sec-02/ris       entity-res-bench      OPEN      0.991 F1 (DBLP-ACM) · audited', cls: 'term-line term-cyan' },
        { text: 'sec-03/vault     8443/tcp + 51820/udp  OPEN      571 req/s · WireGuard X25519', cls: 'term-line term-cyan' },
        { text: 'sec-04/cyberdeck 10.66.66.10 (kvm)     OPEN      Kali QEMU lab · GNOME 50 HUD', cls: 'term-line term-amber' },
        { text: 'sec-99/archive   /var/archive/unito    HIDDEN    6 academic & legacy repos', cls: 'term-line term-dim' },
        { text: 'Nmap done: 7 flagship hosts + 1 hidden vault scanned in 0.42s.', cls: 'term-line term-accent' },
      ], 55);
      return;
    }

    if (verb === 'vision' || verb === 'netrunner') {
      const state = this.ui.toggleVision();
      this.appendLine(
        state
          ? '[OPTICS] NETRUNNER 3D SHOCKWAVE VISION ENGAGED (Sobel wireframe + 3D tags).'
          : '[OPTICS] Standard Cyber-Noir AgX HDR optics restored.',
        state ? 'term-line term-cyan' : 'term-line term-dim'
      );
      return;
    }

    if (verb === 'warp' || verb === 'ssh' || verb === 'cd' || verb === 'goto') {
      const target = this.resolveProject(arg);
      if (!target || !target.position) {
        this.appendLine(`ERR: unknown 3D node "${arg}". Try: meridian, nexus, chronoweave, ris, vaultcloud, cyberdeck, portfolio3d`, 'term-line term-amber');
        return;
      }
      this.appendLine(`[WARP] Locking spline trajectory for ${target.short} [${target.position.x}, ${target.position.z}]...`, 'term-line term-accent');
      this.close();
      this.ui.warpToPlace(target, false);
      return;
    }

    if (verb === 'enter' || verb === 'realm' || verb === 'world') {
      const target = this.resolveProject(arg);
      if (!target || !target.pinned) {
        this.appendLine(`ERR: unknown flagship world "${arg}". Try: meridian, nexus, chronoweave, ris, vaultcloud, cyberdeck, portfolio3d`, 'term-line term-amber');
        return;
      }
      this.appendLine(`[PORTAL] Opening dedicated 3D Realm for ${target.short}...`, 'term-line term-cyan');
      this.close();
      this.ui.enterProjectRealm(target);
      return;
    }

    if (verb === 'cat' || verb === 'inspect' || verb === 'open') {
      const target = this.resolveProject(arg);
      if (!target) {
        this.appendLine(`ERR: node "${arg}" not found. Run "ls /pinned" to inspect available targets.`, 'term-line term-amber');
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
      this.appendLine(`[DOSSIER] Opening 3D inspection dossier for ${target.short} (${target.link})`, 'term-line term-cyan');
      this.close();
      this.ui.openProject(target);
      return;
    }

    this.appendLine(`bash: ${verb}: command not found. Type "help" for available commands.`, 'term-line term-amber');
  }
}

import * as THREE from 'three';

const BASE = import.meta.env?.BASE_URL || '/';

export const GITHUB_PROFILE = {
  username: 'antofallea',
  name: 'Antonio Fallea',
  url: 'https://github.com/antofallea',
  readmeRepoUrl: 'https://github.com/antofallea/antofallea',
  liveUrl: 'https://antoniofallea.pages.dev',
};

export const DISTRICTS = [
  {
    id: 'hq',
    color: '#00ff66',
    x: 0,
    z: 0,
    radius: 17,
    name: { en: 'SEC-00 // ROOT CITADEL', it: 'SEC-00 // ROOT CITADEL' },
    subtitle: {
      en: 'Antonio Fallea · Command Core & Pinned Flagships',
      it: 'Antonio Fallea · Nucleo Comandi & Progetti Pinnati',
    },
  },
  {
    id: 'ai',
    color: '#00ff66',
    x: 28,
    z: -20,
    radius: 20,
    name: { en: 'SEC-01 // AI INFERENCE & RETRIEVAL', it: 'SEC-01 // INFERENZA AI & RETRIEVAL' },
    subtitle: {
      en: 'NEXUS AI Constrained Router · ChronoWeave Temporal Index & MCP',
      it: 'NEXUS AI Router Vincolato · ChronoWeave Indice Temporale & MCP',
    },
  },
  {
    id: 'research',
    color: '#22d3aa',
    x: -26,
    z: -22,
    radius: 17,
    name: { en: 'SEC-02 // FORMAL VERIFICATION & RESEARCH', it: 'SEC-02 // VERIFICA FORMALE & RICERCA' },
    subtitle: {
      en: 'MERIDIAN + AXIOM (Lean 4 & 12 Exact Engines) · Relational Identity Structure',
      it: 'MERIDIAN + AXIOM (Lean 4 & 12 Motori Esatti) · Relational Identity Structure',
    },
  },
  {
    id: 'cloud',
    color: '#38bdf8',
    x: 26,
    z: 20,
    radius: 19,
    name: { en: 'SEC-03 // CLOUD & INFRA', it: 'SEC-03 // CLOUD & INFRASTRUTTURA' },
    subtitle: {
      en: 'VaultCloud Self-Hosted Storage · WireGuard VPN · Flutter & PWA',
      it: 'VaultCloud Storage Privato · VPN WireGuard · Flutter & PWA',
    },
  },
  {
    id: 'offsec',
    color: '#f59e0b',
    x: -25,
    z: 22,
    radius: 18,
    name: { en: 'SEC-04 // OFFSEC & KVM LAB', it: 'SEC-04 // OFFSEC & LAB KVM' },
    subtitle: {
      en: 'CyberDeck Pentest OS · Automated Kali KVM/QEMU · GNOME Telemetry',
      it: 'CyberDeck Pentest OS · Lab Kali KVM/QEMU · Telemetria GNOME',
    },
  },
  {
    id: 'vault',
    color: '#94a3b8',
    x: -36,
    z: -35,
    radius: 10,
    hidden: true,
    name: { en: 'SEC-99 // /VAR/ARCHIVE/UNITO', it: 'SEC-99 // /VAR/ARCHIVE/UNITO' },
    subtitle: {
      en: 'Restricted Academic & Legacy Repository Vault',
      it: 'Archivio Riservato Progetti Universitari & Legacy',
    },
  },
];

// ============================================================================
// PINNED FLAGSHIP PROJECTS (7 Flagship GitHub Repositories on @antofallea)
// Only these 7 serious flagship projects populate the main 3D Citadel showcase.
// ============================================================================
export const PINNED_PROJECTS = [
  {
    id: 'meridian',
    repoName: 'meridian',
    index: '01',
    pinned: true,
    district: 'research',
    category: 'ai',
    year: '2026',
    primaryLang: 'Python / Lean 4',
    color: 0xa855f7,
    colorHex: '#a855f7',
    position: new THREE.Vector3(-14, 0, -26),
    procedural: 'meridian',
    render: `${BASE}renders/render_meridian.png`,
    link: 'https://github.com/antofallea/meridian',
    liveUrl: 'https://www.tensorblock.co/mcp/servers/github-antofallea-meridian-2f262477',
    liveLabel: { en: 'TENSORBLOCK MCP INDEX', it: 'INDICE MCP TENSORBLOCK' },
    short: 'MERIDIAN + AXIOM',
    holoSignal: '92 LEAN 4 PROOFS · MCP INDEX',
    cliCmd: 'meridian lean-audit lean/PvsNP',
    release: 'v1.0.0',
    stats: { stars: 0, forks: 0 },
    communityHighlight: {
      en: 'Officially indexed on TensorBlock MCP Index & merged into TensorBlock (#12455), abordage (#526) & Sagargupta16 (#1821) Awesome MCP directories',
      it: 'Indicizzato ufficialmente su TensorBlock MCP Index e mergiato nei cataloghi TensorBlock (#12455), abordage (#526) e Sagargupta16 (#1821)',
    },
    externalProofUrl: 'https://github.com/TensorBlock/awesome-mcp-servers/pull/12455',
    signals: {
      en: [
        { kind: 'featured', label: '92 LEAN 4 PROOFS (0 SORRY)' },
        { kind: 'featured', label: 'TENSORBLOCK MCP INDEXED' },
        { kind: 'metric', label: '12 EXACT ENGINES · MCTS' },
        { kind: 'metric', label: '17-TOOL MCP · 6,009× SAT' },
        { kind: 'ci', label: 'CI GREEN (PY 3.11–3.14)' },
      ],
      it: [
        { kind: 'featured', label: '92 TEOREMI LEAN 4 (0 SORRY)' },
        { kind: 'featured', label: 'INDICIZZATO TENSORBLOCK MCP' },
        { kind: 'metric', label: '12 MOTORI ESATTI · MCTS' },
        { kind: 'metric', label: '17 TOOL MCP · 6.009× SAT' },
        { kind: 'ci', label: 'CI VERDE (PY 3.11–3.14)' },
      ],
    },
    title: {
      en: 'MERIDIAN + AXIOM — 12-Engine Symbolic & Lean 4 AI Kernel',
      it: 'MERIDIAN + AXIOM — Kernel AI a 12 Motori Esatti & Lean 4',
    },
    type: {
      en: 'PYTHON · LEAN 4 · MCTS PROVER · 17-TOOL MCP',
      it: 'PYTHON · LEAN 4 · MCTS PROVER · 17 TOOL MCP',
    },
    tagline: {
      en: 'Zero-core-dependency AI verification kernel uniting 12 exact mathematical & Lean 4 engines with a Best-First/MCTS neural tree-search prover and 92 verified complexity theorems.',
      it: 'Kernel AI zero-dipendenze che fonde 12 motori matematici esatti e Lean 4 con un Neural Tree-Search Prover Best-First/MCTS e 92 teoremi di complessità certificati.',
    },
    description: {
      en: 'An auditable AI verification kernel uniting 12 exact engines — ROBDD possible worlds (RIFT), branchable SQLite journals (STRATA), adaptive minimax sensing (PARALLAX), All-MUS/MCS repair (KEEL), safe Maximin/Pareto decisions (FULCRUM), Pearl causal do() control (PRISM), credal probabilities (UMBRA), S5 epistemic privacy & games (VIGIL), trap-free CTL synthesis (EPOCH), Kemeny/Schulze consensus (CONCORD), bisimulation compression (QUOTIENT), and a live Lean 4 formal bridge + Best-First/MCTS (PUCT) Neural Tree-Search Prover (AXIOM). Ships with 92 kernel-verified Lean 4 theorems across 11 complexity modules, live ChronoWeave/RIS/NEXUS AI bridges, and a 17-tool stdio MCP server.',
      it: 'Kernel di verifica AI auditabile che unisce 12 motori esatti: ROBDD (RIFT), journal SQLite reversibile (STRATA), sensing minimax (PARALLAX), riparazione All-MUS/MCS (KEEL), decisioni sicure Maximin/Pareto (FULCRUM), causalità do() di Pearl (PRISM), probabilità credali (UMBRA), epistemica/privacy S5 (VIGIL), sintesi temporale trap-free CTL (EPOCH), consenso Kemeny/Schulze (CONCORD), bisimulazione (QUOTIENT) e bridge live Lean 4 + Neural Tree-Search Prover Best-First/MCTS (AXIOM). Include 92 teoremi certificati su 11 moduli Lean 4, bridge live ChronoWeave/RIS/NEXUS AI e server MCP stdio a 17 tool.',
    },
    highlights: {
      en: [
        '92/92 kernel-verified Lean 4 theorems (0 sorry, 0 custom axioms): Ben-Sasson–Wigderson Thm 3.3, Cook–Levin Circuit-SAT ≤p 3-SAT, exponential PARITY 2^(n-1) & Decision Tree bounds, PHP_n, Time Hierarchy & BGS/RR/AW barriers.',
        'Multi-step Best-First & MCTS (PUCT) Lean 4 tree-search prover with transposition-table loop pruning, STRATA branching, #print axioms anti-cheat gate & live NEXUS AI / Ollama neural policy.',
        'Lean-verified Williams clause-branching 3-SAT solver achieving 6,009× speedup over 2^18 brute force (0 mismatches vs RIFT ROBDD) + 17-tool stdio MCP server.',
      ],
      it: [
        '92/92 teoremi certificati dal kernel Lean 4 (0 sorry, 0 assiomi custom): Ben-Sasson–Wigderson Thm 3.3, Cook–Levin Circuit-SAT ≤p 3-SAT, lower bound esponenziali PARITY 2^(n-1) e Decision Tree, PHP_n, Time Hierarchy e barriere BGS/RR/AW.',
        'Neural Tree-Search Prover multi-step Best-First & MCTS (PUCT) su goal Lean 4 con potatura loop via transposition table, branching STRATA, audit anti-cheat #print axioms e policy neurale NEXUS AI / Ollama.',
        'Solver Williams 3-SAT verificato in Lean 4 con speedup 6.009× sul brute-force 2^18 (0 mismatch vs RIFT ROBDD) + server MCP stdio a 17 tool.',
      ],
    },
    tags: ['Lean 4', 'MCTS / Best-First', 'ROBDD / SCM / S5', '17-Tool MCP', 'Formal Verification', 'Python 3.11+'],
  },
  {
    id: 'nexus',
    repoName: 'nexus-ai',
    index: '02',
    pinned: true,
    district: 'ai',
    category: 'ai',
    year: '2026',
    primaryLang: 'Python (+ FFI)',
    color: 0x00ff66,
    colorHex: '#00ff66',
    position: new THREE.Vector3(25, 0, -26),
    procedural: 'nexus',
    render: `${BASE}renders/render_nexus_ai.png`,
    link: 'https://github.com/antofallea/nexus-ai',
    liveUrl: 'https://github.com/antofallea/nexus-ai/releases',
    liveLabel: { en: 'RELEASES & PAPERS', it: 'RELEASE & PAPER' },
    short: 'NEXUS AI',
    holoSignal: 'v1.0.0-rc.2 · -59.8% TOKENS',
    cliCmd: 'nexus plan --budget strict --explain',
    release: 'v1.0.0-rc.2',
    stats: { stars: 0, forks: 0 },
    signals: {
      en: [
        { kind: 'release', label: 'v1.0.0-rc.2' },
        { kind: 'metric', label: '−59.8% TOKENS (CPU)' },
        { kind: 'metric', label: '256 → 16 GPU COALESCING' },
        { kind: 'ci', label: 'CI + K8S ACCEPTANCE' },
      ],
      it: [
        { kind: 'release', label: 'v1.0.0-rc.2' },
        { kind: 'metric', label: '−59.8% TOKEN (CPU)' },
        { kind: 'metric', label: 'COALESCING 256 → 16 GPU' },
        { kind: 'ci', label: 'CI + ACCEPTANCE K8S' },
      ],
    },
    title: {
      en: 'NEXUS AI — Budget-Aware Inference Gateway',
      it: 'NEXUS AI — Gateway di Inferenza Budget-Aware',
    },
    type: {
      en: 'PYTHON · FASTAPI · PYTORCH · GRPC & MCP',
      it: 'PYTHON · FASTAPI · PYTORCH · GRPC & MCP',
    },
    tagline: {
      en: 'Choose a model and context budget before spending tokens — constrained Python routing (+ optional Rust/C++17 FFI), ChronoWeave CORTEX memory, and reproducible GPU/CPU papers.',
      it: 'Sceglie modello e budget di contesto prima di spendere token: routing vincolato Python (+ FFI opzionale Rust/C++17), memoria ChronoWeave CORTEX e studi riproducibili GPU/CPU.',
    },
    description: {
      en: 'A production-structured, budget-aware AI inference gateway that compares routes on predicted cost, latency, quality, and locality before executing a single token. Exposes explainable /v1/plan preflights with hard infeasibility rejections, integrates a Python constrained router with optional Rust/C++17 FFI native kernels, ChronoWeave CORTEX evidence packing, FORGE local PyTorch inference with KV-cache & CUDA prechecks, in-flight burst coalescing (256 → 16 GPU calls), gRPC + stdio MCP adapters, a React console, and Prometheus/Grafana observability.',
      it: 'Gateway di inferenza AI budget-aware che confronta le rotte su costo previsto, latenza, qualità e località prima di generare un singolo token. Offre preflight spiegabili su /v1/plan con rifiuti espliciti, integra un router vincolato Python con kernel FFI opzionali in Rust/C++17, retrieval CORTEX basato su ChronoWeave, inferenza locale FORGE su PyTorch con stima KV-cache e precheck CUDA, coalescing delle richieste concorrenti (256 → 16 chiamate GPU), bridge gRPC + MCP, console React e stack Prometheus/Grafana.',
    },
    highlights: {
      en: [
        'RTX 4050 GPU validation: automatic policy cut total tokens from 77,869 to 31,313 across 256 prompts; burst coalescing collapsed 256 identical HTTP requests into 16 GPU calls.',
        'CPU pilot replication: adaptive routing used 59.8% fewer tokens (3,909 vs 9,712) with checked-in raw outputs and both CPU & GPU technical PDF reports.',
        'Full engineering surface: FastAPI gateway, optional Rust/C++17 FFI micro-kernels, Python SDK, gRPC + MCP bridges, Docker Compose, Kubernetes (kind) & HTTPS acceptance CI.',
      ],
      it: [
        'Validazione su GPU RTX 4050: la policy automatica riduce i token da 77.869 a 31.313 su 256 prompt; il coalescing comprime 256 richieste HTTP concorrenti in 16 chiamate GPU.',
        'Replica su CPU: routing adattivo con −59,8% di token (3.909 vs 9.712), output grezzi verificabili e report tecnici PDF CPU e GPU.',
        'Stack completo: gateway FastAPI, micro-kernel FFI opzionali in Rust/C++17, SDK Python, bridge gRPC + MCP, Docker Compose, Kubernetes (kind) e CI di accettazione HTTPS.',
      ],
    },
    tags: ['Python', 'FastAPI', 'PyTorch', 'ChronoWeave', 'Rust/C++ FFI', 'gRPC / MCP', 'Kubernetes'],
  },
  {
    id: 'chronoweave',
    repoName: 'ChronoWeave',
    index: '03',
    pinned: true,
    district: 'ai',
    category: 'ai',
    year: '2026',
    primaryLang: 'Python',
    color: 0x10f5a8,
    colorHex: '#10f5a8',
    position: new THREE.Vector3(35, 0, -13),
    model: `${BASE}models/proj_chronoweave.glb`,
    render: `${BASE}renders/render_chronoweave.png`,
    link: 'https://github.com/antofallea/ChronoWeave',
    liveUrl: 'https://antofallea.github.io/ChronoWeave/',
    liveLabel: { en: 'LIVE PLAYGROUND', it: 'PLAYGROUND LIVE' },
    forksUrl: 'https://github.com/antofallea/ChronoWeave/forks',
    short: 'CHRONOWEAVE',
    holoSignal: '1 FORK · AWESOME-MCP',
    cliCmd: 'uvx chronoweave-mcp --wal ./memory.jsonl',
    release: 'v0.3.1',
    stats: { stars: 0, forks: 1, forkedBy: ['wilsonccccc/ChronoWeave'] },
    communityHighlight: {
      en: 'Forked by community (wilsonccccc/ChronoWeave) & officially merged into TensorBlock/awesome-mcp-servers (#10868)',
      it: 'Forkato dalla community (wilsonccccc/ChronoWeave) e integrato ufficialmente in TensorBlock/awesome-mcp-servers (#10868)',
    },
    externalProofUrl: 'https://github.com/TensorBlock/awesome-mcp-servers/pull/10868',
    signals: {
      en: [
        { kind: 'fork', label: '1 FORK · ACTIVE', liveKey: 'forks' },
        { kind: 'featured', label: 'MERGED IN AWESOME-MCP' },
        { kind: 'metric', label: '0.979 TRUSTED@1 · 0.057ms' },
        { kind: 'release', label: 'v0.3.1' },
      ],
      it: [
        { kind: 'fork', label: '1 FORK · COMMUNITY', liveKey: 'forks' },
        { kind: 'featured', label: 'MERGED IN AWESOME-MCP' },
        { kind: 'metric', label: '0.979 TRUSTED@1 · 0.057ms' },
        { kind: 'release', label: 'v0.3.1' },
      ],
    },
    title: {
      en: 'ChronoWeave — Temporal & Evidence Vector Index',
      it: 'ChronoWeave — Indice Vettoriale Temporale & Evidenze',
    },
    type: {
      en: 'PYTHON · ZERO-DEP RAG & MCP SERVER',
      it: 'PYTHON · RAG ZERO-DIPENDENZE & SERVER MCP',
    },
    tagline: {
      en: 'Pluggable vector index + stdio MCP server for RAG and agent memory combining semantic similarity, temporal freshness, source evidence, and corroboration.',
      it: 'Indice vettoriale modulare + server MCP stdio per RAG e memoria agenti: unisce similarità semantica, freschezza temporale, affidabilità della fonte e corroborazione.',
    },
    description: {
      en: 'An open-source, zero-core-dependency retrieval engine for fact-sensitive RAG and continual AI agents — actively forked on GitHub and officially listed in TensorBlock/awesome-mcp-servers (PR #10868). Rather than bolting time and trust onto brittle post-filters, ChronoWeave enforces an explicit, monotonic, auditable scoring contract backed by a durable fsync WAL, native temporal-bin LSH, optional FAISS backends, a ready-to-use stdio MCP server (chronoweave-mcp), a LangChain retriever, and an interactive web playground.',
      it: 'Motore di retrieval open-source senza dipendenze core per RAG fact-sensitive e memoria per agenti AI — forkato su GitHub e accettato ufficialmente in TensorBlock/awesome-mcp-servers (PR #10868). Integra similarità semantica, freschezza temporale, affidabilità bayesiana della fonte e corroborazione in un contratto di scoring auditabile con WAL fsync, LSH a bin temporali, backend FAISS, server MCP stdio (chronoweave-mcp), retriever LangChain e playground interattivo.',
    },
    highlights: {
      en: [
        'Community adoption: forked on GitHub (wilsonccccc/ChronoWeave) and merged into TensorBlock/awesome-mcp-servers (#10868) with Glama manifest & CITATION.cff.',
        'Verified N=8,000 benchmark: 0.979 trusted@1, 0.057 ms p50 query latency, and 31.6× speedup over exact linear scan.',
        'Ships with zero-dependency chronoweave-mcp stdio server, LangChain retriever, durable fsync JSONL WAL, FAISS IndexFlatIP/HNSW & live browser playground.',
      ],
      it: [
        'Trazione open-source: forkato su GitHub (wilsonccccc/ChronoWeave) e integrato in TensorBlock/awesome-mcp-servers (#10868) con manifest Glama e CITATION.cff.',
        'Benchmark verificato (N=8.000): 0.979 trusted@1, latenza p50 di 0.057 ms e speedup 31,6× rispetto alla scansione esatta.',
        'Include server MCP stdio zero-dipendenze (chronoweave-mcp), retriever LangChain, WAL JSONL con fsync, FAISS HNSW e playground interattivo online.',
      ],
    },
    tags: ['Python', 'MCP Server', 'LangChain', 'FAISS / LSH', 'RAG Memory', 'WAL Durability'],
  },
  {
    id: 'ris',
    repoName: 'relational-identity-structure',
    index: '04',
    pinned: true,
    district: 'research',
    category: 'ai',
    year: '2026',
    primaryLang: 'Python',
    color: 0x22d3aa,
    colorHex: '#22d3aa',
    position: new THREE.Vector3(-28, 0, -21),
    model: `${BASE}models/proj_ris.glb`,
    render: `${BASE}renders/render_ris.png`,
    link: 'https://github.com/antofallea/relational-identity-structure',
    short: 'R.I.S. RESEARCH',
    holoSignal: '0.991 F1 · AUDITED PAPER',
    cliCmd: 'python -m ris.bench --dataset dblp-acm',
    stats: { stars: 0, forks: 0 },
    signals: {
      en: [
        { kind: 'metric', label: '0.991 F1 · DBLP-ACM' },
        { kind: 'featured', label: 'AUDITED PAPER' },
        { kind: 'ci', label: 'REPRODUCIBLE SUITE' },
      ],
      it: [
        { kind: 'metric', label: '0.991 F1 · DBLP-ACM' },
        { kind: 'featured', label: 'PAPER AUDITATO' },
        { kind: 'ci', label: 'BENCHMARK RIPRODUCIBILI' },
      ],
    },
    title: {
      en: 'Relational Identity Structure (RIS)',
      it: 'Relational Identity Structure (RIS)',
    },
    type: {
      en: 'PYTHON · ENTITY RESOLUTION RESEARCH',
      it: 'PYTHON · RICERCA ENTITY RESOLUTION',
    },
    tagline: {
      en: 'Entity resolution research prototype representing entity identity via relational signatures with strictly audited, reproducible benchmarks.',
      it: 'Prototipo di ricerca per entity resolution basato su firme relazionali con benchmark rigorosi, verificabili e completamente riproducibili.',
    },
    description: {
      en: 'An open scientific research prototype and accompanying paper investigating relational identity signatures for entity resolution across both pairwise pre-merge matching and streaming online irreversible clustering. Built with strict scientific auditability: every claim is tied to runnable benchmark harnesses, checked-in raw JSON outputs, and transparent withdrawal of non-reproducible earlier hypotheses.',
      it: 'Prototipo di ricerca scientifica e paper tecnico sulle firme identitarie relazionali per entity resolution, valutato sia in matching a coppie pre-merge sia in clustering streaming irreversibile. Costruito con rigore scientifico assoluto: ogni metrica è supportata da script eseguibili, output grezzi tracciati nel repository e audit trasparente delle baseline.',
    },
    highlights: {
      en: [
        'Evaluated on canonical Abt-Buy, Amazon-Google, and DBLP-ACM entity matching benchmarks achieving 0.991 F1 on DBLP-ACM.',
        'Streaming irreversible merge evaluation across 2,260 Leipzig Affiliations records and 330 gold entity clusters.',
        'Strict scientific integrity: reproducible experiment harness, raw checked-in benchmark artifacts, and transparent negative-result audit.',
      ],
      it: [
        'Valutato sui dataset standard Abt-Buy, Amazon-Google e DBLP-ACM raggiungendo 0.991 F1 su DBLP-ACM.',
        'Valutazione di streaming merge irreversibile su 2.260 record e 330 cluster gold (Leipzig Affiliations).',
        'Integrità scientifica rigorosa: harness eseguibile, artefatti grezzi versionati e audit trasparente dei risultati.',
      ],
    },
    tags: ['Python', 'Entity Resolution', 'Graph Signatures', 'Scientific Paper', 'Streaming Merge'],
  },
  {
    id: 'vaultcloud',
    repoName: 'vaultcloud',
    index: '05',
    pinned: true,
    district: 'cloud',
    category: 'infra',
    year: '2026',
    primaryLang: 'Python / Flutter',
    color: 0x38bdf8,
    colorHex: '#38bdf8',
    position: new THREE.Vector3(28, 0, 22),
    procedural: 'vaultcloud',
    render: `${BASE}renders/render_vaultcloud.png`,
    link: 'https://github.com/antofallea/vaultcloud',
    liveUrl: 'https://antofallea.github.io/vaultcloud/',
    liveLabel: { en: 'PROJECT SITE', it: 'SITO PROGETTO' },
    short: 'VAULTCLOUD VPN',
    holoSignal: 'v1.0.0 · 571 REQ/S · WG VPN',
    cliCmd: 'docker pull ghcr.io/antofallea/vaultcloud:v1.0.0',
    release: 'v1.0.0',
    stats: { stars: 0, forks: 0 },
    signals: {
      en: [
        { kind: 'release', label: 'v1.0.0 · GHCR DOCKER' },
        { kind: 'metric', label: '571 REQ/S · 30.7ms p50' },
        { kind: 'ci', label: 'PYTEST + CI PASSING' },
      ],
      it: [
        { kind: 'release', label: 'v1.0.0 · DOCKER GHCR' },
        { kind: 'metric', label: '571 REQ/S · 30.7ms p50' },
        { kind: 'ci', label: 'PYTEST + CI ATTIVA' },
      ],
    },
    title: {
      en: 'VaultCloud — Self-Hosted Cloud & WireGuard VPN',
      it: 'VaultCloud — Cloud Self-Hosted & VPN WireGuard',
    },
    type: {
      en: 'FASTAPI · WIREGUARD VPN · FLUTTER & PWA',
      it: 'FASTAPI · VPN WIREGUARD · FLUTTER & PWA',
    },
    tagline: {
      en: 'Private personal cloud with live Linux disk discovery (lsblk), WireGuard X25519 QR VPN provisioning, Prometheus stack, PWA, and Flutter app.',
      it: 'Cloud privato self-hosted con rilevamento dischi Linux live (lsblk), VPN WireGuard con QR code, stack Prometheus, PWA e app nativa Flutter.',
    },
    description: {
      en: 'A complete self-hosted cloud engineering platform powered by FastAPI, SQLite WAL, and Argon2id/JWT authentication. Features live Linux disk discovery via lsblk with hot switching and automatic file migration, chunked resumable uploads, HTTP 206 video streaming, EXIF photo thumbnails, built-in WireGuard X25519 peer & QR code provisioning, Prometheus/Grafana observability (benchmarked at 571 req/s, 30.7 ms p50), prebuilt GHCR Docker images, an installable Mobile PWA, and a dedicated Flutter Android/iOS client.',
      it: 'Piattaforma cloud personale self-hosted sviluppata con FastAPI, SQLite WAL e autenticazione Argon2id/JWT. Integra rilevamento dischi Linux in tempo reale tramite lsblk con switch a caldo e migrazione automatica, upload resumable a blocchi, streaming video HTTP 206, miniature EXIF, provisioning peer WireGuard X25519 con QR code istantanei, metriche Prometheus/Grafana (571 req/s, 30,7 ms p50), immagine Docker su GHCR, Mobile PWA installabile e app nativa Flutter Android/iOS.',
    },
    highlights: {
      en: [
        'Live multi-disk storage engine (lsblk) supporting hot disk switching, writeability probes, quotas & atomic file migration.',
        'Built-in WireGuard X25519 keygen, split/full-tunnel peer profiles, instant QR PNGs & automated Linux VPN setup scripts.',
        'Prebuilt GHCR Docker container, Prometheus/Grafana telemetry (571 req/s, 30.7 ms p50), Mobile PWA & native Flutter client.',
      ],
      it: [
        'Motore storage multi-disco live (lsblk) con switch a caldo, verifica permessi, quote e migrazione automatica dei file.',
        'Generazione chiavi WireGuard X25519 integrata, profili Split/Full tunnel, QR PNG istantanei e script VPN Linux.',
        'Container GHCR pronto all’uso, stack Prometheus/Grafana (571 req/s, 30,7 ms p50), Mobile PWA e app Flutter nativa.',
      ],
    },
    tags: ['FastAPI', 'WireGuard VPN', 'Flutter', 'Mobile PWA', 'Docker / GHCR', 'Prometheus'],
  },
  {
    id: 'cyberdeck',
    repoName: 'cyberdeck-pentest-os',
    index: '06',
    pinned: true,
    district: 'offsec',
    category: 'infra',
    year: '2026',
    primaryLang: 'Bash / Python',
    color: 0xf59e0b,
    colorHex: '#f59e0b',
    position: new THREE.Vector3(-26, 0, 22),
    procedural: 'cyberdeck',
    render: `${BASE}renders/render_cyberdeck.png`,
    link: 'https://github.com/antofallea/cyberdeck-pentest-os',
    liveUrl: 'https://antofallea.github.io/cyberdeck-pentest-os/',
    liveLabel: { en: 'PROJECT SITE', it: 'SITO PROGETTO' },
    short: 'CYBERDECK OS',
    holoSignal: 'v1.0.0 · KVM KALI LAB',
    cliCmd: 'make install && cyberdeck-ctl doctor',
    release: 'v1.0.0',
    stats: { stars: 0, forks: 0 },
    signals: {
      en: [
        { kind: 'release', label: 'v1.0.0' },
        { kind: 'metric', label: 'KVM/QEMU · 10.66.66.0/24' },
        { kind: 'ci', label: 'CLEAN ROLLBACK + CI' },
      ],
      it: [
        { kind: 'release', label: 'v1.0.0' },
        { kind: 'metric', label: 'KVM/QEMU · 10.66.66.0/24' },
        { kind: 'ci', label: 'ROLLBACK PULITO + CI' },
      ],
    },
    title: {
      en: 'CyberDeck Pentest OS — KVM Kali Workstation',
      it: 'CyberDeck Pentest OS — Workstation Kali KVM',
    },
    type: {
      en: 'LINUX · KVM/QEMU · OFFENSIVE SECURITY',
      it: 'LINUX · KVM/QEMU · SICUREZZA OFFENSIVA',
    },
    tagline: {
      en: 'Modular Ubuntu offensive-security workstation with automated Kali Linux KVM/QEMU lab, isolated subnet, 3D Matrix engine, and GNOME HUD.',
      it: 'Workstation Ubuntu modulare per sicurezza offensiva con lab Kali Linux KVM/QEMU automatizzato, subnet isolata, engine 3D Matrix e HUD GNOME.',
    },
    description: {
      en: 'A reproducible Linux offensive-security workstation and virtualization lab combining automated KVM/QEMU/libvirt Kali Linux provisioning, an isolated 10.66.66.0/24 pentest-lab subnet, virtiofs shared folders, flock-safe SPICE one-click launcher, multi-monitor 3D Matrix live wallpaper engine v3 (GTK4/Cairo with SIGHUP presets), GNOME Shell 50 ESM telemetry HUD, hardened VS Code/Firefox pentest profiles, and the unified cyberdeck-ctl CLI with clean make install / make uninstall rollback.',
      it: 'Ambiente Linux riproducibile per sicurezza offensiva e virtualizzazione: provisioning automatico di Kali Linux su KVM/QEMU/libvirt, rete isolata pentest-lab 10.66.66.0/24, condivisione virtiofs, launcher SPICE flock-safe, engine live wallpaper 3D Matrix v3 multi-monitor (GTK4/Cairo con preset SIGHUP), estensione GNOME Shell 50 con telemetria live, profili VS Code/Firefox dedicati e CLI cyberdeck-ctl con rollback completo.',
    },
    highlights: {
      en: [
        'Automated Kali Linux KVM/QEMU lab on isolated 10.66.66.0/24 subnet with virtiofs sharing & TCP-checked SPICE launcher.',
        'Multi-monitor 3D Cyber-Matrix live wallpaper v3 (GTK4/Cairo) with SIGHUP presets & GNOME Shell 50 ESM HUD.',
        'Unified cyberdeck-ctl CLI, doctor diagnostics, clean make uninstall rollback & GitHub Actions CI validation.',
      ],
      it: [
        'Lab Kali Linux KVM/QEMU automatizzato su subnet isolata 10.66.66.0/24 con virtiofs e launcher SPICE con check TCP.',
        'Live wallpaper 3D Cyber-Matrix v3 multi-monitor (GTK4/Cairo) con preset SIGHUP ed estensione GNOME Shell 50.',
        'CLI unificata cyberdeck-ctl, diagnostica doctor, rollback pulito make uninstall e validazione GitHub Actions CI.',
      ],
    },
    tags: ['KVM / QEMU', 'Kali Linux', 'libvirt', 'GNOME Shell ESM', 'GTK4 / Cairo', 'Bash / Python'],
  },
  {
    id: 'portfolio3d',
    repoName: 'antonio-fallea-portfolio',
    index: '07',
    pinned: true,
    district: 'hq',
    category: 'webgl',
    year: '2026',
    primaryLang: 'JavaScript / GLSL',
    color: 0x00e676,
    colorHex: '#00e676',
    position: new THREE.Vector3(14, 0, 14),
    model: `${BASE}models/proj_portfolio_world.glb`,
    render: `${BASE}renders/render_portfolio_world.png`,
    link: 'https://github.com/antofallea/antonio-fallea-portfolio',
    liveUrl: 'https://antoniofallea.pages.dev',
    liveLabel: { en: 'LIVE 3D CITADEL', it: 'CITADEL 3D LIVE' },
    short: 'ROOT_CITADEL 3D',
    holoSignal: 'WEBGL2 v5 · AGX · GLSL',
    cliCmd: 'git clone https://github.com/antofallea/antonio-fallea-portfolio && npm run dev',
    release: 'v5.0.0',
    stats: { stars: 0, forks: 0 },
    signals: {
      en: [
        { kind: 'release', label: 'v4.0.0 · LIVE' },
        { kind: 'metric', label: '4× MSAA + PLANAR REFLECTIONS' },
        { kind: 'featured', label: 'NETRUNNER VISION + SHELL' },
      ],
      it: [
        { kind: 'release', label: 'v4.0.0 · LIVE' },
        { kind: 'metric', label: '4× MSAA + RIFLESSI PLANARI' },
        { kind: 'featured', label: 'NETRUNNER VISION + SHELL' },
      ],
    },
    title: {
      en: 'ROOT_CITADEL — 3D Noir WebGL Portfolio',
      it: 'ROOT_CITADEL — Portfolio 3D Cyber-Noir WebGL',
    },
    type: {
      en: 'THREE.JS · GLSL SHADERS · BLENDER 4.5',
      it: 'THREE.JS · SHADER GLSL · BLENDER 4.5',
    },
    tagline: {
      en: 'This interactive third-person 3D cyber-noir WebGL metropolis — custom GLSL rain-ripple puddles, storm clouds, and Blender 4.5 PBR architecture.',
      it: 'Questa metropoli cyber-noir 3D esplorabile in terza persona: shader GLSL per pioggia e pozzanghere, nuvole temporalesche e architettura PBR Blender 4.5.',
    },
    description: {
      en: 'An interactive third-person 3D WebGL engineering showcase transforming Antonio Fallea’s pinned flagship systems into an atmospheric nocturnal metropolis. Combines Blender 4.5 PBR GLB landmarks, bespoke animated procedural monuments, custom GLSL storm-cloud & animated wet-puddle ripple shaders, volumetric ground mist, ACES Filmic post-processing with optical bloom and 35mm tactical grading, live scrolling CRT Linux terminals, live GitHub traction telemetry, and procedural Web Audio synthesis.',
      it: 'Vetrina ingegneristica 3D interattiva in WebGL che trasforma i progetti pinnati di Antonio Fallea in una metropoli notturna atmosferica. Unisce modelli PBR Blender 4.5, monumenti procedurali animati, shader GLSL custom per nubi temporalesche e increspature di pioggia su asfalto bagnato, nebbia volumetrica a terra, post-processing ACES Filmic con bloom ottico e grading 35mm, terminali CRT Linux live, telemetria GitHub in tempo reale e sintesi Web Audio.',
    },
    highlights: {
      en: [
        'Custom GLSL shader stack: overcast storm sky with distant sheet-lightning, animated rain-ripple puddle decals, volumetric steam & 35mm film grading.',
        'Third-person movement, Shift sprint, drag-orbit camera, raycast click-to-travel, fast-travel radar & bilingual EN/IT HUD.',
        'Live GitHub repository traction hydration (forks/stars), dedicated flagship showcase & hidden in-world academic archive bunker (SEC-99).',
      ],
      it: [
        'Stack GLSL custom: cielo temporalesco con lampi lontani, pozzanghere animate dalla pioggia, vapore volumetrico e color grading cinematografico 35mm.',
        'Esplorazione in terza persona con corsa Shift, camera orbitale, raycasting click-to-travel, radar rapido e HUD bilingue EN/IT.',
        'Telemetria GitHub live (fork/star), vetrina flagship curata e bunker archivio universitario nascosto nel mondo 3D (SEC-99).',
      ],
    },
    tags: ['Three.js', 'GLSL Shaders', 'Blender 4.5 PBR', 'ACES Post-FX', 'Vite', 'Web Audio API'],
  },
];

// ============================================================================
// HIDDEN ACADEMIC & LEGACY VAULT (University Coursework & Earlier Repos)
// Intentionally kept out of the main 6 pinned showcase; accessible via the
// discreet /var/archive/unito drawer or hidden NW bunker (SEC-99).
// ============================================================================
export const ARCHIVE_PROJECTS = [
  {
    id: 'riscv',
    repoName: 'RISC-TO-Architecture-Processor',
    index: 'A1',
    pinned: false,
    archiveGroup: 'unito',
    courseTag: { en: 'UNITO · COMPUTER ARCHITECTURE', it: 'UNITO · ARCHITETTURA ELABORATORI' },
    year: '2025',
    primaryLang: 'CircuitVerse / Verilog',
    color: 0xf59e0b,
    colorHex: '#f59e0b',
    render: `${BASE}renders/render_riscv.png`,
    link: 'https://github.com/antofallea/RISC-TO-Architecture-Processor',
    short: 'RISC-TO CPU',
    title: {
      en: 'RISC-TO Architecture Processor',
      it: 'Processore Architettura RISC-TO',
    },
    type: {
      en: 'DIGITAL LOGIC · CIRCUITVERSE → VERILOG NETLIST',
      it: 'LOGICA DIGITALE · CIRCUITVERSE → NETLIST VERILOG',
    },
    tagline: {
      en: 'Modular 8-bit RISC-TO CPU designed at gate level in CircuitVerse and exported to a Verilog netlist verified via Icarus Verilog CI.',
      it: 'CPU RISC-TO modulare a 8 bit progettata a porte logiche in CircuitVerse ed esportata in netlist Verilog validata con Icarus Verilog CI.',
    },
    description: {
      en: 'Gate-level digital logic design of the 8-bit RISC-TO CPU architecture for the UniTO Computer Architecture course. Built in CircuitVerse from half/full adders and SR/D latches up to 1/4/8-bit ALUs, 8×8 Register File, Control Unit, and immediate generator, exported as a structural Verilog netlist and verified with Icarus Verilog CI.',
      it: 'Progetto circuitale a porte logiche della CPU RISC-TO a 8 bit per il corso di Architettura degli Elaboratori (UniTO). Costruita in CircuitVerse da half/full adder e latch SR/D fino ad ALU 1/4/8 bit, Register File 8×8, Control Unit e immediate generator, esportata come netlist Verilog strutturale e verificata in CI con Icarus Verilog.',
    },
    highlights: {
      en: [
        'Gate-level CircuitVerse schematic covering arithmetic, load/store, and branch instructions.',
        '22 structural modules: ALU_1bit/4bit/8bit, D flip-flops, 8×8 Register File, Control Unit & imm_gen.',
        'Exported Verilog netlist patched for exporter syntax artifacts and checked by Icarus Verilog CI.',
      ],
      it: [
        'Schematico CircuitVerse a porte logiche per istruzioni aritmetiche, load/store e branch.',
        '22 moduli strutturali: ALU 1/4/8 bit, flip-flop D, Register File 8×8, Control Unit e imm_gen.',
        'Netlist Verilog esportata, ripulita da bug di export e validata in CI con Icarus Verilog.',
      ],
    },
    tags: ['Digital Logic', 'CircuitVerse', 'Verilog Netlist', 'iverilog CI'],
  },
  {
    id: 'cafeteria',
    repoName: 'Concurrent-Simulation-of-a-Cafeteria-Service-System-Using-System-V-IPC',
    index: 'A2',
    pinned: false,
    archiveGroup: 'unito',
    courseTag: { en: 'UNITO · OPERATING SYSTEMS', it: 'UNITO · SISTEMI OPERATIVI' },
    year: '2026',
    primaryLang: 'C',
    color: 0xf59e0b,
    colorHex: '#f59e0b',
    render: `${BASE}renders/render_cafeteria_ipc.png`,
    link: 'https://github.com/antofallea/Concurrent-Simulation-of-a-Cafeteria-Service-System-Using-System-V-IPC',
    short: 'SYSTEM V IPC',
    title: {
      en: 'Concurrent Cafeteria OS Simulation',
      it: 'Simulazione Concorrente Mensa (System V IPC)',
    },
    type: {
      en: 'C · LINUX SYSTEM V IPC & CONCURRENCY',
      it: 'C · LINUX SYSTEM V IPC & CONCORRENZA',
    },
    tagline: {
      en: 'Multi-process Linux OS simulation in C synchronized via System V shared memory, semaphores, and overload stress harnesses.',
      it: 'Simulazione multi-processo Linux in C sincronizzata tramite memoria condivisa System V, semafori e suite di stress test.',
    },
    description: {
      en: 'A 90KB+ systems-programming project in C modeling a university cafeteria as 6 independent Linux process classes spawned via fork() and execve(), engineered with strict mutual exclusion, zero deadlocks, real-time telemetry, and automated overload stress suites.',
      it: 'Progetto di programmazione di sistema in C (oltre 90 KB) che modella una mensa universitaria tramite 6 classi di processi Linux indipendenti (fork/execve), senza deadlock né race condition, con telemetria e test di sovraccarico.',
    },
    highlights: {
      en: [
        '6 concurrent POSIX process roles synchronized via System V Shared Memory, Semaphores & Message Queues.',
        'Zero deadlocks and zero race conditions verified under nominal and overload stress profiles.',
        'Configurable Makefile build and automated shell stress-test harness.',
      ],
      it: [
        '6 ruoli di processi POSIX sincronizzati tramite Shared Memory, Semafori e Message Queue System V.',
        'Zero deadlock e zero race condition verificati sotto carico nominale e overload.',
        'Build Makefile configurabile e script shell automatici di validazione.',
      ],
    },
    tags: ['C', 'System V IPC', 'POSIX', 'Semaphores', 'Shared Memory'],
  },
  {
    id: 'blinkin',
    repoName: 'DB-Linking-Park-Project',
    index: 'A3',
    pinned: false,
    archiveGroup: 'unito',
    courseTag: { en: 'UNITO · DATABASES', it: 'UNITO · BASI DI DATI' },
    year: '2026',
    primaryLang: 'PLpgSQL',
    color: 0x38bdf8,
    colorHex: '#38bdf8',
    render: `${BASE}renders/render_db_blinkin.png`,
    link: 'https://github.com/antofallea/DB-Linking-Park-Project',
    short: 'BLINKIN’ PARK DB',
    title: {
      en: 'Blinkin’ Park Relational Database',
      it: 'Base di Dati Blinkin’ Park',
    },
    type: {
      en: 'POSTGRESQL · DATABASE ENGINEERING',
      it: 'POSTGRESQL · PROGETTAZIONE BASI DI DATI',
    },
    tagline: {
      en: 'End-to-end PostgreSQL relational database design with 12 normalized tables, quantitative I/O workload analysis, and runnable DDL/DML scripts.',
      it: 'Progettazione relazionale PostgreSQL end-to-end con 12 tabelle normalizzate, analisi quantitativa I/O e script DDL/DML eseguibili.',
    },
    description: {
      en: 'Complete conceptual, logical, and physical PostgreSQL database design for an urban smart-parking operator in Turin handling 365,000+ annual stays, with E-R restructuring, O(1) controlled redundancy optimization, and integrity constraint verification.',
      it: 'Progettazione concettuale, logica e fisica PostgreSQL per un operatore torinese di parcheggi smart (365.000+ soste/anno), con analisi accessi I/O, ridondanza controllata O(1) e test dei vincoli di integrità.',
    },
    highlights: {
      en: [
        'Quantitative space/time I/O trade-off reducing real-time spot lookup from O(N) to O(1).',
        '12 normalized PostgreSQL tables with composite keys, FKs, and strict CHECK constraints.',
        'Runnable DDL schema, realistic DML seeding, and constraint-violation verification queries.',
      ],
      it: [
        'Analisi quantitativa I/O che porta la lettura di disponibilità da O(N) a O(1).',
        '12 tabelle PostgreSQL normalizzate con chiavi composte, FK e vincoli CHECK.',
        'Schema DDL eseguibile, seeding DML realistico e query di verifica integrità.',
      ],
    },
    tags: ['PostgreSQL', 'E-R Modeling', 'SQL DDL/DML', 'Query Optimization'],
  },
  {
    id: 'oraperora',
    repoName: 'TWEB-project',
    index: 'A4',
    pinned: false,
    archiveGroup: 'unito',
    courseTag: { en: 'UNITO · WEB TECHNOLOGIES', it: 'UNITO · TECNOLOGIE WEB' },
    year: '2026',
    primaryLang: 'TypeScript / Java',
    color: 0x10f5a8,
    colorHex: '#10f5a8',
    render: `${BASE}renders/render_oraperora.png`,
    link: 'https://github.com/antofallea/TWEB-project',
    short: 'ORAPERORA',
    title: {
      en: 'OraPerOra — Community Time Bank',
      it: 'OraPerOra — Banca del Tempo Digitale',
    },
    type: {
      en: 'REACT 19 · TYPESCRIPT · JAVA MAVEN',
      it: 'REACT 19 · TYPESCRIPT · JAVA MAVEN',
    },
    tagline: {
      en: 'Full-stack community time-bank platform built with React 19, TypeScript, Vite, and Java (Maven) with full lifecycle engineering docs.',
      it: 'Piattaforma full-stack di banca del tempo di quartiere in React 19, TypeScript, Vite e Java (Maven) con documentazione completa del ciclo di vita.',
    },
    description: {
      en: 'A full-stack civic web platform where members exchange services using time as currency, tracking hourly balances, atomic exchanges, and community moderation — engineered with complete vision, ideation, design, and synthesis documentation.',
      it: 'Piattaforma web full-stack in cui i membri scambiano servizi usando il tempo come valuta, con registro orario atomico, moderazione e documentazione ingegneristica completa (vision -> ideation -> design -> synthesis).',
    },
    highlights: {
      en: [
        'Layered Java backend + React 19 / TypeScript / Vite frontend with clean DTO boundaries.',
        'Atomic hourly balance ledger managing offers, exchange state machines, and moderation.',
        'Complete software engineering lifecycle documentation from requirements to synthesis.',
      ],
      it: [
        'Backend Java a livelli + frontend React 19 / TypeScript / Vite con isolamento DTO.',
        'Registro atomico delle transazioni orarie per offerte, scambi e moderazione.',
        'Documentazione completa del ciclo di vita software dai requisiti alla sintesi.',
      ],
    },
    tags: ['React 19', 'TypeScript', 'Java (Maven)', 'Vite', 'REST API'],
  },
  {
    id: 'vueshop',
    repoName: 'VueWebSite-With-Vuex-Integration',
    index: 'A5',
    pinned: false,
    archiveGroup: 'academic',
    courseTag: { en: 'FRONTEND · SPA ARCHITECTURE', it: 'FRONTEND · ARCHITETTURA SPA' },
    year: '2026',
    primaryLang: 'Vue 3',
    color: 0x42d392,
    colorHex: '#42d392',
    render: `${BASE}renders/render_vue_shop.png`,
    link: 'https://github.com/antofallea/VueWebSite-With-Vuex-Integration',
    short: 'RAM RICAMBI PRO',
    title: {
      en: 'RAM Ricambi Pro — Vue 3 & Vuex 4 Storefront',
      it: 'RAM Ricambi Pro — Storefront Vue 3 & Vuex 4',
    },
    type: {
      en: 'VUE 3 · VUEX 4 · B2B/B2C SPA',
      it: 'VUE 3 · VUEX 4 · SPA B2B/B2C',
    },
    tagline: {
      en: 'Automotive spare-parts B2B/B2C storefront built with Vue 3 and namespaced Vuex 4 store modules.',
      it: 'Storefront ricambi automotive B2B/B2C realizzato con Vue 3 e moduli Vuex 4 namespaced.',
    },
    description: {
      en: 'Single Page Application built with Vue 3 and namespaced Vuex 4 catalog & cart store modules, supporting OEM SKU filtering, B2B workshop quick-order matrix, promo codes, 22% VAT calculation, and persistent localStorage order history.',
      it: 'Single Page Application in Vue 3 e Vuex 4 con moduli namespaced per catalogo e carrello, filtri per codice OEM, matrice ordine rapido B2B, codici promo, calcolo IVA 22% e storico ordini persistente.',
    },
    highlights: {
      en: [
        'Namespaced Vuex 4 store (catalog + cart) with persistent localStorage state & order archive.',
        'Visual catalog grid + B2B workshop SKU quick-order matrix.',
        'Promo engine, free-shipping progress bar, technical quick-view modal & SweetAlert2 checkout.',
      ],
      it: [
        'Store Vuex 4 namespaced (catalog + cart) con persistenza localStorage e storico ordini.',
        'Griglia visuale + matrice ordine rapido B2B per codice OEM.',
        'Codici promo, soglia spedizione gratuita, scheda tecnica e checkout SweetAlert2.',
      ],
    },
    tags: ['Vue 3', 'Vuex 4', 'JavaScript', 'Responsive SPA'],
  },
  {
    id: 'elobot',
    repoName: 'ELO-Clan-War-Discord-BOT-System',
    index: 'A6',
    pinned: false,
    archiveGroup: 'legacy',
    courseTag: { en: 'LEGACY · DISCORD AUTOMATION', it: 'LEGACY · AUTOMAZIONE DISCORD' },
    year: '2026',
    primaryLang: 'JavaScript',
    color: 0x10b981,
    colorHex: '#10b981',
    render: `${BASE}renders/render_elo_arena.png`,
    link: 'https://github.com/antofallea/ELO-Clan-War-Discord-BOT-System',
    short: 'ELO CLAN BOT',
    title: {
      en: 'ELO Clan War Discord System',
      it: 'Sistema Bot Discord ELO Clan War',
    },
    type: {
      en: 'NODE.JS · DISCORD.JS · SQLITE',
      it: 'NODE.JS · DISCORD.JS · SQLITE',
    },
    tagline: {
      en: 'Competitive Discord matchmaking and ELO rating bot for players and clans with automated queues, voice channels, and SQLite persistence.',
      it: 'Bot Discord competitivo per matchmaking e ranking ELO di player e clan con code automatiche, canali vocali e persistenza SQLite.',
    },
    description: {
      en: 'Event-driven Node.js automation platform built on Discord.js v14 and SQLite powering competitive matchmaking queues, voice channel provisioning, image-verified score reporting, seasonal ELO ladders, and ScreenShare moderation workflows.',
      it: 'Piattaforma event-driven in Node.js su Discord.js v14 e SQLite per code competitive, creazione automatica canali vocali, verifica punteggi con prova immagine, stagioni ELO e moderazione ScreenShare.',
    },
    highlights: {
      en: [
        'Automated player & clan matchmaking queues with dynamic Discord voice channel orchestration.',
        'Interactive button & modal workflows for captain draft, image-proof scoring & moderation.',
        'SQLite persistence with automated queue unit tests and syntax verification.',
      ],
      it: [
        'Code matchmaking automatiche per player e clan con gestione canali vocali Discord.',
        'Workflow interattivi a bottoni e modali per draft capitani, score e moderazione.',
        'Persistenza SQLite con test automatici delle code.',
      ],
    },
    tags: ['Node.js', 'Discord.js v14', 'SQLite', 'ELO Matchmaking'],
  },
];

// Keep backwards-compatible export name pointing to the 6 pinned flagships
export const PROJECTS = PINNED_PROJECTS;
export const ALL_PROJECTS = [...PINNED_PROJECTS, ...ARCHIVE_PROJECTS];
export const PROJECTS_BY_ID = Object.fromEntries(ALL_PROJECTS.map((p) => [p.id, p]));

export const INFO_PLACE = {
  id: 'info',
  short: 'WHOAMI // ANTONIO',
  color: 0xf59e0b,
  colorHex: '#f59e0b',
  position: new THREE.Vector3(-13.5, 0, -13.5),
  model: `${BASE}models/info_pavilion.glb`,
};

// Hidden in-world secluded academic archive terminal tucked in the NW outer perimeter
export const ARCHIVE_VAULT_PLACE = {
  id: 'archive_vault',
  short: '/VAR/ARCHIVE/UNITO',
  color: 0x94a3b8,
  colorHex: '#94a3b8',
  position: new THREE.Vector3(-36, 0, -35),
  hidden: true,
};

export const HERO_RENDER_URL = `${BASE}renders/render_hero_citadel.png`;

// Non-blocking live GitHub API hydrator (keeps fork & star counts genuinely live with safe fallback)
const GH_CACHE_KEY = 'citadel_gh_stats_v3';
const GH_CACHE_TTL_MS = 1000 * 60 * 15;

export async function hydrateLiveGitHubStats() {
  try {
    const cachedRaw = sessionStorage.getItem(GH_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - cached.ts < GH_CACHE_TTL_MS && cached.map) {
        return applyGitHubMap(cached.map);
      }
    }
    const res = await fetch(`https://api.github.com/users/${GITHUB_PROFILE.username}/repos?per_page=100`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return false;
    const repos = await res.json();
    const map = {};
    for (const r of repos) {
      map[r.name.toLowerCase()] = {
        stars: r.stargazers_count || 0,
        forks: r.forks_count || 0,
        pushedAt: r.pushed_at || null,
      };
    }
    sessionStorage.setItem(GH_CACHE_KEY, JSON.stringify({ ts: Date.now(), map }));
    return applyGitHubMap(map);
  } catch {
    return false;
  }
}

function applyGitHubMap(map) {
  let updated = false;
  for (const p of ALL_PROJECTS) {
    if (!p.repoName) continue;
    const live = map[p.repoName.toLowerCase()];
    if (!live) continue;
    if (!p.stats) p.stats = { stars: 0, forks: 0 };
    // Never downgrade verified baseline fork count if API returns stale cache
    p.stats.stars = Math.max(p.stats.stars || 0, live.stars || 0);
    p.stats.forks = Math.max(p.stats.forks || 0, live.forks || 0);
    if (p.signals) {
      for (const lang of ['en', 'it']) {
        const forkBadge = p.signals[lang]?.find((s) => s.liveKey === 'forks');
        if (forkBadge && p.stats.forks > 0) {
          const plural = p.stats.forks === 1 ? 'FORK' : 'FORKS';
          forkBadge.label =
            lang === 'en'
              ? `${p.stats.forks} ${plural} · ACTIVE`
              : `${p.stats.forks} ${plural} · COMMUNITY`;
        }
      }
    }
    updated = true;
  }
  return updated;
}

export const UI_COPY = {
  en: {
    subtitle: 'SYSTEMS · AI INFERENCE · CLOUD & OFFSEC · 3D WEB',
    introEyebrow: 'SYS://ANTOFALLEA // FLAGSHIP_CITADEL_V4',
    introTitleA: 'ANTONIO FALLEA',
    introTitleEm: 'ROOT_CITADEL',
    introLead:
      'Rain-slicked nocturnal 3D engineering citadel showcasing my 7 flagship open-source systems — from MERIDIAN + AXIOM (12 exact engines & 92 Lean 4 proofs) and NEXUS AI to ChronoWeave MCP, VaultCloud WireGuard VPN, and CyberDeck KVM Kali labs.',
    introCta: './ENTER_CITADEL',
    introDirectory: 'LS /PINNED (7)',
    introHint: 'WASD MOVE · SHIFT SPRINT · T SHELL · V VISION · CLICK MONUMENT · E INSPECT',
    locationLabel: 'SECTOR',
    missionLabel: 'ACTIVE DIRECTIVE',
    projectsBtn: 'PINNED',
    infoBtn: 'PROFILE',
    qualityHigh: 'ULTRA',
    qualityMed: 'HIGH',
    qualityPerf: 'ECO',
    soundLabel: 'AUDIO',
    copyCli: 'COPY CLI',
    copiedToast: 'Copied CLI command to clipboard',
    hudToggleLabel: 'HUD',
    sysLabel: 'SYS',
    streamingSectors: 'STREAMING PERIMETER',
    foundLabel: 'FLAGSHIPS INSPECTED',
    controlsMove: 'MOVE',
    controlsSprint: 'SPRINT',
    controlsExplore: 'INSPECT',
    controlsOrbit: 'DRAG ORBIT',
    controlsClick: 'CLICK NODE',
    promptAction: 'INSPECT',
    defaultMission: 'Explore the 7 flagship monuments or warp via radar',
    allExploredMission: 'All 7 flagship systems inspected!',
    baseCamp: 'SEC-00 // ROOT CITADEL',
    openWorld: 'CITADEL PERIMETER',
    welcomeToast: 'ROOT_CITADEL online — 7 flagship systems mounted',
    discoveredToast: (name) => `Verified: ${name}`,
    warpedToast: (name) => `Warped to ${name}`,
    keyHighlights: 'ENGINEERING & BENCHMARK HIGHLIGHTS',
    techStack: 'ARCHITECTURE & STACK',
    viewRepo: 'GITHUB REPOSITORY',
    warpBtn: 'WARP TO NODE',
    directoryEyebrow: 'GITHUB FLAGSHIPS // @ANTOFALLEA',
    directoryTitle: 'Flagship Systems',
    directorySub:
      'Curated selection of 7 serious open-source systems across Lean 4 formal verification & symbolic AI, inference routing, audited research, self-hosted cloud, offensive security, and WebGL.',
    filterAll: 'ALL FLAGSHIPS (7)',
    filterAi: 'AI & FORMAL (4)',
    filterInfra: 'CLOUD & OFFSEC (2)',
    filterWebgl: '3D & WEBGL (1)',
    exploredBadge: 'VERIFIED',
    inspectCard: 'ENTER 3D WORLD',
    warpCard: 'WARP',
    archiveToggleLabel: 'MOUNT /var/archive/unito — 6 Academic & Legacy Repos',
    archiveToggleOpenLabel: 'UNMOUNT /var/archive/unito',
    archiveBadge: 'UNITO · ARCHIVE',
    archiveHeaderSub:
      'University coursework (Computer Architecture, Operating Systems, Databases, Web Technologies) and earlier projects — archived separately from pinned flagships.',
    archiveOpenRepo: 'REPO',
    archiveDossier: 'INSPECT',
    archiveFooterLink: '/var/archive',
    vaultToast: 'Accessed restricted vault: /var/archive/unito',
    profileEyebrow: 'ENGINEER DOSSIER // TURIN, ITALY',
    profileBio:
      'Computer Science undergraduate & OS Teaching Assistant (University of Turin) and Full-Stack Developer (StudioQuattroLab) combining Linux systems fundamentals with budget-aware AI inference, auditable RAG retrieval, self-hosted cloud infrastructure, offensive security, and interactive 3D WebGL.',
    profileRoleLabel: 'FOCUS',
    profileRoleVal: 'CS STUDENT · OS TA (UNITO) · SYSTEMS & AI',
    profileBaseLabel: 'LOCATION',
    profileBaseVal: 'TURIN, ITALY',
    profileReposLabel: 'PINNED SHOWCASE',
    profileReposVal: '7 FLAGSHIP SYSTEMS (+6 ARCHIVED)',
    profileDomainsTitle: 'CORE ENGINEERING DOMAINS',
    profileDomains: [
      {
        title: 'Formal Verification (Lean 4) & Symbolic AI',
        detail: 'MERIDIAN + AXIOM (12 exact engines, Best-First/MCTS prover, 92 Lean 4 proofs, 17-tool MCP), NEXUS AI, ChronoWeave & RIS',
      },
      {
        title: 'Self-Hosted Cloud & Offensive Security',
        detail: 'VaultCloud FastAPI/Flutter + WireGuard X25519 VPN, CyberDeck KVM/QEMU Kali lab & GNOME Shell 50 HUD',
      },
      {
        title: 'Low-Level Systems & Architecture',
        detail: 'Linux System V IPC concurrency in C, UniTO OS lab mentoring, RISC-TO digital logic (CircuitVerse → iverilog) & PostgreSQL',
      },
      {
        title: '3D WebGL & Full-Stack Engineering',
        detail: 'Three.js, custom GLSL shaders, Blender 4.5 PBR, React 19/TypeScript, Vue 3/Vuex 4 & Cloudflare Pages',
      },
    ],
    openGithub: 'GITHUB PROFILE',
    openArchiveBtn: '/VAR/ARCHIVE (UNITO)',
    loadingAssets: 'MOUNTING CITADEL SECTORS',
    clickMinimapHint: 'Click any flagship beacon to warp',
    forksLabel: 'FORKS',
    starsLabel: 'STARS',
    communityProofLabel: 'COMMUNITY & ECOSYSTEM SIGNAL',
    viewForks: 'VIEW FORKS',
    viewPr: 'VIEW MERGED PR',
  },
  it: {
    subtitle: 'SISTEMI · INFERENZA AI · CLOUD & OFFSEC · 3D WEB',
    introEyebrow: 'SYS://ANTOFALLEA // CITADEL_V4_HACKING_OS',
    introTitleA: 'ANTONIO FALLEA',
    introTitleEm: 'ROOT_CITADEL',
    introLead:
      'Cittadella 3D notturna dedicata ai miei 7 progetti open-source flagship — da MERIDIAN + AXIOM (12 motori esatti & 92 teoremi Lean 4), NEXUS AI e ChronoWeave MCP fino a VaultCloud VPN WireGuard e CyberDeck KVM Kali Lab.',
    introCta: './ENTRA_NEL_SISTEMA',
    introDirectory: 'LS /PINNATI (7)',
    introHint: 'WASD MUOVI · SHIFT CORRI · T SHELL · V VISION · CLICCA NODO · E ISPEZIONA',
    locationLabel: 'SETTORE',
    missionLabel: 'DIRETTIVA ATTIVA',
    projectsBtn: 'PINNATI',
    infoBtn: 'PROFILO',
    qualityHigh: 'ULTRA',
    qualityMed: 'HIGH',
    qualityPerf: 'ECO',
    soundLabel: 'AUDIO',
    copyCli: 'COPIA CLI',
    copiedToast: 'Comando CLI copiato negli appunti',
    hudToggleLabel: 'HUD',
    sysLabel: 'SYS',
    streamingSectors: 'STREAMING SETTORI',
    foundLabel: 'FLAGSHIP ISPEZIONATI',
    controlsMove: 'MUOVI',
    controlsSprint: 'CORRI',
    controlsExplore: 'ISPEZIONA',
    controlsOrbit: 'TRASCINA CAMERA',
    controlsClick: 'CLICCA NODO',
    promptAction: 'ISPEZIONA',
    defaultMission: 'Esplora i 7 monumenti flagship o clicca un beacon sul radar',
    allExploredMission: 'Tutti i 7 sistemi flagship ispezionati!',
    baseCamp: 'SEC-00 // ROOT CITADEL',
    openWorld: 'PERIMETRO CITADEL',
    welcomeToast: 'ROOT_CITADEL online — 7 sistemi flagship montati',
    discoveredToast: (name) => `Verificato: ${name}`,
    warpedToast: (name) => `Teletrasportato a ${name}`,
    keyHighlights: 'PUNTI CHIAVE & BENCHMARK',
    techStack: 'ARCHITETTURA & STACK',
    viewRepo: 'REPOSITORY GITHUB',
    warpBtn: 'VAI AL NODO',
    directoryEyebrow: 'PROGETTI FLAGSHIP GITHUB // @ANTOFALLEA',
    directoryTitle: 'Progetti Flagship',
    directorySub:
      'Selezione curata dei 7 sistemi open-source principali tra verifica formale Lean 4 & AI simbolica, inferenza, ricerca verificata, cloud self-hosted, sicurezza offensiva e WebGL.',
    filterAll: 'TUTTI I FLAGSHIP (7)',
    filterAi: 'AI & FORMAL (4)',
    filterInfra: 'CLOUD & OFFSEC (2)',
    filterWebgl: '3D & WEBGL (1)',
    exploredBadge: 'VERIFICATO',
    inspectCard: 'ENTRA NEL MONDO 3D',
    warpCard: 'VAI QUI',
    archiveToggleLabel: 'MONTA /var/archive/unito — 6 Progetti Universitari & Legacy',
    archiveToggleOpenLabel: 'SMONTA /var/archive/unito',
    archiveBadge: 'UNITO · ARCHIVIO',
    archiveHeaderSub:
      'Progetti universitari (Architettura degli Elaboratori, Sistemi Operativi, Basi di Dati, Tecnologie Web) e lavori precedenti — archiviati separatamente dai flagship pinnati.',
    archiveOpenRepo: 'REPO',
    archiveDossier: 'DETTAGLI',
    archiveFooterLink: '/var/archive',
    vaultToast: 'Accesso archivio riservato: /var/archive/unito',
    profileEyebrow: 'DOSSIER INGEGNERE // TORINO, ITALIA',
    profileBio:
      'Studente di Informatica e Tutor di Sistemi Operativi (Università di Torino), Full-Stack Developer (StudioQuattroLab): dalle basi Linux/C e architettura digitale fino a routing AI budget-aware, retrieval RAG verificabile, cloud self-hosted, sicurezza offensiva e grafica 3D WebGL.',
    profileRoleLabel: 'RUOLO',
    profileRoleVal: 'CS STUDENT · TUTOR SO (UNITO) · SISTEMI & AI',
    profileBaseLabel: 'SEDE',
    profileBaseVal: 'TORINO, ITALIA',
    profileReposLabel: 'VETRINA PINNATA',
    profileReposVal: '7 SISTEMI FLAGSHIP (+6 IN ARCHIVIO)',
    profileDomainsTitle: 'AREE DI COMPETENZA',
    profileDomains: [
      {
        title: 'Verifica Formale (Lean 4) & AI Simbolica',
        detail: 'MERIDIAN + AXIOM (12 motori esatti, prover Best-First/MCTS, 92 teoremi Lean 4, 17 tool MCP), NEXUS AI, ChronoWeave & RIS',
      },
      {
        title: 'Cloud Self-Hosted & Sicurezza Offensiva',
        detail: 'VaultCloud FastAPI/Flutter + VPN WireGuard X25519, CyberDeck KVM/QEMU Kali lab e HUD GNOME Shell 50',
      },
      {
        title: 'Sistemi Low-Level & Architettura',
        detail: 'Concorrenza Linux System V IPC in C, tutorato SO UniTO, CPU RISC-TO (CircuitVerse → iverilog) e PostgreSQL',
      },
      {
        title: '3D WebGL & Ingegneria Full-Stack',
        detail: 'Three.js, shader GLSL custom, Blender 4.5 PBR, React 19/TypeScript, Vue 3/Vuex 4 e Cloudflare Pages',
      },
    ],
    openGithub: 'PROFILO GITHUB',
    openArchiveBtn: '/VAR/ARCHIVE (UNITO)',
    loadingAssets: 'MONTAGGIO SETTORI CITADEL',
    clickMinimapHint: 'Clicca un segnale flagship per teletrasportarti',
    forksLabel: 'FORK',
    starsLabel: 'STELLE',
    communityProofLabel: 'TRAZIONE COMMUNITY & ECOSISTEMA',
    viewForks: 'VEDI FORK',
    viewPr: 'VEDI PR MERGED',
  },
};

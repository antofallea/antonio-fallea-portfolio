// Runtime upgrades these records only after the standalone catalogue is available.
const point = (x, y, z) => ({ x, y, z });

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
    position: point(-14, 0, -26),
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
      it: 'Presente su TensorBlock MCP Index e nei cataloghi TensorBlock (#12455), abordage (#526) e Sagargupta16 (#1821)',
    },
    externalProofUrl: 'https://github.com/TensorBlock/awesome-mcp-servers/pull/12455',
    signals: {
      en: [
        { kind: 'featured', label: '92 LEAN 4 PROOFS (0 SORRY)' },
        { kind: 'featured', label: 'TENSORBLOCK MCP INDEXED' },
        { kind: 'metric', label: '12 EXACT ENGINES · MCTS' },
        { kind: 'metric', label: '17 MCP TOOLS' },
        { kind: 'ci', label: '11 LEAN MODULES' },
      ],
      it: [
        { kind: 'featured', label: '92 TEOREMI LEAN 4 (0 SORRY)' },
        { kind: 'featured', label: 'INDICIZZATO TENSORBLOCK MCP' },
        { kind: 'metric', label: '12 MOTORI ESATTI · MCTS' },
        { kind: 'metric', label: '17 STRUMENTI MCP' },
        { kind: 'ci', label: '11 MODULI LEAN' },
      ],
    },
    title: {
      en: 'MERIDIAN + AXIOM — Formal verification',
      it: 'MERIDIAN + AXIOM — Verifica formale',
    },
    type: {
      en: 'PYTHON · LEAN 4 · MCTS PROVER · 17-TOOL MCP',
      it: 'PYTHON · LEAN 4 · MCTS PROVER · 17 TOOL MCP',
    },
    tagline: {
      en: 'Twelve reasoning engines and a tree search for constructing proofs in Lean 4.',
      it: 'Dodici motori di ragionamento e una ricerca ad albero per costruire prove in Lean 4.',
    },
    description: {
      en: 'MERIDIAN brings together engines for logic, causality and decision problems. AXIOM searches for proof steps and delegates proof checking to Lean 4.',
      it: 'MERIDIAN riunisce motori per problemi di logica, causalità e decisione. AXIOM esplora i passaggi di una dimostrazione e affida a Lean 4 il controllo delle prove.',
    },
    highlights: {
      en: [
        'The project documents 92 theorems across 11 Lean 4 modules.',
        'AXIOM uses best-first and Monte Carlo tree search to explore candidate steps.',
        'The MCP server exposes 17 tools over stdio.',
      ],
      it: [
        'Il progetto documenta 92 teoremi in 11 moduli Lean 4.',
        'AXIOM usa Best-first e Monte Carlo Tree Search per esplorare i passaggi candidati.',
        'Il server MCP espone 17 strumenti tramite stdio.',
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
    position: point(25, 0, -26),
    procedural: 'nexus',
    render: `${BASE}renders/render_nexus_ai.png`,
    link: 'https://github.com/antofallea/nexus-ai',
    liveUrl: 'https://github.com/antofallea/nexus-ai/releases',
    liveLabel: { en: 'RELEASES & PAPERS', it: 'RELEASE & PAPER' },
    short: 'NEXUS AI',
    holoSignal: 'HTTP × 256 · MODEL × 16',
    cliCmd: 'nexus plan --budget strict --explain',
    release: 'v1.0.0-rc.2',
    stats: { stars: 0, forks: 0 },
    signals: {
      en: [
        { kind: 'release', label: 'v1.0.0-rc.2' },
        { kind: 'metric', label: '−59.8% TOKENS (CPU)' },
        { kind: 'metric', label: '256 REQUESTS → 16 CALLS' },
        { kind: 'ci', label: 'CI + K8S ACCEPTANCE' },
      ],
      it: [
        { kind: 'release', label: 'v1.0.0-rc.2' },
        { kind: 'metric', label: '−59,8% TOKEN (CPU)' },
        { kind: 'metric', label: '256 RICHIESTE → 16 CHIAMATE' },
        { kind: 'ci', label: 'CI + ACCEPTANCE K8S' },
      ],
    },
    title: {
      en: 'NEXUS AI — Inference Gateway',
      it: 'NEXUS AI — Gateway per l’inferenza',
    },
    type: {
      en: 'PYTHON · FASTAPI · PYTORCH · GRPC & MCP',
      it: 'PYTHON · FASTAPI · PYTORCH · GRPC & MCP',
    },
    tagline: {
      en: 'Before generating an answer, NEXUS chooses a model and how much context to include.',
      it: 'Prima di generare una risposta, NEXUS sceglie il modello e quanto contesto usare.',
    },
    description: {
      en: 'The gateway compares estimated cost, latency and quality. Identical concurrent requests can share a generation. A separate strategy selects the context to send to the model.',
      it: 'Il gateway confronta costo, latenza e qualità previsti. Le richieste identiche che arrivano insieme possono condividere una generazione. Una seconda strategia seleziona il contesto da inviare al modello.',
    },
    highlights: {
      en: [
        'The RTX 4050 Laptop test used 16 groups of 16 HTTP requests, identical within each group. They needed 16 model calls in total.',
        'On 256 synthetic prompts, automatic context selection reduced usage from 77,869 to 31,313 tokens on the same GPU.',
        'In a CPU pilot with 32 synthetic questions, token usage fell from 9,712 to 3,909 (−59.8%) and correct numerical answers fell from 28 to 26.',
      ],
      it: [
        'Nel test su RTX 4050 Laptop, 16 gruppi di 16 richieste HTTP identiche per gruppo hanno richiesto 16 chiamate al modello.',
        'Su 256 prompt sintetici, la selezione automatica del contesto ha ridotto il consumo da 77.869 a 31.313 token sulla stessa GPU.',
        'Nella prova su CPU con 32 domande sintetiche, i token sono scesi da 9.712 a 3.909 (−59,8%) e le risposte numeriche corrette da 28 a 26.',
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
    position: point(35, 0, -13),
    model: `${BASE}models/proj_chronoweave.glb`,
    render: `${BASE}renders/render_chronoweave.png`,
    link: 'https://github.com/antofallea/ChronoWeave',
    liveUrl: 'https://antofallea.github.io/ChronoWeave/',
    liveLabel: { en: 'LIVE PLAYGROUND', it: 'PLAYGROUND LIVE' },
    forksUrl: 'https://github.com/antofallea/ChronoWeave/forks',
    short: 'CHRONOWEAVE',
    holoSignal: 'LSH · TEMPORAL INDEX',
    cliCmd: 'uvx chronoweave-mcp --wal ./memory.jsonl',
    release: 'v0.3.1',
    stats: { stars: 0, forks: 1, forkedBy: ['wilsonccccc/ChronoWeave'] },
    communityHighlight: {
      en: 'Forked by community (wilsonccccc/ChronoWeave) & officially merged into TensorBlock/awesome-mcp-servers (#10868)',
      it: 'Il progetto ha un fork su GitHub (wilsonccccc/ChronoWeave) e una voce in TensorBlock/awesome-mcp-servers (#10868)',
    },
    externalProofUrl: 'https://github.com/TensorBlock/awesome-mcp-servers/pull/10868',
    signals: {
      en: [
        { kind: 'fork', label: '1 FORK · GITHUB', liveKey: 'forks' },
        { kind: 'featured', label: 'MERGED IN AWESOME-MCP' },
        { kind: 'metric', label: 'LSH · TRUSTED@1 0.979' },
        { kind: 'release', label: 'v0.3.1' },
      ],
      it: [
        { kind: 'fork', label: '1 FORK · GITHUB', liveKey: 'forks' },
        { kind: 'featured', label: 'MERGED IN AWESOME-MCP' },
        { kind: 'metric', label: 'LSH · TRUSTED@1 0,979' },
        { kind: 'release', label: 'v0.3.1' },
      ],
    },
    title: {
      en: 'ChronoWeave — Temporal & Evidence Vector Index',
      it: 'ChronoWeave — Indice vettoriale temporale',
    },
    type: {
      en: 'PYTHON · ZERO-DEP RAG & MCP SERVER',
      it: 'PYTHON · RAG ZERO-DIPENDENZE & SERVER MCP',
    },
    tagline: {
      en: 'An index that ranks results by similarity, date and source reliability.',
      it: 'Un indice che ordina i risultati per somiglianza, data e affidabilità delle fonti.',
    },
    description: {
      en: 'ChronoWeave considers time and supporting evidence from other sources when scoring documents. Applications can query the index through an MCP server or LangChain.',
      it: 'ChronoWeave tiene conto del tempo e dei riscontri di altre fonti quando assegna un punteggio ai documenti. Le applicazioni possono interrogare l’indice con il server MCP o tramite LangChain.',
    },
    highlights: {
      en: [
        'On 8,000 synthetic items ChronoWeave-LSH scored 0.979 on Trusted@1 and 0.210 on recall@10.',
        'Median query latency was 0.057 ms, a 31.58× speedup over ExactEvidence.',
        'The project also includes optional FAISS backends and an interactive browser demo.',
      ],
      it: [
        'Su 8.000 elementi sintetici ChronoWeave-LSH ha ottenuto Trusted@1 di 0,979 e recall@10 di 0,210.',
        'Latenza mediana di 0,057 ms per ricerca, con un fattore di accelerazione di 31,58× rispetto a ExactEvidence.',
        'Il progetto include anche backend FAISS opzionali e una prova interattiva nel browser.',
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
    position: point(-28, 0, -21),
    model: `${BASE}models/proj_ris.glb`,
    render: `${BASE}renders/render_ris.png`,
    link: 'https://github.com/antofallea/relational-identity-structure',
    short: 'R.I.S. RESEARCH',
    holoSignal: '0.991 F1 · DBLP-ACM',
    cliCmd: 'python -m ris.bench --dataset dblp-acm',
    stats: { stars: 0, forks: 0 },
    signals: {
      en: [
        { kind: 'metric', label: '0.991 F1 · DBLP-ACM' },
        { kind: 'featured', label: 'PAIRWISE TEST' },
        { kind: 'ci', label: 'REPRODUCIBLE SUITE' },
      ],
      it: [
        { kind: 'metric', label: '0,991 F1 · DBLP-ACM' },
        { kind: 'featured', label: 'TEST A COPPIE' },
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
      en: 'A record matching experiment that uses neighboring relationships to identify the same entity.',
      it: 'Un confronto fra record che usa le relazioni con i vicini per riconoscere la stessa entità.',
    },
    description: {
      en: 'R.I.S. investigates whether two records refer to the same entity. The study distinguishes pairwise matching before a merge from grouping records as they arrive.',
      it: 'R.I.S. studia se due record si riferiscono alla stessa entità. La ricerca distingue la scelta di una coppia prima della fusione dal raggruppamento dei record mentre arrivano.',
    },
    highlights: {
      en: [
        'Pairwise F1 before merging on DBLP-ACM was 0.991 for R.I.S. and 0.993 for Jaccard.',
        'A separate Leipzig Affiliations experiment used 2,260 records and 330 reference groups.',
        'The repository includes scripts and raw results. The 3D graph is illustrative.',
      ],
      it: [
        'Nel confronto a coppie DBLP-ACM prima della fusione, F1 è 0,991 per R.I.S. e 0,993 per Jaccard.',
        'Il test separato su Leipzig Affiliations riguarda 2.260 record e 330 gruppi di riferimento.',
        'Il repository raccoglie gli script e i risultati grezzi. Il grafo 3D è illustrativo.',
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
    position: point(28, 0, 22),
    procedural: 'vaultcloud',
    render: `${BASE}renders/render_vaultcloud.png`,
    link: 'https://github.com/antofallea/vaultcloud',
    liveUrl: 'https://antofallea.github.io/vaultcloud/',
    liveLabel: { en: 'PROJECT SITE', it: 'SITO PROGETTO' },
    short: 'VAULTCLOUD VPN',
    holoSignal: 'LINUX · WIREGUARD',
    cliCmd: 'docker pull ghcr.io/antofallea/vaultcloud:v1.0.0',
    release: 'v1.0.0',
    stats: { stars: 0, forks: 0 },
    signals: {
      en: [
        { kind: 'release', label: 'v1.0.0 · GHCR DOCKER' },
        { kind: 'metric', label: '571.6 REQ/S · 30.7 ms p50' },
        { kind: 'ci', label: '500 MIXED REQUESTS' },
      ],
      it: [
        { kind: 'release', label: 'v1.0.0 · DOCKER GHCR' },
        { kind: 'metric', label: '571,6 REQ/S · 30,7 ms p50' },
        { kind: 'ci', label: '500 RICHIESTE MISTE' },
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
      en: 'A personal cloud for managing Linux drives and accessing files remotely with WireGuard.',
      it: 'Un cloud personale per gestire dischi Linux e accedere ai file anche da remoto con WireGuard.',
    },
    description: {
      en: 'VaultCloud detects drives with lsblk and lets you switch the destination drive. The browser and Flutter app support chunked uploads and resuming interrupted transfers.',
      it: 'VaultCloud rileva i dischi con lsblk e permette di cambiare il disco di destinazione. Dal browser o dall’app Flutter si possono caricare file a blocchi e riprendere i trasferimenti interrotti.',
    },
    highlights: {
      en: [
        'The published load test used 500 mixed requests at concurrency 25 with one Linux worker.',
        'In that test the server handled 571.6 requests/s with a median latency of 30.7 ms.',
        'Prometheus and Grafana collect and display server metrics.',
      ],
      it: [
        'Il test di carico pubblicato usa 500 richieste miste con concorrenza 25 e un worker Linux.',
        'Nel test il server ha gestito 571,6 richieste/s con una latenza mediana di 30,7 ms.',
        'Prometheus e Grafana raccolgono e visualizzano le metriche del server.',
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
    position: point(-26, 0, 22),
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
        { kind: 'metric', label: 'KVM/QEMU · UBUNTU' },
        { kind: 'ci', label: 'VM SNAPSHOTS' },
      ],
      it: [
        { kind: 'release', label: 'v1.0.0' },
        { kind: 'metric', label: 'KVM/QEMU · UBUNTU' },
        { kind: 'ci', label: 'SNAPSHOT DELLA VM' },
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
      en: 'An Ubuntu workstation with a GNOME desktop and a virtual lab machine.',
      it: 'Una postazione Ubuntu con desktop GNOME e una macchina virtuale per il laboratorio.',
    },
    description: {
      en: 'CyberDeck separates the Ubuntu desktop configuration from the state of a Kali Linux virtual machine. The scene lets you compare two example configurations on the same model.',
      it: 'CyberDeck distingue la configurazione del desktop Ubuntu dallo stato della macchina virtuale Kali Linux. La scena permette di confrontare due configurazioni di esempio sullo stesso modello.',
    },
    highlights: {
      en: [
        'KVM, QEMU and libvirt manage the virtual machine.',
        'Restoring the desktop leaves the virtual disk unchanged. The virtual machine has its own snapshots.',
        'The demonstration changes only the 3D model.',
      ],
      it: [
        'KVM, QEMU e libvirt gestiscono la macchina virtuale.',
        'Il ripristino del desktop lascia invariato il disco della macchina virtuale, che ha i propri snapshot.',
        'La dimostrazione modifica solo il modello 3D.',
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
    position: point(14, 0, 14),
    model: `${BASE}models/proj_portfolio_world.glb`,
    render: `${BASE}renders/render_portfolio_world.png`,
    link: 'https://github.com/antofallea/antonio-fallea-portfolio',
    liveUrl: 'https://antoniofallea.pages.dev',
    liveLabel: { en: 'LIVE 3D CITADEL', it: 'CITADEL 3D LIVE' },
    short: 'ROOT_CITADEL 3D',
    holoSignal: 'WEBGL2 · THREE.JS · GLSL',
    cliCmd: 'npm run dev',
    stats: { stars: 0, forks: 0 },
    signals: {
      en: [
        { kind: 'release', label: 'WEBGL2' },
        { kind: 'metric', label: '7 WORLDS · 28 CHAPTERS' },
        { kind: 'featured', label: 'NETRUNNER VISION + SHELL' },
      ],
      it: [
        { kind: 'release', label: 'WEBGL2' },
        { kind: 'metric', label: '7 MONDI · 28 CAPITOLI' },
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
      en: 'The portfolio you are exploring, from city geometry to light on wet streets.',
      it: 'Il portfolio che stai esplorando, dalla geometria della città alla luce sulla strada bagnata.',
    },
    description: {
      en: 'Seven monuments on one square lead to seven 3D demonstrations. The city and its worlds share a WebGL2 renderer and each scene loads on demand.',
      it: 'Sette monumenti nella stessa piazza portano a sette dimostrazioni 3D. La città e i mondi condividono il renderer WebGL2 e ogni scena viene caricata quando serve.',
    },
    highlights: {
      en: [
        'The catalogue, profile and CV are available even without WebGL.',
        'Materials and GLSL shaders shape the rain and reflections on wet asphalt.',
        'Each world has four chapters with guided views, pause and free exploration.',
      ],
      it: [
        'Il catalogo, il profilo e il CV sono disponibili anche senza WebGL.',
        'I materiali e gli shader GLSL danno forma alla pioggia e ai riflessi sull’asfalto.',
        'Ogni mondo ha quattro capitoli con regia guidata, pausa ed esplorazione libera.',
      ],
    },
    tags: ['Three.js', 'GLSL', 'Blender 4.5 PBR', 'Vite', 'Web Audio API'],
  },
];

// ============================================================================
// HIDDEN ACADEMIC & LEGACY VAULT (University Coursework & Earlier Repos)
// Intentionally kept out of the main 7 pinned showcase; accessible via the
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

// Keep backwards-compatible export name pointing to the 7 pinned flagships
export const PROJECTS = PINNED_PROJECTS;
export const ALL_PROJECTS = [...PINNED_PROJECTS, ...ARCHIVE_PROJECTS];
export const PROJECTS_BY_ID = Object.fromEntries(ALL_PROJECTS.map((p) => [p.id, p]));

export const INFO_PLACE = {
  id: 'info',
  short: 'WHOAMI // ANTONIO',
  color: 0xf59e0b,
  colorHex: '#f59e0b',
  position: point(-13.5, 0, -13.5),
  model: `${BASE}models/info_pavilion.glb`,
};

// Hidden in-world secluded academic archive terminal tucked in the NW outer perimeter
export const ARCHIVE_VAULT_PLACE = {
  id: 'archive_vault',
  short: '/VAR/ARCHIVE/UNITO',
  color: 0x94a3b8,
  colorHex: '#94a3b8',
  position: point(-36, 0, -35),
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
    introEyebrow: 'Full-stack developer',
    introTitleA: 'ANTONIO FALLEA',
    introTitleEm: 'ROOT_CITADEL',
    introLead: 'I build open-source systems for AI, research and cloud computing.',
    introCta: 'Enter the city',
    introDirectory: 'View projects',
    introHint: 'WASD MOVE · SHIFT SPRINT · T SHELL · V VISION · CLICK MONUMENT · E INSPECT',
    locationLabel: 'SECTOR',
    missionLabel: 'GUIDE',
    projectsBtn: 'PROJECTS',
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
    foundLabel: 'WORLDS VISITED',
    controlsMove: 'MOVE',
    controlsSprint: 'SPRINT',
    controlsExplore: 'INSPECT',
    controlsOrbit: 'DRAG ORBIT',
    controlsClick: 'CLICK NODE',
    promptAction: 'INSPECT',
    defaultMission: 'Choose a monument or open the map',
    allExploredMission: 'You visited all seven worlds',
    baseCamp: 'SEC-00 // ROOT CITADEL',
    openWorld: 'CITADEL PERIMETER',
    welcomeToast: 'Welcome to ROOT_CITADEL',
    discoveredToast: (name) => `Visited · ${name}`,
    warpedToast: (name) => `Warped to ${name}`,
    keyHighlights: 'PROJECT DETAILS & RESULTS',
    techStack: 'TECHNOLOGIES',
    viewRepo: 'GITHUB REPOSITORY',
    warpBtn: 'WARP TO NODE',
    directoryEyebrow: 'GITHUB // @ANTOFALLEA',
    directoryTitle: 'Selected projects',
    directorySub: 'Read a project brief or explore its 3D world.',
    filterAll: 'ALL (7)',
    filterAi: 'AI & RESEARCH (4)',
    filterInfra: 'CLOUD & SYSTEMS (2)',
    filterWebgl: '3D & WEBGL (1)',
    exploredBadge: 'VISITED',
    inspectCard: 'ENTER 3D WORLD',
    warpCard: 'WARP',
    archiveToggleLabel: 'Open archive (6)',
    archiveToggleOpenLabel: 'Close archive',
    archiveBadge: 'UNITO · ARCHIVE',
    archiveHeaderSub: 'University coursework and earlier projects',
    archiveOpenRepo: 'REPO',
    archiveDossier: 'DETAILS',
    archiveFooterLink: '/var/archive',
    vaultToast: 'Accessed restricted vault: /var/archive/unito',
    profileEyebrow: 'PROFILE // TURIN, ITALY',
    profileBio:
      'Computer Science undergraduate & OS Teaching Assistant (University of Turin) and Full-Stack Developer (StudioQuattroLab) combining Linux systems fundamentals with budget-aware AI inference, auditable RAG retrieval, self-hosted cloud infrastructure, offensive security, and interactive 3D WebGL.',
    profileRoleLabel: 'FOCUS',
    profileRoleVal: 'CS STUDENT · OS TA (UNITO) · SYSTEMS & AI',
    profileBaseLabel: 'LOCATION',
    profileBaseVal: 'TURIN, ITALY',
    profileReposLabel: 'PROJECTS',
    profileReposVal: '7 FEATURED · 6 ARCHIVED',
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
    clickMinimapHint: 'Select a signal to travel',
    forksLabel: 'FORKS',
    starsLabel: 'STARS',
    communityProofLabel: 'COMMUNITY',
    viewForks: 'VIEW FORKS',
    viewPr: 'VIEW PULL REQUEST',
  },
  it: {
    subtitle: 'SISTEMI · INFERENZA AI · CLOUD & OFFSEC · 3D WEB',
    introEyebrow: 'Sviluppatore full stack',
    introTitleA: 'ANTONIO FALLEA',
    introTitleEm: 'ROOT_CITADEL',
    introLead: 'Progetto sistemi open source per l’intelligenza artificiale, la ricerca e il cloud.',
    introCta: 'Entra in città',
    introDirectory: 'Vedi progetti',
    introHint: 'WASD MUOVI · SHIFT CORRI · T SHELL · V VISION · CLICCA NODO · E ISPEZIONA',
    locationLabel: 'SETTORE',
    missionLabel: 'GUIDA',
    projectsBtn: 'PROGETTI',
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
    foundLabel: 'MONDI VISITATI',
    controlsMove: 'MUOVI',
    controlsSprint: 'CORRI',
    controlsExplore: 'ISPEZIONA',
    controlsOrbit: 'TRASCINA CAMERA',
    controlsClick: 'CLICCA NODO',
    promptAction: 'ISPEZIONA',
    defaultMission: 'Scegli un monumento o apri la mappa',
    allExploredMission: 'Hai visitato tutti e sette i mondi',
    baseCamp: 'SEC-00 // ROOT CITADEL',
    openWorld: 'PERIMETRO CITADEL',
    welcomeToast: 'Benvenuto a ROOT_CITADEL',
    discoveredToast: (name) => `Visitato · ${name}`,
    warpedToast: (name) => `Teletrasportato a ${name}`,
    keyHighlights: 'DETTAGLI E RISULTATI',
    techStack: 'TECNOLOGIE',
    viewRepo: 'REPOSITORY GITHUB',
    warpBtn: 'VAI AL NODO',
    directoryEyebrow: 'GITHUB // @ANTOFALLEA',
    directoryTitle: 'Progetti in evidenza',
    directorySub: 'Apri la scheda di un progetto o esplora il suo mondo 3D.',
    filterAll: 'TUTTI (7)',
    filterAi: 'AI E RICERCA (4)',
    filterInfra: 'CLOUD E SISTEMI (2)',
    filterWebgl: '3D & WEBGL (1)',
    exploredBadge: 'VISITATO',
    inspectCard: 'ENTRA NEL MONDO 3D',
    warpCard: 'VAI QUI',
    archiveToggleLabel: 'Apri archivio (6)',
    archiveToggleOpenLabel: 'Chiudi archivio',
    archiveBadge: 'UNITO · ARCHIVIO',
    archiveHeaderSub: 'Progetti universitari e lavori precedenti',
    archiveOpenRepo: 'REPO',
    archiveDossier: 'DETTAGLI',
    archiveFooterLink: '/var/archive',
    vaultToast: 'Accesso archivio riservato: /var/archive/unito',
    profileEyebrow: 'PROFILO // TORINO, ITALIA',
    profileBio:
      'Studente di Informatica e Tutor di Sistemi Operativi (Università di Torino), Full-Stack Developer (StudioQuattroLab): dalle basi Linux/C e architettura digitale fino a routing AI budget-aware, retrieval RAG verificabile, cloud self-hosted, sicurezza offensiva e grafica 3D WebGL.',
    profileRoleLabel: 'RUOLO',
    profileRoleVal: 'CS STUDENT · TUTOR SO (UNITO) · SISTEMI & AI',
    profileBaseLabel: 'SEDE',
    profileBaseVal: 'TORINO, ITALIA',
    profileReposLabel: 'PROGETTI',
    profileReposVal: '7 IN EVIDENZA · 6 IN ARCHIVIO',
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
    clickMinimapHint: 'Seleziona un segnale per spostarti',
    forksLabel: 'FORK',
    starsLabel: 'STELLE',
    communityProofLabel: 'COMMUNITY',
    viewForks: 'VEDI FORK',
    viewPr: 'VEDI PULL REQUEST',
  },
};

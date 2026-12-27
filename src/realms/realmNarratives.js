// Bilingual 4-chapter cinematic narratives & camera keyframes for all 7 Dedicated 3D Realms

export const REALM_META = {
  meridian: {
    id: 'meridian',
    accentHex: '#00ff66',
    secondaryHex: '#f59e0b',
    subtitle: {
      en: 'THE FORMAL CATHEDRAL · 12-ENGINE SYMBOLIC & LEAN 4 KERNEL',
      it: 'LA CATTEDRALE FORMALE · KERNEL SIMBOLICO A 12 MOTORI & LEAN 4',
    },
    chapters: [
      {
        short: { en: '12-Engine Core', it: 'Architettura 12-Engine' },
        title: { en: '12-Engine Symbolic Architecture', it: 'Architettura a 12 Motori Esatti' },
        body: {
          en: 'Twelve zero-dependency exact mathematical engines — from ROBDD possible worlds (RIFT) and branchable SQLite journals (STRATA) to Pearl causal do() control (PRISM) and S5 epistemic logic (VIGIL) — orbit the refractive Lean 4 formal kernel.',
          it: 'Dodici motori matematici esatti zero-dipendenze — dai mondi possibili ROBDD (RIFT) e journal SQLite reversibili (STRATA) al controllo causale do() di Pearl (PRISM) e logica epistemica S5 (VIGIL) — orbitano attorno al nucleo formale Lean 4.',
        },
        metricLabel: { en: 'EXACT ENGINES ONLINE', it: 'MOTORI ESATTI ATTIVI' },
        metricValue: (p) => `${Math.min(12, Math.max(1, Math.round(p * 12)))} / 12`,
      },
      {
        short: { en: 'MCTS & 6,009× SAT', it: 'MCTS & 6.009× SAT' },
        title: { en: 'Best-First / MCTS Prover & 6,009× SAT', it: 'Prover MCTS (PUCT) & 6.009× 3-SAT' },
        body: {
          en: 'A live Best-First & MCTS (PUCT) proof tree expands in real time: suboptimal branches are pruned via transposition tables and STRATA rollbacks while the verified Williams clause-branching 3-SAT path blazes at 6,009× speedup over 2¹⁸ brute force.',
          it: 'Un albero di ricerca Best-First & MCTS (PUCT) si ramifica in tempo reale: i rami non ottimali vengono potati tramite transposition table e rollback STRATA mentre il solver Williams 3-SAT verificato accelera di 6.009× sul brute force 2¹⁸.',
        },
        metricLabel: { en: 'WILLIAMS 3-SAT SPEEDUP', it: 'SPEEDUP WILLIAMS 3-SAT' },
        metricValue: (p) => `${Math.round(6009 * Math.min(1, p * 1.15)).toLocaleString()}×`,
      },
      {
        short: { en: '92 Lean 4 Proofs', it: '92 Prove Lean 4' },
        title: { en: '92 Kernel-Verified Lean 4 Proofs (0 sorry)', it: '92 Teoremi Certificati Lean 4 (0 sorry)' },
        body: {
          en: 'Ninety-two crystalline theorem nodes lock into a geodesic proof lattice spanning 11 Lean 4.16.0 complexity modules — Ben-Sasson–Wigderson Thm 3.3, Cook–Levin, PARITY 2^(n-1) bounds & BGS/RR/AW barriers — audited via #print axioms with zero sorry.',
          it: 'Novantadue nodi cristallini si bloccano in un reticolo geodetico su 11 moduli Lean 4.16.0 — Ben-Sasson–Wigderson Thm 3.3, Cook–Levin, lower bound PARITY 2^(n-1) e barriere BGS/RR/AW — auditati via #print axioms con zero sorry.',
        },
        metricLabel: { en: 'LEAN 4 KERNEL AUDIT', it: 'AUDIT KERNEL LEAN 4' },
        metricValue: (p) => `${Math.min(92, Math.round(p * 92))} / 92 VERIFIED`,
      },
      {
        short: { en: '17-Tool MCP', it: '17 Tool MCP' },
        title: { en: '17-Tool Stdio MCP & TensorBlock Index', it: 'Server MCP a 17 Tool & Indice TensorBlock' },
        body: {
          en: 'Seventeen orbital MCP transponders expose formal verification, MCTS proof synthesis, causal reasoning, and live ChronoWeave/RIS/NEXUS bridges over stdio — indexed 4× across TensorBlock MCP Index, abordage & Sagargupta16 with green CI (Py 3.11–3.14).',
          it: 'Diciassette nodi MCP orbitali espongono verifica formale, sintesi prove MCTS, ragionamento causale e bridge live ChronoWeave/RIS/NEXUS su stdio — indicizzato 4× su TensorBlock MCP Index, abordage e Sagargupta16 con CI verde (Py 3.11–3.14).',
        },
        metricLabel: { en: 'INDEXED MCP TOOLS', it: 'TOOL MCP INDICIZZATI' },
        metricValue: () => '17 TOOLS · 4× INDEXED',
      },
    ],
  },

  nexus: {
    id: 'nexus',
    accentHex: '#38bdf8',
    secondaryHex: '#22d3aa',
    subtitle: {
      en: 'THE PHOTONIC COALESCENCE CHAMBER · BUDGET-AWARE AI GATEWAY',
      it: 'LA CAMERA DI COALESCENZA FOTONICA · GATEWAY AI BUDGET-AWARE',
    },
    chapters: [
      {
        short: { en: 'Request Storm', it: 'Tempesta Richieste' },
        title: { en: '256-Prompt Concurrent Request Storm', it: 'Tempesta di 256 Richieste Concorrenti' },
        body: {
          en: 'Turbulent concurrent inference traffic converges onto the NEXUS /v1/plan preflight aperture. Before spending a single token, the constrained router scores cost, latency, quality, and locality with hard infeasibility rejections.',
          it: 'Un flusso turbolento di 256 richieste concorrenti converge verso il preflight /v1/plan di NEXUS. Prima di spendere un solo token, il router vincolato valuta costo, latenza, qualità e località con rifiuti espliciti.',
        },
        metricLabel: { en: 'CONCURRENT INGRESS', it: 'INGRESSO CONCORRENTE' },
        metricValue: (p) => `${Math.max(16, Math.round(p * 256))} REQ / BURST`,
      },
      {
        short: { en: '256 → 16 GPU', it: 'Coalescing 256→16' },
        title: { en: 'In-Flight GPU Burst Coalescing (256 → 16)', it: 'Coalescing GPU In-Flight (256 → 16)' },
        body: {
          en: 'Inside the central photonic prism, 256 turbulent HTTP streams physically condense into 16 razor-sharp synchronized laser lanes targeting the FORGE local PyTorch GPU racks — verified on RTX 4050 with KV-cache & CUDA prechecks.',
          it: 'Nel prisma fotonico centrale, 256 flussi HTTP turbolenti si fondono fisicamente in 16 corsie laser sincronizzate verso i banchi GPU PyTorch FORGE — validato su RTX 4050 con stima KV-cache e precheck CUDA.',
        },
        metricLabel: { en: 'GPU CALL COMPRESSION', it: 'COMPRESSIONE CHIAMATE GPU' },
        metricValue: (p) => `${Math.round(256 - p * 240)} → 16 GPU CALLS`,
      },
      {
        short: { en: '−59.8% Tokens', it: 'Pruning −59.8%' },
        title: { en: 'Budget-Aware Token Pruning (−59.8% CPU)', it: 'Pruning Token Budget-Aware (−59,8% CPU)' },
        body: {
          en: 'Redundant context tokens are deflected and dissolved in amber dispersion while ChronoWeave CORTEX packs only high-signal evidence — cutting CPU token spend by 59.8% (3,909 vs 9,712) and GPU tokens from 77,869 to 31,313.',
          it: 'I token ridondanti vengono deviati e dissolti in dispersione ambra mentre ChronoWeave CORTEX impacchetta solo evidenze ad alto segnale — riducendo i token del 59,8% su CPU (3.909 vs 9.712) e da 77.869 a 31.313 su GPU.',
        },
        metricLabel: { en: 'VERIFIED TOKEN SAVING', it: 'RISPARMIO TOKEN VERIFICATO' },
        metricValue: (p) => `−${(59.8 * Math.min(1, p * 1.1)).toFixed(1)}% TOKENS`,
      },
      {
        short: { en: 'Rust/C++ FFI', it: 'Core FFI v1.0' },
        title: { en: 'Python + Optional Rust/C++17 FFI (v1.0.0-rc.2)', it: 'Bridge Python + FFI Rust/C++17 (v1.0.0-rc.2)' },
        body: {
          en: 'Exploded view of the production gateway layers: FastAPI control plane, native Rust/C++17 FFI micro-kernels, gRPC + stdio MCP adapters, React console, Prometheus/Grafana telemetry, and Kubernetes (kind) HTTPS acceptance CI.',
          it: 'Vista esplosa dei layer di produzione: control plane FastAPI, micro-kernel nativi FFI in Rust/C++17, adapter gRPC + MCP stdio, console React, stack Prometheus/Grafana e CI di accettazione HTTPS su Kubernetes (kind).',
        },
        metricLabel: { en: 'RELEASE & SURFACE', it: 'RELEASE & STACK' },
        metricValue: () => 'v1.0.0-rc.2 · K8S CI',
      },
    ],
  },

  chronoweave: {
    id: 'chronoweave',
    accentHex: '#22d3aa',
    secondaryHex: '#f59e0b',
    subtitle: {
      en: 'THE TEMPORAL HELIX · EVIDENCE & VECTOR MEMORY ENGINE',
      it: 'L’ELICA TEMPORALE · INDICE VETTORIALE & MEMORIA EVIDENZE',
    },
    chapters: [
      {
        short: { en: 'Temporal Strata', it: 'Strati Temporali' },
        title: { en: 'Chronological Temporal-Bin Vector Strata', it: 'Strati Vettoriali a Bin Temporali' },
        body: {
          en: 'Instead of brittle post-filters, ChronoWeave embeds time directly into a rising double-helix geometry: translucent glass shards and vector constellations occupy monotonic temporal bins backed by a durable fsync JSONL WAL.',
          it: 'Anziché filtri post-hoc fragili, ChronoWeave integra il tempo nella geometria di una doppia elica: frammenti di vetro e costellazioni vettoriali occupano bin temporali monotonici con WAL JSONL fsync durevole.',
        },
        metricLabel: { en: 'BENCHMARK CORPUS', it: 'CORPUS BENCHMARK' },
        metricValue: (p) => `N = ${Math.round(8000 * Math.min(1, p * 1.1)).toLocaleString()} VECTORS`,
      },
      {
        short: { en: '0.979 Trusted@1', it: 'Evidenze 0.979' },
        title: { en: 'Evidence & Provenance Weaving (0.979 Trusted@1)', it: 'Tessitura Evidenze & Provenance (0.979 Trusted@1)' },
        body: {
          en: 'Silky teal and amber filaments weave Bayesian source reliability and multi-document corroboration across verified nodes while stale or contradicted claims fade out — achieving 0.979 Trusted@1 precision.',
          it: 'Filamenti serici teal e ambra intrecciano affidabilità bayesiana della fonte e corroborazione tra documenti verificati, attenuando nodi obsoleti o contraddetti fino a 0.979 Trusted@1.',
        },
        metricLabel: { en: 'TRUSTED@1 ACCURACY', it: 'PRECISIONE TRUSTED@1' },
        metricValue: (p) => `${(0.979 * Math.min(1, 0.35 + p * 0.7)).toFixed(3)} TRUSTED@1`,
      },
      {
        short: { en: '0.057ms Query', it: 'Retrieval 0.057ms' },
        title: { en: 'Sub-Millisecond Retrieval (0.057ms p50 · 31.6×)', it: 'Retrieval Sub-Millisecondo (0.057ms p50 · 31,6×)' },
        body: {
          en: 'A luminous query pulse sweeps up the temporal helix in slow motion, firing native temporal-bin LSH and FAISS IndexFlatIP/HNSW to lock onto the exact evidence neighborhood in 0.057ms p50 (31.6× faster than linear scan).',
          it: 'Un impulso di query risale l’elica temporale al rallentatore, attivando LSH temporale nativo e backend FAISS IndexFlatIP/HNSW per agganciare il vicinato esatto in 0,057 ms p50 (31,6× più veloce della scansione lineare).',
        },
        metricLabel: { en: 'P50 QUERY LATENCY', it: 'LATENZA QUERY P50' },
        metricValue: () => '0.057ms · 31.6×',
      },
      {
        short: { en: 'Awesome-MCP', it: 'Ecosistema MCP' },
        title: { en: 'Merged in Awesome-MCP & Active Fork', it: 'Mergiato in Awesome-MCP & Fork Attivo' },
        body: {
          en: 'Zero-core-dependency chronoweave-mcp stdio server, LangChain retriever, interactive web playground, Glama manifest & CITATION.cff — forked by community and officially merged into TensorBlock/awesome-mcp-servers (#10868).',
          it: 'Server MCP stdio zero-dipendenze (chronoweave-mcp), retriever LangChain, playground web live, manifest Glama e CITATION.cff — forkato dalla community e mergiato in TensorBlock/awesome-mcp-servers (#10868).',
        },
        metricLabel: { en: 'COMMUNITY SIGNAL', it: 'SEGNALE COMMUNITY' },
        metricValue: () => 'AWESOME-MCP #10868',
      },
    ],
  },

  ris: {
    id: 'ris',
    accentHex: '#38bdf8',
    secondaryHex: '#f59e0b',
    subtitle: {
      en: 'THE IDENTITY OBSERVATORY · 0.991 F1 ENTITY RESOLUTION',
      it: 'L’OSSERVATORIO DELLE IDENTITÀ · 0.991 F1 ENTITY RESOLUTION',
    },
    chapters: [
      {
        short: { en: 'DBLP vs ACM', it: 'Entità Frammentate' },
        title: { en: 'Fragmented Bibliographic Constellations', it: 'Costellazioni Bibliografiche Frammentate' },
        body: {
          en: 'Two noisy scientific corpora — DBLP (sky blue) and ACM (warm amber) — float unaligned in relational space alongside Abt-Buy, Amazon-Google, and 2,260 streaming Leipzig Affiliations records.',
          it: 'Due dataset scientifici rumorosi — DBLP (blu cielo) e ACM (ambra) — fluttuano disallineati nello spazio relazionale insieme ai benchmark Abt-Buy, Amazon-Google e 2.260 record streaming Leipzig Affiliations.',
        },
        metricLabel: { en: 'UNRESOLVED RECORDS', it: 'RECORD DISALLINEATI' },
        metricValue: () => 'DBLP ↔ ACM · 2,260+',
      },
      {
        short: { en: 'Rel. Signatures', it: 'Struttura Relazionale' },
        title: { en: 'Relational Identity Signature Arcs', it: 'Archi di Firma Identitaria Relazionale' },
        body: {
          en: 'Instead of relying solely on brittle string edit distance, RIS computes structural neighborhood signatures across co-authors, venues, and citation links — illuminating high-confidence relational bridges between constellations.',
          it: 'Invece di affidarsi solo a distanze lessicali fragili, RIS calcola firme strutturali su co-autori, venue e grafi relazionali — accendendo ponti strutturali ad alta confidenza tra le due costellazioni.',
        },
        metricLabel: { en: 'GRAPH BRIDGES LOCKED', it: 'PONTI RELAZIONALI' },
        metricValue: (p) => `${Math.round(p * 330)} GOLD CLUSTERS`,
      },
      {
        short: { en: '0.991 F1 Fusion', it: 'Fusione 0.991 F1' },
        title: { en: 'Unified Identity Fusion (0.991 F1 DBLP-ACM)', it: 'Fusione Identità Unificate (0.991 F1 DBLP-ACM)' },
        body: {
          en: 'Matched DBLP and ACM pairs physically converge at center stage and coalesce into golden-emerald Unified Identity Nodes encircled by crisp confidence rings — hitting 0.991 F1 on canonical DBLP-ACM.',
          it: 'Le coppie DBLP e ACM corrispondenti convergono fisicamente al centro e si fondono in Nodi Identità Unificati oro-smeraldo circondati da anelli di confidenza — raggiungendo 0.991 F1 su DBLP-ACM.',
        },
        metricLabel: { en: 'DBLP-ACM SCORE', it: 'PUNTEGGIO DBLP-ACM' },
        metricValue: (p) => `${(0.991 * Math.min(1, 0.35 + p * 0.7)).toFixed(3)} F1`,
      },
      {
        short: { en: 'Audited Paper', it: 'Paper Auditato' },
        title: { en: 'Audited Scientific Paper & Reproducible Suite', it: 'Paper Scientifico Auditato & Suite Riproducibile' },
        body: {
          en: 'Built with uncompromising scientific integrity: runnable experiment harnesses, checked-in raw JSON artifacts, and transparent withdrawal of non-reproducible earlier hypotheses.',
          it: 'Costruito con assoluto rigore scientifico: harness eseguibili, output JSON grezzi tracciati nel repository e audit trasparente anche sui risultati negativi.',
        },
        metricLabel: { en: 'REPRODUCIBILITY', it: 'RIPRODUCIBILITÀ' },
        metricValue: () => '100% RAW ARTIFACTS',
      },
    ],
  },

  vaultcloud: {
    id: 'vaultcloud',
    accentHex: '#38bdf8',
    secondaryHex: '#00ff66',
    subtitle: {
      en: 'THE CRYPTOGRAPHIC VAULT & WIREGUARD MESH · 571 REQ/S',
      it: 'IL CAVEAU CRITTOGRAFICO & RETE WIREGUARD · 571 REQ/S',
    },
    chapters: [
      {
        short: { en: 'Docker & lsblk', it: 'Self-Hosted GHCR' },
        title: { en: 'Sovereign Vault, Live lsblk & GHCR Docker', it: 'Caveau Self-Hosted, lsblk Live & Docker GHCR' },
        body: {
          en: 'Modular armored titanium rings and live Linux lsblk storage platters lock around the FastAPI + SQLite WAL core with Argon2id/JWT auth, hot disk switching, atomic file migration, and prebuilt GHCR containers.',
          it: 'Anelli modulari in titanio e dischi Linux rilevati live via lsblk orbitano attorno al nucleo FastAPI + SQLite WAL con Argon2id/JWT, switch a caldo, migrazione atomica e container Docker GHCR.',
        },
        metricLabel: { en: 'STORAGE ENGINE', it: 'MOTORE STORAGE' },
        metricValue: () => 'LSBLK HOT-MIGRATE',
      },
      {
        short: { en: 'WireGuard VPN', it: 'Tunnel WireGuard' },
        title: { en: 'Encrypted WireGuard X25519 Optical Tunnels', it: 'Tunnel Ottici Criptati WireGuard X25519' },
        body: {
          en: 'End-to-end X25519 encrypted packets encapsulated in emerald-cyan shields race through translucent WireGuard conduits linking the sovereign server directly to native Flutter Android/iOS and Mobile PWA clients via instant QR provisioning.',
          it: 'Pacchetti criptati X25519 racchiusi in scudi smeraldo-ciano attraversano i condotti WireGuard collegando il server ai client nativi Flutter Android/iOS e Mobile PWA con provisioning QR istantaneo.',
        },
        metricLabel: { en: 'VPN CRYPTOGRAPHY', it: 'CRITTOGRAFIA VPN' },
        metricValue: () => 'X25519 · QR PEERS',
      },
      {
        short: { en: '571 req/s · 30ms', it: 'Benchmark 571 req/s' },
        title: { en: 'High-Throughput Telemetry (571 req/s · 30.7ms p50)', it: 'Benchmark & Affidabilità (571 req/s · 30,7ms p50)' },
        body: {
          en: 'Sustained traffic pulses flow smoothly across every encrypted lane with zero congestion: chunked resumable uploads, HTTP 206 video streaming, EXIF thumbnails, and Prometheus/Grafana observability validated by pytest CI.',
          it: 'Onde di traffico ad alta frequenza scorrono senza congestione su tutti i condotti: upload resumable a blocchi, streaming HTTP 206, miniature EXIF e telemetria Prometheus/Grafana validata da pytest CI.',
        },
        metricLabel: { en: 'MEASURED THROUGHPUT', it: 'THROUGHPUT MISURATO' },
        metricValue: (p) => `${Math.round(571 * Math.min(1, p * 1.15))} REQ/S · 30.7ms`,
      },
      {
        short: { en: 'Python / Flutter', it: 'Stack v1.0.0' },
        title: { en: 'Full-Stack Sovereign Infrastructure (v1.0.0)', it: 'Infrastruttura Sovrana Completa (v1.0.0)' },
        body: {
          en: 'A complete personal cloud ecosystem uniting Python FastAPI backend, native Flutter client, installable PWA, automated WireGuard scripts, and one-command Docker deployment.',
          it: 'Ecosistema cloud personale completo che unisce backend Python FastAPI, app nativa Flutter, PWA installabile, script WireGuard automatizzati e deploy Docker immediato.',
        },
        metricLabel: { en: 'RELEASE STATUS', it: 'STATO RELEASE' },
        metricValue: () => 'v1.0.0 · PYTEST GREEN',
      },
    ],
  },

  cyberdeck: {
    id: 'cyberdeck',
    accentHex: '#a855f7',
    secondaryHex: '#f59e0b',
    subtitle: {
      en: 'THE KVM CONTAINMENT BAY · 10.66.66.0/24 & CLEAN ROLLBACK',
      it: 'LA CAMERA DI CONTENIMENTO KVM · 10.66.66.0/24 & ROLLBACK',
    },
    chapters: [
      {
        short: { en: 'KVM Isolation', it: 'Isolamento KVM' },
        title: { en: 'Hardware Hypervisor Containment (10.66.66.0/24)', it: 'Isolamento Hypervisor KVM/QEMU (10.66.66.0/24)' },
        body: {
          en: 'A dark bare-metal Ubuntu host supports a suspended translucent containment cube enforcing strict KVM/QEMU/libvirt isolation on the dedicated 10.66.66.0/24 pentest-lab subnet with virtiofs shared folders.',
          it: 'La base host bare-metal Ubuntu sostiene un cubo olografico di contenimento KVM/QEMU/libvirt che isola totalmente la subnet dedicata 10.66.66.0/24 con condivisione controllata virtiofs.',
        },
        metricLabel: { en: 'ISOLATED LAB SUBNET', it: 'SUBNET LAB ISOLATA' },
        metricValue: () => '10.66.66.0/24 · KVM',
      },
      {
        short: { en: 'OffSec Sandbox', it: 'Simulazione OffSec' },
        title: { en: 'Contained Offensive-Security Simulation', it: 'Simulazione OffSec in Sandbox Protetta' },
        body: {
          en: 'Tactical recon probes and packet arcs fire between the automated Kali Linux VM and isolated target lab nodes — bouncing cleanly off the violet hypervisor containment shield with zero host leakage.',
          it: 'Sonde di ricognizione e archi tattici rimbalzano tra la VM Kali Linux automatizzata e i target di laboratorio in totale sicurezza dentro lo scudo viola dell’hypervisor, con zero fuoriuscita sull’host.',
        },
        metricLabel: { en: 'HYPERVISOR SHIELD', it: 'SCUDO HYPERVISOR' },
        metricValue: () => 'KALI SPICE · 0 LEAK',
      },
      {
        short: { en: 'Clean Rollback', it: 'Rollback Rewind' },
        title: { en: 'Instant Clean Rollback (Time-Rewind Reset)', it: 'Clean Rollback Istantaneo (Effetto Rewind)' },
        body: {
          en: 'Watch compromised amber lab nodes fracture into wireframe particles and visually rewind time back into their pristine emerald-certified baseline — powered by deterministic make install / make uninstall and cyberdeck-ctl doctor.',
          it: 'I nodi di laboratorio compromessi in ambra si dissolvono in wireframe e riavvolgono visivamente il tempo tornando istantaneamente allo stato certificato smeraldo grazie a make uninstall e cyberdeck-ctl doctor.',
        },
        metricLabel: { en: 'ROLLBACK INTEGRITY', it: 'INTEGRITÀ ROLLBACK' },
        metricValue: (p) => (p < 0.45 ? 'SANDBOX DIRTY' : p < 0.72 ? 'REWINDING STATE...' : 'CLEAN CERTIFIED ✓'),
      },
      {
        short: { en: 'CLI & GNOME 50', it: 'Automazione & CI' },
        title: { en: 'cyberdeck-ctl, 3D Matrix Engine v3 & GNOME 50 HUD', it: 'cyberdeck-ctl, Engine 3D Matrix v3 & HUD GNOME 50' },
        body: {
          en: 'Reproducible Bash/Python provisioning combining flock-safe SPICE launcher, multi-monitor GTK4/Cairo 3D Matrix live wallpaper engine, GNOME Shell 50 ESM telemetry HUD, and GitHub Actions CI validation.',
          it: 'Provisioning Bash/Python riproducibile con launcher SPICE flock-safe, engine live wallpaper 3D Matrix GTK4/Cairo multi-monitor, estensione GNOME Shell 50 ESM e validazione GitHub Actions CI.',
        },
        metricLabel: { en: 'WORKSTATION SUITE', it: 'SUITE WORKSTATION' },
        metricValue: () => 'v1.0.0 · GNOME 50 CI',
      },
    ],
  },

  portfolio3d: {
    id: 'portfolio3d',
    accentHex: '#00ff66',
    secondaryHex: '#00f5d4',
    subtitle: {
      en: 'THE WEBGL2 ENGINE ROOM · LIVE X-RAY CITADEL DIORAMA',
      it: 'LA SALA MACCHINE WEBGL2 · DIORAMA X-RAY INTERATTIVO',
    },
    chapters: [
      {
        short: { en: 'Clay & Wireframe', it: 'Geometria & Wire' },
        title: { en: 'Geometry, Instancing & Clay/Wireframe Pass', it: 'Geometria, Instancing & Clay/Wireframe' },
        body: {
          en: 'A live holographic scale diorama of ROOT_CITADEL revolves inside the engine room — exposing clean Blender 4.5 PBR topology, InstancedMesh batching for bollards/lamps/rain, and crisp architectural wireframe passes.',
          it: 'Una miniatura olografica rotante dell’intera cittadella ROOT_CITADEL gira nella sala macchine, mostrando topologia Blender 4.5, batching InstancedMesh per lampioni/dissuasori/pioggia e wireframe architettonico.',
        },
        metricLabel: { en: 'RENDER PIPELINE', it: 'PIPELINE RENDER' },
        metricValue: () => 'WEBGL2 · 4× MSAA',
      },
      {
        short: { en: 'PBR & Puddles', it: 'Shader PBR & Pioggia' },
        title: { en: 'Vertical Shader Sweep: PBR, Wet Puddles & Reflections', it: 'Scansione Shader: PBR, Pozzanghere & Riflessi' },
        body: {
          en: 'A vertical light-scanner glides across the diorama, progressively igniting world-space fBm puddle roughness (0.68 vs 0.03), Schlick Fresnel monument reflections, dynamic raindrop ripples, and glowing floor conduits.',
          it: 'Un piano di scansione verticale attraversa il diorama accendendo progressivamente roughness fBm delle pozzanghere (0.68 vs 0.03), riflessi Fresnel Schlick dei monumenti, increspature di pioggia e condotti a terra.',
        },
        metricLabel: { en: 'CUSTOM GLSL STACK', it: 'STACK GLSL CUSTOM' },
        metricValue: () => 'PUDDLES · CONDUITS · SKY',
      },
      {
        short: { en: 'AgX vs Sobel', it: 'HDR & Netrunner' },
        title: { en: 'Live Sweep: AgX HDR Bloom ↔ Netrunner Sobel Vision', it: 'Confronto Live: AgX HDR Bloom ↔ Netrunner Sobel' },
        body: {
          en: 'A horizontal optic divider sweeps directly through the diorama comparing raw geometry, AgX HDR selective bloom (threshold 1.32), and the #00f5d4 depth-reconstructed Netrunner Sobel edge shader.',
          it: 'Uno sweep ottico orizzontale attraversa il diorama confrontando dal vivo resa raw, bloom HDR selettivo AgX (soglia 1.32) e shader Netrunner Sobel #00f5d4 ricostruito via depth buffer.',
        },
        metricLabel: { en: 'COLOR PIPELINE', it: 'PIPELINE COLORE' },
        metricValue: () => 'AGX HDR + SOBEL 3D',
      },
      {
        short: { en: 'Live Telemetry', it: 'Telemetria Engine' },
        title: { en: 'Zero-Framework Engine Architecture & Live Stats', it: 'Architettura Zero-Framework & Telemetria Live' },
        body: {
          en: 'Pure Vite + Three.js WebGL2 + Vanilla DOM + procedural Web Audio API running a single shared WebGLContext across the Citadel and all 7 lazy-loaded Realms with deterministic GPU disposal.',
          it: 'Vite puro + Three.js WebGL2 + Vanilla DOM + Web Audio procedurale su un singolo WebGLContext condiviso tra la Cittadella e tutti i 7 Mondi lazy-loaded con rilascio GPU deterministico.',
        },
        metricLabel: { en: 'LIVE RENDERER STATS', it: 'STATISTICHE RENDERER LIVE' },
        metricValue: (_p, stats) =>
          stats ? `${stats.fps} FPS · ${stats.drawCalls} CALLS · ${stats.geometries} GEO · ${stats.textures} TEX` : '60 FPS · ZERO-FRAMEWORK',
      },
    ],
  },
};

// The camera and the simulation can move independently of the published results.
// Keep the benchmark scope beside its value. Only the renderer reads live data.
const github = 'https://github.com/antofallea/';
const verification = github + 'meridian#verification';
const gpu = github + 'nexus-ai#gpu-validation-and-simultaneous-requests';
const temporal = github + 'ChronoWeave#verification-and-benchmark';
const matches = github + 'relational-identity-structure#reproducibility-status';
const storage = github + 'vaultcloud';
const lab = github + 'cyberdeck-pentest-os';
const engine = github + 'antonio-fallea-portfolio/blob/master/src/core/Engine.js';

const copy = (it, en) => ({ it, en });
const result = (it, en = it) => (_progress, _stats, lang) => lang === 'it' ? it : en;

function rendererStats(_progress, stats, lang) {
  if (!Number.isFinite(stats?.fps) || stats.fps <= 0) return lang === 'it' ? 'In attesa' : 'Waiting';
  const calls = Number.isFinite(stats.drawCalls) ? ` · ${stats.drawCalls} draw calls` : '';
  return `${stats.fps} FPS${calls}`;
}

export const REALM_META = {
  meridian: {
    id: 'meridian',
    accentHex: '#00ff66',
    secondaryHex: '#f59e0b',
    subtitle: copy('Ricerca di una prova', 'Proof search'),
    chapters: [
      {
        short: copy('Nucleo', 'Core'),
        title: copy('Dodici motori', 'Twelve engines'),
        body: copy('Ogni pilastro rappresenta un motore che affronta un diverso problema di logica.',
          'Each pillar represents an engine that tackles a different problem in logic.'),
        metricLabel: copy('Motori esatti di MERIDIAN', 'MERIDIAN exact engines'),
        metricValue: result('12'),
        sourceUrl: github + 'meridian',
      },
      {
        short: copy('Rami', 'Branches'),
        title: copy('Un passo alla volta', 'One step at a time'),
        body: copy('Il ramo in luce mostra una possibile scelta fra i passaggi di una dimostrazione.',
          'The lit branch shows one possible step in a proof.'),
        metricLabel: copy('Metodi di ricerca di AXIOM', 'AXIOM search methods'),
        metricValue: result('Best-first · MCTS'),
        sourceUrl: github + 'meridian',
      },
      {
        short: copy('Verifica', 'Check'),
        title: copy('Il controllo di Lean', 'Checking with Lean'),
        body: copy('Il reticolo illustra come i passaggi formano una prova che Lean 4 può controllare.',
          'The lattice illustrates how individual steps form a proof that Lean 4 can check.'),
        metricLabel: copy('Teoremi nei moduli Lean 4', 'Theorems in Lean 4 modules'),
        metricValue: result('92 in 11 moduli', '92 in 11 modules'),
        sourceUrl: verification,
      },
      {
        short: copy('MCP', 'MCP'),
        title: copy('Dal nucleo al client', 'From core to client'),
        body: copy('I nodi esterni indicano le funzioni che un client può richiamare tramite MCP.',
          'The outer nodes represent functions a client can call through MCP.'),
        metricLabel: copy('Strumenti del server MCP', 'MCP server tools'),
        metricValue: result('17'),
        sourceUrl: github + 'meridian',
      },
    ],
  },

  nexus: {
    id: 'nexus',
    accentHex: '#38bdf8',
    secondaryHex: '#22d3aa',
    subtitle: copy('Inferenza su GPU', 'GPU inference'),
    chapters: [
      {
        short: copy('Ingresso', 'Intake'),
        title: copy('Una richiesta fra tante', 'One request among many'),
        body: copy('Le richieste arrivano insieme e NEXUS cerca quelle che possono condividere la risposta.',
          'As requests arrive together, NEXUS looks for those that can share a response.'),
        metricLabel: copy('Richieste HTTP nel test su RTX 4050 Laptop', 'HTTP requests in the RTX 4050 Laptop test'),
        metricValue: result('16 × 16 = 256'),
        sourceUrl: gpu,
      },
      {
        short: copy('Prisma', 'Prism'),
        title: copy('Sedici corsie', 'Sixteen lanes'),
        body: copy('Nel prisma ogni gruppo di richieste identiche si unisce in una sola chiamata al modello.',
          'In the prism, each group of identical requests shares a single model call.'),
        metricLabel: copy('Richieste → chiamate al modello', 'Requests → model calls'),
        metricValue: result('256 → 16'),
        sourceUrl: gpu,
      },
      {
        short: copy('Contesto', 'Context'),
        title: copy('Quanto contesto serve?', 'How much context?'),
        body: copy('I frammenti ambra mostrano cosa conserva il router per ridurre i token da elaborare.',
          'The amber fragments show what the router keeps to reduce the token count.'),
        metricLabel: copy('Token su 256 prompt sintetici · RTX 4050 Laptop', 'Tokens for 256 synthetic prompts · RTX 4050 Laptop'),
        metricValue: result('77.869 → 31.313', '77,869 → 31,313'),
        sourceUrl: gpu,
      },
      {
        short: copy('Gateway', 'Gateway'),
        title: copy('Dentro il gateway', 'Inside the gateway'),
        body: copy('Gli anelli si separano per mostrare dove si sceglie il modello e dove si genera la risposta.',
          'The rings separate to show where the model is chosen and where it generates the response.'),
        metricLabel: copy('Ingresso e inferenza locale', 'API and local inference'),
        metricValue: result('FastAPI · PyTorch'),
        sourceUrl: github + 'nexus-ai',
      },
    ],
  },

  chronoweave: {
    id: 'chronoweave',
    accentHex: '#22d3aa',
    secondaryHex: '#f59e0b',
    subtitle: copy('Ricerca nel tempo', 'Retrieval over time'),
    chapters: [
      {
        short: copy('Tempo', 'Time'),
        title: copy('A quale data?', 'As of when?'),
        body: copy('Ogni livello dell’elica raccoglie le informazioni disponibili in un dato momento.',
          'Each level of the helix collects the information available at a particular time.'),
        metricLabel: copy('Elementi sintetici nel test LSH', 'Synthetic items in the LSH test'),
        metricValue: result('8.000', '8,000'),
        sourceUrl: temporal,
      },
      {
        short: copy('Fonti', 'Sources'),
        title: copy('Chi lo conferma?', 'Who confirms it?'),
        body: copy('I collegamenti mostrano come una seconda fonte possa rafforzare una risposta.',
          'The links show how a second source can lend support to an answer.'),
        metricLabel: copy('Trusted@1 · ChronoWeave-LSH', 'Trusted@1 · ChronoWeave-LSH'),
        metricValue: result('0,979', '0.979'),
        sourceUrl: temporal,
      },
      {
        short: copy('Ricerca', 'Search'),
        title: copy('Il risultato più vicino', 'The nearest result'),
        body: copy('La ricerca si concentra su una parte dell’elica per esaminare meno candidati.',
          'The search focuses on a section of the helix to examine fewer candidates.'),
        metricLabel: copy('Latenza mediana · ChronoWeave-LSH', 'Median query latency · ChronoWeave-LSH'),
        metricValue: result('0,057 ms', '0.057 ms'),
        sourceUrl: temporal,
      },
      {
        short: copy('MCP', 'MCP'),
        title: copy('La risposta cambia', 'The answer changes'),
        body: copy('Sposta la data per vedere quale risultato riceverebbe un client in questo esempio.',
          'Change the date to see which result a client would receive in this example.'),
        metricLabel: copy('Interfaccia per i client', 'Client interface'),
        metricValue: result('MCP · stdio'),
        sourceUrl: github + 'ChronoWeave',
      },
    ],
  },

  ris: {
    id: 'ris',
    accentHex: '#38bdf8',
    secondaryHex: '#f59e0b',
    subtitle: copy('Identità dei record', 'Record matching'),
    chapters: [
      {
        short: copy('Archivi', 'Sources'),
        title: copy('Lo stesso articolo?', 'The same paper?'),
        body: copy('Sfere e cubi distinguono due archivi in cui un articolo può comparire con nomi diversi.',
          'Spheres and cubes distinguish two collections that may list one paper under different names.'),
        metricLabel: copy('Archivi del test bibliografico', 'Bibliographic benchmark'),
        metricValue: result('DBLP ↔ ACM'),
        sourceUrl: matches,
      },
      {
        short: copy('Vicini', 'Neighbors'),
        title: copy('I legami in comune', 'Shared connections'),
        body: copy('I vicini in evidenza mostrano quali relazioni sostengono la corrispondenza proposta.',
          'Highlighted neighbors show which relationships support the proposed match.'),
        metricLabel: copy('Metodo di confronto', 'Matching method'),
        metricValue: result('Firme relazionali', 'Relational signatures'),
        sourceUrl: github + 'relational-identity-structure',
      },
      {
        short: copy('Coppie', 'Pairs'),
        title: copy('Prima della fusione', 'Before merging'),
        body: copy('La coppia illustra una decisione che il test valuta prima di unire i record.',
          'The pair illustrates a decision that the benchmark scores before records merge.'),
        metricLabel: copy('F1 sulle coppie DBLP-ACM', 'Pairwise F1 on DBLP-ACM'),
        metricValue: result('0,991', '0.991'),
        sourceUrl: matches,
      },
      {
        short: copy('Limiti', 'Limits'),
        title: copy('Un caso ambiguo', 'An ambiguous case'),
        body: copy('Se più coppie condividono legami simili, il grafo da solo può lasciare dubbi.',
          'When several pairs share similar links, the graph alone may leave the match uncertain.'),
        metricLabel: copy('F1 di confronto · DBLP-ACM', 'Baseline F1 · DBLP-ACM'),
        metricValue: result('Jaccard 0,993', 'Jaccard 0.993'),
        sourceUrl: matches,
      },
    ],
  },

  vaultcloud: {
    id: 'vaultcloud',
    accentHex: '#38bdf8',
    secondaryHex: '#00ff66',
    subtitle: copy('Cloud personale', 'Personal cloud'),
    chapters: [
      {
        short: copy('Dischi', 'Drives'),
        title: copy('Dove sono i file?', 'Where are the files?'),
        body: copy('Separa i dischi per individuare il volume di esempio nel suo alloggiamento.',
          'Separate the drives to locate the sample volume in its bay.'),
        metricLabel: copy('Rilevamento dei dischi', 'Drive discovery'),
        metricValue: result('Linux · lsblk'),
        sourceUrl: storage,
      },
      {
        short: copy('Accesso', 'Access'),
        title: copy('Un percorso privato', 'A private route'),
        body: copy('Il collegamento illustra come un dispositivo remoto può raggiungere il server via VPN.',
          'The link illustrates how a remote device can reach the server through a VPN.'),
        metricLabel: copy('VPN del progetto', 'Project VPN'),
        metricValue: result('WireGuard'),
        sourceUrl: storage,
      },
      {
        short: copy('Carico', 'Load'),
        title: copy('Da un disco all’altro', 'Drive to drive'),
        body: copy('Il trasferimento è simulato e il dato misura un test separato di 500 richieste miste.',
          'The transfer is simulated and the figure comes from a separate test of 500 mixed requests.'),
        metricLabel: copy('Linux · 1 worker · concorrenza 25', 'Linux · 1 worker · concurrency 25'),
        metricValue: result('571,6 richieste/s', '571.6 requests/s'),
        sourceUrl: storage + '#observability-prometheus--grafana--load-benchmark',
      },
      {
        short: copy('Client', 'Clients'),
        title: copy('Un solo archivio', 'One shared store'),
        body: copy('Ricomponi i livelli per vedere come app e browser accedono allo stesso archivio.',
          'Reassemble the layers to see how the app and browser reach the same store.'),
        metricLabel: copy('Client disponibili', 'Available clients'),
        metricValue: result('Flutter · PWA'),
        sourceUrl: storage,
      },
    ],
  },

  cyberdeck: {
    id: 'cyberdeck',
    accentHex: '#a855f7',
    secondaryHex: '#f59e0b',
    subtitle: copy('Laboratorio virtuale', 'Virtual lab'),
    chapters: [
      {
        short: copy('Host', 'Host'),
        title: copy('Due livelli', 'Two layers'),
        body: copy('La base rappresenta il computer fisico che ospita la macchina virtuale in alto.',
          'The base represents the physical computer that hosts the virtual machine above.'),
        metricLabel: copy('Sistema host', 'Host system'),
        metricValue: result('Ubuntu'),
        sourceUrl: lab + '#architecture',
      },
      {
        short: copy('Ambiente', 'Guest'),
        title: copy('La macchina virtuale', 'The virtual machine'),
        body: copy('Il piano superiore distingue lo stato della macchina virtuale da quello dell’host.',
          'The upper layer distinguishes the state of the guest from that of the host.'),
        metricLabel: copy('Virtualizzazione', 'Virtualization'),
        metricValue: result('KVM · QEMU'),
        sourceUrl: lab + '#architecture',
      },
      {
        short: copy('Ripristino', 'Restore'),
        title: copy('Torna allo stato iniziale', 'Back to the initial state'),
        body: copy('Il confronto simula il ripristino di una configurazione senza modificare il computer.',
          'The comparison illustrates a restore without changing anything on your computer.'),
        metricLabel: copy('Ripristino del disco virtuale', 'Virtual disk restore'),
        metricValue: result('Snapshot della VM', 'VM snapshot'),
        sourceUrl: lab + '#rollback',
      },
      {
        short: copy('Desktop', 'Desktop'),
        title: copy('Cosa resta invariato?', 'What stays the same?'),
        body: copy('I due piani ricordano che ripristinare il desktop lascia intatto il disco virtuale.',
          'The two layers show why restoring the desktop leaves the virtual disk unchanged.'),
        metricLabel: copy('Ambiente desktop', 'Desktop environment'),
        metricValue: result('GNOME Shell'),
        sourceUrl: lab + '#rollback',
      },
    ],
  },

  portfolio3d: {
    id: 'portfolio3d',
    accentHex: '#00ff66',
    secondaryHex: '#00f5d4',
    subtitle: copy('Anatomia di un fotogramma', 'Anatomy of a frame'),
    chapters: [
      {
        short: copy('Forma', 'Shape'),
        title: copy('La città in miniatura', 'The city in miniature'),
        body: copy('La geometria nuda rivela come le torri disegnano il profilo della città.',
          'Bare geometry reveals how the towers shape the skyline.'),
        metricLabel: copy('Motore grafico', 'Rendering engine'),
        metricValue: result('Three.js · WebGL2'),
        sourceUrl: engine,
      },
      {
        short: copy('Materiali', 'Surfaces'),
        title: copy('La pelle degli edifici', 'Building surfaces'),
        body: copy('Aggiungi i materiali per vedere come cambia la risposta delle facciate alla luce.',
          'Add materials to see how the façades respond to light.'),
        metricLabel: copy('Linguaggio degli shader', 'Shader language'),
        metricValue: result('GLSL'),
        sourceUrl: github + 'antonio-fallea-portfolio/blob/master/src/core/AssetManager.js',
      },
      {
        short: copy('Luce', 'Lighting'),
        title: copy('Luce e profondità', 'Light and depth'),
        body: copy('Confronta le stesse torri per distinguere la luce sulla scena dagli effetti sul fotogramma.',
          'Compare the same towers to distinguish scene lighting from effects applied to the frame.'),
        metricLabel: copy('Preset con postproduzione', 'Presets with post-processing'),
        metricValue: result('HIGH · ULTRA'),
        sourceUrl: github + 'antonio-fallea-portfolio/blob/master/src/config/citadelConfig.js',
      },
      {
        short: copy('Misure', 'Stats'),
        title: copy('Sul tuo dispositivo', 'On your device'),
        body: copy('Cambia livello di dettaglio e osserva quanto lavoro richiede disegnare la stessa città.',
          'Change the level of detail to see how much work it takes to draw the same city.'),
        metricLabel: copy('Renderer in uso', 'Current renderer'),
        metricValue: rendererStats,
        sourceUrl: engine,
      },
    ],
  },
};

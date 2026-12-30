// Browser history is independent of Three.js, so both a cold start and an
// unavailable graphics context still have a working portfolio.
export function readRoute(hash, projects) {
  const match = /^#(world|project)\/([\w-]+)(?:\/([1-4]))?$/.exec(hash);
  if (match) {
    const [, kind, id, chapter] = match;
    const project = projects.find((p) => p.id === id);
    if (kind === 'world' && project?.pinned) return { kind, id, chapter: Number(chapter || 1) };
    if (kind === 'project' && project && !chapter) return { kind, id };
  }
  if (['#base', '#catalog', '#profile'].includes(hash)) return { kind: hash.slice(1) };
  return { kind: 'intro' };
}

export function routeHash({ kind, id, chapter }) {
  if (kind === 'intro') return '';
  if (kind === 'world') return `#world/${id}/${chapter}`;
  if (kind === 'project') return `#project/${id}`;
  return '#' + kind;
}

export function createNavigation(ui, projects) {
  const dialogs = { project: ui.projectDialog, profile: ui.infoDialog, catalog: ui.directoryDialog };
  let manager; // undefined while loading, null for the HTML-only version
  let restoring = false;
  let current;
  const closing = new WeakSet();

  function write(route, replace = false) {
    current = route;
    const url = location.pathname + location.search + routeHash(route);
    history[replace ? 'replaceState' : 'pushState']({ citadel: route }, '', url);
  }

  function capture() {
    const el = document.activeElement;
    if (current.kind === 'catalog' && dialogs.catalog.open) {
      current.catalog = {
        filter: ui.activeFilter, expanded: ui.archiveExpanded, top: dialogs.catalog.scrollTop,
        id: el.dataset.id, action: el.dataset.action, archive: el.dataset.archiveInspect,
      };
    }
    if (el.id && (!dialogs[current.kind] || dialogs[current.kind].contains(el))) current.focus = el.id;
    write(current, true);
  }

  // UI actions already perform their own visible changes. Record the route
  // once, suppressing the echo while replaying a browser history entry.
  function open(kind, id, chapter) {
    if (restoring) return;
    // A visible HTML action can supersede an import still in flight.
    if (kind !== 'world' && (manager?.request?.id || manager?.failed)) manager.resetToCity();
    const next = { kind, id, chapter };
    if (routeHash(next) === routeHash(current)) return;
    capture();
    next.back = true;
    next.city = kind === 'base' || (kind !== 'intro' && current.city);
    next.catalog = current.catalog;
    write(next);
  }

  function closeDialogs() {
    for (const dialog of Object.values(dialogs)) {
      if (!dialog.open) continue;
      closing.add(dialog);
      dialog.close();
    }
  }

  function restoreCatalog(state) {
    ui.activeFilter = state?.filter || 'all';
    ui.openDirectory();
    document.querySelectorAll('.filter-pill').forEach((el) => {
      const match = el.dataset.filter === ui.activeFilter;
      el.classList.toggle('active', match);
      el.setAttribute('aria-pressed', String(match));
    });
    ui.setArchiveExpanded(Boolean(state?.expanded));
    const action = [...dialogs.catalog.querySelectorAll('button')].find(({ dataset: d }) =>
      (state?.id && state.id === d.id && state.action === d.action) ||
      (state?.archive && state.archive === d.archiveInspect));
    action?.focus({ preventScroll: true });
    dialogs.catalog.scrollTop = state?.top || 0;
  }

  function show() {
    const { kind, id, chapter, city, focus, catalog } = current;
    if (kind === 'world' && manager) {
      manager.enterRealm(id, { chapter, fromHistory: true });
      return;
    }
    if (kind === 'world' && manager === undefined) return;
    restoring = true;
    try {
      manager?.resetToCity();
      closeDialogs();
      if (manager && (kind === 'base' || city)) ui.enterWorldImmediate();
      else ui.showIntro();
      if (kind === 'catalog') restoreCatalog(catalog);
      if (kind === 'profile') ui.openInfoModal();
      if (kind === 'project' || kind === 'world') ui.openProject(projects.find((p) => p.id === id));
      if (focus && !(kind === 'catalog' && (catalog?.id || catalog?.archive))) {
        document.getElementById(focus)?.focus({ preventScroll: true });
      }
    } finally {
      restoring = false;
    }
  }

  function navigate() {
    const route = readRoute(location.hash, projects);
    const saved = history.state?.citadel;
    const value = saved && routeHash(saved) === routeHash(route) ? saved : route;
    if (value.kind === 'base') value.city = true;
    write(value, true);
    show();
  }

  for (const [kind, dialog] of Object.entries(dialogs)) {
    dialog.addEventListener('close', () => {
      if (closing.delete(dialog) || dialog.open) return;
      if (current.kind !== kind && !(kind === 'project' && current.kind === 'world' && !manager)) return;
      // Closing a fallback dossier must reveal the retry control, even after many worlds.
      if (current.back && current.kind !== 'world') history.back();
      else {
        write({ kind: manager && current.city ? 'base' : 'intro' }, true);
        show();
      }
    });
  }
  window.addEventListener('popstate', navigate);
  window.addEventListener('pagehide', () => {
    if (current.kind === 'catalog' && dialogs.catalog.open) capture();
  });
  window.addEventListener('hashchange', () => {
    if (routeHash(current) !== location.hash) navigate();
  });

  // Let main assign ui.navigation before opening the first dialog.
  queueMicrotask(navigate);
  return {
    open, capture, closeDialogs, show,
    setReady(next) {
      if (manager && !next) manager.resetToCity();
      manager = next;
      if (manager && current.visited) {
        for (const project of projects) if (current.visited.includes(project.id)) ui.markVisited(project);
      }
      if (!manager || ['base', 'world'].includes(current.kind) || current.city) show();
    },
    chapter(id, chapter, manual = false) {
      if (current.kind !== 'world' || current.id !== id || current.chapter === chapter) return;
      if (manual) open('world', id, chapter);
      else write({ ...current, chapter }, true);
    },
    catalog() {
      open('catalog');
      show();
    },
    retry(id, chapter) {
      // A rejected dynamic import remains in the browser module map until reload.
      open('world', id, chapter);
      write({ ...current, visited: [...ui.visited] }, true);
      location.reload();
    },
  };
}

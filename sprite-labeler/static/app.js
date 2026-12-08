const API = "http://127.0.0.1:8765";

const canvas = document.getElementById("mainCanvas");
const ctx = canvas.getContext("2d");
const wrap = document.getElementById("canvasWrap");
const overlay = document.getElementById("overlay");

let imgEl = null;
let imgW = 0, imgH = 0;
let boxes = [];
let selectedId = null;
let drag = null; // {mode, boxId, startX, startY, origX, origY, origW, origH}
let newBoxStart = null; // {x, y} przy rysowaniu nowego

const HANDLE_SIZE = 8;

const els = {
  tabUpload: document.getElementById("tabUpload"),
  tabMusic: document.getElementById("tabMusic"),
  tabAnimations: document.getElementById("tabAnimations"),
  viewUpload: document.getElementById("viewUpload"),
  viewMusic: document.getElementById("viewMusic"),
  viewAnimations: document.getElementById("viewAnimations"),
  sheetInput: document.getElementById("sheetInput"),
  detectBtn: document.getElementById("detectBtn"),
  clearAllBtn: document.getElementById("clearAllBtn"),
  modeManual: document.getElementById("modeManual"),
  modeAuto: document.getElementById("modeAuto"),
  minSize: document.getElementById("minSize"),
  bgMode: document.getElementById("bgMode"),
  bgColor: document.getElementById("bgColor"),
  trimCb: document.getElementById("trimCb"),
  padInput: document.getElementById("padInput"),
  prefixInput: document.getElementById("prefixInput"),
  targetDirInput: document.getElementById("targetDirInput"),
  exportBtn: document.getElementById("exportBtn"),
  status: document.getElementById("status"),
  boxList: document.getElementById("boxList"),
  editName: document.getElementById("editName"),
  editX: document.getElementById("editX"),
  editY: document.getElementById("editY"),
  editW: document.getElementById("editW"),
  editH: document.getElementById("editH"),
  editColor: document.getElementById("editColor"),
  editTag: document.getElementById("editTag"),
  editCharacter: document.getElementById("editCharacter"),
  applyEdit: document.getElementById("applyEdit"),
  deleteSelected: document.getElementById("deleteSelected"),
  mergeSelected: document.getElementById("mergeSelected"),
  clearSelection: document.getElementById("clearSelection"),
  exportResult: document.getElementById("exportResult"),
  exportCloseBtn: document.getElementById("exportCloseBtn"),

  // zakładki
  tabEditor: document.getElementById("tabEditor"),
  tabManifest: document.getElementById("tabManifest"),
  viewEditor: document.getElementById("viewEditor"),
  viewManifest: document.getElementById("viewManifest"),
  refreshManifest: document.getElementById("refreshManifest"),
  manifestFilter: document.getElementById("manifestFilter"),
  exportManifestBtn: document.getElementById("exportManifestBtn"),
  manifestTableBody: document.getElementById("manifestTableBody"),
  manifestStatus: document.getElementById("manifestStatus"),

  // zakładka podglądu
  tabPreview: document.getElementById("tabPreview"),
  viewPreview: document.getElementById("viewPreview"),
  refreshPreview: document.getElementById("refreshPreview"),
  previewFilter: document.getElementById("previewFilter"),
  previewCharFilter: document.getElementById("previewCharFilter"),
  previewTagFilter: document.getElementById("previewTagFilter"),
  savePreviewBtn: document.getElementById("savePreviewBtn"),
  previewGrid: document.getElementById("previewGrid"),
  previewStatus: document.getElementById("previewStatus"),

  // zakładka wrogowie i plansza
  tabEnemies: document.getElementById("tabEnemies"),
  viewEnemies: document.getElementById("viewEnemies"),
  refreshEnemies: document.getElementById("refreshEnemies"),
  saveEnemiesBtn: document.getElementById("saveEnemiesBtn"),
  saveLevelBtn: document.getElementById("saveLevelBtn"),
  enemyTypeList: document.getElementById("enemyTypeList"),
  animList: document.getElementById("animList"),
  animName: document.getElementById("animName"),
  animFps: document.getElementById("animFps"),
  animLoop: document.getElementById("animLoop"),
  animFrames: document.getElementById("animFrames"),
  saveAnimBtn: document.getElementById("saveAnimBtn"),
  applyAnimToEnemyBtn: document.getElementById("applyAnimToEnemyBtn"),
  // nowy typ wroga
  enemyNewName: document.getElementById("enemyNewName"),
  enemyNewType: document.getElementById("enemyNewType"),
  enemyNewHp: document.getElementById("enemyNewHp"),
  enemyNewW: document.getElementById("enemyNewW"),
  enemyNewH: document.getElementById("enemyNewH"),
  enemyNewSpeed: document.getElementById("enemyNewSpeed"),
  enemyNewCd: document.getElementById("enemyNewCd"),
  addEnemyTypeBtn: document.getElementById("addEnemyTypeBtn"),
  // statystyki zaznaczonego
  enemyStatsForm: document.getElementById("enemyStatsForm"),
  enemyPreviewCanvas: document.getElementById("enemyPreviewCanvas"),
  animPlayBtn: document.getElementById("animPlayBtn"),
  animPauseBtn: document.getElementById("animPauseBtn"),
  animPrevBtn: document.getElementById("animPrevBtn"),
  animNextBtn: document.getElementById("animNextBtn"),
  animFrameIdx: document.getElementById("animFrameIdx"),
  animFrameTotal: document.getElementById("animFrameTotal"),
  animStatus: document.getElementById("animStatus"),
  levelCanvas: document.getElementById("levelCanvas"),
  levelScale: document.getElementById("levelScale"),
  levelStatus: document.getElementById("levelStatus"),
  // formularz dodawania nowego stanu animacji
  animAddEntity: document.getElementById("animAddEntity"),
  animAddState: document.getElementById("animAddState"),
  animAddFrames: document.getElementById("animAddFrames"),
  animAddFps: document.getElementById("animAddFps"),
  animAddLoop: document.getElementById("animAddLoop"),
  addAnimBtn: document.getElementById("addAnimBtn"),
  cancelAnimEditBtn: document.getElementById("cancelAnimEditBtn"),
  // podgląd animacji
  animPreviewCanvas: document.getElementById("animPreviewCanvas"),
  animPreviewPlayBtn: document.getElementById("animPreviewPlayBtn"),
  animPreviewPauseBtn: document.getElementById("animPreviewPauseBtn"),
  animPreviewPrevBtn: document.getElementById("animPreviewPrevBtn"),
  animPreviewNextBtn: document.getElementById("animPreviewNextBtn"),
  animPreviewFrameIdx: document.getElementById("animPreviewFrameIdx"),
  animPreviewFrameTotal: document.getElementById("animPreviewFrameTotal"),
  debugEntity: document.getElementById("debugEntity"),
  debugState: document.getElementById("debugState"),
  debugFrames: document.getElementById("debugFrames"),
  debugFps: document.getElementById("debugFps"),
  debugFrameMs: document.getElementById("debugFrameMs"),
  debugLoop: document.getElementById("debugLoop"),
  debugStatus: document.getElementById("debugStatus"),
};

// ── tryb pracy ──────────────────────────────────────────────────────────────
let mode = 'manual'; // 'manual' | 'auto'

function setMode(m) {
  mode = m;
  if (m === 'manual') {
    els.modeManual.className = "px-3 py-1 text-xs bg-blue-600 text-white rounded-l border border-blue-500 font-medium";
    els.modeAuto.className = "px-3 py-1 text-xs text-gray-300 hover:text-white rounded-r";
    canvas.style.cursor = "crosshair";
    setStatus(`Tryb: RĘCZNY (rysuj na canvasie)`);
  } else {
    els.modeManual.className = "px-3 py-1 text-xs text-gray-300 hover:text-white rounded-l";
    els.modeAuto.className = "px-3 py-1 text-xs bg-blue-600 text-white rounded-r border border-blue-500 font-medium";
    canvas.style.cursor = "default";
    setStatus(`Tryb: AUTOMATYCZNY (użyj „Wykryj automatycznie”)`);
  }
}

// ── obsługa błędów ──────────────────────────────────────────────────────────
function showError(title, msg) {
  const t = document.getElementById("errorToast");
  const titleEl = document.getElementById("errorTitle");
  const msgEl = document.getElementById("errorMsg");
  titleEl.textContent = title;
  msgEl.textContent = msg || "";
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 5000);
}

async function api(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...opts.headers },
    ...opts,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => res.statusText);
    throw new Error(`${res.status} ${txt}`);
  }
  return res.json();
}


// ── zakładki ────────────────────────────────────────────────────────────────
function showTab(name) {
  // Resetuj wszystkie przyciski i widoki
  els.tabUpload.className = "flex-1 py-2 text-sm font-medium border-b-2 border-transparent text-gray-400 hover:bg-gray-700/50 transition";
  els.tabEditor.className = "flex-1 py-2 text-sm font-medium border-b-2 border-transparent text-gray-400 hover:bg-gray-700/50 transition";
  els.tabManifest.className = "flex-1 py-2 text-sm font-medium border-b-2 border-transparent text-gray-400 hover:bg-gray-700/50 transition";
  els.tabPreview.className = "flex-1 py-2 text-sm font-medium border-b-2 border-transparent text-gray-400 hover:bg-gray-700/50 transition";
  els.tabEnemies.className = "flex-1 py-2 text-sm font-medium border-b-2 border-transparent text-gray-400 hover:bg-gray-700/50 transition";
  els.tabMusic.className = "flex-1 py-2 text-sm font-medium border-b-2 border-transparent text-gray-400 hover:bg-gray-700/50 transition";
  els.tabAnimations.className = "flex-1 py-2 text-sm font-medium border-b-2 border-transparent text-gray-400 hover:bg-gray-700/50 transition";
  els.viewUpload.classList.add("hidden");
  els.viewEditor.classList.add("hidden");
  els.viewManifest.classList.add("hidden");
  els.viewPreview.classList.add("hidden");
  els.viewEnemies.classList.add("hidden");
  els.viewMusic.classList.add("hidden");
  els.viewAnimations.classList.add("hidden");

  if (name === 'upload') {
    els.tabUpload.className = "flex-1 py-2 text-sm font-medium border-b-2 border-blue-500 text-blue-300 bg-gray-800/30 hover:bg-gray-700 transition";
    els.viewUpload.classList.remove("hidden");
  } else if (name === 'editor') {
    els.tabEditor.className = "flex-1 py-2 text-sm font-medium border-b-2 border-blue-500 text-blue-300 bg-gray-800/30 hover:bg-gray-700 transition";
    els.viewEditor.classList.remove("hidden");
  } else if (name === 'manifest') {
    els.tabManifest.className = "flex-1 py-2 text-sm font-medium border-b-2 border-blue-500 text-blue-300 bg-gray-800/30 hover:bg-gray-700 transition";
    els.viewManifest.classList.remove("hidden");
    loadManifest();
  } else if (name === 'preview') {
    els.tabPreview.className = "flex-1 py-2 text-sm font-medium border-b-2 border-blue-500 text-blue-300 bg-gray-800/30 hover:bg-gray-700 transition";
    els.viewPreview.classList.remove("hidden");
    renderPreviewGrid();
  } else if (name === 'enemies') {
    els.tabEnemies.className = "flex-1 py-2 text-sm font-medium border-b-2 border-blue-500 text-blue-300 bg-gray-800/30 hover:bg-gray-700 transition";
    els.viewEnemies.classList.remove("hidden");
    loadEnemyData();
  } else if (name === 'music') {
    els.tabMusic.className = "flex-1 py-2 text-sm font-medium border-b-2 border-blue-500 text-blue-300 bg-gray-800/30 hover:bg-gray-700 transition";
    els.viewMusic.classList.remove("hidden");
    loadMusicData();
  } else if (name === 'animations') {
    els.tabAnimations.className = "flex-1 py-2 text-sm font-medium border-b-2 border-blue-500 text-blue-300 bg-gray-800/30 hover:bg-gray-700 transition";
    els.viewAnimations.classList.remove("hidden");
    loadAnimationData();
  }
}

els.tabUpload.addEventListener("click", () => showTab('upload'));
els.tabEditor.addEventListener("click", () => showTab('editor'));
els.tabManifest.addEventListener("click", () => showTab('manifest'));
els.tabPreview.addEventListener("click", () => showTab('preview'));
els.tabEnemies.addEventListener("click", () => showTab('enemies'));
els.tabMusic.addEventListener("click", () => showTab('music'));
els.tabAnimations.addEventListener("click", () => showTab('animations'));

// ── przegląd manifeście gry ─────────────────────────────────────────────────
let manifestData = { sprites: {} };

async function loadManifest() {
  try {
    const data = await api("/api/manifest");
    manifestData = data;
    renderManifestTable();
    els.manifestStatus.textContent = `Wczytano ${Object.keys(data.sprites || {}).length} wpisów`;
  } catch (e) {
    els.manifestStatus.textContent = "Błąd wczytywania manifeście: " + e.message;
    console.error("[MANIFEST] Błąd:", e);
  }
}

function renderManifestTable() {
  const tb = els.manifestTableBody;
  tb.innerHTML = "";
  const filter = (els.manifestFilter.value || "").toLowerCase();
  const sprites = manifestData.sprites || {};
  let count = 0;

  for (const [key, entry] of Object.entries(sprites)) {
    const text = `${key} ${(entry.character||"")} ${(entry.tag||"")} ${(entry.path||"")}`.toLowerCase();
    if (filter && !text.includes(filter)) continue;
    count++;

    const tr = document.createElement("tr");
    tr.className = "hover:bg-gray-700/30 transition";
    tr.innerHTML = `
      <td class="px-3 py-2 font-mono text-xs text-gray-200 truncate max-w-[200px]" title="${key}">${escapeHtml(key)}</td>
      <td class="px-3 py-2 text-xs text-gray-300"><input type="text" class="manifest-edit w-full bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-field="character" data-key="${escapeHtmlAttr(key)}" value="${escapeHtmlAttr(entry.character || "")}"></td>
      <td class="px-3 py-2 text-xs text-gray-300"><select class="manifest-edit w-full bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-field="tag" data-key="${escapeHtmlAttr(key)}">
        ${["idle","run","shoot","jump","crouch","hit","death","attack"].map(t => `<option value="${t}" ${entry.tag === t ? "selected" : ""}>${t}</option>`).join("")}
      </select></td>
      <td class="px-3 py-2 font-mono text-xs text-gray-400 truncate max-w-[260px]" title="${entry.path||""}">${escapeHtml(entry.path || "")}</td>
      <td class="px-3 py-2 text-xs">
        <button class="manifest-delete text-red-400 hover:text-red-300 text-xs" data-key="${escapeHtmlAttr(key)}" title="Usuń">✕</button>
      </td>
    `;

    const charInput = tr.querySelector(`input[data-field="character"]`);
    const tagSelect = tr.querySelector(`select[data-field="tag"]`);
    charInput.onchange = (e) => saveManifestEntry(key, { character: e.target.value });
    tagSelect.onchange = (e) => saveManifestEntry(key, { tag: e.target.value });
    tr.querySelector(".manifest-delete").onclick = (e) => {
      e.stopPropagation();
      if (confirm(`Usunąć sprite "${key}" z manifeście?`)) {
        deleteManifestEntry(key);
      }
    };

    tb.appendChild(tr);
  }

  if (count === 0) {
    tb.innerHTML = `<tr><td colspan="5" class="px-3 py-4 text-center text-gray-500 text-xs">Brak wpisów pasujących do filtra.</td></tr>`;
  }
}

async function saveManifestEntry(key, fields) {
  try {
    await api(`/api/manifest/${key}`, {
      method: "PUT",
      body: JSON.stringify({ key, ...fields }),
    });
    manifestData.sprites[key] = { ...manifestData.sprites[key], ...fields };
    els.manifestStatus.textContent = `Zapisano: ${key}`;
    setTimeout(() => els.manifestStatus.textContent = "", 2000);
  } catch (e) {
    showError("Błąd zapisu manifeście", e.message);
  }
}

async function deleteManifestEntry(key) {
  try {
    await api(`/api/manifest/${key}`, { method: "DELETE" });
    delete manifestData.sprites[key];
    renderManifestTable();
    els.manifestStatus.textContent = `Usunięto: ${key}`;
    setTimeout(() => els.manifestStatus.textContent = "", 2000);
  } catch (e) {
    showError("Błąd usuwania z manifeście", e.message);
  }
}

els.refreshManifest.addEventListener("click", loadManifest);
els.manifestFilter.addEventListener("input", renderManifestTable);
els.exportManifestBtn.addEventListener("click", () => {
  loadManifest();
  els.manifestStatus.textContent = "Zmiany zapisane w manifeście gry.";
  setTimeout(() => els.manifestStatus.textContent = "", 2000);
});

// Podgląd - listenery
els.refreshPreview.addEventListener("click", renderPreviewGrid);
els.previewFilter.addEventListener("input", renderPreviewGrid);
els.previewCharFilter.addEventListener("change", renderPreviewGrid);
els.previewTagFilter.addEventListener("change", renderPreviewGrid);
els.savePreviewBtn.addEventListener("click", () => {
  renderPreviewGrid();
  els.previewStatus.textContent = "Podgląd odświeżony.";
  setTimeout(() => els.previewStatus.textContent = "", 2000);
});

// ── podgląd sprite'ów (miniaturki) ────────────────────────────────────────────
async function renderPreviewGrid() {
  try {
    const data = await api("/api/manifest");
    manifestData = data;
    const grid = els.previewGrid;
    grid.innerHTML = "";
    const filter = (els.previewFilter.value || "").toLowerCase();
    const charFilter = (els.previewCharFilter.value || "").toLowerCase();
    const tagFilter = (els.previewTagFilter.value || "").toLowerCase();
    const sprites = data.sprites || {};

    // Buduj unikalne listy postaci i tagów dla selektorów
    const chars = new Set();
    const tags = new Set();
    for (const [, entry] of Object.entries(sprites)) {
      if (entry.character) chars.add(entry.character);
      if (entry.tag) tags.add(entry.tag);
    }

    // Wypełnij selektor postaci (zachowaj aktualny wybór)
    const curChar = els.previewCharFilter.value;
    els.previewCharFilter.innerHTML = '<option value="">Wszystkie postacie</option>';
    [...chars].sort().forEach(c => {
      els.previewCharFilter.innerHTML += `<option value="${escapeHtmlAttr(c)}" ${c === curChar ? "selected" : ""}>${escapeHtml(c)}</option>`;
    });

    // Wypełnij selektor tagów (zachowaj aktualny wybór)
    const curTag = els.previewTagFilter.value;
    els.previewTagFilter.innerHTML = '<option value="">Wszystkie tagi</option>';
    [...tags].sort().forEach(t => {
      els.previewTagFilter.innerHTML += `<option value="${escapeHtmlAttr(t)}" ${t === curTag ? "selected" : ""}>${escapeHtml(t)}</option>`;
    });

    let count = 0;

    for (const [key, entry] of Object.entries(sprites)) {
      const character = (entry.character || "").toLowerCase();
      const tag = (entry.tag || "").toLowerCase();
      const text2 = `${key} ${character} ${tag} ${(entry.path || "").toLowerCase()}`;

      // Filtr po postaci
      if (charFilter && character !== charFilter) continue;
      // Filtr po tagu
      if (tagFilter && tag !== tagFilter) continue;
      // Filtr tekstowy po nazwie
      if (filter && !text2.includes(filter)) continue;

      count++;

      const card = document.createElement("div");
      card.className = "flex flex-col items-center p-2 bg-gray-800 border border-gray-600 rounded hover:border-blue-500/50 transition group cursor-pointer";
      const imgUrl = `/assets/${(entry.path || "").replace(/^\/+/, "")}`;
      card.innerHTML = `
        <img src="${imgUrl}" class="w-24 h-24 object-contain mb-2 bg-gray-900 rounded" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" alt="${escapeHtml(key)}">
        <div class="hidden flex-col items-center justify-center w-24 h-24 bg-gray-900 rounded text-gray-500 text-xs">Brak obrazka</div>
        <div class="w-full">
          <div class="font-mono text-xs text-gray-200 truncate" title="${escapeHtml(key)}">${escapeHtml(key)}</div>
          <div class="flex items-center justify-between mt-1">
            <select class="preview-edit w-1/2 bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-field="tag" data-key="${escapeHtmlAttr(key)}">
              ${["idle","run","shoot","jump","crouch","hit","death","attack"].map(t => `<option value="${t}" ${entry.tag === t ? "selected" : ""}>${t}</option>`).join("")}
            </select>
            <input type="text" class="preview-edit w-1/2 bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-field="character" data-key="${escapeHtmlAttr(key)}" value="${escapeHtmlAttr(entry.character || "")}" placeholder="postać">
          </div>
        </div>
      `;

      const tagSelect = card.querySelector(`select[data-field="tag"]`);
      const charInput = card.querySelector(`input[data-field="character"]`);
      tagSelect.onchange = (e) => savePreviewEntry(key, { tag: e.target.value });
      charInput.onchange = (e) => savePreviewEntry(key, { character: e.target.value });

      grid.appendChild(card);
    }

    if (count === 0) {
      grid.innerHTML = `<div class="col-span-full text-center text-gray-500 text-xs py-4">Brak sprite'ów pasujących do wybranych filtrów.</div>`;
    }
    els.previewStatus.textContent = `Wyświetlono ${count} sprite'ów`;
  } catch (e) {
    els.previewStatus.textContent = "Błąd podglądu: " + e.message;
    console.error("[PREVIEW] Błąd:", e);
  }
}

async function savePreviewEntry(key, fields) {
  try {
    await api(`/api/manifest/${key}`, {
      method: "PUT",
      body: JSON.stringify({ key, ...fields }),
    });
    manifestData.sprites[key] = { ...manifestData.sprites[key], ...fields };
    els.previewStatus.textContent = `Zapisano: ${key}`;
    setTimeout(() => els.previewStatus.textContent = "", 2000);
  } catch (e) {
    showError("Błąd zapisu podglądu", e.message);
  }
}

// ── wrogowie i plansza ─────────────────────────────────────────────────────
let enemyTypes = { enemyTypes: {}, bosses: {} };
let levelData = { width: 31600, height: 540, boss: null, enemies: [] };
let selectedEnemyType = null;
let selectedAnimName = null;
let animPlay = false;
let animFrame = 0;
let animTimer = 0;
let levelDragEnemy = null;
let levelScaleVal = 1;

async function loadEnemyData() {
  try {
    const [et, ld] = await Promise.all([
      api("/api/enemy-types"),
      api("/api/levels/level1"),
    ]);
    enemyTypes = et;
    levelData = ld;
    renderEnemyTypeList();
    renderLevelStatus();
  } catch (e) {
    showError("Błąd wczytywania wrogów/planzy", e.message);
  }
}

function renderEnemyTypeList() {
  const list = els.enemyTypeList;
  list.innerHTML = "";
  const types = enemyTypes.enemyTypes || {};
  const bosses = enemyTypes.bosses || {};
  const all = { ...types, ...bosses };
  let firstKey = null;
  for (const [key, def] of Object.entries(all)) {
    const btn = document.createElement("button");
    btn.className = "w-full text-left px-3 py-2 text-xs bg-gray-900 border border-gray-600 rounded hover:bg-gray-700 transition flex items-center justify-between " + (selectedEnemyType === key ? "border-blue-500 bg-blue-500/20" : "");
    btn.innerHTML = `<span class="font-mono text-gray-200 truncate">${escapeHtml(key)}</span><span class="text-xs text-gray-500">${def.hp} HP</span>`;
    btn.onclick = () => {
      selectedEnemyType = key;
      selectedAnimName = null;
      renderEnemyTypeList();
      renderAnimList();
      renderEnemyStats();
      renderEnemyPreview();
    };
    list.appendChild(btn);
    if (firstKey === null) firstKey = key;
  }
  if (selectedEnemyType === null && firstKey) {
    selectedEnemyType = firstKey;
    renderEnemyTypeList();
    renderAnimList();
    renderEnemyStats();
    renderEnemyPreview();
  }
}

function renderAnimList() {
  const list = els.animList;
  list.innerHTML = "";
  const def = getSelectedEnemyDef();
  if (!def) return;
  const anims = def.animations || {};
  for (const [name, anim] of Object.entries(anims)) {
    const btn = document.createElement("button");
    btn.className = "w-full text-left px-3 py-1.5 text-xs bg-gray-900 border border-gray-600 rounded hover:bg-gray-700 transition " + (selectedAnimName === name ? "border-blue-500 bg-blue-500/20" : "");
    btn.innerHTML = `<span class="font-mono text-gray-200 truncate">${escapeHtml(name)}</span><span class="text-xs text-gray-500">${anim.fps||0} fps</span>`;
    btn.onclick = () => {
      selectedAnimName = name;
      renderEnemyTypeList();
      renderAnimList();
      renderEnemyPreview();
      fillAnimEditForm(name, anim);
    };
    list.appendChild(btn);
  }
  if (selectedAnimName === null) {
    const firstAnim = Object.keys(anims)[0];
    if (firstAnim) {
      selectedAnimName = firstAnim;
      renderAnimList();
      fillAnimEditForm(firstAnim, anims[firstAnim]);
    }
  }
}

function getSelectedEnemyDef() {
  if (!selectedEnemyType) return null;
  return (enemyTypes.enemyTypes || {})[selectedEnemyType] || (enemyTypes.bosses || {})[selectedEnemyType] || null;
}

function fillAnimEditForm(name, anim) {
  els.animName.value = name;
  els.animFps.value = anim.fps || 8;
  els.animLoop.checked = anim.loop !== false;
  els.animFrames.value = (anim.frames || []).join(", ");
}

function renderEnemyPreview() {
  const canvas = els.enemyPreviewCanvas;
  const ctx = canvas.getContext("2d");
  const def = getSelectedEnemyDef();
  if (!def) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }
  const anim = selectedAnimName ? def.animations[selectedAnimName] : null;
  const frames = anim ? anim.frames : [];
  const imgKey = frames && frames.length ? frames[Math.min(animFrame, frames.length - 1)] : null;

  // Rozmiar canvas na podstawie wymiarów wroga
  const scale = Math.min(300 / def.width, 150 / def.height, 1);
  canvas.width = def.width * scale;
  canvas.height = def.height * scale;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (imgKey) {
    const img = new Image();
    const entry = (enemyTypes.enemyTypes || {})[selectedEnemyType] || (enemyTypes.bosses || {})[selectedEnemyType] || {};
    // Szukaj path w animacjach
    let spritePath = null;
    const anim = def.animations && def.animations[selectedAnimName];
    if (anim && anim.frames && anim.frames.includes(imgKey)) {
      spritePath = "sprites/" + imgKey + ".png";
    }
    if (!spritePath) {
      // fallback: szukaj w manifeście
      spritePath = "sprites/" + imgKey + ".png";
    }
    img.src = "/assets/" + spritePath;
    img.onload = () => {
      ctx.drawImage(img, 0, 0, def.width, def.height);
    };
    img.onerror = () => {
      ctx.fillStyle = "#333";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#fff";
      ctx.font = "10px monospace";
      ctx.fillText(imgKey, 5, canvas.height / 2);
    };
  } else {
    ctx.fillStyle = "#222";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#888";
    ctx.font = "10px monospace";
    ctx.fillText("brak klatek", 5, canvas.height / 2);
  }

  // Etykieta typu
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(0, canvas.height - 14, canvas.width, 14);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 10px monospace";
  ctx.fillText(selectedEnemyType + (selectedAnimName ? " / " + selectedAnimName : ""), 4, canvas.height - 4);

  // Animacja
  if (animPlay && frames && frames.length > 1) {
    animTimer += 1 / 60;
    const frameTime = 1 / (anim.fps || 8);
    if (animTimer >= frameTime) {
      animTimer = 0;
      animFrame = (animFrame + 1) % frames.length;
    }
    els.animFrameIdx.textContent = animFrame + 1;
    els.animFrameTotal.textContent = frames.length;
    requestAnimationFrame(renderEnemyPreview);
  }
}

els.animPlayBtn.addEventListener("click", () => {
  animPlay = true;
  els.animPlayBtn.classList.add("hidden");
  els.animPauseBtn.classList.remove("hidden");
  renderEnemyPreview();
});
els.animPauseBtn.addEventListener("click", () => {
  animPlay = false;
  els.animPauseBtn.classList.add("hidden");
  els.animPlayBtn.classList.remove("hidden");
});
els.animPrevBtn.addEventListener("click", () => {
  const def = getSelectedEnemyDef();
  if (!def) return;
  const anim = def.animations[selectedAnimName];
  if (!anim || !anim.frames || !anim.frames.length) return;
  animPlay = false;
  els.animPauseBtn.classList.add("hidden");
  els.animPlayBtn.classList.remove("hidden");
  animFrame = (animFrame - 1 + anim.frames.length) % anim.frames.length;
  els.animFrameIdx.textContent = animFrame + 1;
  renderEnemyPreview();
});
els.animNextBtn.addEventListener("click", () => {
  const def = getSelectedEnemyDef();
  if (!def) return;
  const anim = def.animations[selectedAnimName];
  if (!anim || !anim.frames || !anim.frames.length) return;
  animPlay = false;
  els.animPauseBtn.classList.add("hidden");
  els.animPlayBtn.classList.remove("hidden");
  animFrame = (animFrame + 1) % anim.frames.length;
  els.animFrameIdx.textContent = animFrame + 1;
  renderEnemyPreview();
});

els.saveAnimBtn.addEventListener("click", () => {
  const def = getSelectedEnemyDef();
  if (!def || !selectedAnimName) return;
  const frames = els.animFrames.value.split(",").map(s => s.trim()).filter(s => s);
  def.animations = def.animations || {};
  def.animations[selectedAnimName] = {
    frames,
    fps: parseInt(els.animFps.value) || 8,
    loop: els.animLoop.checked,
  };
  renderAnimList();
  renderEnemyPreview();
  els.animStatus.textContent = "Zapisano animację " + selectedAnimName;
  setTimeout(() => els.animStatus.textContent = "", 2000);
});

els.applyAnimToEnemyBtn.addEventListener("click", () => {
  if (!selectedEnemyType) return;
  saveEnemyTypes();
  renderEnemyTypeList();
  els.animStatus.textContent = "Zastosowano do " + selectedEnemyType;
  setTimeout(() => els.animStatus.textContent = "", 2000);
});

async function saveEnemyTypes() {
  try {
    await api("/api/enemy-types", {
      method: "PUT",
      body: JSON.stringify({ data: enemyTypes }),
    });
    renderEnemyTypeList();
    els.animStatus.textContent = "Zapisano enemies.json";
    setTimeout(() => els.animStatus.textContent = "", 2000);
  } catch (e) {
    showError("Błąd zapisu typów wrogów", e.message);
  }
}

async function saveLevel() {
  try {
    await api("/api/levels/level1", {
      method: "PUT",
      body: JSON.stringify({ data: levelData }),
    });
    els.levelStatus.textContent = "Plansza zapisana (level1.json)";
    setTimeout(() => els.levelStatus.textContent = "", 2000);
  } catch (e) {
    showError("Błąd zapisu planu", e.message);
  }
}

function renderEnemyStats() {
  const def = getSelectedEnemyDef();
  if (!def) {
    els.enemyStatsForm.innerHTML = '<p class="text-xs text-gray-500">Zaznacz typ wroga z listy powyżej.</p>';
    return;
  }
  els.enemyStatsForm.innerHTML = `
    <div class="grid grid-cols-2 gap-3">
      <div>
        <label class="block text-xs text-gray-400 mb-1">HP</label>
        <input type="number" id="statHp" value="${def.hp || 5}" class="w-full text-sm bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:border-blue-500 focus:outline-none stat-input" data-field="hp">
      </div>
      <div>
        <label class="block text-xs text-gray-400 mb-1">Szerokość</label>
        <input type="number" id="statW" value="${def.width || 30}" class="w-full text-sm bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:border-blue-500 focus:outline-none stat-input" data-field="width">
      </div>
      <div>
        <label class="block text-xs text-gray-400 mb-1">Wysokość</label>
        <input type="number" id="statH" value="${def.height || 40}" class="w-full text-sm bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:border-blue-500 focus:outline-none stat-input" data-field="height">
      </div>
      <div>
        <label class="block text-xs text-gray-400 mb-1">Szybkość</label>
        <input type="number" id="statSpeed" value="${def.speed || 60}" step="10" class="w-full text-sm bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:border-blue-500 focus:outline-none stat-input" data-field="speed">
      </div>
      <div>
        <label class="block text-xs text-gray-400 mb-1">Cooldown ataku</label>
        <input type="number" id="statCd" value="${def.attackCooldown || 1.0}" step="0.1" class="w-full text-sm bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:border-blue-500 focus:outline-none stat-input" data-field="attackCooldown">
      </div>
    </div>
  `;
  els.enemyStatsForm.querySelectorAll('.stat-input').forEach(input => {
    input.addEventListener('change', () => {
      const def = getSelectedEnemyDef();
      if (!def) return;
      const field = input.dataset.field;
      const val = input.type === 'number' ? parseFloat(input.value) : input.value;
      def[field] = val;
      renderEnemyTypeList();
    });
  });
}

function addEnemyType() {
  const name = els.enemyNewName.value.trim();
  if (!name) { showError("Błąd", "Podaj nazwę wroga."); return; }
  const container = els.enemyNewType.value; // "enemyTypes" lub "bosses"
  const all = enemyTypes[container] || {};
  if (all[name]) { showError("Błąd", "Typ wroga o tej nazwie już istnieje."); return; }
  all[name] = {
    width: parseInt(els.enemyNewW.value) || 30,
    height: parseInt(els.enemyNewH.value) || 40,
    hp: parseInt(els.enemyNewHp.value) || 5,
    attackCooldown: parseFloat(els.enemyNewCd.value) || 1.0,
    speed: parseInt(els.enemyNewSpeed.value) || 60,
    animations: {}
  };
  enemyTypes[container] = all;
  els.enemyNewName.value = "";
  renderEnemyTypeList();
  renderEnemyStats();
  selectedEnemyType = name;
  renderEnemyStats();
  renderAnimList();
  renderEnemyPreview();
}

els.saveEnemiesBtn.addEventListener("click", saveEnemyTypes);
els.addEnemyTypeBtn.addEventListener("click", addEnemyType);
els.saveLevelBtn.addEventListener("click", saveLevel);
els.refreshEnemies.addEventListener("click", loadEnemyData);

// ── plansza ────────────────────────────────────────────────────────────────
function renderLevelStatus() {
  const n = (levelData.enemies || []).length;
  const boss = levelData.boss ? levelData.boss.type : "brak";
  els.levelStatus.textContent = `Wrogowie: ${n} | Boss: ${boss} | Skala: ${levelScaleVal}x`;
}

function drawLevel() {
  const canvas = els.levelCanvas;
  const ctx = canvas.getContext("2d");
  const scale = parseFloat(els.levelScale.value) || 1;
  levelScaleVal = scale;

  // Rozmiar planszy w pikselach canvas
  const displayW = Math.min(900, levelData.width * scale * 0.3);
  const displayH = Math.min(400, levelData.height * scale * 0.3);
  canvas.width = displayW;
  canvas.height = displayH;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Linia ziemi
  const groundY = canvas.height - 40;
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(canvas.width, groundY);
  ctx.stroke();

  const sx = canvas.width / levelData.width;
  const sy = canvas.height / levelData.height;

  // Rysuj wrogów
  (levelData.enemies || []).forEach((e, i) => {
    const x = e.x * sx;
    const y = (e.y || 440) * sy;
    const def = (enemyTypes.enemyTypes || {})[e.type] || (enemyTypes.bosses || {})[e.type] || { width: 30, height: 30 };
    const w = def.width * sx * 0.8;
    const h = def.height * sy * 0.8;
    ctx.fillStyle = e.type === 'INFANTRY' ? '#ef4444' : e.type === 'SHIELD' ? '#f59e0b' : e.type === 'TANK' ? '#3b82f6' : e.type.startsWith('HELICOPTER') ? '#8b5cf6' : '#10b981';
    ctx.fillRect(x - w/2, y - h, w, h);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - w/2, y - h, w, h);
    ctx.fillStyle = "#fff";
    ctx.font = "10px monospace";
    ctx.textAlign = "center";
    ctx.fillText(e.type, x, y - h - 4);
    if (levelDragEnemy === i) {
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - w/2 - 2, y - h - 2, w + 4, h + 4);
    }
  });

  // Boss
  if (levelData.boss && levelData.boss.type) {
    const bx = levelData.boss.x * sx;
    const by = (levelData.boss.y || 140) * sy;
    const def = (enemyTypes.bosses || {})[levelData.boss.type] || { width: 100, height: 100 };
    const w = def.width * sx * 0.6;
    const h = def.height * sy * 0.6;
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(bx - w/2, by - h, w, h);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - w/2, by - h, w, h);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 11px monospace";
    ctx.fillText("BOSS: " + levelData.boss.type, bx, by - h - 6);
  }

  // Pasek HP bossa (góra)
  if (levelData.boss && levelData.boss.type) {
    const bw = 200;
    const bx = canvas.width / 2 - bw / 2;
    const by = 10;
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(bx, by, bw, 10);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, bw * 0.8, 10);
    ctx.strokeStyle = "#fff";
    ctx.strokeRect(bx, by, bw, 10);
    ctx.fillStyle = "#fff";
    ctx.font = "11px monospace";
    ctx.fillText("HAVOC BOSS", canvas.width / 2, by - 4);
  }
}

els.levelCanvas.addEventListener("mousedown", (e) => {
  const rect = canvas.getBoundingClientRect(); // użyj levelCanvas rect
  const lrect = els.levelCanvas.getBoundingClientRect();
  const mx = e.clientX - lrect.left;
  const my = e.clientY - lrect.top;
  const scale = parseFloat(els.levelScale.value) || 1;
  const sx = lrect.width / levelData.width;
  const sy = lrect.height / levelData.height;

  // Sprawdź kliknięcie w wroga
  for (let i = levelData.enemies.length - 1; i >= 0; i--) {
    const enemy = levelData.enemies[i];
    const def = (enemyTypes.enemyTypes || {})[e.type] || { width: 30, height: 30 };
    const w = def.width * sx * 0.8;
    const h = def.height * sy * 0.8;
    const x = e.x * sx;
    const y = (e.y || 440) * sy;
    if (mx >= x - w/2 && mx <= x + w/2 && my >= y - h && my <= y) {
      levelDragEnemy = i;
      els.levelCanvas.style.cursor = "grabbing";
      return;
    }
  }
  levelDragEnemy = null;
});

window.addEventListener("mousemove", (ev) => {
  if (levelDragEnemy === null) return;
  const lrect = els.levelCanvas.getBoundingClientRect();
  const mx = ev.clientX - lrect.left;
  const my = ev.clientY - lrect.top;
  const sx = lrect.width / levelData.width;
  const sy = lrect.height / levelData.height;
  const enemy = levelData.enemies[levelDragEnemy];
  enemy.x = Math.max(0, Math.min(levelData.width, mx / sx));
  enemy.y = Math.max(0, Math.min(levelData.height, my / sy));
  renderLevel();
});

window.addEventListener("mouseup", () => {
  if (levelDragEnemy !== null) {
    els.levelCanvas.style.cursor = "default";
    levelDragEnemy = null;
  }
});

els.levelScale.addEventListener("input", (e) => {
  levelScaleVal = parseFloat(e.target.value) || 1;
  renderLevel();
});

function renderLevel() {
  drawLevel();
  renderLevelStatus();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
function escapeHtmlAttr(text) {
  return escapeHtml(text).replace(/"/g, "&quot;");
}

// ── muzyka gry ─────────────────────────────────────────────────────────────
let musicData = { music: [] };

async function loadMusicData() {
  try {
    const data = await api("/api/music");
    musicData = data;
    renderMusicTable();
  } catch (e) {
    showError("Błąd wczytywania muzyki", e.message);
  }
}

function renderMusicTable() {
  const tb = document.getElementById("musicTableBody");
  tb.innerHTML = "";
  const tracks = musicData.music || [];
  let count = 0;
  for (const track of tracks) {
    count++;
    const tr = document.createElement("tr");
    tr.className = "hover:bg-gray-700/30 transition";
    tr.innerHTML = `
      <td class="px-3 py-2 font-mono text-xs text-gray-200 truncate max-w-[120px]">${track.id || ""}</td>
      <td class="px-3 py-2 text-xs text-gray-300"><input type="text" class="music-edit w-full bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-field="name" data-id="${track.id || ""}" value="${track.name || ""}"></td>
      <td class="px-3 py-2 text-xs text-gray-300 truncate max-w-[200px]"><input type="text" class="music-edit w-full bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-field="file" data-id="${track.id || ""}" value="${track.file || ""}"></td>
      <td class="px-3 py-2 text-xs text-gray-300"><select class="music-edit w-full bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-field="type" data-id="${track.id || ""}">
        <option value="normal" ${track.type === "normal" ? "selected" : ""}>normal (plansza)</option>
        <option value="boss" ${track.type === "boss" ? "selected" : ""}>boss (walka)</option>
      </select></td>
      <td class="px-3 py-2 text-xs text-gray-300"><input type="number" class="music-edit w-full bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-field="volume" data-id="${track.id || ""}" value="${track.volume !== undefined ? track.volume : 0.35}" step="0.05" min="0" max="1"></td>
      <td class="px-3 py-2 text-xs text-gray-300"><select class="music-edit w-full bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-field="loop" data-id="${track.id || ""}">
        <option value="true" ${track.loop !== false ? "selected" : ""}>tak</option>
        <option value="false" ${track.loop === false ? "selected" : ""}>nie</option>
      </select></td>
      <td class="px-3 py-2 text-xs"><button class="music-delete text-red-400 hover:text-red-300 text-xs" data-id="${track.id || ""}" title="Usuń">✕</button></td>
    `;
    const id = track.id || "";
    tr.querySelectorAll(".music-edit").forEach(el => {
      el.onchange = (e) => {
        const field = el.dataset.field;
        const value = el.type === "number" ? parseFloat(el.value) : el.value;
        updateMusicField(id, field, value);
      };
    });
    tr.querySelector(".music-delete").onclick = (e) => {
      e.stopPropagation();
      if (confirm("Usunąć utwór  + track.id + ?")) { deleteMusic(id); }
    };
    tb.appendChild(tr);
  }
  if (count === 0) {
    tb.innerHTML = '<tr><td colspan="7" class="px-3 py-4 text-center text-gray-500 text-xs">Brak utworów muzycznych.</td></tr>';
  }
}

async function updateMusicField(id, field, value) {
  try {
    const idx = musicData.music.findIndex(t => t.id === id);
    if (idx === -1) return;
    musicData.music[idx][field] = value;
    await api("/api/music", { method: "PUT", body: JSON.stringify({ data: musicData }) });
    document.getElementById("musicStatus").textContent = "Zapisano: " + id;
    setTimeout(() => document.getElementById("musicStatus").textContent = "", 2000);
  } catch (e) { showError("Błąd zapisu utworu", e.message); }
}

async function deleteMusic(id) {
  try {
    musicData.music = musicData.music.filter(t => t.id !== id);
    await api("/api/music", { method: "PUT", body: JSON.stringify({ data: musicData }) });
    renderMusicTable();
    document.getElementById("musicStatus").textContent = "Usunięto: " + id;
    setTimeout(() => document.getElementById("musicStatus").textContent = "", 2000);
  } catch (e) { showError("Błąd usuwania utworu", e.message); }
}

document.getElementById("addMusicBtn").addEventListener("click", async () => {
  const id = document.getElementById("musicNewId").value.trim();
  const name = document.getElementById("musicNewName").value.trim();
  const file = document.getElementById("musicNewFile").value.trim();
  const type = document.getElementById("musicNewType").value;
  const volume = parseFloat(document.getElementById("musicNewVolume").value) || 0.35;
  const loop = document.getElementById("musicNewLoop").value === "true";
  if (!id || !name || !file) { showError("Błąd", "Wypełnij ID, nazwę i plik."); return; }
  try {
    musicData.music.push({ id, name, file, type, volume, loop });
    await api("/api/music", { method: "PUT", body: JSON.stringify({ data: musicData }) });
    renderMusicTable();
    document.getElementById("musicNewId").value = "";
    document.getElementById("musicNewName").value = "";
    document.getElementById("musicNewFile").value = "";
    document.getElementById("musicStatus").textContent = "Dodano: " + id;
    setTimeout(() => document.getElementById("musicStatus").textContent = "", 2000);
  } catch (e) { showError("Błąd dodawania utworu", e.message); }
});

document.getElementById("refreshMusic").addEventListener("click", loadMusicData);
document.getElementById("saveMusicBtn").addEventListener("click", async () => {
  try {
    await api("/api/music", { method: "PUT", body: JSON.stringify({ data: musicData }) });
    document.getElementById("musicStatus").textContent = "Wszystkie zmiany zapisane.";
    setTimeout(() => document.getElementById("musicStatus").textContent = "", 2000);
  } catch (e) { showError("Błąd zapisu muzyki", e.message); }
});

// ── animacje gry ─────────────────────────────────────────────────────────────
let animationData = { version: 1, entities: {} };
const ANIM_USED_IN_CODE = {
  badziejek: true, alsoomese: true, marewik: true,
  infantry: true, shield: true, tank: true, helicopter: true,
  havoc: true, prisoner: true, player_tank: true
};
const KNOWN_SPRITE_KEYS = new Set();

async function loadAnimationData() {
  try {
    const data = await api("/api/animations");
    animationData = data;
    const man = await api("/api/manifest");
    Object.keys(man.sprites || {}).forEach(k => KNOWN_SPRITE_KEYS.add(k));
    renderAnimationTable();
  } catch (e) {
    showError("Błąd wczytywania animacji", e.message);
  }
}

function renderAnimationTable() {
  const tb = document.getElementById("animationsTableBody");
  tb.innerHTML = "";
  const entFilter = (document.getElementById("animEntityFilter").value || "").toLowerCase();
  const txtFilter = (document.getElementById("animFilter").value || "").toLowerCase();
  const entities = animationData.entities || {};
  let count = 0;

  const entSelect = document.getElementById("animEntityFilter");
  const curEnt = entSelect.value;
  entSelect.innerHTML = '<option value="">Wszystkie byty</option>';
  const entAddSelect = document.getElementById("animAddEntity");
  entAddSelect.innerHTML = '<option value="">Wybierz byt...</option>';
  Object.keys(entities).sort().forEach(eid => {
    entSelect.innerHTML += `<option value="${eid}" ${eid === curEnt ? "selected" : ""}>${eid}</option>`;
    entAddSelect.innerHTML += `<option value="${eid}">${eid}</option>`;
  });

  for (const [eid, ent] of Object.entries(entities)) {
    if (entFilter && eid.toLowerCase() !== entFilter) continue;
    const anims = ent.anims || {};
    const sheet = ent.sheet || "manifest";
    for (const [state, def] of Object.entries(anims)) {
      if (txtFilter && !(`${eid} ${state} ${(def.frames || []).join(" ")}`).toLowerCase().includes(txtFilter)) continue;
      count++;
      const frames = def.frames || [];
      const fps = def.fps || 8;
      const loop = def.loop !== false;
      const usedInCode = ANIM_USED_IN_CODE[eid] ? "tak" : "nie";
      let status = "";
      let statusClass = "text-gray-400";
      if (frames.length === 0) { status = "BRAK KLATEK"; statusClass = "text-red-500 font-bold"; }
      else if (!KNOWN_SPRITE_KEYS.has(frames[0])) { status = "klatka nie w manifeście"; statusClass = "text-orange-500"; }
      else { status = "OK"; statusClass = "text-green-500"; }
      if (!usedInCode) statusClass = "text-gray-500";

      const tr = document.createElement("tr");
      tr.className = "hover:bg-gray-700/30 transition";
      tr.innerHTML = `
        <td class="px-3 py-2 font-mono text-xs text-gray-200 truncate max-w-[120px]">${eid}</td>
        <td class="px-3 py-2 text-xs text-gray-300 font-mono">${state}</td>
        <td class="px-3 py-2 text-xs text-gray-300 truncate max-w-[260px]">${frames.join(", ")}</td>
        <td class="px-3 py-2 text-xs text-gray-300"><input type="number" class="anim-edit w-full bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-ent="${eid}" data-state="${state}" data-field="fps" value="${fps}" step="0.1" min="0.1"></td>
        <td class="px-3 py-2 text-xs text-gray-300"><select class="anim-edit w-full bg-gray-900 border border-gray-600 rounded px-1 py-0.5 text-xs focus:border-blue-500 focus:outline-none" data-ent="${eid}" data-state="${state}" data-field="loop"><option value="true" ${loop ? "selected" : ""}>tak</option><option value="false" ${!loop ? "selected" : ""}>nie</option></select></td>
        <td class="px-3 py-2 text-xs ${statusClass}">${status}</td>
        <td class="px-3 py-2 text-xs"><button class="anim-preview bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white text-xs border border-blue-500/30 rounded px-2 py-1" data-ent="${eid}" data-state="${state}" title="Podgląd animacji">▶ Podgląd</button></td>
        <td class="px-3 py-2 text-xs"><button class="anim-edit-btn bg-green-600/20 hover:bg-green-600 text-green-300 hover:text-white text-xs border border-green-500/30 rounded px-2 py-1" data-ent="${eid}" data-state="${state}" title="Edytuj animację">✎ Edytuj</button></td>
        <td class="px-3 py-2 text-xs"><button class="anim-delete text-red-400 hover:text-red-300 text-xs" data-ent="${eid}" data-state="${state}" title="Usuń stan">✕</button></td>
      `;

      tr.querySelectorAll(".anim-edit").forEach(el => {
        el.onclick = (e) => e.stopPropagation();
        el.onchange = (e) => {
          const field = el.dataset.field;
          const value = el.type === "number" ? parseFloat(el.value) : el.value;
          updateAnimField(eid, state, field, value);
        };
      });
      tr.onclick = () => setAnimEditMode(eid, state);
      tr.querySelector(".anim-delete").onclick = (e) => {
        e.stopPropagation();
        if (confirm(`Usunąć stan "${state}" dla bytu "${eid}"?`)) {
          deleteAnimState(eid, state);
        }
      };
      tr.querySelector(".anim-preview").onclick = (e) => {
        e.stopPropagation();
        selectPreview(eid, state);
      };
      tr.querySelector(".anim-edit-btn").onclick = (e) => {
        e.stopPropagation();
        setAnimEditMode(eid, state);
      };
      tb.appendChild(tr);
    }
  }

  if (count === 0) {
    tb.innerHTML = '<tr><td colspan="8" class="px-3 py-4 text-center text-gray-500 text-xs">Brak animacji pasujących do filtra.</td></tr>';
  }
  document.getElementById("animationsStatus").textContent = `Wyświetlono ${count} stanów animacji`;
}

async function updateAnimField(eid, state, field, value) {
  try {
    const ent = animationData.entities[eid];
    if (!ent) return;
    const anim = ent.anims && ent.anims[state];
    if (!anim) return;
    anim[field] = value;
    await api("/api/animations", { method: "PUT", body: JSON.stringify({ data: animationData }) });
    document.getElementById("animationsStatus").textContent = `Zapisano: ${eid}.${state}.${field}`;
    setTimeout(() => document.getElementById("animationsStatus").textContent = "", 2000);
  } catch (e) { showError("Błąd zapisu animacji", e.message); }
}

async function deleteAnimState(eid, state) {
  try {
    const ent = animationData.entities[eid];
    if (!ent || !ent.anims) return;
    delete ent.anims[state];
    await api("/api/animations", { method: "PUT", body: JSON.stringify({ data: animationData }) });
    renderAnimationTable();
    document.getElementById("animationsStatus").textContent = `Usunięto: ${eid}.${state}`;
    setTimeout(() => document.getElementById("animationsStatus").textContent = "", 2000);
  } catch (e) { showError("Błąd usuwania animacji", e.message); }
}

// ── podgląd animacji ──────────────────────────────────────────────────────
let previewEntity = null;
let previewState = null;
let previewFrame = 0;
let previewPlaying = false;
let previewTimer = null;

function selectPreview(eid, state) {
  previewEntity = eid;
  previewState = state;
  previewFrame = 0;
  previewPlaying = false;
  els.animPreviewPlayBtn.classList.remove("hidden");
  els.animPreviewPauseBtn.classList.add("hidden");
  renderAnimPreview();
}

function stopPreview() {
  previewPlaying = false;
  if (previewTimer) { clearInterval(previewTimer); previewTimer = null; }
  els.animPreviewPlayBtn.classList.remove("hidden");
  els.animPreviewPauseBtn.classList.add("hidden");
}

function renderAnimPreview() {
  const def = previewEntity && previewState
    ? ((animationData.entities[previewEntity] || {}).anims || {})[previewState]
    : null;

  if (!def || !def.frames || def.frames.length === 0) {
    const ctx = els.animPreviewCanvas.getContext("2d");
    ctx.clearRect(0, 0, els.animPreviewCanvas.width, els.animPreviewCanvas.height);
    els.animPreviewFrameIdx.textContent = "0";
    els.animPreviewFrameTotal.textContent = "0";
    els.debugEntity.textContent = previewEntity || "-";
    els.debugState.textContent = previewState || "-";
    els.debugFrames.textContent = "0";
    els.debugFps.textContent = "-";
    els.debugFrameMs.textContent = "-";
    els.debugLoop.textContent = "-";
    els.debugStatus.textContent = "Brak klatek";
    els.debugStatus.className = "text-red-400";
    return;
  }

  const frames = def.frames;
  const fps = def.fps || 8;
  const loop = def.loop !== false;
  const frameMs = 1000 / fps;

  // Render klatki na canvasie
  const canvas = els.animPreviewCanvas;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const frameName = frames[previewFrame % frames.length];
  const img = new Image();
  // obrazy są serwowane przez grę na porcie 8000, nie przez labeler (8765)
  const spritePath = frameName.endsWith(".png")
    ? frameName
    : "assets/sprites/" + frameName + ".png";
  img.src = spritePath.startsWith("http")
    ? spritePath
    : "http://127.0.0.1:8000/" + spritePath;
  img.onload = () => {
    const scale = Math.min(canvas.width / img.width, canvas.height / img.height, 1);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  };
  img.onerror = () => {
    ctx.fillStyle = "#444";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.font = "14px monospace";
    ctx.textAlign = "center";
    ctx.fillText("Brak klatki: " + frameName, canvas.width / 2, canvas.height / 2);
  };

  // Debug info
  els.animPreviewFrameIdx.textContent = (previewFrame % frames.length) + 1;
  els.animPreviewFrameTotal.textContent = frames.length;
  els.debugEntity.textContent = previewEntity;
  els.debugState.textContent = previewState;
  els.debugFrames.textContent = frames.join(", ");
  els.debugFps.textContent = fps;
  els.debugFrameMs.textContent = frameMs.toFixed(0);
  els.debugLoop.textContent = loop ? "tak" : "nie";

  // Sprawdź czy klatki istnieją w manifeście
  const knownMissing = frames.some(f => !KNOWN_SPRITE_KEYS.has(f));
  if (knownMissing) {
    els.debugStatus.textContent = "⚠ Niektóre klatki nie są w manifeście";
    els.debugStatus.className = "text-orange-500";
  } else if (frames.length === 0) {
    els.debugStatus.textContent = "✗ Brak klatek";
    els.debugStatus.className = "text-red-400";
  } else {
    els.debugStatus.textContent = "✓ OK";
    els.debugStatus.className = "text-green-500";
  }

  // Automatyczne przełączanie klatek podczas odtwarzania
  if (previewPlaying && previewTimer) {
    clearInterval(previewTimer);
  }
  if (previewPlaying) {
    previewTimer = setInterval(() => {
      previewFrame++;
      renderAnimPreview();
    }, frameMs);
  }
}

document.getElementById("refreshAnimations").addEventListener("click", loadAnimationData);
document.getElementById("animEntityFilter").addEventListener("change", renderAnimationTable);
document.getElementById("animFilter").addEventListener("input", renderAnimationTable);

// kontrolki podglądu animacji
els.animPreviewPlayBtn.addEventListener("click", () => {
  if (!previewEntity || !previewState) return;
  previewPlaying = true;
  els.animPreviewPlayBtn.classList.add("hidden");
  els.animPreviewPauseBtn.classList.remove("hidden");
  renderAnimPreview();
});
els.animPreviewPauseBtn.addEventListener("click", () => {
  previewPlaying = false;
  els.animPreviewPlayBtn.classList.remove("hidden");
  els.animPreviewPauseBtn.classList.add("hidden");
  renderAnimPreview();
});
els.animPreviewPrevBtn.addEventListener("click", () => {
  if (!previewEntity || !previewState) return;
  previewPlaying = false;
  els.animPreviewPlayBtn.classList.remove("hidden");
  els.animPreviewPauseBtn.classList.add("hidden");
  const def = (animationData.entities[previewEntity] || {}).anims || {};
  const frames = def[previewState]?.frames || [];
  previewFrame = (previewFrame - 1 + frames.length) % frames.length;
  renderAnimPreview();
});
els.animPreviewNextBtn.addEventListener("click", () => {
  if (!previewEntity || !previewState) return;
  previewPlaying = false;
  els.animPreviewPlayBtn.classList.remove("hidden");
  els.animPreviewPauseBtn.classList.add("hidden");
  const def = (animationData.entities[previewEntity] || {}).anims || {};
  const frames = def[previewState]?.frames || [];
  previewFrame = (previewFrame + 1) % frames.length;
  renderAnimPreview();
});

// zatrzymaj podgląd przy zmianie filtry lub tabeli
const _origRender = renderAnimationTable;
window.renderAnimationTable = function() {
  stopPreview();
  _origRender();
};

// ── stan edycji animacji ──────────────────────────────────────────────────────
let editingAnimEid = null;
let editingAnimState = null;

function setAnimEditMode(eid, state) {
  editingAnimEid = eid;
  editingAnimState = state;
  const def = ((animationData.entities[eid] || {}).anims || {})[state];
  if (!def) return;
  els.animAddEntity.value = eid;
  els.animAddState.value = state;
  els.animAddFrames.value = def.frames ? def.frames.join(", ") : "";
  els.animAddFps.value = def.fps || 8;
  els.animAddLoop.value = def.loop !== false ? "true" : "false";
  els.addAnimBtn.textContent = "Zapisz zmiany";
  els.addAnimBtn.classList.remove("bg-blue-600", "hover:bg-blue-500");
  els.addAnimBtn.classList.add("bg-green-600", "hover:bg-green-500");
  els.cancelAnimEditBtn.classList.remove("hidden");
  document.getElementById("animationsStatus").textContent = `Edycja: ${eid}.${state}`;
}

function cancelAnimEdit() {
  editingAnimEid = null;
  editingAnimState = null;
  els.animAddEntity.value = "";
  els.animAddState.value = "";
  els.animAddFrames.value = "";
  els.animAddFps.value = "8";
  els.animAddLoop.value = "true";
  els.addAnimBtn.textContent = "Dodaj stan";
  els.addAnimBtn.classList.remove("bg-green-600", "hover:bg-green-500");
  els.addAnimBtn.classList.add("bg-blue-600", "hover:bg-blue-500");
  els.cancelAnimEditBtn.classList.add("hidden");
  document.getElementById("animationsStatus").textContent = "";
}

async function addAnimState() {
  const eid = els.animAddEntity.value;
  const state = els.animAddState.value.trim();
  const framesText = els.animAddFrames.value.trim();
  const fps = parseFloat(els.animAddFps.value) || 8;
  const loop = els.animAddLoop.value === "true";

  if (!eid || !state || !framesText) {
    showError("Błąd", "Wypełnij byt, nazwę stanu i klatki.");
    return;
  }

  const frames = framesText.split(",").map(f => f.trim()).filter(f => f);
  if (frames.length === 0) {
    showError("Błąd", "Podaj conajmniej jedną klatkę.");
    return;
  }

  const ent = animationData.entities[eid];
  if (!ent) {
    animationData.entities[eid] = { sheet: "manifest", anims: {} };
    animationData.entities[eid].anims = {};
  } else if (!ent.anims) {
    ent.anims = {};
  }

  ent.anims[state] = { frames, fps, loop };

  try {
    await api("/api/animations", { method: "PUT", body: JSON.stringify({ data: animationData }) });
    renderAnimationTable();
    if (editingAnimEid) {
      document.getElementById("animationsStatus").textContent = `Zapisano: ${eid}.${state}`;
    } else {
      document.getElementById("animationsStatus").textContent = `Dodano stan "${state}" dla bytu "${eid}"`;
    }
    setTimeout(() => document.getElementById("animationsStatus").textContent = "", 2000);
    cancelAnimEdit();
  } catch (e) { showError("Błąd zapisu animacji", e.message); }
}

document.getElementById("saveAnimationsBtn").addEventListener("click", async () => {
  try {
    await api("/api/animations", { method: "PUT", body: JSON.stringify({ data: animationData }) });
    document.getElementById("animationsStatus").textContent = "Wszystkie zmiany animacji zapisane.";
    setTimeout(() => document.getElementById("animationsStatus").textContent = "", 2000);
  } catch (e) { showError("Błąd zapisu animacji", e.message); }
});

els.addAnimBtn.addEventListener("click", addAnimState);
els.cancelAnimEditBtn.addEventListener("click", cancelAnimEdit);


  // przełączniki trybu
  els.modeManual.addEventListener("click", () => setMode('manual'));
  els.modeAuto.addEventListener("click", () => setMode('auto'));

  // wyczyść wszystko
  els.clearAllBtn.addEventListener("click", () => {
    boxes = [];
    selectedId = null;
    saveBoxes();
    render();
    setStatus("Wyczyszczono wszystkie prostokąty");
  });

  setMode('manual');

function setStatus(msg) {
  els.status.textContent = msg; 
  console.log("[STATUS]", msg); 
}

// ── wczytywanie arkusza ────────────────────────────────────────────────────
els.sheetInput.addEventListener("change", async (e) => {
  console.log("[INPUT] Zmiana pliku", e.target.files.length ? e.target.files[0].name : "brak");
  const file = e.target.files[0];
  if (!file) return;
  const data = new FormData();
  data.append("file", file);
  try {
    console.log("[LOAD] Wysyłam żądanie do /api/load");
    const res = await fetch(`${API}/api/load`, { method: "POST", body: data });
    if (!res.ok) {
      const txt = await res.text().catch(() => res.statusText);
      throw new Error(`${res.status} ${txt}`);
    }
    const j = await res.json();
    console.log("[LOAD] Odpowiedź:", j);
    boxes = j.boxes || [];
    selectedId = boxes.length ? boxes[0].id : null;
    imgW = j.width; imgH = j.height;
    canvas.width = imgW; canvas.height = imgH;
    wrap.scrollLeft = 0; wrap.scrollTop = 0;
    setStatus(`Wczytano ${file.name} (${imgW}×${imgH}), wykryto ${boxes.length} prostokątów`);
    loadImageFromFile(file);
    render();
  } catch (err) {
    console.error("[LOAD] Błąd:", err);
    showError("Błąd wczytywania", err.message);
  }
});

function loadImageFromFile(file) {
  const url = URL.createObjectURL(file);
  imgEl = new Image();
  imgEl.onload = () => { console.log("[IMG] Obraz załadowany", imgEl.width, "x", imgEl.height); render(); };
  imgEl.onerror = (err) => { console.error("[IMG] Błąd ładowania obrazu:", err); showError("Błąd obrazu", "Nie można wczytać obrazu"); };
  imgEl.src = url;
  console.log("[IMG] Tworzę ObjectURL dla:", file.name);
}

// ── automatyczna detekcja ─────────────────────────────────────────────────
els.detectBtn.addEventListener("click", async () => {
  const minSize = parseInt(els.minSize.value) || 50;
  const bgColor = els.bgMode.value === "color" ? els.bgColor.value : null;
  try {
    console.log("[DETECT] Wysyłam do /api/detect", { min_size: minSize, bg_color: bgColor });
    const j = await api("/api/detect", {
      method: "POST",
      body: JSON.stringify({ min_size: minSize, bg_color: bgColor }),
    });
    console.log("[DETECT] Odpowiedź:", j);
    boxes = j.boxes || [];
    selectedId = boxes.length ? boxes[0].id : null;
    setStatus(`Wykryto ${boxes.length} prostokątów`);
    render();
  } catch (err) {
    showError("Błąd detekcji", err.message);
  }
});

// ── eksport ───────────────────────────────────────────────────────────────
els.exportBtn.addEventListener("click", async () => {
  const req = {
    boxes: boxes.map(b => ({...b})),
    out_dir: null,
    target_dir: els.targetDirInput.value.trim() || null,
    trim: els.trimCb.checked,
    padding: parseInt(els.padInput.value) || 0,
    prefix: els.prefixInput.value || "sprite",
  };
  try {
    console.log("[EXPORT] Wysyłam do /api/export, boxes:", boxes.length);
    const j = await api("/api/export", {
      method: "POST",
      body: JSON.stringify(req),
    });
    console.log("[EXPORT] Odpowiedź:", j);
    if (j.status === "ok") {
      els.exportResult.classList.remove("hidden");
      els.exportResult.innerHTML = `
        Eksport zakończony: ${j.count>1?`${j.count+1} pliki`:'1 plik'} w <b>${j.out_dir}</b>
        <ul>${j.manifest.map(m => `<li>${m.file}</li>`).join("")}</ul>
      `;
      setStatus(`Wyeksportowano ${j.count} sprite'ów`);
    }
  } catch (err) {
    showError("Błąd eksportu", err.message);
  }
});

// ── backend: zapisz boxes ─────────────────────────────────────────────────
async function saveBoxes() {
  try {
    await api("/api/boxes", {
      method: "POST",
      body: JSON.stringify({ boxes }),
    });
  } catch (e) {
    // ignoruj — sesja lokalna jest głównym źródłem
  }
}

// ── renderowanie ──────────────────────────────────────────────────────────
function render() {
  console.log("[RENDER] Wywoływane, imgEl:", !!imgEl, "boxes:", boxes.length);
  if (!imgEl) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(imgEl, 0, 0);

  // tło przezroczyste — siatka dla lepszej widoczności
  ctx.save();
  ctx.fillStyle = "#000";
  ctx.globalAlpha = 0.15;
  const g = 20;
  for (let x = 0; x < imgW; x += g) ctx.fillRect(x, 0, 1, imgH);
  for (let y = 0; y < imgH; y += g) ctx.fillRect(0, y, imgW, 1);
  ctx.restore();

  boxes.forEach(b => {
    drawBox(b, b.id === selectedId);
  });

  // nowy prostokąt w trakcie rysowania
  if (newBoxStart) {
    ctx.strokeStyle = "#4a90e2";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(newBoxStart.x, newBoxStart.y, drag.newW, drag.newH);
    ctx.setLineDash([]);
  }

  renderBoxList();
}

function drawBox(b, selected) {
  ctx.strokeStyle = b.color || "#4a90e2";
  ctx.lineWidth = 2;
  ctx.strokeRect(b.x, b.y, b.w, b.h);

  // etykieta
  ctx.fillStyle = "#fff";
  ctx.font = "12px sans-serif";
  ctx.fillText(`${b.name}`, b.x + 3, b.y > 14 ? b.y - 5 : b.y + 14);
  ctx.fillStyle = b.color || "#4a90e2";
  ctx.fillRect(b.x + 3, b.y > 14 ? b.y - 9 : b.y + 15, 3, 3);

  if (selected) {
    drawHandles(b);
  }
}

function drawHandles(b) {
  const hs = HANDLE_SIZE / 2;
  const pts = [
    {key:"nw", x:b.x, y:b.y}, {key:"n", x:b.x+b.w/2, y:b.y}, {key:"ne", x:b.x+b.w, y:b.y},
    {key:"w", x:b.x, y:b.y+b.h/2}, {key:"e", x:b.x+b.w, y:b.y+b.h/2},
    {key:"sw", x:b.x, y:b.y+b.h}, {key:"s", x:b.x+b.w/2, y:b.y+b.h}, {key:"se", x:b.x+b.w, y:b.y+b.h},
  ];
  pts.forEach(p => {
    ctx.fillStyle = "#4a90e2";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.fillRect(p.x - hs, p.y - hs, HANDLE_SIZE, HANDLE_SIZE);
    ctx.strokeRect(p.x - hs, p.y - hs, HANDLE_SIZE, HANDLE_SIZE);
  });
}

// ── UI panel boczny ───────────────────────────────────────────────────────
function renderBoxList() {
  const list = els.boxList;
  list.innerHTML = "";
  const tags = ["idle", "run", "shoot", "jump", "crouch", "hit", "death", "attack"];
  boxes.forEach(b => {
    const div = document.createElement("div");
    div.className = `box-item ${b.id === selectedId ? "selected" : ""}`;
    div.innerHTML = `
      <span class="id">#${b.id.slice(0,4)}</span>
      <span class="name">${b.name}</span>
      <span class="dims">${b.x},${b.y} ${b.w}×${b.h}</span>
      <select class="tag-select text-xs bg-gray-700 border border-gray-600 rounded px-1 py-0.5" data-id="${b.id}">
        ${tags.map(t => `<option value="${t}" ${b.tag === t ? "selected" : ""}>${t}</option>`).join("")}
      </select>
      <input type="text" class="char-input text-xs bg-gray-700 border border-gray-600 rounded px-1 py-0.5 w-16" value="${b.character || "hero"}" data-id="${b.id}" placeholder="postać">
    `;
    div.onclick = () => { selectedId = b.id; render(); };
    // podpięcie zdarzeń dla select i input wewnątrz elementu
    const tagSel = div.querySelector(".tag-select");
    const charInp = div.querySelector(".char-input");
    tagSel.onchange = (e) => {
      const box = boxes.find(x => x.id === e.target.dataset.id);
      if (box) { box.tag = e.target.value; saveBoxes(); }
    };
    charInp.onchange = (e) => {
      const box = boxes.find(x => x.id === e.target.dataset.id);
      if (box) { box.character = e.target.value; saveBoxes(); }
    };
    list.appendChild(div);
  });
  renderEditPanel();
}

function renderEditPanel() {
  const b = boxes.find(x => x.id === selectedId);
  const has = !!b;
  [els.editName, els.editX, els.editY, els.editW, els.editH, els.editColor, els.applyEdit, els.editTag, els.editCharacter].forEach(el => el.disabled = !has);
  if (!b) return;
  els.editName.value = b.name;
  els.editX.value = b.x; els.editY.value = b.y;
  els.editW.value = b.w; els.editH.value = b.h;
  els.editColor.value = b.color || "#4a90e2";
  els.editTag.value = b.tag || "idle";
  els.editCharacter.value = b.character || "hero";
}

els.applyEdit.addEventListener("click", () => {
  const b = boxes.find(x => x.id === selectedId);
  if (!b) return;
  b.name = els.editName.value || b.name;
  b.x = parseInt(els.editX.value) || 0;
  b.y = parseInt(els.editY.value) || 0;
  b.w = Math.max(1, parseInt(els.editW.value) || 1);
  b.h = Math.max(1, parseInt(els.editH.value) || 1);
  b.color = els.editColor.value;
  b.tag = els.editTag.value || "idle";
  b.character = els.editCharacter.value || "hero";
  saveBoxes();
  render();
});

els.deleteSelected.addEventListener("click", () => {
  boxes = boxes.filter(x => x.id !== selectedId);
  selectedId = boxes.length ? boxes[0].id : null;
  saveBoxes();
  render();
});

els.mergeSelected.addEventListener("click", () => {
  const sel = boxes.filter(x => x.id === selectedId);
  if (sel.length < 2) { setStatus("Zaznacz przynajmniej 2 prostokąty (Shift+klik)"); return; }
  const xs = sel.map(s => s.x), ys = sel.map(s => s.y);
  const ws = sel.map(s => s.x + s.w), hs = sel.map(s => s.y + s.h);
  const merged = {
    id: crypto.randomUUID(),
    x: Math.min(...xs), y: Math.min(...ys),
    w: Math.max(...ws) - Math.min(...xs),
    h: Math.max(...hs) - Math.min(...ys),
    name: "merged",
    tag: sel[0].tag || "idle",
    character: sel[0].character || "hero",
    color: sel[0].color || "#4a90e2",
  };
  boxes = boxes.filter(x => !sel.includes(x));
  boxes.push(merged);
  selectedId = merged.id;
  saveBoxes();
  render();
});

els.clearSelection.addEventListener("click", () => { selectedId = null; render(); });

// ── interakcja myszy ──────────────────────────────────────────────────────
function getBoxAt(x, y) {
  // sprawdź od końca (na wierzchu)
  for (let i = boxes.length - 1; i >= 0; i--) {
    const b = boxes[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

function getHandleAt(b, x, y) {
  const hs = HANDLE_SIZE / 2 + 4;
  const pts = [
    {key:"nw", x:b.x, y:b.y}, {key:"n", x:b.x+b.w/2, y:b.y}, {key:"ne", x:b.x+b.w, y:b.y},
    {key:"w", x:b.x, y:b.y+b.h/2}, {key:"e", x:b.x+b.w, y:b.y+b.h/2},
    {key:"sw", x:b.x, y:b.y+b.h}, {key:"s", x:b.x+b.w/2, y:b.y+b.h}, {key:"se", x:b.x+b.w, y:b.y+b.h},
  ];
  for (const p of pts) {
    if (Math.abs(x - p.x) <= hs && Math.abs(y - p.y) <= hs) return p.key;
  }
  return null;
}

function canvasCoord(px, py) {
  const rect = canvas.getBoundingClientRect();
  const cx = px - rect.left + wrap.scrollLeft;
  const cy = py - rect.top + wrap.scrollTop;
  return { x: Math.round(cx), y: Math.round(cy) };
}

canvas.addEventListener("mousedown", (e) => {
  if (e.button !== 0) return;
  const {x, y} = canvasCoord(e.clientX, e.clientY);

  // w trybie automatycznym canvas nie tworzy nowych prostokątów
  if (mode === 'auto') {
    // można tylko przesuwać / resize zaznaczony box
    const b = boxes.find(bb => bb.id === selectedId);
    if (b && selectedId) {
      const h = getHandleAt(b, x, y);
      if (h) {
        drag = { mode: "resize", boxId: selectedId, handle: h, startX: x, startY: y,
                 origX: b.x, origY: b.y, origW: b.w, origH: b.h };
        render();
        return;
      }
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        drag = { mode: "move", boxId: selectedId, startX: x, startY: y,
                 origX: b.x, origY: b.y };
        render();
        return;
      }
    }
    return;
  }

  // jeśli jest zaznaczony box, sprawdź uchwyty
  const b = boxes.find(bb => bb.id === selectedId);
  if (b && selectedId) {
    const h = getHandleAt(b, x, y);
    if (h) {
      drag = { mode: "resize", boxId: selectedId, handle: h, startX: x, startY: y,
               origX: b.x, origY: b.y, origW: b.w, origH: b.h };
      render();
      return;
    }
    // przesuwanie całego boxa
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      drag = { mode: "move", boxId: selectedId, startX: x, startY: y,
               origX: b.x, origY: b.y };
      render();
      return;
    }
  }

  // nowy box
  newBoxStart = { x, y };
  drag = { mode: "new", startX: x, startY: y };
  render();
});

window.addEventListener("mousemove", (e) => {
  if (!drag) return;
  const {x, y} = canvasCoord(e.clientX, e.clientY);

  if (drag.mode === "move") {
    const b = boxes.find(bb => bb.id === drag.boxId);
    if (b) {
      b.x = drag.origX + (x - drag.startX);
      b.y = drag.origY + (y - drag.startY);
    }
  } else if (drag.mode === "resize") {
    const b = boxes.find(bb => bb.id === drag.boxId);
    if (!b) return;
    const dx = x - drag.startX;
    const dy = y - drag.startY;
    const h = drag.handle;
    if (h.includes("w")) { b.x = drag.origX + dx; b.w = drag.origW - dx; }
    if (h.includes("e")) b.w = drag.origW + dx;
    if (h.includes("n")) { b.y = drag.origY + dy; b.h = drag.origH - dy; }
    if (h.includes("s")) b.h = drag.origH + dy;
    if (b.w < 5) { if(h.includes("w")) b.x -= (5 - b.w); b.w = 5; }
    if (b.h < 5) { if(h.includes("n")) b.y -= (5 - b.h); b.h = 5; }
  } else if (drag.mode === "new") {
    drag.newW = x - drag.startX;
    drag.newH = y - drag.startY;
  }
  render();
});

window.addEventListener("mouseup", (e) => {
  if (!drag) return;
  if (drag.mode === "new" && drag.newW && drag.newH) {
    const w = Math.abs(drag.newW), h = Math.abs(drag.newH);
    if (w > 5 && h > 5) {
      const b = {
        id: crypto.randomUUID(),
        x: drag.newW > 0 ? drag.startX : drag.startX + drag.newW,
        y: drag.newH > 0 ? drag.startY : drag.startY + drag.newH,
        w, h,
        name: `sprite_${String(boxes.length + 1).padStart(3, '0')}`,
        color: "#4a90e2",
      };
      boxes.push(b);
      selectedId = b.id;
    }
  }
  drag = null;
  newBoxStart = null;
  saveBoxes();
  render();
});

// usuwanie klawiszem Delete
window.addEventListener("keydown", (e) => {
  if (e.key === "Delete" && selectedId) {
    boxes = boxes.filter(x => x.id !== selectedId);
    selectedId = boxes.length ? boxes[0].id : null;
    saveBoxes();
    render();
  }
});

// ── inicjalizacja ──────────────────────────────────────────────────────────────
async function init() {
  // spróbuj wczytać sesję z backendu
  try {
    const data = await api("/api/boxes");
    boxes = data.boxes || [];
  } catch (e) {
    setStatus("Brak połączenia z backendem. Uruchom main.py");
  }

  render();

  // wyczyść wynik eksportu po interakcji
  [els.sheetInput, els.detectBtn, els.exportBtn].forEach(el => {
    el.addEventListener("click", () => els.exportResult.classList.add("hidden"));
  });

  // zamknij panel eksportu
  els.exportCloseBtn.addEventListener("click", () => {
    els.exportResult.classList.add("hidden");
  });

  // przełączniki trybu
  els.modeManual.addEventListener("click", () => setMode('manual'));
  els.modeAuto.addEventListener("click", () => setMode('auto'));

  // wyczyść wszystko
  els.clearAllBtn.addEventListener("click", () => {
    boxes = [];
    selectedId = null;
    saveBoxes();
    render();
    setStatus("Wyczyszczono wszystkie prostokąty");
  });

  setMode('manual');
}

// ── start ─────────────────────────────────────────────────────────────────
init();
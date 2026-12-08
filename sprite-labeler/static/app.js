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
  sheetInput: document.getElementById("sheetInput"),
  detectBtn: document.getElementById("detectBtn"),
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
};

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

// ── inicjalizacja ──────────────────────────────────────────────────────────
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
}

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

// ── start ─────────────────────────────────────────────────────────────────
init();

#!/usr/bin/env python3
"""Sprite Labeler — lokalne narzędzie WWW do oznaczania i wycinania sprite'ów ze spritesheeta."""

import argparse
import json
import os
import sys
import uuid
from pathlib import Path
from typing import Any, List, Optional, Tuple

import numpy as np
from PIL import Image
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ── ścieżki do plików JS z danymi dla gry (bez serwera, file://) ──
GAME_JS_DATA_DIR = Path(r"C:/AI/FPS/js/data")

# Flaga testowa — gdy True, endpointy PUT nie nadpisują plików gry (chroni przed testami labelera)
TESTING = os.environ.get("TESTING", "").lower() == "true"


def save_json_to_game(path: Path, data: dict):
    """Zapisuje JSON do pliku gry, chyba że jesteśmy w trybie testowym."""
    if TESTING:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


# Stan w pamięci dla trybu testowego — endpointy PUT zapisują tu dane,
# a GET czyta stąd, żeby testy nie nadpisywały plików gry
_test_data: dict = {}


def clean_paths(obj):
    """Rekurencyjnie zamienia backslashy na forward slashes i dodaje prefix assets/ do ścieżek sprite'ów."""
    if isinstance(obj, dict):
        result = {}
        for k, v in obj.items():
            if k == 'path' and isinstance(v, str):
                v = v.replace('\\', '/')
                if not v.startswith('assets/') and not v.startswith('http'):
                    v = 'assets/' + v
                result[k] = v
            else:
                result[k] = clean_paths(v)
        return result
    if isinstance(obj, list):
        return [clean_paths(item) for item in obj]
    return obj


def write_js_data(var_name: str, data: dict, path: Path):
    """Zapisuje dane jako plik JS z window.ZMIENNA = {...} dla gry bez serwera."""
    if TESTING:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        f'// Wygenerowane z panelu labeler — edytuj przez PUT /api/*\n'
        f'window.{var_name} = ' + json.dumps(clean_paths(data), ensure_ascii=False, indent=2) + ';\n',
        encoding='utf-8'
    )

# ── ścieżki aplikacji ────────────────────────────────────────────────────────
BASE_DIR = Path(__file__).resolve().parent
WORK_DIR = BASE_DIR / "work"
EXPORT_DIR = BASE_DIR / "exports"
STATIC_DIR = BASE_DIR / "static"
SESSION_FILE = WORK_DIR / "session.json"

WORK_DIR.mkdir(parents=True, exist_ok=True)
EXPORT_DIR.mkdir(parents=True, exist_ok=True)
STATIC_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="Sprite Labeler", version="1.0.0")

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
app.mount("/assets", StaticFiles(directory=Path(r"C:/AI/FPS/assets")), name="assets")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── model danych ─────────────────────────────────────────────────────────────
class Box(BaseModel):
    id: str
    x: int
    y: int
    w: int
    h: int
    name: str
    tag: Optional[str] = "idle"
    character: Optional[str] = "hero"
    color: Optional[str] = None

class BoxUpdate(BaseModel):
    boxes: List[Box]

class DetectRequest(BaseModel):
    min_size: int = 50
    bg_color: Optional[str] = None
    trim: bool = True
    padding: int = 0

class ExportRequest(BaseModel):
    boxes: List[Box]
    out_dir: Optional[str] = None
    target_dir: Optional[str] = None  # np. C:/AI/FPS/assets/sprites
    trim: bool = True
    padding: int = 0
    prefix: str = "sprite"

# ── stan globalny ────────────────────────────────────────────────────────────
current_sheet: Optional[Image.Image] = None
current_sheet_path: Optional[str] = None
current_sheet_b64: Optional[str] = None


def load_session() -> dict:
    if SESSION_FILE.exists():
        with open(SESSION_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"sheet": None, "boxes": []}


def save_session(data: dict):
    with open(SESSION_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def image_to_b64(img: Image.Image) -> str:
    import io, base64
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("ascii")


# ── detekcja automatyczna prostokątów ────────────────────────────────────────
def detect_boxes(img: Image.Image, min_size: int = 50,
                 bg_color: Optional[str] = None) -> List[Tuple[int, int, int, int]]:
    """Wykrywa spójne regiony zawartości na podstawie alfa lub koloru tła.
    Zwraca listę (x, y, w, h)."""
    arr = np.array(img.convert("RGBA"))
    h, w = arr.shape[:2]
    rgb = arr[:, :, :3].astype(int)
    alpha = arr[:, :, 3]

    # Maska zawartości
    if bg_color:
        # kolor tła podany jako #RRGGBB
        bg = tuple(int(bg_color[i:i+2], 16) for i in (1, 3, 5))
        diff = np.abs(rgb - np.array(bg)).sum(axis=2)
        content = (diff > 30) & (alpha > 128)
    else:
        content = alpha > 128

    # BFS po 4-sąsiedztwie
    visited = np.zeros((h, w), dtype=bool)
    boxes: List[Tuple[int, int, int, int]] = []

    for y in range(h):
        for x in range(w):
            if content[y, x] and not visited[y, x]:
                # BFS
                stack = [(y, x)]
                visited[y, x] = True
                min_y, max_y = y, y
                min_x, max_x = x, x
                while stack:
                    cy, cx = stack.pop()
                    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                        ny, nx = cy+dy, cx+dx
                        if 0 <= ny < h and 0 <= nx < w:
                            if content[ny, nx] and not visited[ny, nx]:
                                visited[ny, nx] = True
                                stack.append((ny, nx))
                                min_y = min(min_y, ny); max_y = max(max_y, ny)
                                min_x = min(min_x, nx); max_x = max(max_x, nx)
                bw = max_x - min_x + 1
                bh = max_y - min_y + 1
                if bw * min_size >= min_size and bh * min_size >= min_size:
                    # filtr minimalny: obie wymiary >= sqrt(min_size) roughly
                    if bw >= 5 and bh >= 5:
                        boxes.append((min_x, min_y, bw, bh))
    return boxes


# ── endpointy ────────────────────────────────────────────────────────────────
@app.get("/", response_class=HTMLResponse)
def index():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/sheet")
def get_sheet():
    if current_sheet is None:
        raise HTTPException(status_code=404, detail="Brak wczytanego arkusza")
    return {
        "path": current_sheet_path,
        "width": current_sheet.width,
        "height": current_sheet.height,
        "b64": current_sheet_b64,
    }


@app.post("/api/load")
async def load_sheet(file: UploadFile = File(...)):
    global current_sheet, current_sheet_path, current_sheet_b64
    data = await file.read()
    img = Image.open(io:=__import__("io").BytesIO(data)).convert("RGBA")
    current_sheet = img
    current_sheet_path = file.filename or f"upload_{uuid.uuid4().hex}.png"
    current_sheet_b64 = image_to_b64(img)

    # Bez automatycznej detekcji — prostokąty pojawiają się tylko po kliknięciu „Wykryj automatycznie”
    session = {"sheet": current_sheet_path, "boxes": []}
    save_session(session)
    return {"boxes": [], "width": img.width, "height": img.height}


@app.get("/api/boxes")
def get_boxes():
    session = load_session()
    return {"boxes": session.get("boxes", [])}


@app.post("/api/boxes")
def put_boxes(update: BoxUpdate):
    session = load_session()
    session["boxes"] = [b.model_dump() for b in update.boxes]
    save_session(session)
    return {"status": "ok", "count": len(update.boxes)}


# ── manifest sprite'ów gry (assets/sprites/manifest.json) ──────────────────
GAME_MANIFEST_PATH = Path(r"C:/AI/FPS/assets/sprites/manifest.json")


def _load_game_manifest() -> dict:
    if TESTING and "manifest" in _test_data:
        return _test_data["manifest"]
    if GAME_MANIFEST_PATH.exists():
        try:
            with open(GAME_MANIFEST_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {"sprites": {}}


def _save_game_manifest(data: dict):
    if TESTING:
        _test_data["manifest"] = data
        return
    GAME_MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(GAME_MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


@app.get("/api/manifest")
def get_manifest():
    return _load_game_manifest()


class ManifestEntryUpdate(BaseModel):
    key: str
    path: Optional[str] = None
    character: Optional[str] = None
    tag: Optional[str] = None
    frame: Optional[Any] = None


@app.put("/api/manifest/{key}")
def put_manifest_entry(key: str, upd: ManifestEntryUpdate):
    data = _load_game_manifest()
    sprites = data.setdefault("sprites", {})
    if key not in sprites:
        sprites[key] = {}
    entry = sprites[key]
    if upd.path is not None:
        entry["path"] = upd.path
    if upd.character is not None:
        entry["character"] = upd.character
    if upd.tag is not None:
        entry["tag"] = upd.tag
    if upd.frame is not None:
        entry["frame"] = upd.frame
    _save_game_manifest(data)
    return {"status": "ok", "key": key, "entry": entry}


@app.delete("/api/manifest/{key}")
def delete_manifest_entry(key: str):
    data = _load_game_manifest()
    sprites = data.get("sprites", {})
    if key in sprites:
        del sprites[key]
        _save_game_manifest(data)
        return {"status": "ok", "deleted": key}
    raise HTTPException(status_code=404, detail=f"Klucz {key} nie istnieje w manifeście")


@app.post("/api/detect")
def detect(req: DetectRequest):
    if current_sheet is None:
        raise HTTPException(status_code=404, detail="Brak wczytanego arkusza")
    boxes = detect_boxes(current_sheet, min_size=req.min_size, bg_color=req.bg_color)
    session = load_session()
    session["boxes"] = []
    for i, (x, y, wd, hgt) in enumerate(boxes):
        session["boxes"].append({
            "id": str(uuid.uuid4()),
            "x": x, "y": y, "w": wd, "h": hgt,
            "name": f"sprite_{i+1:03d}",
            "tag": "idle",
            "character": "hero",
            "color": None,
        })
    save_session(session)
    return {"boxes": session["boxes"]}


@app.post("/api/export")
def export(req: ExportRequest):
    if current_sheet is None:
        raise HTTPException(status_code=404, detail="Brak wczytanego arkusza")

    # Cel eksportu: target_dir > out_dir > EXPORT_DIR
    base_dir = Path(req.target_dir) if req.target_dir else (Path(req.out_dir) if req.out_dir else EXPORT_DIR)
    base_dir.mkdir(parents=True, exist_ok=True)

    manifest = []
    for b in req.boxes:
        x, y, wd, hgt = b.x, b.y, b.w, b.h
        # opcjonalne trim (usuń przezroczyste obramowanie)
        box = current_sheet.crop((x, y, x + wd, y + hgt))
        if req.trim:
            arr = np.array(box)
            alpha = arr[:, :, 3]
            ys, xs = np.where(alpha > 0)
            if len(xs) == 0:
                continue
            x0, x1 = xs.min(), xs.max() + 1
            y0, y1 = ys.min(), ys.max() + 1
            box = box.crop((x0, y0, x1, y1))

        # padding
        if req.padding > 0:
            padded = Image.new("RGBA", (box.width + 2*req.padding, box.height + 2*req.padding), (0,0,0,0))
            padded.paste(box, (req.padding, req.padding))
            box = padded

        # struktura: <base_dir>/<character>/<tag>/
        character = "".join(c for c in (b.character or "hero") if c.isalnum() or c in ("_", "-")) or "hero"
        tag = "".join(c for c in (b.tag or "idle") if c.isalnum() or c in ("_", "-")) or "idle"
        tag_dir = base_dir / character / tag
        tag_dir.mkdir(parents=True, exist_ok=True)

        safe_name = "".join(c for c in b.name if c.isalnum() or c in ("_", "-")) or "sprite"
        fname = f"{req.prefix}_{safe_name}_{b.id[:8]}.png"
        fpath = tag_dir / fname
        box.save(fpath, format="PNG")

        manifest.append({
            "file": fname,
            "path": str(fpath.relative_to(base_dir)),  # np. hero/idle/sprite_xxx.png
            "character": character,
            "tag": tag,
            "id": b.id,
            "name": b.name,
            "x": x, "y": y, "w": wd, "h": hgt,
            "exported_w": box.width,
            "exported_h": box.height,
        })

    manifest_path = base_dir / "manifest.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump({"sprites": manifest, "base_dir": str(base_dir)}, f, ensure_ascii=False, indent=2)

    # ── Aktualizuj manifest gry (assets/sprites/manifest.json) ──
    # Klucz = nazwa boxa (np. badziejek_idle1), ktora gra uzywa w SpriteSheet.images[key]
    game_manifest_path = Path(r'C:/AI/FPS/assets/sprites/manifest.json')
    game_assets_dir = Path(r'C:/AI/FPS/assets')
    game_manifest = {'sprites': {}}
    if game_manifest_path.exists():
        try:
            with open(game_manifest_path, 'r', encoding='utf-8') as f:
                game_manifest = json.load(f)
        except Exception:
            game_manifest = {'sprites': {}}

    for b in req.boxes:
        character = "".join(c for c in (b.character or "hero") if c.isalnum() or c in ("_", "-")) or "hero"
        tag = "".join(c for c in (b.tag or "idle") if c.isalnum() or c in ("_", "-")) or "idle"
        safe_name = "".join(c for c in b.name if c.isalnum() or c in ("_", "-")) or "sprite"
        fname = f"{req.prefix}_{safe_name}_{b.id[:8]}.png"
        fpath = base_dir / character / tag / fname

        try:
            rel_path = fpath.relative_to(game_assets_dir)
        except ValueError:
            rel_path = fpath
        rel_path_str = str(rel_path).replace("\\", "/")

        game_manifest['sprites'][safe_name] = {
            "path": rel_path_str,
            "character": character,
            "tag": tag,
            "frame": None,
        }

    with open(game_manifest_path, 'w', encoding='utf-8') as f:
        json.dump(game_manifest, f, ensure_ascii=False, indent=2)

    return {"status": "ok", "out_dir": str(base_dir), "count": len(manifest), "manifest": manifest}



# ── enemy types & levels ──────────────────────────────────────────────────
ENEMIES_PATH = Path(r"C:/AI/FPS/assets/enemies.json")
LEVELS_DIR = Path(r"C:/AI/FPS/assets/levels")

# ── nowe definicje gry (heroes, pows, slug_tanks) ─────────────────────────
HEROES_PATH = Path(r"C:/AI/FPS/assets/heroes.json")
POWS_PATH = Path(r"C:/AI/FPS/assets/pows.json")
SLUG_TANKS_PATH = Path(r"C:/AI/FPS/assets/slug_tanks.json")


class EnemyTypesUpdate(BaseModel):
    data: dict


@app.get("/api/enemy-types")
def get_enemy_types():
    if TESTING and "enemy_types" in _test_data:
        return _test_data["enemy_types"]
    if ENEMIES_PATH.exists():
        with open(ENEMIES_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"enemyTypes": {}, "bosses": {}}


@app.put("/api/enemy-types")
def put_enemy_types(req: EnemyTypesUpdate):
    if TESTING:
        _test_data["enemy_types"] = req.data
    save_json_to_game(ENEMIES_PATH, req.data)
    write_js_data("ENEMY_TYPES", req.data, GAME_JS_DATA_DIR / "enemies.js")
    return {"status": "ok"}


@app.get("/api/levels/{name}")
def get_level(name: str):
    if TESTING and "levels" in _test_data and name in _test_data["levels"]:
        return _test_data["levels"][name]
    p = LEVELS_DIR / f"{name}.json"
    if p.exists():
        with open(p, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"width": 31600, "height": 540, "boss": None, "enemies": []}


@app.put("/api/levels/{name}")
def put_level(name: str, req: EnemyTypesUpdate):
    if TESTING:
        _test_data.setdefault("levels", {})[name] = req.data
    save_json_to_game(LEVELS_DIR / f"{name}.json", req.data)
    write_js_data("LEVEL_DATA", req.data, GAME_JS_DATA_DIR / "levels.js")
    return {"status": "ok"}


# ── muzyka gry ──────────────────────────────────────────────────────────────
MUSIC_PATH = Path(r"C:/AI/FPS/assets/music.json")


@app.get("/api/music")
def get_music():
    if TESTING and "music" in _test_data:
        return _test_data["music"]
    if MUSIC_PATH.exists():
        with open(MUSIC_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"music": []}


@app.put("/api/music")
def put_music(req: EnemyTypesUpdate):
    if TESTING:
        _test_data["music"] = req.data
    save_json_to_game(MUSIC_PATH, req.data)
    write_js_data("MUSIC", req.data, GAME_JS_DATA_DIR / "music.js")
    return {"status": "ok"}


# ── animacje gry ────────────────────────────────────────────────────────────
ANIMATIONS_PATH = Path(r"C:/AI/FPS/assets/sprites/animations.json")


@app.get("/api/animations")
def get_animations():
    if TESTING and "animations" in _test_data:
        return _test_data["animations"]
    if ANIMATIONS_PATH.exists():
        with open(ANIMATIONS_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"version": 1, "entities": {}}


@app.put("/api/animations")
def put_animations(req: EnemyTypesUpdate):
    if TESTING:
        _test_data["animations"] = req.data
    save_json_to_game(ANIMATIONS_PATH, req.data)
    return {"status": "ok"}


# uruchomienie bezpośrednie: python main.py --input sheet.png
if __name__ == "__main__":
    import uvicorn
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=str, default=None, help="Ścieżka do spritesheeta przy starcie")
    parser.add_argument("--host", type=str, default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()

    if args.input:
        p = Path(args.input)
        if p.exists():
            current_sheet = Image.open(p).convert("RGBA")
            current_sheet_path = str(p)
            current_sheet_b64 = image_to_b64(current_sheet)
            detected = detect_boxes(current_sheet)
            session = {"sheet": str(p), "boxes": []}
            for i, (x, y, wd, hgt) in enumerate(detected):
                session["boxes"].append({
                    "id": str(uuid.uuid4()),
                    "x": x, "y": y, "w": wd, "h": hgt,
                    "name": f"sprite_{i+1:03d}",
                })
            save_session(session)
            print(f"Wczytano {p.name}: {current_sheet.width}x{current_sheet.height}, wykryto {len(detected)} prostokątów")
        else:
            print(f"Plik nie istnieje: {p}", file=sys.stderr)

    uvicorn.run(app, host=args.host, port=args.port)


# ── heroes ────────────────────────────────────────────────────────────────
@app.get("/api/heroes")
def get_heroes():
    if TESTING and "heroes" in _test_data:
        return _test_data["heroes"]
    if HEROES_PATH.exists():
        with open(HEROES_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"heroes": {}}


@app.put("/api/heroes")
def put_heroes(req: EnemyTypesUpdate):
    if TESTING:
        _test_data["heroes"] = req.data
    save_json_to_game(HEROES_PATH, req.data)
    write_js_data("HEROES", req.data, GAME_JS_DATA_DIR / "heroes.js")
    return {"status": "ok"}


# ── pows ──────────────────────────────────────────────────────────────────
@app.get("/api/pows")
def get_pows():
    if TESTING and "pows" in _test_data:
        return _test_data["pows"]
    if POWS_PATH.exists():
        with open(POWS_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"pows": []}


@app.put("/api/pows")
def put_pows(req: EnemyTypesUpdate):
    if TESTING:
        _test_data["pows"] = req.data
    save_json_to_game(POWS_PATH, req.data)
    write_js_data("POWS", req.data, GAME_JS_DATA_DIR / "pows.js")
    return {"status": "ok"}


# ── slug tanks ────────────────────────────────────────────────────────────
@app.get("/api/slug-tanks")
def get_slug_tanks():
    if TESTING and "slug_tanks" in _test_data:
        return _test_data["slug_tanks"]
    if SLUG_TANKS_PATH.exists():
        with open(SLUG_TANKS_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"slugTanks": []}


@app.put("/api/slug-tanks")
def put_slug_tanks(req: EnemyTypesUpdate):
    if TESTING:
        _test_data["slug_tanks"] = req.data
    save_json_to_game(SLUG_TANKS_PATH, req.data)
    write_js_data("SLUG_TANKS", req.data, GAME_JS_DATA_DIR / "slug_tanks.js")
    return {"status": "ok"}

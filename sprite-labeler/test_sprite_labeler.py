"""Testy jednostkowe dla Sprite Labeler (FastAPI + Pillow + numpy).

Uruchomienie:
    cd C:/AI/FPS/sprite-labeler
    python -m pytest test_sprite_labeler.py -v
"""

import io
import json
import os
import tempfile
from pathlib import Path
from unittest.mock import patch

# Ustaw TESTING przed importem main, aby endpointy PUT nie nadpisywały plików gry
os.environ["TESTING"] = "true"

import numpy as np
from PIL import Image
from fastapi.testclient import TestClient

import main
from main import app, detect_boxes, ENEMIES_PATH, LEVELS_DIR

client = TestClient(app)

# ── pomocnicze ────────────────────────────────────────────────────────────────

def make_test_sheet(rects, size=(300, 200), bg=(0, 0, 0, 0)):
    """Tworzy PNG w pamięci z prostokątami o podanych (x, y, w, h, kolor)."""
    img = Image.new("RGBA", size, bg)
    for x, y, w, h, color in rects:
        for dy in range(h):
            for dx in range(w):
                img.putpixel((x + dx, y + dy), color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf


# ── testy funkcji detekcji ────────────────────────────────────────────────────

def test_detect_boxes_alpha():
    """Wykrywa 3 prostokąty na przezroczystym tle (detekcja po kanale alfa)."""
    buf = make_test_sheet([
        (10, 10, 60, 80, (255, 0, 0, 255)),
        (100, 30, 50, 50, (0, 255, 0, 255)),
        (180, 90, 40, 70, (0, 0, 255, 255)),
    ])
    img = Image.open(buf).convert("RGBA")
    boxes = detect_boxes(img, min_size=50)
    assert len(boxes) == 3, f"Oczekiwano 3 prostokątów, wykryto {len(boxes)}: {boxes}"
    # Każdy prostokąt powinien mieć wymiary >= 5x5
    for x, y, w, h in boxes:
        assert w >= 5 and h >= 5


def test_detect_boxes_bg_color():
    """Wykrywa prostokąty na wskazanym kolorze tła."""
    buf = make_test_sheet([
        (10, 10, 40, 40, (255, 0, 0, 255)),
    ], bg=(0, 0, 0, 255))  # czarne tło
    img = Image.open(buf).convert("RGBA")
    boxes = detect_boxes(img, min_size=50, bg_color="#000000")
    assert len(boxes) == 1
    assert boxes[0][2] == 40 and boxes[0][3] == 40


def test_detect_boxes_min_size_filter():
    """Pomija zbyt małe prostokąty."""
    buf = make_test_sheet([
        (10, 10, 3, 3, (255, 0, 0, 255)),   # za mały
        (100, 30, 50, 50, (0, 255, 0, 255)),  # OK
    ])
    img = Image.open(buf).convert("RGBA")
    boxes = detect_boxes(img, min_size=50)
    assert len(boxes) == 1
    assert boxes[0][2] == 50 and boxes[0][3] == 50


# ── testy endpointów ──────────────────────────────────────────────────────────

def test_load_sheet():
    buf = make_test_sheet([(0, 0, 10, 10, (255, 0, 0, 255))])
    resp = client.post("/api/load", files={"file": ("sheet.png", buf, "image/png")})
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["width"] > 0
    assert data["height"] > 0
    assert data["boxes"] == []  # bez automatycznej detekcji


def test_detect_endpoint():
    buf = make_test_sheet([
        (10, 10, 60, 80, (255, 0, 0, 255)),
        (100, 30, 50, 50, (0, 255, 0, 255)),
    ])
    # najpierw wczytaj arkusz
    client.post("/api/load", files={"file": ("sheet.png", buf, "image/png")})

    resp = client.post("/api/detect", json={"min_size": 50, "bg_color": None})
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert len(data["boxes"]) == 2
    for b in data["boxes"]:
        assert "id" in b
        assert b["name"].startswith("sprite_")
        assert b["tag"] == "idle"
        assert b["character"] == "hero"


def test_boxes_get_put():
    # wyczyść sesję
    client.post("/api/boxes", json={"boxes": []})
    resp = client.get("/api/boxes")
    assert resp.status_code == 200
    assert resp.json()["boxes"] == []

    new_boxes = [
        {
            "id": "test-1",
            "x": 10,
            "y": 20,
            "w": 30,
            "h": 40,
            "name": "test_sprite",
            "tag": "idle",
            "character": "hero",
            "color": "#ff0000",
        }
    ]
    resp = client.post("/api/boxes", json={"boxes": new_boxes})
    assert resp.status_code == 200
    assert resp.json()["count"] == 1

    resp = client.get("/api/boxes")
    assert resp.status_code == 200
    boxes = resp.json()["boxes"]
    assert len(boxes) == 1
    assert boxes[0]["name"] == "test_sprite"
    assert boxes[0]["x"] == 10


def test_export_creates_png_and_manifest():
    buf = make_test_sheet([(0, 0, 60, 80, (255, 0, 0, 255))])
    client.post("/api/load", files={"file": ("sheet.png", buf, "image/png")})
    client.post("/api/detect", json={"min_size": 50})

    with tempfile.TemporaryDirectory() as td:
        resp = client.post("/api/export", json={
            "boxes": client.get("/api/boxes").json()["boxes"],
            "out_dir": td,
            "trim": True,
            "padding": 0,
            "prefix": "test",
        })
        assert resp.status_code == 200, resp.text
        data = resp.json()
        assert data["status"] == "ok"
        assert data["count"] >= 1

        # pliki powinny istnieć na dysku
        manifest_path = Path(td) / "manifest.json"
        assert manifest_path.exists(), "manifest.json nie został utworzony"
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        assert len(manifest["sprites"]) >= 1

        png_files = list(Path(td).rglob("*.png"))
        assert len(png_files) >= 1, "Nie utworzono plików PNG"


def test_export_with_target_dir_and_trim():
    buf = make_test_sheet([(0, 0, 60, 80, (255, 0, 0, 255))])
    client.post("/api/load", files={"file": ("sheet.png", buf, "image/png")})
    client.post("/api/detect", json={"min_size": 50})

    with tempfile.TemporaryDirectory() as td:
        resp = client.post("/api/export", json={
            "boxes": client.get("/api/boxes").json()["boxes"],
            "target_dir": td,
            "trim": True,
            "padding": 4,
            "prefix": "hero",
        })
        assert resp.status_code == 200
        data = resp.json()
        # płaska struktura: pliki bezpośrednio w target_dir
        png_files = list(Path(td).rglob("*.png"))
        assert len(png_files) >= 1
        # nazwa pliku zawiera character i tag
        assert any("hero" in p.name and "idle" in p.name for p in png_files), "Plik powinien zawierać character i tag w nazwie"


# ── testy manifeście gry ──────────────────────────────────────────────────────

def test_manifest_get_put_delete():
    # wyczyść manifest testowy przez zapis pusty
    client.put("/api/manifest/test_sprite", json={
        "key": "test_sprite",
        "path": "sprites/test_sprite.png",
        "character": "hero",
        "tag": "idle",
        "frame": None,
    })
    resp = client.get("/api/manifest")
    assert resp.status_code == 200
    assert "test_sprite" in resp.json()["sprites"]

    # aktualizacja tylko tagu
    resp = client.put("/api/manifest/test_sprite", json={
        "key": "test_sprite",
        "tag": "run",
    })
    assert resp.status_code == 200
    assert resp.json()["entry"]["tag"] == "run"

    # usunięcie
    resp = client.delete("/api/manifest/test_sprite")
    assert resp.status_code == 200
    assert resp.json()["deleted"] == "test_sprite"

    resp = client.get("/api/manifest")
    assert "test_sprite" not in resp.json()["sprites"]


def test_manifest_delete_missing():
    resp = client.delete("/api/manifest/nie_istnieje")
    assert resp.status_code == 404


# ── testy typów wrogów i poziomu ──────────────────────────────────────────────

def test_enemy_types_put_get():
    data = {
        "enemyTypes": {
            "TEST_ENEMY": {
                "width": 30,
                "height": 40,
                "hp": 5,
                "attackCooldown": 1.0,
                "speed": 60,
                "animations": {
                    "idle": {"frames": ["e_idle1", "e_idle2"], "fps": 8, "loop": True},
                    "attack": {"frames": ["e_attack1"], "fps": 12, "loop": False},
                },
            }
        },
        "bosses": {},
    }
    resp = client.put("/api/enemy-types", json={"data": data})
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

    resp = client.get("/api/enemy-types")
    assert resp.status_code == 200
    assert "TEST_ENEMY" in resp.json()["enemyTypes"]
    assert resp.json()["enemyTypes"]["TEST_ENEMY"]["hp"] == 5


def test_levels_put_get():
    data = {
        "width": 31600,
        "height": 540,
        "boss": {"type": "HAVOC", "x": 29000, "y": 140},
        "enemies": [
            {"x": 500, "y": 440, "type": "INFANTRY", "wave": 1},
            {"x": 1000, "y": 180, "type": "HELICOPTER", "wave": 1},
        ],
    }
    resp = client.put("/api/levels/test_level", json={"data": data})
    assert resp.status_code == 200

    resp = client.get("/api/levels/test_level")
    assert resp.status_code == 200
    body = resp.json()
    assert body["width"] == 31600
    assert body["boss"]["type"] == "HAVOC"
    assert len(body["enemies"]) == 2
    assert body["enemies"][0]["type"] == "INFANTRY"

    # poziom nieistniejący zwraca domyślny pusty
    resp = client.get("/api/levels/nie_istnieje")
    assert resp.status_code == 200
    assert resp.json()["enemies"] == []


# ── testy nowych definicji gry (heroes, pows, slug_tanks) ─────────────────

def test_heroes_put_get():
    data = {
        "heroes": {
            "TEST_HERO": {
                "id": "TEST_HERO",
                "name": "TEST_HERO",
                "bulletType": "PLASMA_BLUE",
                "speedMultiplier": 1.15,
                "baseFireRate": 0.12,
                "baseDamage": 1.5,
                "themeColor": "#38bdf8",
                "stats": {"speed": 95, "fireRate": 95, "damage": 65, "defense": 65},
            }
        }
    }
    resp = client.put("/api/heroes", json={"data": data})
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

    resp = client.get("/api/heroes")
    assert resp.status_code == 200
    assert "TEST_HERO" in resp.json()["heroes"]
    assert resp.json()["heroes"]["TEST_HERO"]["stats"]["speed"] == 95


def test_pows_put_get():
    data = {
        "pows": [
            {"x": 100, "y": 200, "type": "HMG"},
            {"x": 300, "y": 400, "type": "MEDAL"},
        ]
    }
    resp = client.put("/api/pows", json={"data": data})
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

    resp = client.get("/api/pows")
    assert resp.status_code == 200
    assert len(resp.json()["pows"]) == 2
    assert resp.json()["pows"][0]["type"] == "HMG"
    assert resp.json()["pows"][1]["type"] == "MEDAL"


def test_slug_tanks_put_get():
    data = {
        "slugTanks": [
            {"x": 5600, "y": 440},
            {"x": 11200, "y": 440},
        ]
    }
    resp = client.put("/api/slug-tanks", json={"data": data})
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

    resp = client.get("/api/slug-tanks")
    assert resp.status_code == 200
    assert len(resp.json()["slugTanks"]) == 2
    assert resp.json()["slugTanks"][0]["x"] == 5600
    assert resp.json()["slugTanks"][1]["y"] == 440


# ── test arkusza testowego z repozytorium ─────────────────────────────────────

def test_repo_test_sheet_loads():
    """Weryfikuje czy istniejący test_sheet2.png ładuje się poprawnie."""
    path = Path(__file__).parent / "test_sheet2.png"
    if not path.exists():
        # jeśli nie ma pliku, pomiń test
        import pytest
        pytest.skip("test_sheet2.png nie istnieje")
    with open(path, "rb") as f:
        resp = client.post("/api/load", files={"file": ("test_sheet2.png", f, "image/png")})
    assert resp.status_code == 200
    data = resp.json()
    assert data["width"] > 0 and data["height"] > 0

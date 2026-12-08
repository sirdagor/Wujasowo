"""Testy synchronizacji POW (więźniów) między assets/pows.json a js/data/pows.js.

Sprawdzają:
- czy js/data/pows.js jest zsynchronizowane z assets/pows.json
- czy każdy POW ma wymagane pola (x, y, type)
- czy pozycje POW są w rozsądnym zakresie (nie spadają poza planszę)
- czy nie ma duplikatów POW na tej samej pozycji
- czy składnia JS jest poprawna
"""

import json
import subprocess
from pathlib import Path

FPS_DIR = Path(r"C:/AI/FPS")
POWS_JSON = FPS_DIR / "assets" / "pows.json"
POWS_JS = FPS_DIR / "js" / "data" / "pows.js"


def read_file(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def parse_pows_js(content: str) -> dict:
    """Wyciąga dane JSON z window.POWS = {...} w pliku JS."""
    start = content.index("window.POWS = ") + len("window.POWS = ")
    inner = content[start:].rstrip()
    assert inner.endswith(";"), "pows.js powinien kończyć się na };"
    inner = inner[:-1]
    return json.loads(inner)


def test_pows_js_syntax():
    """Składnia js/data/pows.js musi być poprawna."""
    result = subprocess.run(
        ["node", "--check", str(POWS_JS)],
        capture_output=True, text=True,
    )
    assert result.returncode == 0, f"pows.js składnia BŁĄD: {result.stderr}"


def test_pows_js_matches_pows_json():
    """js/data/pows.js musi mieć takie same dane jak assets/pows.json."""
    json_data = json.loads(POWS_JSON.read_text(encoding="utf-8"))
    js_content = read_file(POWS_JS)
    js_data = parse_pows_js(js_content)
    assert json_data == js_data, (
        f"pows.js ({len(js_data.get('pows', []))} POW) != "
        f"pows.json ({len(json_data.get('pows', []))} POW). "
        f"Uruchom synchronizację plików danych."
    )


def test_pows_have_required_fields():
    """Każdy POW musi mieć pola x, y, type."""
    data = json.loads(POWS_JSON.read_text(encoding="utf-8"))
    pows = data.get("pows", [])
    assert len(pows) > 0, "pows.json musi zawierać conajmniej 1 POW"
    for i, pow in enumerate(pows):
        assert "x" in pow, f"POW {i} nie ma pola 'x'"
        assert "y" in pow, f"POW {i} nie ma pola 'y'"
        assert "type" in pow, f"POW {i} nie ma pola 'type'"


def test_pows_positions_are_valid():
    """Pozycje POW muszą być w rozsądnym zakresie (0 < x < 40000, 0 < y < 500)."""
    data = json.loads(POWS_JSON.read_text(encoding="utf-8"))
    pows = data.get("pows", [])
    for i, pow in enumerate(pows):
        x = pow["x"]
        y = pow["y"]
        assert 0 <= x <= 40000, f"POW {i} ma nieprawidłową pozycję X: {x} (musi być 0-40000)"
        assert 0 <= y <= 500, f"POW {i} ma nieprawidłową pozycję Y: {y} (musi być 0-500, inaczej spada poza planszę)"


def test_pows_no_duplicates():
    """Nie może być dwóch POW na tej samej pozycji."""
    data = json.loads(POWS_JSON.read_text(encoding="utf-8"))
    pows = data.get("pows", [])
    positions = [(p["x"], p["y"]) for p in pows]
    assert len(positions) == len(set(positions)), (
        f"Duplikaty pozycji POW: {positions}"
    )


def test_pows_count_matches():
    """Liczba POW w JS musi się zgadzać z JSON."""
    json_data = json.loads(POWS_JSON.read_text(encoding="utf-8"))
    js_content = read_file(POWS_JS)
    js_data = parse_pows_js(js_content)
    assert len(json_data["pows"]) == len(js_data["pows"]), (
        f"Liczba POW różni się: JSON={len(json_data['pows'])}, JS={len(js_data['pows'])}"
    )


if __name__ == "__main__":
    import pytest
    import sys
    sys.exit(pytest.main([__file__, "-v"]))

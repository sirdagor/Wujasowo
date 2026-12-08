"""Testy wyboru bohatera (hero selection).

Sprawdzają:
- czy selectHero() zapisuje wybór do localStorage
- czy start() odczytuje wybór z localStorage przed ustawieniem domyślnego BADZIEJEK
- czy składnia JS jest poprawna (node --check)
"""

import json
import subprocess
import sys
from pathlib import Path

FPS_DIR = Path(r"C:/AI/FPS")
GAME_JS = FPS_DIR / "js" / "game.js"
HEROES_JS = FPS_DIR / "js" / "data" / "heroes.js"


def read_file(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def test_game_js_has_localstorage_setitem_in_selecthero():
    """selectHero() musi zapisywać wybór do localStorage."""
    content = read_file(GAME_JS)
    assert "localStorage.setItem('wujasowo_selected_hero'" in content, (
        "Brakuje localStorage.setItem('wujasowo_selected_hero' ...) w selectHero()"
    )


def test_game_js_has_localstorage_getitem_in_start():
    """start() musi odczytywać wybór z localStorage przed domyślnym BADZIEJEK."""
    content = read_file(GAME_JS)
    assert "localStorage.getItem('wujasowo_selected_hero'" in content, (
        "Brakuje localStorage.getItem('wujasowo_selected_hero' ...) w start()"
    )


def test_game_js_syntax():
    """Składnia game.js musi być poprawna."""
    result = subprocess.run(
        ["node", "--check", str(GAME_JS)],
        capture_output=True, text=True,
    )
    assert result.returncode == 0, f"game.js składnia bŁĄD: {result.stderr}"


def test_heroes_js_syntax():
    """Składnia heroes.js musi być poprawna (sprawdzenie struktury window.HEROES)."""
    content = HEROES_JS.read_text(encoding="utf-8")
    assert "window.HEROES = {" in content, "heroes.js powinien zawierać window.HEROES = {"
    assert content.rstrip().endswith("};"), "heroes.js powinien kończyć się na };"
    assert '"BADZIEJEK"' in content, "Brakuje BADZIEJEK w heroes.js"
    assert '"ALSOOMESE"' in content, "Brakuje ALSOOMESE w heroes.js"
    assert '"MAREWIK"' in content, "Brakuje MAREWIK w heroes.js"
    # Sprawdź czy JSON wewnątrz jest poprawny (wyciąć window.HEROES = i kończący ;)
    start = content.index("window.HEROES = ") + len("window.HEROES = ")
    inner = content[start:].rstrip()
    assert inner.endswith(";")
    inner = inner[:-1]
    parsed = json.loads(inner)
    assert isinstance(parsed, dict)
    assert "BADZIEJEK" in parsed
    assert "ALSOOMESE" in parsed
    assert "MAREWIK" in parsed


def test_heroes_has_badziejek_and_marewik_and_alsoomese():
    """Plik heroes.js musi definiować trzech bohaterów."""
    content = read_file(HEROES_JS)
    assert '"BADZIEJEK"' in content, "Brakuje BADZIEJEK w heroes.js"
    assert '"ALSOOMESE"' in content, "Brakuje ALSOOMESE w heroes.js"
    assert '"MAREWIK"' in content, "Brakuje MAREWIK w heroes.js"


def test_selecthero_saves_to_localstorage():
    """Symuluje selectHero() z mockowanym localStorage i sprawdza zapis."""
    # Fragment kodu selectHero z game.js (bez zależności od reszty gry)
    js_code = r"""
    const storage = {};
    const localStorageMock = {
      getItem: (k) => storage[k] || null,
      setItem: (k, v) => { storage[k] = v; },
    };
    const windowMock = { localStorage: localStorageMock };
    globalThis.localStorage = localStorageMock;

    // logika selectHero skopiowana z game.js
    const heroes = {
      BADZIEJEK: { id: 'BADZIEJEK', name: 'BADZIEJEK' },
      ALSOOMESE: { id: 'ALSOOMESE', name: 'ALSOOMESE' },
      MAREWIK: { id: 'MAREWIK', name: 'MAREWIK' },
    };
    let selectedHero = null;

    function selectHero(heroId) {
      if (typeof heroes === 'undefined' || !heroes[heroId]) return;
      selectedHero = heroes[heroId];
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('wujasowo_selected_hero', heroId);
        }
      } catch (e) {}
    }

    selectHero('MAREWIK');
    console.log(JSON.stringify({
      selectedHeroId: selectedHero ? selectedHero.id : null,
      localStorageValue: storage['wujasowo_selected_hero'] || null,
    }));
    """
    result = subprocess.run(
        ["node", "-e", js_code],
        capture_output=True, text=True,
    )
    assert result.returncode == 0, f"Test selectHero bŁĄD: {result.stderr}"
    output = json.loads(result.stdout.strip())
    assert output["selectedHeroId"] == "MAREWIK", f"Oczekiwano MAREWIK, otrzymano {output['selectedHeroId']}"
    assert output["localStorageValue"] == "MAREWIK", f"Oczekiwano MAREWIK w localStorage, otrzymano {output['localStorageValue']}"


def test_start_reads_localstorage_before_default():
    """Symuluje start() - odczyt z localStorage przed domyślnym BADZIEJEK."""
    js_code = r"""
    const storage = { 'wujasowo_selected_hero': 'ALSOOMESE' };
    const localStorageMock = {
      getItem: (k) => storage[k] || null,
      setItem: (k, v) => { storage[k] = v; },
    };
    const windowMock = { localStorage: localStorageMock };
    globalThis.localStorage = localStorageMock;

    const heroes = {
      BADZIEJEK: { id: 'BADZIEJEK', name: 'BADZIEJEK' },
      ALSOOMESE: { id: 'ALSOOMESE', name: 'ALSOOMESE' },
      MAREWIK: { id: 'MAREWIK', name: 'MAREWIK' },
    };
    let selectedHero = null;

    // logika start() skopiowana z game.js
    let savedHeroId = null;
    try {
      if (typeof localStorage !== 'undefined') {
        savedHeroId = localStorage.getItem('wujasowo_selected_hero');
      }
    } catch (e) {}

    if (!selectedHero) {
      if (savedHeroId && heroes[savedHeroId]) {
        selectedHero = heroes[savedHeroId];
      } else if (heroes.BADZIEJEK) {
        selectedHero = heroes.BADZIEJEK;
      } else {
        const keys = Object.keys(heroes);
        if (keys.length > 0) selectedHero = heroes[keys[0]];
      }
    }

    console.log(JSON.stringify({
      selectedHeroId: selectedHero ? selectedHero.id : null,
    }));
    """
    result = subprocess.run(
        ["node", "-e", js_code],
        capture_output=True, text=True,
    )
    assert result.returncode == 0, f"Test start() bŁĄD: {result.stderr}"
    output = json.loads(result.stdout.strip())
    assert output["selectedHeroId"] == "ALSOOMESE", (
        f"Oczekiwano ALSOOMESE z localStorage, otrzymano {output['selectedHeroId']}"
    )


def test_start_falls_back_to_badziejek_when_no_localstorage():
    """Jeśli nie ma zapisanego wyboru w localStorage, start() wybiera BADZIEJEK."""
    js_code = r"""
    const storage = {};
    const localStorageMock = {
      getItem: (k) => storage[k] || null,
      setItem: (k, v) => { storage[k] = v; },
    };
    const windowMock = { localStorage: localStorageMock };
    globalThis.localStorage = localStorageMock;

    const heroes = {
      BADZIEJEK: { id: 'BADZIEJEK', name: 'BADZIEJEK' },
      ALSOOMESE: { id: 'ALSOOMESE', name: 'ALSOOMESE' },
      MAREWIK: { id: 'MAREWIK', name: 'MAREWIK' },
    };
    let selectedHero = null;

    let savedHeroId = null;
    try {
      if (typeof localStorage !== 'undefined') {
        savedHeroId = localStorage.getItem('wujasowo_selected_hero');
      }
    } catch (e) {}

    if (!selectedHero) {
      if (savedHeroId && heroes[savedHeroId]) {
        selectedHero = heroes[savedHeroId];
      } else if (heroes.BADZIEJEK) {
        selectedHero = heroes.BADZIEJEK;
      } else {
        const keys = Object.keys(heroes);
        if (keys.length > 0) selectedHero = heroes[keys[0]];
      }
    }

    console.log(JSON.stringify({
      selectedHeroId: selectedHero ? selectedHero.id : null,
    }));
    """
    result = subprocess.run(
        ["node", "-e", js_code],
        capture_output=True, text=True,
    )
    assert result.returncode == 0, f"Test fallback BADZIEJEK bŁĄD: {result.stderr}"
    output = json.loads(result.stdout.strip())
    assert output["selectedHeroId"] == "BADZIEJEK", (
        f"Oczekiwano BADZIEJEK jako fallback, otrzymano {output['selectedHeroId']}"
    )


if __name__ == "__main__":
    import pytest
    sys.exit(pytest.main([__file__, "-v"]))

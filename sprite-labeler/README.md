# Sprite Labeler — dokumentacja

Narzędzie WWW (FastAPI + HTML/JS + Pillow) do ręcznego i automatycznego wycinania sprite'ów z arkusza (spritesheet), tagowania ich (idle, run, shoot, jump itd.), przypisywania do postaci/wrogów oraz eksportu bezpośrednio do struktury gry `C:/AI/FPS/assets/`.

---

## 1. Uruchomienie narzędzia

Wymagania: Python 3.11+, pakiety: `fastapi`, `uvicorn`, `pillow`, `numpy`, `python-multipart`.

```powershell
cd C:/AI/FPS/sprite-labeler
python -m pip install fastapi uvicorn pillow numpy python-multipart
python -m uvicorn main:app --host 127.0.0.1 --port 8765
```

Otwórz w przeglądarce: `http://127.0.0.1:8765/`

Możesz też wczytać arkusz od razu przy starcie:

```powershell
python main.py --input "C:/AI/FPS/assets/sprites/moj_arkusz.png" --port 8765
```

---

## 2. Przepływ pracy — krok po kroku

### Krok 1: Wgraj arkusz sprite'ów
W zakładce **Edytor sprite'ów** kliknij pole „Arkusz” i wybierz plik PNG (np. `Gemini_Generated_Image_...png` lub `test_sheet2.png` z repozytorium). Arkusz pojawi się na canvasie.

### Krok 2: Wyznacz prostokąty sprite'ów
Masz dwa tryby (przełącznik u góry):

| Tryb | Co robi |
|------|---------|
| **Ręczny** (domyślny) | Kliknij i przeciągnij myszką na canvasie, aby narysować prostokąt wokół pojedynczego sprite'a. |
| **Automatyczny** | Kliknij **„Wykryj automatycznie”** — narzędzie samo znajdzie spójne regiony na podstawie kanału alfa (przezroczystości) lub wskazanego koloru tła. |

Dla każdego prostokąta na liście bocznej ustaw:
- **Nazwa** — klucz, pod jakim gra będzie szukał sprite'a (np. `wrog_szpieg_idle1`, `havoc_idle1`)
- **Tag (animacja)** — `idle`, `run`, `shoot`, `jump`, `crouch`, `hit`, `death`, `attack`
- **Postać / wróg** — np. `badziejek`, `wrog_szpieg`, `havoc`, `enemy_tank`

Możesz przesuwać i zmieniać rozmiar prostokątów uchwytami, edytować wartości X/Y/W/H w polu „Edycja zaznaczonego” oraz usuwać/scalać zaznaczone prostokąty.

### Krok 3: Eksportuj sprite'y do gry
W polu **Folder docelowy** wpisz ścieżkę do zasobów gry, np.:

```
C:/AI/FPS/assets/sprites
```

Kliknij **„Wykonaj (eksportuj PNG)”**. Narzędzie:
1. Wycina każdy prostokąt do osobnego pliku PNG (z opcjonalnym trimem przezroczystych krawędzi i paddingiem).
2. Zapisuje w strukturze: `<folder_docelowy>/<postać>/<tag>/<nazwa>_<id>.png`  
   Przykład: `C:/AI/FPS/assets/sprites/wrog_szpieg/idle/test_sprite_001_a1b2c3d4.png`
3. Aktualizuje `C:/AI/FPS/assets/sprites/manifest.json` — klucz = nazwa sprite'a, wartość = ścieżka, postać, tag.
4. Pokazuje listę utworzonych plików.

---

## 3. Druga zakładka — „Wrogowie i plansza”

Ta zakładka pozwala zdefiniować typy wrogów, ich animacje oraz rozmieszczenie na poziomie.

### A) Typy wrogów i animacje (`assets/enemies.json`)
1. Kliknij zakładkę **„Wrogowie i plansza”**.
2. Zobaczysz listę typów wrogów (INFANTRY, SHIELD, TANK, HELICOPTER, HAVOC itd.).
3. Wybierz typ, a poniżej pojawi się lista jego animacji (idle, walk, attack, death itd.).
4. Kliknij animację, aby edytować:
   - **Nazwa animacji**
   - **FPS** — prędkość odtwarzania
   - **Pętla** — czy animacja się powtarza
   - **Klatki** — klucze sprite'ów rozdzielone przecinkami (np. `enemy_soldier_idle_1, enemy_soldier_idle_2`). Klucze muszą pasować do nazw z manifeście sprite'ów (zakładka „Przegląd manifeście” lub „Podgląd sprite'ów”).
5. Kliknij **„Zapisz animację”**, a potem **„Zapisz wrogów”** — zmiany trafiają do `assets/enemies.json`.

### B) Plansza poziomu (`assets/levels/level1.json`)
1. W tej samej zakładce masz podgląd planszy — wrogowie jako kolorowe prostokąty z etykietami, boss (HAVOC) na górze z paskiem HP.
2. Możesz:
   - **Przeciągać** wrogów myszką, by zmienić ich pozycję (X, Y).
   - **Kliknąć** w wroga, aby go zaznaczyć.
   - Użyć suwaka **Skala planszy** do powiększenia/pomniejszenia widoku.
3. Kliknij **„Zapisz planszę”** — zapisuje do `assets/levels/level1.json`.

---

## 4. Przykład completo: nowy wróg od arkusza do mapy

Oto pełna ścieżka dla nowego wroga „Szpieg”:

### 1. Wgraj arkusz i wytnij sprite'y
- Otwórz `http://127.0.0.1:8765/`
- Wgraj plik z grafiką szpiega.
- W trybie ręcznym lub automatycznym wyznacz prostokąty dla klatek: `szpieg_idle1`, `szpieg_idle2`, `szpieg_walk1`, `szpieg_walk2`, `szpieg_death1`.
- Dla każdego ustaw:
  - Nazwa: `szpieg_idle1` itd.
  - Tag: `idle`, `walk`, `death`
  - Postać: `szpieg`
- Folder docelowy: `C:/AI/FPS/assets/sprites`
- Kliknij **Wykonaj (eksportuj PNG)**.

Pliki trafią do:
```
C:/AI/FPS/assets/sprites/szpieg/idle/test_sprite_001_xxxx.png
C:/AI/FPS/assets/sprites/szpieg/walk/test_sprite_002_xxxx.png
C:/AI/FPS/assets/sprites/szpieg/death/test_sprite_003_xxxx.png
```

I `manifest.json` otrzyma wpisy:
```json
{
  "szpieg_idle1": {"path": "sprites/szpieg/idle/test_sprite_001_xxxx.png", "character": "szpieg", "tag": "idle"},
  "szpieg_walk1": {"path": "sprites/szpieg/walk/test_sprite_002_xxxx.png", "character": "szpieg", "tag": "walk"}
}
```

### 2. Zdefiniuj animacje wroga
- Przejdź do zakładki **„Wrogowie i plansza”**.
- Dodaj typ wroga `SZPIEG` (lub edytuj istniejący).
- Dodaj animację `idle` z klatkami: `szpieg_idle1, szpieg_idle2`, FPS 8, pętla: tak.
- Dodaj animację `walk` z klatkami: `szpieg_walk1, szpieg_walk2`, FPS 10, pętla: tak.
- Dodaj animację `death` z klatkami: `szpieg_death1`, FPS 10, pętla: nie.
- Kliknij **Zapisz wrogów**.

### 3. Umieść wroga na mapie
- W tej samej zakładce zobaczysz planszę.
- Kliknij na planszę lub przeciągnij nowy wroga typu `SZPIEG` na pozycję (np. x=5000, y=440).
- Ustaw falę (np. `wave: 2`).
- Kliknij **Zapisz planszę**.

Plik `assets/levels/level1.json` otrzyma wpis:
```json
{"x": 5000, "y": 440, "type": "SZPIEG", "wave": 2}
```

### 4. Gra czyta dane
Gra (`js/game.js`, `js/entities.js`) wczytuje `assets/enemies.json` i `assets/levels/level1.json` przy starcie poziomu, a sprite'y z `assets/sprites/manifest.json` przez `SpriteSheet.images[key]`. Nowy wróg jest więc od razu dostępny w grze po odświeżeniu strony.

---

## 5. Struktura plików

```
C:/AI/FPS/
├── assets/
│   ├── enemies.json           # definicje typów wrogów i animacji (edytowane w labelerze)
│   ├── levels/
│   │   └── level1.json        # pozycje wrogów i bossa na poziomie
│   ├── sprites/
│   │   ├── manifest.json      # klucz -> ścieżka, postać, tag (używane przez grę)
│   │   ├── <postać>/
│   │   │   └── <tag>/
│   │   │       └── <nazwa>_<id>.png   # wycięte sprite'y
│   │   └── havoc_frames/      # stare klatki bossa (zachowane)
│   └── ...
├── js/
│   ├── game.js                # pętla gry, setupLevel (wczytuje level1.json)
│   ├── entities.js            # klasa Enemy, Boss (wczytuje enemies.json)
│   └── sprites.js             # SpriteSheet.load() (wczytuje manifest.json)
└── sprite-labeler/
    ├── main.py                # backend FastAPI
    ├── static/
    │   ├── index.html         # 4 zakładki: Edytor, Przegląd manifeście, Podgląd sprite'ów, Wrogowie i plansza
    │   ├── style.css
    │   └── app.js
    ├── test_sprite_labeler.py # 13 testów jednostkowych (pytest)
    ├── test_sheet2.png        # przykładowy arkusz testowy
    └── README.md              # niniejsza dokumentacja
```

---

## 6. Uruchomienie testów

```powershell
cd C:/AI/FPS/sprite-labeler
python -m pytest test_sprite_labeler.py -v
```

Obecnie 13 testów, wszystkie przechodzą. Testują:
- wykrywanie prostokątów (alpha, kolor tła, filtr minimalnego rozmiaru)
- wczytywanie arkusza, detekcję, zarządzanie prostokątami (boxes)
- eksport PNG i manifest.json (ze strukturą podkatalogów)
- manifeście gry (GET/PUT/DELETE)
- typy wrogów i poziomy (GET/PUT)
- wczytanie przykładowego arkusza z repozytorium

---

## 7. Powiązanie z grą

Gra już obsługuje nowy system:

| Plik gry | Co robi |
|----------|---------|
| `js/sprites.js` | `SpriteSheet.load()` wczytuje `assets/sprites/manifest.json` z fallbackiem na stare ścieżki hardcoded |
| `js/game.js` | `await SpriteSheet.load()` przed startem pętli gry (gra czeka na sprite'y) |
| `js/entities.js` | Klasa `Enemy` i `Boss` używają definicji z `assets/enemies.json` |
| `js/game.js` | `setupLevel()` wczytuje pozycje wrogów z `assets/levels/level1.json` |

Po każdej zmianie w labelerze (eksport, zapis wrogów, zapis planszy) odśwież stronę gry (`http://127.0.0.1:8000/index.html`), aby nowe dane zostały wczytane.

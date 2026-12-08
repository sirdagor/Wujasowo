# Zhackowana Rozwałka w Wujasowie (HTML5 + Vanilla JavaScript)

A browser-based **2D side-scrolling run-and-gun** built with HTML5 Canvas and vanilla JavaScript. It is not a first-person shooter. The game has three selectable operatives, a scrolling mission, vehicles, enemies, grenades, and a boss encounter. There is no package manager or build step.

---

## 🎖️ The Operatives (Hero Selection)

You can choose your hero directly on the start screen by clicking their card, pressing keys <kbd>1</kbd>, <kbd>2</kbd>, or <kbd>3</kbd>, or using the <kbd>◄</kbd> / <kbd>►</kbd> arrow keys:

### 1. **BADZIEJEK** — *The Charismatic Reckoner*
> *"MAŁY WZROST. CHARYZMA. WIELKI UŚMIECH. DUŻE PLANY."*
- **Weapon**: **Karabin Maszynowy (Futurystyczny)** — High-velocity dual cyan plasma stream with blazing fire rate.
- **Special Ability [Q]**: **Szarża Plazmowa (Plasma Overdrive)** — Envelops in a hyper-speed blue energy aura with 2x fire rate and movement boost!
- **Stats**: High Speed (95%), High Fire Rate (95%).

### 2. **ALSOOMESE** — *The Deadly Ingenious*
> *"PIĘKNA. SPRYTNA. NIEBEZPIECZNA. ZAWSZE."*
- **Weapon**: **Działo Laserowe** — Heavy high-energy pink laser cannon. **Pierces through riot shields** and cuts through multiple enemies in a line!
- **Special Ability [Q]**: **Promień Zagłady (Laser Beam Surge)** — High-energy mega beam surge that obliterates enemy ranks!
- **Stats**: Maximum Firepower (100%), Shield Penetration.

### 3. **MAREWIK** — *The Silent Tactician*
> *"CISZA. TAKTYKA. KAMUFLAŻ. ZAWSZE."*
- **Weapon**: **Ciężki Karabin (Futurystyczny)** — Armor-piercing green plasma rounds with heavy impact and knockback.
- **Tactical Perk**: **Ghillie Suit Camouflage** — When crouching (<kbd>S</kbd>), Marewik transforms into a tactical ghillie camouflage bush, granting a 70% evasion bonus against enemy fire!
- **Special Ability [Q]**: **Szarża Taktyczna (Tactical Overcharge)** — Temporary armor shell invulnerability and high-damage railgun slugs.
- **Stats**: Maximum Armor (100%), +1 Bonus Starting Life.

---

## 🎮 How to Play

Start a local server from the project root:

```bash
python -m http.server 8000
```

Open <http://127.0.0.1:8000/> and stop the server with `Ctrl+C` when finished. You can also open `index.html` directly for play. Use the local server for the browser test suite because its iframe must share the game page's HTTP origin.

Select an operative and click **"DEPLOY HERO / START MISSION"** or press <kbd>ENTER</kbd>.

---

## 🕹️ Controls

| Action | Keyboard | Touch / Mobile |
| :--- | :--- | :--- |
| **Select Hero** | <kbd>1</kbd> / <kbd>2</kbd> / <kbd>3</kbd> or <kbd>◄</kbd> <kbd>►</kbd> | Tap Hero Card |
| **Move Left / Right** | <kbd>A</kbd> / <kbd>D</kbd> or <kbd>◄</kbd> <kbd>►</kbd> | D-Pad Left / Right |
| **Aim Upwards** | <kbd>W</kbd> or <kbd>▲</kbd> | D-Pad Up |
| **Crouch / Ghillie Camo** | <kbd>S</kbd> or <kbd>▼</kbd> (in mid-air to shoot down) | D-Pad Down |
| **Fire Hero Weapon / Melee** | <kbd>J</kbd> or <kbd>Z</kbd> | **FIRE** |
| **Jump** | <kbd>K</kbd>, <kbd>X</kbd>, or <kbd>Space</kbd> | **JUMP** |
| **Throw Grenade** | <kbd>L</kbd> or <kbd>C</kbd> | **BOMB** |
| **Special Ability [POWER]** | <kbd>Q</kbd> | **POWER** |
| **Board / Eject SV-001 Tank** | <kbd>E</kbd> or <kbd>Enter</kbd> | **SLUG** |
| **Change Hero** | Control Deck Button | **🎖️ CHANGE HERO** |
| **Toggle Music (BGM)** | <kbd>M</kbd> | Control Deck Button |
| **Pause Game** | <kbd>P</kbd> | Control Deck Button |
| **Fullscreen** | <kbd>F</kbd> | Control Deck Button |

---

## 🚀 Vehicle & Weapon Power-ups

- **SV-001 Metal Slug Tank**: Board the tank parked on the battlefield (<kbd>E</kbd>) to operate the 360° Twin Vulcan Minigun and heavy artillery cannon.
- **Supply Crates from POWs**: Untie or shoot free hostages to equip the **Heavy Machine Gun (HMG)**, **Shotgun**, or **Rocket Launcher**.
- **Havoc Attack Helicopter Boss Arena**: The final boss at x=29000, flying at y=180 with 600 HP. Uses cannon fire and rocket salvo attacks. Uses extracted sprite sheet frames with mirror imaging (always faces the player) and red flash on hit.

---

## 🎖️ Boss Encounter

### HAVOC — The Final Boss
A heavily armed attack helicopter stationed at **x=29000** (end of the level, sector 9), flying at **y=140** with **600 HP**. Havoc uses two attack patterns:
- **Cannon Fire** (dual artillery cannons)
- **Rocket Salvo** (homing rockets aimed at the player)

Havoc is rendered from the extracted sprite sheet (`havoc_sheet.png`) with 6 idle frames, mirror imaging (always faces the player), rotor wobble animation, and a red flash on hit. No health bar is displayed above Havoc — the boss fight ends when its 600 HP is depleted.

**Boss Enraged Mode:** After **60 seconds** of fighting, Havoc enters **Enraged Mode**:
- Attacks 40% faster (0.6x attack timer)
- Deals more damage (3 vs 2 per hit)
- Fires 2 extra rockets per salvo
- Screen shake increases
- Text "ENRAGED!" shows in red beside the boss health bar in the top-right HUD

Before enraged, a countdown timer "ENRAGE: XXs" shows beside the boss health bar in the top-right HUD until enrage activates.

**Boss Health Bar:** A red health bar is displayed in the top-right corner of the screen (next to life hearts), showing Havoc's remaining HP.

**Second Boss:** After 1 minute, a **second Havoc** spawns 900px to the **left of the player** (no model overlap). Both bosses attack from opposite sides of the player. Both bosses must be destroyed for victory.

### Godmode Testing Buttons
Launch the game with `?godmode=true` in the URL to enable godmode. One or two buttons appear under the life hearts in the top-right HUD:
- **TELEPORT DO HAVOKA** — teleports the player directly to Havoc's position (for quick boss access in godmode)
- **GODMODE DAMAGE: ON/OFF** — toggles whether enemies can damage the player even while godmode is active (also `?godmode=true&godmodeDamage=true`)


### Intro Screen
The game starts on an **intro screen** (`assets/intro/title-screen.jpg`) before showing the hero selection. Press **ENTER** or **SPACE** (or click anywhere) to proceed to hero selection. Menu music (`assets/cybernetic-dawn.mp3`) plays during intro and continues through the hero selection menu.

### Power-Up Speech Bubble
When a hero activates their special ability **[Q]**, a speech bubble appears above the character with their quote:
- **BADZIEJEK**: "Co obrażasz?"
- **ALSOOMESE**: "Gińcie parówczaki"
- **MAREWIK**: "Pora na hebatkę"

The bubble stays on screen for ~3.5 seconds and fades out.

### Copy Result to Clipboard
On **Victory** or **Game Over**, a **"📋 KOPIUJ WYNIK"** button appears under the restart button. Clicking it copies a shareable result message to the clipboard:

```
🏆 Zchakowana Megarozwałka w Wujasowie v0.1
BADZIEJEK zaliczona
⏱ czas 00:15
💀 wrogowie 24/37 · ❤️ życia 3
☠️ zgony 2 · 🩸 obrażenia 45 · 🎯 celność 68%
🏅 medale 3 · 🏅 punkty 5420
```

- `index.html` — game canvas, hero selection, touch controls, and intro screen
- `css/style.css` — cabinet, menus, HUD, and responsive styling
- `js/heroes.js` — operative configuration and weapon stats
- `js/audio.js` — music and sound effects
- `js/sprites.js` — sprite loading and drawing (including Havoc boss frames, item pickups, power-up aura, speech bubbles)
- `js/entities.js` — player, enemies, projectiles, vehicles, and boss entities
- `js/game.js` — input, level setup, camera, game states, render loop, and copy result text
- `js/sun-config.js` — sun lens flare positions per sector (editable config). Edit `positions[]` to match sun positions on each background. Press **F1** in godmode to enable debug overlay and drag the sun with your mouse to fine-tune coordinates.
- `assets/` — portraits, sprite frames, and audio
  - `assets/intro/title-screen.jpg` — intro screen image shown before hero selection
  - `assets/sprites/havoc_sheet.png` — Havoc boss sprite sheet (6 idle frames with frame metadata in `assets/sprites/animations.json`)
- `tests/unit_tests.html` — browser-based gameplay checks
- `run_tests.ps1` — Windows static checks

## Automated checks

### Browser gameplay suite

Start the local server from the project root, then open <http://127.0.0.1:8000/tests/unit_tests.html>. The suite checks hero data and menu layout, hero selection and deployment, keyboard start, audio fallback, player movement and rendering, grenade impact, **Havoc boss spawn & HP (Test 19)**, **Havoc attack types (Test 20)**, **godmode boss spawn/kill/enrage buttons (Tests 21–23, 41)**, **absence of procedural backgrounds (Test 24)**, **Havoc mirror image facing the player (Test 25)**, **Havoc rockets aiming at the player (Test 26)**, **Havoc taking damage & dying at 0 HP (Tests 27–28)**, **Havoc idle animation frames loaded (Test 29)**, **boss enraged timer after 60s (Test 30)**, **enraged faster attacks & more damage (Test 31)**, **second boss spawns when first goes enraged (Test 32)**, **victory requires all bosses dead (Test 33)**, **boss health bar renders (Test 34)**, **enrage timer countdown text (Test 35)**, **enraged text shows when enraged (Test 36)**, **second boss spawns when boss goes enraged (Test 37)**, **boss2 is rendered (Test 38)**, **boss2 does not overlap boss1 (Test 39)**, **boss2 is enraged when spawned (Test 40)**, **godmode enraged boss button (Test 41)**, **Havoc boss music asset loads (Test 42)**, **enemy tank frames loaded (Test 43)**, **enemy tank fire frame dimensions (Test 44)**, **drawRebelTank uses individual frames (Test 45)**, **enemy tank hit frame (Test 46)**, **enemy tank death frame loaded (Test 47)**, and **drawRebelTank mirror image pivot (Test 48)**.
**New tests:** **SUN_CONFIG sector positions (Test 49)**, **player diagonal shooting vector (Test 50)**, **rocket pickup spawn during boss fight (Test 51)**, **boss clamped to camera bounds (Test 52)**, **boss2 clamped to camera bounds (Test 53)**, **godmode teleport to Havoc method (Test 54)**, **battle gate cleared only when no live enemies in arena (Test 55)**, **intro state & overlay hidden (Tests 56–57)**, **intro image asset loaded (Test 58)**, **power-up speech bubble appears & counts down (Tests 59–60)**, **grass wind state array (Test 61)**, **godmode damage toggle property & HUD button (Tests 62–63)**, **godmode damage actually damages player (Test 64)**, **copy result text generation (Test 65)**, **item sprites loaded (Test 66)**, **drawPickup renders without clipping (Test 67)**.
It needs the same local HTTP origin for both the test page and game iframe; opening the test page as `file://` is blocked by browser origin isolation.

### Windows static checks

Run `.\run_tests.ps1` from this folder in Windows PowerShell. It checks required files, hero definitions, UI markers, deployment code, sprite count, and basic brace balance. This lightweight check is not a JavaScript parser or a replacement for the browser suite.

### JavaScript syntax

With Node.js installed, check the game scripts with:

```bash
node --check js/heroes.js
node --check js/audio.js
node --check js/sprites.js
node --check js/entities.js
node --check js/game.js
```


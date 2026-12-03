/**
 * METAL SLUG MAIN GAME ENGINE & LOOP
 * Handles hero selection, level layout, spawning, camera, input, HUD, and game state
 */

class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.width = this.canvas.width;
    this.height = this.canvas.height;

    // Game state: 'TITLE', 'PLAYING', 'PAUSED', 'GAMEOVER', 'VICTORY'
    this.state = 'TITLE';
    this.lastTime = 0;
    this.cameraX = 0;
    this.screenShake = 0;
    this.missionStartBanner = 0;
    this.bossWarningTimer = 0;

    // Active Selected Hero (Default: Badziejek)
    this.selectedHero = (typeof HEROES !== 'undefined' && HEROES.BADZIEJEK) ? HEROES.BADZIEJEK : {
      id: 'BADZIEJEK',
      name: 'BADZIEJEK',
      bulletType: 'PLASMA_BLUE',
      speedMultiplier: 1.15,
      baseFireRate: 0.12,
      baseDamage: 1.5,
      themeColor: '#38bdf8'
    };

    // Input States
    this.keys = {
      left: false,
      right: false,
      up: false,
      down: false,
      fire: false,
      jump: false,
      grenade: false,
      special: false,
      tankToggle: false
    };

    // Level Entities & Containers
    this.player = null;
    this.slugTanks = [];
    this.boss = null;
    this.enemies = [];
    this.battleGates = [];
    this.pows = [];
    this.pickups = [];
    this.bullets = [];
    this.particles = [];
    this.platforms = [];
    this.volumeNoticeTimer = 0;

    // Level progression (Extended 31,600px 10-minute campaign)
    this.levelWidth = 31600;
    this.bossTriggerX = 28000;
    this.bossSpawned = false;
    this.victoryScheduled = false;
    this.gameOverScheduled = false;

    // UI Elements
    this.overlay = document.getElementById('game-overlay');
    this.initialOverlayHTML = this.overlay ? this.overlay.innerHTML : '';
    this.startBtn = document.getElementById('start-btn');
    this.activeHeroLabel = document.getElementById('active-hero-label');
    this.heroCards = document.querySelectorAll('.hero-card');

    this.bindEvents();
    this.setupLevel();
  }

  selectHero(heroId) {
    if (typeof HEROES === 'undefined' || !HEROES[heroId]) return;
    this.selectedHero = HEROES[heroId];

    // Update Card UI
    const cards = document.querySelectorAll('.hero-card');
    cards.forEach(card => {
      if (card.dataset.hero === heroId) {
        card.classList.add('active');
      } else {
        card.classList.remove('active');
      }
    });

    // Update Bottom Control Deck Label
    if (this.activeHeroLabel) {
      this.activeHeroLabel.textContent = this.selectedHero.name;
      this.activeHeroLabel.style.color = this.selectedHero.themeColor;
    }

    // Voice announcement & Theme Music
    try {
      audio.ensureContext();
      audio.startBgm();
      audio.speak(this.selectedHero.name);
    } catch (err) {
      console.warn("Audio error in selectHero:", err);
    }

    // If currently in-game, update player hero directly
    if (this.player) {
      this.player.hero = this.selectedHero;
    }
  }

  setupLevel() {
    this.player = new Player(100, 400, this.selectedHero);
    // Three SV-001 Metal Slug tanks positioned across the level
    this.slugTanks = [new SlugTank(5600, 440), new SlugTank(11200, 440), new SlugTank(18500, 440)];
    this.boss = new Boss(14700, 360);

    this.enemies = [];
    this.battleGates = [];
    this.pows = [];
    this.pickups = [];
    this.bullets = [];
    this.particles = [];
    this.cameraX = 0;
    this.screenShake = 0;
    this.bossSpawned = false;
    this.bossWarningTimer = 0;
    this.victoryScheduled = false;
    this.gameOverScheduled = false;

    // Mission stats
    this.enemiesKilled = 0;
    this.powsFreed = 0;
    this.medalsCollected = 0;

    // 4 Multi-Wave Lockdown Battle Gates
    this.battleGates = [
      new BattleGate(2800, 750, "PLAŻA WUJASOWO - WYBRZEŻE", 8),
      new BattleGate(6400, 800, "RUINY DZIELNICY WUJASOWO", 10),
      new BattleGate(10000, 850, "DEPOT ZAOPATRZENIOWY", 12),
      new BattleGate(13200, 800, "FORTECA MOSTOWA WUJASOWO", 10),
      new BattleGate(16800, 850, "BUNKER PODZIEMIEŃSZY", 12),
      new BattleGate(20400, 800, "KOMPLEKS SAMOZNICTWA", 10),
      new BattleGate(24000, 900, "FORTECA ZBRANU", 14),
      new BattleGate(26500, 850, "PRZED KONFRONTACJĄ", 12)
    ];

    // Ground & Elevated Platforms across 31,600px level
    this.platforms = [
      // Base continuous ground at y = 450
      { x: 0, y: 450, w: this.levelWidth, h: 90 },

      // Sector 1: Plaża Wujasowo (x = 0..3000)
      { x: 380, y: 380, w: 180, h: 20 },
      { x: 750, y: 340, w: 200, h: 20 },
      { x: 1200, y: 360, w: 240, h: 20 },
      { x: 1700, y: 330, w: 220, h: 20 },
      { x: 2250, y: 370, w: 200, h: 20 },
      { x: 2650, y: 340, w: 240, h: 20 },

      // Sector 2: Ruiny Wujasowa (x = 3000..6500)
      { x: 3400, y: 360, w: 220, h: 20 },
      { x: 3900, y: 330, w: 240, h: 20 },
      { x: 4450, y: 360, w: 220, h: 20 },
      { x: 5000, y: 340, w: 260, h: 20 },
      { x: 5550, y: 370, w: 220, h: 20 },
      { x: 6100, y: 330, w: 240, h: 20 },

      // Sector 3: Depot Zaopatrzeniowy (x = 6500..10200)
      { x: 6900, y: 360, w: 240, h: 20 },
      { x: 7450, y: 330, w: 260, h: 20 },
      { x: 8050, y: 350, w: 220, h: 20 },
      { x: 8600, y: 330, w: 260, h: 20 },
      { x: 9200, y: 360, w: 240, h: 20 },
      { x: 9750, y: 340, w: 250, h: 20 },

      // Sector 4: Most & Forteca Wujasowo (x = 10200..13800)
      { x: 10500, y: 360, w: 240, h: 20 },
      { x: 11100, y: 330, w: 260, h: 20 },
      { x: 11700, y: 350, w: 240, h: 20 },
      { x: 12300, y: 330, w: 250, h: 20 },
      { x: 12900, y: 360, w: 240, h: 20 },
      { x: 13450, y: 340, w: 260, h: 20 },

      // Sector 5: Bunker Podziemny (x = 13800..17200)
      { x: 14200, y: 360, w: 260, h: 20 },
      { x: 14650, y: 330, w: 240, h: 20 },
      { x: 15100, y: 360, w: 240, h: 20 },
      { x: 15650, y: 330, w: 260, h: 20 },
      { x: 16200, y: 350, w: 220, h: 20 },
      { x: 16750, y: 330, w: 240, h: 20 },

      // Sector 6: Kompleks Samoznistwa (x = 17200..20600)
      { x: 17600, y: 360, w: 240, h: 20 },
      { x: 18150, y: 330, w: 260, h: 20 },
      { x: 18750, y: 350, w: 220, h: 20 },
      { x: 19300, y: 330, w: 260, h: 20 },
      { x: 19900, y: 360, w: 240, h: 20 },
      { x: 20450, y: 340, w: 250, h: 20 },

      // Sector 7: Forteca Zbranu (x = 20600..24000)
      { x: 21000, y: 360, w: 240, h: 20 },
      { x: 21550, y: 330, w: 260, h: 20 },
      { x: 22150, y: 350, w: 220, h: 20 },
      { x: 22700, y: 330, w: 260, h: 20 },
      { x: 23300, y: 360, w: 240, h: 20 },
      { x: 23850, y: 340, w: 250, h: 20 },

      // Sector 8: Przed Konfrontacją (x = 24000..27400)
      { x: 24400, y: 360, w: 240, h: 20 },
      { x: 24950, y: 330, w: 260, h: 20 },
      { x: 25550, y: 350, w: 220, h: 20 },
      { x: 26100, y: 330, w: 260, h: 20 },
      { x: 26700, y: 360, w: 240, h: 20 },
      { x: 27250, y: 340, w: 250, h: 20 },

      // Sector 9: Boss Arena (x = 27400..31600)
      { x: 27800, y: 360, w: 260, h: 20 },
      { x: 28250, y: 330, w: 240, h: 20 },
      { x: 28700, y: 360, w: 240, h: 20 },
      { x: 29250, y: 330, w: 260, h: 20 },
      { x: 29800, y: 350, w: 220, h: 20 },
      { x: 30350, y: 330, w: 240, h: 20 },
      { x: 30900, y: 360, w: 260, h: 20 },
      { x: 31350, y: 340, w: 250, h: 20 }
    ];

    // Spawn 24 POWs along the level
    this.pows = [
      new POW(450, 350, 'HMG'),
      new POW(1800, 300, 'SHOTGUN'),
      new POW(3400, 330, 'ROCKET'),
      new POW(4900, 310, 'MEDAL'),
      new POW(6200, 300, 'HMG'),
      new POW(7800, 320, 'SHOTGUN'),
      new POW(9400, 330, 'MEDAL'),
      new POW(11000, 300, 'ROCKET'),
      new POW(12600, 330, 'HMG'),
      new POW(13800, 310, 'MEDAL'),
      new POW(15400, 330, 'SHOTGUN'),
      new POW(17000, 310, 'ROCKET'),
      new POW(18600, 330, 'MEDAL'),
      new POW(20200, 310, 'HMG'),
      new POW(21800, 330, 'SHOTGUN'),
      new POW(23400, 310, 'ROCKET'),
      new POW(25000, 330, 'MEDAL'),
      new POW(26600, 310, 'HMG'),
      new POW(28200, 330, 'SHOTGUN'),
      new POW(29800, 310, 'ROCKET'),
      new POW(31400, 330, 'MEDAL'),
      new POW(32800, 310, 'HMG'),
      new POW(34400, 330, 'SHOTGUN'),
      new POW(36000, 310, 'MEDAL'),
      // Grenade pickups - more bombs for player
      new POW(5200, 350, 'GRENADE'),
      new POW(10500, 320, 'GRENADE'),
      new POW(15800, 340, 'GRENADE'),
      new POW(21200, 310, 'GRENADE'),
      new POW(26500, 330, 'GRENADE'),
      new POW(31800, 320, 'GRENADE'),
    ];

    // Sector 1 Enemies: Plaża
    this.spawnEnemy(500, 440, 'INFANTRY');
    this.spawnEnemy(750, 440, 'INFANTRY');
    this.spawnEnemy(1100, 330, 'INFANTRY');
    this.spawnEnemy(2150, 440, 'INFANTRY');
    this.spawnEnemy(2400, 180, 'HELICOPTER_MINIGUN');
    // Shield enemies guarding the beach path
    this.spawnEnemy(600, 360, 'SHIELD');
    this.spawnEnemy(1300, 360, 'SHIELD');

    // Rocket helicopter patrolling above the first SV-001 tank
    this.spawnEnemy(5600, 180, 'HELICOPTER');

    // Sector 2 Enemies: Ruiny
    this.spawnEnemy(3300, 440, 'INFANTRY');
    this.spawnEnemy(4000, 440, 'TANK');
    this.spawnEnemy(4300, 330, 'INFANTRY');
    this.spawnEnemy(4700, 180, 'HELICOPTER_MINIGUN');
    this.spawnEnemy(5100, 440, 'INFANTRY');
    this.spawnEnemy(6200, 440, 'TANK');
    // Shield enemies in ruins
    this.spawnEnemy(3700, 360, 'SHIELD');
    this.spawnEnemy(5500, 360, 'SHIELD');

    // Sector 3 Enemies: Depot
    this.spawnEnemy(6800, 440, 'INFANTRY');
    this.spawnEnemy(7500, 440, 'TANK');
    this.spawnEnemy(7850, 330, 'INFANTRY');
    this.spawnEnemy(8200, 180, 'HELICOPTER');
    this.spawnEnemy(8950, 440, 'INFANTRY');
    this.spawnEnemy(9300, 440, 'TANK');
    this.spawnEnemy(9650, 180, 'HELICOPTER_MINIGUN');
    // Shield enemies at depot gates
    this.spawnEnemy(7200, 360, 'SHIELD');
    this.spawnEnemy(8600, 360, 'SHIELD');

    // Sector 5 Enemies: Bunker Podziemny
    this.spawnEnemy(14200, 440, 'INFANTRY');
    this.spawnEnemy(14900, 440, 'TANK');
    this.spawnEnemy(15250, 330, 'INFANTRY');
    this.spawnEnemy(15600, 180, 'HELICOPTER');
    this.spawnEnemy(16300, 440, 'INFANTRY');
    this.spawnEnemy(16650, 180, 'HELICOPTER_MINIGUN');
    // Shield enemies in bunker
    this.spawnEnemy(14600, 360, 'SHIELD');
    this.spawnEnemy(15900, 360, 'SHIELD');

    // Sector 6 Enemies: Kompleks Samoznistwa
    this.spawnEnemy(17600, 440, 'INFANTRY');
    this.spawnEnemy(18300, 440, 'TANK');
    this.spawnEnemy(18650, 330, 'INFANTRY');
    this.spawnEnemy(19000, 180, 'HELICOPTER');
    this.spawnEnemy(19700, 440, 'INFANTRY');
    this.spawnEnemy(20050, 180, 'HELICOPTER_MINIGUN');
    // Shield enemies in military complex
    this.spawnEnemy(18000, 360, 'SHIELD');
    this.spawnEnemy(19400, 360, 'SHIELD');

    // Sector 7 Enemies: Forteca Zbranu
    this.spawnEnemy(21000, 440, 'INFANTRY');
    this.spawnEnemy(21700, 440, 'TANK');
    this.spawnEnemy(22050, 330, 'INFANTRY');
    this.spawnEnemy(22400, 180, 'HELICOPTER_MINIGUN');
    this.spawnEnemy(23100, 440, 'INFANTRY');
    this.spawnEnemy(23450, 440, 'TANK');
    // Shield enemies at fortress
    this.spawnEnemy(21400, 360, 'SHIELD');
    this.spawnEnemy(22800, 360, 'SHIELD');

    // Sector 8 Enemies: Przed Konfrontacją
    this.spawnEnemy(24400, 440, 'INFANTRY');
    this.spawnEnemy(25100, 440, 'TANK');
    this.spawnEnemy(25450, 330, 'INFANTRY');
    this.spawnEnemy(25800, 180, 'HELICOPTER');
    this.spawnEnemy(26500, 440, 'INFANTRY');
    this.spawnEnemy(26850, 180, 'HELICOPTER_MINIGUN');
    this.spawnEnemy(27200, 440, 'TANK');
    // Shield enemies before boss
    this.spawnEnemy(24800, 360, 'SHIELD');
    this.spawnEnemy(26000, 360, 'SHIELD');
  }

  spawnEnemy(x, y, type) {
    this.enemies.push(new Enemy(x, y, type));
  }

  startMission() {
    const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
    try {
      if (snd) {
        snd.ensureContext();
        snd.startBgm();
      }
    } catch (err) {
      console.warn("Audio start error:", err);
    }

    this.setupLevel();
    this.state = 'PLAYING';

    if (this.overlay) {
      this.overlay.classList.remove('active');
      this.overlay.style.display = 'none';
    }

    this.missionStartBanner = 3.0; // 3 seconds banner

    try {
      if (snd) {
        snd.speak((this.selectedHero ? this.selectedHero.name + ", " : "") + "Zhackowana Rozwałka w Wujasowie! Misja 1 Start!");
      }
    } catch (err) {
      console.warn("Speech error:", err);
    }
  }

  openHeroSelect() {
    this.state = 'TITLE';
    if (this.overlay) {
      if (!document.getElementById('hero-selection-deck') && this.initialOverlayHTML) {
        this.overlay.innerHTML = this.initialOverlayHTML;
        this.startBtn = document.getElementById('start-btn');
        this.heroCards = document.querySelectorAll('.hero-card');
        this.bindHeroOverlayEvents();
        if (this.selectedHero) {
          this.selectHero(this.selectedHero.id);
        }
      }
      this.overlay.style.display = 'flex';
      this.overlay.classList.add('active');
    }
  }

  bindHeroOverlayEvents() {
    // Hero Card Clicks
    const cards = document.querySelectorAll('.hero-card');
    cards.forEach(card => {
      card.addEventListener('click', (e) => {
        const heroId = card.dataset.hero;
        const wasAlreadySelected = (this.selectedHero && this.selectedHero.id === heroId && card.classList.contains('active'));
        const isDeployBtn = e.target && (e.target.classList.contains('card-deploy-btn') || e.target.closest('.card-deploy-btn'));

        this.selectHero(heroId);

        // If clicked on deploy button, or clicked an already selected hero card: start mission immediately!
        if (isDeployBtn || wasAlreadySelected) {
          e.preventDefault();
          e.stopPropagation();
          this.startMission();
        }
      });

      // Double-click to deploy immediately
      card.addEventListener('dblclick', (e) => {
        e.preventDefault();
        const heroId = card.dataset.hero;
        this.selectHero(heroId);
        this.startMission();
      });
    });

    // Direct card deploy buttons
    document.querySelectorAll('.card-deploy-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const heroId = btn.dataset.hero;
        this.selectHero(heroId);
        this.startMission();
      });
    });

    // Start Button Click
    if (this.startBtn) {
      this.startBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.startMission();
      });
    }
  }

  bindEvents() {
    this.bindHeroOverlayEvents();

    // Keyboard inputs
    window.addEventListener('keydown', (e) => {
      if (this.state === 'TITLE') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.startMission();
          return;
        } else if (e.code === 'Digit1') {
          this.selectHero('BADZIEJEK');
          return;
        } else if (e.code === 'Digit2') {
          this.selectHero('ALSOOMESE');
          return;
        } else if (e.code === 'Digit3') {
          this.selectHero('MAREWIK');
          return;
        } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          const heroes = ['BADZIEJEK', 'ALSOOMESE', 'MAREWIK'];
          const idx = heroes.indexOf(this.selectedHero.id);
          const nextIdx = (idx - 1 + heroes.length) % heroes.length;
          this.selectHero(heroes[nextIdx]);
          return;
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          const heroes = ['BADZIEJEK', 'ALSOOMESE', 'MAREWIK'];
          const idx = heroes.indexOf(this.selectedHero.id);
          const nextIdx = (idx + 1) % heroes.length;
          this.selectHero(heroes[nextIdx]);
          return;
        }
      }

      switch (e.code) {
        case 'KeyA':
        case 'ArrowLeft':
          this.keys.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.keys.right = true;
          break;
        case 'KeyW':
        case 'ArrowUp':
          this.keys.up = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.keys.down = true;
          break;
        case 'KeyJ':
        case 'KeyZ':
          this.keys.fire = true;
          break;
        case 'KeyK':
        case 'KeyX':
        case 'Space':
          this.keys.jump = true;
          break;
        case 'KeyL':
        case 'KeyC':
          this.keys.grenade = true;
          break;
        case 'KeyQ':
          this.keys.special = true;
          break;
        case 'KeyE':
        case 'Enter':
          this.handleTankInteraction();
          break;
        case 'KeyP':
          this.togglePause();
          break;
        case 'KeyM':
          audio.toggleBgm();
          break;
        case 'KeyF':
          this.toggleFullscreen();
          break;
        case 'BracketLeft':
          audio.changeVolume(-0.05);
          this.showVolumeNotice();
          break;
        case 'BracketRight':
          audio.changeVolume(0.05);
          this.showVolumeNotice();
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyA':
        case 'ArrowLeft':
          this.keys.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.keys.right = false;
          break;
        case 'KeyW':
        case 'ArrowUp':
          this.keys.up = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.keys.down = false;
          break;
        case 'KeyJ':
        case 'KeyZ':
          this.keys.fire = false;
          break;
        case 'KeyK':
        case 'KeyX':
        case 'Space':
          this.keys.jump = false;
          break;
        case 'KeyL':
        case 'KeyC':
          this.keys.grenade = false;
          break;
        case 'KeyQ':
          this.keys.special = false;
          break;
      }
    });

    // Change Hero Button
    const chooseHeroBtn = document.getElementById('choose-hero-btn');
    if (chooseHeroBtn) {
      chooseHeroBtn.addEventListener('click', () => {
        this.openHeroSelect();
      });
    }

    // Control bar buttons
    const muteBtn = document.getElementById('mute-btn');
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        const active = audio.toggleBgm();
        muteBtn.textContent = active ? '🔊 BGM ON' : '🔈 BGM OFF';
      });
    }

    const sfxBtn = document.getElementById('sfx-btn');
    if (sfxBtn) {
      sfxBtn.textContent = '🔇 SFX OFF';
      sfxBtn.addEventListener('click', () => {
        const active = audio.toggleSfx();
        sfxBtn.textContent = active ? '💥 SFX ON' : '🔇 SFX OFF';
      });
    }

    const fullBtn = document.getElementById('fullscreen-btn');
    if (fullBtn) {
      fullBtn.addEventListener('click', () => {
        this.toggleFullscreen();
      });
    }

    const pauseBtn = document.getElementById('pause-btn');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        this.togglePause();
      });
    }

    // Volume Slider & Quick Buttons
    const volSlider = document.getElementById('volume-slider');
    const volVal = document.getElementById('volume-val');
    const volDownBtn = document.getElementById('vol-down-btn');
    const volUpBtn = document.getElementById('vol-up-btn');

    if (volSlider) {
      volSlider.value = Math.round(audio.getMasterVolume() * 100);
      if (volVal) volVal.textContent = volSlider.value + '%';
      volSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value) / 100;
        audio.setMasterVolume(val);
        if (volVal) volVal.textContent = Math.round(val * 100) + '%';
        this.showVolumeNotice();
      });
    }

    if (volDownBtn) {
      volDownBtn.addEventListener('click', () => {
        audio.changeVolume(-0.05);
        this.showVolumeNotice();
      });
    }

    if (volUpBtn) {
      volUpBtn.addEventListener('click', () => {
        audio.changeVolume(0.05);
        this.showVolumeNotice();
      });
    }

    // Touch Controls
    const bindTouch = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (key === 'tank') this.handleTankInteraction();
        else this.keys[key] = true;
      });
      el.addEventListener('touchend', (e) => {
        e.preventDefault();
        if (key !== 'tank') this.keys[key] = false;
      });
    };

    bindTouch('touch-left', 'left');
    bindTouch('touch-right', 'right');
    bindTouch('touch-up', 'up');
    bindTouch('touch-down', 'down');
    bindTouch('touch-fire', 'fire');
    bindTouch('touch-jump', 'jump');
    bindTouch('touch-bomb', 'grenade');
    bindTouch('touch-special', 'special');
    bindTouch('touch-tank', 'tank');

    // Canvas Mouse Controls
    if (this.canvas) {
      this.canvas.addEventListener('mousedown', (e) => {
        if (this.state === 'PLAYING') {
          // Grenade Throw Button (top-right)
          const btnX = this.width - 240;
          const btnY = 20;
          const btnW = 100;
          const btnH = 24;
          const rect = this.canvas.getBoundingClientRect();
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;
          if (mx >= btnX && mx <= btnX + btnW && my >= btnY && my <= btnY + btnH) {
            this.keys.grenade = true;
          } else if (e.button === 0) {
            this.keys.fire = true;
          } else if (e.button === 2) {
            this.keys.grenade = true;
          }
        }
      });
      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.keys.fire = false;
        if (e.button === 2) this.keys.grenade = false;
      });
      this.canvas.addEventListener('contextmenu', (e) => {
        if (this.state === 'PLAYING') e.preventDefault();
      });
    }
  }

  showVolumeNotice() {
    this.volumeNoticeTimer = 2.0;
    const volSlider = document.getElementById('volume-slider');
    const volVal = document.getElementById('volume-val');
    if (volSlider) volSlider.value = Math.round(audio.getMasterVolume() * 100);
    if (volVal) volVal.textContent = Math.round(audio.getMasterVolume() * 100) + '%';
  }

  handleTankInteraction() {
    const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
    if (!this.player) return;
    if (this.player.inTank) {
      this.player.exitTank(snd);
    } else {
      for (const t of this.slugTanks) {
        if (!t.isOccupied && t.hp > 0) {
          const dist = Math.hypot(this.player.x - t.x, this.player.y - t.y);
          if (dist < 80) {
            this.player.enterTank(t, snd);
            break;
          }
        }
      }
    }
  }

  togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
    }
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.getElementById('arcade-cabinet').requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  // --- MAIN LOOP ---
  start() {
    this.lastTime = performance.now();
    const loop = (timestamp) => {
      const dt = Math.min((timestamp - this.lastTime) / 1000, 0.1);
      this.lastTime = timestamp;

      try {
        this.update(dt);
        this.render();
      } catch (err) {
        console.error("Game loop error:", err);
      }

      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  update(dt) {
    if (this.state !== 'PLAYING') return;

    const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);

    if (this.screenShake > 0) {
      this.screenShake -= dt * 30;
      if (this.screenShake < 0) this.screenShake = 0;
    }

    if (this.volumeNoticeTimer > 0) {
      this.volumeNoticeTimer -= dt;
    }

    if (this.missionStartBanner > 0) {
      this.missionStartBanner -= dt;
    }

    if (this.bossWarningTimer > 0) {
      this.bossWarningTimer -= dt;
    }

    // Update Player & Tanks
    if (this.player) {
      this.player.update(dt, this.keys, this.platforms, this.enemies, this.bullets, this.particles, snd);
    }
    for (const tank of this.slugTanks) {
      if (tank) tank.update(dt, this.keys, this.player, this.platforms, this.bullets, this.particles, snd);
    }

    // Update Lockdown Battle Gates
    for (const gate of this.battleGates) {
      gate.update(dt, this.player, this, snd);
    }

    // Update Boss
    if (this.boss && this.player) {
      if (this.player.x > this.bossTriggerX && !this.bossSpawned) {
        this.bossSpawned = true;
        this.boss.active = true;
        this.bossWarningTimer = 4.0;
        if (snd) {
          snd.playBossAlarm();
          snd.speak("Warning! Boss detected!");
        }
      }
      this.boss.update(dt, this.player, this.bullets, this.particles, snd);
    }

    // Update Camera
    this.updateCamera();

    // Update Enemies
    for (const enemy of this.enemies) {
      if (enemy.isAlive) {
        enemy.update(dt, this.player, this.platforms, this.bullets, this.particles, snd);
      }
    }

    // Update POWs
    for (const pow of this.pows) {
      pow.update(dt, this.pickups, snd);

      // Check if player reaches POW to untie
      if (!pow.isFreed && Math.abs(this.player.x - pow.x) < 42 && Math.abs(this.player.y - pow.y) < 50) {
        pow.free(this.pickups, snd);
        this.player.score += 500;
        this.powsFreed++;
        this.particles.push(new FloatingText(pow.x, pow.y - 25, '+500 POW', '#38bdf8'));
      }
    }

    // Update Pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.update(dt, this.platforms);

      // Collect item
      if (Math.abs(this.player.x - item.x) < 36 && Math.abs(this.player.y - item.y) < 42) {
        if (item.type === 'HMG') {
          this.player.currentWeapon = 'HEAVY_MACHINE_GUN';
          this.player.ammo = 200;
          this.particles.push(new FloatingText(item.x, item.y - 25, 'HEAVY MACHINE GUN!', '#facc15'));
          if (snd) snd.speak("Heavy Machine Gun!");
        } else if (item.type === 'SHOTGUN') {
          this.player.currentWeapon = 'SHOTGUN';
          this.player.ammo = 30;
          this.particles.push(new FloatingText(item.x, item.y - 25, 'SHOTGUN!', '#ef4444'));
          if (snd) snd.speak("Shotgun!");
        } else if (item.type === 'ROCKET') {
          this.player.currentWeapon = 'ROCKET';
          this.player.ammo = 25;
          this.particles.push(new FloatingText(item.x, item.y - 25, 'ROCKET LAUNCHER!', '#22c55e'));
          if (snd) snd.speak("Rocket Launcher!");
        } else if (item.type === 'MEDAL') {
          this.player.score += 1000;
          this.medalsCollected++;
          this.particles.push(new FloatingText(item.x, item.y - 25, '+1000 MEDAL', '#f59e0b'));
        } else if (item.type === 'GRENADE') {
          this.player.grenades += 5;
          this.particles.push(new FloatingText(item.x, item.y - 25, '+5 GRENADES!', '#ef4444'));
          if (snd) snd.playItemPickup();
        }
        this.pickups.splice(i, 1);
      }
    }

    // Update Bullets & Collisions
    this.updateBullets(dt);

    // Update FX Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.update(dt);
      if (!p.isAlive) this.particles.splice(i, 1);
    }

    // Check Victory Condition
    if (this.bossSpawned && !this.boss.isAlive && this.state === 'PLAYING' && !this.victoryScheduled) {
      this.victoryScheduled = true;
      setTimeout(() => {
        if (this.state === 'PLAYING') this.showVictory();
      }, 2500);
    }

    // Check Game Over Condition
    if (this.player.lives <= 0 && this.state === 'PLAYING' && !this.gameOverScheduled) {
      this.gameOverScheduled = true;
      setTimeout(() => {
        if (this.state === 'PLAYING') this.showGameOver();
      }, 1000);
    }
  }

  updateCamera() {
    if (this.bossSpawned) {
      const targetX = this.bossTriggerX - 100;
      this.cameraX += (targetX - this.cameraX) * 0.08;
      if (this.player.x < this.cameraX + 20) this.player.x = this.cameraX + 20;
      if (this.player.x > this.cameraX + this.width - 40) this.player.x = this.cameraX + this.width - 40;
      return;
    }

    // Lockdown Camera bounds when active Battle Gate is engaged
    for (const gate of this.battleGates) {
      if (gate.active && !gate.isCleared) {
        const lockCamX = gate.barrierX - this.width + 40;
        const targetCamX = this.player.x - this.width * 0.35;
        this.cameraX = Math.min(targetCamX, lockCamX);
        if (this.player.x > gate.barrierX - 45) {
          this.player.x = gate.barrierX - 45;
        }
        if (this.player.x < this.cameraX + 20) {
          this.player.x = this.cameraX + 20;
        }
        return;
      }
    }

    const targetCamX = this.player.x - this.width * 0.35;
    if (targetCamX > this.cameraX) {
      this.cameraX = targetCamX;
    }

    if (this.player.x < this.cameraX + 20) {
      this.player.x = this.cameraX + 20;
    }
  }

  updateBullets(dt) {
    const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.update(dt, this.platforms, this.particles, snd, this);

      if (!b.isAlive) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Check bullet freeing tied POW
      if (!b.isEnemy) {
        for (const pow of this.pows) {
          if (!pow.isFreed && Math.abs(b.x - pow.x) < 28 && Math.abs(b.y - pow.y) < 38) {
            pow.free(this.pickups, snd);
            this.player.score += 500;
            this.particles.push(new FloatingText(pow.x, pow.y - 25, '+500 POW', '#38bdf8'));
            b.isAlive = false;
            break;
          }
        }
      }

      if (!b.isAlive) {
        this.bullets.splice(i, 1);
        continue;
      }

      if (b.isEnemy) {
        if (b instanceof Grenade) continue;
        const pHit = Math.abs(b.x - this.player.x) < 24 && Math.abs(b.y - this.player.y) < 32;
        if (pHit) {
          // Record who/what killed the player for the Game Over summary
          this.player.lastKiller = b.source ? `${b.source} (${b.type})` : b.type;
          b.isAlive = false;
          this.player.takeDamage(b.damage, this.particles, snd);
          this.screenShake = 8;
          this.bullets.splice(i, 1);
          continue;
        }
      } else {
        let hit = false;
        for (const enemy of this.enemies) {
          if (!enemy.isAlive) continue;
          if (
            b.x > enemy.x - enemy.width / 2 &&
            b.x < enemy.x + enemy.width / 2 &&
            b.y > enemy.y - enemy.height / 2 &&
            b.y < enemy.y + enemy.height / 2
          ) {
            hit = true;
            if (b instanceof Grenade) {
              b.explode(this.particles, snd, this);
              break;
            }
            const killed = enemy.takeDamage(b.damage, this.particles, snd, b);
            if (killed) {
              const pts = (enemy.type === 'TANK' ? 800 : enemy.type === 'HELICOPTER' ? 600 : 200);
              this.player.score += pts;
              this.enemiesKilled++;
              this.particles.push(new FloatingText(enemy.x, enemy.y - 25, `+${pts}`, '#facc15'));
              for (const gate of this.battleGates) {
                if (gate.active && !gate.isCleared) {
                  gate.recordKill();
                }
              }
            }

            if (b.isPiercing) {
              b.pierceCount = (b.pierceCount || 1) - 1;
              if (b.pierceCount <= 0) b.isAlive = false;
            } else {
              b.isAlive = false;
            }

            if (b.isExplosive) {
              this.particles.push(new ExplosionFX(b.x, b.y, 42));
              this.screenShake = 6;
            }

            if (!b.isPiercing || !b.isAlive) break;
          }
        }

        if (!hit && this.boss.active && this.boss.isAlive) {
          if (
            b.x > this.boss.x - this.boss.width / 2 &&
            b.x < this.boss.x + this.boss.width / 2 &&
            b.y > this.boss.y - this.boss.height / 2 &&
            b.y < this.boss.y + this.boss.height / 2
          ) {
            if (b instanceof Grenade) {
              b.explode(this.particles, snd, this);
            } else {
              b.isAlive = false;
              const killed = this.boss.takeDamage(b.damage, this.particles, snd);
              if (killed) {
                this.player.score += 10000;
                this.particles.push(new FloatingText(this.boss.x, this.boss.y - 60, '+10000 BOSS DEFEATED!', '#ffcc00'));
              }
              this.screenShake = 5;
            }
            hit = true;
          }
        }

        if (hit && !b.isAlive) {
          this.bullets.splice(i, 1);
        }
      }
    }
  }

  showVictory() {
    this.state = 'VICTORY';
    const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
    if (snd) snd.speak("Misja ukończona!");
    if (!this.overlay) return;
    this.overlay.style.display = 'flex';
    this.overlay.classList.add('active');

    // Points breakdown
    const enemyPts = this.enemiesKilled * 200; // avg per enemy (infantry 200, heli 600, tank 800)
    const powPts = this.powsFreed * 500;
    const medalPts = this.medalsCollected * 1000;

    this.overlay.innerHTML = `
      <div class="title-container">
        <h1 class="game-title" style="color: #4ade80;">MISJA UKOŃCZONA!</h1>
        <p class="game-subtitle">ZHACKOWANA ROZWAŁKA W WUJASOWIE // ${this.selectedHero.name} ZWYCIĘŻYŁ</p>
        <p class="game-subtitle" style="color: #ffcc00; margin-top: 8px;">ZABITYCH WROGÓW: ${this.enemiesKilled}</p>
        <p class="game-subtitle" style="color: #38bdf8; margin-top: 4px;">POWÓW OWOCZYCH: ${this.powsFreed}</p>
        <p class="game-subtitle" style="color: #f59e0b; margin-top: 4px;">MEDALEK ZEBRANYCH: ${this.medalsCollected}</p>
        <hr style="border: none; border-top: 1px solid #334155; margin: 16px 0;">
        <div style="font-size: 14px; color: #cbd5e1; margin-bottom: 4px;">WYNIKI:</div>
        <div style="font-size: 13px; color: #94a3b8; margin-bottom: 2px;">• Wrógów: ${this.enemiesKilled} × ~200 PKT = ${enemyPts}</div>
        <div style="font-size: 13px; color: #94a3b8; margin-bottom: 2px;">• POWÓW: ${this.powsFreed} × 500 PKT = ${powPts}</div>
        <div style="font-size: 13px; color: #94a3b8; margin-bottom: 2px;">• Medalek: ${this.medalsCollected} × 1000 PKT = ${medalPts}</div>
        <div style="font-size: 13px; color: #94a3b8; margin-bottom: 2px;">• Boss: 1 × 10000 PKT = 10000</div>
        <div style="font-size: 18px; color: #ffcc00; font-weight: bold; margin: 12px 0;">WYNIK KOŃCOWY: ${this.player.score} PKT</div>
        <div style="font-size: 12px; color: #64748b; margin-bottom: 16px;">Hero: ${this.selectedHero.name} | Granaty: ${this.player.grenades} | Życia: ${this.player.lives}</div>

        <button id="restart-btn" class="arcade-btn start-pulse">ZAGRAJ PONOWNIE</button>
        <button id="menu-btn" class="arcade-btn start-pulse" style="margin-left: 12px; background: #1e293b; border-color: #38bdf8; color: #38bdf8;">MENU GŁÓWNY</button>
      </div>
    `;
    const restartBtn = document.getElementById('restart-btn');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        location.reload();
      });
    }
    const menuBtn = document.getElementById('menu-btn');
    if (menuBtn) {
      menuBtn.addEventListener('click', () => {
        this.state = 'TITLE';
        this.overlay.innerHTML = this.initialOverlayHTML || '';
        this.startBtn = document.getElementById('start-btn');
        this.heroCards = document.querySelectorAll('.hero-card');
        this.bindHeroOverlayEvents();
        if (this.selectedHero) {
          this.selectHero(this.selectedHero.id);
        }
        this.overlay.style.display = 'flex';
        this.overlay.classList.add('active');
      });
    }
  }

  showGameOver() {
    this.state = 'GAMEOVER';
    const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
    if (snd) snd.speak("Koniec gry!");
    if (!this.overlay) return;
    this.overlay.style.display = 'flex';
    this.overlay.classList.add('active');
    // Credits roll on death
    this.overlay.innerHTML = `
      <div class="title-container" style="text-align: center;">
        <h1 class="game-title" style="color: #ef4444;">KONIEC GRY</h1>
        <p class="game-subtitle">ZHACKOWANA ROZWAŁKA W WUJASOWIE // ${this.selectedHero.name} POLEGŁ</p>
        <p class="game-subtitle" style="color: #fbbf24; margin-top: 6px;">ZABITĄ Cię: ${this.player.lastKiller || 'nieznany wróg'}</p>
        <div style="font-size: 14px; color: #fbbf24; margin: 16px 0;">WYNIK: ${this.player.score} PKT</div>

        <!-- Credits roll -->
        <div style="margin-top: 24px; border-top: 2px solid #f59e0b; padding-top: 12px;">
          <h2 style="color: #ffcc00; margin-bottom: 10px; letter-spacing: 2px;">CREDITS</h2>
          <img src="assets/credits.gif" alt="Credits" style="max-width: 320px; border: 3px solid #f59e0b; border-radius: 6px; margin: 10px auto; display: block;">
          <div style="text-align: center; color: #cbd5e1; margin-bottom: 6px; letter-spacing: 1px;">AUTHOR: SINgapur</div>
          <div style="text-align: center; color: #ffcc00; font-weight: bold; margin-bottom: 6px;">CREATED BY: AI SLop</div>
          <div style="text-align: center; color: #cbd5e1; margin-bottom: 6px;">NOTHING DONE BY HAND</div>
          <div style="text-align: center; color: #ffcc00; font-weight: bold; margin-bottom: 16px;">"I'M TOO LAZY"</div>
        </div>

        <div style="display: flex; gap: 16px; margin-top: 24px;">
          <button id="continue-btn" class="arcade-btn start-pulse" style="background: #ef4444; color: white;">KONTYNUUJ MISJĘ</button>
          <button id="retry-btn" class="arcade-btn start-pulse">SPRÓBUJ PONOWNIE</button>
        </div>
      </div>
    `;
    const continueBtn = document.getElementById('continue-btn');
    if (continueBtn) {
      continueBtn.addEventListener('click', () => {
        location.reload();
      });
    }
    const retryBtn = document.getElementById('retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        this.retryGame();
      });
    }
  }

  retryGame() {
    // Reset to hero selection with selected hero preserved
    this.state = 'TITLE';
    if (this.overlay) {
      if (!document.getElementById('hero-selection-deck') && this.initialOverlayHTML) {
        this.overlay.innerHTML = this.initialOverlayHTML;
        this.startBtn = document.getElementById('start-btn');
        this.heroCards = document.querySelectorAll('.hero-card');
        this.bindHeroOverlayEvents();
        if (this.selectedHero) {
          this.selectHero(this.selectedHero.id);
        }
      }
      this.overlay.style.display = 'flex';
      this.overlay.classList.add('active');
    }
  }

  // --- RENDERING ---
  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.screenShake > 0) {
      const shakeX = (Math.random() - 0.5) * this.screenShake;
      const shakeY = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(shakeX, shakeY);
    }

    // 1. Draw Parallax Backgrounds
    this.drawBackground(ctx);

    // Apply Camera translation for world entities
    ctx.save();
    ctx.translate(-Math.floor(this.cameraX), 0);

    // --- Dynamic lighting & shadows (sun at top-right) ---
    this.drawLightAndShadows(ctx);

    // 2. Draw Platforms & Scenery
    this.drawPlatforms(ctx);

    // 2.5 Draw BattleGates (Arenas)
    for (const gate of this.battleGates) {
      Sprites.drawBattleGate(ctx, gate);
    }

    // 3. Draw POWs
    for (const pow of this.pows) {
      if (!pow.isDone) Sprites.drawPOW(ctx, pow);
    }

    // 4. Draw Supply Pickups
    for (const item of this.pickups) {
      Sprites.drawPickup(ctx, item);
    }

    // 5. Draw Enemies
    for (const enemy of this.enemies) {
      if (enemy.isAlive) {
        if (enemy.type === 'INFANTRY') Sprites.drawRebelSoldier(ctx, enemy);
        else if (enemy.type === 'SHIELD') Sprites.drawShieldSoldier(ctx, enemy);
        else if (enemy.type === 'TANK') Sprites.drawRebelTank(ctx, enemy);
        else if (enemy.type === 'HELICOPTER') Sprites.drawHelicopter(ctx, enemy);
        else if (enemy.type === 'HELICOPTER_ROCKET') Sprites.drawHelicopterRocket(ctx, enemy);
        else if (enemy.type === 'HELICOPTER_MINIGUN') Sprites.drawHelicopterMinigun(ctx, enemy);
        else if (enemy.type === 'ARTILLERY') Sprites.drawArtillery(ctx, enemy);
      }
    }

    // 6. Draw Boss
    if (this.boss.active && this.boss.isAlive) {
      Sprites.drawBoss(ctx, this.boss);
    }

    // 7. Draw SV-001 Tanks
    for (const tank of this.slugTanks) {
      if (tank) Sprites.drawTank(ctx, tank);
    }

    // 8. Draw Player (if not inside tank)
    if (this.player && !this.player.inTank) {
      Sprites.drawPlayer(ctx, this.player);
    }

    // 9. Draw Projectiles
    for (const bullet of this.bullets) {
      Sprites.drawBullet(ctx, bullet);
    }

    // 10. Draw Explosions & Particles
    for (const particle of this.particles) {
      if (particle instanceof ExplosionFX) {
        Sprites.drawExplosion(ctx, particle);
      } else {
        particle.draw(ctx);
      }
    }

    ctx.restore(); // Restore camera offset

    // 11. Draw Arcade HUD & Banners (Fixed on Screen)
    this.drawHUD(ctx);

    ctx.restore(); // Restore screen shake
  }

  drawBackground(ctx) {
    // Determine current sector based on camera position
    const sectorX = this.cameraX + this.width / 2;
    let sectorIndex = 0;
    const sectorBounds = [3000, 6500, 10200, 13800, 17200, 20600, 24000, 27400];
    for (let i = 0; i < sectorBounds.length; i++) {
      if (sectorX < sectorBounds[i]) {
        sectorIndex = i;
        break;
      }
    }
    sectorIndex = Math.min(sectorIndex, sectorBounds.length); // 0-8 for 9 sectors

    // Sector-specific sky colors
    const sectorSkyColors = [
      // Sector 1: Plaża - Beach, bright tropical
      ['#0f3523', '#1b6b41', '#4ade80', '#d97706'],
      // Sector 2: Ruiny - Ruins, muted earth tones
      ['#2d2014', '#4a2e1b', '#78350f', '#b45309'],
      // Sector 3: Depot - Earth tones, brown sky
      ['#3e2727', '#5d4037', '#8d6e63', '#bca89c'],
      // Sector 4: Most - Bridge, earth tones
      ['#5d4037', '#795548', '#8d6e63', '#bca89c'],
      // Sector 5: Bunker - Underground, earth brown/gray
      ['#4e342a', '#6d4c43', '#8d6e63', '#bca89c'],
      // Sector 6: Kompleks - Military, earth camo
      ['#6d4c43', '#5d4037', '#8d6e63', '#a08979'],
      // Sector 7: Forteca - Fortress, stone/earth
      ['#5d4037', '#795548', '#8d6e63', '#bca89c'],
      // Sector 8: Przed Konfrontacją - Pre-boss, ominous red
      ['#1e181b', '#27272a', '#3f3f46', '#71717a'],
      // Sector 9: Boss Arena - Red alert
      ['#7f1d1d', '#991b1b', '#b91c1c', '#f15656'],
    ];

    const skyColors = sectorSkyColors[sectorIndex];
    // --- Sky gradient: sector-specific atmosphere ---
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    skyGrad.addColorStop(0, skyColors[0]);   // deep top
    skyGrad.addColorStop(0.45, skyColors[1]); // mid
    skyGrad.addColorStop(0.75, skyColors[2]); // lighter
    skyGrad.addColorStop(1, skyColors[3]);    // warm horizon glow
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // --- Sun with glow and rays (parallax 0.05) ---
    const sunX = this.width * 0.75 - this.cameraX * 0.05;
    const sunY = 140;
    const sunRadius = 70;
    // Outer glow
    const glowGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunRadius * 1.6);
    glowGrad.addColorStop(0, 'rgba(254, 240, 138, 0.5)');
    glowGrad.addColorStop(0.4, 'rgba(254, 240, 138, 0.15)');
    glowGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius * 1.6, 0, Math.PI * 2);
    ctx.fill();
    // Sun body
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fill();
    // Sun rays with varying lengths
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
    ctx.lineWidth = 2.5;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      const len1 = sunRadius * 1.15 + Math.sin(a * 3) * 12;
      const len2 = sunRadius * 1.45 + Math.cos(a * 2) * 18;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * sunRadius, sunY + Math.sin(a) * sunRadius);
      ctx.lineTo(sunX + Math.cos(a) * len1, sunY + Math.sin(a) * len1);
      ctx.moveTo(sunX + Math.cos(a) * sunRadius, sunY + Math.sin(a) * sunRadius);
      ctx.lineTo(sunX + Math.cos(a) * len2, sunY + Math.sin(a) * len2);
      ctx.stroke();
    }

    // --- Far mountains layer (parallax 0.1) ---
    const farMountainColor = sectorIndex < 4 ? '#14532a' : '#2d2014';
    const farMountainColor2 = sectorIndex < 4 ? '#0f3523' : '#1e181b';
    ctx.fillStyle = farMountainColor;
    const farOffset = (this.cameraX * 0.1) % 400;
    for (let x = -400; x < this.width + 400; x += 300) {
      const rx = x - farOffset;
      ctx.beginPath();
      ctx.moveTo(rx, 340);
      ctx.lineTo(rx + 70, 210);
      ctx.lineTo(rx + 140, 340);
      ctx.fill();
      // slightly darker second ridge behind
      ctx.fillStyle = farMountainColor2;
      ctx.beginPath();
      ctx.moveTo(rx + 30, 340);
      ctx.lineTo(rx + 100, 240);
      ctx.lineTo(rx + 170, 340);
      ctx.fill();
      ctx.fillStyle = farMountainColor;
    }

    // --- Sector-specific terrain layer ---
    // Sector 0: Beach - sand dunes, no trees
    // Sector 1: Ruins - broken structures, rubble
    // Sector 2+: Forest/industrial - trees with sector colors
    if (sectorIndex === 0) {
      // Beach: sand dunes (parallax 0.06)
      const sandOffset = (this.cameraX * 0.06) % 200;
      for (let x = -300; x < this.width + 300; x += 100) {
        const sx = x - sandOffset;
        // Sand dune shape
        ctx.fillStyle = '#f4c286';
        ctx.beginPath();
        ctx.moveTo(sx, 340);
        ctx.quadraticCurveTo(sx + 30, 290, sx + 60, 340);
        ctx.quadraticCurveTo(sx + 90, 340, sx + 120, 300);
        ctx.lineTo(sx + 120, 340);
        ctx.fill();
        // Darker sand in dune troughs
        ctx.fillStyle = '#e8b873';
        ctx.beginPath();
        ctx.moveTo(sx + 60, 340);
        ctx.quadraticCurveTo(sx + 75, 320, sx + 90, 340);
        ctx.lineTo(sx + 120, 340);
        ctx.fill();
        // Small beach grass tufts
        ctx.fillStyle = '#84cc42';
        ctx.beginPath();
        ctx.arc(sx + 20, 338, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + 50, 336, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Palm trees on the beach (parallax 0.05) - matches the PLAŻA WUJASOWO sector theme
      const palmOffset = (this.cameraX * 0.05) % 160;
      for (let px = -200; px < this.width + 200; px += 150) {
        const tx = px - palmOffset;
        const cx = tx + 22; // trunk center x
        const trunkW = 10;
        const trunkH = 58;
        // Textured trunk
        ctx.fillStyle = '#6b4e2e';
        ctx.fillRect(cx - trunkW / 2, 282, trunkW, trunkH);
        ctx.fillStyle = '#4a321a';
        for (let t = 0; t < 3; t++) {
          ctx.fillRect(cx - 1 + t * 2, 282, 2, trunkH);
        }
        // Palm fronds radiating from the top of the trunk
        ctx.fillStyle = '#1b6b41';
        const fy = 282;
        // Left frond
        ctx.beginPath();
        ctx.moveTo(cx, fy);
        ctx.quadraticCurveTo(cx - 26, fy - 20, cx - 38, fy - 6);
        ctx.quadraticCurveTo(cx - 28, fy - 2, cx - 10, fy + 4);
        ctx.quadraticCurveTo(cx, fy, cx - 6, fy + 8);
        ctx.fill();
        // Right frond
        ctx.beginPath();
        ctx.moveTo(cx, fy);
        ctx.quadraticCurveTo(cx + 26, fy - 20, cx + 38, fy - 6);
        ctx.quadraticCurveTo(cx + 28, fy - 2, cx + 10, fy + 4);
        ctx.quadraticCurveTo(cx, fy, cx + 6, fy + 8);
        ctx.fill();
        // Top center frond
        ctx.beginPath();
        ctx.moveTo(cx, fy);
        ctx.quadraticCurveTo(cx, fy - 36, cx - 12, fy - 24);
        ctx.quadraticCurveTo(cx - 4, fy - 8, cx, fy);
        ctx.fill();
      }
    } else if (sectorIndex === 1) {
      // Ruins: broken stone structures (parallax 0.07)
      const ruinOffset = (this.cameraX * 0.07) % 160;
      for (let x = -300; x < this.width + 300; x += 120) {
        const rx = x - ruinOffset;
        // Broken wall fragments
        ctx.fillStyle = '#4a2e1b';
        ctx.fillRect(rx, 330, 20, 15);
        ctx.fillRect(rx + 8, 300, 12, 30);
        ctx.fillStyle = '#2d2014';
        ctx.fillRect(rx + 2, 315, 6, 20);
        // Rubble piles
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(rx + 10, 342, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(rx + 16, 346, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Forest/industrial sectors: trees (parallax 0.08)
      const treeOffset = (this.cameraX * 0.08) % 140;
      const treeCount = Math.ceil((this.width + 600) / 120);
      for (let i = 0; i <= treeCount; i++) {
        // Base grid position + small random jitter so trees don't look uniform
        const jitter = (Math.sin(i * 0.7 + Date.now() * 0.001) * 25);
        const tx = i * 120 - treeOffset + jitter;
        const cx = tx + 44; // tree center x
        const trunkW = 14;
        const trunkH = 95 + (i % 3 === 0 ? 10 : 0); // slight height variation

        // Trunk with texture (brown + vertical detail lines)
        ctx.fillStyle = '#5d3e22';
        ctx.fillRect(cx - trunkW / 2, 250, trunkW, trunkH);
        ctx.fillStyle = '#4a2e1b';
        for (let t = 0; t < 3; t++) {
          ctx.fillRect(cx - 2 + t * 3, 250, 2, trunkH);
        }
        // Trunk base naturally blends into ground (no separate dark flare)
        ctx.fillStyle = '#14532a';
        // Bottom tier (widest)
        const w1 = 48;
        ctx.beginPath();
        ctx.moveTo(cx - w1, 260);
        ctx.lineTo(cx, 165 + (i % 2 === 0 ? 0 : 5));
        ctx.lineTo(cx + w1, 260);
        ctx.lineTo(cx + w1 - 8, 260);
        ctx.lineTo(cx + w1 / 2 - 6, 280);
        ctx.lineTo(cx - w1 / 2 + 6, 280);
        ctx.lineTo(cx - w1 + 8, 260);
        ctx.fill();
        // Middle tier
        const w2 = 34;
        ctx.beginPath();
        ctx.moveTo(cx - w2, 225);
        ctx.lineTo(cx, 145 + (i % 2 === 0 ? 0 : 5));
        ctx.lineTo(cx + w2, 225);
        ctx.lineTo(cx + w2 - 6, 225);
        ctx.lineTo(cx + w2 / 2 - 4, 238);
        ctx.lineTo(cx - w2 / 2 + 4, 238);
        ctx.lineTo(cx - w2 + 6, 225);
        ctx.fill();
        // Top tier
        const w3 = 22;
        ctx.beginPath();
        ctx.moveTo(cx - w3, 200);
        ctx.lineTo(cx, 125 + (i % 2 === 0 ? 0 : 5));
        ctx.lineTo(cx + w3, 200);
        ctx.lineTo(cx + w3 - 4, 200);
        ctx.lineTo(cx + w3 / 2 - 2, 210);
        ctx.lineTo(cx - w3 / 2 + 2, 210);
        ctx.lineTo(cx - w3 + 4, 200);
        ctx.fill();

        // Canopy highlight (lighter green on left side)
        ctx.fillStyle = '#22803d';
        ctx.beginPath();
        ctx.moveTo(cx - w1, 260);
        ctx.lineTo(cx - 18, 210);
        ctx.lineTo(cx - 35, 250);
        ctx.lineTo(cx - w1 - 4, 255);
        ctx.fill();

        // Vines hanging from branches (curved, natural)
        ctx.strokeStyle = 'rgba(34, 97, 65, 0.4)';
        ctx.lineWidth = 1;
        const vineY = 215;
        // Left vine
        ctx.beginPath();
        ctx.moveTo(cx - 14, vineY);
        ctx.quadraticCurveTo(cx - 32, vineY + 35, cx - 44, vineY + 75);
        ctx.stroke();
        // Right vine
        ctx.beginPath();
        ctx.moveTo(cx + 14, vineY);
        ctx.quadraticCurveTo(cx + 32, vineY + 30, cx + 44, vineY + 70);
        ctx.stroke();

        // Small branch details
        ctx.strokeStyle = 'rgba(20, 83, 42, 0.5)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(cx - 10, 238);
        ctx.lineTo(cx - 24, 250);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 10, 235);
        ctx.lineTo(cx + 24, 248);
        ctx.stroke();
      }
    }
    // --- Mid mountains layer (parallax 0.3) ---
    const midMountainColor = sectorIndex < 2 ? '#2d2014' : '#5d4037';
    ctx.fillStyle = midMountainColor;
    const midOffset = (this.cameraX * 0.3) % 500;
    for (let x = -500; x < this.width + 500; x += 220) {
      const mx = x - midOffset;
      ctx.beginPath();
      ctx.moveTo(mx, 340);
      ctx.lineTo(mx + 55, 220);
      ctx.lineTo(mx + 110, 340);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(mx + 25, 340);
      ctx.lineTo(mx + 85, 260);
      ctx.lineTo(mx + 145, 340);
      ctx.fill();
    }

    // --- Sector-specific bushes / shrubs near ground (parallax 0.4) ---
    const bushOffset = (this.cameraX * 0.4) % 130;
    for (let x = -200; x < this.width + 200; x += 150) {
      const bx = x - bushOffset;
      if (sectorIndex === 0) {
        // Beach: sparse beach grass tufts
        ctx.fillStyle = '#84cc42';
        ctx.beginPath();
        ctx.arc(bx + 5, 348, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(bx - 6, 344, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + 12, 344, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (sectorIndex === 1) {
        // Ruins: rubble and debris piles
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(bx + 5, 348, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5d4037';
        ctx.beginPath();
        ctx.arc(bx - 4, 342, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + 14, 342, 8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Jungle/industrial bushes
        ctx.fillStyle = '#1b6b41';
        ctx.beginPath();
        ctx.arc(bx + 5, 348, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22803d';
        ctx.beginPath();
        ctx.arc(bx - 8, 342, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + 18, 342, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(bx, 338, 10, 0, Math.PI * 2);
        ctx.fill();
        // Small grass tufts at bush base
        ctx.fillStyle = '#84cc42';
        for (let g = 0; g < 3; g++) {
          ctx.beginPath();
          ctx.arc(bx - 6 + g * 6, 358, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // --- Clouds layer (parallax 0.5) ---
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    const cloudOffset = (this.cameraX * 0.5) % 300;
    for (let x = -400; x < this.width + 400; x += 260) {
      const cx = x - cloudOffset;
      const cy = 90 + Math.sin(x * 0.015 + Date.now() * 0.0008) * 24;
      ctx.beginPath();
      ctx.arc(cx - 34, cy, 26, 0, Math.PI * 2);
      ctx.arc(cx - 12, cy - 10, 30, 0, Math.PI * 2);
      ctx.arc(cx + 14, cy, 28, 0, Math.PI * 2);
      ctx.arc(cx + 42, cy + 6, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- Distant birds / butterflies (parallax 0.7) ---
    ctx.fillStyle = 'rgba(34, 97, 65, 0.35)';
    const birdOffset = (this.cameraX * 0.7) % 250;
    for (let x = -300; x < this.width + 300; x += 170) {
      const bx = x - birdOffset;
      const by = 115 + Math.sin(bx * 0.025 + Date.now() * 0.0015) * 22;
      ctx.beginPath();
      ctx.moveTo(bx - 7, by);
      ctx.lineTo(bx, by - 5);
      ctx.lineTo(bx + 7, by);
      ctx.moveTo(bx - 7, by + 4);
      ctx.lineTo(bx, by + 1);
      ctx.lineTo(bx + 7, by + 4);
      ctx.fill();
    }
  }

  drawPlatforms(ctx) {
    // Determine current sector for terrain styling
    const sectorX = this.cameraX + this.width / 2;
    let sectorIndex = 0;
    const sectorBounds = [3000, 6500, 10200, 13800, 17200, 20600, 24000, 27400];
    for (let i = 0; i < sectorBounds.length; i++) {
      if (sectorX < sectorBounds[i]) {
        sectorIndex = i;
        break;
      }
    }
    sectorIndex = Math.min(sectorIndex, sectorBounds.length);

    // Sector-specific ground colors
    const groundColors = [
      // Beach: sand (light tan/beige)
      ['#f4c286', '#e8b873', '#f0e68c'],
      // Ruins: stone/rubble
      ['#5d4037', '#4e342a', '#795548'],
      // Depot: green forest
      ['#1b6b41', '#14532a', '#22803d'],
      // Bridge: steel/blue-gray
      ['#374151', '#2c3e50', '#546e7a'],
      // Bunker: dark green/gray
      ['#2d3436', '#1b2734', '#3e5056'],
      // Military: camo/gray-green
      ['#4d5d36', '#374633', '#6b7e4f'],
      // Fortress: stone/gray
      ['#6e6e73', '#5d6065', '#8a8a8e'],
      // Pre-boss: dark/ominous
      ['#2d3436', '#1b2734', '#3e5056'],
      // Boss Arena: red/dark
      ['#3e2727', '#2e1111', '#5e2a2a'],
    ];

    const ground = groundColors[sectorIndex];

    for (const plat of this.platforms) {
      if (plat.y === 450) {
        // Ground surface - sector-specific
        ctx.fillStyle = ground[0];
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = ground[1];
        ctx.fillRect(plat.x, plat.y, plat.w, 14);
        // Sector-specific grass/sand tufts
        if (sectorIndex === 0) {
          // Beach: sand tufts + sand texture dots
          ctx.fillStyle = ground[2];
          for (let i = plat.x + 40; i < plat.x + plat.w; i += 60) {
            ctx.beginPath();
            ctx.arc(i + 10, plat.y - 8, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(i + 30, plat.y - 6, 8, 0, Math.PI * 2);
            ctx.fill();
          }
          // Fine sand grain texture
          ctx.fillStyle = 'rgba(244, 194, 134, 0.5)';
          for (let gx = plat.x; gx < plat.x + plat.w; gx += 22) {
            for (let gy = plat.y - 10; gy < plat.y - 2; gy += 16) {
              if ((gx + gy) % 37 === 0) {
                ctx.beginPath();
                ctx.arc(gx + 3, gy + 3, 2, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        } else {
          // Grass tufts for other sectors
          ctx.fillStyle = '#84cc42';
          for (let i = plat.x + 40; i < plat.x + plat.w; i += 60) {
            ctx.beginPath();
            ctx.arc(i + 10, plat.y - 8, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(i + 30, plat.y - 6, 8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Elevated platforms - sector-specific
        ctx.fillStyle = ground[0];
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = ground[1];
        ctx.fillRect(plat.x, plat.y, plat.w, 4);
        // Mossy edge detail
        ctx.fillStyle = sectorIndex === 0 ? '#84cc42' : '#4ade80';
        ctx.fillRect(plat.x + 10, plat.y + plat.h, 8, 450 - (plat.y + plat.h));
        ctx.fillRect(plat.x + plat.w - 18, plat.y + plat.h, 8, 450 - (plat.y + plat.h));
      }
    }
    // --- Level End Marker (Flag Pole + Waving Flag at x = levelWidth) ---
    const endX = this.levelWidth;
    // Flag pole
    ctx.fillStyle = ground[1];
    ctx.fillRect(endX - 3, 280, 6, 170);
    ctx.fillStyle = '#2d2014';
    ctx.fillRect(endX - 2, 275, 3, 175);
    // Waving flag (animated)
    const flagWave = Math.sin(Date.now() * 0.02) * 8;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(endX + 3, 285 + flagWave);
    ctx.lineTo(endX + 26, 300 + flagWave);
    ctx.lineTo(endX + 3, 315 + flagWave);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Flag pole base
    ctx.fillStyle = ground[0];
    ctx.fillRect(endX - 4, 445, 10, 5);
    // Finish line border
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(endX, 260);
    ctx.lineTo(endX, 450);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(endX + 2, 260);
    ctx.lineTo(endX + 2, 450);
    ctx.stroke();
  }

  // --- Dynamic lighting & shadows from the sun (top-right) ---
  // Simulates ray-traced shadows: every object casts a shadow away from the sun.
  drawLightAndShadows(ctx) {
    // Sun position (screen coords, matched to drawBackground)
    const sunX = this.width * 0.75 - this.cameraX * 0.05;
    const sunY = 140;

    // Sun glare / lens flare
    const flareGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 220);
    flareGrad.addColorStop(0, 'rgba(254, 240, 138, 0.25)');
    flareGrad.addColorStop(0.35, 'rgba(254, 240, 138, 0.08)');
    flareGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = flareGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 220, 0, Math.PI * 2);
    ctx.fill();

    // Ambient occlusion / vignette from light
    const vignette = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 520);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.18)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(-Math.floor(this.cameraX), 0);

    const shadowColor = 'rgba(0, 0, 0, 0.28)';

    // Platform ground shadows (cast bottom-left, away from sun)
    for (const plat of this.platforms) {
      const sx = plat.x - 12;
      const sy = plat.y + plat.h + 10;
      ctx.fillStyle = shadowColor;
      ctx.fillRect(sx, sy, plat.w, 10);
    }

    // Player shadow
    if (this.player && !this.player.inTank) {
      const sx = this.player.x - 10;
      const sy = this.player.y + this.player.height + 7;
      ctx.fillStyle = shadowColor;
      ctx.beginPath();
      ctx.ellipse(sx + this.player.width / 2, sy, this.player.width / 2, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemy shadows
    for (const enemy of this.enemies) {
      if (enemy.isAlive) {
        const sx = enemy.x - 8;
        const sy = enemy.y + enemy.height / 2 + 7;
        ctx.fillStyle = shadowColor;
        ctx.beginPath();
        ctx.ellipse(sx + enemy.width / 2, sy, enemy.width / 2, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Tank shadows
    for (const tank of this.slugTanks) {
      if (tank) {
        const sx = tank.x - 12;
        const sy = tank.y + tank.height + 10;
        ctx.fillStyle = shadowColor;
        ctx.fillRect(sx, sy, tank.width, 12);
      }
    }

    // Boss shadow
    if (this.boss && this.boss.active && this.boss.isAlive) {
      const sx = this.boss.x - 16;
      const sy = this.boss.y + this.boss.height / 2 + 11;
      ctx.fillStyle = shadowColor;
      ctx.beginPath();
      ctx.ellipse(sx + this.boss.width / 2, sy, this.boss.width / 2, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawHUD(ctx) {
    if (!this.player) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const heroId = (this.selectedHero ? this.selectedHero.id : 'BADZIEJEK').toLowerCase();
    const heroColor = this.selectedHero.themeColor || '#38bdf8';

    // 1. Hero Portrait Bezel in top-left
    const pImg = SpriteSheet.get('portrait_' + heroId);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 14, 46, 52);
    ctx.strokeStyle = heroColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 14, 46, 52);

    if (pImg && pImg.complete && pImg.naturalWidth > 0) {
      ctx.drawImage(pImg, 20, 16, 42, 48);
    }

    // 1P Badge & Hero Name
    ctx.font = '11px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffcc00';
    ctx.fillText('1P', 74, 28);

    ctx.fillStyle = heroColor;
    ctx.fillText(this.selectedHero.name, 104, 28);

    // Score
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(this.player.score).padStart(6, '0'), 220, 28);

    // Current Weapon & Ammo
    let weaponName = this.selectedHero.weaponTitle;
    let weaponColor = heroColor;

    if (this.player.currentWeapon === 'HEAVY_MACHINE_GUN') {
      weaponName = 'HEAVY M.G.';
      weaponColor = '#facc15';
    } else if (this.player.currentWeapon === 'SHOTGUN') {
      weaponName = 'SHOTGUN';
      weaponColor = '#ef4444';
    } else if (this.player.currentWeapon === 'ROCKET') {
      weaponName = 'ROCKET L.';
      weaponColor = '#22c55e';
    }

    ctx.font = '9px "Press Start 2P", monospace';
    ctx.fillStyle = weaponColor;
    ctx.fillText(`ARMS: ${weaponName}`, 74, 46);

    ctx.fillStyle = '#ffffff';
    const ammoText = this.player.ammo === Infinity ? '∞' : String(this.player.ammo);
    ctx.fillText(`AMMO: ${ammoText}`, 74, 62);

    // Special Ability Status Gauge
    if (this.player.specialTimer > 0) {
      ctx.fillStyle = '#facc15';
      ctx.fillText(`OVERDRIVE: ${this.player.specialTimer.toFixed(1)}s`, 74, 78);
    } else if (this.player.specialCooldown <= 0) {
      ctx.fillStyle = heroColor;
      ctx.fillText(`POWER: READY [Q]`, 74, 78);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillText(`POWER: ${this.player.specialCooldown.toFixed(0)}s`, 74, 78);
    }

    // Grenades & Lives - Show 3 hearts + lives count
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`BOMB: ${this.player.grenades}`, this.width - 180, 28);

    // Grenade Throw Button (dedicated UI button)
    const btnX = this.width - 240;
    const btnY = 20;
    const btnW = 100;
    const btnH = 24;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.strokeRect(btnX, btnY, btnW, btnH);
    ctx.fillStyle = '#ef4444';
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('THROW [L]', btnX + btnW / 2, btnY + 17);
    ctx.textAlign = 'left';

    // Draw 3 heart icons for lives
    const heartX = this.width - 200;
    const heartY = 50;
    const heartSize = 16;
    const hearts = 3;
    const lives = this.player.lives;

    for (let i = 0; i < hearts; i++) {
      const isFilled = i < lives;
      ctx.fillStyle = isFilled ? '#ef4444' : '#334155';
      ctx.beginPath();
      ctx.moveTo(heartX + i * 22, heartY);
      ctx.bezierCurveTo(heartX + i * 22 - 8, heartY - 8, heartX + i * 22 - 12, heartY - 4, heartX + i * 22, heartY);
      ctx.bezierCurveTo(heartX + i * 22 + 12, heartY - 4, heartX + i * 22 + 8, heartY - 8, heartX + i * 22, heartY);
      ctx.bezierCurveTo(heartX + i * 22 + 8, heartY - 8, heartX + i * 22 + 4, heartY - 4, heartX + i * 22, heartY + 8);
      ctx.bezierCurveTo(heartX + i * 22 - 4, heartY - 4, heartX + i * 22 - 8, heartY - 8, heartX + i * 22, heartY);
      ctx.fill();
    }

    ctx.fillStyle = '#ef4444';
    ctx.font = '9px "Press Start 2P", monospace';
    ctx.fillText(`LIVES: ${lives}`, this.width - 140, 58);

    ctx.restore();

    // Tank Status (if player is inside)
    const activeTank = this.player.tankRef || this.slugTanks[0];
    if (this.player.inTank && activeTank) {
      ctx.save();
      ctx.font = '9px "Press Start 2P", monospace';
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`SLUG ARMOR: [${'♥'.repeat(Math.max(0, activeTank.hp))}]`, this.width - 260, 76);
      ctx.restore();
    }

    // Boss Health Bar
    if (this.boss.active && this.boss.isAlive) {
      const barWidth = 420;
      const barHeight = 16;
      const barX = (this.width - barWidth) / 2;
      const barY = 35;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(barX - 4, barY - 18, barWidth + 8, barHeight + 26);

      ctx.font = '10px "Press Start 2P", monospace';
      ctx.fillStyle = '#ef4444';
      ctx.fillText('BOSS: IRON BEHEMOTH', barX, barY - 4);

      ctx.fillStyle = '#450a0a';
      ctx.fillRect(barX, barY, barWidth, barHeight);

      const hpPct = Math.max(0, this.boss.hp / this.boss.maxHp);
      ctx.fillStyle = hpPct > 0.4 ? '#ef4444' : '#eab308';
      ctx.fillRect(barX, barY, barWidth * hpPct, barHeight);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(barX, barY, barWidth, barHeight);
    }

    // "MISSION 1 START" Banner
    if (this.missionStartBanner > 0) {
      ctx.save();
      ctx.font = '22px "Press Start 2P", monospace';
      ctx.fillStyle = '#ffcc00';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#dc2626';
      ctx.fillText('ZHACKOWANA ROZWAŁKA: START!', this.width / 2, this.height / 2 - 40);
      ctx.restore();
    }

    // "WARNING!" Boss Alert Banner
    if (this.bossWarningTimer > 0 && Math.floor(Date.now() / 250) % 2 === 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(220, 38, 38, 0.35)';
      ctx.fillRect(0, this.height / 2 - 70, this.width, 90);

      ctx.font = '24px "Press Start 2P", monospace';
      ctx.fillStyle = '#ffcc00';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#ff0000';
      ctx.fillText('WARNING! BOSS APPROACHING!', this.width / 2, this.height / 2 - 20);
      ctx.font = '12px "Press Start 2P", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('TARGET: THE IRON BEHEMOTH BATTLESHIP', this.width / 2, this.height / 2 + 10);
      ctx.restore();
    }

    // Paused Message
    if (this.state === 'PAUSED') {
      ctx.save();
      ctx.font = '28px "Press Start 2P", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', this.width / 2, this.height / 2);
      ctx.restore();
    }

    // Volume Adjustment Overlay Notice
    if (this.volumeNoticeTimer > 0) {
      ctx.save();
      const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
      const volPct = snd ? Math.round(snd.getMasterVolume() * 100) : 30;
      const alpha = Math.min(1, this.volumeNoticeTimer * 1.5);
      ctx.fillStyle = `rgba(15, 23, 42, ${0.9 * alpha})`;
      ctx.fillRect(this.width / 2 - 120, 95, 240, 36);
      ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(this.width / 2 - 120, 95, 240, 36);

      ctx.font = '10px "Press Start 2P", monospace';
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.textAlign = 'center';
      ctx.fillText(`VOLUME: ${volPct}%`, this.width / 2, 118);
      ctx.restore();
    }

    // 5-Sector Mission Progress Radar (Arcade Tracker at bottom)
    const radarW = 620;
    const radarH = 22;
    const radarX = (this.width - radarW) / 2;
    const radarY = this.height - 24;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(radarX - 8, radarY - 6, radarW + 16, radarH + 10);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(radarX - 8, radarY - 6, radarW + 16, radarH + 10);

    // Track baseline
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(radarX, radarY + 4);
    ctx.lineTo(radarX + radarW, radarY + 4);
    ctx.stroke();

    // Progress line
    const progressRatio = Math.min(1, Math.max(0, this.player.x / this.levelWidth));
    ctx.strokeStyle = heroColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(radarX, radarY + 4);
    ctx.lineTo(radarX + radarW * progressRatio, radarY + 4);
    ctx.stroke();

    // Sectors / Checkpoint Nodes
    const sectors = [
      { name: 'PLAŻA', pct: 0.0, color: '#38bdf8' },
      { name: 'RUINY', pct: 0.22, color: '#facc15' },
      { name: 'DEPOT', pct: 0.45, color: '#4ade80' },
      { name: 'MOST', pct: 0.70, color: '#fb923c' },
      { name: 'BEHEMOT', pct: 0.95, color: '#ef4444' }
    ];

    ctx.font = '7px "Press Start 2P", monospace';
    ctx.textAlign = 'center';

    for (const s of sectors) {
      const nodeX = radarX + radarW * s.pct;
      const isPassed = progressRatio >= s.pct;

      // Node pin
      ctx.fillStyle = isPassed ? s.color : '#64748b';
      ctx.beginPath();
      ctx.arc(nodeX, radarY + 4, isPassed ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();

      // Sector label
      ctx.fillStyle = isPassed ? s.color : '#94a3b8';
      ctx.fillText(s.name, nodeX, radarY + 16);
    }

    // Moving player locator marker (glowing arrow pointing down to current position)
    const playerTrackX = radarX + radarW * progressRatio;
    ctx.fillStyle = heroColor;
    ctx.beginPath();
    ctx.moveTo(playerTrackX, radarY + 2);
    ctx.lineTo(playerTrackX - 5, radarY - 5);
    ctx.lineTo(playerTrackX + 5, radarY - 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// Instantiate and start the game engine
window.addEventListener('DOMContentLoaded', () => {
  window.game = new Game();
  window.game.start();
});

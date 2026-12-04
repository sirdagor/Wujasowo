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
    this.havoc = null;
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
    this.havocTriggerX = 14800;
    this.havocSpawned = false;
    this.victoryScheduled = false;
    this.gameOverScheduled = false;

    // UI Elements
    this.overlay = document.getElementById('game-overlay');
    this.initialOverlayHTML = this.overlay ? this.overlay.innerHTML : '';
    this.startBtn = document.getElementById('start-btn');
    this.activeHeroLabel = document.getElementById('active-hero-label');
    this.heroCards = document.querySelectorAll('.hero-card');

    this.groundPatterns = new Map();
    // Godmode for testing — enabled via ?godmode=true
    this.godMode = false;
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('godmode') === 'true') this.godMode = true;
      } catch (e) {}
    }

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
    this.player.godMode = this.godMode;
    // Three SV-001 Metal Slug tanks positioned across the level
    this.slugTanks = [new SlugTank(5600, 440), new SlugTank(11200, 440), new SlugTank(18500, 440)];
    this.boss = new Boss(14700, 360);
    this.havoc = new HavocBoss(15400, 180);

    this.enemies = [];
    this.battleGates = [];
    this.pows = [];
    this.pickups = [];
    this.bullets = [];
    this.particles = [];
    this.cameraX = 0;
    this.screenShake = 0;
    this.bossSpawned = false;
    this.havocSpawned = false;
    this.bossWarningName = 'HAVOC';
    this.bossWarningTimer = 0;
    this.victoryScheduled = false;
    this.gameOverScheduled = false;

    // Mission stats
    this.enemiesKilled = 0;
    this.powsFreed = 0;
    this.medalsCollected = 0;

    // Lockdown encounter gates
    this.battleGates = [
      new BattleGate(2800, 750, "PLAŻA WUJASOWO - WYBRZEŻE", 8),
      new BattleGate(6400, 800, "RUINY DZIELNICY WUJASOWO", 10),
      new BattleGate(10000, 850, "LESNY SZLAK WUJASOWO", 12),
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

      // Sector 3: Lesny szlak Wujasowo (x = 6500..10200)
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

    // Place each captive on the nearest supporting surface at mission start.
    for (const pow of this.pows) pow.snapToGround(this.platforms);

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

    // Sector 3 Enemies: Forest trail
    this.spawnEnemy(6800, 440, 'INFANTRY');
    this.spawnEnemy(7500, 440, 'TANK');
    this.spawnEnemy(7850, 330, 'INFANTRY');
    this.spawnEnemy(8200, 180, 'HELICOPTER');
    this.spawnEnemy(8950, 440, 'INFANTRY');
    this.spawnEnemy(9300, 440, 'TANK');
    this.spawnEnemy(9650, 180, 'HELICOPTER_MINIGUN');
    // Shield enemies guard the forest ruins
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
        snd.stopMenuBgm();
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
    // Menu music on title screen; silence any in-game BGM
    try {
      const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
      if (snd) {
        snd.stopBgm();
        snd.startMenuBgm();
      }
    } catch (err) {}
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
          if (e.button === 0) {
            this.keys.fire = true;
          } else if (e.button === 2) {
            this.keys.grenade = true;
          }
        }
      });
      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) {
          this.keys.fire = false;
          this.keys.grenade = false;
        }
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
      this.screenShake -= dt * 18;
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

    // Mid-level Havoc helicopter boss
    if (this.havoc && this.player) {
      if (this.player.x > this.havocTriggerX && !this.havocSpawned) {
        this.havocSpawned = true; this.havoc.active = true; this.bossWarningName = 'HAVOC'; this.bossWarningTimer = 4.0;
        if (snd) { snd.playBossAlarm(); snd.speak('Havoc boss detected!'); }
      }
      this.havoc.update(dt, this.player, this.bullets, this.particles, snd);
    }

    // Update Boss
    if (this.boss && this.player) {
      if (this.player.x > this.bossTriggerX && !this.bossSpawned) {
        this.bossSpawned = true;
        this.boss.active = true;
        this.bossWarningName = 'IRON BEHEMOTH';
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
      if (!enemy.isAlive) continue;
      const isHelicopter = enemy.type === 'HELICOPTER' || enemy.type === 'HELICOPTER_ROCKET' || enemy.type === 'HELICOPTER_MINIGUN';
      // Activate helicopters only near their authored encounter point so distant aircraft
      // do not all chase the player and bunch up at the start of the mission.
      if (isHelicopter && Math.abs(enemy.x - this.player.x) > 950) continue;
      enemy.update(dt, this.player, this.platforms, this.bullets, this.particles, snd);
    }

    // Keep nearby aircraft in separate lanes so multiple encounters stay readable.
    const nearbyHelicopters = this.enemies
      .filter(e => e.isAlive && (e.type === 'HELICOPTER' || e.type === 'HELICOPTER_ROCKET' || e.type === 'HELICOPTER_MINIGUN') && Math.abs(e.x - this.player.x) <= 1100)
      .sort((a, b) => a.x - b.x);
    for (let i = 1; i < nearbyHelicopters.length; i++) {
      const previous = nearbyHelicopters[i - 1];
      const current = nearbyHelicopters[i];
      const minGap = 300;
      if (current.x - previous.x < minGap) current.x = previous.x + minGap;
    }

    // Update POWs
    for (const pow of this.pows) {
      pow.update(dt, this.platforms, this.pickups, snd);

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
    if (this.bossSpawned && !this.boss.isAlive && this.havocSpawned && !this.havoc.isAlive && this.state === 'PLAYING' && !this.victoryScheduled) {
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
    if (this.bossSpawned || (this.havocSpawned && this.havoc && this.havoc.isAlive)) {
      const targetX = this.bossSpawned ? this.bossTriggerX - 100 : this.havocTriggerX - 100;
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
          if (b.isNapalm) this.particles.push(new ExplosionFX(b.x, b.y, 26, 'DEFAULT', 0.3));
          this.screenShake = b.isNapalm ? 5 : 8;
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
            } else if (b.type === 'PLASMA_GREEN') {
              this.particles.push(new ExplosionFX(b.x, b.y, 24, 'GREEN', 0.22));
            }

            if (!b.isPiercing || !b.isAlive) break;
          }
        }

        if (!hit && this.havoc && this.havoc.active && this.havoc.isAlive) {
          if (b.x > this.havoc.x - this.havoc.width / 2 && b.x < this.havoc.x + this.havoc.width / 2 && b.y > this.havoc.y - this.havoc.height / 2 && b.y < this.havoc.y + this.havoc.height / 2) {
            if (b instanceof Grenade) b.explode(this.particles, snd, this);
            else {
              b.isAlive = false; const killed = this.havoc.takeDamage(b.damage, this.particles, snd);
              if (killed) { this.player.score += 7000; this.particles.push(new FloatingText(this.havoc.x, this.havoc.y - 60, '+7000 HAVOC DOWN!', '#ffcc00')); }
              this.screenShake = 4;
            }
            hit = true;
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
              if (b.type === 'PLASMA_GREEN') {
                this.particles.push(new ExplosionFX(b.x, b.y, 24, 'GREEN', 0.22));
              }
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
    // Ostre, pikselowe krawędzie — brak rozmycia na pierwszym planie
    ctx.imageSmoothingEnabled = false;

    if (this.screenShake > 0) {
      const shakeX = (Math.random() - 0.5) * this.screenShake;
      const shakeY = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(shakeX, shakeY);
    }

    // Use the supplied panorama directly for the beach and forest sections.
    this.drawBackground(ctx);
    const sceneX = this.cameraX + this.width / 2;
    const sceneBackdropActive = (sceneX < 3000 && SpriteSheet.get('background_beach')?.complete && SpriteSheet.get('background_beach')?.naturalWidth > 0)
      || (sceneX >= 6500 && sceneX < 10200 && SpriteSheet.get('background_forest')?.complete && SpriteSheet.get('background_forest')?.naturalWidth > 0);
    if (!sceneBackdropActive) {
      this.drawDistantLayer(ctx);
      this.drawMidGround(ctx);
    }

    // Apply Camera translation for world entities
    ctx.save();
    ctx.translate(-Math.floor(this.cameraX), 0);

    // --- Dynamic lighting & shadows (sun at top-right) ---
    this.drawLightAndShadows(ctx);

    // 3. Draw Foreground Ground (textured ground with soft shadow)
    this.drawForegroundGround(ctx);

    // 4. Draw Platforms (elevated only, textured)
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

    // 6. Draw Bosses
    if (this.havoc && this.havoc.active && this.havoc.isAlive) Sprites.drawHavoc(ctx, this.havoc);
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

    const sceneBackdrop = sectorIndex === 0
      ? { image: SpriteSheet.get('background_beach'), start: 0, end: 3000 }
      : (sectorIndex === 2 ? { image: SpriteSheet.get('background_forest'), start: 6500, end: 10200 } : null);
    if (sceneBackdrop?.image?.complete && sceneBackdrop.image.naturalWidth > 0) {
      const image = sceneBackdrop.image;
      const drawWidth = this.height * image.naturalWidth / image.naturalHeight;
      const panDistance = Math.max(0, drawWidth - this.width);
      const panProgress = Math.max(0, Math.min(1,
        (this.cameraX - sceneBackdrop.start) / Math.max(1, sceneBackdrop.end - sceneBackdrop.start - this.width)));
      const panX = panDistance * panProgress;
      ctx.drawImage(image, -panX, 0, drawWidth, this.height);
      return;
    }

    // --- Sky gradient: sector-specific atmosphere ---
    // sectorSkyColors[sectorIndex] = [deepTop, mid, lighter, warmHorizonGlow]
    // 9 sectors matching sectorBounds: Beach, Ruins, Forest, Bridge, Bunker, Military, Fortress, Pre-Boss, Boss
    const sectorSkyColors = [
      // Sector 0: Beach — warm coastal sunset
      ['#203b45', '#626072', '#e58a63', '#ffd39a'],
      // Sector 1: Ruins — dusty overcast
      ['#1f2937', '#4b5563', '#9ca3af', '#c26553'],
      // Sector 2: Forest — sunset canopy
      ['#172c2a', '#4b414e', '#a96257', '#ffb56e'],
      // Sector 3: Bridge — industrial haze
      ['#0f172a', '#334155', '#64748b', '#943d0e'],
      // Sector 4: Bunker — stormy gray
      ['#1e1a18', '#374151', '#5b6784', '#78350f'],
      // Sector 5: Military — desert sunset
      ['#2c1e1a', '#5d4037', '#8d6e63', '#c53010'],
      // Sector 6: Fortress — twilight purple
      ['#1a1a2e', '#372a43', '#6b4c93', '#be185d'],
      // Sector 7: Pre-Boss — ominous dark
      ['#0f172a', '#1e293b', '#334155', '#dc2626'],
      // Sector 8: Boss — blood-red sky
      ['#1a0a0a', '#3e2727', '#7b1a1a', '#dc2626'],
    ];

    const skyColors = sectorSkyColors[sectorIndex];
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    skyGrad.addColorStop(0, skyColors[0]);   // deep top
    skyGrad.addColorStop(0.45, skyColors[1]); // mid
    skyGrad.addColorStop(0.75, skyColors[2]); // lighter
    skyGrad.addColorStop(1, skyColors[3]);    // warm horizon glow
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    const isBeach = sectorIndex === 0;
    const isJungle = sectorIndex === 2;
    if (isBeach) {
      const seaGrad = ctx.createLinearGradient(0, 245, 0, 450);
      seaGrad.addColorStop(0, '#735c6c');
      seaGrad.addColorStop(0.35, '#4e6673');
      seaGrad.addColorStop(1, '#283d4b');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, 245, this.width, 205);

      // Distant island silhouettes frame the sunset horizon.
      const drift = (this.cameraX * 0.035) % this.width;
      const islands = [
        [this.width * 0.18 - drift, 265, 70, 18],
        [this.width * 0.51 - drift, 251, 94, 24],
        [this.width * 0.87 - drift, 267, 62, 16]
      ];
      for (const [ix, iy, iw, ih] of islands) {
        for (const wrapX of [ix, ix + this.width, ix - this.width]) {
          ctx.fillStyle = 'rgba(57, 48, 63, 0.82)';
          ctx.beginPath();
          ctx.moveTo(wrapX - iw, iy + ih);
          ctx.quadraticCurveTo(wrapX - iw * 0.46, iy - ih, wrapX, iy);
          ctx.quadraticCurveTo(wrapX + iw * 0.46, iy - ih * 0.2, wrapX + iw, iy + ih);
          ctx.closePath(); ctx.fill();
        }
      }

      // Broken bands of reflected sunset light shimmer on the water.
      const sunScreenX = this.width * 0.72 - (this.cameraX * 0.035) % this.width;
      for (let row = 0; row < 9; row++) {
        const y = 282 + row * 17;
        const halfWidth = Math.max(12, 72 - row * 6);
        const shimmer = Math.sin(Date.now() * 0.002 + row * 1.7) * 12;
        ctx.fillStyle = `rgba(255, 190, 132, ${0.24 - row * 0.018})`;
        ctx.fillRect(sunScreenX - halfWidth + shimmer, y, halfWidth * 2 - row * 3, 2);
        ctx.fillRect(sunScreenX - halfWidth * 0.55 - shimmer, y + 5, halfWidth, 1);
      }
      ctx.strokeStyle = 'rgba(255, 223, 190, 0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 250); ctx.quadraticCurveTo(this.width * 0.52, 244, this.width, 252); ctx.stroke();

      // Canyon walls and distant peaks frame the first beach area.
      const mountainDrift = (this.cameraX * 0.045) % 760;
      for (let x = -760; x < this.width + 760; x += 760) {
        const mx = x - mountainDrift;
        ctx.fillStyle = '#795663';
        ctx.beginPath();
        ctx.moveTo(mx, 300); ctx.lineTo(mx + 110, 228); ctx.lineTo(mx + 215, 260);
        ctx.lineTo(mx + 340, 166); ctx.lineTo(mx + 460, 254); ctx.lineTo(mx + 590, 194);
        ctx.lineTo(mx + 760, 300); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#594454';
        ctx.beginPath();
        ctx.moveTo(mx + 50, 304); ctx.lineTo(mx + 180, 285); ctx.lineTo(mx + 310, 306);
        ctx.lineTo(mx + 450, 220); ctx.lineTo(mx + 610, 286); ctx.lineTo(mx + 790, 304);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255, 188, 130, 0.16)';
        ctx.beginPath();
        ctx.moveTo(mx + 330, 170); ctx.lineTo(mx + 350, 236); ctx.lineTo(mx + 390, 252);
        ctx.lineTo(mx + 365, 203); ctx.closePath(); ctx.fill();
      }
    }

    if (isJungle) {
      const ridgeOffset = (this.cameraX * 0.075) % 520;
      for (let x = -520; x < this.width + 520; x += 520) {
        const rx = x - ridgeOffset;
        ctx.fillStyle = '#795064';
        ctx.beginPath();
        ctx.moveTo(rx, 350); ctx.lineTo(rx + 85, 270); ctx.lineTo(rx + 165, 292);
        ctx.lineTo(rx + 270, 178); ctx.lineTo(rx + 350, 260); ctx.lineTo(rx + 430, 225);
        ctx.lineTo(rx + 520, 350); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#52394f';
        ctx.beginPath();
        ctx.moveTo(rx + 80, 350); ctx.lineTo(rx + 185, 282); ctx.lineTo(rx + 275, 310);
        ctx.lineTo(rx + 390, 220); ctx.lineTo(rx + 500, 300); ctx.lineTo(rx + 570, 350);
        ctx.closePath(); ctx.fill();
      }
    }

    // --- Sun with glow and rays (no parallax) ---
    const sunX = isBeach ? this.width * 0.72 - (this.cameraX * 0.035) % this.width : (isJungle ? this.width * 0.52 : this.width * 0.75);
    const sunY = isBeach ? 220 : (isJungle ? 224 : 140);
    const sunRadius = isBeach ? 76 : (isJungle ? 78 : 70);
    const sunColor = isBeach || isJungle ? '#ffe0ad' : '#fbbf24';
    // Outer glow
    const glowGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunRadius * 1.6);
    glowGrad.addColorStop(0, isBeach || isJungle ? 'rgba(255, 202, 157, 0.68)' : 'rgba(254, 240, 138, 0.5)');
    glowGrad.addColorStop(0.4, isBeach || isJungle ? 'rgba(255, 169, 145, 0.24)' : 'rgba(254, 240, 138, 0.15)');
    glowGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius * 1.6, 0, Math.PI * 2);
    ctx.fill();
    // Sun body
    ctx.fillStyle = sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fill();
    // Sun rays with varying lengths
    ctx.strokeStyle = isBeach ? 'rgba(254, 240, 138, 0.24)' : 'rgba(254, 240, 138, 0.5)';
    ctx.lineWidth = 2.5;
    for (let a = 0; !isBeach && a < Math.PI * 2; a += Math.PI / 8) {
      const len1 = sunRadius * 1.15 + Math.sin(a * 3) * 12;
      const len2 = sunRadius * 1.45 + Math.cos(a * 2) * 18;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * sunRadius, sunY + Math.sin(a) * sunRadius);
      ctx.lineTo(sunX + Math.cos(a) * len1, sunY + Math.sin(a) * len1);
      ctx.moveTo(sunX + Math.cos(a) * sunRadius, sunY + Math.sin(a) * sunRadius);
      ctx.lineTo(sunX + Math.cos(a) * len2, sunY + Math.sin(a) * len2);
      ctx.stroke();
    }
  }

  // =========================================================================
  // 0. DISTANT PARALLAX LAYER — desaturated distant hills & palms (parallax 0.15)
  // Drawn in screen space BEFORE camera translation. Faded, low-contrast.
  // =========================================================================
  drawDistantLayer(ctx) {
    const sectorX = this.cameraX + this.width / 2;
    const sceneBackdrop = sectorX < 3000 ? SpriteSheet.get('background_beach')
      : (sectorX >= 6500 && sectorX < 10200 ? SpriteSheet.get('background_forest') : null);
    if (sceneBackdrop?.complete && sceneBackdrop.naturalWidth > 0) return;
    const isBeach = sectorX < 3000;
    const isJungle = sectorX >= 6500 && sectorX < 10200;
    // Distant hills — stony, distant, low contrast (stonowane tło)
    const hillStone = isBeach
      ? this.getGroundPattern('#66515b', '#574652')
      : (isJungle ? '#654659' : this.getGroundPattern('#4d5d36', '#374633'));
    ctx.fillStyle = hillStone;
    const hillOffset = (this.cameraX * 0.15) % 400;
    for (let x = -400; x < this.width + 400; x += 240) {
      const hx = x - hillOffset;
      ctx.beginPath();
      ctx.moveTo(hx, 340);
      ctx.lineTo(hx + 60, isBeach ? 276 : 260);
      ctx.lineTo(hx + 120, 340);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx + 30, 340);
      ctx.lineTo(hx + 90, 290);
      ctx.lineTo(hx + 150, 340);
      ctx.fill();
    }

    // Distant rocks — stony background detail
    ctx.fillStyle = '#3d2e1c';
    const rockOffset = (this.cameraX * 0.15) % 220;
    for (let rx = -400; rx < this.width + 400; rx += 260) {
      const rrx = rx - rockOffset;
      ctx.beginPath();
      ctx.arc(rrx, 346, 5, 0, Math.PI * 2);
      ctx.arc(rrx + 4, 348, 6, 0, Math.PI * 2);
      ctx.arc(rrx + 2, 352, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d2014';
      ctx.beginPath();
      ctx.arc(rrx + 6, 350, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant tree silhouettes — dark, low contrast, behind the action
    if (!isBeach && !isJungle) {
      ctx.fillStyle = '#0f1d2b';
      const dtOffset = (this.cameraX * 0.15) % 300;
      for (let tx = -400; tx < this.width + 400; tx += 200) {
      const sx = tx - dtOffset;
      const h = 38 + Math.sin(sx * 0.06) * 10;
      // trunk
      ctx.fillStyle = '#0a141e';
      ctx.fillRect(sx + 8, 340 - h + 8, 5, h - 8);
      // pine canopy silhouette (two tiers)
      ctx.fillStyle = '#0f1d2b';
      ctx.beginPath();
      ctx.moveTo(sx, 340);
      ctx.lineTo(sx - 16, 340 - h);
      ctx.lineTo(sx + 16, 340 - h);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx, 340);
      ctx.lineTo(sx - 10, 340 - h * 0.7);
      ctx.lineTo(sx + 10, 340 - h * 0.7);
      ctx.closePath();
      ctx.fill();
      }
    }

    if (isJungle) {
      // Framed palms and a broken canopy make the forest read as a sunset valley.
      const canopyOffset = (this.cameraX * 0.11) % 420;
      for (let x = -420; x < this.width + 420; x += 420) {
        const cx = x - canopyOffset + 70;
        if (cx > this.width * 0.22 && cx < this.width * 0.78) continue;
        ctx.strokeStyle = '#182b27';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(cx, 345); ctx.quadraticCurveTo(cx - 8, 300, cx + 4, 250); ctx.stroke();
        ctx.lineWidth = 4;
        for (let frond = 0; frond < 6; frond++) {
          const angle = -Math.PI + frond * Math.PI / 5;
          const tipX = cx + Math.cos(angle) * 55;
          const tipY = 250 + Math.sin(angle) * 33;
          ctx.beginPath(); ctx.moveTo(cx + 4, 250); ctx.quadraticCurveTo(cx + Math.cos(angle) * 26, tipY - 5, tipX, tipY); ctx.stroke();
        }
      }
    }

    // Distant palms — heavily desaturated, faded
    ctx.fillStyle = '#1b4d3d';
    const palmOffset = (this.cameraX * 0.15) % 200;
    for (let px = -200; px < this.width + 200; px += 180) {
      const tx = px - palmOffset;
      const cx = tx + 16;
      // Trunk — thin, dark
      ctx.fillStyle = '#0f2a24';
      ctx.fillRect(cx - 4, 300, 8, 42);
      // Fronds — small, faded
      ctx.fillStyle = '#1b4d3d';
      ctx.beginPath();
      ctx.moveTo(cx, 300);
      ctx.quadraticCurveTo(cx - 14, 280, cx - 20, 300);
      ctx.quadraticCurveTo(cx - 16, 290, cx - 8, 300);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx, 300);
      ctx.quadraticCurveTo(cx + 14, 280, cx + 20, 300);
      ctx.quadraticCurveTo(cx + 16, 290, cx + 8, 300);
      ctx.fill();
      // Dithered foliage specks
      ctx.fillStyle = '#2e5d4d';
      for (let d = 0; d < 3; d++) {
        ctx.beginPath();
        ctx.arc(cx - 6 + d * 6, 292, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Distant birds — tiny, faded
    ctx.fillStyle = 'rgba(44, 62, 80, 0.4)';
    const birdOffset = (this.cameraX * 0.15) % 250;
    for (let bx = -300; bx < this.width + 300; bx += 190) {
      const bxx = bx - birdOffset;
      const by = 120 + Math.sin(bxx * 0.03) * 18;
      ctx.beginPath();
      ctx.moveTo(bxx - 5, by);
      ctx.lineTo(bxx, by - 4);
      ctx.lineTo(bxx + 5, by);
      ctx.moveTo(bxx - 5, by + 3);
      ctx.lineTo(bxx, by);
      ctx.lineTo(bxx + 5, by + 3);
      ctx.fill();
    }
  }

  // =========================================================================
  // 1. MID GROUND LAYER — vegetation & destroyed infrastructure (parallax 0.25)
  // Drawn in screen space BEFORE camera translation. More detail than distant.
  // =========================================================================
  drawMidGround(ctx) {
    // Sector-specific mid-ground details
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
    const sceneBackdrop = sectorIndex === 0 ? SpriteSheet.get('background_beach')
      : (sectorIndex === 2 ? SpriteSheet.get('background_forest') : null);
    if (sceneBackdrop?.complete && sceneBackdrop.naturalWidth > 0) return;

    // Inland sectors use local rubble; the beach gets driftwood and obstacles.
    if (sectorIndex !== 0 && sectorIndex !== 2) {
    ctx.fillStyle = '#3d2e1c';
    const debrisOffset = (this.cameraX * 0.25) % 150;
    for (let dx = -300; dx < this.width + 300; dx += 130) {
      const rx = dx - debrisOffset;
      // Broken concrete block
      ctx.fillStyle = '#4a342a';
      ctx.fillRect(rx, 335, 18, 10);
      ctx.fillStyle = '#2d2014';
      ctx.fillRect(rx + 2, 330, 6, 15);
      // Rebar detail
      ctx.fillStyle = '#1e1a18';
      ctx.fillRect(rx + 8, 332, 2, 8);
      // Small debris pile
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(rx + 12, 343, 5, 0, Math.PI * 2);
      ctx.fill();
      // Dithered debris specks
      ctx.fillStyle = '#5d4037';
      for (let s = 0; s < 2; s++) {
        ctx.beginPath();
        ctx.arc(rx + 4 + s * 6, 340, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Mid-ground tree silhouettes — denser, more detail than distant layer
    } else {
      const driftwoodOffset = (this.cameraX * 0.25) % 310;
      for (let x = -250; x < this.width + 350; x += 310) {
        const dx = x - driftwoodOffset;
        ctx.strokeStyle = '#49382f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(dx, 343); ctx.lineTo(dx + 42, 336); ctx.stroke();
        ctx.strokeStyle = '#8b6550'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(dx + 5, 340); ctx.lineTo(dx + 37, 335); ctx.stroke();
        ctx.strokeStyle = '#332d2d'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(dx + 115, 344); ctx.lineTo(dx + 146, 320); ctx.moveTo(dx + 118, 320); ctx.lineTo(dx + 145, 344); ctx.stroke();
        ctx.fillStyle = '#78604f'; ctx.fillRect(dx + 109, 342, 43, 5);
      }
    }

    if (sectorIndex !== 0 && sectorIndex !== 2) {
    ctx.fillStyle = '#0f2a24';
    const mtOffset = (this.cameraX * 0.25) % 260;
    for (let tx = -400; tx < this.width + 400; tx += 150) {
      const sx = tx - mtOffset;
      const h = 52 + Math.sin(sx * 0.08) * 12;
      // trunk
      ctx.fillStyle = '#2d2014';
      ctx.fillRect(sx + 8, 340 - h + 12, 8, h - 12);
      // canopy layers (oak/pine mix)
      ctx.fillStyle = '#14532a';
      ctx.beginPath();
      ctx.moveTo(sx, 340);
      ctx.lineTo(sx - 24, 340 - h * 0.55);
      ctx.lineTo(sx + 24, 340 - h * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx, 340);
      ctx.lineTo(sx - 16, 340 - h * 0.85);
      ctx.lineTo(sx + 16, 340 - h * 0.85);
      ctx.closePath();
      ctx.fill();
    }

    }
    // Sector-specific mid-ground vegetation
    if (sectorIndex === 0) {
      // Beach: faded palm clusters
      ctx.fillStyle = '#1b4d3d';
      const mgPalmOffset = (this.cameraX * 0.25) % 160;
      for (let px = -200; px < this.width + 200; px += 140) {
        const tx = px - mgPalmOffset;
        const cx = tx + 14;
        ctx.fillStyle = '#0f2a24';
        ctx.fillRect(cx - 3, 310, 6, 30);
        ctx.fillStyle = '#1b4d3d';
        ctx.beginPath();
        ctx.moveTo(cx, 310);
        ctx.quadraticCurveTo(cx - 12, 290, cx - 16, 305);
        ctx.quadraticCurveTo(cx - 14, 298, cx - 6, 310);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx, 310);
        ctx.quadraticCurveTo(cx + 12, 290, cx + 16, 305);
        ctx.quadraticCurveTo(cx + 14, 298, cx + 6, 310);
        ctx.fill();
      }
      // Sandstone temple gates and broken columns line the beach canyon.
      const ruinOffset = (this.cameraX * 0.22) % 620;
      for (let x = -620; x < this.width + 620; x += 620) {
        const rx = x - ruinOffset + 70;
        const tall = Math.sin((x + 620) * 0.013) > 0.2;
        const top = tall ? 270 : 292;
        const stone = '#80634d';
        const litStone = '#b28a5e';
        ctx.fillStyle = '#372f31';
        ctx.fillRect(rx + 16, top + 24, 62, 54);
        ctx.fillStyle = stone;
        ctx.fillRect(rx + 8, top + 18, 14, 64);
        ctx.fillRect(rx + 72, top + 18, 14, 64);
        ctx.fillRect(rx, top + 12, 94, 12);
        ctx.fillRect(rx + 9, top + 3, 76, 8);
        ctx.fillRect(rx + 20, top - 4, 54, 7);
        ctx.fillStyle = litStone;
        ctx.fillRect(rx + 4, top + 10, 86, 4);
        ctx.fillRect(rx + 11, top + 20, 5, 55);
        ctx.fillRect(rx + 76, top + 20, 5, 55);
        ctx.fillStyle = '#443832';
        ctx.fillRect(rx + 28, top + 32, 38, 48);
        ctx.fillStyle = '#b28a5e';
        ctx.fillRect(rx + 31, top + 30, 32, 4);
        ctx.fillStyle = '#344b34';
        ctx.fillRect(rx + 4, top + 58, 5, 25);
        ctx.fillRect(rx + 81, top + 48, 4, 31);
        ctx.fillStyle = '#655344';
        ctx.fillRect(rx - 8, 337, 112, 7);
        ctx.fillStyle = '#52623a';
        for (let tuft = 0; tuft < 4; tuft++) {
          const gx = rx - 8 + tuft * 31;
          ctx.beginPath(); ctx.moveTo(gx, 337); ctx.lineTo(gx + 5, 326 - (tuft % 2) * 5); ctx.lineTo(gx + 10, 337); ctx.fill();
        }
      }
    } else if (sectorIndex === 1) {
      // Ruins: broken pillars and rubble
      ctx.fillStyle = '#4e342a';
      const ruinOffset = (this.cameraX * 0.25) % 130;
      for (let rx = -300; rx < this.width + 300; rx += 110) {
        const rr = rx - ruinOffset;
        // Broken pillar
        ctx.fillRect(rr, 320, 10, 25);
        ctx.fillStyle = '#2d2014';
        ctx.fillRect(rr + 2, 315, 4, 30);
        // Rubble
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(rr + 14, 343, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sectorIndex === 2) {
      // Forest: layered trunks, broad canopies, vines, and overgrown stonework.
      const groveOffset = (this.cameraX * 0.19) % 310;
      for (let x = -310; x < this.width + 310; x += 155) {
        const tx = x - groveOffset;
        const trunkHeight = 62 + Math.sin(x * 0.03) * 18;
        ctx.fillStyle = '#302b28';
        ctx.fillRect(tx + 18, 344 - trunkHeight, 13, trunkHeight);
        ctx.fillStyle = '#514135';
        ctx.fillRect(tx + 21, 344 - trunkHeight, 4, trunkHeight - 8);
        ctx.fillStyle = '#163d2d';
        ctx.beginPath();
        ctx.arc(tx + 14, 344 - trunkHeight, 29, 0, Math.PI * 2);
        ctx.arc(tx + 38, 338 - trunkHeight, 34, 0, Math.PI * 2);
        ctx.arc(tx + 62, 346 - trunkHeight, 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#285238';
        ctx.beginPath();
        ctx.arc(tx + 29, 337 - trunkHeight, 13, 0, Math.PI * 2);
        ctx.arc(tx + 54, 343 - trunkHeight, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#243c2b';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(tx + 26, 287); ctx.quadraticCurveTo(tx + 2, 315, tx + 10, 343); ctx.stroke();
      }

      const templeOffset = (this.cameraX * 0.13) % 720;
      for (let x = -720; x < this.width + 720; x += 720) {
        const rx = x - templeOffset + 245;
        ctx.fillStyle = '#48423a';
        ctx.fillRect(rx, 303, 92, 40);
        ctx.fillRect(rx - 8, 297, 108, 8);
        ctx.fillStyle = '#292a27';
        ctx.fillRect(rx + 27, 316, 38, 27);
        ctx.fillStyle = '#77684d';
        ctx.fillRect(rx + 3, 301, 8, 34);
        ctx.fillRect(rx + 81, 301, 8, 34);
        ctx.fillStyle = '#3a5638';
        ctx.fillRect(rx + 12, 300, 6, 42);
        ctx.fillRect(rx + 73, 291, 5, 50);
      }

      // Ferns and broken leaves break up the forest floor without blocking combat.
      for (let x = -180; x < this.width + 180; x += 92) {
        const fx = x - (this.cameraX * 0.26) % 92;
        ctx.fillStyle = '#315f36';
        for (let leaf = 0; leaf < 5; leaf++) {
          const lx = fx + leaf * 4;
          ctx.beginPath(); ctx.moveTo(lx, 355); ctx.lineTo(lx - 9, 342 - Math.abs(2 - leaf) * 3); ctx.lineTo(lx + 2, 354); ctx.fill();
        }
        ctx.fillStyle = '#668044';
        ctx.fillRect(fx + 8, 350, 2, 6);
      }
    } else {
      // Jungle/industrial: bushes and foliage
      ctx.fillStyle = '#14532a';
      const bushOffset = (this.cameraX * 0.25) % 120;
      for (let bx = -200; bx < this.width + 200; bx += 100) {
        const tbx = bx - bushOffset;
        // Bush mass — denser cluster
        ctx.beginPath();
        ctx.arc(tbx - 8, 348, 14, 0, Math.PI * 2);
        ctx.arc(tbx, 344, 16, 0, Math.PI * 2);
        ctx.arc(tbx + 8, 348, 14, 0, Math.PI * 2);
        ctx.fill();
        // Highlight
        ctx.fillStyle = '#22803d';
        ctx.beginPath();
        ctx.arc(tbx - 4, 346, 8, 0, Math.PI * 2);
        ctx.fill();
        // Grass tufts — denser
        ctx.fillStyle = '#84cc42';
        for (let g = 0; g < 3; g++) {
          ctx.beginPath();
          ctx.arc(tbx - 10 + g * 10, 356, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        // Reeds / small stalks
        ctx.fillStyle = '#14532a';
        ctx.fillRect(tbx - 2, 352, 3, 14);
        ctx.fillRect(tbx + 4, 354, 2, 10);
      }

      // Terrain detail: small rocks and stumps (mid-ground only)
      ctx.fillStyle = '#3d2e1c';
      const rockOffset = (this.cameraX * 0.25) % 90;
      for (let rk = -300; rk < this.width + 300; rk += 170) {
        const xr = rk - rockOffset;
        ctx.beginPath();
        ctx.arc(xr, 346, 5, 0, Math.PI * 2);
        ctx.arc(xr + 4, 348, 6, 0, Math.PI * 2);
        ctx.arc(xr + 2, 352, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2d2014';
        ctx.beginPath();
        ctx.arc(xr + 6, 350, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // =========================================================================
  // HELPERS — textured ground blocks (pattern fill, jagged top edge, shadow
  // underneath, scattered details). Hitbox (x,y,w,h) stays exact; visual
  // details may extend slightly around it without affecting collision.
  // =========================================================================
  getGroundPattern(base, topEdge) {
    const key = base + '|' + topEdge;
    let pat = this.groundPatterns.get(key);
    if (pat) return pat;
    const tex = document.createElement('canvas');
    tex.width = 32;
    tex.height = 32;
    const tctx = tex.getContext('2d');
    tctx.fillStyle = base;
    tctx.fillRect(0, 0, 32, 32);
    tctx.fillStyle = topEdge;
    for (let i = 0; i < 70; i++) {
      const px = ((i * 17 + i * i) % 32);
      const py = ((i * 31) % 32);
      tctx.fillRect(px, py, 2, 2);
    }
    tctx.fillStyle = 'rgba(255,255,255,0.15)';
    for (let i = 0; i < 24; i++) {
      const px = ((i * 29 + 13) % 32);
      const py = ((i * 19 + 7) % 32);
      tctx.fillRect(px, py, 1, 1);
    }
    pat = tctx.createPattern(tex, 'repeat');
    this.groundPatterns.set(key, pat);
    return pat;
  }

  drawTexturedGroundBlock(ctx, x, y, w, h, colors, detOff = 0) {
    ctx.save();
    const [base, topEdge, detail] = colors;
    const det = detOff;
    // Shadow underneath (away from sun)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(x, y + h, w, 10);
    // Textured fill (sand / earth pattern)
    ctx.fillStyle = this.getGroundPattern(base, topEdge);
    ctx.fillRect(x, y, w, h);
    // Subtle uneven top edge — natural contour without a prominent line
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i <= w; i += 11) {
      const j = Math.sin(i * 0.14) * 1.5 + Math.cos(i * 0.08) * 1;
      ctx.lineTo(x + i, y + j);
    }
    ctx.lineTo(x + w, y);
    ctx.stroke();
    // Scattered details: grass tufts, stones, cracks (deterministic by position)
    for (let gx = x; gx < x + w; gx += 33) {
      const seed = (gx * 13 + y * 7 + det) % 101;
      if (seed < 22) {
        // Grass tuft
        ctx.fillStyle = detail;
        ctx.beginPath();
        ctx.arc(gx + 6, y + h - 4, 5, 0, Math.PI * 2);
        ctx.arc(gx + 14, y + h - 2, 6, 0, Math.PI * 2);
        ctx.fill();
        // Stone beside it
        ctx.fillStyle = '#2d2014';
        ctx.beginPath();
        ctx.arc(gx + 20, y + h - 3, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (seed < 44) {
        // Stone alone
        ctx.fillStyle = '#3d2e1c';
        ctx.beginPath();
        ctx.arc(gx + 8, y + h - 5, 4, 0, Math.PI * 2);
        ctx.arc(gx + 12, y + h - 3, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Cracks (stable, camera-invariant)
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.lineWidth = 1;
    for (let gx = x + 4; gx < x + w - 4; gx += 61) {
      const seed = (gx * 17 + y * 11) % 97;
      if (seed < 18) {
        const cx = gx + (seed % 12) - 6;
        const cy = y + h - 6 + (seed % 8);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 7, cy + 5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // 3. FOREGROUND GROUND — textured ground with soft shadow (parallax 0.4)
  // Drawn in world space AFTER camera translation. Detailed, high contrast.
  // =========================================================================
  drawForegroundGround(ctx) {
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
    const sceneBackdrop = sectorIndex === 0 ? SpriteSheet.get('background_beach')
      : (sectorIndex === 2 ? SpriteSheet.get('background_forest') : null);
    if (sceneBackdrop?.complete && sceneBackdrop.naturalWidth > 0) return;

    const ground = [
      // Beach: sand
      ['#f4c286', '#e8b873', '#d4a052'],
      // Ruins: stone
      ['#5d4037', '#4e342a', '#3d2e1c'],
      // Forest: earth path with mossy edges
      ['#66513b', '#4d4a32', '#30452f'],
      // Bridge: steel
      ['#374151', '#2c3e50', '#1a252f'],
      // Bunker: dark
      ['#2d3436', '#1b2734', '#0f1a21'],
      // Military: camo
      ['#4d5d36', '#374633', '#2a3224'],
      // Fortress: stone
      ['#6e6e73', '#5d6065', '#4a4a50'],
      // Pre-boss: dark
      ['#2d3436', '#1b2734', '#0f1a21'],
      // Boss: red/dark
      ['#3e2727', '#2e1111', '#1a0a0a'],
    ][sectorIndex];

    // Continuous ground — textured block (hitbox x,y,w,h stays exact)
    const groundX = 0;
    const groundY = 450;
    const groundW = this.levelWidth;
    const groundH = 90;
    this.drawTexturedGroundBlock(ctx, groundX, groundY, groundW, groundH, ground, this.cameraX * 0.4);

    // Sparse shoreline grit and forest grass keep the playable edge readable.
    if (sectorIndex === 0) {
      for (let i = groundX + 40; i < groundX + groundW; i += 83) {
        ctx.fillStyle = i % 2 ? '#a8784f' : '#f1cf94';
        ctx.fillRect(i + 7, groundY - 5, 5, 2);
        ctx.fillRect(i + 24, groundY - 9, 2, 2);
        ctx.fillStyle = 'rgba(244, 194, 134, 0.55)';
        ctx.fillRect(i + 43, groundY - 4, 3, 1);
      }
    } else if (sectorIndex === 2) {
      for (let i = groundX + 30; i < groundX + groundW; i += 44) {
        const height = 5 + ((i / 44) % 4) * 2;
        ctx.strokeStyle = i % 3 ? '#53633a' : '#87934d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(i + 8, groundY);
        ctx.lineTo(i + 5, groundY - height);
        ctx.moveTo(i + 8, groundY);
        ctx.lineTo(i + 12, groundY - height - 2);
        ctx.stroke();
        if (i % 5 === 0) {
          ctx.fillStyle = '#786348';
          ctx.fillRect(i + 25, groundY - 3, 7, 2);
        }
      }
    } else {
      ctx.fillStyle = '#84cc42';
      for (let i = groundX + 40; i < groundX + groundW; i += 55) {
        ctx.beginPath();
        ctx.arc(i + 8, groundY - 6, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(i + 28, groundY - 4, 7, 0, Math.PI * 2);
        ctx.fill();
      }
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
      // Forest: moss-covered earth and stone
      ['#66513b', '#4d4a32', '#78804a'],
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
        // Continuous ground is drawn by drawForegroundGround — skip to avoid double-draw
        continue;
      }
      // Elevated platforms - sector-specific, textured (hitbox x,y,w,h exact)
      this.drawTexturedGroundBlock(ctx, plat.x, plat.y, plat.w, plat.h, ground);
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
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.06)');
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

    // Havoc shadow
    if (this.havoc && this.havoc.active && this.havoc.isAlive) {
      ctx.fillStyle = shadowColor; ctx.beginPath();
      ctx.ellipse(this.havoc.x, this.havoc.y + this.havoc.height / 2 + 12, this.havoc.width / 2, 9, 0, 0, Math.PI * 2); ctx.fill();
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

    const sceneX = this.cameraX + this.width / 2;
    const hasScreenshotBackdrop = (sceneX < 3000 && SpriteSheet.get('background_beach')?.naturalWidth > 0)
      || (sceneX >= 6500 && sceneX < 10200 && SpriteSheet.get('background_forest')?.naturalWidth > 0);
    if (hasScreenshotBackdrop) {
      // The reference screenshots contain a baked-in HUD; this live panel masks it.
      ctx.fillStyle = 'rgba(9, 17, 25, 0.94)';
      ctx.fillRect(68, 8, 254, 82);
      ctx.strokeStyle = 'rgba(244, 154, 91, 0.72)';
      ctx.lineWidth = 1;
      ctx.strokeRect(68.5, 8.5, 253, 81);
    }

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

    if (this.player.inTank) {
      weaponName = 'LEOPARD: ARMATA + MG';
      weaponColor = '#4ade80';
    } else if (this.player.currentWeapon === 'HEAVY_MACHINE_GUN') {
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

    // Lives display: three evenly spaced icons and the exact remaining count.
    const lives = this.player.lives;
    const heartStartX = this.width - 150;
    const heartY = 52;
    for (let i = 0; i < 3; i++) {
      const cx = heartStartX + i * 23;
      const isFilled = i < lives;
      ctx.fillStyle = isFilled ? '#fb3d5d' : '#263449';
      ctx.strokeStyle = isFilled ? '#fecdd3' : '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, heartY + 8);
      ctx.bezierCurveTo(cx - 2, heartY + 6, cx - 10, heartY, cx - 10, heartY - 5);
      ctx.bezierCurveTo(cx - 10, heartY - 12, cx - 2, heartY - 13, cx, heartY - 7);
      ctx.bezierCurveTo(cx + 2, heartY - 13, cx + 10, heartY - 12, cx + 10, heartY - 5);
      ctx.bezierCurveTo(cx + 10, heartY, cx + 2, heartY + 6, cx, heartY + 8);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillText(`× ${lives}`, this.width - 66, 56);

    ctx.restore();

    // Tank Status (if player is inside)
    const activeTank = this.player.tankRef || this.slugTanks[0];
    if (this.player.inTank && activeTank) {
      ctx.save();
      ctx.font = '9px "Press Start 2P", monospace';
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`SLUG ARMOR: [${'♥'.repeat(Math.max(0, activeTank.hp))}]`, this.width - 260, 76);
      if (activeTank.reloadTimer > 0) {
        const barX = this.width - 260, barY = 84, barW = 220, barH = 12;
        const progress = 1 - activeTank.reloadTimer / activeTank.reloadDuration;
        ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(barX - 3, barY - 2, barW + 6, barH + 14);
        ctx.fillStyle = '#1f2937'; ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(barX, barY, barW * Math.max(0, Math.min(1, progress)), barH);
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1; ctx.strokeRect(barX, barY, barW, barH);
        ctx.fillStyle = '#e2e8f0'; ctx.font = '7px "Press Start 2P", monospace'; ctx.fillText('RELOADING', barX, barY + 22);
      }
      ctx.restore();
    }

    // Boss Health Bar
    const activeBoss = this.havoc && this.havoc.active && this.havoc.isAlive ? this.havoc : this.boss;
    if (activeBoss && activeBoss.active && activeBoss.isAlive) {
      const barWidth = 420;
      const barHeight = 16;
      const barX = (this.width - barWidth) / 2;
      const barY = 35;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(barX - 4, barY - 18, barWidth + 8, barHeight + 26);

      ctx.font = '10px "Press Start 2P", monospace';
      ctx.fillStyle = '#ef4444';
      ctx.fillText('BOSS: ' + (activeBoss.isHavoc ? 'HAVOC' : 'IRON BEHEMOTH'), barX, barY - 4);

      ctx.fillStyle = '#450a0a';
      ctx.fillRect(barX, barY, barWidth, barHeight);

      const hpPct = Math.max(0, activeBoss.hp / activeBoss.maxHp);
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
      ctx.fillText('TARGET: ' + (this.bossWarningName || 'HAVOC'), this.width / 2, this.height / 2 + 10);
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
      { name: 'LAS', pct: 0.45, color: '#4ade80' },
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

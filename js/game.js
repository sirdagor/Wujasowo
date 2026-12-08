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

    // Game state: 'INTRO', 'TITLE', 'PLAYING', 'PAUSED', 'GAMEOVER', 'VICTORY'
    this.state = 'INTRO';
    this.lastTime = 0;
    this.cameraX = 0;
    this.screenShake = 0;
    this.missionStartBanner = 0;
    this.bossWarningTimer = 0;
    this.lastSectorIndex = -1; // do wykrywania przejść między biomami
    this.sunDragging = false;
    this.sunDragMouseX = 0;
    this.sunDragMouseY = 0;

    // Intro / title screen image
    this.introImage = null;
    this.introReady = false;
    this.introMusicStarted = false;

    // Active Selected Hero (Default: Badziejek) — wczytywane z assets/heroes.json w start()
    this.heroes = {};
    this.selectedHero = null;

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

    // Wrogowie i plansza zassets/enemies.json + assets/levels/level1.json (wczytywane w start())
    this.levelData = null;

    this.victoryScheduled = false;
    this.gameOverScheduled = false;

    // Timer for spawning regular helicopters during boss fight
    this.bossHeliSpawnTimer = 0;
    // Timer for spawning rocket launcher pickups during boss fight
    this.bossRocketSpawnTimer = 0;
    // Game start time — for copyable result timer
    this.startTime = performance.now();

    // UI Elements
    this.overlay = document.getElementById('game-overlay');
    this.initialOverlayHTML = this.overlay ? this.overlay.innerHTML : '';
    this.startBtn = document.getElementById('start-btn');
    this.activeHeroLabel = document.getElementById('active-hero-label');
    this.heroCards = document.querySelectorAll('.hero-card');

    this.groundPatterns = new Map();
    // Godmode for testing — enabled via ?godmode=true
    this.godMode = false;
    // When true, enemies can still damage the player even while godMode is active — enabled via ?godmodeDamage=true
    this.godmodeDamage = false;
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('godmode') === 'true') this.godMode = true;
        if (params.get('godmodeDamage') === 'true') this.godmodeDamage = true;
      } catch (e) {}
    }

    this.bindEvents();

    // Load intro / title screen image
    this.introImage = new Image();
    this.introImage.onload = () => {
      this.introReady = true;
    };
    this.introImage.src = 'assets/intro/title-screen.jpg';

    this.setupLevel();
  }

  selectHero(heroId) {
    if (typeof this.heroes === 'undefined' || !this.heroes[heroId]) return;
    this.selectedHero = this.heroes[heroId];

    // Zapisz wybór w localStorage dla gry bez serwera (file://)
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('wujasowo_selected_hero', heroId);
      }
    } catch (e) {}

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
    if (this.activeHeroLabel && this.selectedHero) {
      this.activeHeroLabel.textContent = this.selectedHero.name;
      this.activeHeroLabel.style.color = this.selectedHero.themeColor || '#38bdf8';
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
    const GC = window.GAME_CONFIG || {};
    const gameCfg = GC.game || {};
    this.player = new Player(
      gameCfg.playerStartX !== undefined ? gameCfg.playerStartX : 100,
      gameCfg.playerStartY !== undefined ? gameCfg.playerStartY : 400,
      this.selectedHero
    );
    this.player.godMode = this.godMode;
    this.player.godmodeDamage = this.godmodeDamage;
    // Wrogowie i czołgi z konfiguracji lub fallback hardcoded
    if (this.slugTankData && this.slugTankData.slugTanks) {
      this.slugTanks = this.slugTankData.slugTanks.map(t => new SlugTank(t.x, t.y));
    } else if (GC.slugTanks) {
      this.slugTanks = GC.slugTanks.map(t => new SlugTank(t.x, t.y));
    } else {
      this.slugTanks = [new SlugTank(5600, 440), new SlugTank(11200, 440), new SlugTank(18500, 440)];
    }
    // Havoc — boss z level1.json lub z configu
    const bossDef = (this.levelData && this.levelData.boss) ? this.levelData.boss : null;
    const bossDefault = GC.bossDefault || { x: 29000, y: 140 };
    this.boss = new Boss(
      bossDef ? bossDef.x : bossDefault.x,
      bossDef ? bossDef.y : bossDefault.y,
      bossDef ? (typeof ENEMY_TYPES !== 'undefined' && ENEMY_TYPES.bosses ? ENEMY_TYPES.bosses[bossDef.type] : null) : null
    );
    this.boss.havocBoss = true;
    this.bossHeliSpawnTimer = 0;
    this.bossRocketSpawnTimer = 0;
    // Second Havoc boss — spawns when first boss goes enraged (after 1 minute)
    this.boss2 = null;
    this.bossFightTimer = 0;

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

    // Lockdown encounter gates — z konfiguracji lub hardcoded
    if (GC.battleGates && GC.battleGates.length > 0) {
      this.battleGates = GC.battleGates.map(g => new BattleGate(g.x, g.y, g.name, g.enemyThreshold));
    } else {
      this.battleGates = [
        new BattleGate(2800, 750, "SAWANNA AFRYKAŃSKA", 8),
        new BattleGate(6400, 800, "PLAŻA TROPICZNA", 10),
        new BattleGate(10000, 850, "ZATOKA PIRATÓW", 12),
        new BattleGate(13200, 800, "WIOŚKA W DŻUNGLI", 10),
        new BattleGate(16800, 850, "RUINY W DŻUNGLI", 12),
        new BattleGate(20400, 800, "ŚWIĄTYNIA W DŻUNGLI", 10),
        new BattleGate(24000, 900, "FORTECA ZBRANU", 14),
        new BattleGate(26500, 850, "HAVOC", 12)
      ];
    }

    // Ground & Elevated Platforms across level
    this.platforms = [
      // Base continuous ground at y = 450

      // Sector 1: Plaża Wujasowo (x = 0..3000)
      { x: 80, y: 420, w: 180, h: 20 },
      { x: 750, y: 380, w: 200, h: 20 },
      { x: 1200, y: 400, w: 240, h: 20 },
      { x: 1700, y: 370, w: 220, h: 20 },
      { x: 2250, y: 410, w: 200, h: 20 },
      { x: 2650, y: 380, w: 240, h: 20 },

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

    // Spawn POWs / pickups z pows.json (edytowane w narzędziu sprite-labeler)
    if (this.powData && this.powData.pows) {
      this.pows = this.powData.pows.map(p => new POW(p.x, p.y, p.type));
    } else {
      // Fallback na stare hardcoded pozycje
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
        new POW(2000, 350, 'GRENADE'),
        new POW(5200, 350, 'GRENADE'),
        new POW(8500, 320, 'GRENADE'),
        new POW(10500, 320, 'GRENADE'),
        new POW(13000, 340, 'GRENADE'),
        new POW(15800, 340, 'GRENADE'),
        new POW(18500, 310, 'GRENADE'),
        new POW(21200, 310, 'GRENADE'),
        new POW(23500, 330, 'GRENADE'),
        new POW(26500, 330, 'GRENADE'),
        new POW(29000, 310, 'GRENADE'),
        new POW(31800, 320, 'GRENADE'),
      ];
    }

    // Place each captive on the nearest supporting surface at mission start.
    for (const pow of this.pows) pow.snapToGround(this.platforms);

    // Wrogowie z level1.json (edytowane w narzędziu sprite-labeler, zakładka "Wrogowie i plansza")
    if (this.levelData && this.levelData.enemies) {
      for (const e of this.levelData.enemies) {
        this.spawnEnemy(e.x, e.y, e.type);
      }
    } else {
      // Fallback na stare hardcoded pozycje jeśli level1.json nie został wczytany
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
  }

  spawnEnemy(x, y, type) {
    // Tymczasowo wyłączono czołgi wroga (na prośbę użytkownika, inne rzeczy do dopracowania)
    if (type === 'TANK') return;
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

    this.missionStartBanner = 0; // nessun baner na starcie — gracz od razu może grać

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
      if (this.state === 'INTRO') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.state = 'TITLE';
          const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
          if (snd) { try { snd.startMenuBgm(); } catch (err) {} }
          this.openHeroSelect();
          return;
        }
      }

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
        case 'F1':
          e.preventDefault();
          if (this.godMode) {
            SUN_CONFIG.debug = !SUN_CONFIG.debug;
            console.log(`SUN_CONFIG.debug = ${SUN_CONFIG.debug}`);
          } else {
            console.log('SUN debug available only in godmode (?godmode=true)');
          }
          break;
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
        case 'KeyT':
          if (this.godMode) {
            e.preventDefault();
            this.teleportToHavoc();
          }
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
        // Intro screen — click to proceed to hero selection
        if (this.state === 'INTRO' && e.button === 0) {
          e.preventDefault();
          this.state = 'TITLE';
          const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
          if (snd) { try { snd.startMenuBgm(); } catch (err) {} }
          this.openHeroSelect();
          return;
        }

        // Sun debug dragging — tylko gdy SUN_CONFIG.debug włączone i godmode aktywne
        if (SUN_CONFIG.debug && this.godMode && this.state === 'PLAYING' && e.button === 0) {
          const rect = this.canvas.getBoundingClientRect();
          const scaleX = this.canvas.width / rect.width;
          const scaleY = this.canvas.height / rect.height;
          const mx = (e.clientX - rect.left) * scaleX;
          const my = (e.clientY - rect.top) * scaleY;

          const sectorX = this.cameraX + this.width / 2;
          let sectorIndex = 0;
          const sectorBounds = [3000, 6500, 10200, 13800, 17200, 20600, 24000, 27400, 31000, 34400, 37800];
          for (let i = 0; i < sectorBounds.length; i++) {
            if (sectorX < sectorBounds[i]) { sectorIndex = i; break; }
          }
          const sunPos = SUN_CONFIG.positions[sectorIndex] || { x: 0.50, y: 0.25 };
          const sunX = this.width * sunPos.x;
          const sunY = this.height * sunPos.y;

          // Jeśli kliknięto blisko słońca (promień 30px), rozpocznij przeciąganie
          const dist = Math.hypot(mx - sunX, my - sunY);
          if (dist < 60) {
            e.preventDefault();
            this.sunDragging = true;
            this.sunDragMouseX = mx;
            this.sunDragMouseY = my;
            return;
          }
        }

        // Godmode boss buttons — check clicks before firing
        if (this.state === 'PLAYING' && this.godMode && e.button === 0) {
          const rect = this.canvas.getBoundingClientRect();
          const scaleX = this.canvas.width / rect.width;
          const scaleY = this.canvas.height / rect.height;
          const cx = (e.clientX - rect.left) * scaleX;
          const cy = (e.clientY - rect.top) * scaleY;

          if (this.godBtnTeleport &&
              cx >= this.godBtnTeleport.x && cx <= this.godBtnTeleport.x + this.godBtnTeleport.w &&
              cy >= this.godBtnTeleport.y && cy <= this.godBtnTeleport.y + this.godBtnTeleport.h) {
            e.preventDefault();
            this.teleportToHavoc();
            return;
          }

          if (this.godBtnDamage &&
              cx >= this.godBtnDamage.x && cx <= this.godBtnDamage.x + this.godBtnDamage.w &&
              cy >= this.godBtnDamage.y && cy <= this.godBtnDamage.y + this.godBtnDamage.h) {
            e.preventDefault();
            this.godmodeDamage = !this.godmodeDamage;
            if (this.player) this.player.godmodeDamage = this.godmodeDamage;
            return;
          }
        }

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
          this.sunDragging = false;
        }
        if (e.button === 2) this.keys.grenade = false;
      });
      this.canvas.addEventListener('mousemove', (e) => {
        if (SUN_CONFIG.debug && this.godMode && this.sunDragging) {
          const rect = this.canvas.getBoundingClientRect();
          const scaleX = this.canvas.width / rect.width;
          const scaleY = this.canvas.height / rect.height;
          this.sunDragMouseX = (e.clientX - rect.left) * scaleX;
          this.sunDragMouseY = (e.clientY - rect.top) * scaleY;
        }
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

  // Godmode: spawn the Iron Behemoth boss immediately near the player
  spawnBossNow() {
    if (!this.boss) return;
    if (!this.boss.active) {
      // Move boss near player so they can fight immediately in godmode
      this.boss.x = this.player.x + 400;
      this.boss.y = 140;
      this.boss.active = true;
      this.bossSpawned = true;
      this.bossWarningTimer = 4.0;
      this.bossWarningName = this.boss.havocBoss ? 'HAVOC' : 'IRON BEHEMOTH';
      const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
      if (snd) {
        snd.playBossAlarm();
        snd.speak("Warning! Boss detected!");
        snd.startBossBgm();
      }
    }
  }

  // Godmode: instantly kill the active boss
  killBossNow() {
    if (this.boss && this.boss.active && this.boss.isAlive) {
      this.boss.hp = 0;
      this.boss.isAlive = false;
      this.player.score += 10000;
      const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
      if (snd) {
        snd.playExplosion(2.0);
        snd.speak("Boss destroyed!");
        snd.stopBossBgm();
      }
      // Second Havoc also explodes when the first one dies
      if (this.boss2 && this.boss2.isAlive) {
        this.boss2.hp = 0;
        this.boss2.isAlive = false;
        this.particles.push(new ExplosionFX(this.boss2.x, this.boss2.y, 60));
        this.screenShake = 8;
      }
    }
  }

  // Godmode: teleport player to Havoc boss position
  teleportToHavoc() {
    if (!this.player) return;
    // Havoc position: z levelData lub domyślnie (x=29000, y=140)
    const havocX = (this.levelData && this.levelData.boss && this.levelData.boss.x) ? this.levelData.boss.x : 29000;
    const havocY = (this.levelData && this.levelData.boss && this.levelData.boss.y) ? this.levelData.boss.y : 140;
    this.player.x = havocX - 200;
    this.player.y = havocY;
    const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
    if (snd) {
      snd.speak("Teleport to Havoc!");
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
  async start() {
    // Wczytaj definicje z plików JS (window.*) jeśli dostępne — działa bez serwera (file://).
    // Fallback na fetch tylko gdy gra jest serwowana przez HTTP.
    const loadJSON = async (url, windowVar) => {
      if (typeof window !== 'undefined' && window[windowVar] !== undefined) {
        return window[windowVar];
      }
      try {
        const resp = await fetch(url);
        if (resp.ok) return resp.json();
      } catch (e) {}
      return null;
    };

    // Wczytaj definicje wrogów i poziomu przed startem pętli gry
    try {
      const [enemiesData, levelData, heroesData, powsData, slugTanksData, musicData] = await Promise.all([
        loadJSON('assets/enemies.json', 'ENEMY_TYPES'),
        loadJSON('assets/levels/level1.json', 'LEVEL_DATA'),
        loadJSON('assets/heroes.json', 'HEROES'),
        loadJSON('assets/pows.json', 'POWS'),
        loadJSON('assets/slug_tanks.json', 'SLUG_TANKS'),
        loadJSON('assets/music.json', 'MUSIC'),
      ]);

      if (enemiesData) {
        window.ENEMY_TYPES = enemiesData;
      }
      if (levelData) {
        this.levelData = levelData;
        if (this.levelData.width) this.levelWidth = this.levelData.width;
        if (this.levelData.boss) {
          this.bossTriggerX = this.levelData.boss.x;
        }
      }
      if (heroesData) {
        // JSON ma strukturę { "heroes": { ID: dane } } — wyciągamy wnętrze
        this.heroes = heroesData.heroes || heroesData;

        // Najpierw odczytaj zapisany wybór z localStorage (przed ustawieniem domyślnego)
        let savedHeroId = null;
        try {
          if (typeof localStorage !== 'undefined') {
            savedHeroId = localStorage.getItem('wujasowo_selected_hero');
          }
        } catch (e) {}

        // Ustaw domyślnego bohatera (BADZIEJEK) jeśli nie został wybrany
        if (!this.selectedHero) {
          if (savedHeroId && this.heroes[savedHeroId]) {
            this.selectedHero = this.heroes[savedHeroId];
          } else if (this.heroes.BADZIEJEK) {
            this.selectedHero = this.heroes.BADZIEJEK;
          } else {
            // Fallback: weź pierwszego bohatera z listy
            const keys = Object.keys(this.heroes);
            if (keys.length > 0) this.selectedHero = this.heroes[keys[0]];
          }
        }
      }
      if (powsData) {
        this.powData = powsData;
      }
      if (slugTanksData) {
        this.slugTankData = slugTanksData;
      }
      if (musicData) {
        window.MUSIC = musicData;
        if (typeof audio !== 'undefined' && audio) {
          audio.loadMusic(musicData);
        }
      }

      // Wczytaj centralną konfigurację gry z config/game-config.json
      try {
        const gameConfigData = await loadJSON('config/game-config.json', null);
        if (gameConfigData) {
          window.GAME_CONFIG = gameConfigData;
          console.log('[GAME_CONFIG] Wczytano:', Object.keys(gameConfigData).length, 'sekcji');
        }
      } catch (e) {
        console.warn('[GAME_CONFIG] Nie udało się wczytać config/game-config.json:', e);
      }
    } catch (e) {
      console.warn('Nie udało się wczytać definicji gry — używam fallbacków hardcoded:', e);
    }

    // Poczekaj na wczytanie manifeście sprite'ów (assets/sprites/manifest.json),
    // zanim gra zacznie renderować — inaczej SpriteSheet.images jest puste
    // i wszystkie sprite'y wracają do fallbacku proceduralnego.
    try {
      await SpriteSheet.load();
      console.log('SpriteSheet loaded, starting game loop');
    } catch (e) {
      console.warn('SpriteSheet load failed, continuing with hardcoded fallbacks:', e);
    }

    // Wczytaj definicje animacji z assets/sprites/animations.json
    try {
      await Anim.load();
    } catch (e) {
      console.warn('Anim load failed, continuing with hardcoded fallbacks:', e);
    }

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

    // Pokaż baner przejścia po pokonaniu wrogów w sektorze (gdy gate się wyczyści)
    for (const gate of this.battleGates) {
      if (gate.isCleared && !gate.bannerShown) {
        gate.bannerShown = true;
        this.showRegionBanner(gate.name);
        break;
      }
    }


    // Update Boss
    if (this.boss && this.player) {
      if (this.player.x > this.bossTriggerX && !this.bossSpawned) {
        this.bossSpawned = true;
        this.boss.active = true;
        this.bossWarningName = this.boss.havocBoss ? 'HAVOC' : 'IRON BEHEMOTH';
        this.bossWarningTimer = 4.0;
        if (snd) {
          snd.playBossAlarm();
          snd.speak("Warning! Boss detected!");
          snd.startBossBgm();
        }
      }
      this.boss.update(dt, this.player, this.bullets, this.particles, snd);
      // Keep boss within visible camera bounds — never leaves player's screen
      if (this.boss.isAlive) {
        this.boss.x = Math.max(
          this.cameraX + 150,
          Math.min(this.cameraX + this.width - 150, this.boss.x)
        );
      }
    }

    // Spawn regular helicopters during boss fight to keep the arena lively
    if (this.boss && this.boss.active && this.boss.isAlive && this.player) {
      this.bossHeliSpawnTimer -= dt;
      if (this.bossHeliSpawnTimer <= 0) {
        this.bossHeliSpawnTimer = 4.0; // every 4 seconds
        const side = Math.random() < 0.5 ? -1 : 1;
        const hx = this.player.x + side * 700;
        const hy = 180 + Math.random() * 60;
        const hType = Math.random() < 0.5 ? 'HELICOPTER' : 'HELICOPTER_MINIGUN';
        this.spawnEnemy(hx, hy, hType);
      }

      // Spawn rocket launcher pickup for player during boss fight
      this.bossRocketSpawnTimer -= dt;
      if (this.bossRocketSpawnTimer <= 0) {
        this.bossRocketSpawnTimer = 12.0; // every 12 seconds
        const side = Math.random() < 0.5 ? -1 : 1;
        const rx = this.player.x + side * 400;
        const ry = 380 + Math.random() * 40;
        new POW(rx, ry, 'ROCKET');
        if (snd) {
          try {
            snd.speak("ROCKET LAUNCHER!");
          } catch (e) {}
        }
      }
    }

    // Boss fight timer — counts up while boss is active
    if (this.boss && this.boss.active && this.boss.isAlive && this.player) {
      this.bossFightTimer += dt;
    }

    // Second Havoc boss — spawns when first boss goes enraged (after 1 minute),
    // far to the left of the player so the two models never overlap
    if (this.boss && this.boss.active && this.boss.isAlive && this.boss.enraged && !this.boss2) {
      this.boss2 = new Boss(this.player.x - 900, 140);
      this.boss2.havocBoss = true;
      this.boss2.enraged = true; // second boss spawns already enraged
      this.boss2.active = true; // activate so it updates and renders
      if (snd) {
        snd.playBossAlarm();
        snd.speak("SECOND BOSS DETECTED!");
      }
      const banner = document.getElementById('game-overlay');
      if (banner && this.boss2 && !this.boss2.isAlive) {
        banner.style.display = 'flex';
        banner.classList.add('active');
        banner.innerHTML = `<div class="title-container" style="text-align:center;"><h1 class="game-title" style="color:#ef4444;">HAVOC DETECTED!</h1><p class="game-subtitle" style="color:#38bdf8;">WARNING! BOSS APPROACHING!</p></div>`;
        setTimeout(() => { banner.classList.remove('active'); banner.style.display = 'none'; }, 6000);
      }
    }

    // Update second boss
    if (this.boss2 && this.boss2.isAlive) {
      this.boss2.update(dt, this.player, this.bullets, this.particles, snd);
      // Keep second boss within visible camera bounds
      this.boss2.x = Math.max(
        this.cameraX + 150,
        Math.min(this.cameraX + this.width - 150, this.boss2.x)
      );
    }

    // Remove dead second boss
    if (this.boss2 && !this.boss2.isAlive) {
      this.boss2 = null;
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
    if (this.bossSpawned && !this.boss.isAlive && this.state === 'PLAYING' && !this.victoryScheduled) {
      // Victory only when all bosses are dead
      const allBossesDead = !this.boss.isAlive && (!this.boss2 || !this.boss2.isAlive);
      if (allBossesDead) {
        this.victoryScheduled = true;
        const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
        if (snd) snd.stopBossBgm();
        setTimeout(() => {
          if (this.state === 'PLAYING') this.showVictory();
        }, 2500);
      }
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
            this.player.totalHits++;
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

        if (!hit && this.boss && this.boss.active && this.boss.isAlive) {
          if (b.x > this.boss.x - this.boss.width / 2 && b.x < this.boss.x + this.boss.width / 2 && b.y > this.boss.y - this.boss.height / 2 && b.y < this.boss.y + this.boss.height / 2) {
            if (b instanceof Grenade) b.explode(this.particles, snd, this);
            else {
              b.isAlive = false; this.player.totalHits++; const killed = this.boss.takeDamage(b.damage, this.particles, snd);
              if (killed) { this.player.score += 10000; this.particles.push(new FloatingText(this.boss.x, this.boss.y - 60, '+10000 BOSS DOWN!', '#ffcc00')); if (this.boss2 && this.boss2.isAlive) { this.boss2.hp = 0; this.boss2.isAlive = false; this.particles.push(new ExplosionFX(this.boss2.x, this.boss2.y, 60)); } }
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
              this.player.totalHits++;
              const killed = this.boss.takeDamage(b.damage, this.particles, snd);
              if (b.type === 'PLASMA_GREEN') {
                this.particles.push(new ExplosionFX(b.x, b.y, 24, 'GREEN', 0.22));
              }
              if (killed) {
                this.player.score += 10000;
                this.particles.push(new FloatingText(this.boss.x, this.boss.y - 60, '+10000 BOSS DEFEATED!', '#ffcc00'));
                if (this.boss2 && this.boss2.isAlive) { this.boss2.hp = 0; this.boss2.isAlive = false; this.particles.push(new ExplosionFX(this.boss2.x, this.boss2.y, 60)); }
              }
              this.screenShake = 5;
            }
            hit = true;
          }
        }

        if (!hit && this.boss2 && this.boss2.active && this.boss2.isAlive) {
          if (
            b.x > this.boss2.x - this.boss2.width / 2 &&
            b.x < this.boss2.x + this.boss2.width / 2 &&
            b.y > this.boss2.y - this.boss2.height / 2 &&
            b.y < this.boss2.y + this.boss2.height / 2
          ) {
            if (b instanceof Grenade) b.explode(this.particles, snd, this);
            else {
              b.isAlive = false; this.player.totalHits++; const killed = this.boss2.takeDamage(b.damage, this.particles, snd);
              if (killed) { this.player.score += 10000; this.particles.push(new FloatingText(this.boss2.x, this.boss2.y - 60, '+10000 BOSS DEFEATED!', '#ffcc00')); }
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

  // Generuje tekst wyniku do skopiowania do schowka
  getCopyText() {
    const totalSeconds = Math.max(0, Math.floor((performance.now() - this.startTime) / 1000));
    const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const ss = String(totalSeconds % 60).padStart(2, '0');

    // Czas boss — jeśli boss nie żyje, szacunkowy czas pokonania (koniec gry)
    let bossTimeStr = 'nie spotkano';
    if (this.boss && !this.boss.isAlive) {
      bossTimeStr = 'pokonany';
    } else if (this.boss && this.boss.isAlive) {
      bossTimeStr = 'walczy';
    }

    const coins = Math.floor(this.player.score / 10); // przybliżone złotówki z punktów
    const totalEnemies = this.enemies.length > 0 ? this.enemies.length : 37;
    const accuracy = this.player.totalShotsFired > 0
      ? Math.round((this.player.totalHits / this.player.totalShotsFired) * 100)
      : 0;
    const initialLives = 5 + (this.selectedHero.bonusLives || 0);
    const deaths = Math.max(0, initialLives - this.player.lives);

    return `🏆 Zchakowana Megarozwałka w Wujasowie v0.1
${this.selectedHero.name} ${this.state === 'GAMEOVER' ? 'poległ' : 'zaliczona'}
⏱ czas ${mm}:${ss}
💀 wrogowie ${this.enemiesKilled}/${totalEnemies} · ❤️ życia ${this.player.lives}
☠️ zgony ${deaths} · 🩸 obrażenia ${this.player.totalDamageTaken} · 🎯 celność ${accuracy}%
🏅 medale ${this.medalsCollected} · 🏅 punkty ${this.player.score}`;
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
        <button id="copy-result-btn" class="arcade-btn" style="background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%); border-color: #93c5fd; margin-top: 8px;">📋 KOPIUJ WYNIK</button>
      </div>
    `;
    const restartBtn = document.getElementById('restart-btn');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        location.reload();
      });
    }
    const copyBtn = document.getElementById('copy-result-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(this.getCopyText());
          copyBtn.textContent = '✓ SKOPIOWANO';
          setTimeout(() => { copyBtn.textContent = '📋 KOPIUJ WYNIK'; }, 2000);
        } catch (err) {
          console.error('Błąd kopiowania do schowka:', err);
          copyBtn.textContent = '⚠ BŁĄD';
          setTimeout(() => { copyBtn.textContent = '📋 KOPIUJ WYNIK'; }, 2000);
        }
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

        <!-- Podsumowanie zabitych wrogów -->
        <div style="font-size: 14px; color: #cbd5e1; margin-bottom: 4px;">WYNIKI:</div>
        <div style="font-size: 13px; color: #94a3b8; margin-bottom: 2px;">• Wrógów: ${this.enemiesKilled} × ~200 PKT = ${this.enemiesKilled * 200}</div>
        <div style="font-size: 13px; color: #94a3b8; margin-bottom: 2px;">• POWÓW: ${this.powsFreed} × 500 PKT = ${this.powsFreed * 500}</div>
        <div style="font-size: 13px; color: #94a3b8; margin-bottom: 2px;">• Medalek: ${this.medalsCollected} × 1000 PKT = ${this.medalsCollected * 1000}</div>

        <!-- Credits roll -->
        <div style="margin-top: 24px; border-top: 2px solid #f59e0b; padding-top: 12px;">
          <h2 style="color: #ffcc00; margin-bottom: 10px; letter-spacing: 2px;">CREDITS</h2>
          <img src="assets/credits.gif" alt="Credits" style="max-width: 320px; border: 3px solid #f59e0b; border-radius: 6px; margin: 10px auto; display: block;">
          <div style="text-align: center; color: #cbd5e1; margin-bottom: 6px; letter-spacing: 1px;">AUTHOR: Sirdagor(Jebać łażeja!)</div>
          <div style="text-align: center; color: #ffcc00; font-weight: bold; margin-bottom: 6px;">CREATED BY: Gemini/Lama/Olama i Osama</div>
          <div style="text-align: center; color: #ffcc00; font-weight: bold; margin-bottom: 16px;">Craftowe AIje z Będzina</div>
        </div>
        <div style="display: flex; gap: 16px; margin-top: 24px;">
          <button id="retry-btn" class="arcade-btn start-pulse">SPRÓBUJ PONOWNIE</button>
          <button id="copy-result-btn" class="arcade-btn" style="background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%); border-color: #93c5fd;">📋 KOPIUJ WYNIK</button>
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
    const copyBtn = document.getElementById('copy-result-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(this.getCopyText());
          copyBtn.textContent = '✓ SKOPIOWANO';
          setTimeout(() => { copyBtn.textContent = '📋 KOPIUJ WYNIK'; }, 2000);
        } catch (err) {
          console.error('Błąd kopiowania do schowka:', err);
          copyBtn.textContent = '⚠ BŁĄD';
          setTimeout(() => { copyBtn.textContent = '📋 KOPIUJ WYNIK'; }, 2000);
        }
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

    // INTRO / Title screen — show intro image before hero selection
    if (this.state === 'INTRO') {
      // Try to start menu music during intro (may be blocked by browser until user interaction)
      if (!this.introMusicStarted) {
        const snd = (typeof audio !== 'undefined' && audio) ? audio : (typeof window !== 'undefined' ? window.audio : null);
        if (snd) {
          try { snd.startMenuBgm(); } catch (e) {}
        }
        this.introMusicStarted = true;
      }

      // Hide hero selection overlay during intro
      if (this.overlay) {
        this.overlay.style.display = 'none';
        this.overlay.classList.remove('active');
      }

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.introImage && this.introReady && this.introImage.complete && this.introImage.naturalWidth > 0) {
        // Scale image to cover canvas while keeping aspect ratio
        const scale = Math.max(this.width / this.introImage.width, this.height / this.introImage.height);
        const drawW = this.introImage.width * scale;
        const drawH = this.introImage.height * scale;
        const drawX = (this.width - drawW) / 2;
        const drawY = (this.height - drawH) / 2;
        ctx.drawImage(this.introImage, drawX, drawY, drawW, drawH);
      }

      ctx.restore();
      return;
    }

    // Ostre, pikselowe krawędzie — brak rozmycia na pierwszym planie
    ctx.imageSmoothingEnabled = false;

    if (this.screenShake > 0) {
      const shakeX = (Math.random() - 0.5) * this.screenShake;
      const shakeY = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(shakeX, shakeY);
    }

    // Use the supplied panorama directly for all sectors — no procedural backgrounds
    this.drawBackground(ctx);

    // Apply Camera translation for world entities
    ctx.save();
    ctx.translate(-Math.floor(this.cameraX), 0);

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
    if (this.boss.active && this.boss.isAlive) {
      Sprites.drawBoss(ctx, this.boss);
    }
    if (this.boss2 && this.boss2.isAlive) {
      Sprites.drawBoss(ctx, this.boss2);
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
    // Single parallax layer — no overlapping images, just smooth horizontal shift
    const sectorX = this.cameraX + this.width / 2;
    let sectorIndex = 0;
    const sectorBounds = [3000, 6500, 10200, 13800, 17200, 20600, 24000, 27400, 31000, 34400, 37800];
    for (let i = 0; i < sectorBounds.length; i++) {
      if (sectorX < sectorBounds[i]) {
        sectorIndex = i;
        break;
      }
    }
    sectorIndex = Math.min(sectorIndex, sectorBounds.length);

    const backdropName = sectorIndex === 0 || sectorIndex === 1 ? 'background_savanna' :
      sectorIndex === 2 || sectorIndex === 3 ? 'background_tropical_beach' :
      sectorIndex === 4 || sectorIndex === 5 ? 'background_pirate_cove' :
      sectorIndex === 6 || sectorIndex === 7 ? 'background_jungle_village' :
      sectorIndex === 8 || sectorIndex === 9 ? 'background_jungle_ruins' :
      sectorIndex === 10 || sectorIndex === 11 ? 'background_jungle_temple' : null;

    this.lastSectorIndex = sectorIndex;

    const img = backdropName ? SpriteSheet.get(backdropName) : null;
    if (!img || !img.complete || img.naturalWidth === 0) {
      // Fallback — fill black when no backdrop image is loaded
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, this.width, this.height);
      return;
    }

    const drawWidth = this.height * img.naturalWidth / img.naturalHeight;

    ctx.save();
    ctx.drawImage(img, 0, 0, drawWidth, this.height);
    ctx.drawImage(img, drawWidth, 0, drawWidth, this.height); // powtórka po prawej dla ciągłości tła
    ctx.restore();

    // Ożywienie statycznego tła: lens flare słońca + poruszająca się trawa
    this.drawBackgroundEffects(ctx);
  }

  // ============================================================================
  // BACKGROUND EFFECTS — sun lens flare + swaying grass
  // ============================================================================
  drawBackgroundEffects(ctx) {
    const now = Date.now();
    const pulse = Math.sin(now * 0.003) * 0.15 + 0.85; // 0.70–1.00

    // --- Sun lens flare — pozycja zależna od sektora/biomu (konfigurowalna w SUN_CONFIG) ---
    const sectorX = this.cameraX + this.width / 2;
    let sectorIndex = 0;
    const sectorBounds = [3000, 6500, 10200, 13800, 17200, 20600, 24000, 27400, 31000, 34400, 37800];
    for (let i = 0; i < sectorBounds.length; i++) {
      if (sectorX < sectorBounds[i]) {
        sectorIndex = i;
        break;
      }
    }
    sectorIndex = Math.min(sectorIndex, sectorBounds.length);

    const sunPos = SUN_CONFIG.positions[sectorIndex] || { x: 0.50, y: 0.25 };

    // Tryb debugowania: przeciąganie słońca myszką
    if (SUN_CONFIG.debug && this.sunDragging) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const mx = (this.sunDragMouseX - rect.left) * scaleX;
      const my = (this.sunDragMouseY - rect.top) * scaleY;
      sunPos.x = mx / this.width;
      sunPos.y = my / this.height;
      // Wyświetl współrzędne w konsoli
      if (Math.floor(Date.now() / 100) % 2 === 0) {
        console.log(`SUN_CONFIG.positions[${sectorIndex}] = { x: ${sunPos.x.toFixed(2)}, y: ${sunPos.y.toFixed(2)} },`);
      }
    }

    const sunX = this.width * sunPos.x;
    const sunY = this.height * sunPos.y;

    if (!SUN_CONFIG.enabled) {
      ctx.restore();
      return;
    }

    // Główny jaśniejszy okrąg słońca (większy i jaśniejszy)
    const sunRadius = 45 * pulse;
    const sunGradient = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunRadius);
    sunGradient.addColorStop(0, 'rgba(255, 250, 200, 1)');
    sunGradient.addColorStop(0.3, 'rgba(255, 210, 80, 0.8)');
    sunGradient.addColorStop(0.6, 'rgba(255, 150, 40, 0.4)');
    sunGradient.addColorStop(1, 'rgba(255, 100, 20, 0)');
    ctx.fillStyle = sunGradient;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fill();

    // Promienie usunięte — zostaje samo poświatę słońca (okrąg z gradientem)

    ctx.restore();

    // Debug overlay — wyświetla aktualną pozycję słońca dla obecnego sektora
    if (SUN_CONFIG.debug && this.godMode) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(10, this.height - 110, 340, 100);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(10, this.height - 110, 340, 100);
      ctx.fillStyle = '#fff';
      ctx.font = '14px monospace';
      ctx.textAlign = 'start';
      ctx.fillText(`SUN DEBUG (F1 to toggle)`, 20, this.height - 90);
      ctx.fillText(`Sector: ${sectorIndex}`, 20, this.height - 70);
      ctx.fillText(`x: ${sunPos.x.toFixed(2)}, y: ${sunPos.y.toFixed(2)}`, 20, this.height - 50);
      ctx.fillText(`Drag sun with mouse, copy coords to SUN_CONFIG`, 20, this.height - 30);
      ctx.restore();
    }

  }


  showRegionBanner(regionName) {
    const banner = document.getElementById('game-overlay');
    if (banner) {
      banner.style.display = 'flex';
      banner.classList.add('active');
      banner.style.pointerEvents = 'none'; // nie blokuje strzelania podczas banera
      banner.innerHTML = `<div class="title-container" style="text-align:center;"><h1 class="game-title" style="color:#ef4444;">${regionName} CLEARED!</h1><p class="game-subtitle" style="color:#38bdf8;">AREA SECURED — READY FOR NEXT ZONE</p></div>`;
      setTimeout(() => { banner.classList.remove('active'); banner.style.display = 'none'; banner.style.pointerEvents = 'auto'; }, 3000);
    }
  }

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
    // Safety: cap width to prevent timeout on extremely wide platforms
    if (!isFinite(w) || w <= 0 || !isFinite(h) || h <= 0) {
      ctx.restore();
      return;
    }
    const safeW = Math.min(w, 2000);
    ctx.save();
    const [base, topEdge, detail] = colors;
    const det = detOff;
    // Shadow underneath (away from sun) — REMOVED
    // Textured fill (sand / earth pattern)
    ctx.fillStyle = this.getGroundPattern(base, topEdge);
    ctx.fillRect(x, y, w, h); // full rect drawn, loops use safeW
    // Subtle uneven top edge — natural contour without a prominent line
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i <= safeW; i += 11) {
      const j = Math.sin(i * 0.14) * 1.5 + Math.cos(i * 0.08) * 1;
      ctx.lineTo(x + i, y + j);
    }
    ctx.lineTo(x + w, y);
    ctx.stroke();
    // Scattered details: grass tufts, stones, cracks (deterministic by position)
    for (let gx = x; gx < x + safeW; gx += 33) {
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
    for (let gx = x + 4; gx < x + safeW - 4; gx += 61) {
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
      : (sectorIndex === 1 ? SpriteSheet.get('background_ruins')
      : (sectorIndex === 2 ? SpriteSheet.get('background_forest') : null));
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
      // Sectors 0-1: Savanna — sand (light tan/beige)
      ['#f4c286', '#e8b873', '#f0e68c'],
      ['#f4c286', '#e8b873', '#f0e68c'],
      // Sectors 2-3: Tropical Beach — lighter sand
      ['#e6d1a8', '#d4c188', '#f0e68c'],
      ['#e6d1a8', '#d4c188', '#f0e68c'],
      // Sectors 4-5: Pirate Cove — darker sand
      ['#8b7d6b', '#7d6e5e', '#a0927f'],
      ['#8b7d6b', '#7d6e5e', '#a0927f'],
      // Sectors 6-7: Jungle Village — earthy green/brown
      ['#66513b', '#4d4a32', '#78804a'],
      ['#66513b', '#4d4a32', '#78804a'],
      // Sector 8: Jungle Ruins — stone/rubble
      ['#5d4037', '#4e342a', '#795548'],
    ];

    const ground = groundColors[sectorIndex];

    // Cull platforms outside camera view (with margin) to avoid over-drawing
    const camLeft = this.cameraX - 200;
    const camRight = this.cameraX + this.width + 200;

    for (const plat of this.platforms) {
      if (plat.y === 450) {
        // Continuous ground is drawn by drawForegroundGround — skip to avoid double-draw
        continue;
      }
      // Skip platforms far off-screen
      if (plat.x + plat.w < camLeft || plat.x > camRight) continue;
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

  // Removed: dynamic lighting & shadows (sun at top-right)

  drawHUD(ctx) {
    if (!this.player) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const sceneX = this.cameraX + this.width / 2;
    const hasScreenshotBackdrop = (sceneX < 3000 && SpriteSheet.get('background_beach')?.naturalWidth > 0)
      || (sceneX >= 3000 && sceneX < 6500 && SpriteSheet.get('background_ruins')?.naturalWidth > 0)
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
      // Portret 130x170 — zmniejszony i wyśrodkowany w ramce, żeby nie był ucięty
      const pW = 36;
      const pH = 47;
      ctx.drawImage(pImg, 20 + (42 - pW) / 2, 16 + (48 - pH) / 2, pW, pH);
    }

    // HUD background panel — lewa strona z marginesami top/bottom 10px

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

    // Grenade count
    const grenadeCount = this.player.grenades === Infinity ? '∞' : String(this.player.grenades);
    ctx.fillStyle = '#ef4444';
    ctx.fillText(`GRENADES: ${grenadeCount}`, 74, 70);

    // Special Ability Status Gauge — wskaźnik power-up z kolorem bohatera
    const powerColor = heroId === 'badziejek' ? '#38bdf8' :
                       heroId === 'alsoomese' ? '#f43f5e' :
                       '#22c55e';

    if (this.player.specialTimer > 0) {
      // Aktywny power-up — kolorowy tekst + wskaźnik czasu na pasku
      ctx.fillStyle = powerColor;
      ctx.fillText(`OVERDRIVE: ${this.player.specialTimer.toFixed(1)}s`, 74, 78);

      // Pasek czasu trwania power-up (pod tekstem)
      const barX = 74;
      const barY = 86;
      const barW = 120;
      const barH = 6;
      const pct = this.player.specialTimer / ((this.selectedHero || this.player.hero || {}).specialDuration || 6.0);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = powerColor;
      ctx.fillRect(barX, barY, barW * pct, barH);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);
    } else if (this.player.specialCooldown <= 0) {
      ctx.fillStyle = heroColor;
      ctx.fillText(`POWER: READY [Q]`, 74, 78);
      // Mały kropka gotowości
      ctx.fillStyle = powerColor;
      ctx.beginPath();
      ctx.arc(70, 72, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillText(`POWER: ${this.player.specialCooldown.toFixed(0)}s`, 74, 78);
      // Kropka odnawiania
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(70, 72, 3, 0, Math.PI * 2);
      ctx.fill();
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

    // Godmode: teleport to Havoc boss button under the hearts
    if (this.godMode) {
      const btnX = heartStartX - 12;
      const btnW = 130;
      const btnH = 17;

      // Button: Teleport to Havoc
      const btnY = heartY + 20;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.fillRect(btnX, btnY, btnW, btnH);
      ctx.strokeRect(btnX, btnY, btnW, btnH);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.fillText('TELEPORT DO HAVOKA', btnX + 6, btnY + 13);

      this.godBtnTeleport = { x: btnX, y: btnY, w: btnW, h: btnH };

      // Button: Toggle godmode damage (wrogowie zadają obrażenia nawet w godmode)
      const dmgBtnY = btnY + btnH + 4;
      ctx.fillStyle = this.godmodeDamage ? 'rgba(239, 68, 68, 0.3)' : 'rgba(56, 189, 248, 0.15)';
      ctx.strokeStyle = this.godmodeDamage ? '#ef4444' : '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.fillRect(btnX, dmgBtnY, btnW, btnH);
      ctx.strokeRect(btnX, dmgBtnY, btnW, btnH);
      ctx.fillStyle = this.godmodeDamage ? '#ef4444' : '#38bdf8';
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.fillText('GODMODE DAMAGE: ' + (this.godmodeDamage ? 'ON' : 'OFF'), btnX + 6, dmgBtnY + 13);

      this.godBtnDamage = { x: btnX, y: dmgBtnY, w: btnW, h: btnH };
    } else {
      this.godBtnTeleport = null;
      this.godBtnDamage = null;
    }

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

    // "MISSION 1 START" Banner
    if (this.missionStartBanner > 0) {
      ctx.save();
      ctx.font = '22px "Press Start 2P", monospace';
      ctx.fillStyle = '#ffcc00';
      ctx.textAlign = 'center';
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
      ctx.fillText('WARNING! BOSS APPROACHING!', this.width / 2, this.height / 2 - 20);
      ctx.font = '12px "Press Start 2P", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('TARGET: ' + (this.bossWarningName || 'IRON BEHEMOTH'), this.width / 2, this.height / 2 + 10);
      ctx.restore();
    }

    // Boss Health Bar — duży pasek na środku ekranu (bez napisu BOSS:)
    const activeBoss = this.boss;
    if (activeBoss && activeBoss.active && activeBoss.isAlive) {
      const barWidth = 420;
      const barHeight = 16;
      const barX = (this.width - barWidth) / 2;
      const barY = 35;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(barX - 4, barY - 18, barWidth + 8, barHeight + 26);

      ctx.font = '10px "Press Start 2P", monospace';
      ctx.fillStyle = '#ef4444';
      ctx.fillText(this.boss.havocBoss ? 'HAVOC' : 'IRON BEHEMOTH', barX, barY - 4);

      ctx.fillStyle = '#450a0a';
      ctx.fillRect(barX, barY, barWidth, barHeight);

      const hpPct = Math.max(0, activeBoss.hp / activeBoss.maxHp);
      ctx.fillStyle = hpPct > 0.4 ? '#ef4444' : '#eab308';
      ctx.fillRect(barX, barY, barWidth * hpPct, barHeight);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(barX, barY, barWidth, barHeight);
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

    
}}// Instantiate and start the game engine
window.addEventListener('DOMContentLoaded', async () => {
  window.game = new Game();
  await window.game.start();
});

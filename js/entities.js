/**
 * METAL SLUG GAME ENTITIES
 * Player, Metal Slug SV-001 Tank, Enemies, Boss, POWs, Projectiles, FX
 */

const fallbackAudio = {
  playPistol: () => {},
  playPlasmaBlue: () => {},
  playLaserPink: () => {},
  playPlasmaGreen: () => {},
  playSpecialActivate: () => {},
  playMachineGun: () => {},
  playShotgun: () => {},
  playRocket: () => {},
  playGrenadeThrow: () => {},
  playPowSalute: () => {},
  playSlugCannon: () => {},
  playKnife: () => {},
  playJump: () => {},
  playExplosion: () => {},
  playEnemyHit: () => {},
  playEnemyDeath: () => {},
  playItemPickup: () => {},
  playVehicleEnter: () => {},
  playBossAlarm: () => {},
  playNoise: () => {},
  speak: () => {}
};

class Player {
  constructor(x, y, heroConfig = (typeof HEROES !== 'undefined' ? HEROES.BADZIEJEK : null)) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.width = 34;
    this.height = 62;
    this.facing = 1; // 1 = Right, -1 = Left
    this.onGround = false;
    this.isCrouching = false;
    this.aimVx = 1;
    this.aimVy = 0;
    
    // Selected Hero Configuration
    this.hero = heroConfig || (typeof HEROES !== 'undefined' ? HEROES.BADZIEJEK : {
      id: 'BADZIEJEK',
      bulletType: 'PLASMA_BLUE',
      speedMultiplier: 1.15,
      baseFireRate: 0.12,
      baseDamage: 1.5
    });

    // Weapons & Ammo
    this.currentWeapon = this.hero.bulletType || 'DEFAULT'; // Hero's unique weapon, not hardcoded DEFAULT
    this.ammo = Infinity;
    this.grenades = 10;
    this.lives = 5 + (this.hero.bonusLives || 0); // Base 5 lives + hero bonus life perk
    this.score = 0;
    
    // States & Timers
    this.invulnerableTimer = 0;
    this.fireCooldown = 0;
    this.muzzleFlashTimer = 0;
    this.isMelee = false;
    this.meleeTimer = 0;
    this.animTimer = 0;

    // Hero Special Ability (SZARŻA / POWER UP)
    this.specialTimer = 0;
    this.specialCooldown = 0;
    // Accuracy tracking
    this.totalShotsFired = 0;
    this.totalHits = 0;
    this.totalDamageTaken = 0;
    
    // Vehicle status
    this.inTank = false;
    this.tankRef = null;

    // Who/what dealt the final damage (shown on Game Over)
    this.lastKiller = null;

    // Speech bubble for power-up quotes
    this.speechBubble = { text: '', timer: 0 };

    // Godmode for testing
    this.godMode = false;
    // When true, enemies can still damage the player even while godMode is active
    this.godmodeDamage = false;
  }

  update(dt, input, platforms, enemies, bullets, particles, audio) {
    audio = audio || (typeof window !== 'undefined' && window.audio) || fallbackAudio;
    if (this.godMode) {
      this.ammo = Infinity;
      this.grenades = Infinity;
    }
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer -= dt;
    if (this.specialTimer > 0) this.specialTimer -= dt;
    if (this.specialCooldown > 0) this.specialCooldown -= dt;
    if (this.speechBubble.timer > 0) this.speechBubble.timer -= dt;

    if (this.meleeTimer > 0) {
      this.meleeTimer -= dt;
      if (this.meleeTimer <= 0) this.isMelee = false;
    }

    // Special Ability Trigger (Q key or on-screen button)
    if (input.special && this.specialCooldown <= 0 && !this.inTank) {
      this.activateSpecial(particles, audio);
    }

    // If currently inside the SV-001 tank, position syncs to tank
    if (this.inTank && this.tankRef) {
      this.x = this.tankRef.x;
      this.y = this.tankRef.y - 10;
      return;
    }

    // Speed factoring hero perks and power-up
    const GC = window.GAME_CONFIG || {};
    const gameCfg = GC.game || {};
    const baseSpeed = (gameCfg.baseSpeed !== undefined ? gameCfg.baseSpeed : 210) * (this.hero.speedMultiplier || 1.0);
    const speed = this.specialTimer > 0 ? baseSpeed * 1.3 : baseSpeed;
    const jumpForce = gameCfg.jumpForce !== undefined ? gameCfg.jumpForce : -470;
    const gravity = gameCfg.gravity !== undefined ? gameCfg.gravity : 1200;

    // Aiming Direction — supports diagonal aiming (up/down + left/right)
    let aimVx = this.facing;
    let aimVy = 0;
    if (input.up) aimVy = -1;
    else if (input.down && !this.onGround) aimVy = 1;
    if (input.left) aimVx = -1;
    else if (input.right) aimVx = 1;
    // If only vertical key pressed (no horizontal), aim straight up/down
    if (!input.left && !input.right && input.up) aimVx = 0;
    if (!input.left && !input.right && input.down && !this.onGround) aimVx = 0;
    this.aimVx = aimVx;
    this.aimVy = aimVy;

    // Crouching (only when on ground and pressing down)
    this.isCrouching = input.down && this.onGround;

    // Horizontal Movement
    if (!this.isCrouching) {
      if (input.left) {
        this.vx = -speed;
        this.facing = -1;
        this.animTimer += dt;
      } else if (input.right) {
        this.vx = speed;
        this.facing = 1;
        this.animTimer += dt;
      } else {
        this.vx = 0;
        this.animTimer = 0;
      }
    } else {
      this.vx = 0;
    }

    // Jump
    if (input.jump && this.onGround && !this.isCrouching) {
      this.vy = jumpForce;
      this.onGround = false;
      audio.playJump();
    }

    // Apply Gravity
    this.vy += gravity * dt;
    if (this.vy > 650) this.vy = 650;

    // Move & Collision
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Platform collision
    this.onGround = false;
    for (const plat of platforms) {
      if (
        this.x + this.width / 2 > plat.x &&
        this.x - this.width / 2 < plat.x + plat.w &&
        this.y + this.height / 2 >= plat.y &&
        this.y - this.height / 2 <= plat.y + 16 &&
        this.vy >= 0
      ) {
        this.y = plat.y - this.height / 2;
        this.vy = 0;
        this.onGround = true;
      }
    }

    // Ground clamp fallback
    if (this.y > 450) {
      this.y = 450;
      this.vy = 0;
      this.onGround = true;
    }

    // Weapon Action: Check Melee proximity first
    if (input.fire && this.fireCooldown <= 0) {
      const nearEnemy = enemies.find(e => 
        e.isAlive && 
        Math.abs(e.x - this.x) < 42 && 
        Math.abs(e.y - this.y) < 36 &&
        (e.x - this.x) * this.facing >= -10
      );

      if (nearEnemy && !this.isCrouching) {
        this.performMelee(nearEnemy, particles, audio);
      } else {
        this.totalShotsFired++;
        this.fireWeapon(bullets, particles, audio);
      }
    }

    // Grenade Action
    if (input.grenade && this.grenades > 0 && this.fireCooldown <= 0.1) {
      this.throwGrenade(bullets, audio);
    }
  }

  activateSpecial(particles, audio) {
    this.specialTimer = this.hero.specialDuration || 6.0;
    this.specialCooldown = 15.0; // 15s cooldown
    audio.playSpecialActivate();
    audio.speak(this.hero.specialName || "Power Up!");

    // Speech bubble with hero quote
    this.speechBubble.text = this.hero.specialQuote || 'POWER UP!';
    this.speechBubble.timer = 3.5; // display for 3.5 seconds

    // Burst aura particles
    const color = this.hero.themeColor || '#38bdf8';
    for (let i = 0; i < 20; i++) {
      particles.push(new Particle(
        this.x, this.y,
        (Math.random() - 0.5) * 260,
        (Math.random() - 0.5) * 260,
        color, 0.6
      ));
    }
  }

  performMelee(enemy, particles, audio) {
    this.isMelee = true;
    this.meleeTimer = 0.22;
    this.fireCooldown = 0.25;
    audio.playKnife();

    const killed = enemy.takeDamage(10, particles, audio);
    if (killed) {
      const pts = (enemy.type === 'TANK' ? 800 : enemy.type === 'HELICOPTER' ? 600 : 200);
      this.score += pts;
      if (particles) {
        particles.push(new FloatingText(enemy.x, enemy.y - 25, `+${pts}`, '#facc15'));
      }
      if (typeof window !== 'undefined' && window.game && window.game.battleGates) {
        for (const gate of window.game.battleGates) {
          if (gate.active && !gate.isCleared) gate.recordKill();
        }
      }
    }

    // Blood / Spark FX
    for (let i = 0; i < 8; i++) {
      particles.push(new Particle(
        enemy.x, enemy.y, 
        (Math.random() - 0.5) * 150, 
        (Math.random() - 0.5) * 150, 
        '#ef4444', 0.3
      ));
    }
  }

  throwGrenade(bullets, audio) {
    this.grenades--;
    this.fireCooldown = 0.35;
    const gx = this.x + this.facing * 14;
    const gy = this.y - 12;
    bullets.push(new Grenade(gx, gy, this.facing * 320, -340, false));
    audio.playGrenadeThrow();
  }

  fireWeapon(bullets, particles, audio) {
    this.muzzleFlashTimer = 0.08;

    // Keep projectile origins on the same muzzle point used by the flash effect.
    const muzzle = this.getMuzzleOffset();
    let bx = this.x + (this.facing * muzzle.x);
    let by = this.y + muzzle.y;
    let bvx = this.facing * 880;
    let bvy = 0;

    if (this.aimVx !== 0 || this.aimVy !== 0) {
      // Diagonal aiming — calculate normalized direction vector
      const dirLen = Math.hypot(this.aimVx, this.aimVy);
      bvx = (this.aimVx / dirLen) * 880;
      bvy = (this.aimVy / dirLen) * 880;
    }

    // Eject Brass Shell Casing
    particles.push(new Casing(bx - this.facing * 10, by - 5, -this.facing * 90, -180));

    if (this.currentWeapon === 'DEFAULT') {
      // Unique Hero Primary Weapons!
      let fireRate = this.hero.baseFireRate || 0.14;
      let dmg = this.hero.baseDamage || 1.5;

      if (this.specialTimer > 0) {
        fireRate *= 0.55; // Much faster in overdrive
        dmg *= 1.4;
      }

      this.fireCooldown = fireRate;

      if (this.hero.bulletType === 'PLASMA_BLUE') {
        // Badziejek: Blue plasma bolts with high velocity
        bullets.push(new Bullet(bx, by, bvx, bvy, dmg, 'PLASMA_BLUE', false));
        audio.playPlasmaBlue();

      } else if (this.hero.bulletType === 'LASER_PINK') {
        // Alsoomese: Piercing heavy pink laser beam pulse (penetrates shields!)
        const laserBullet = new Bullet(bx, by, bvx * 1.1, bvy * 1.1, dmg, 'LASER_PINK', false);
        laserBullet.isPiercing = true;
        laserBullet.pierceCount = 3;
        bullets.push(laserBullet);
        audio.playLaserPink();

      } else if (this.hero.bulletType === 'PLASMA_GREEN') {
        // Marewik: Tactical armor-piercing green slugs
        const greenBullet = new Bullet(bx, by, bvx, bvy, dmg, 'PLASMA_GREEN', false);
        greenBullet.isPiercing = true;
        greenBullet.pierceCount = 2;
        greenBullet.isOvercharge = this.specialTimer > 0;
        bullets.push(greenBullet);
        audio.playPlasmaGreen();

      } else {
        bullets.push(new Bullet(bx, by, bvx, bvy, 1, 'PISTOL', false));
        audio.playPistol();
      }

    } else if (this.currentWeapon === 'HEAVY_MACHINE_GUN') {
      this.fireCooldown = 0.09;
      const spreadY = (Math.random() - 0.5) * 45;
      bullets.push(new Bullet(bx, by, bvx, bvy + spreadY, 1.8, 'HMG', false));
      audio.playMachineGun();
      this.ammo--;

    } else if (this.currentWeapon === 'SHOTGUN') {
      this.fireCooldown = 0.45;
      for (let i = -3; i <= 3; i++) {
        const spreadVx = bvx !== 0 ? bvx : (i * 80);
        const spreadVy = bvy !== 0 ? bvy : (i * 90);
        bullets.push(new Bullet(bx, by, spreadVx, spreadVy, 4.5, 'SHOTGUN', false));
      }
      audio.playShotgun();
      this.ammo--;

    } else if (this.currentWeapon === 'ROCKET') {
      this.fireCooldown = 0.35;
      bullets.push(new Bullet(bx, by, bvx * 0.8, bvy * 0.8, 6.5, 'ROCKET', false));
      audio.playRocket();
      this.ammo--;
    }

    // Ammo depleted check
    if (this.ammo <= 0) {
      this.currentWeapon = 'DEFAULT';
      this.ammo = Infinity;
    }
  }

  getMuzzleOffset() {
    const heroId = (this.hero && this.hero.id ? this.hero.id : 'BADZIEJEK').toLowerCase();
    if (this.aimVy < 0) return { x: 4, y: -38 };
    if (this.aimVy > 0) return { x: 4, y: 30 };
    const x = heroId === 'alsoomese' ? 42 : heroId === 'badziejek' ? 34 : 32;
    const y = this.isCrouching ? -2 : heroId === 'alsoomese' ? -24 : heroId === 'badziejek' ? -22 : -14;
    return { x, y };
  }

  takeDamage(amount, particles, audio) {
    audio = audio || (typeof window !== 'undefined' && window.audio) || fallbackAudio;
    if (this.godMode && !this.godmodeDamage) return;
    if (this.invulnerableTimer > 0) return;

    if (this.inTank && this.tankRef) {
      this.tankRef.takeDamage(1, particles, audio);
      return;
    }

    // MAREWIK GHILLIE CAMOUFLAGE: Evasion bonus when ducking
    if (this.hero.id === 'MAREWIK' && this.isCrouching && Math.random() < 0.7) {
      // Evaded with ghillie stealth!
      for (let i = 0; i < 6; i++) {
        particles.push(new Particle(this.x, this.y + 10, (Math.random() - 0.5) * 80, -Math.random() * 60, '#65a30d', 0.4));
      }
      return;
    }

    // MAREWIK SPECIAL AURA: Absorbs damage
    if (this.hero.id === 'MAREWIK' && this.specialTimer > 0) {
      this.invulnerableTimer = 0.6;
      audio.playEnemyHit();
      return;
    }

    // Impact screen shake on hit
    if (typeof window !== 'undefined' && window.game) window.game.screenShake = 8;

    this.lives--;
    this.invulnerableTimer = 2.5;
    audio.playEnemyDeath();

    for (let i = 0; i < 15; i++) {
      particles.push(new Particle(
        this.x, this.y,
        (Math.random() - 0.5) * 200,
        (Math.random() - 0.5) * 200,
        '#ef4444', 0.5
      ));
    }
  }

  enterTank(tank, audio) {
    this.inTank = true;
    this.tankRef = tank;
    tank.isOccupied = true;
    this.invulnerableTimer = 1.0;
    audio.playVehicleEnter();
  }

  exitTank(audio) {
    if (!this.inTank || !this.tankRef) return;
    this.inTank = false;
    this.tankRef.isOccupied = false;
    this.y = this.tankRef.y - 45;
    this.vy = -350; // Hop out in air
    this.invulnerableTimer = 1.5;
    this.tankRef = null;
    audio.speak("OK!");
  }
}

// ============================================================================
// METAL SLUG SV-001 TANK
// ============================================================================
class SlugTank {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.width = 195;
    this.height = 92;
    this.facing = 1;
    this.hp = 4;
    this.maxHp = 4;
    this.isOccupied = false;
    this.onGround = false;
    
    this.cannonAngle = 0;
    this.fireCooldown = 0;
    this.cannonCooldown = 0;
    this.vulcanFlashTimer = 0;
    this.animTimer = 0;
    this.mgAnimTimer = 0;
    this.cannonAnimTimer = 0;
    this.hitAnimTimer = 0;
    this.invulnerableTimer = 0;
    this.cannonAmmo = Infinity;
    this.shotsSinceReload = 0;
    this.shotsPerReload = 10;
    this.reloadDuration = 2.0;
    this.reloadTimer = 0;
  }

  update(dt, input, player, platforms, bullets, particles, audio) {
    audio = audio || (typeof window !== 'undefined' && window.audio) || fallbackAudio;
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.cannonCooldown > 0) this.cannonCooldown -= dt;
    if (this.vulcanFlashTimer > 0) this.vulcanFlashTimer -= dt;
    if (this.mgAnimTimer > 0) this.mgAnimTimer = Math.max(0, this.mgAnimTimer - dt);
    if (this.cannonAnimTimer > 0) this.cannonAnimTimer = Math.max(0, this.cannonAnimTimer - dt);
    if (this.hitAnimTimer > 0) this.hitAnimTimer = Math.max(0, this.hitAnimTimer - dt);
    if (this.reloadTimer > 0) this.reloadTimer = Math.max(0, this.reloadTimer - dt);
    this.animTimer += dt;

    const GC = window.GAME_CONFIG || {};
    const gameCfg = GC.game || {};
    const gravity = gameCfg.gravity !== undefined ? gameCfg.gravity : 1200;

    if (this.isOccupied) {
      const speed = gameCfg.tankSpeed !== undefined ? gameCfg.tankSpeed : 220;

      // Tank Movement
      if (input.left) {
        this.vx = -speed;
        this.facing = -1;
      } else if (input.right) {
        this.vx = speed;
        this.facing = 1;
      } else {
        this.vx = 0;
      }

      // Vulcan Cannon Aim Angle
      if (input.up && (input.left || input.right)) {
        this.cannonAngle = -Math.PI / 4;
      } else if (input.up) {
        this.cannonAngle = -Math.PI / 2;
      } else if (input.down && !this.onGround) {
        this.cannonAngle = Math.PI / 2;
      } else {
        this.cannonAngle = 0;
      }

      // Fire Twin Vulcan Minigun - Rockets instead of bullets
      if (input.fire && this.fireCooldown <= 0 && this.reloadTimer <= 0) {
        this.fireVulcan(bullets, audio);
      }

      // Fire Heavy Tank Cannon
      if (input.grenade && this.cannonCooldown <= 0 && this.reloadTimer <= 0) {
        this.fireCannon(bullets, particles, audio);
      }

      // Eject button
      if (input.tankToggle) {
        player.exitTank(audio);
        return;
      }
    } else {
      this.vx = 0;
    }

    // Physics
    this.vy += gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Platform collision
    this.onGround = false;
    for (const plat of platforms) {
      if (
        this.x + this.width / 2 > plat.x &&
        this.x - this.width / 2 < plat.x + plat.w &&
        this.y + this.height / 2 >= plat.y &&
        this.y - this.height / 2 <= plat.y + 20 &&
        this.vy >= 0
      ) {
        this.y = plat.y - this.height / 2;
        this.vy = 0;
        this.onGround = true;
      }
    }

    if (this.y > 448) {
      this.y = 448;
      this.vy = 0;
      this.onGround = true;
    }
  }

  fireVulcan(bullets, audio) {
    this.fireCooldown = 0.5;
    this.mgAnimTimer = 0.25;
    this.vulcanFlashTimer = 0.08;
    const bx = this.x + this.facing * 55;
    const by = this.y - 12;
    bullets.push(new Bullet(bx, by, this.facing * 700, 0, 1, 'PISTOL', false));
    this.registerTankShot();
    audio.playMachineGun();
  }

  fireCannon(bullets, particles, audio) {
    this.cannonCooldown = 0.6;
    this.cannonAnimTimer = 0.36;
    const angle = this.facing === 1 ? this.cannonAngle : Math.PI - this.cannonAngle;
    const cx = this.x + Math.cos(angle) * 100;
    const cy = this.y - 9 + Math.sin(angle) * 100;
    const rocket = new Bullet(cx, cy, Math.cos(angle) * 620, Math.sin(angle) * 620, 10, 'ROCKET', false);
    rocket.radius = 10;
    rocket.life = 3.5;
    rocket.isPlayerTankRocket = true;
    bullets.push(rocket);
    this.registerTankShot();
    audio.playRocket();

    this.vx = -this.facing * 35;
    for (let i = 0; i < 10; i++) {
      particles.push(new Particle(cx, cy, Math.cos(angle) * (80 + Math.random() * 120), Math.sin(angle) * (80 + Math.random() * 120) + (Math.random() - 0.5) * 60, '#f59e0b', 0.35));
    }
  }

  registerTankShot() {
    this.shotsSinceReload++;
    if (this.shotsSinceReload >= this.shotsPerReload) {
      this.shotsSinceReload = 0;
      this.reloadTimer = this.reloadDuration;
    }
  }

  takeDamage(amount, particles, audio) {
    audio = audio || (typeof window !== 'undefined' && window.audio) || fallbackAudio;
    if (this.invulnerableTimer > 0) return;
    this.hp -= amount;
    this.totalDamageTaken += amount;
    this.hitAnimTimer = 0.42;
    this.invulnerableTimer = 1.5;
    audio.playExplosion(0.8);

    if (this.hp <= 0) {
      // Tank Destroyed: Auto-eject player & explode!
      if (this.isOccupied && window.game && window.game.player) {
        window.game.player.exitTank(audio);
      }
      audio.speak("Slug Out!");
      audio.playExplosion(1.5);
    }
  }
}

// ============================================================================
// ENEMIES: INFANTRY, SHIELD, TANK, HELICOPTER
// ============================================================================
class Enemy {
  constructor(x, y, type = 'INFANTRY') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.vx = 0;
    this.vy = 0;
    this.facing = -1;
    this.isAlive = true;
    this.flashTimer = 0;
    this.animTimer = 0;
    this.attackAnimTimer = 0;
    this.attackDidHit = false;
    this.hitAnimTimer = 0;

    // Wczytaj statystyki z globalnego ENEMY_TYPES (z pliku assets/enemies.json)
    const def = (typeof ENEMY_TYPES !== 'undefined' && ENEMY_TYPES.enemyTypes && ENEMY_TYPES.enemyTypes[type])
      ? ENEMY_TYPES.enemyTypes[type]
      : (typeof ENEMY_TYPES !== 'undefined' && ENEMY_TYPES.bosses && ENEMY_TYPES.bosses[type])
        ? ENEMY_TYPES.bosses[type]
        : null;

    if (def) {
      this.width = def.width;
      this.height = def.height;
      this.hp = def.hp;
      this.attackCooldown = def.attackCooldown + (def.type === 'INFANTRY' ? Math.random() * 1.2 : 0);
      this.speed = def.speed;
      this.baseY = def.baseY ? y : undefined;
      if (def.shieldHp !== undefined) this.shieldHp = def.shieldHp;
      this.isThrowing = false;
    } else {
      // Fallback na stare wartości jeśli enemies.json nie został wczytany
      if (type === 'INFANTRY') {
        this.width = 34;
        this.height = 58;
        this.hp = 3;
        this.attackCooldown = 0.6 + Math.random() * 1.2;
        this.isThrowing = false;
      } else if (type === 'SHIELD') {
        this.width = 38;
        this.height = 62;
        this.hp = 8;
        this.shieldHp = 4;
        this.attackCooldown = 1.0;
      } else if (type === 'TANK') {
        this.width = 142;
        this.height = 72;
        this.hp = 18;
        this.attackCooldown = 1.6;
      } else if (type === 'HELICOPTER') {
        this.width = 96;
        this.height = 52;
        this.hp = 12;
        this.attackCooldown = 1.4;
        this.baseY = y;
      } else if (type === 'HELICOPTER_ROCKET') {
        this.width = 96;
        this.height = 52;
        this.hp = 12;
        this.attackCooldown = 2.2;
        this.baseY = y;
      } else if (type === 'HELICOPTER_MINIGUN') {
        this.width = 96;
        this.height = 52;
        this.hp = 10;
        this.attackCooldown = 0.5;
        this.baseY = y;
      } else if (type === 'ARTILLERY') {
        this.width = 84;
        this.height = 42;
        this.hp = 14;
        this.attackCooldown = 2.0;
        this.baseY = y;
      }
    }
  }

  update(dt, player, platforms, bullets, particles, audio) {
    if (!this.isAlive) return;
    audio = audio || (typeof window !== 'undefined' && window.audio) || fallbackAudio;

    if (this.flashTimer > 0) this.flashTimer -= dt;
    if (this.attackAnimTimer > 0) this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    if (this.hitAnimTimer > 0) this.hitAnimTimer = Math.max(0, this.hitAnimTimer - dt);
    this.attackCooldown -= dt;
    this.animTimer += dt;
    if (this.type === 'HELICOPTER' || this.type === 'HELICOPTER_ROCKET' || this.type === 'HELICOPTER_MINIGUN') {
      // The sprite uses a tiny blade wobble for a pixel-art motion illusion,
      // not a full rotating rotor.
      this.rotorAngle = Math.sin(this.animTimer * 32) * 0.018;
    }

    // Face player
    this.facing = player.x < this.x ? -1 : 1;
    const distToPlayer = Math.abs(player.x - this.x);

    if (this.type === 'INFANTRY') {
      // Infantry patrols and shoots
      if (distToPlayer < 450 && distToPlayer > 120) {
        this.vx = this.facing * 70;
      } else {
        this.vx = 0;
      }

      if (this.attackCooldown <= 0 && distToPlayer < 500) {
        if (Math.random() < 0.4) {
          // Throw grenade
          this.isThrowing = true;
          this.attackCooldown = 2.0;
          setTimeout(() => {
            if (this.isAlive) {
              bullets.push(new Grenade(this.x, this.y - 10, this.facing * 280, -320, true, this.type));
              this.isThrowing = false;
            }
          }, 300);
        } else {
          // Fire rifle
          this.attackCooldown = 1.4;
          bullets.push(new Bullet(this.x + this.facing * 16, this.y - 2, this.facing * 450, 0, 1, 'PISTOL', true, this.type));
          audio.playPistol();
        }
      }

      this.applyPhysics(dt, platforms);

    } else if (this.type === 'SHIELD') {
      // The shield trooper closes distance, stops, then completes a full bash.
      if (this.attackAnimTimer > 0) {
        this.vx = 0;
        if (!this.attackDidHit && this.attackAnimTimer <= 0.28) {
          this.attackDidHit = true;
          const verticalDistance = Math.abs(player.y - this.y);
          if (distToPlayer <= 62 && verticalDistance < 58 && (player.x - this.x) * this.facing > 0) {
            player.takeDamage(1, particles, audio);
            audio.playKnife();
            for (let i = 0; i < 5; i++) {
              particles.push(new Particle(this.x + this.facing * 22, this.y - 5, this.facing * (50 + Math.random() * 80), (Math.random() - 0.5) * 90, '#cbd5e1', 0.22));
            }
          }
        }
      } else if (distToPlayer < 400 && distToPlayer > 62) {
        this.vx = this.facing * 45;
      } else {
        this.vx = 0;
      }

      if (this.attackAnimTimer <= 0 && this.attackCooldown <= 0 && distToPlayer <= 62) {
        this.attackCooldown = 1.45;
        this.attackAnimTimer = 0.56;
        this.attackDidHit = false;
      }

      this.applyPhysics(dt, platforms);

    } else if (this.type === 'TANK') {
      // Tank rolls forward slowly and fires massive artillery
      if (distToPlayer < 550 && distToPlayer > 180) {
        this.vx = this.facing * 40;
      } else {
        this.vx = 0;
      }

      if (this.attackCooldown <= 0 && distToPlayer < 650) {
        this.attackCooldown = 2.5;
        this.attackAnimTimer = 0.48;
        bullets.push(new Bullet(this.x + this.facing * 78, this.y - 16, this.facing * 400, 0, 2, 'TANK_SHELL', true, this.type));
        audio.playSlugCannon();
      }

      this.applyPhysics(dt, platforms);

    } else if (this.type === 'HELICOPTER') {
      // Helicopter hovers overhead and fires rockets
      this.x += (player.x + 100 * this.facing - this.x) * dt * 1.2;
      this.y = this.baseY + Math.sin(Date.now() * 0.003) * 20;

      if (this.attackCooldown <= 0 && distToPlayer < 600) {
        this.attackCooldown = 2.2;
        // Fire homing/downward rocket
        bullets.push(new Bullet(this.x, this.y + 12, this.facing * 260, 200, 2, 'ROCKET', true, this.type));
        audio.playRocket();
      }
    } else if (this.type === 'HELICOPTER_ROCKET' || this.type === 'HELICOPTER_MINIGUN') {
      // Helicopter hovers overhead and chases the player, or the tank when the player is aboard
      let targetX = player.x;
      let targetY = player.y;
      if (player.inTank && player.tankRef) {
        targetX = player.tankRef.x;
        targetY = player.tankRef.y;
      }
      const distToTarget = Math.hypot(targetX - this.x, targetY - this.y);
      this.x += (targetX + 120 * this.facing - this.x) * dt * 1.2;
      this.y = this.baseY + Math.sin(Date.now() * 0.003) * 20;

      if (this.attackCooldown <= 0 && distToTarget < 700) {
        if (this.type === 'HELICOPTER_ROCKET') {
          this.attackCooldown = 2.2;
          // Fire a rocket toward the player/tank
          bullets.push(new Bullet(this.x, this.y + 12, this.facing * 260, 180, 2, 'ROCKET', true, this.type));
          audio.playRocket();
        } else {
          this.attackCooldown = 0.5;
          // Rapid minigun fire - aim directly at the player/tank target
          const bx = this.x + this.facing * 12;
          const by = this.y - 2;
          const dx = targetX - bx;
          const dy = targetY - by;
          const dist = Math.hypot(dx, dy) || 1;
          const vx = (dx / dist) * 560;
          const vy = (dy / dist) * 560;
          bullets.push(new Bullet(bx, by, vx, vy, 1, 'PISTOL', true, this.type));
          audio.playMachineGun();
        }
      }
    } else if (this.type === 'ARTILLERY') {
      // Artillery stays in position and shells the player
      if (this.attackCooldown <= 0 && distToPlayer < 900) {
        this.attackCooldown = 2.5;
        // Arc a shell toward the player
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.hypot(dx, dy);
        const vx = (dx / dist) * 300;
        const vy = (dy / dist) * 160 - 260;
        bullets.push(new Bullet(this.x, this.y - 20, vx, vy, 2, 'TANK_SHELL', true, this.type));
        audio.playSlugCannon();
      }
      this.applyPhysics(dt, platforms);
    }
  }

  applyPhysics(dt, platforms) {
    this.vy += 1200 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    for (const plat of platforms) {
      if (
        this.x + this.width / 2 > plat.x &&
        this.x - this.width / 2 < plat.x + plat.w &&
        this.y + this.height / 2 >= plat.y &&
        this.y - this.height / 2 <= plat.y + 20 &&
        this.vy >= 0
      ) {
        this.y = plat.y - this.height / 2;
        this.vy = 0;
      }
    }

    if (this.y > 450) {
      this.y = 450;
      this.vy = 0;
    }
  }

  takeDamage(amount, particles, audio, bullet = null) {
    audio = audio || (typeof window !== 'undefined' && window.audio) || fallbackAudio;

    // Enemy tanks are only vulnerable to grenades and rocket launchers
    if (this.type === 'TANK' && bullet && bullet.type !== 'ROCKET') {
      return;
    }

    // Shield Soldier has breakable shield
    if (this.type === 'SHIELD' && this.shieldHp > 0 && bullet) {
      const hitFront = (bullet.vx > 0 && this.facing === -1) || (bullet.vx < 0 && this.facing === 1);
      if (hitFront) {
        // Shield takes damage instead of blocking
        this.shieldHp -= 1;
        this.flashTimer = 0.08;
        audio.playEnemyHit();
        if (this.shieldHp <= 0) {
          // Shield broken! Enemy becomes vulnerable
          this.shieldHp = 0;
          this.hp -= 1; // Shield break also deals damage
          particles.push(new FloatingText(this.x, this.y - 25, 'SHIELD BROKEN!', '#ef4444'));
          for (let i = 0; i < 6; i++) {
            particles.push(new Particle(this.x + this.facing * 12, this.y, -bullet.vx * 0.2, (Math.random() - 0.5) * 100, '#fbbf24', 0.2));
          }
        } else {
          // Shield still up, bullet deflected
          audio.playNoise(0.05, 0.4, 3000, 'highpass');
          for (let i = 0; i < 4; i++) {
            particles.push(new Particle(this.x + this.facing * 12, bullet.y, -bullet.vx * 0.2, (Math.random() - 0.5) * 100, '#fbbf24', 0.2));
          }
          return false;
        }
      }
    }

    // Shield Soldier blocks frontal bullets (unless explosive or piercing laser!) - only if shield is broken
    if (this.type === 'SHIELD' && bullet && !bullet.isExplosive && !bullet.isPiercing) {
      const hitFront = (bullet.vx > 0 && this.facing === -1) || (bullet.vx < 0 && this.facing === 1);
      if (hitFront) {
        // Ping off shield!
        audio.playNoise(0.05, 0.4, 3000, 'highpass');
        for (let i = 0; i < 4; i++) {
          particles.push(new Particle(this.x + this.facing * 12, bullet.y, -bullet.vx * 0.2, (Math.random() - 0.5) * 100, '#fbbf24', 0.2));
        }
        return false;
      }
    }

    this.hp -= amount;
    this.flashTimer = 0.08;
    if (this.type === 'TANK') this.hitAnimTimer = 0.42;
    audio.playEnemyHit();

    if (this.hp <= 0) {
      this.isAlive = false;
      if (this.type === 'TANK' || this.type === 'HELICOPTER' || this.type === 'HELICOPTER_ROCKET' || this.type === 'HELICOPTER_MINIGUN' || this.type === 'ARTILLERY') {
        audio.playExplosion(1.3);
        // Multi-stage explosion
        for (let i = 0; i < 4; i++) {
          particles.push(new ExplosionFX(this.x + (Math.random() - 0.5) * 40, this.y + (Math.random() - 0.5) * 30, 35));
        }
      } else {
        audio.playEnemyDeath();
        for (let i = 0; i < 10; i++) {
          particles.push(new Particle(this.x, this.y, (Math.random() - 0.5) * 150, (Math.random() - 0.5) * 150, '#ef4444', 0.4));
        }
      }
      return true;
    }
    return false;
  }
}

// ============================================================================
// BOSS: THE IRON BEHEMOTH
// ============================================================================
class Boss {
  constructor(x, y, def = null) {
    this.x = x;
    this.y = y;
    this.width = 320;
    this.height = 190;
    this.hp = 600;
    this.maxHp = 600;
    this.isAlive = true;
    this.flashTimer = 0;
    this.attackTimer = 3.0;
    this.phase = 1;
    this.active = false; // Activates when player enters boss arena
    this.moveDirection = 1; // 1 = right, -1 = left
    this.moveTimer = 0;
    this.specialAttackTimer = 0;
    this.attackAnimTimer = 0;
    this.attackAnimType = 'cannon';
    this.facing = -1;
    this.animTimer = 0;
    this.vx = 0;
    // Enraged mode — activates after 1 minute of boss fight
    this.enraged = false;
    this.enrageTimer = 0;
    this.enrageDelay = 60.0; // seconds before enraged

    // Nadpisz statystykami z enemyTypes.bosses (z pliku assets/enemies.json)
    if (def) {
      if (def.width) this.width = def.width;
      if (def.height) this.height = def.height;
      if (def.hp !== undefined) {
        this.hp = def.hp;
        this.maxHp = def.hp;
      }
      if (def.enrageDelay !== undefined) this.enrageDelay = def.enrageDelay;
    }
  }

  update(dt, player, bullets, particles, audio) {
    if (!this.active || !this.isAlive) return;
    audio = audio || (typeof window !== 'undefined' && window.audio) || fallbackAudio;

    // Enraged mode timer — activates after 1 minute of boss fight
    if (this.active && this.isAlive && !this.enraged) {
      this.enrageTimer += dt;
      if (this.enrageTimer >= this.enrageDelay) {
        this.enraged = true;
        this.enrageTimer = 0;
        if (typeof window !== 'undefined' && window.game) {
          window.game.screenShake = 20;
          if (window.audio) window.audio.playBossAlarm();
          window.audio.speak("WARNING! BOSS ENRAGED!");
        }
      }
    }

    if (this.flashTimer > 0) this.flashTimer -= dt;
    if (this.attackAnimTimer > 0) this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    this.attackTimer -= dt;
    this.moveTimer += dt;
    this.animTimer += dt;
    const previousX = this.x;
    this.facing = player.x < this.x ? -1 : 1;
    this.targetX = player.x;
    this.targetY = player.y;

    // Aggressive movement pattern - move towards player and back
    // Boss 1 flies on player's right (+400), boss 2 (enraged) on player's left (-400) — they attack from both sides and never overlap
    const sideOffset = this.enraged ? -400 : 400;
    const targetX = player.x + sideOffset;
    if (Math.abs(targetX - this.x) > 100) {
      this.x += (targetX - this.x) * 0.3 * dt;
    } else {
      // Oscillate back and forth when close
      this.x += Math.sin(Date.now() * 0.002) * 45 * dt;
    }

    this.vx = dt > 0 ? (this.x - previousX) / dt : 0;

    // Phase checks (3 phases); initialize the phase-three timer only once on entry.
    const previousPhase = this.phase;
    if (this.hp < this.maxHp * 0.35) {
      this.phase = 3; // Red Overdrive Frenzy
    } else if (this.hp < this.maxHp * 0.70) {
      this.phase = 2; // Armored Barrage
    } else {
      this.phase = 1;
    }
    if (this.phase === 3 && previousPhase < 3) this.specialAttackTimer = 2.5;

    // Faster attacks in higher phases
    if (this.attackTimer <= 0) {
      this.attackTimer = this.phase === 3 ? 0.7 : this.phase === 2 ? 1.0 : 1.5;
      this.performAttack(player, bullets, audio);
    }

    // Phase 3: Special frenzy attack every 3 seconds
    if (this.phase === 3 && this.specialAttackTimer <= 0) {
      this.specialAttackTimer = 3.0;
      this.performSpecialFrenzy(player, bullets, audio);
    } else if (this.phase === 3) {
      this.specialAttackTimer -= dt;
    }
  }

  performAttack(player, bullets, audio) {
    const attackType = Math.random();
    // Enraged mode — faster attacks, more rockets, bigger damage
    const enraged = this.enraged;
    const atkDmg = enraged ? 3 : 2;
    const enrageMult = enraged ? 0.6 : 1.0;

    if (attackType < 0.30) {
      // Dual Heavy Artillery Cannon
      this.attackAnimType = 'cannon';
      this.attackAnimTimer = 0.3 * enrageMult;
      audio.playSlugCannon();
      bullets.push(new Bullet(this.x - 160, this.y - 45, -600, 0, atkDmg, 'TANK_SHELL', true));
      bullets.push(new Bullet(this.x - 160, this.y - 20, -560, 30, atkDmg, 'TANK_SHELL', true));
      bullets.push(new Bullet(this.x - 160, this.y + 10, -520, -30, atkDmg, 'TANK_SHELL', true));
      if (this.phase >= 2) {
        bullets.push(new Bullet(this.x - 160, this.y + 40, -520, 50, atkDmg, 'TANK_SHELL', true));
      }

      // Screen shake for impact
      if (typeof window !== 'undefined' && window.game) window.game.screenShake = enraged ? 15 : 10;

    } else if (attackType < 0.60) {
      // Anti-Air Rocket Salvo
      this.attackAnimType = 'missile';
      this.attackAnimTimer = 0.5 * enrageMult;
      audio.playRocket();
      const count = (this.phase === 3 ? 4 : this.phase === 2 ? 3 : 2) + (enraged ? 2 : 0);
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          if (this.isAlive) {
            bullets.push(new Bullet(this.x - 80 + i * 25, this.y - 70, -340 - i * 40, -200 + i * 50, atkDmg, 'ROCKET', true));
          }
        }, i * 120);
      }

    } else {
      // Carpet Mortar Bombardment — fires rockets at the player
      this.attackAnimType = 'missile';
      this.attackAnimTimer = 0.5 * enrageMult;
      try {
        if (audio.playGrenadeThrow) audio.playGrenadeThrow();
        else audio.playExplosion(0.5);
      } catch (e) {}
      const count = (this.phase >= 2 ? 4 : this.phase === 1 ? 3 : 2) + (enraged ? 2 : 0);
      for (let i = 0; i < count; i++) {
        const sx = this.x - 100 + i * 45;
        const sy = this.y + 40;
        const dx = player.x - sx;
        const dy = player.y - sy;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = 300 + i * 50;
        bullets.push(new Bullet(sx, sy, (dx / dist) * speed, (dy / dist) * speed, atkDmg, 'ROCKET', true));
      }
    }
  }

  performSpecialFrenzy(player, bullets, audio) {
    // Phase 3: Rapid dual cannon + rocket barrage
    audio.playSlugCannon();
    audio.playRocket();

    // Rapid fire dual cannons
    for (let i = 0; i < 2; i++) {
      setTimeout(() => {
        if (this.isAlive) {
          bullets.push(new Bullet(this.x - 120 + i * 20, this.y - 30, -650 - i * 30, 0, 3, 'TANK_SHELL', true));
          bullets.push(new Bullet(this.x - 120 + i * 20, this.y + 30, -650 - i * 30, 30, 3, 'TANK_SHELL', true));
        }
      }, i * 150);
    }

    // Rocket barrage from above
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        if (this.isAlive) {
          bullets.push(new Bullet(this.x - 100 + i * 30, this.y - 80, -300 - i * 20, -150, 2, 'ROCKET', true));
        }
      }, i * 150);
    }

    // Screen shake for frenzy
    if (typeof window !== 'undefined' && window.game) window.game.screenShake = 15;
  }

  takeDamage(amount, particles, audio) {
    if (!this.isAlive) return false;
    audio = audio || (typeof window !== 'undefined' && window.audio) || fallbackAudio;
    this.hp -= amount;
    this.flashTimer = 0.06;
    audio.playEnemyHit();

    // Screen shake on hit
    if (typeof window !== 'undefined' && window.game) window.game.screenShake = 5;

    if (this.hp <= 0) {
      this.isAlive = false;
      this.hp = 0;
      audio.playExplosion(2.0);
      audio.speak("Mission Complete!");

      // Massive chain of victory explosions
      for (let i = 0; i < 24; i++) {
        setTimeout(() => {
          particles.push(new ExplosionFX(
            this.x + (Math.random() - 0.5) * 200,
            this.y + (Math.random() - 0.5) * 100,
            50 + Math.random() * 25
          ));
          audio.playExplosion(1.0);
        }, i * 100);
      }
      return true;
    }
    return false;
  }
}



// ============================================================================
// PRISONER OF WAR (POW)
// ============================================================================
class POW {
  constructor(x, y, rewardType = 'HMG') {
    this.x = x;
    this.y = y;
    this.rewardType = rewardType; // HMG, SHOTGUN, ROCKET, MEDAL, GRENADE
    this.isFreed = false;
    this.isDone = false;
    this.fleeTimer = 0;
    this.animTimer = Math.random() * 2;
    this.vy = 0;
    this.width = 36;
    this.height = 76;
    this.facing = 1;
  }

  snapToGround(platforms) {
    const feet = this.y + 30;
    let landing = null;
    for (const platform of platforms || []) {
      const overlaps = this.x + this.width / 2 > platform.x && this.x - this.width / 2 < platform.x + platform.w;
      if (overlaps && platform.y >= feet && (!landing || platform.y < landing.y)) landing = platform;
    }
    this.y = (landing ? landing.y : 450) - 30;
    this.vy = 0;
  }

  update(dt, platforms, pickups, audio) {
    this.animTimer = (this.animTimer || 0) + dt;
    const previousFeet = this.y + 30;
    this.vy = Math.min(900, this.vy + 1200 * dt);
    this.y += this.vy * dt;

    if (this.isFreed && !this.isDone) {
      this.fleeTimer += dt;
      // Start running after the release sequence and keep moving along the ground.
      if (this.fleeTimer > 1.0) {
        this.facing = -1;
        this.x -= 160 * dt;
        if (this.x < -100) this.isDone = true;
      }
    }

    const currentFeet = this.y + 30;
    if (this.vy >= 0) {
      for (const platform of platforms || []) {
        const overlaps = this.x + this.width / 2 > platform.x && this.x - this.width / 2 < platform.x + platform.w;
        if (overlaps && previousFeet <= platform.y && currentFeet >= platform.y) {
          this.y = platform.y - 30;
          this.vy = 0;
          break;
        }
      }
    }
  }

  free(pickups, audio) {
    if (this.isFreed) return;
    this.isFreed = true;
    this.facing = 1;
    audio = audio || (typeof window !== 'undefined' && window.audio) || fallbackAudio;
    audio.playPowSalute();

    // Drop supply item
    pickups.push(new Pickup(this.x + 20, this.y - 10, this.rewardType));
  }
}

// ============================================================================
// PICKUP / SUPPLY CRATE
// ============================================================================
class Pickup {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type; // HMG, SHOTGUN, ROCKET, MEDAL, GRENADE
    this.vy = -180;
    this.onGround = false;
  }

  update(dt, platforms) {
    if (!this.onGround) {
      this.vy += 800 * dt;
      this.y += this.vy * dt;
      for (const plat of platforms) {
        if (this.y >= plat.y && this.x >= plat.x && this.x <= plat.x + plat.w) {
          this.y = plat.y - 12;
          this.vy = 0;
          this.onGround = true;
        }
      }
      if (this.y > 450) {
        this.y = 450;
        this.vy = 0;
        this.onGround = true;
      }
    }
  }
}

// ============================================================================
// BULLETS & GRENADES
// ============================================================================
class Bullet {
  constructor(x, y, vx, vy, damage, type = 'PISTOL', isEnemy = false, source = null) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.damage = damage;
    this.type = type;
    this.isEnemy = isEnemy;
    // Enemy type that fired this bullet (shown on Game Over: "Zabił Cię: INFANTRY (PISTOL)")
    this.source = source;
    this.isAlive = true;
    this.radius = type === 'SHOTGUN' ? 14 : type === 'TANK_SHELL' ? 8 : 4;
    this.isExplosive = type === 'ROCKET' || type === 'TANK_SHELL';
    this.life = type === 'SHOTGUN' ? 0.35 : 2.5; // Shotgun fades fast
  }

  update(dt, platforms, particles, audio, game) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    if (this.life <= 0) this.isAlive = false;

    // Keep ordinary rockets smoky.
    if (this.type === 'ROCKET' && particles && Math.random() < 0.6) {
      const color = (Math.random() < 0.5 ? '#fb923c' : '#7c2d12');
      particles.push(new Particle(this.x, this.y, -this.vx * 0.1, -this.vy * 0.1, color, 0.32));
    }
  }
}

class Grenade {
  constructor(x, y, vx, vy, isEnemy = false, source = null) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.isEnemy = isEnemy;
    // Enemy type that threw this grenade (shown on Game Over)
    this.source = source;
    this.isAlive = true;
    this.rot = 0;
    this.bounces = 0;
    this.timer = 1.4; // Detonation timer
    this.type = 'GRENADE';
    this.damage = 8;
    this.isExplosive = true;
  }

  update(dt, platforms, particles, audio, game) {
    this.vy += 950 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rot += this.vx * 0.02;
    this.timer -= dt;

    // Bouncing on platforms
    if (platforms) {
      for (const plat of platforms) {
        if (
          this.x > plat.x && this.x < plat.x + plat.w &&
          this.y >= plat.y - 6 && this.y <= plat.y + 12 &&
          this.vy > 0
        ) {
          this.y = plat.y - 6;
          this.vy = -this.vy * 0.55;
          this.vx *= 0.7;
          this.bounces++;
        }
      }
    }

    if (this.y > 450) {
      this.y = 450;
      this.vy = -this.vy * 0.55;
      this.vx *= 0.7;
      this.bounces++;
    }

    if (this.timer <= 0) {
      this.explode(particles, audio, game);
    }
  }

  explode(particles, audio, game) {
    if (!this.isAlive) return;
    this.isAlive = false;
    audio = audio || (typeof window !== 'undefined' && window.audio) || fallbackAudio;
    audio.playExplosion(1.3);
    if (particles) {
      particles.push(new ExplosionFX(this.x, this.y, 45));
    }

    if (game) {
      game.screenShake = 8;

      if (this.isEnemy) {
        // Damage player if in blast radius
        const pDist = Math.hypot(game.player.x - this.x, game.player.y - this.y);
        if (pDist < 55) {
          // Record who/what killed the player for the Game Over summary
          game.player.lastKiller = this.source ? `${this.source} (GRANAT)` : 'GRANAT';
          game.player.takeDamage(1, particles, audio);
        }
      } else {
        // Damage enemies in blast radius
        for (const enemy of game.enemies) {
          if (!enemy.isAlive) continue;
          const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
          if (dist < 70) {
            const killed = enemy.takeDamage(this.damage, particles, audio);
            if (killed) {
              const pts = (enemy.type === 'TANK' ? 800 : enemy.type === 'HELICOPTER' ? 600 : 200);
              game.player.score += pts;
              if (particles) {
                particles.push(new FloatingText(enemy.x, enemy.y - 25, `+${pts}`, '#facc15'));
              }
              if (game.battleGates) {
                for (const gate of game.battleGates) {
                  if (gate.active && !gate.isCleared) gate.recordKill();
                }
              }
            }
          }
        }


        if (game.boss && game.boss.active && game.boss.isAlive) {
          const bDist = Math.hypot(game.boss.x - this.x, game.boss.y - this.y);
          if (bDist < 130) {
            const killed = game.boss.takeDamage(8, particles, audio);
            if (killed) game.player.score += 10000;
          }
        }
      }
    }
  }
}

// ============================================================================
// FX & PARTICLES
// ============================================================================
class ExplosionFX {
  constructor(x, y, radius = 30, variant = 'DEFAULT', maxDuration = 0.35) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.variant = variant;
    this.timer = 0;
    this.maxDuration = maxDuration;
    this.isAlive = true;
  }

  update(dt) {
    this.timer += dt;
    if (this.timer >= this.maxDuration) {
      this.isAlive = false;
    }
  }
}

class Particle {
  constructor(x, y, vx, vy, color, duration = 0.4) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.duration = duration;
    this.timer = 0;
    this.isAlive = true;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.timer += dt;
    if (this.timer >= this.duration) {
      this.isAlive = false;
    }
  }

  draw(ctx) {
    ctx.fillStyle = this.color;
    ctx.fillRect(Math.floor(this.x), Math.floor(this.y), 3, 3);
  }
}

class Casing {
  constructor(x, y, vx, vy) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.isAlive = true;
    this.timer = 0;
  }

  update(dt) {
    this.vy += 900 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.timer += dt;

    if (this.y > 450) {
      this.y = 450;
      this.vy = -this.vy * 0.4;
      this.vx *= 0.5;
    }

    if (this.timer > 1.2) this.isAlive = false;
  }

  draw(ctx) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(Math.floor(this.x), Math.floor(this.y), 4, 2);
  }
}

// ============================================================================
// BATTLE GATE (Lockdown Combat Arenas for 5-Minute Level Flow)
// ============================================================================
class BattleGate {
  constructor(x, width = 800, name = "LOCKDOWN", requiredKills = 8) {
    this.x = x;
    this.triggerX = x - 500; // Większy dystans - gracz widzi wrogów wcześniej
    this.barrierX = x + width;
    this.width = width;
    this.name = name;
    // Keep each lockdown brisk: 4–6 opponents total, scaled to the original arena size.
    this.requiredKills = Math.max(4, Math.min(6, Math.ceil(requiredKills * 0.4)));
    this.kills = 0;
    this.active = false;
    this.isCleared = false;
    this.clearBannerTimer = 0;
    this.spawnedCount = 0;
    this.spawnTimer = 0;
    this.spawnInterval = 0.9;
    this.bannerShown = false;
  }

  update(dt, player, game, audio) {
    if (this.isCleared) {
      if (this.clearBannerTimer > 0) this.clearBannerTimer -= dt;
      return;
    }

    // Trigger lockdown when player approaches (wczesniej - triggerX = x - 500)
    if (!this.active && player.x >= this.triggerX) {
      this.active = true;
      if (audio) {
        try {
          audio.playBossAlarm();
          audio.speak(this.name + "! BATTLE START!");
        } catch (e) {}
      }
    }

    if (this.active) {
      // Spawnuj wrogów stopniowo, nie wszystkie naraz
      if (this.spawnedCount < this.requiredKills) {
        this.spawnTimer += dt;
        if (this.spawnTimer >= this.spawnInterval) {
          this.spawnTimer = 0;
          this.spawnReinforcement(game);
          if (audio) {
            try {
              audio.speak("ENEMY INCOMING!");
            } catch (e) {}
          }
        }
      }

      // Check if arena is cleared — tylko gdy nie ma żywych wrogów w arenie
      if (this.kills >= this.requiredKills) {
        const aliveEnemiesInArena = game.enemies.some(e => 
          e.isAlive && e.x >= this.x - 100 && e.x <= this.barrierX + 100
        );
        if (!aliveEnemiesInArena) {
          this.isCleared = true;
          this.active = false;
          this.clearBannerTimer = 3.5;
          this.bannerShown = false;
          if (audio) {
            try {
              audio.speak("OK! AREA SECURED!");
            } catch (e) {}
          }
        }
      }
    }
  }

  recordKill() {
    if (this.active && !this.isCleared) {
      this.kills++;
    }
  }

  spawnReinforcement(game) {
    if (!game) return;
    this.spawnedCount++;
    const isFinalHeavy = this.spawnedCount === this.requiredKills && this.requiredKills >= 5;
    const type = isFinalHeavy ? 'INFANTRY' : Math.random() < 0.18 ? 'SHIELD' : 'INFANTRY';
    const slot = this.spawnedCount - 1;
    const spacing = this.width / Math.max(1, this.requiredKills);
    const spawnX = this.x + 45 + spacing * slot + (Math.random() - 0.5) * 24;
    game.spawnEnemy(spawnX, 440, type);
  }
}

// ============================================================================
// FLOATING TEXT (Arcade Damage Numbers & Score Pops)
// ============================================================================
class FloatingText {
  constructor(x, y, text, color = '#ffcc00', maxLife = 0.85) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = maxLife;
    this.maxLife = maxLife;
    this.vy = -45;
    this.isAlive = true;
  }

  update(dt) {
    this.life -= dt;
    this.y += this.vy * dt;
    if (this.life <= 0) this.isAlive = false;
  }

  draw(ctx) {
    if (typeof Sprites !== 'undefined' && Sprites.drawFloatingText) {
      Sprites.drawFloatingText(ctx, this);
    }
  }
}

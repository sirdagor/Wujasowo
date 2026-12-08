/**
 * METAL SLUG SPRITE & GRAPHICS ENGINE
 * Renders authentic transparent pixel-art sprites extracted from character sheets
 */

// Safe roundRect polyfill
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    if (typeof r === 'undefined') r = 4;
    if (typeof r === 'number') r = { tl: r, tr: r, br: r, bl: r };
    this.beginPath();
    this.moveTo(x + r.tl, y);
    this.lineTo(x + w - r.tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r.tr);
    this.lineTo(x + w, y + h - r.br);
    this.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
    this.lineTo(x + r.bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r.bl);
    this.lineTo(x, y + r.tl);
    this.quadraticCurveTo(x, y, x + r.tl, y);
    this.closePath();
    return this;
  };
}

// Global Sprite Asset Manager
const SpriteSheet = {
  images: {},

  async load() {
    // Try to load unified sprite manifest from window.SPRITE_MANIFEST (file:// mode),
    // fall back to fetch (HTTP mode), then hardcoded asset map below.
    let manifestAssets = null;
    try {
      if (typeof window !== 'undefined' && window.SPRITE_MANIFEST) {
        const m = window.SPRITE_MANIFEST;
        manifestAssets = {};
        for (const [key, info] of Object.entries(m.sprites || {})) {
          manifestAssets[key] = info.path.replace(/\\/g, '/');
        }
        // Zawsze dodaj backgroundy (nie są w manifeście sprite'ów, ale są potrzebne do renderowania tła)
        const bgAssets = {
          background_savanna: 'assets/backgrounds/background_savanna.jpg',
          background_tropical_beach: 'assets/backgrounds/background_tropical_beach.jpg',
          background_pirate_cove: 'assets/backgrounds/background_pirate_cove.jpg',
          background_jungle_village: 'assets/backgrounds/background_jungle_village.jpg',
          background_jungle_ruins: 'assets/backgrounds/background_jungle_ruins.jpg',
          background_jungle_temple: 'assets/backgrounds/background_jungle_temple.jpg',
        };
        for (const [key, src] of Object.entries(bgAssets)) {
          if (!(key in manifestAssets)) manifestAssets[key] = src;
        }
        console.log('SpriteSheet: loaded manifest from window.SPRITE_MANIFEST with', Object.keys(manifestAssets).length, 'entries');
      } else {
        const resp = await fetch('assets/sprites/manifest.json');
        if (resp.ok) {
          const m = await resp.json();
          manifestAssets = {};
          for (const [key, info] of Object.entries(m.sprites || {})) {
            manifestAssets[key] = info.path.replace(/\\/g, '/');
          }
          console.log('SpriteSheet: loaded manifest with', Object.keys(manifestAssets).length, 'entries');
        } else {
          throw new Error('manifest not ok');
        }
      }
    } catch (e) {
      console.warn('SpriteSheet: manifest load failed, using hardcoded paths:', e);
    }

    const assets = manifestAssets || {
      // Full-scene parallax plates (HUD in the source art is covered by the live HUD panel)
      background_savanna: 'assets/backgrounds/background_savanna.jpg',
      background_tropical_beach: 'assets/backgrounds/background_tropical_beach.jpg',
      background_pirate_cove: 'assets/backgrounds/background_pirate_cove.jpg',
      background_jungle_village: 'assets/backgrounds/background_jungle_village.jpg',
      background_jungle_ruins: 'assets/backgrounds/background_jungle_ruins.jpg',
      background_jungle_temple: 'assets/backgrounds/background_jungle_temple.jpg',

      // Portraits
      portrait_badziejek: 'assets/portraits/badziejek.png',
      portrait_alsoomese: 'assets/portraits/alsoomese.png',
      portrait_marewik: 'assets/portraits/marewik.png',

      // Blazejek (Badziejek) animation frames
      badziejek_idle: 'assets/sprites/badziejek_idle1.png',
      badziejek_idle1: 'assets/sprites/badziejek_idle1.png',
      badziejek_idle2: 'assets/sprites/badziejek_idle2.png',
      badziejek_idle3: 'assets/sprites/badziejek_idle3.png',
      badziejek_idle4: 'assets/sprites/badziejek_idle4.png',
      badziejek_idle5: 'assets/sprites/badziejek_idle5.png',
      badziejek_idle6: 'assets/sprites/badziejek_idle6.png',
      badziejek_run1: 'assets/sprites/badziejek_run1.png',
      badziejek_run2: 'assets/sprites/badziejek_run2.png',
      badziejek_run3: 'assets/sprites/badziejek_run3.png',
      badziejek_run4: 'assets/sprites/badziejek_run4.png',
      badziejek_run5: 'assets/sprites/badziejek_run5.png',
      badziejek_run6: 'assets/sprites/badziejek_run6.png',
      badziejek_run7: 'assets/sprites/badziejek_run7.png',
      badziejek_run8: 'assets/sprites/badziejek_run8.png',
      badziejek_run9: 'assets/sprites/badziejek_run9.png',
      badziejek_run10: 'assets/sprites/badziejek_run10.png',
      badziejek_run11: 'assets/sprites/badziejek_run11.png',
      badziejek_run12: 'assets/sprites/badziejek_run12.png',
      badziejek_run13: 'assets/sprites/badziejek_run13.png',
      badziejek_run14: 'assets/sprites/badziejek_run14.png',
      badziejek_run15: 'assets/sprites/badziejek_run15.png',
      badziejek_run16: 'assets/sprites/badziejek_run16.png',
      badziejek_run17: 'assets/sprites/badziejek_run17.png',
      badziejek_run18: 'assets/sprites/badziejek_run18.png',
      badziejek_jump1: 'assets/sprites/badziejek_jump1.png',
      badziejek_jump2: 'assets/sprites/badziejek_jump2.png',
      badziejek_jump3: 'assets/sprites/badziejek_jump3.png',
      badziejek_shoot1: 'assets/sprites/badziejek_shoot1.png',
      badziejek_shoot2: 'assets/sprites/badziejek_shoot2.png',
      badziejek_shoot3: 'assets/sprites/badziejek_shoot3.png',
      badziejek_shoot4: 'assets/sprites/badziejek_shoot4.png',
      badziejek_crouch1: 'assets/sprites/badziejek_crouch1.png',
      badziejek_crouch2: 'assets/sprites/badziejek_crouch2.png',
      badziejek_crouch3: 'assets/sprites/badziejek_crouch3.png',

      // Alomese (Alsoomese) animation frames
      alsoomese_idle: 'assets/sprites/alsoomese_idle1.png',
      alsoomese_idle1: 'assets/sprites/alsoomese_idle1.png',
      alsoomese_idle2: 'assets/sprites/alsoomese_idle2.png',
      alsoomese_idle3: 'assets/sprites/alsoomese_idle3.png',
      alsoomese_idle4: 'assets/sprites/alsoomese_idle4.png',
      alsoomese_idle5: 'assets/sprites/alsoomese_idle5.png',
      alsoomese_run1: 'assets/sprites/alsoomese_run1.png',
      alsoomese_run2: 'assets/sprites/alsoomese_run2.png',
      alsoomese_run3: 'assets/sprites/alsoomese_run3.png',
      alsoomese_run4: 'assets/sprites/alsoomese_run4.png',
      alsoomese_run5: 'assets/sprites/alsoomese_run5.png',
      alsoomese_run6: 'assets/sprites/alsoomese_run6.png',
      alsoomese_run7: 'assets/sprites/alsoomese_run7.png',
      alsoomese_run8: 'assets/sprites/alsoomese_run8.png',
      alsoomese_run9: 'assets/sprites/alsoomese_run9.png',
      alsoomese_jump1: 'assets/sprites/alsoomese_jump1.png',
      alsoomese_jump2: 'assets/sprites/alsoomese_jump2.png',
      alsoomese_jump3: 'assets/sprites/alsoomese_jump3.png',
      alsoomese_shoot1: 'assets/sprites/alsoomese_shoot1.png',
      alsoomese_shoot2: 'assets/sprites/alsoomese_shoot2.png',
      alsoomese_shoot3: 'assets/sprites/alsoomese_shoot3.png',
      alsoomese_shoot4: 'assets/sprites/alsoomese_shoot4.png',
      alsoomese_shoot5: 'assets/sprites/alsoomese_shoot5.png',
      alsoomese_shoot6: 'assets/sprites/alsoomese_shoot6.png',
      alsoomese_shoot7: 'assets/sprites/alsoomese_shoot7.png',
      alsoomese_shoot8: 'assets/sprites/alsoomese_shoot8.png',
      alsoomese_shoot9: 'assets/sprites/alsoomese_shoot9.png',
      alsoomese_crouch1: 'assets/sprites/alsoomese_crouch1.png',
      alsoomese_crouch2: 'assets/sprites/alsoomese_crouch2.png',
      alsoomese_crouch3: 'assets/sprites/alsoomese_crouch3.png',
      alsoomese_crouch4: 'assets/sprites/alsoomese_crouch4.png',
      // Marewik Full Animation Frames
      marewik_idle: 'assets/sprites/marewik_idle.png',
      marewik_idle1: 'assets/sprites/marewik_idle1.png',
      marewik_idle2: 'assets/sprites/marewik_idle2.png',
      marewik_idle3: 'assets/sprites/marewik_idle3.png',
      marewik_idle4: 'assets/sprites/marewik_idle4.png',
      marewik_idle5: 'assets/sprites/marewik_idle5.png',
      marewik_run1: 'assets/sprites/marewik_run1.png',
      marewik_run2: 'assets/sprites/marewik_run2.png',
      marewik_run3: 'assets/sprites/marewik_run3.png',
      marewik_run4: 'assets/sprites/marewik_run4.png',
      marewik_run5: 'assets/sprites/marewik_run5.png',
      marewik_jump: 'assets/sprites/marewik_jump.png',
      marewik_jump1: 'assets/sprites/marewik_jump1.png',
      marewik_jump2: 'assets/sprites/marewik_jump2.png',
      marewik_jump3: 'assets/sprites/marewik_jump3.png',
      marewik_jump4: 'assets/sprites/marewik_jump4.png',
      marewik_shoot: 'assets/sprites/marewik_shoot.png',
      marewik_shoot1: 'assets/sprites/marewik_shoot1.png',
      marewik_shoot2: 'assets/sprites/marewik_shoot2.png',
      marewik_shoot3: 'assets/sprites/marewik_shoot3.png',
      marewik_shoot4: 'assets/sprites/marewik_shoot4.png',
      marewik_shoot5: 'assets/sprites/marewik_shoot5.png',
      marewik_crouch: 'assets/sprites/marewik_crouch.png',
      marewik_crouch1: 'assets/sprites/marewik_crouch1.png',
      marewik_crouch2: 'assets/sprites/marewik_crouch2.png',
      marewik_crouch3: 'assets/sprites/marewik_crouch3.png',
      marewik_crouch4: 'assets/sprites/marewik_crouch4.png',
      marewik_crouch_shoot1: 'assets/sprites/marewik_crouch_shoot1.png',
      marewik_crouch_shoot2: 'assets/sprites/marewik_crouch_shoot2.png',
      marewik_crouch_shoot3: 'assets/sprites/marewik_crouch_shoot3.png',

      // Explosions & Marewik Green Plasma FX
      marewik_muzzle1: 'assets/sprites/marewik_muzzle1.png',
      marewik_muzzle2: 'assets/sprites/marewik_muzzle2.png',
      marewik_ring: 'assets/sprites/marewik_ring.png',
      marewik_explosion1: 'assets/sprites/marewik_explosion1.png',
      marewik_explosion2: 'assets/sprites/marewik_explosion2.png',
      marewik_explosion3: 'assets/sprites/marewik_explosion3.png',

      // Projectiles
      bullet_marewik: 'assets/sprites/bullet_marewik.png',
      bullet_marewik_heavy: 'assets/sprites/bullet_marewik_heavy.png',

      // Items without a local PNG use the procedural renderer below.
      enemy_soldier_idle_1: 'assets/sprites/enemy_soldier_idle_1.png',
      enemy_soldier_idle_2: 'assets/sprites/enemy_soldier_idle_2.png',
      enemy_soldier_idle_3: 'assets/sprites/enemy_soldier_idle_3.png',
      enemy_soldier_idle_4: 'assets/sprites/enemy_soldier_idle_4.png',
      enemy_soldier_idle_5: 'assets/sprites/enemy_soldier_idle_5.png',
      enemy_soldier_idle_6: 'assets/sprites/enemy_soldier_idle_6.png',
      enemy_soldier_idle_7: 'assets/sprites/enemy_soldier_idle_7.png',
      enemy_soldier_walk_1: 'assets/sprites/enemy_soldier_walk_1.png',
      enemy_soldier_walk_2: 'assets/sprites/enemy_soldier_walk_2.png',
      enemy_soldier_walk_3: 'assets/sprites/enemy_soldier_walk_3.png',
      enemy_soldier_walk_4: 'assets/sprites/enemy_soldier_walk_4.png',
      enemy_soldier_walk_5: 'assets/sprites/enemy_soldier_walk_5.png',
      enemy_soldier_shoot_1: 'assets/sprites/enemy_soldier_shoot_1.png',
      enemy_soldier_shoot_2: 'assets/sprites/enemy_soldier_shoot_2.png',
      enemy_soldier_shoot_3: 'assets/sprites/enemy_soldier_shoot_3.png',
      enemy_soldier_grenade_1: 'assets/sprites/enemy_soldier_grenade_1.png',
      enemy_soldier_grenade_2: 'assets/sprites/enemy_soldier_grenade_2.png',
      enemy_soldier_grenade_3: 'assets/sprites/enemy_soldier_grenade_3.png',
      enemy_soldier_grenade_4: 'assets/sprites/enemy_soldier_grenade_4.png',
      enemy_soldier_grenade_5: 'assets/sprites/enemy_soldier_grenade_5.png',
      enemy_soldier_death_1: 'assets/sprites/enemy_soldier_death_1.png',
      enemy_soldier_death_2: 'assets/sprites/enemy_soldier_death_2.png',
      enemy_soldier_death_3: 'assets/sprites/enemy_soldier_death_3.png',
      enemy_soldier_hit_1: 'assets/sprites/enemy_soldier_hit_1.png',
      enemy_soldier_hit_2: 'assets/sprites/enemy_soldier_hit_2.png',
      enemy_soldier_hit_3: 'assets/sprites/enemy_soldier_hit_3.png',
      grenade_idle_1: 'assets/sprites/grenade_idle_1.png',
      grenade_throw_1: 'assets/sprites/grenade_throw_1.png',
      grenade_throw_2: 'assets/sprites/grenade_throw_2.png',
      grenade_explode_1: 'assets/sprites/grenade_explode_1.png',
      grenade_explode_ground: 'assets/sprites/grenade_explode_ground.png',
      // Item pickups — reuse grenade_idle_1 as placeholder for missing assets
      item_medal: 'assets/sprites/grenade_idle_1.png',
      item_bomb: 'assets/sprites/grenade_idle_1.png',
      item_heart: 'assets/sprites/grenade_idle_1.png',
      item_medkit: 'assets/sprites/grenade_idle_1.png',
      enemy_shield_idle_1: 'assets/sprites/enemy_shield_idle_1.png',
      enemy_shield_idle_2: 'assets/sprites/enemy_shield_idle_2.png',
      enemy_shield_idle_3: 'assets/sprites/enemy_shield_idle_3.png',
      enemy_shield_idle_4: 'assets/sprites/enemy_shield_idle_4.png',
      enemy_shield_idle_5: 'assets/sprites/enemy_shield_idle_5.png',
      enemy_shield_idle_6: 'assets/sprites/enemy_shield_idle_6.png',
      enemy_shield_idle_7: 'assets/sprites/enemy_shield_idle_7.png',
      enemy_shield_walk_1: 'assets/sprites/enemy_shield_walk_1.png',
      enemy_shield_walk_2: 'assets/sprites/enemy_shield_walk_2.png',
      enemy_shield_walk_3: 'assets/sprites/enemy_shield_walk_3.png',
      enemy_shield_walk_4: 'assets/sprites/enemy_shield_walk_4.png',
      enemy_shield_walk_5: 'assets/sprites/enemy_shield_walk_5.png',
      enemy_shield_bash_1: 'assets/sprites/enemy_shield_bash_1.png',
      enemy_shield_bash_2: 'assets/sprites/enemy_shield_bash_2.png',
      enemy_shield_bash_3: 'assets/sprites/enemy_shield_bash_3.png',
      enemy_shield_bash_4: 'assets/sprites/enemy_shield_bash_4.png',
      enemy_shield_baton_1: 'assets/sprites/enemy_shield_baton_1.png',
      enemy_shield_baton_2: 'assets/sprites/enemy_shield_baton_2.png',
      enemy_shield_baton_3: 'assets/sprites/enemy_shield_baton_3.png',
      enemy_shield_baton_4: 'assets/sprites/enemy_shield_baton_4.png',
      enemy_shield_baton_5: 'assets/sprites/enemy_shield_baton_5.png',
      enemy_shield_hit_1: 'assets/sprites/enemy_shield_hit_1.png',
      enemy_shield_hit_2: 'assets/sprites/enemy_shield_hit_2.png',
      enemy_shield_death_1: 'assets/sprites/enemy_shield_death_1.png',
      enemy_shield_death_2: 'assets/sprites/enemy_shield_death_2.png',
      enemy_shield_death_3: 'assets/sprites/enemy_shield_death_3.png',
      enemy_shield_death_4: 'assets/sprites/enemy_shield_death_4.png',
      enemy_shield_death_5: 'assets/sprites/enemy_shield_death_5.png',
      enemy_tank_idle_1: 'assets/sprites/enemy_tank_idle_1.png',
      enemy_tank_idle_2: 'assets/sprites/enemy_tank_idle_2.png',
      enemy_tank_idle_3: 'assets/sprites/enemy_tank_idle_3.png',
      enemy_tank_idle_4: 'assets/sprites/enemy_tank_idle_4.png',
      enemy_tank_attack1_1: 'assets/sprites/enemy_tank_attack1_1.png',
      enemy_tank_attack1_2: 'assets/sprites/enemy_tank_attack1_2.png',
      enemy_tank_attack1_3: 'assets/sprites/enemy_tank_attack1_3.png',
      enemy_tank_attack2_1: 'assets/sprites/enemy_tank_attack2_1.png',
      enemy_tank_attack2_2: 'assets/sprites/enemy_tank_attack2_2.png',
      enemy_tank_attack2_3: 'assets/sprites/enemy_tank_attack2_3.png',
      enemy_tank_hit_1: 'assets/sprites/enemy_tank_hit_1.png',
      enemy_tank_hit_2: 'assets/sprites/enemy_tank_hit_2.png',
      enemy_tank_hit_3: 'assets/sprites/enemy_tank_hit_3.png',
      enemy_tank_hit_4: 'assets/sprites/enemy_tank_hit_4.png',
      enemy_tank_death_1: 'assets/sprites/enemy_tank_death_1.png',
      enemy_tank_death_2: 'assets/sprites/enemy_tank_death_2.png',
      enemy_tank_death_3: 'assets/sprites/enemy_tank_death_3.png',
      enemy_tank_death_4: 'assets/sprites/enemy_tank_death_4.png',
      enemy_tank_sheet: 'assets/sprites/enemy_tank_sheet.png',
      player_tank_idle_1: 'assets/sprites/player_tank_idle_1.png',
      player_tank_idle_2: 'assets/sprites/player_tank_idle_2.png',
      player_tank_idle_3: 'assets/sprites/player_tank_idle_3.png',
      player_tank_move_1: 'assets/sprites/player_tank_move_1.png',
      player_tank_move_2: 'assets/sprites/player_tank_move_2.png',
      player_tank_move_3: 'assets/sprites/player_tank_move_3.png',
      player_tank_fire_1: 'assets/sprites/player_tank_fire_1.png',
      player_tank_fire_2: 'assets/sprites/player_tank_fire_2.png',
      player_tank_fire_3: 'assets/sprites/player_tank_fire_3.png',
      player_tank_mg_1: 'assets/sprites/player_tank_mg_1.png',
      player_tank_mg_2: 'assets/sprites/player_tank_mg_2.png',
      player_tank_mg_3: 'assets/sprites/player_tank_mg_3.png',
      player_tank_mg_4: 'assets/sprites/player_tank_mg_4.png',
      player_tank_mg_5: 'assets/sprites/player_tank_mg_5.png',
      projectile_rocket: 'assets/sprites/projectile_rocket.png',
      player_tank_hit_1: 'assets/sprites/player_tank_hit_1.png',
      player_tank_hit_2: 'assets/sprites/player_tank_hit_2.png',
      player_tank_hit_3: 'assets/sprites/player_tank_hit_3.png',
      player_tank_hit_4: 'assets/sprites/player_tank_hit_4.png',
      player_tank_destroyed: 'assets/sprites/player_tank_destroyed.png',
      prisoner_idle_1: 'assets/sprites/prisoner_idle_1.png',
      prisoner_idle_2: 'assets/sprites/prisoner_idle_2.png',
      prisoner_idle_3: 'assets/sprites/prisoner_idle_3.png',
      prisoner_idle_4: 'assets/sprites/prisoner_idle_4.png',
      prisoner_idle_5: 'assets/sprites/prisoner_idle_5.png',
      prisoner_walk_1: 'assets/sprites/prisoner_walk_1.png',
      prisoner_walk_2: 'assets/sprites/prisoner_walk_2.png',
      prisoner_walk_3: 'assets/sprites/prisoner_walk_3.png',
      prisoner_walk_4: 'assets/sprites/prisoner_walk_4.png',
      prisoner_walk_5: 'assets/sprites/prisoner_walk_5.png',
      prisoner_walk_6: 'assets/sprites/prisoner_walk_6.png',
      prisoner_walk_7: 'assets/sprites/prisoner_walk_7.png',
      prisoner_walk_8: 'assets/sprites/prisoner_walk_8.png',
      prisoner_release_1: 'assets/sprites/prisoner_release_1.png',
      prisoner_release_2: 'assets/sprites/prisoner_release_2.png',
      prisoner_release_3: 'assets/sprites/prisoner_release_3.png',
      prisoner_release_4: 'assets/sprites/prisoner_release_4.png',
      prisoner_release_5: 'assets/sprites/prisoner_release_5.png',

      // Helicopter sprites (extracted from helicopter.webp)
      helicopter_hover1:  'assets/sprites/helicopter_hover1.png',
      helicopter_hover2:  'assets/sprites/helicopter_hover2.png',
      helicopter_hover3:  'assets/sprites/helicopter_hover3.png',
      helicopter_hover4:  'assets/sprites/helicopter_hover4.png',
      helicopter_hover5:  'assets/sprites/helicopter_hover5.png',
      helicopter_hover6:  'assets/sprites/helicopter_hover6.png',
      helicopter_hover7:  'assets/sprites/helicopter_hover7.png',
      helicopter_hover8:  'assets/sprites/helicopter_hover8.png',
      helicopter_strafing_left1:  'assets/sprites/helicopter_strafing_left1.png',
      helicopter_strafing_left2:  'assets/sprites/helicopter_strafing_left2.png',
      helicopter_strafing_left3:  'assets/sprites/helicopter_strafing_left3.png',
      helicopter_strafing_left4:  'assets/sprites/helicopter_strafing_left4.png',
      helicopter_strafing_left5:  'assets/sprites/helicopter_strafing_left5.png',
      helicopter_strafing_left6:  'assets/sprites/helicopter_strafing_left6.png',
      helicopter_strafing_right1: 'assets/sprites/helicopter_strafing_right1.png',
      helicopter_strafing_right2: 'assets/sprites/helicopter_strafing_right2.png',
      helicopter_strafing_right3: 'assets/sprites/helicopter_strafing_right3.png',
      helicopter_strafing_right4: 'assets/sprites/helicopter_strafing_right4.png',
      helicopter_ascending1:  'assets/sprites/helicopter_ascending1.png',
      helicopter_ascending2:  'assets/sprites/helicopter_ascending2.png',
      helicopter_ascending3:  'assets/sprites/helicopter_ascending3.png',
      helicopter_ascending4:  'assets/sprites/helicopter_ascending4.png',
      helicopter_ascending5:  'assets/sprites/helicopter_ascending5.png',
      helicopter_descending1: 'assets/sprites/helicopter_descending1.png',
      helicopter_descending2: 'assets/sprites/helicopter_descending2.png',
      helicopter_descending3: 'assets/sprites/helicopter_descending3.png',
      helicopter_descending4: 'assets/sprites/helicopter_descending4.png',
      helicopter_descending5: 'assets/sprites/helicopter_descending5.png',
      helicopter_minigun_fire1: 'assets/sprites/helicopter_minigun_fire1.png',
      helicopter_minigun_fire2: 'assets/sprites/helicopter_minigun_fire2.png',
      helicopter_minigun_fire3: 'assets/sprites/helicopter_minigun_fire3.png',
      helicopter_rocket_fire1:  'assets/sprites/helicopter_rocket_fire1.png',
      helicopter_rocket_fire2:  'assets/sprites/helicopter_rocket_fire2.png',
      helicopter_rocket_fire3:  'assets/sprites/helicopter_rocket_fire3.png',
      helicopter_damage1:     'assets/sprites/helicopter_impact_effects_1.png',
      helicopter_damage2:     'assets/sprites/helicopter_impact_effects_2.png',
      helicopter_damage3:     'assets/sprites/helicopter_impact_effects_3.png',
      helicopter_damage4:     'assets/sprites/helicopter_impact_effects_4.png',
      helicopter_damage5:     'assets/sprites/helicopter_impact_effects_5.png',
      helicopter_damage6:     'assets/sprites/helicopter_impact_effects_6.png',

      // Havoc attack helicopter sprite sheet (single sheet with all animation rows)
      havoc_sheet: 'assets/sprites/havoc_sheet.png',

      // Havoc cannon fire attack frames (extracted from sheet)
      havoc_cannon1: 'assets/sprites/havoc_frames/havoc_cannon_1.png',
      havoc_cannon2: 'assets/sprites/havoc_frames/havoc_cannon_2.png',
      havoc_cannon3: 'assets/sprites/havoc_frames/havoc_cannon_3.png',
      havoc_cannon4: 'assets/sprites/havoc_frames/havoc_cannon_4.png',
      havoc_cannon5: 'assets/sprites/havoc_frames/havoc_cannon_5.png',
      havoc_cannon6: 'assets/sprites/havoc_frames/havoc_cannon_6.png',

      // Havoc missile attack frames (extracted from sheet)
      havoc_missile1: 'assets/sprites/havoc_frames/havoc_missile_1.png',
      havoc_missile2: 'assets/sprites/havoc_frames/havoc_missile_2.png',
      havoc_missile3: 'assets/sprites/havoc_frames/havoc_missile_3.png',
      havoc_missile4: 'assets/sprites/havoc_frames/havoc_missile_4.png',
      havoc_missile5: 'assets/sprites/havoc_frames/havoc_missile_5.png',

      // Havoc idle frames (extracted from sheet)
      havoc_idle1: 'assets/sprites/havoc_frames/havoc_idle_1.png',
      havoc_idle2: 'assets/sprites/havoc_frames/havoc_idle_2.png',
      havoc_idle3: 'assets/sprites/havoc_frames/havoc_idle_3.png',
      havoc_idle4: 'assets/sprites/havoc_frames/havoc_idle_4.png',
      havoc_idle5: 'assets/sprites/havoc_frames/havoc_idle_5.png',
      havoc_idle6: 'assets/sprites/havoc_frames/havoc_idle_6.png',

      // Havoc damaged frames (extracted from sheet)
      havoc_damaged1: 'assets/sprites/havoc_frames/havoc_damaged_1.png',
      havoc_damaged2: 'assets/sprites/havoc_frames/havoc_damaged_2.png',
      havoc_damaged3: 'assets/sprites/havoc_frames/havoc_damaged_3.png',
      havoc_damaged4: 'assets/sprites/havoc_frames/havoc_damaged_4.png',
      havoc_damaged5: 'assets/sprites/havoc_frames/havoc_damaged_5.png',

      // Havoc destroyed frames (extracted from sheet)
      havoc_destroyed1: 'assets/sprites/havoc_frames/havoc_destroyed_1.png',
      havoc_destroyed2: 'assets/sprites/havoc_frames/havoc_destroyed_2.png',
      havoc_destroyed3: 'assets/sprites/havoc_frames/havoc_destroyed_3.png',
      };

    for (const [key, src] of Object.entries(assets)) {
      const img = new Image();
      img.src = src;
      this.images[key] = img;
    }

    // Poczekaj aż wszystkie obrazy się wczytają — bez tego sprite'y są niewidoczne
    // na pierwszych klatkach (gra rysuje fallback proceduralny zamiast PNG).
    const loadPromises = [];
    for (const [key, img] of Object.entries(this.images)) {
      loadPromises.push(new Promise((resolve) => {
        if (img.complete) {
          resolve();
        } else {
          img.onload = () => resolve();
          img.onerror = () => resolve(); // nie blokuj na błędach poszczególnych obrazów
        }
      }));
    }
    await Promise.all(loadPromises);
    console.log('SpriteSheet: all images loaded, ready to render');
  },

  get(name) {
    return this.images[name];
  }
};

SpriteSheet.load().catch(e => console.warn('SpriteSheet load failed:', e));

// Built-in pivot & scale metadata for Marewik (works immediately & on file://)
const MAREWIK_SPRITE_META = {
  marewik_idle:          { pivotX: 49, pivotY: 125, yOffset: 0,   scale: 0.72 },
  marewik_idle1:         { pivotX: 49, pivotY: 125, yOffset: 0,   scale: 0.72 },
  marewik_idle2:         { pivotX: 48, pivotY: 126, yOffset: 0,   scale: 0.72 },
  marewik_idle3:         { pivotX: 48, pivotY: 126, yOffset: 0,   scale: 0.72 },
  marewik_idle4:         { pivotX: 47, pivotY: 126, yOffset: 0,   scale: 0.72 },
  marewik_idle5:         { pivotX: 48, pivotY: 126, yOffset: 0,   scale: 0.72 },
  marewik_run1:          { pivotX: 57, pivotY: 124, yOffset: 0,   scale: 0.72 },
  marewik_run2:          { pivotX: 58, pivotY: 122, yOffset: 0,   scale: 0.72 },
  marewik_run3:          { pivotX: 58, pivotY: 119, yOffset: 0,   scale: 0.72 },
  marewik_run4:          { pivotX: 56, pivotY: 124, yOffset: 0,   scale: 0.72 },
  marewik_run5:          { pivotX: 59, pivotY: 125, yOffset: 0,   scale: 0.72 },
  marewik_jump:          { pivotX: 50, pivotY: 130, yOffset: 0,   scale: 0.72 },
  marewik_jump1:         { pivotX: 50, pivotY: 130, yOffset: 0,   scale: 0.72 },
  marewik_jump2:         { pivotX: 55, pivotY: 112, yOffset: 0,   scale: 0.72 },
  marewik_jump3:         { pivotX: 53, pivotY: 135, yOffset: -10, scale: 0.72 },
  marewik_jump4:         { pivotX: 53, pivotY: 113, yOffset: 0,   scale: 0.72 },
  marewik_crouch:        { pivotX: 54, pivotY: 106, yOffset: 0,   scale: 0.72 },
  marewik_crouch1:       { pivotX: 54, pivotY: 106, yOffset: 0,   scale: 0.72 },
  marewik_crouch2:       { pivotX: 52, pivotY: 108, yOffset: 0,   scale: 0.72 },
  marewik_crouch3:       { pivotX: 56, pivotY: 108, yOffset: 0,   scale: 0.72 },
  marewik_crouch4:       { pivotX: 58, pivotY: 106, yOffset: 0,   scale: 0.72 },
  marewik_shoot:         { pivotX: 53, pivotY: 117, yOffset: 0,   scale: 0.72 },
  marewik_shoot1:        { pivotX: 53, pivotY: 117, yOffset: 0,   scale: 0.72 },
  marewik_shoot2:        { pivotX: 54, pivotY: 117, yOffset: 0,   scale: 0.72 },
  marewik_shoot3:        { pivotX: 55, pivotY: 114, yOffset: 0,   scale: 0.72 },
  marewik_shoot4:        { pivotX: 56, pivotY: 112, yOffset: 0,   scale: 0.72 },
  marewik_shoot5:        { pivotX: 57, pivotY: 111, yOffset: 0,   scale: 0.72 },
  marewik_crouch_shoot1: { pivotX: 56, pivotY: 109, yOffset: 0,   scale: 0.72 },
  marewik_crouch_shoot2: { pivotX: 53, pivotY: 104, yOffset: 0,   scale: 0.72 },
  marewik_crouch_shoot3: { pivotX: 60, pivotY: 109, yOffset: 0,   scale: 0.72 }
};

// Helicopter sprite pivot points (fuselage center, bottom-center for landing skids alignment)
const HELICOPTER_SPRITE_META = {
  helicopter_hover1:  { pivotX: 70, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_hover2:  { pivotX: 70, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_hover3:  { pivotX: 70, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_hover4:  { pivotX: 70, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_hover5:  { pivotX: 70, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_hover6:  { pivotX: 70, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_hover7:  { pivotX: 70, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_hover8:  { pivotX: 70, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_strafing_left1:  { pivotX: 62, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_strafing_left2:  { pivotX: 60, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_strafing_left3:  { pivotX: 62, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_strafing_left4:  { pivotX: 62, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_strafing_left5:  { pivotX: 62, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_strafing_left6:  { pivotX: 62, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_strafing_right1: { pivotX: 54, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_strafing_right2: { pivotX: 55, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_strafing_right3: { pivotX: 68, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_strafing_right4: { pivotX: 66, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_ascending1:  { pivotX: 63, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_ascending2:  { pivotX: 63, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_ascending3:  { pivotX: 64, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_ascending4:  { pivotX: 62, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_ascending5:  { pivotX: 63, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_descending1: { pivotX: 69, pivotY: 30, yOffset: 0, scale: 0.7 },
  helicopter_descending2: { pivotX: 70, pivotY: 30, yOffset: 0, scale: 0.7 },
  helicopter_descending3: { pivotX: 70, pivotY: 30, yOffset: 0, scale: 0.7 },
  helicopter_descending4: { pivotX: 70, pivotY: 30, yOffset: 0, scale: 0.7 },
  helicopter_descending5: { pivotX: 70, pivotY: 30, yOffset: 0, scale: 0.7 },
  helicopter_minigun_fire1: { pivotX: 66, pivotY: 15, yOffset: 0, scale: 0.7 },
  helicopter_minigun_fire2: { pivotX: 64, pivotY: 15, yOffset: 0, scale: 0.7 },
  helicopter_minigun_fire3: { pivotX: 63, pivotY: 15, yOffset: 0, scale: 0.7 },
  helicopter_rocket_fire1:  { pivotX: 47, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_rocket_fire2:  { pivotX: 50, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_rocket_fire3:  { pivotX: 57, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_damage1:       { pivotX: 66, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_damage2:       { pivotX: 65, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_damage3:       { pivotX: 67, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_damage4:       { pivotX: 68, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_damage5:       { pivotX: 52, pivotY: 35, yOffset: 0, scale: 0.7 },
  helicopter_damage6:       { pivotX: 64, pivotY: 35, yOffset: 0, scale: 0.7 },
};

// Havoc attack helicopter — pivot points (per-frame, relative to frame top-left)
// Idle frames: varying widths from extracted sheet (y=38-112, h=74)
const HAVOC_SPRITE_META = {
  havoc_idle1:  { pivotX: 86,  pivotY: 52, yOffset: 0, scale: 0.7 },
  havoc_idle2:  { pivotX: 90,  pivotY: 52, yOffset: 0, scale: 0.7 },
  havoc_idle3:  { pivotX: 91,  pivotY: 52, yOffset: 0, scale: 0.7 },
  havoc_idle4:  { pivotX: 87,  pivotY: 52, yOffset: 0, scale: 0.7 },
  havoc_idle5:  { pivotX: 93,  pivotY: 52, yOffset: 0, scale: 0.7 },
  havoc_idle6:  { pivotX: 88,  pivotY: 52, yOffset: 0, scale: 0.7 },
};

// Havoc source frame rectangles in havoc_sheet.png (x, y, w, h)
const HAVOC_FRAMES = [
  { x: 17,  y: 38, w: 173, h: 74 },
  { x: 218, y: 38, w: 182, h: 74 },
  { x: 431, y: 38, w: 184, h: 74 },
  { x: 642, y: 38, w: 176, h: 74 },
  { x: 838, y: 38, w: 187, h: 74 },
  { x: 1049, y: 38, w: 177, h: 74 },
];

// --- Sprite Manifest (pivot points & hitboxes) ---
let spriteManifest = null;
(async () => {
  try {
    const resp = await fetch('assets/sprites_extracted/sprite_manifest.json');
    spriteManifest = await resp.json();
  } catch (e) {
    console.warn("Sprite manifest load failed:", e);
  }
})();

// --- Sprite Padding Wrapper ---
// Adds transparent borders around each sprite frame to prevent edge clipping
// when scaled and positioned at the ground line.
const SpritePadder = {
  pad(name) {
    const img = SpriteSheet.images[name];
    if (!img || !img.complete || img.naturalWidth === 0) return img;

    // Return cached padded canvas if available
    const cached = SpritePadder._cache.get(name);
    if (cached) return cached;

    const pad = 12;
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth + pad * 2;
    canvas.height = img.naturalHeight + pad * 2;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, pad, pad);

    SpritePadder._cache.set(name, canvas);
    return canvas;
  },
  _cache: new Map(),
};

SpritePadder.padBadziejek = (name) => SpritePadder.pad(name);
SpritePadder.padAlsoomese = (name) => SpritePadder.pad(name);
SpritePadder.padMarewik = (name) => SpritePadder.pad(name);
SpritePadder.padHelicopter = (name) => SpritePadder.pad(name);
SpritePadder.padHavoc = (name) => SpritePadder.pad(name);

// Convert a hex color like '#38bdf8' to an rgb string '56, 189, 248' for use in rgba().
const hexToRgb = (hex) => {
  const h = hex.replace('#', '');
  if (h.length === 3) {
    return `${parseInt(h[0] + h[0], 16)}, ${parseInt(h[1] + h[1], 16)}, ${parseInt(h[2] + h[2], 16)}`;
  }
  return `${parseInt(h.substring(0, 2), 16)}, ${parseInt(h.substring(2, 4), 16)}, ${parseInt(h.substring(4, 6), 16)}`;
};

// Camo patch color for hero legs (olive dither)
const camoPatch = '#4d7c0f';

const Sprites = {
  // --- PLAYER RENDERING (Full-Body Authentic Sprites + Smooth Multi-Frame Animations) ---
  drawPlayer(ctx, p) {
    ctx.save();
    ctx.translate(Math.floor(p.x), Math.floor(p.y));
    if (p.facing === -1) {
      ctx.scale(-1, 1);
    }

    // Flash white when invulnerable
    if (p.invulnerableTimer > 0 && Math.floor(Date.now() / 60) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    const heroId = p.hero ? p.hero.id.toLowerCase() : 'badziejek';

    // Draw Special Power-Up Aura (SZARŻA / POWER UP) — rozbudowany efekt wizualny
    if (p.specialTimer > 0) {
      const now = Date.now();
      const pulse = Math.sin(now * 0.03) * 0.4 + 0.6; // 0.2 - 1.0 pulsujące
      const auraColor = heroId === 'badziejek' ? '#38bdf8' :
                        heroId === 'alsoomese' ? '#f43f5e' :
                        '#22c55e';

      // Zewnętrzne pulsujące świecenie (duże, delikatne)
      ctx.save();
      ctx.globalAlpha = 0.35 * pulse;
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 52 + pulse * 10, 62 + pulse * 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Środkowe pierścień (jasny, pulsujący)
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 30 + Math.sin(now * 0.05) * 4, 40 + Math.sin(now * 0.05) * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Wewnętrzne jasne koło
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12 + Math.sin(now * 0.08) * 3, 16 + Math.sin(now * 0.08) * 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Iskry/promienie wokół (8 kierunków, rotujące)
      const sparkCount = 8;
      const sparkRadius = 42 + Math.sin(now * 0.04) * 6;
      for (let s = 0; s < sparkCount; s++) {
        const angle = (now * 0.002) + (s * Math.PI * 2 / sparkCount);
        const sx = Math.cos(angle) * sparkRadius;
        const sy = Math.sin(angle) * sparkRadius * 0.7;
        const sparkAlpha = 0.5 + Math.sin(now * 0.01 + s) * 0.3;
        ctx.save();
        ctx.globalAlpha = sparkAlpha;
        ctx.fillStyle = auraColor;
        ctx.beginPath();
        ctx.arc(sx, sy, 3 + Math.sin(now * 0.02 + s) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Poświata pod postacią (ovale na ziemi)
      ctx.save();
      ctx.globalAlpha = 0.25 * pulse;
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.ellipse(0, 28, 40 + pulse * 6, 12 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Determine current animation state (mapped to animations.json)
    let animState = 'idle';
    if (p.isMelee && heroId === 'marewik') {
      animState = 'crouch_shoot';
    } else if (heroId === 'marewik' && p.isCrouching) {
      animState = p.muzzleFlashTimer > 0 ? 'crouch_shoot' : 'crouch';
    } else if (p.isCrouching) {
      animState = 'crouch';
    } else if (!p.onGround) {
      animState = 'jump';
    } else if (p.muzzleFlashTimer > 0) {
      animState = 'shoot';
    } else if (Math.abs(p.vx) > 0.1) {
      animState = 'run';
    } else {
      animState = 'idle';
    }

    // Get frame from Anim engine (animations.json), with hardcoded fallback
    let animFrame = null;
    if (Anim && Anim.loaded) {
      animFrame = Anim.getFrame(heroId, animState, p.animTimer);
    }
    let spriteKey;
    if (animFrame) {
      spriteKey = animFrame.key;
    } else {
      // Fallback: oryginalna logika hardcoded (jak przed wprowadzeniem Anim)
      if (p.isMelee && heroId === 'marewik') {
        spriteKey = 'marewik_crouch_shoot3';
      } else if (heroId === 'marewik' && p.isCrouching) {
        if (p.muzzleFlashTimer > 0) {
          const crouchShootStep = Math.min(3, Math.floor(((0.08 - p.muzzleFlashTimer) / 0.08) * 3) + 1);
          spriteKey = `marewik_crouch_shoot${Math.max(1, crouchShootStep)}`;
        } else {
          const crouchStep = (Math.floor(Date.now() / 150) % 4) + 1;
          spriteKey = `marewik_crouch${crouchStep}`;
        }
      } else if (p.isCrouching) {
        const crouchStep = (Math.floor(p.animTimer * 6) % 2) + 1;
        spriteKey = `${heroId}_crouch${crouchStep}`;
      } else if (!p.onGround) {
        if (heroId === 'marewik') {
          if (p.vy < -180) spriteKey = 'marewik_jump1';
          else if (p.vy < -30) spriteKey = 'marewik_jump2';
          else if (p.vy <= 120) spriteKey = 'marewik_jump3';
          else spriteKey = 'marewik_jump4';
        } else if (p.vy < -80) {
          spriteKey = `${heroId}_jump1`;
        } else if (p.vy > 80) {
          spriteKey = `${heroId}_jump3`;
        } else {
          spriteKey = `${heroId}_jump2`;
        }
      } else if (p.muzzleFlashTimer > 0) {
        if (heroId === 'marewik') {
          const shootStep = Math.min(5, Math.max(1, Math.floor(((0.08 - p.muzzleFlashTimer) / 0.08) * 5) + 1));
          spriteKey = `marewik_shoot${shootStep}`;
        } else {
          const shootStep = (Math.floor(p.animTimer * 18) % 3) + 1;
          spriteKey = `${heroId}_shoot${shootStep}`;
        }
      } else if (Math.abs(p.vx) > 0.1) {
        const maxRun = heroId === 'marewik' ? 5 : heroId === 'alsoomese' ? 8 : 9;
        const runStep = (Math.floor(p.animTimer * 12) % maxRun) + 1;
        spriteKey = `${heroId}_run${runStep}`;
      } else {
        const maxIdle = heroId === 'marewik' ? 5 : heroId === 'alsoomese' ? 5 : 6;
        const idleStep = (heroId === 'marewik')
          ? (Math.floor(Date.now() / 160) % maxIdle) + 1
          : (Math.floor(p.animTimer * 5) % maxIdle) + 1;
        spriteKey = `${heroId}_idle${idleStep}`;
      }
    }

    // Lookup current frame, with graceful fallback to base frame
    let spriteImg = SpritePadder.pad(spriteKey);
    if (!spriteImg || (spriteImg.tagName === 'IMG' && !spriteImg.complete) || spriteImg.width === 0) {
      spriteKey = `${heroId}_idle`;
      spriteImg = SpritePadder.pad(spriteKey) || SpritePadder.pad(`${heroId}_run1`);
    }

    let drewSprite = false;

    // Render Authentic Full-Size Sprite Asset
    const isCanvas = spriteImg && spriteImg.tagName === 'CANVAS';
    const ready = isCanvas ? true : (!!spriteImg && spriteImg.complete);
    const w0 = spriteImg ? (spriteImg.width || 0) : 0;
    const h0 = spriteImg ? (spriteImg.height || 0) : 0;
    if (spriteImg && ready && w0 > 0 && h0 > 0 && (w0 >= 40 || h0 >= 40)) {
      const manifest = MAREWIK_SPRITE_META[spriteKey] || (spriteManifest ? spriteManifest.sprites[spriteKey] : null);
      const scale = (manifest && manifest.scale) ? manifest.scale : (heroId === 'marewik' ? 0.72 : heroId === 'alsoomese' ? 0.62 : heroId === 'badziejek' ? 0.50 : 1.35);
      ctx.imageSmoothingEnabled = scale < 1;
      if (ctx.imageSmoothingEnabled && 'imageSmoothingQuality' in ctx) {
        ctx.imageSmoothingQuality = 'high';
      }

      const w = spriteImg.width * scale;
      const h = spriteImg.height * scale;

      // Pivot per-sprite from manifest (feet position), fallback to bottom-center
      // SpritePadder adds 12px on every side; move the declared pivot into
      // the padded image coordinate space before drawing.
      const pad = 12;
      const pivotSourceX = manifest ? manifest.pivotX + pad : spriteImg.width / 2;
      const pivotSourceY = manifest ? manifest.pivotY + pad : spriteImg.height;
      const pivotX = pivotSourceX * scale;
      const pivotY = pivotSourceY * scale;
      const yOffset = manifest ? manifest.yOffset * scale : 0;

      // Align sprite pivot (feet) to character ground line (y=30)
      const drawY = 30 - pivotY + yOffset;
      ctx.drawImage(spriteImg, -pivotX, drawY, w, h);
      drewSprite = true;

    }

    // High-Detail Procedural Pixel-Art Engine (always guarantees 100% visibility)
    if (!drewSprite) {
      this.drawHeroProcedural(ctx, p, heroId);
    }

    // Draw Knife Slash overlay if melee attacking
    if (p.isMelee) {
      this.drawKnifeSlash(ctx, p);
      ctx.restore();
      return;
    }

    // Muzzle Flash Effect (standing Marewik shoot sprites already include pixel-art blast)
    if (p.muzzleFlashTimer > 0) {
      const skipBuiltInMuzzle = drewSprite && heroId === 'marewik';
      if (!skipBuiltInMuzzle) {
        // Compute aimDir string from aimVx/aimVy for muzzle flash & gun angle
        const aimDir = p.aimVy < 0 ? 'UP' : (p.aimVy > 0 ? 'DOWN' : 'FORWARD');
        if (!skipBuiltInMuzzle) {
          if (drewSprite && heroId === 'marewik' && p.isCrouching && aimDir === 'FORWARD') {
            const mImg = SpriteSheet.get(p.muzzleFlashTimer > 0.04 ? 'marewik_muzzle2' : 'marewik_muzzle1');
            if (mImg && mImg.complete && mImg.naturalWidth > 0) {
              const muzzle = p.getMuzzleOffset();
              ctx.drawImage(mImg, muzzle.x - 11, muzzle.y - 11, 22, 22);
            } else {
              this.drawHeroMuzzleFlash(ctx, heroId, aimDir, p.isCrouching, p);
            }
          } else {
            this.drawHeroMuzzleFlash(ctx, heroId, aimDir, p.isCrouching, p);
          }
        }
      }
    }

    // Speech bubble with power-up quote
    if (p.speechBubble && p.speechBubble.timer > 0 && p.speechBubble.text) {
      const text = p.speechBubble.text;
      // Stale opacity through most of the duration, fade only at the very end
      const alpha = p.speechBubble.timer > 0.5 ? 1.0 : p.speechBubble.timer * 2;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = 'bold 16px "Press Start 2P", monospace';
      const textW = ctx.measureText(text).width;
      const bubbleW = textW + 30; // larger margin
      const bubbleH = 32; // taller bubble for margin
      const bubbleX = -bubbleW / 2;
      const bubbleY = -140; // higher above character

      // Bubble background (bright and visible)
      ctx.fillStyle = 'rgba(255, 255, 220, 0.95 * alpha)';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.5;
      ctx.fillRect(bubbleX, bubbleY, bubbleW, bubbleH);
      ctx.strokeRect(bubbleX, bubbleY, bubbleW, bubbleH);

      // Tail pointing down to character
      ctx.beginPath();
      ctx.moveTo(-8, bubbleY + bubbleH);
      ctx.lineTo(8, bubbleY + bubbleH);
      ctx.lineTo(0, bubbleY + bubbleH + 12);
      ctx.fill();
      ctx.stroke();

      // Text
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, bubbleY + bubbleH / 2);
      ctx.restore();
    }

    ctx.restore();
  },

  drawHeroProcedural(ctx, p, heroId) {
    ctx.save();
    ctx.scale(1.35, 1.35);
    const isRunning = Math.abs(p.vx) > 0.1;
    const isJumping = !p.onGround;
    const isCrouching = p.isCrouching;
    const animStep = Math.floor(p.animTimer * 10) % 4;
    // Compute aimDir string from aimVx/aimVy for gun angle
    const aimDir = p.aimVy < 0 ? 'UP' : (p.aimVy > 0 ? 'DOWN' : 'FORWARD');

    // Special: Marewik in Ghillie disguise when crouching
    if (heroId === 'marewik' && isCrouching) {
      ctx.fillStyle = '#1e3a1e';
      ctx.beginPath();
      ctx.ellipse(0, 12, 24, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(-8, 8, 14, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(8, 8, 16, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(0, 4, 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#365314';
      ctx.beginPath();
      ctx.ellipse(-12, 10, 10, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(6, 4, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#4d7c0f';
      for (let i = -14; i <= 14; i += 7) {
        ctx.fillRect(i, 2 + Math.abs(i % 3) * 3, 5, 5);
      }

      // Protruding heavy sniper barrel
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(12, 6, 22, 5);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(20, 7, 6, 3);
      ctx.restore();
      return;
    }

    // 1. LEGS & BOOTS — shaded with outline
    const pantsColor = heroId === 'alsoomese' ? '#334155' : heroId === 'marewik' ? '#3f4f34' : '#475569';
    const pantsDark = heroId === 'alsoomese' ? '#1e293b' : heroId === 'marewik' ? '#14532d' : '#334155';
    const bootsColor = '#0f172a';
    const bootsDark = '#1a1a1a';

    let legY = isCrouching ? 6 : 4;

    if (isCrouching) {
      ctx.fillStyle = pantsColor;
      ctx.fillRect(-12, legY, 22, 10);
      ctx.fillStyle = pantsDark;
      ctx.fillRect(-12, legY + 5, 22, 5);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-12, legY, 22, 10);
      ctx.fillStyle = camoPatch;
      ctx.fillRect(-8, legY + 2, 6, 6);
      ctx.fillStyle = bootsColor;
      ctx.fillRect(-14, legY + 8, 12, 6);
      ctx.fillStyle = bootsDark;
      ctx.fillRect(-14, legY + 10, 12, 4);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-14, legY + 8, 12, 6);
      ctx.fillRect(2, legY + 8, 12, 6);
      ctx.fillStyle = bootsDark;
      ctx.fillRect(2, legY + 10, 12, 4);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, legY + 8, 12, 6);
    } else if (isJumping) {
      ctx.fillStyle = pantsColor;
      ctx.fillRect(-10, legY, 8, 12);
      ctx.fillStyle = pantsDark;
      ctx.fillRect(-10, legY + 6, 8, 6);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, legY, 8, 12);
      ctx.fillRect(0, legY - 2, 10, 12);
      ctx.fillStyle = pantsDark;
      ctx.fillRect(0, legY + 4, 10, 6);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, legY - 2, 10, 12);
      ctx.fillStyle = bootsColor;
      ctx.fillRect(-12, legY + 10, 9, 5);
      ctx.fillStyle = bootsDark;
      ctx.fillRect(-12, legY + 12, 9, 3);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-12, legY + 10, 9, 5);
      ctx.fillRect(2, legY + 8, 9, 5);
      ctx.fillStyle = bootsDark;
      ctx.fillRect(2, legY + 10, 9, 3);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, legY + 8, 9, 5);
    } else if (isRunning) {
      ctx.fillStyle = pantsColor;
      if (animStep === 0) {
        ctx.fillRect(-12, legY, 7, 14);
        ctx.fillStyle = pantsDark;
        ctx.fillRect(-12, legY + 7, 7, 7);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-12, legY, 7, 14);
        ctx.fillRect(4, legY + 2, 7, 12);
        ctx.fillStyle = pantsDark;
        ctx.fillRect(4, legY + 7, 7, 6);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(4, legY + 2, 7, 12);
        ctx.fillStyle = bootsColor;
        ctx.fillRect(-14, legY + 12, 9, 5);
        ctx.fillStyle = bootsDark;
        ctx.fillRect(-14, legY + 14, 9, 3);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-14, legY + 12, 9, 5);
        ctx.fillRect(4, legY + 12, 9, 5);
        ctx.fillStyle = bootsDark;
        ctx.fillRect(4, legY + 14, 9, 3);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(4, legY + 12, 9, 5);
      } else if (animStep === 1) {
        ctx.fillRect(-8, legY, 7, 15);
        ctx.fillStyle = pantsDark;
        ctx.fillRect(-8, legY + 7, 7, 8);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-8, legY, 7, 15);
        ctx.fillRect(1, legY, 7, 15);
        ctx.fillStyle = pantsDark;
        ctx.fillRect(1, legY + 7, 7, 8);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, legY, 7, 15);
        ctx.fillStyle = bootsColor;
        ctx.fillRect(-10, legY + 13, 9, 5);
        ctx.fillStyle = bootsDark;
        ctx.fillRect(-10, legY + 15, 9, 3);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-10, legY + 13, 9, 5);
        ctx.fillRect(1, legY + 13, 9, 5);
        ctx.fillStyle = bootsDark;
        ctx.fillRect(1, legY + 15, 9, 3);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, legY + 13, 9, 5);
      } else if (animStep === 2) {
        ctx.fillRect(-4, legY + 2, 7, 12);
        ctx.fillStyle = pantsDark;
        ctx.fillRect(-4, legY + 8, 7, 6);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-4, legY + 2, 7, 12);
        ctx.fillRect(2, legY, 7, 14);
        ctx.fillStyle = pantsDark;
        ctx.fillRect(2, legY + 7, 7, 7);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(2, legY, 7, 14);
        ctx.fillStyle = bootsColor;
        ctx.fillRect(-5, legY + 12, 9, 5);
        ctx.fillStyle = bootsDark;
        ctx.fillRect(-5, legY + 14, 9, 3);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-5, legY + 12, 9, 5);
        ctx.fillRect(2, legY + 12, 9, 5);
        ctx.fillStyle = bootsDark;
        ctx.fillRect(2, legY + 14, 9, 3);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(2, legY + 12, 9, 5);
      } else {
        ctx.fillRect(-6, legY, 7, 15);
        ctx.fillStyle = pantsDark;
        ctx.fillRect(-6, legY + 7, 7, 8);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-6, legY, 7, 15);
        ctx.fillRect(0, legY, 7, 15);
        ctx.fillStyle = pantsDark;
        ctx.fillRect(0, legY + 7, 7, 8);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, legY, 7, 15);
        ctx.fillStyle = bootsColor;
        ctx.fillRect(-8, legY + 13, 9, 5);
        ctx.fillStyle = bootsDark;
        ctx.fillRect(-8, legY + 15, 9, 3);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-8, legY + 13, 9, 5);
        ctx.fillRect(0, legY + 13, 9, 5);
        ctx.fillStyle = bootsDark;
        ctx.fillRect(0, legY + 15, 9, 3);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, legY + 13, 9, 5);
      }
    } else {
      ctx.fillStyle = pantsColor;
      ctx.fillRect(-9, legY, 7, 14);
      ctx.fillStyle = pantsDark;
      ctx.fillRect(-9, legY + 7, 7, 7);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-9, legY, 7, 14);
      ctx.fillRect(2, legY, 7, 14);
      ctx.fillStyle = pantsDark;
      ctx.fillRect(2, legY + 7, 7, 7);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, legY, 7, 14);
      ctx.fillStyle = camoPatch;
      ctx.fillRect(-8, legY + 3, 5, 5);
      ctx.fillRect(3, legY + 3, 5, 5);
      ctx.fillStyle = bootsColor;
      ctx.fillRect(-11, legY + 13, 9, 5);
      ctx.fillStyle = bootsDark;
      ctx.fillRect(-11, legY + 15, 9, 3);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-11, legY + 13, 9, 5);
      ctx.fillRect(2, legY + 13, 9, 5);
      ctx.fillStyle = bootsDark;
      ctx.fillRect(2, legY + 15, 9, 3);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, legY + 13, 9, 5);
    }

    // 2. TORSO & COMBAT VEST — shaded with outline
    const torsoY = isCrouching ? -6 : -10;
    const skinColor = '#fed7aa';
    const skinDark = '#e2b388';

    if (heroId === 'badziejek') {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-10, torsoY, 19, 15);
      ctx.fillStyle = '#5a280c';
      ctx.fillRect(-10, torsoY + 7, 19, 8);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, torsoY, 19, 15);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-7, torsoY + 2, 6, 7);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-7, torsoY + 5, 6, 4);
      ctx.fillRect(2, torsoY + 4, 5, 6);
      ctx.fillStyle = '#5a280c';
      ctx.fillRect(2, torsoY + 7, 5, 3);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, torsoY + 2, 6, 7);
      ctx.strokeRect(2, torsoY + 4, 5, 6);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-10, torsoY + 12, 19, 3);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-10, torsoY + 14, 19, 1);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, torsoY + 12, 19, 3);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-2, torsoY + 12, 4, 3);
      ctx.fillStyle = '#c53010';
      ctx.fillRect(-2, torsoY + 14, 4, 1);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-2, torsoY + 12, 4, 3);
    } else if (heroId === 'alsoomese') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-8, torsoY, 16, 15);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(-8, torsoY + 7, 16, 8);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, torsoY, 16, 15);
      ctx.fillStyle = skinColor;
      ctx.fillRect(-8, torsoY - 2, 5, 3);
      ctx.fillStyle = skinDark;
      ctx.fillRect(-8, torsoY, 5, 2);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, torsoY - 2, 5, 3);
      ctx.fillRect(3, torsoY - 2, 5, 3);
      ctx.fillStyle = skinDark;
      ctx.fillRect(3, torsoY, 5, 2);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, torsoY - 2, 5, 3);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-7, torsoY + 3, 14, 2);
      ctx.fillStyle = '#d9274d';
      ctx.fillRect(-7, torsoY + 4, 14, 1);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, torsoY + 3, 14, 2);
    } else {
      ctx.fillStyle = '#166534';
      ctx.fillRect(-10, torsoY, 20, 15);
      ctx.fillStyle = '#0e4b3a';
      ctx.fillRect(-10, torsoY + 7, 20, 8);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, torsoY, 20, 15);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(-8, torsoY + 2, 7, 8);
      ctx.fillStyle = '#0e4b3a';
      ctx.fillRect(-8, torsoY + 6, 7, 4);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, torsoY + 2, 7, 8);
      ctx.fillStyle = '#ca8a04';
      for (let b = -8; b <= 6; b += 4) {
        ctx.fillRect(b, torsoY + 3 + (b + 8) * 0.7, 3, 3);
        ctx.fillStyle = '#943d0e';
        ctx.fillRect(b, torsoY + 4 + (b + 8) * 0.7, 2, 1);
      }
    }

    // 3. HEAD & HERO FEATURES — shaded with outline
    const headY = isCrouching ? -21 : -25;

    // Neck
    ctx.fillStyle = skinColor;
    ctx.fillRect(-3, torsoY - 3, 7, 4);
    ctx.fillStyle = skinDark;
    ctx.fillRect(-3, torsoY - 1, 7, 2);

    // Face
    ctx.fillStyle = skinColor;
    ctx.fillRect(-6, headY + 5, 13, 10);
    ctx.fillStyle = skinDark;
    ctx.fillRect(-6, headY + 9, 13, 5);

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(1, headY + 8, 3, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, headY + 8, 1, 1);

    if (heroId === 'badziejek') {
      // Signature bright blonde high flat-top/spiky military cut
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-7, headY - 3, 15, 8);
      ctx.fillStyle = '#c08408';
      ctx.fillRect(-7, headY, 15, 5);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-6, headY - 4, 13, 4);
      ctx.fillRect(-4, headY - 6, 9, 3);
      // Grinning smile with teeth highlight
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, headY + 12, 6, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, headY + 12, 4, 1);
    } else if (heroId === 'alsoomese') {
      // Layered stylish brown bob with side bangs
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-8, headY - 1, 16, 7);
      ctx.fillStyle = '#2e1702';
      ctx.fillRect(-8, headY + 3, 16, 5);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-7, headY, 14, 5);
      ctx.fillRect(-8, headY + 4, 3, 8);
      // Ruby lipstick
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(1, headY + 12, 4, 2);
      ctx.fillStyle = '#b30833';
      ctx.fillRect(1, headY + 13, 4, 1);
    } else {
      // Marewik: Spiky dark tactical hair and stubble
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-7, headY - 2, 15, 7);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-7, headY + 3, 15, 4);
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(-5, headY - 4, 11, 4);
      // Stubble & tactical grimace
      ctx.fillStyle = '#52525b';
      ctx.fillRect(-3, headY + 11, 9, 3);
      ctx.fillStyle = '#333337';
      ctx.fillRect(-3, headY + 13, 9, 1);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1, headY + 12, 4, 1);
    }

    // 4. HERO WEAPON & ARMS — shaded with outline
    const armY = torsoY + 2;
    ctx.save();

    let gunAngle = 0;
    if (aimDir === 'UP') gunAngle = -Math.PI / 3;
    else if (aimDir === 'DOWN' && isJumping) gunAngle = Math.PI / 3;

    ctx.translate(4, armY + 2);
    ctx.rotate(gunAngle);

    if (heroId === 'badziejek') {
      // Futuristic Plasma Carbine (Cyan Blue) — shaded
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-4, -3, 26, 6);
      ctx.fillStyle = '#075a8c';
      ctx.fillRect(-4, 0, 26, 3);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-4, -3, 26, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(2, -4, 14, 3);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(2, -1, 14, 2);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(6, -2, 6, 3);
      // Plasma emitter nozzle
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(22, -2, 4, 4);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(22, -2, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, -1, 3, 2);

      // Muscular arm with camo sleeve
      ctx.fillStyle = skinColor;
      ctx.fillRect(-8, -2, 9, 5);
      ctx.fillStyle = skinDark;
      ctx.fillRect(-8, 0, 9, 3);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-10, -3, 5, 6);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, -3, 5, 6);
    } else if (heroId === 'alsoomese') {
      // Heavy Pink Laser Cannon — shaded
      ctx.fillStyle = '#9d174d';
      ctx.fillRect(-4, -4, 28, 8);
      ctx.fillStyle = '#8b144c';
      ctx.fillRect(-4, 0, 28, 4);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-4, -4, 28, 8);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(4, -5, 16, 4);
      ctx.fillStyle = '#e81050';
      ctx.fillRect(4, -1, 16, 2);
      ctx.fillStyle = '#f8729f';
      ctx.fillRect(4, -2, 16, 2);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(8, -3, 8, 3);
      // Focusing emitter ring
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(24, -3, 5, 6);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, -3, 5, 6);

      // Arm with visible tattoo sleeve
      ctx.fillStyle = skinColor;
      ctx.fillRect(-8, -2, 8, 4);
      ctx.fillStyle = skinDark;
      ctx.fillRect(-8, 0, 8, 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-7, -1, 3, 2);
      ctx.fillRect(-4, 0, 3, 2);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, -2, 8, 4);
    } else {
      // Marewik: Tactical Heavy Machine Gun (Green) — shaded
      ctx.fillStyle = '#14532d';
      ctx.fillRect(-6, -3, 30, 7);
      ctx.fillStyle = '#0e4b3a';
      ctx.fillRect(-6, 0, 30, 4);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-6, -3, 30, 7);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(2, -4, 16, 3);
      ctx.fillStyle = '#0e4b3a';
      ctx.fillRect(2, -1, 16, 2);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(2, -2, 16, 2);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(6, -2, 6, 3);
      // Ammo drum underneath
      ctx.fillStyle = '#15803d';
      ctx.fillRect(2, 4, 8, 6);
      ctx.fillStyle = '#0e4b3a';
      ctx.fillRect(2, 5, 8, 4);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 4, 8, 6);
      // Long vented barrel
      ctx.fillStyle = '#18181b';
      ctx.fillRect(24, -2, 8, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(24, 0, 8, 2);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, -2, 8, 4);

      // Combat arm
      ctx.fillStyle = skinColor;
      ctx.fillRect(-8, -2, 8, 5);
      ctx.fillStyle = skinDark;
      ctx.fillRect(-8, 0, 8, 3);
      ctx.fillStyle = '#166534';
      ctx.fillRect(-10, -3, 5, 6);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, -3, 5, 6);
    }

    ctx.restore(); // restore arm
    ctx.restore(); // restore procedural scale
  },

  drawHeroMuzzleFlash(ctx, heroId, aimDir, isCrouching = false, player = null) {
    ctx.save();
    const muzzle = player && player.getMuzzleOffset
      ? player.getMuzzleOffset()
      : { x: heroId === 'alsoomese' ? 42 : heroId === 'badziejek' ? 34 : 32,
          y: aimDir === 'UP' ? -38 : aimDir === 'DOWN' ? 30 : isCrouching ? -2 : heroId === 'alsoomese' ? -24 : heroId === 'badziejek' ? -22 : -14 };
    const fx = muzzle.x;
    const fy = muzzle.y;

    const primaryColor = heroId === 'badziejek' ? '#38bdf8' :
                         heroId === 'alsoomese' ? '#f43f5e' : '#22c55e';
    const innerColor = heroId === 'badziejek' ? '#bae6fd' :
                       heroId === 'alsoomese' ? '#fbcfe8' : '#bbf7d0';

    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(fx, fy, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx - 2, fy - 2, 4, 4);
    ctx.restore();
  },

  drawKnifeSlash(ctx, p) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(8, -2, 30, -Math.PI / 3, Math.PI / 3, false);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(8, -2, 30, -Math.PI / 4, Math.PI / 4, false);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.fillRect(6, -2, 10, 5);
  },

  // --- PROJECTILES (Using Real Sprites from Sheet) ---
  drawBullet(ctx, b) {
    ctx.save();
    ctx.translate(Math.floor(b.x), Math.floor(b.y));
    const angle = Math.atan2(b.vy, b.vx);
    ctx.rotate(angle);

    ctx.imageSmoothingEnabled = false;

    if (b.type === 'PLASMA_BLUE') {
      // Badziejek's authentic blue plasma sprite
      const img = SpriteSheet.get('bullet_badziejek');
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#38bdf8';
        ctx.drawImage(img, -20, -7, 40, 14);
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-8, -3, 16, 6);
      }

    } else if (b.type === 'LASER_PINK') {
      // Alsoomese's authentic pink laser beam sprite
      const img = SpriteSheet.get('bullet_alsoomese');
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.shadowBlur = 14;
        ctx.shadowColor = '#f43f5e';
        ctx.drawImage(img, -26, -7, 52, 14);
      } else {
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-14, -4, 28, 8);
      }

    } else if (b.type === 'PLASMA_GREEN') {
      // Marewik's authentic green energy slug sprite (heavy diamond bolt during Overcharge)
      const key = b.isOvercharge ? 'bullet_marewik_heavy' : 'bullet_marewik';
      const img = SpriteSheet.get(key) || SpriteSheet.get('bullet_marewik');
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = true;
        ctx.shadowBlur = b.isOvercharge ? 14 : 10;
        ctx.shadowColor = '#22c55e';
        if (b.isOvercharge && key === 'bullet_marewik_heavy') {
          ctx.drawImage(img, -18, -12, 36, 24);
        } else {
          ctx.drawImage(img, -22, -7, 44, 14);
        }
      } else {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(-10, -4, 20, 8);
      }

    } else if (b.type === 'SHOTGUN') {
      // Shotgun blast cloud
      ctx.fillStyle = '#ffedd5';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 0.6, 0, Math.PI * 2);
      ctx.fill();

    } else if (b.type === 'ROCKET') {
      // Detailed rocket from the supplied projectile sheet.
      const img = SpriteSheet.get('projectile_rocket');
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = b.isPlayerTankRocket ? 0.30 : 0.23;
        ctx.shadowBlur = b.isPlayerTankRocket ? 5 : 2;
        ctx.shadowColor = '#f97316';
        ctx.drawImage(img, -img.width * scale / 2, -img.height * scale / 2, img.width * scale, img.height * scale);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-12, -4, 24, 8);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(18, 0); ctx.lineTo(12, 4); ctx.fill();
        ctx.fillStyle = '#f97316'; ctx.fillRect(-18, -2, 6, 4);
      }

    } else if (b.type === 'TANK_SHELL') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

    } else if (b.type === 'GRENADE') {
      // Animacja granatu z klatek sprite'ów w zależności od timera
      let grenadeKey;
      if (b.timer > 0.9) {
        grenadeKey = 'grenade_idle_1';
      } else if (b.timer > 0.5) {
        grenadeKey = 'grenade_throw_1';
      } else if (b.timer > 0.2) {
        grenadeKey = 'grenade_throw_2';
      } else {
        grenadeKey = 'grenade_explode_1';
      }
      const img = SpriteSheet.get(grenadeKey);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.rotate(b.rot || 0);
        ctx.drawImage(img, -12, -12, 24, 24);
        ctx.restore();
      } else {
        ctx.fillStyle = '#365314';
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }

    } else if (b.isEnemy) {
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#f43f5e';
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-1, -1, 2, 2);
      ctx.shadowBlur = 6;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-6, -2, 12, 4);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-2, -1, 4, 2);
    }

    ctx.restore();
  },

  // --- EXPLOSIONS (Detailed Multi-Layer Procedural Fireball + Marewik Green Plasma FX) ---
  drawExplosion(ctx, ex) {
    ctx.save();
    ctx.translate(Math.floor(ex.x), Math.floor(ex.y));
    ctx.imageSmoothingEnabled = false;

    const progress = ex.timer / ex.maxDuration; // 0.0 to 1.0

    if (ex.variant === 'GREEN') {
      const frameKey = progress < 0.22 ? 'marewik_ring' :
                       progress < 0.50 ? 'marewik_explosion1' :
                       progress < 0.78 ? 'marewik_explosion2' : 'marewik_explosion3';
      const img = SpriteSheet.get(frameKey);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = true;
        ctx.globalAlpha = Math.max(0.25, 1 - progress * 0.5);
        const drawScale = 0.75 + progress * 0.35;
        const dw = img.naturalWidth * drawScale;
        const dh = img.naturalHeight * drawScale;
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        return;
      }
    }

    const size = ex.radius * (0.8 + progress * 1.2);

    // --- Outer blast wave (transparent expanding ring) ---
    const waveAlpha = Math.max(0, 1 - progress * 1.2);
    ctx.fillStyle = `rgba(255, 100, 50, ${waveAlpha * 0.3})`;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.4, 0, Math.PI * 2);
    ctx.fill();

    // --- Inner fireball core (bright white/yellow center) ---
    const coreSize = size * 0.35;
    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, coreSize);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.3, '#fff466');
    coreGrad.addColorStop(0.6, '#ffa500');
    coreGrad.addColorStop(1, 'rgba(255, 69, 0, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, coreSize, 0, Math.PI * 2);
    ctx.fill();

    // --- Middle fire layer (orange-red) ---
    const midSize = size * 0.65;
    const midGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, midSize);
    midGrad.addColorStop(0, 'rgba(255, 100, 0, 0.8)');
    midGrad.addColorStop(0.4, 'rgba(255, 69, 0, 0.5)');
    midGrad.addColorStop(1, 'rgba(255, 69, 0, 0)');
    ctx.fillStyle = midGrad;
    ctx.beginPath();
    ctx.arc(0, 0, midSize, 0, Math.PI * 2);
    ctx.fill();

    // --- Outer fire layer (darker red-orange, larger) ---
    const outerSize = size * 0.9;
    const outerGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, outerSize);
    outerGrad.addColorStop(0, 'rgba(255, 80, 0, 0.6)');
    outerGrad.addColorStop(0.5, 'rgba(180, 40, 0, 0.3)');
    outerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.arc(0, 0, outerSize, 0, Math.PI * 2);
    ctx.fill();

    // --- Debris particles (flying shards) ---
    const debrisCount = Math.floor(ex.radius * 3);
    for (let d = 0; d < debrisCount; d++) {
      const angle = (d / debrisCount) * Math.PI * 2 + progress * Math.PI;
      const dist = size * 0.5 + Math.sin(d * 0.7 + Date.now() * 0.01) * 10;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      const pSize = 3 + Math.sin(d * 0.3) * 2;
      ctx.fillStyle = '#ffcc00';
      ctx.beginPath();
      ctx.arc(dx, dy, pSize, 0, Math.PI * 2);
      ctx.fill();
      // Small dark debris
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(dx + 2, dy + 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- Flash burst (bright white ring at peak) ---
    if (progress > 0.1 && progress < 0.3) {
      const flashAlpha = Math.max(0, 1 - (progress - 0.1) / 0.2);
      ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha * 0.4})`;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- Smoke trail (fades out) ---
    if (progress > 0.5) {
      const smokeAlpha = Math.max(0, 1 - (progress - 0.5) / 0.5);
      ctx.fillStyle = `rgba(60, 60, 70, ${smokeAlpha * 0.5})`;
      ctx.beginPath();
      ctx.arc(0, -size * 0.3, size * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  },

  // --- PICKUPS & SUPPLY ITEMS (Real Weapon Power-Up Icons + Sheet Sprites) ---
  drawPickup(ctx, item) {
    ctx.save();
    ctx.translate(Math.floor(item.x), Math.floor(item.y + Math.sin(Date.now() * 0.006) * 4));
    ctx.imageSmoothingEnabled = false;

    // --- Weapon Power-Up Icons (Procedural Pixel-Art) ---
    if (item.type === 'HMG' || item.type === 'SHOTGUN' || item.type === 'ROCKET') {
      const weaponColor = item.type === 'HMG' ? '#38bdf8' : item.type === 'SHOTGUN' ? '#ef4444' : '#22c55e';
      const weaponName = item.type === 'HMG' ? 'HMG' : item.type === 'SHOTGUN' ? 'SHOTGUN' : 'ROCKET';

      // Glow aura
      const glowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 20);
      glowGrad.addColorStop(0, `rgba(255, 255, 255, 0.6)`);
      glowGrad.addColorStop(0.5, `rgba(${hexToRgb(weaponColor)}, 0.4)`);
      glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();

      // Weapon body (dark metallic)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-12, -12, 24, 24);
      ctx.strokeStyle = weaponColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(-12, -12, 24, 24);

      // Weapon-specific icon
      if (item.type === 'HMG') {
        // Heavy Machine Gun: belt-fed machine gun with ammo belt
        ctx.fillStyle = weaponColor;
        // Main gun body
        ctx.fillRect(-8, -6, 16, 10);
        // Ammo belt loops
        ctx.fillStyle = '#334155';
        for (let b = -7; b <= 7; b += 4) {
          ctx.fillRect(b, -4, 2, 6);
          ctx.fillRect(b, 2, 2, 6);
        }
        // Barrel
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(8, -3, 6, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(10, -2, 4, 4);
        // Handle/grip
        ctx.fillStyle = '#475569';
        ctx.fillRect(-2, 4, 4, 8);
        // Label
        ctx.fillStyle = '#ffffff';
        ctx.font = '6px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('HMG', 0, 6);
      } else if (item.type === 'SHOTGUN') {
        // Shotgun: pump-action shotgun with dual barrels
        ctx.fillStyle = weaponColor;
        // Main receiver
        ctx.fillRect(-8, -4, 16, 8);
        // Two barrels
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(2, -5, 4, 10);
        ctx.fillRect(6, -5, 4, 10);
        // Pump mechanism
        ctx.fillStyle = '#334155';
        ctx.fillRect(-6, -2, 4, 6);
        // Stock
        ctx.fillStyle = '#475569';
        ctx.fillRect(-2, 2, 4, 8);
        // Label
        ctx.fillStyle = '#ffffff';
        ctx.font = '6px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SG', 0, 6);
      } else {
        // Rocket Launcher: rocket tube with fins
        ctx.fillStyle = weaponColor;
        // Main tube
        ctx.fillRect(-8, -6, 16, 10);
        // Rocket fins
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-8, -4, 4, 8);
        ctx.fillRect(4, -4, 4, 8);
        // Nozzle
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(8, -3, 6, 6);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(10, -2, 4, 4);
        // Grip
        ctx.fillStyle = '#475569';
        ctx.fillRect(-2, 4, 4, 8);
        // Label
        ctx.fillStyle = '#ffffff';
        ctx.font = '6px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('RK', 0, 6);
      }

      // Floating animation bob
      ctx.restore();
      return;
    }

    // --- Non-Weapon Items (Sheet Sprites) ---
    let key = 'item_crate';
    if (item.type === 'MEDAL') key = 'item_medal';
    else if (item.type === 'GRENADE') key = 'item_bomb';
    else if (item.type === 'HEART') key = 'item_heart';
    else if (item.type === 'MEDKIT') key = 'item_medkit';

    const img = SpriteSheet.get(key);
    if (img && img.complete && img.naturalWidth > 0) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = 28 / Math.max(iw, ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.shadowBlur = 8;
      ctx.shadowColor = item.type === 'MEDAL' ? '#facc15' : item.type === 'GRENADE' ? '#ef4444' : item.type === 'HEART' ? '#ef4444' : '#22c55e';
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-14, -14, 28, 28);
      ctx.strokeStyle = '#94a3b8';
      ctx.strokeRect(-14, -14, 28, 28);
    }

    ctx.restore();
  },

  // --- METAL SLUG SV-001 TANK (Scaled Up & Detailed) ---
  drawTank(ctx, tank) {
    ctx.save();
    ctx.translate(Math.floor(tank.x), Math.floor(tank.y));
    if (tank.facing === -1) {
      ctx.scale(-1, 1);
    }
    if (tank.hp <= 0) {
      const wreck = SpriteSheet.get('player_tank_destroyed');
      if (wreck && wreck.complete && wreck.naturalWidth) {
        const wreckWidth = 218;
        const wreckHeight = wreckWidth * (wreck.height / wreck.width);
        const groundLine = tank.height / 2 + 0.5;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(wreck, -wreckWidth / 2, groundLine - wreckHeight, wreckWidth, wreckHeight);
      }
      ctx.restore();
      return;
    }
    const moving = Math.abs(tank.vx) > 5;
    let spriteKey;
    if ((tank.hitAnimTimer || 0) > 0) {
      const frame = Math.min(4, Math.floor((0.42 - tank.hitAnimTimer) / 0.105) + 1);
      spriteKey = 'player_tank_hit_' + Math.max(1, frame);
    } else if ((tank.cannonAnimTimer || 0) > 0) {
      const frame = Math.min(3, Math.floor((0.36 - tank.cannonAnimTimer) / 0.12) + 1);
      spriteKey = 'player_tank_fire_' + Math.max(1, frame);
    } else if ((tank.mgAnimTimer || 0) > 0) {
      const frame = Math.min(5, Math.floor((0.25 - tank.mgAnimTimer) / 0.05) + 1);
      spriteKey = 'player_tank_mg_' + Math.max(1, frame);
    } else if (moving) {
      // The changing source frames make the entire hull bob; keep a single
      // grounded movement pose while the physics moves the tank.
      spriteKey = 'player_tank_move_2';
    } else {
      spriteKey = 'player_tank_idle_1';
    }

    const tankSprite = SpriteSheet.get(spriteKey);
    if (tankSprite && tankSprite.complete && tankSprite.naturalWidth) {
      if (tank.invulnerableTimer > 0 && Math.floor(Date.now() / 60) % 2 === 0) ctx.globalAlpha = 0.6;
      ctx.imageSmoothingEnabled = false;
      const scale = 1.04;
      const drawWidth = 210 * scale;
      const drawHeight = 100 * scale;
      const groundLine = tank.height / 2 + 0.5;
      const drawY = groundLine - drawHeight * 0.84;
      const aiming = Math.abs(tank.cannonAngle || 0) > 0.02;
      let tankFrame = tankSprite;

      // Use a cached barrel-free copy while aiming so the gun rotates instead of doubling up.
      if (aiming) {
        tank._aimSpriteCache = tank._aimSpriteCache || Object.create(null);
        tankFrame = tank._aimSpriteCache[spriteKey];
        if (!tankFrame) {
          tankFrame = document.createElement('canvas');
          tankFrame.width = tankSprite.width; tankFrame.height = tankSprite.height;
          const maskCtx = tankFrame.getContext('2d');
          maskCtx.drawImage(tankSprite, 0, 0);
          const maskX = Math.floor(tankSprite.width * 0.52);
          const maskY = Math.floor(tankSprite.height * 0.24);
          maskCtx.clearRect(maskX, maskY, tankSprite.width - maskX, Math.ceil(tankSprite.height * 0.23));
          tank._aimSpriteCache[spriteKey] = tankFrame;
        }
      }
      ctx.drawImage(tankFrame, -drawWidth / 2, drawY, drawWidth, drawHeight);

      // Rotate the separate main gun with the cannon aim angle.
      if (aiming) {
        ctx.save(); ctx.translate(9, -9); ctx.rotate(tank.cannonAngle);
        ctx.fillStyle = '#172126'; ctx.fillRect(0, -6, 96, 12);
        ctx.fillStyle = '#647078'; ctx.fillRect(10, -2, 74, 4);
        ctx.fillStyle = '#20282c'; ctx.fillRect(86, -8, 18, 16);
        ctx.strokeStyle = '#0b1115'; ctx.lineWidth = 2; ctx.strokeRect(0, -6, 96, 12);
        ctx.restore();
      }

      // Compact muzzle burst follows the rotated barrel at the start of a rocket shot.
      if ((tank.cannonAnimTimer || 0) > 0.24) {
        const pulse = Math.max(0.35, (tank.cannonAnimTimer - 0.24) / 0.12);
        ctx.save(); ctx.translate(9, -9); ctx.rotate(tank.cannonAngle); ctx.translate(104, 0);
        ctx.fillStyle = 'rgba(255,232,120,' + pulse + ')';
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(8, -7); ctx.lineTo(11, -1);
        ctx.lineTo(20, 0); ctx.lineTo(11, 6); ctx.lineTo(8, 3);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,150,45,0.9)';
        ctx.beginPath(); ctx.arc(3, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    // Scale up SV-001 tank by 1.45x
    ctx.scale(1.45, 1.45);

    if (tank.invulnerableTimer > 0 && Math.floor(Date.now() / 60) % 2 === 0) {
      ctx.globalAlpha = 0.6;
    }

    // Articulated caterpillar treads
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-42, 14, 84, 22, 10);
    ctx.fill();

    // Wheels with spin animation (rotate faster when tank moves)
    ctx.fillStyle = '#64748b';
    const wheelAngle = Date.now() * 0.015 + Math.abs(tank.vx) * 0.04;
    for (let i = -30; i <= 30; i += 15) {
      ctx.save();
      ctx.translate(i, 25);
      ctx.rotate(wheelAngle * (tank.facing * -1));
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#334155';
      ctx.fillRect(i - 2, 23, 4, 4);
      ctx.fillStyle = '#64748b';
    }

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.strokeRect(-41, 15, 82, 20);

    // Chassis Armor
    ctx.fillStyle = '#4d5d36';
    ctx.beginPath();
    ctx.roundRect(-36, -10, 72, 26, 6);
    ctx.fill();

    // Highlights & Star
    ctx.fillStyle = '#6b7e4f';
    ctx.fillRect(-32, -8, 64, 4);
    ctx.fillStyle = '#facc15';
    ctx.font = '10px sans-serif';
    ctx.fillText('★ SV-001', -24, 8);

    // Heavy Cannon Barrel
    ctx.fillStyle = '#334155';
    ctx.fillRect(18, 0, 26, 9);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(40, -1, 6, 11);

    // Turret Dome
    ctx.fillStyle = '#3f4e29';
    ctx.beginPath();
    ctx.arc(-2, -10, 18, Math.PI, 0, false);
    ctx.fill();

    // Twin Vulcan Minigun
    ctx.save();
    ctx.translate(6, -14);
    ctx.rotate(tank.cannonAngle);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, -6, 28, 6);
    ctx.fillRect(0, 0, 28, 6);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(26, -7, 6, 8);
    ctx.fillRect(26, -1, 6, 8);

    if (tank.vulcanFlashTimer > 0) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(36, 0, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  },

  // --- REBEL SOLDIERS & BOSS (Scaled Up & Pixel-Shaded) ---
  drawRebelSoldier(ctx, e) {
    const walking = Math.abs(e.vx) > 0.1;

    // Determine animation state
    let animState = 'idle';
    if (!e.isAlive) {
      animState = 'death';
    } else if (e.isThrowing) {
      animState = 'grenade';
    } else if ((e.shootTimer || 0) > 0) {
      animState = 'shoot';
    } else if (e.flashTimer > 0) {
      animState = 'hit';
    } else if (walking) {
      animState = 'walk';
    }

    // Get frame from Anim engine (animations.json), with hardcoded fallback
    let animFrame = null;
    if (Anim && Anim.loaded) {
      animFrame = Anim.getFrame('infantry', animState, e.animTimer);
    }
    let key = animFrame ? animFrame.key : 'enemy_soldier_idle_1';

    const img = SpriteSheet.get(key) || SpriteSheet.get('enemy_soldier_idle_1');
    if (!img || !img.complete || !img.naturalWidth) return;
    ctx.save(); ctx.translate(Math.floor(e.x), Math.floor(e.y));
    if (e.facing === -1) ctx.scale(-1, 1);
    if (e.flashTimer > 0) ctx.filter = 'brightness(1.35)';
    const scale = 0.82; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -img.width * scale / 2, 27 - img.height * scale, img.width * scale, img.height * scale);
    ctx.restore();
  },

  drawShieldSoldier(ctx, e) {
    // Determine animation state
    let animState = 'idle';
    if (!e.isAlive) {
      animState = 'death';
    } else if (e.flashTimer > 0) {
      animState = 'hit';
    } else if (e.attackAnimTimer > 0) {
      animState = 'bash';
    } else if (Math.abs(e.vx) > 20) {
      animState = 'walk';
    }

    // Get frame from Anim engine (animations.json), with hardcoded fallback
    let animFrame = null;
    if (Anim && Anim.loaded) {
      animFrame = Anim.getFrame('shield', animState, e.animTimer);
    }
    let key = animFrame ? animFrame.key : 'enemy_shield_idle_1';

    const img = SpriteSheet.get(key) || SpriteSheet.get('enemy_shield_idle_1');
    if (!img || !img.complete || !img.naturalWidth) return;
    ctx.save(); ctx.translate(Math.floor(e.x), Math.floor(e.y));
    if (e.facing === -1) ctx.scale(-1, 1);
    if (e.flashTimer > 0) ctx.filter = 'brightness(1.35)';
    const scale = 0.82; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -img.width * scale / 2, 27 - img.height * scale, img.width * scale, img.height * scale);
    ctx.restore();
  },
  drawRebelTank(ctx, e) {
    const moving = Math.abs(e.vx || 0) > 5;

    // Determine animation state
    let animState = 'idle';
    if (!e.isAlive) {
      animState = 'death';
    } else if ((e.hitAnimTimer || 0) > 0) {
      animState = 'hit';
    } else if ((e.attackAnimTimer || 0) > 0) {
      animState = 'attack';
    } else if (moving) {
      animState = 'move';
    }

    // Get frame from Anim engine (animations.json), with hardcoded fallback
    let animFrame = null;
    if (Anim && Anim.loaded) {
      animFrame = Anim.getFrame('tank', animState, e.animTimer);
    }
    let spriteKey = animFrame ? animFrame.key : 'enemy_tank_idle_1';

    const img = SpriteSheet.get(spriteKey);
    if (!img) return;

    const scale = 1.04;
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;

    // Pivot w centrum klatki — per-klatka, więc różne rozmiary = przesunięcie
    const pivotX = img.naturalWidth / 2 * scale;
    const pivotY = img.naturalHeight * 0.6 * scale;

    // Losowy offset renderowania — czołg "krzywo się porusza" przez przesuwanie
    const shake = moving ? (Math.sin(Date.now() / 40) * 2 + (Math.random() - 0.5) * 2) : 0;
    const shakeY = moving ? Math.cos(Date.now() / 60) * 1.5 : 0;

    ctx.save();
    ctx.translate(Math.floor(e.x + shake), Math.floor(e.y + shakeY));
    if (e.facing === -1) ctx.scale(-1, 1);
    if (e.flashTimer > 0) ctx.filter = 'brightness(1.4)';
    ctx.imageSmoothingEnabled = false;
    const groundLine = (e.height || 70) / 2 + 0.5;
    const drawY = groundLine - h * 0.84;
    ctx.drawImage(img, -pivotX, drawY - pivotY, w, h);
    ctx.restore();
  },

  // --- HAVOC SPRITE — draws one hover frame from havoc_sheet.png within the current ctx transform ---
  drawHavocSprite(ctx, e, sheet) {
    // Animate through 6 idle frames
    const hoverStep = (Math.floor(Date.now() / 100) % 6) + 1;
    const frame = HAVOC_FRAMES[hoverStep - 1];
    const manifest = HAVOC_SPRITE_META[`havoc_idle${hoverStep}`];
    const scale = manifest ? manifest.scale : 0.7;

    const w = frame.w * scale;
    const h = frame.h * scale;

    const pivotSourceX = manifest ? manifest.pivotX : frame.w / 2;
    const pivotSourceY = manifest ? manifest.pivotY : frame.h * 0.6;
    const pivotX = pivotSourceX * scale;
    const pivotY = pivotSourceY * scale;
    const drawY = -pivotY;

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(
      sheet,
      frame.x, frame.y, frame.w, frame.h,
      -pivotX, drawY, w, h
    );

    // Rotor wobble — suggest spinning main rotor
    const phase = (e.animTimer || 0) * 40;
    const wobble = Math.sin(phase) * 2;
    const rotorCX = -pivotX + (frame.w * 0.5) * scale;
    const rotorCY = drawY + (frame.h * 0.18) * scale;
    const rotorW = (frame.w * 0.45) * scale;
    const rotorH = 4 * scale;
    ctx.save();
    ctx.translate(rotorCX, rotorCY);
    ctx.rotate(wobble * 0.05);
    ctx.drawImage(
      sheet,
      frame.x + frame.w * 0.3, frame.y + 6, frame.w * 0.4, 4,
      -rotorW / 2, -rotorH / 2, rotorW, rotorH
    );
    ctx.restore();

    // Red flash when hit
    if ((e.hitAnimTimer || 0) > 0) {
      ctx.fillStyle = 'rgba(255, 60, 60, 0.5)';
      ctx.fillRect(-pivotX, drawY, w, h);
    }

    return true;
  },

  drawHelicopter(ctx, e) {
    ctx.save();
    ctx.translate(Math.floor(e.x), Math.floor(e.y));
    if (e.facing === -1) ctx.scale(-1, 1);
    if (e.flashTimer > 0) ctx.filter = 'brightness(2)';

    // Get frame from Anim engine (animations.json), with hardcoded fallback
    let animFrame = null;
    if (Anim && Anim.loaded) {
      animFrame = Anim.getFrame('helicopter', 'hover', e.animTimer);
    }
    const spriteKey = animFrame ? animFrame.key : 'helicopter_hover1';

    const spriteImg = SpritePadder.pad(spriteKey);
    const isCanvas = spriteImg && spriteImg.tagName === 'CANVAS';
    const ready = isCanvas ? true : (!!spriteImg && spriteImg.complete);
    const w0 = spriteImg ? (spriteImg.width || 0) : 0;
    const h0 = spriteImg ? (spriteImg.height || 0) : 0;

    if (spriteImg && ready && w0 > 0 && h0 > 0) {
      const manifest = HELICOPTER_SPRITE_META[spriteKey];
      const scale = manifest ? manifest.scale : 1.45;
      ctx.imageSmoothingEnabled = scale < 1;
      if (ctx.imageSmoothingEnabled && 'imageSmoothingQuality' in ctx) {
        ctx.imageSmoothingQuality = 'high';
      }

      const w = spriteImg.width * scale;
      const h = spriteImg.height * scale;

      // SpritePadder adds 12 transparent pixels on every side, so convert the
      // original-image pivot to padded-image coordinates before positioning.
      const pad = 12;
      const pivotSourceX = manifest ? manifest.pivotX + pad : spriteImg.width / 2;
      const pivotSourceY = manifest ? manifest.pivotY + pad : spriteImg.height;
      const pivotX = pivotSourceX * scale;
      const pivotY = pivotSourceY * scale;
      const yOffset = manifest ? manifest.yOffset * scale : 0;

      // Align sprite pivot (fuselage center) to helicopter position
      const drawY = -pivotY + yOffset;
      // Mask only the original rotor pixels, then redraw those same pixels with
      // a tiny wobble. This preserves the sprite's own rotor and never adds blades.
      e._rotorlessFrames = e._rotorlessFrames || Object.create(null);
      let rotorless = e._rotorlessFrames[spriteKey];
      if (!rotorless) {
        rotorless = document.createElement('canvas');
        rotorless.width = spriteImg.width; rotorless.height = spriteImg.height;
        const rotorCtx = rotorless.getContext('2d');
        rotorCtx.drawImage(spriteImg, 0, 0);
        // The source blade sits just above the mast at padded y=17–19.
        rotorCtx.clearRect(30, 17, 122, 3);
        e._rotorlessFrames[spriteKey] = rotorless;
      }
      ctx.drawImage(rotorless, -pivotX, drawY, w, h);

      // Reuse the source rotor strip and shift it by less than a pixel, with
      // only a slight alternating tilt to suggest motion at pixel-art scale.
      const rotorX = 30;
      const rotorY = 17;
      const rotorWidth = 122;
      const rotorHeight = 3;
      const mastX = 82;
      const mastY = 18;
      const phase = (e.animTimer || 0) * 32;
      const sideShift = Math.sin(phase + Math.PI / 2) * 0.45;
      const verticalShift = Math.sin(phase) * 0.45;
      const mastWorldX = (mastX - pivotSourceX) * scale;
      const mastWorldY = drawY + mastY * scale;
      ctx.save();
      ctx.translate(mastWorldX + sideShift, mastWorldY + verticalShift);
      ctx.drawImage(
        spriteImg,
        rotorX, rotorY, rotorWidth, rotorHeight,
        (rotorX - mastX) * scale, (rotorY - mastY) * scale,
        rotorWidth * scale, rotorHeight * scale
      );
      ctx.restore();
    }

    if (e.type === 'HELICOPTER_MINIGUN' && e.attackCooldown > 0.38) {
      ctx.fillStyle = '#fff1a8'; ctx.shadowColor = '#ff9b21'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(42, 8, 7 + Math.sin(Date.now() * 0.08) * 2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  },

  // --- HELICOPTER ROCKET — hover + rocket salvo ---
  drawHelicopterRocket(ctx, e) {
    this.drawHelicopter(ctx, e);
    return;
    ctx.save();
    ctx.translate(Math.floor(e.x), Math.floor(e.y));
    if (e.facing === -1) ctx.scale(-1, 1);
    ctx.scale(1.45, 1.45);
    if (e.flashTimer > 0) ctx.filter = 'brightness(2)';

    const bladeOffset = Math.sin(Date.now() * 0.05) * 45;

    // Rotor blades — shaded with outline
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-bladeOffset, -26);
    ctx.lineTo(bladeOffset, -26);
    ctx.stroke();

    // Main rotor hub
    ctx.fillStyle = '#334155';
    ctx.fillRect(-3, -26, 6, 8);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-3, -20, 6, 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-3, -26, 6, 8);

    // Fuselage — shaded with outline
    ctx.fillStyle = '#3f4f34';
    ctx.beginPath();
    ctx.ellipse(0, -6, 32, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(0, -6, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -6, 32, 16, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Rocket pod under fuselage — shaded with outline
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-22, 2, 44, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-22, 6, 44, 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-22, 2, 44, 10);
    // Rocket nozzles
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-18, 6, 6, 4);
    ctx.fillRect(12, 6, 6, 4);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-18, 8, 6, 2);
    ctx.fillRect(12, 8, 6, 2);

    // Cockpit detail
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(14, -8, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(14, -8, 12, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Tail boom — shaded with outline
    ctx.fillStyle = '#3f4f34';
    ctx.fillRect(-45, -10, 20, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-45, -8, 20, 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-45, -10, 20, 6);

    // Tail fin
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-48, -18, 5, 18);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-48, -18, 5, 18);

    // Landing skids — shaded with outline
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-10, 6, 22, 8);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, 10, 22, 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, 6, 22, 8);

    ctx.restore();
  },

  // --- HELICOPTER MINIGUN — hover + twin minigun ---
  drawHelicopterMinigun(ctx, e) {
    this.drawHelicopter(ctx, e);
    return;
    ctx.save();
    ctx.translate(Math.floor(e.x), Math.floor(e.y));
    if (e.facing === -1) ctx.scale(-1, 1);
    ctx.scale(1.45, 1.45);
    if (e.flashTimer > 0) ctx.filter = 'brightness(2)';

    const bladeOffset = Math.sin(Date.now() * 0.05) * 45;

    // Rotor blades — shaded with outline
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-bladeOffset, -26);
    ctx.lineTo(bladeOffset, -26);
    ctx.stroke();

    // Main rotor hub — shaded with outline
    ctx.fillStyle = '#334155';
    ctx.fillRect(-3, -26, 6, 8);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-3, -20, 6, 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-3, -26, 6, 8);

    // Fuselage — shaded with outline
    ctx.fillStyle = '#3f4f34';
    ctx.beginPath();
    ctx.ellipse(0, -6, 32, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(0, -6, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -6, 32, 16, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Twin minigun barrels under the helicopter — shaded with outline
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-18, 0, 10, 6);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(-18, 3, 10, 3);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-18, 0, 10, 6);
    ctx.fillRect(8, 0, 10, 6);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(8, 3, 10, 3);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 0, 10, 6);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-12, 4, 4, 2);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-12, 5, 4, 1);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-12, 4, 4, 2);
    ctx.fillRect(14, 4, 4, 2);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(14, 5, 4, 1);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 4, 4, 2);

    // Cockpit detail — shaded with outline
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(14, -8, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(14, -8, 12, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Tail boom — shaded with outline
    ctx.fillStyle = '#3f4f34';
    ctx.fillRect(-45, -10, 20, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-45, -8, 20, 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-45, -10, 20, 6);

    // Tail fin — shaded with outline
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-48, -18, 5, 18);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-48, -18, 5, 18);

    // Landing skids — shaded with outline
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-10, 6, 22, 8);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, 10, 22, 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, 6, 22, 8);

    ctx.restore();
  },

  // --- ARTILLERY — stationary shelling piece ---
  drawArtillery(ctx, e) {
    ctx.save();
    ctx.translate(Math.floor(e.x), Math.floor(e.y));
    if (e.facing === -1) ctx.scale(-1, 1);
    ctx.scale(1.45, 1.45);
    if (e.flashTimer > 0) ctx.filter = 'brightness(2)';

    // Artillery platform base — shaded with outline
    ctx.fillStyle = '#27272a';
    ctx.beginPath();
    ctx.roundRect(-30, 8, 60, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-30, 10, 60, 8, 4);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-30, 8, 60, 14, 4);
    ctx.stroke();

    // Gun barrel pointing at the player — shaded with outline
    ctx.fillStyle = '#1c1917';
    const barrelLen = 34;
    ctx.fillRect(e.facing === 1 ? 0 : -barrelLen, -6, barrelLen, 8);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(e.facing === 1 ? barrelLen - 4 : -4, -3, 4, 14);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(e.facing === 1 ? 0 : -barrelLen, -6, barrelLen, 8);

    // Gun mount detail
    ctx.fillStyle = '#71717a';
    ctx.fillRect(e.facing === 1 ? barrelLen - 6 : -6, -4, 6, 12);
    ctx.fillStyle = '#334155';
    ctx.fillRect(e.facing === 1 ? barrelLen - 4 : -4, -2, 4, 8);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(e.facing === 1 ? barrelLen - 6 : -6, -4, 6, 12);

    // Wheels — shaded with outline
    ctx.fillStyle = '#44403c';
    ctx.beginPath();
    ctx.arc(-18, 18, 8, 0, Math.PI * 2);
    ctx.arc(18, 18, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-18, 18, 4, 0, Math.PI * 2);
    ctx.arc(18, 18, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-18, 18, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(18, 18, 8, 0, Math.PI * 2);
    ctx.stroke();

    // Muzzle flash — shaded with outline
    if (e.flashTimer > 0) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(e.facing === 1 ? barrelLen : -barrelLen, -2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  },

  drawPOW(ctx, pow) {
    ctx.save();
    ctx.translate(Math.floor(pow.x), Math.floor(pow.y));
    if (pow.facing === -1) ctx.scale(-1, 1);

    // Determine animation state
    let animState = 'idle';
    if (pow.isFreed && pow.fleeTimer < 1.0) {
      animState = 'release';
    } else if (pow.isFreed) {
      animState = 'walk';
    }

    // Get frame from Anim engine (animations.json), with hardcoded fallback
    let animFrame = null;
    if (Anim && Anim.loaded) {
      animFrame = Anim.getFrame('prisoner', animState, pow.animTimer || 0);
    }
    const key = animFrame ? animFrame.key : 'prisoner_idle_1';
    const image = SpriteSheet.get(key);
    if (image && image.complete && image.naturalWidth) {
      ctx.imageSmoothingEnabled = false;
      const scale = 0.88;
      const drawW = image.width * scale;
      const drawH = image.height * scale;
      const groundLine = 30; // POW.y is authored about 30px above the supporting platform.

      if (!pow.isFreed) {
        // Iron bars frame the captive without obscuring his face.
        ctx.strokeStyle = '#20252a';
        ctx.lineWidth = 3;
        for (const barX of [-35, -22, 22, 35]) {
          ctx.beginPath(); ctx.moveTo(barX, groundLine - 82); ctx.lineTo(barX, groundLine - 2); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(-39, groundLine - 78); ctx.lineTo(39, groundLine - 78); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-39, groundLine - 5); ctx.lineTo(39, groundLine - 5); ctx.stroke();
      }

      ctx.drawImage(image, -drawW / 2, groundLine - drawH + 3, drawW, drawH);
      if (!pow.isFreed) {
        // Foreground cage edges reinforce the captive silhouette.
        ctx.strokeStyle = '#20252a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-35, groundLine - 82); ctx.lineTo(-35, groundLine - 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(35, groundLine - 82); ctx.lineTo(35, groundLine - 2); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    ctx.scale(1.45, 1.45); // Keep the procedural fallback at its existing scale.
    if (pow.isFreed) {
      // Freed POW — white flag with outline
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(-7, 6, 6, 15);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-7, 10, 6, 11);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, 6, 6, 15);
      ctx.fillRect(1, 6, 6, 15);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1, 10, 6, 11);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 6, 6, 15);

      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(-8, -8, 16, 14);
      ctx.fillStyle = '#e2b388';
      ctx.fillRect(-8, -5, 16, 7);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, -8, 16, 14);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-8, -12, 16, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-8, -9, 16, 10);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, -12, 16, 16);
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(-7, -22, 14, 5);
      ctx.fillStyle = '#e2b388';
      ctx.fillRect(-7, -21, 14, 3);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, -22, 14, 5);

      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(4, -18, 12, 5);
      ctx.fillStyle = '#e2b388';
      ctx.fillRect(4, -17, 12, 3);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, -18, 12, 5);
      ctx.fillStyle = '#71717a';
      ctx.fillRect(12, -22, 5, 8);
      ctx.fillStyle = '#44403c';
      ctx.fillRect(12, -21, 5, 6);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(12, -22, 5, 8);
    } else {
      // Tied POW — blue ropes with outline
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(-7, 6, 14, 15);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-7, 10, 14, 11);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, 6, 14, 15);

      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(-7, -8, 14, 14);
      ctx.fillStyle = '#e2b388';
      ctx.fillRect(-7, -5, 14, 7);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, -8, 14, 14);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-8, -4, 16, 3);
      ctx.fillStyle = '#c2411c';
      ctx.fillRect(-8, -3, 16, 2);
      ctx.fillRect(-8, 2, 16, 3);
      ctx.fillStyle = '#a5381c';
      ctx.fillRect(-8, 3, 16, 2);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, -4, 16, 3);
      ctx.strokeRect(-8, 2, 16, 3);

      ctx.fillStyle = '#facc15';
      ctx.fillRect(-7, -12, 14, 14);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-7, -9, 14, 8);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, -12, 14, 14);
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(-6, -20, 12, 5);
      ctx.fillStyle = '#e2b388';
      ctx.fillRect(-6, -19, 12, 3);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-6, -20, 12, 5);

      // Rope binding
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-3, -28, 6, 50);
      ctx.fillStyle = '#5a280c';
      ctx.fillRect(-3, -25, 6, 45);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-3, -28, 6, 50);
    }

    ctx.restore();
  },

  // --- HAVOC BOSS — draws Havoc with idle animation from extracted frame PNGs ---
  drawHavocBoss(ctx, boss) {
    ctx.save();

    const flipped = boss.facing === -1;

    // Idle hover — 6 frames from havoc_frames/havoc_idle_1..6.png
    const spritePrefix = 'havoc_idle';
    const frameCount = 6;
    const animRateMs = 150; // 150ms per frame — slow hover

    // Pick current frame based on game timer (animTimer), not wall-clock
    const step = (Math.floor((boss.animTimer || 0) * (1000 / animRateMs)) % frameCount) + 1;
    const spriteKey = `${spritePrefix}${step}`;
    const img = SpriteSheet.get(spriteKey);

    if (!img || !img.complete || img.naturalWidth === 0) {
      // Fallback to idle1
      const fallbackImg = SpriteSheet.get('havoc_idle1');
      if (fallbackImg && fallbackImg.complete && fallbackImg.naturalWidth > 0) {
        this._drawHavocFrame(ctx, fallbackImg, 'havoc_idle1', flipped);
      }
      ctx.restore();
      return;
    }

    this._drawHavocFrame(ctx, img, spriteKey, flipped);

    // Rotor wobble — small detail
    const phase = (boss.animTimer || 0) * 40;
    const wobble = Math.sin(phase) * 3;
    const meta = HAVOC_SPRITE_META[spriteKey] || { pivotX: 88, pivotY: 52, scale: 0.7 };
    const scale = meta.scale * 1.5;
    const pivotX = meta.pivotX * scale;
    const pivotY = meta.pivotY * scale;
    const drawY = -pivotY;
    const rotorCX = -pivotX + img.naturalWidth * 0.5 * scale;
    const rotorCY = drawY + (img.naturalHeight * 0.18) * scale;
    const rotorW = (img.naturalWidth * 0.45) * scale;
    const rotorH = 5 * scale;
    ctx.save();
    ctx.translate(rotorCX, rotorCY);
    if (flipped) ctx.scale(-1, 1);
    ctx.rotate(wobble * 0.05);
    ctx.drawImage(
      img,
      img.naturalWidth * 0.25, img.naturalHeight * 0.05,
      img.naturalWidth * 0.5, 4,
      -rotorW / 2, -rotorH / 2, rotorW, rotorH
    );
    ctx.restore();

    // Red flash when hit — covers exactly the sprite area
    if ((boss.flashTimer || 0) > 0) {
      const meta = HAVOC_SPRITE_META[spriteKey] || { pivotX: 88, pivotY: 52, scale: 0.7 };
      const scale = meta.scale * 1.5;
      const pivotX = meta.pivotX * scale;
      const pivotY = meta.pivotY * scale;
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      const drawY = -pivotY;
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ff2a2a';
      ctx.fillRect(-pivotX, drawY, w, h);
      ctx.restore();
    }

    ctx.restore();
  },

  // Helper: draw a single Havoc frame with pivot and mirror support
  _drawHavocFrame(ctx, img, spriteKey, flipped) {
    const meta = HAVOC_SPRITE_META[spriteKey] || { pivotX: 88, pivotY: 52, scale: 0.7 };
    const scale = meta.scale * 1.5;
    const pivotX = meta.pivotX * scale;
    const pivotY = meta.pivotY * scale;
    const drawY = -pivotY;

    if (flipped) ctx.scale(-1, 1);

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, -pivotX, drawY, img.naturalWidth * scale, img.naturalHeight * scale);
    ctx.imageSmoothingEnabled = false;
  },

  drawBoss(ctx, boss) {
    // Havoc is the only boss — drawn with extracted frame PNGs
    ctx.save();
    ctx.translate(Math.floor(boss.x), Math.floor(boss.y));
    this.drawHavocBoss(ctx, boss);
    ctx.restore();
  },

  // --- BATTLE GATE (Lockdown Barrier & Flashing Metal Slug "GO!" Banner) ---
  drawBattleGate(ctx, gate) {
    if (!gate) return;
    if (gate.active && !gate.isCleared) {
      ctx.save();
      // Glowing Red Laser Barrier
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 6;
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(gate.barrierX, 60);
      ctx.lineTo(gate.barrierX, 480);
      ctx.stroke();

      // Laser grid lines
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.lineWidth = 2;
      for (let y = 80; y <= 460; y += 30) {
        ctx.beginPath();
        ctx.moveTo(gate.barrierX - 8, y);
        ctx.lineTo(gate.barrierX + 8, y);
        ctx.stroke();
      }

      // Barrier Pylon posts
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(gate.barrierX - 10, 50, 20, 30);
      ctx.fillRect(gate.barrierX - 10, 450, 20, 30);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(gate.barrierX - 6, 56, 12, 10);
      ctx.fillRect(gate.barrierX - 6, 456, 12, 10);

      ctx.restore();
    } else if (gate.clearBannerTimer > 0) {
      // Golden Flashing Metal Slug >> GO! >> Banner
      ctx.save();
      const alpha = Math.min(1, gate.clearBannerTimer);
      const pulse = Math.sin(Date.now() * 0.015) > 0 ? 1 : 0.6;
      ctx.fillStyle = `rgba(250, 204, 21, ${pulse * alpha})`;
      ctx.font = '24px "Press Start 2P", monospace';
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#f59e0b';
      ctx.fillText('>> GO! >>', gate.barrierX - 120, 260);
      ctx.restore();
    }
  },

  // --- FLOATING COMBAT TEXT & SCORE POPS ---
  drawFloatingText(ctx, ft) {
    ctx.save();
    ctx.font = 'bold 13px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = ft.color || '#ffcc00';
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#000000';
    ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
};

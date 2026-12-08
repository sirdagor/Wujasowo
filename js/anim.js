/**
 * METAL SLUG ANIMATION ENGINE
 * Odtwarza animacje zdefiniowane w assets/sprites/animations.json
 * z bezpiecznym fallbackiem (brak crasha, brak czarnego kwadratu).
 */

const Anim = {
  data: null, // { version, entities: { id: { sheet, anims: {...} } } }
  loaded: false,

  async load() {
    try {
      const resp = await fetch('assets/sprites/animations.json');
      if (resp.ok) {
        this.data = await resp.json();
        this.loaded = true;
        console.log('[Anim] loaded', Object.keys(this.data.entities || {}).length, 'entities');
      } else {
        throw new Error('animations.json not ok');
      }
    } catch (e) {
      console.warn('[Anim] load failed, using hardcoded fallbacks:', e);
      this.data = { version: 1, entities: {} };
      this.loaded = true;
    }
  },

  // Zwraca definicję bytu lub null
  getEntityDef(entityId) {
    return this.data?.entities?.[entityId] || null;
  },

  // Zwraca definicję animacji dla danego bytu i stanu lub null
  getAnimDef(entityId, state) {
    const e = this.getEntityDef(entityId);
    if (!e) return null;
    return e.anims?.[state] || null;
  },

  // Zwraca pierwszą dostępną klatkę dla danego bytu z jakiegokolwiek stanu
  // Używane jako fallback gdy brakuje konkretnego stanu (np. nowy wrog z panelu)
  getAnyFrame(entityId, time) {
    const e = this.getEntityDef(entityId);
    if (!e || !e.anims) return null;
    for (const [state, def] of Object.entries(e.anims)) {
      if (def.frames && def.frames.length > 0) {
        const result = this._frameFromDef(def, time);
        if (result) return result;
      }
    }
    return null;
  },

  // Główna funkcja: zwraca { key, img, index } lub null
  // entityId — klucz bytu w animations.json (np. 'badziejek', 'infantry')
  // state — stan animacji (np. 'idle', 'run', 'shoot')
  // time — czas w sekundach (animTimer, Date.now()/1000 itp.)
  getFrame(entityId, state, time) {
    const def = this.getAnimDef(entityId, state);
    if (!def || !def.frames || def.frames.length === 0) {
      // Fallback do idle tego samego bytu
      const idleDef = this.getAnimDef(entityId, 'idle');
      if (idleDef && idleDef.frames && idleDef.frames.length > 0) {
        return this._frameFromDef(idleDef, time);
      }
      // Fallback do pierwszej dostępnej klatki dla tego bytu
      return this.getAnyFrame(entityId, time);
    }
    return this._frameFromDef(def, time);
  },

  _frameFromDef(def, time) {
    const frames = def.frames;
    const count = frames.length;
    if (count === 0) return null;

    const fps = def.fps || 8;
    const loop = def.loop !== false;

    let index;
    if (loop) {
      index = Math.floor(time * fps) % count;
    } else {
      index = Math.min(count - 1, Math.floor(time * fps));
    }

    const key = frames[index];
    const img = SpriteSheet.get(key);
    if (!img || !img.complete || img.naturalWidth === 0) {
      console.warn('[Anim] missing image for key:', key);
      return null;
    }
    return { key, img, index };
  }
};

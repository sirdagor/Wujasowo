/**
 * METAL SLUG HERO DEFINITIONS
 * Badziejek, Alsoomese, Marewik
 */

const HEROES = {
  BADZIEJEK: {
    id: 'BADZIEJEK',
    name: 'BADZIEJEK',
    nickname: 'THE CHARISMATIC RECKONER',
    portrait: 'assets/portraits/badziejek.png',
    weaponImg: 'assets/portraits/weapon_badziejek.png',
    quote: [
      'MAŁY WZROST.',
      'CHARYZMA.',
      'WIELKI UŚMIECH.',
      'DUŻE PLANY.'
    ],
    weaponTitle: 'KARABIN MASZYNOWY (FUTURYSTYCZNY)',
    weaponDesc: 'Futuristic Blue Plasma Rifle with high fire rate',
    themeColor: '#38bdf8', // Cyan Blue
    glowColor: 'rgba(56, 189, 248, 0.6)',
    stats: {
      speed: 95,      // ★★★★★
      fireRate: 95,   // ★★★★★
      damage: 65,     // ★★★☆☆
      defense: 65     // ★★★☆☆
    },
    bulletType: 'PLASMA_BLUE',
    speedMultiplier: 1.15,
    baseFireRate: 0.12,
    baseDamage: 1.5,
    specialName: 'SZARŻA / PLASMA OVERDRIVE',
    specialDesc: 'Hyper-speed spray + double fire rate with energy aura [Q]',
    specialDuration: 6.0,
    specialQuote: 'CO OBRAŻASZ?',
    bonusLives: 1
  },

  ALSOOMESE: {
    id: 'ALSOOMESE',
    name: 'ALSOOMESE',
    nickname: 'THE DEADLY INGENIOUS',
    portrait: 'assets/portraits/alsoomese.png',
    weaponImg: 'assets/portraits/weapon_alsoomese.png',
    quote: [
      'PIĘKNA.',
      'SPRYTNA.',
      'NIEBEZPIECZNA.',
      'ZAWSZE.'
    ],
    weaponTitle: 'DZIAŁO LASEROWE',
    weaponDesc: 'Heavy High-Energy Laser Cannon (Pierces Riot Shields)',
    themeColor: '#f43f5e', // Hot Pink / Magenta
    glowColor: 'rgba(244, 63, 94, 0.6)',
    stats: {
      speed: 75,      // ★★★★☆
      fireRate: 65,   // ★★★☆☆
      damage: 100,    // ★★★★★
      defense: 70     // ★★★☆☆
    },
    bulletType: 'LASER_PINK',
    speedMultiplier: 1.0,
    baseFireRate: 0.22,
    baseDamage: 3.5,
    bonusLives: 1,
    specialName: 'SZARŻA / LASER BEAM SURGE',
    specialDesc: 'Piercing mega laser beam that obliterates enemy ranks [Q]',
    specialDuration: 5.0,
    specialQuote: 'GIŃCIE PARÓWCZAKI',
  },

  MAREWIK: {
    id: 'MAREWIK',
    name: 'MAREWIK',
    nickname: 'THE SILENT TACTICIAN',
    portrait: 'assets/portraits/marewik.png',
    weaponImg: 'assets/portraits/weapon_marewik.png',
    quote: [
      'CISZA.',
      'TAKTYKA.',
      'KAMUFLAŻ.',
      'ZAWSZE.'
    ],
    weaponTitle: 'CIĘŻKI KARABIN (FUTURYSTYCZNY)',
    weaponDesc: 'Tactical Heavy Machine Gun with armor-piercing slugs',
    themeColor: '#22c55e', // Emerald Green
    glowColor: 'rgba(34, 197, 94, 0.6)',
    stats: {
      speed: 70,      // ★★★☆☆
      fireRate: 80,   // ★★★★☆
      damage: 85,     // ★★★★☆
      defense: 100    // ★★★★★ (Extra life & Ghillie stealth)
    },
    bulletType: 'PLASMA_GREEN',
    speedMultiplier: 0.98,
    baseFireRate: 0.16,
    baseDamage: 2.4,
    bonusLives: 1,
    hasGhillieCamo: true, // Camouflage bush when ducking
    specialName: 'SZARŻA / TACTICAL OVERCHARGE',
    specialDesc: 'Ghillie stealth invulnerability & armor-piercing green slugs [Q]',
    specialDuration: 6.0,
    specialQuote: 'PORA NA HEBATKĘ',
  }
};

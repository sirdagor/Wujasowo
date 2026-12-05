// ============================================================================
// SUN LENS FLARE CONFIG — edytuj pozycje słońca dla każdego sektora/biomu
// x = % szerokości ekranu (0-1), y = % wysokości ekranu (0-1)
// ============================================================================
const SUN_CONFIG = {
  enabled: true,
  // Pozycje słońca per sektor (12 sektorów × 2 biomy każdy)
  positions: [
    { x: 0.51, y: 0.27 }, // Sektor 0: Sawanna
    { x: 0.51, y: 0.27 }, // Sektor 1: Sawanna
    { x: 0.51, y: 0.29 }, // Sektor 2: Plaża
    { x: 0.51, y: 0.29 }, // Sektor 3: Plaża
    { x: 0.51, y: 0.29 }, // Sektor 4: Zatoka Piratów
    { x: 0.51, y: 0.29 }, // Sektor 5: Zatoka Piratów
    { x: 0.52, y: 0.29 }, // Sektor 6: Wioska w Dżungli
    { x: 0.52, y: 0.29 }, // Sektor 7: Wioska w Dżungli
    { x: 0.51, y: 0.30 }, // Sektor 8: Ruiny w Dżungli
    { x: 0.51, y: 0.30 }, // Sektor 9: Ruiny w Dżungli
    { x: 0.70, y: 0.37 }, // Sektor 10: Świątynia w Dżungli
    { x: 0.70, y: 0.37 }, // Sektor 11: Świątynia w Dżungli
  ],
  // Tryb debugowania: F1 włącza przeciąganie słońca myszką, wyświetla współrzędne
  debug: false,
  dragOffsetX: 0,
  dragOffsetY: 0,
};

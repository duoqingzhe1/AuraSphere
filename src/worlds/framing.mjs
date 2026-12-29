// Focal points in the uncropped, top-left origin photograph.
const subject = {
  'kyoto-rain': [0.828, 0.42],      // Golden Pavilion
  'aurora-fjord': [0.223, 0.45],    // summit
  'abyssal-glow': [0.205, 0.51],    // 03A, shoal lit from the cleft
  'golden-coast': [0.223, 0.505],   // sun
  'alpine-hearth': [0.166, 0.52],   // hearth
  'garden-eaves': [0.592, 0.50],    // lit lattice, eave and its reflection
  'mountain-cat': [0.669, 0.61],    // cat and lamp together on a phone
  'neotokyo-glass': [0.855, 0.48],  // tower
};

// Normalized source rectangle shared by WebGL and Canvas. Keep the horizon
// stable and zoom only enough to cover the surface. A tall display needs a
// deliberate subject crop, while on wide screens we keep the edge context.
export function photoFrame(id, viewportW, viewportH, sourceW, sourceH) {
  const [fx, fy] = subject[id] || [0.5, 0.5];
  const ratio = (viewportW / viewportH) / (sourceW / sourceH);
  const w = Math.min(1, ratio);
  const h = Math.min(1, 1 / ratio);
  const centered = Math.min(1 - w, Math.max(0, fx - w * 0.5));
  const narrow = Math.max(0, Math.min(1, (0.88 - w) / 0.50));
  const wide = (1 - w) * (id === 'aurora-fjord' ? 0.58 : fx);
  return [wide + (centered - wide) * narrow, (1 - h) * fy, w, h];
}

// In portrait the controls occupy the lower half. Fit the scene between
// the glass bars and fade its edges behind them. Texture coordinates outside
// the frame are intentional. Immersive mode always uses photoFrame instead.
export function portraitFrame(id, width, height, sourceW, sourceH, folded = false) {
  if (width < 320 || width > 768 || height < 560 || width >= height) return null;
  const quiet = id === 'mountain-cat' || id === 'garden-eaves';
  const top = id === 'kyoto-rain' ? 106 : folded ? 61 : 44;
  // With the settings open, bring the cat, lamp and shoreline above them.
  const controls = height > 740 ? 250 : 218;
  const bottom = height - (folded ? 160 : controls + (quiet ? 94 : 0));
  const viewH = Math.max(bottom - top, width * sourceH / sourceW);
  const [x, , w] = photoFrame(id, width, viewH, sourceW, sourceH);
  return [x, -top / viewH, w, height / viewH];
}

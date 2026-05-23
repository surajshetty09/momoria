// ── Mood to color palette ───────────────────────────────────────────────────
export const MOOD_PALETTES = [
  // 1-2: Deep sorrow — indigo/midnight
  { center: '#2D1B4E', petals: ['#4A2870','#5D3580','#3D2060'], stem: '#2A3D1A', leaf: '#2D4A1E' },
  // 3-4: Low — dusty rose / muted
  { center: '#6B3A4A', petals: ['#9B5A6A','#B06878','#7A4455'], stem: '#3A4A1A', leaf: '#3D5A22' },
  // 5: Neutral — soft lavender
  { center: '#5A4A7A', petals: ['#8A7AAA','#9D8EBB','#7A6A9A'], stem: '#3A5020', leaf: '#4A6028' },
  // 6-7: Good — warm amber/gold
  { center: '#8B5E00', petals: ['#D4920A','#E8A820','#C07A00'], stem: '#3A5820', leaf: '#4A6E28' },
  // 8-9: Happy — warm coral/peach
  { center: '#9B3A2A', petals: ['#E86040','#F07855','#D04A30'], stem: '#2A5020', leaf: '#387025' },
  // 10: Euphoric — golden/champagne
  { center: '#7A5A00', petals: ['#F0C040','#FFD860','#E8B020'], stem: '#2A5818', leaf: '#3A6E20' },
];

export function moodPalette(mood) {
  const idx = mood <= 2 ? 0 : mood <= 4 ? 1 : mood === 5 ? 2 : mood <= 7 ? 3 : mood <= 9 ? 4 : 5;
  return MOOD_PALETTES[idx];
}

export function moodEmoji(mood) {
  if (mood <= 2) return '😔';
  if (mood <= 4) return '😕';
  if (mood === 5) return '😐';
  if (mood <= 7) return '🙂';
  if (mood <= 9) return '😊';
  return '🤩';
}

export function moodLabel(mood) {
  if (mood <= 2) return 'Struggling';
  if (mood <= 4) return 'Low';
  if (mood === 5) return 'Neutral';
  if (mood <= 7) return 'Good';
  if (mood <= 9) return 'Great';
  return 'Wonderful';
}

// ── Seeded RNG ──────────────────────────────────────────────────────────────
function rng(seed) {
  let s = seed; return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

// ── Generate SVG flower as a string ────────────────────────────────────────
export function generateFlower(mood, seed, size = 80) {
  const r = rng(seed * 137 + mood * 31);
  const palette = moodPalette(mood);
  const petalCount = 5 + Math.floor(r() * 4);          // 5–8 petals
  const petalLen = size * (0.28 + r() * 0.18);
  const petalW = size * (0.12 + r() * 0.10);
  const centerR = size * (0.10 + r() * 0.06);
  const hasInnerRing = r() > 0.45;
  const twistAngle = (r() - 0.5) * 0.4;
  const cx = size / 2, cy = size / 2;

  let petals = '';
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2 + twistAngle;
    const tip = { x: cx + Math.cos(angle) * petalLen, y: cy + Math.sin(angle) * petalLen };
    const cp1 = { x: cx + Math.cos(angle - 0.5) * petalLen * 0.6, y: cy + Math.sin(angle - 0.5) * petalLen * 0.6 };
    const cp2 = { x: cx + Math.cos(angle + 0.5) * petalLen * 0.6, y: cy + Math.sin(angle + 0.5) * petalLen * 0.6 };
    const col = palette.petals[i % palette.petals.length];
    petals += `<path d="M${cx},${cy} C${cp1.x},${cp1.y} ${tip.x - petalW * 0.3},${tip.y - petalW * 0.3} ${tip.x},${tip.y} C${tip.x + petalW * 0.3},${tip.y + petalW * 0.3} ${cp2.x},${cp2.y} ${cx},${cy} Z" fill="${col}" opacity="${0.82 + r() * 0.18}"/>`;
  }
  // Inner ring
  let innerRing = '';
  if (hasInnerRing) {
    const iCount = petalCount;
    for (let i = 0; i < iCount; i++) {
      const angle = (i / iCount) * Math.PI * 2 + twistAngle + Math.PI / iCount;
      const tip = { x: cx + Math.cos(angle) * petalLen * 0.5, y: cy + Math.sin(angle) * petalLen * 0.5 };
      const col = palette.petals[(i + 1) % palette.petals.length];
      innerRing += `<ellipse cx="${(cx + tip.x) / 2}" cy="${(cy + tip.y) / 2}" rx="${petalLen * 0.18}" ry="${petalLen * 0.08}" transform="rotate(${(angle * 180 / Math.PI)},${(cx + tip.x) / 2},${(cy + tip.y) / 2})" fill="${col}" opacity="0.7"/>`;
    }
  }
  // Stamens
  let stamens = '';
  const stamenCount = 6 + Math.floor(r() * 6);
  for (let i = 0; i < stamenCount; i++) {
    const angle = r() * Math.PI * 2;
    const dist = centerR * (0.5 + r() * 0.5);
    const sx = cx + Math.cos(angle) * dist, sy = cy + Math.sin(angle) * dist;
    stamens += `<circle cx="${sx}" cy="${sy}" r="${size * 0.014}" fill="${palette.center}" opacity="0.9"/>`;
  }

  return `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
    <g transform="scale(${0.85 + r() * 0.15}) translate(${size * 0.075},${size * 0.075})">
      ${petals}
      ${innerRing}
      <circle cx="${cx}" cy="${cy}" r="${centerR}" fill="${palette.center}"/>
      <circle cx="${cx}" cy="${cy}" r="${centerR * 0.65}" fill="${palette.center}" opacity="0.6"/>
      ${stamens}
      <circle cx="${cx - centerR * 0.25}" cy="${cy - centerR * 0.25}" r="${centerR * 0.22}" fill="white" opacity="0.18"/>
    </g>
  </svg>`;
}

// ── Flower stem SVG ─────────────────────────────────────────────────────────
export function generateStem(mood, seed, height = 60) {
  const r = rng(seed * 73 + mood * 17);
  const palette = moodPalette(mood);
  const lean = (r() - 0.5) * 18;
  const midX = 10 + lean * 0.4;
  const hasLeaf = r() > 0.35;
  const leafSide = r() > 0.5 ? 1 : -1;
  const leafY = height * (0.35 + r() * 0.3);

  let leaf = '';
  if (hasLeaf) {
    const lx = midX + leafSide * 14;
    const cp = `${midX + leafSide * 22},${leafY - 8}`;
    leaf = `<path d="M${midX},${leafY} Q${cp} ${lx},${leafY - 4} Q${midX + leafSide * 8},${leafY + 4} ${midX},${leafY} Z" fill="${palette.leaf}" opacity="0.85"/>`;
  }

  return `<svg viewBox="0 0 20 ${height}" xmlns="http://www.w3.org/2000/svg">
    <path d="M10,${height} Q${midX},${height * 0.5} ${10 + lean},0" stroke="${palette.stem}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    ${leaf}
  </svg>`;
}

// ── Position flowers in garden ──────────────────────────────────────────────
export function gardenLayout(entries, W, H) {
  // Rows from bottom, newest entries at front (bottom)
  const GROUND_Y = H * 0.78;
  const ROW_H = 90;
  const rows = Math.ceil(entries.length / Math.max(1, Math.floor(W / 100)));
  return entries.map((entry, i) => {
    const row = Math.floor(i / Math.max(1, Math.floor(W / 100)));
    const col = i % Math.max(1, Math.floor(W / 100));
    const totalInRow = Math.min(entries.length - row * Math.floor(W / 100), Math.floor(W / 100));
    const spacing = W / (totalInRow + 1);
    const jitter = (Math.sin(entry.seed * 7.3) * 0.5 + 0.5 - 0.5) * spacing * 0.4;
    return {
      ...entry,
      px: spacing * (col + 1) + jitter,
      py: GROUND_Y - row * ROW_H,
    };
  });
}

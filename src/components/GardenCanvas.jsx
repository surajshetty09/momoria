import { useEffect, useRef } from 'react';

const BUTTERFLY_COLORS = ['#D4A0C0', '#A0C0D4', '#D4C0A0', '#A0D4B0'];

export default function GardenCanvas({ entries, selectedId, onClickFlower, W, H }) {
  const canvasRef = useRef(null);
  const rafRef = useRef();
  const butterfliesRef = useRef(
    Array.from({ length: 5 }, (_, i) => ({
      x: Math.random() * W, y: 80 + Math.random() * H * 0.5,
      vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.5,
      phase: Math.random() * Math.PI * 2,
      color: BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length],
    }))
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let t = 0;

    const GROUND_Y = H * 0.78;

    function drawBackground() {
      // Sky gradient — deep forest at top, warm amber at horizon
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0,   '#0D1A0F');
      sky.addColorStop(0.5, '#162210');
      sky.addColorStop(1,   '#2A3A18');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GROUND_Y);

      // Stars / firefly dots in sky
      for (let i = 0; i < 60; i++) {
        const sx = (Math.sin(i * 127.1) * 0.5 + 0.5) * W;
        const sy = (Math.sin(i * 311.7) * 0.5 + 0.5) * GROUND_Y * 0.7;
        const bright = 0.2 + 0.3 * Math.abs(Math.sin(i * 0.7 + t * 0.3));
        ctx.globalAlpha = bright;
        ctx.fillStyle = '#FFFDE8';
        ctx.beginPath();
        ctx.arc(sx, sy, 0.6 + (i % 3) * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Moon
      ctx.save();
      ctx.fillStyle = '#FFFDE0';
      ctx.shadowBlur = 30; ctx.shadowColor = '#FFFDE0';
      ctx.beginPath(); ctx.arc(W * 0.82, H * 0.12, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#162210'; ctx.globalAlpha = 0.88;
      ctx.beginPath(); ctx.arc(W * 0.82 + 9, H * 0.12 - 4, 17, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Far tree silhouettes
      ctx.fillStyle = '#0A140A';
      for (let i = 0; i < 18; i++) {
        const tx = (i / 17) * W * 1.1 - W * 0.05;
        const th = 60 + Math.sin(i * 53.7) * 40;
        const tw = 18 + Math.sin(i * 31.2) * 10;
        ctx.beginPath();
        ctx.moveTo(tx, GROUND_Y);
        ctx.lineTo(tx - tw / 2, GROUND_Y - th * 0.4);
        ctx.lineTo(tx, GROUND_Y - th);
        ctx.lineTo(tx + tw / 2, GROUND_Y - th * 0.4);
        ctx.closePath(); ctx.fill();
      }

      // Ground
      const gnd = ctx.createLinearGradient(0, GROUND_Y, 0, H);
      gnd.addColorStop(0,   '#1E3018');
      gnd.addColorStop(0.3, '#182814');
      gnd.addColorStop(1,   '#101C0E');
      ctx.fillStyle = gnd;
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

      // Ground glow / bioluminescence
      const glow = ctx.createLinearGradient(0, GROUND_Y - 20, 0, GROUND_Y + 40);
      glow.addColorStop(0,   'rgba(100,180,60,0)');
      glow.addColorStop(0.4, 'rgba(100,180,60,0.07)');
      glow.addColorStop(1,   'rgba(60,140,30,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, GROUND_Y - 20, W, 60);

      // Grass tufts
      for (let i = 0; i < Math.floor(W / 10); i++) {
        const gx = (i / Math.floor(W / 10)) * W + Math.sin(i * 137.5) * 6;
        const gh = 6 + Math.sin(i * 53.7) * 5 + Math.sin(t * 1.2 + i * 0.3) * 2;
        ctx.fillStyle = i % 3 === 0 ? '#2A5020' : '#3A6828';
        ctx.fillRect(gx, GROUND_Y - gh, 1.5, gh);
      }
    }

    function drawButterfly(b) {
      const wing = Math.sin(t * 4 + b.phase) * 10;
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = b.color;
      ctx.shadowBlur = 8; ctx.shadowColor = b.color;
      // Two wings
      ctx.beginPath();
      ctx.ellipse(b.x - 7, b.y + wing * 0.5, 7, 4, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(b.x + 7, b.y + wing * 0.5, 7, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawFlowerSprite(entry, px, py) {
      // Draw stem first
      const stemH = 45 + (entry.mood / 10) * 30;
      const lean = (Math.sin(entry.seed * 7.3) - 0.5) * 12;
      const midX = px + lean * 0.5;

      // Sway with wind
      const sway = Math.sin(t * 1.1 + px * 0.01) * 2;

      ctx.save();
      ctx.strokeStyle = '#3A5A20';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(midX + sway, py - stemH * 0.5, px + lean + sway * 1.5, py - stemH);
      ctx.stroke();

      // Leaf
      if (Math.sin(entry.seed * 11) > 0) {
        const leafY = py - stemH * 0.5;
        const leafDir = Math.sin(entry.seed * 3) > 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(midX + sway * 0.5, leafY);
        ctx.quadraticCurveTo(midX + leafDir * 18 + sway * 0.5, leafY - 8, midX + leafDir * 12 + sway * 0.5, leafY + 2);
        ctx.quadraticCurveTo(midX + leafDir * 6 + sway * 0.5, leafY + 5, midX + sway * 0.5, leafY);
        ctx.fillStyle = '#3A6828';
        ctx.globalAlpha = 0.8;
        ctx.fill();
      }
      ctx.restore();

      // Flower head — use Image if cached, else draw directly
      const headX = px + lean + sway * 1.5;
      const headY = py - stemH;
      const flowerR = 14 + (entry.mood / 10) * 12;
      const isSelected = entry.id === selectedId;

      // Selection glow
      if (isSelected) {
        ctx.save();
        ctx.shadowBlur = 20; ctx.shadowColor = '#F0D070';
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(headX, headY, flowerR + 8, 0, Math.PI * 2);
        ctx.fillStyle = '#F0D070';
        ctx.fill();
        ctx.restore();
      }

      // Draw petals procedurally on canvas
      const r2 = seededRng(entry.seed * 137 + entry.mood * 31);
      const { petals: petalColors, center: centerColor } = moodPaletteForCanvas(entry.mood);
      const petalCount = 5 + Math.floor(r2() * 4);
      const petalLen = flowerR * 1.1;
      const twist = (r2() - 0.5) * 0.4;
      const hasInner = r2() > 0.45;

      ctx.save();
      // Outer petals
      for (let i = 0; i < petalCount; i++) {
        const angle = (i / petalCount) * Math.PI * 2 + twist + sway * 0.04;
        const tx = headX + Math.cos(angle) * petalLen;
        const ty = headY + Math.sin(angle) * petalLen;
        const cp1x = headX + Math.cos(angle - 0.5) * petalLen * 0.6;
        const cp1y = headY + Math.sin(angle - 0.5) * petalLen * 0.6;
        const cp2x = headX + Math.cos(angle + 0.5) * petalLen * 0.6;
        const cp2y = headY + Math.sin(angle + 0.5) * petalLen * 0.6;
        ctx.beginPath();
        ctx.moveTo(headX, headY);
        ctx.bezierCurveTo(cp1x, cp1y, tx - 3, ty - 3, tx, ty);
        ctx.bezierCurveTo(tx + 3, ty + 3, cp2x, cp2y, headX, headY);
        ctx.fillStyle = petalColors[i % petalColors.length];
        ctx.globalAlpha = 0.88;
        ctx.fill();
      }
      // Inner ring
      if (hasInner) {
        for (let i = 0; i < petalCount; i++) {
          const angle = (i / petalCount) * Math.PI * 2 + twist + Math.PI / petalCount;
          const tx = headX + Math.cos(angle) * petalLen * 0.5;
          const ty = headY + Math.sin(angle) * petalLen * 0.5;
          ctx.beginPath();
          ctx.ellipse((headX + tx) / 2, (headY + ty) / 2, petalLen * 0.18, petalLen * 0.08,
            angle, 0, Math.PI * 2);
          ctx.fillStyle = petalColors[(i + 1) % petalColors.length];
          ctx.globalAlpha = 0.65;
          ctx.fill();
        }
      }
      // Center
      ctx.shadowBlur = 6; ctx.shadowColor = centerColor;
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(headX, headY, flowerR * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = centerColor; ctx.fill();
      ctx.beginPath(); ctx.arc(headX - flowerR * 0.08, headY - flowerR * 0.08, flowerR * 0.09, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
      ctx.restore();
    }

    // Position entries
    function getPositions() {
      if (entries.length === 0) return [];
      const maxPerRow = Math.max(1, Math.floor(W / 100));
      return entries.map((entry, i) => {
        const row = Math.floor(i / maxPerRow);
        const col = i % maxPerRow;
        const totalInRow = Math.min(entries.length - row * maxPerRow, maxPerRow);
        const spacing = W / (totalInRow + 1);
        const jitter = (Math.sin(entry.seed * 7.3) * 0.5) * spacing * 0.3;
        const rowSpacing = 85;
        return { ...entry, px: spacing * (col + 1) + jitter, py: GROUND_Y - row * rowSpacing };
      });
    }

    const loop = () => {
      t += 0.016;
      ctx.clearRect(0, 0, W, H);
      drawBackground();

      // Update & draw butterflies
      const bfs = butterfliesRef.current;
      for (const b of bfs) {
        b.x += b.vx + Math.sin(t * 0.7 + b.phase) * 0.4;
        b.y += b.vy + Math.cos(t * 0.5 + b.phase) * 0.3;
        if (b.x < 20 || b.x > W - 20) b.vx *= -1;
        if (b.y < 40 || b.y > GROUND_Y - 20) b.vy *= -1;
        drawButterfly(b);
      }

      const positions = getPositions();
      for (const pos of positions) drawFlowerSprite(pos, pos.px, pos.py);

      // Empty garden hint
      if (entries.length === 0) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#A8C890';
        ctx.font = '400 15px "Lora", serif';
        ctx.textAlign = 'center';
        ctx.fillText('Your garden awaits its first memory…', W / 2, GROUND_Y - 40);
        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [entries, selectedId, W, H]);

  const handleClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const GROUND_Y = H * 0.78;
    const maxPerRow = Math.max(1, Math.floor(W / 100));
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const row = Math.floor(i / maxPerRow);
      const col = i % maxPerRow;
      const totalInRow = Math.min(entries.length - row * maxPerRow, maxPerRow);
      const spacing = W / (totalInRow + 1);
      const jitter = (Math.sin(entry.seed * 7.3) * 0.5) * spacing * 0.3;
      const rowSpacing = 85;
      const px = spacing * (col + 1) + jitter;
      const py = GROUND_Y - row * rowSpacing;
      const stemH = 45 + (entry.mood / 10) * 30;
      const lean = (Math.sin(entry.seed * 7.3) - 0.5) * 12;
      const hx = px + lean;
      const hy = py - stemH;
      const flowerR = 14 + (entry.mood / 10) * 12;
      const d = Math.sqrt((mx - hx) ** 2 + (my - hy) ** 2);
      if (d < flowerR + 10) { onClickFlower(entry); return; }
    }
    onClickFlower(null);
  };

  return (
    <canvas
      ref={canvasRef}
      width={W} height={H}
      style={{ display: 'block', width: '100%', height: '100%', cursor: 'crosshair' }}
      onClick={handleClick}
    />
  );
}

// Helpers
function seededRng(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

function moodPaletteForCanvas(mood) {
  const palettes = [
    { center:'#2D1B4E', petals:['#4A2870','#5D3580','#3D2060'] },
    { center:'#6B3A4A', petals:['#9B5A6A','#B06878','#7A4455'] },
    { center:'#5A4A7A', petals:['#8A7AAA','#9D8EBB','#7A6A9A'] },
    { center:'#8B5E00', petals:['#D4920A','#E8A820','#C07A00'] },
    { center:'#9B3A2A', petals:['#E86040','#F07855','#D04A30'] },
    { center:'#7A5A00', petals:['#F0C040','#FFD860','#E8B020'] },
  ];
  const idx = mood <= 2 ? 0 : mood <= 4 ? 1 : mood === 5 ? 2 : mood <= 7 ? 3 : mood <= 9 ? 4 : 5;
  return palettes[idx];
}

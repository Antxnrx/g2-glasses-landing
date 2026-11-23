import * as THREE from 'three';

const G = '#63ffa6';
const DIM = 'rgba(99,255,166,0.45)';
const FONT = '"Inter Tight", Inter, Arial, sans-serif';

/** The green monochrome display the wearer sees, drawn to a canvas texture. */
export function createHUD() {
  const c = document.createElement('canvas');
  c.width = 1280; c.height = 640;
  const g = c.getContext('2d');
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  let mode = 'home';
  let t0 = performance.now();
  let last = 0;

  const txt = (s, x, y, size, { weight = 500, color = G, align = 'left' } = {}) => {
    g.font = `${weight} ${size}px ${FONT}`;
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(s, x, y);
  };
  const typed = (s, secs, cps = 28) => s.slice(0, Math.max(0, Math.floor(secs * cps)));

  function frame() {
    g.strokeStyle = DIM;
    g.lineWidth = 3;
    const k = 34, m = 40;
    const corners = [[m, m, 1, 1], [c.width - m, m, -1, 1], [m, c.height - m, 1, -1], [c.width - m, c.height - m, -1, -1]];
    g.beginPath();
    for (const [x, y, sx, sy] of corners) {
      g.moveTo(x + sx * k, y);
      g.lineTo(x, y);
      g.lineTo(x, y + sy * k);
    }
    g.stroke();
  }

  const scenes = {
    home(s) {
      txt('10:42', 90, 150, 92, { weight: 300 });
      txt('Tue 24 Nov', 92, 205, 34, { color: DIM });
      txt('☀  21°', c.width - 90, 150, 60, { weight: 300, align: 'right' });
      g.fillStyle = DIM; g.fillRect(90, 270, c.width - 180, 2);
      txt('NEXT', 90, 340, 28, { weight: 600, color: DIM });
      txt(typed('Design review · Studio 4 · in 15 min', s), 90, 400, 46);
      txt('2 new messages', 90, 520, 34, { color: DIM });
    },
    translate(s) {
      txt('TRANSLATE   ES → EN', 90, 130, 30, { weight: 600, color: DIM });
      txt('“¿Sabes dónde está la estación?”', 90, 230, 40, { color: DIM });
      txt(typed('Do you know where the station is?', Math.max(0, s - 0.4)), 90, 340, 58, { weight: 400 });
      const bars = 22;
      for (let i = 0; i < bars; i++) {
        const h = 8 + Math.abs(Math.sin(s * 6 + i * 0.7)) * 40;
        g.fillStyle = i < (s * 8) % bars ? G : DIM;
        g.fillRect(92 + i * 16, 520 - h / 2, 8, h);
      }
      txt('listening', 470, 532, 30, { color: DIM });
    },
    navigate(s) {
      const d = Math.max(20, Math.round(180 - s * 22));
      g.save();
      g.translate(230, 330);
      g.strokeStyle = G; g.lineWidth = 22; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-40, 150); g.lineTo(-40, -10); g.quadraticCurveTo(-40, -60, 10, -60); g.lineTo(90, -60); g.stroke();
      g.beginPath(); g.moveTo(50, -110); g.lineTo(100, -60); g.lineTo(50, -10); g.stroke();
      g.restore();
      txt(`${d} m`, 420, 290, 110, { weight: 300 });
      txt('Turn right onto Market St', 424, 370, 44);
      txt('Arrive 10:58  ·  6 min walk', 424, 440, 32, { color: DIM });
    },
    teleprompt(s) {
      const lines = [
        'Thanks everyone for coming.',
        'Today I want to show you',
        'how we rethought the display',
        'so it stays out of your way —',
        'until the moment you need it.',
        'Let’s start with the lenses.',
      ];
      const off = (s * 34) % (lines.length * 70);
      g.save();
      g.beginPath(); g.rect(60, 110, c.width - 120, 440); g.clip();
      lines.forEach((l, i) => {
        const y = 200 + i * 70 - off;
        const near = Math.abs(y - 330) < 36;
        txt(l, 90, y, near ? 50 : 42, { weight: near ? 500 : 400, color: near ? G : DIM });
      });
      g.restore();
      txt('TELEPROMPT  ·  slide 3/12', 90, 100, 26, { weight: 600, color: DIM });
    },
    ai(s) {
      txt('EVEN AI', 90, 130, 30, { weight: 600, color: DIM });
      txt('“What wine goes with salmon?”', 90, 220, 42, { color: DIM });
      const a = 'A Pinot Noir or a dry Rosé — light enough to let the fish lead.';
      const shown = typed(a, Math.max(0, s - 0.6), 32);
      const words = shown.split(' ');
      let line = '', y = 330;
      g.font = `400 52px ${FONT}`;
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (g.measureText(test).width > c.width - 200) { txt(line, 90, y, 52, { weight: 400 }); line = w; y += 70; }
        else line = test;
      }
      txt(line, 90, y, 52, { weight: 400 });
    },
  };

  function draw(now) {
    const s = (now - t0) / 1000;
    g.clearRect(0, 0, c.width, c.height);
    g.save();
    g.shadowColor = G;
    g.shadowBlur = 16;
    g.textBaseline = 'alphabetic';
    frame();
    (scenes[mode] || scenes.home)(s);
    g.restore();
    texture.needsUpdate = true;
  }
  draw(performance.now());

  return {
    texture,
    get mode() { return mode; },
    setMode(m) {
      if (m === mode) return;
      mode = m; t0 = performance.now(); draw(t0);
    },
    update(now, visible) {
      if (!visible || now - last < 50) return;
      last = now;
      draw(now);
    },
    redraw() { draw(performance.now()); },
  };
}

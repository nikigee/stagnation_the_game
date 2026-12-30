import type { PortraitId } from '@/core/Types';

// Automatically bundle any custom portrait PNG/WebP placed in src/assets/portraits/
const CUSTOM_PORTRAIT_MODULES = import.meta.glob<string>('./portraits/*.{png,webp}', {
  eager: true,
  import: 'default',
});

const CUSTOM_PORTRAIT_URLS: Record<string, string> = {};
for (const [path, url] of Object.entries(CUSTOM_PORTRAIT_MODULES)) {
  const match = path.match(/\/([^/]+)\.(png|webp)$/i);
  if (match) {
    CUSTOM_PORTRAIT_URLS[match[1].toLowerCase()] = url;
  }
}

const CUSTOM_PORTRAIT_CACHE = new Map<string, HTMLImageElement>();

function getCustomPortraitImage(who: PortraitId): HTMLImageElement | null {
  const url = CUSTOM_PORTRAIT_URLS[who];
  if (!url || typeof Image === 'undefined') return null;

  let img = CUSTOM_PORTRAIT_CACHE.get(who);
  if (!img) {
    img = new Image();
    img.src = url;
    CUSTOM_PORTRAIT_CACHE.set(who, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

interface PortraitPalette {
  bg: string;
  grid: string;
  skin: string;
  hair: string;
  coat: string;
  accent: string;
}

const PALETTES: Record<PortraitId, PortraitPalette> = {
  mitch: {
    bg: '#041a10',
    grid: 'rgba(51,255,136,0.18)',
    skin: '#5a3825',
    hair: '#18181b',
    coat: '#143828',
    accent: '#33ff88',
  },
  pliskin: {
    bg: '#09121e',
    grid: 'rgba(0,240,255,0.15)',
    skin: '#d8b494',
    hair: '#4a3525',
    coat: '#1e293b',
    accent: '#00f0ff',
  },
  rich: {
    bg: '#1c1408',
    grid: 'rgba(255,176,0,0.18)',
    skin: '#d9a984',
    hair: '#3f2e20',
    coat: '#422006',
    accent: '#ffb000',
  },
  damian: {
    bg: '#1a0a12',
    grid: 'rgba(255,42,75,0.18)',
    skin: '#e5d4cc',
    hair: '#18181b',
    coat: '#1e293b',
    accent: '#33ff88',
  },
  bartender: {
    bg: '#130e1c',
    grid: 'rgba(148,163,184,0.14)',
    skin: '#d2a282',
    hair: '#451a03',
    coat: '#27272a',
    accent: '#94a3b8',
  },
  sav: {
    bg: '#160b10',
    grid: 'rgba(255,42,75,0.16)',
    skin: '#c48b6b',
    hair: '#1e1e24',
    coat: '#334155',
    accent: '#ff2a4b',
  },
  marcus: {
    bg: '#071422',
    grid: 'rgba(56,189,248,0.16)',
    skin: '#b97a56',
    hair: '#18181b',
    coat: '#0369a1',
    accent: '#38bdf8',
  },
  houston: {
    bg: '#0c1119',
    grid: 'rgba(226,232,240,0.14)',
    skin: '#e2c2a8',
    hair: '#334155',
    coat: '#0f172a',
    accent: '#cbd5e1',
  },
  skye: {
    bg: '#130b1f',
    grid: 'rgba(192,132,252,0.18)',
    skin: '#e8d0c4',
    hair: '#9333ea',
    coat: '#1e1b4b',
    accent: '#c084fc',
  },
  kostika: {
    bg: '#1c0f0a',
    grid: 'rgba(251,146,60,0.16)',
    skin: '#d99b78',
    hair: '#7c2d12',
    coat: '#9a3412',
    accent: '#fb923c',
  },
  elise: {
    bg: '#180a1c',
    grid: 'rgba(217,70,239,0.18)',
    skin: '#f0d2c0',
    hair: '#a855f7',
    coat: '#27272a',
    accent: '#d946ef',
  },
  ens: {
    bg: '#1b0716',
    grid: 'rgba(255,42,75,0.2)',
    skin: '#94a3b8',
    hair: '#09090b',
    coat: '#3b0764',
    accent: '#ff2a4b',
  },
  system: {
    bg: '#091119',
    grid: 'rgba(255,176,0,0.16)',
    skin: '#ffb000',
    hair: '#ffb000',
    coat: '#1e293b',
    accent: '#ffb000',
  },
  zhan_ping: {
    bg: '#16091e',
    grid: 'rgba(192,132,252,0.18)',
    skin: '#dfb895',
    hair: '#18181b',
    coat: '#334155',
    accent: '#38bdf8',
  },
  cyber_psycho: {
    bg: '#1f0614',
    grid: 'rgba(255,0,127,0.2)',
    skin: '#c89e85',
    hair: '#ff007f',
    coat: '#c89e85',
    accent: '#ff2a4b',
  },
  eu_soldier: {
    bg: '#061520',
    grid: 'rgba(0,240,255,0.18)',
    skin: '#1e293b',
    hair: '#0f172a',
    coat: '#1e293b',
    accent: '#00f0ff',
  },
  mayor_delanoe: {
    bg: '#081224',
    grid: 'rgba(56,189,248,0.18)',
    skin: '#d9b296',
    hair: '#94a3b8',
    coat: '#1e3a8a',
    accent: '#38bdf8',
  },
  news_anchor: {
    bg: '#1c0814',
    grid: 'rgba(255,42,75,0.18)',
    skin: '#dcb39a',
    hair: '#3f2e21',
    coat: '#7f1d1d',
    accent: '#ff2a4b',
  },
  nomad_guard: {
    bg: '#1b1109',
    grid: 'rgba(255,42,75,0.2)',
    skin: '#b88b6d',
    hair: '#27272a',
    coat: '#44403c',
    accent: '#ff2a4b',
  },
  jade_parker: {
    bg: '#1d0a1e',
    grid: 'rgba(244,114,182,0.2)',
    skin: '#ecd0c2',
    hair: '#f472b6',
    coat: '#be185d',
    accent: '#f9a8d4',
  },
  trauma_team: {
    bg: '#071a1c',
    grid: 'rgba(45,212,191,0.18)',
    skin: '#1e293b',
    hair: '#0f172a',
    coat: '#e2e8f0',
    accent: '#2dd4bf',
  },
  android_clerk: {
    bg: '#0d141c',
    grid: 'rgba(148,163,184,0.18)',
    skin: '#e2e8f0',
    hair: '#334155',
    coat: '#1e293b',
    accent: '#94a3b8',
  },
  hammerhead: {
    bg: '#041824',
    grid: 'rgba(0,240,255,0.22)',
    skin: '#7dd3fc',
    hair: '#082f49',
    coat: '#0369a1',
    accent: '#00f0ff',
  },
  c208_poncho: {
    bg: '#0a071a',
    grid: 'rgba(0,240,255,0.18)',
    skin: '#94a3b8',
    hair: '#1e1b4b',
    coat: '#334155',
    accent: '#00f0ff',
  },
  louis: {
    bg: '#16110a',
    grid: 'rgba(245,158,11,0.18)',
    skin: '#c49878',
    hair: '#64748b',
    coat: '#44403c',
    accent: '#f59e0b',
  },
  madame: {
    bg: '#170824',
    grid: 'rgba(192,132,252,0.2)',
    skin: '#d9b59c',
    hair: '#cbd5e1',
    coat: '#4c1d95',
    accent: '#c084fc',
  },
  bituitus: {
    bg: '#0c0818',
    grid: 'rgba(168,85,247,0.2)',
    skin: '#dfbea2',
    hair: '#18181b',
    coat: '#18181b',
    accent: '#c084fc',
  },
  rayner: {
    bg: '#1a060c',
    grid: 'rgba(255,42,75,0.22)',
    skin: '#b88c72',
    hair: '#09090b',
    coat: '#0f172a',
    accent: '#ff2a4b',
  },
  enora: {
    bg: '#0c0c1c',
    grid: 'rgba(168,85,247,0.18)',
    skin: '#e6c6b2',
    hair: '#e6c97a',
    coat: '#0f172a',
    accent: '#38bdf8',
  },
  enora_smoking: {
    bg: '#0c0c1c',
    grid: 'rgba(168,85,247,0.18)',
    skin: '#e6c6b2',
    hair: '#e6c97a',
    coat: '#0f172a',
    accent: '#38bdf8',
  },
  black_market_dealer: {
    bg: '#061914',
    grid: 'rgba(51,255,136,0.18)',
    skin: '#c29274',
    hair: '#27272a',
    coat: '#1c1917',
    accent: '#33ff88',
  },
  pitt_guard: {
    bg: '#190a12',
    grid: 'rgba(244,63,94,0.18)',
    skin: '#c9a389',
    hair: '#18181b',
    coat: '#3f1d2e',
    accent: '#f43f5e',
  },
  c208: {
    bg: '#09071a',
    grid: 'rgba(0,240,255,0.2)',
    skin: '#e2d8e4',
    hair: '#9333ea',
    coat: '#0f172a',
    accent: '#00f0ff',
  },
  vercingetorix: {
    bg: '#14091f',
    grid: 'rgba(192,132,252,0.22)',
    skin: '#dcb89e',
    hair: '#7c2d12',
    coat: '#18181b',
    accent: '#c084fc',
  },
  hades_anon: {
    bg: '#0b0514',
    grid: 'rgba(255,42,75,0.2)',
    skin: '#0f172a',
    hair: '#09090b',
    coat: '#09090b',
    accent: '#ff2a4b',
  },
  pilot_radio: {
    bg: '#061524',
    grid: 'rgba(56,189,248,0.18)',
    skin: '#cbd5e1',
    hair: '#334155',
    coat: '#1e3a8a',
    accent: '#38bdf8',
  },
  dex: {
    bg: '#1c1205',
    grid: 'rgba(251,191,36,0.22)',
    skin: '#5c341d',
    hair: '#18181b',
    coat: '#422006',
    accent: '#fbbf24',
  },
  street_vendor: {
    bg: '#191008',
    grid: 'rgba(251,146,60,0.18)',
    skin: '#d9a984',
    hair: '#27272a',
    coat: '#334155',
    accent: '#fb923c',
  },
  street_runner: {
    bg: '#071422',
    grid: 'rgba(0,240,255,0.2)',
    skin: '#d4b499',
    hair: '#1e1b4b',
    coat: '#0f172a',
    accent: '#00f0ff',
  },
  maelstrom_gang: {
    bg: '#1c050a',
    grid: 'rgba(255,42,75,0.24)',
    skin: '#64748b',
    hair: '#09090b',
    coat: '#18181b',
    accent: '#ff2a4b',
  },
  maelstrom_royce: {
    bg: '#24040a',
    grid: 'rgba(255,90,31,0.28)',
    skin: '#475569',
    hair: '#09090b',
    coat: '#18181b',
    accent: '#ff2a4b',
  },
  joytoy_1: {
    bg: '#1f0816',
    grid: 'rgba(244,63,142,0.22)',
    skin: '#d9a986',
    hair: '#18181b',
    coat: '#831843',
    accent: '#f43f8e',
  },
  joytoy_2: {
    bg: '#081822',
    grid: 'rgba(0,240,255,0.2)',
    skin: '#e5be9e',
    hair: '#f472b6',
    coat: '#164e63',
    accent: '#00f0ff',
  },
  joytoy_3: {
    bg: '#150b24',
    grid: 'rgba(192,132,252,0.22)',
    skin: '#a97458',
    hair: '#fbbf24',
    coat: '#4c1d95',
    accent: '#c084fc',
  },
  princess_soldier: {
    bg: '#1c0820',
    grid: 'rgba(244,63,142,0.24)',
    skin: '#d6ac8d',
    hair: '#18181b',
    coat: '#3b0764',
    accent: '#f43f8e',
  },
  livewire: {
    bg: '#161108',
    grid: 'rgba(251,191,36,0.2)',
    skin: '#5f3b26',
    hair: '#14110f',
    coat: '#231f20',
    accent: '#fbbf24',
  },
  netrunner_vex: {
    bg: '#071a1c',
    grid: 'rgba(45,212,191,0.2)',
    skin: '#c48f70',
    hair: '#1e293b',
    coat: '#0f272e',
    accent: '#2dd4bf',
  },
  netrunner_kestrel: {
    bg: '#140a24',
    grid: 'rgba(192,132,252,0.22)',
    skin: '#e2c2ab',
    hair: '#f43f8e',
    coat: '#2e1065',
    accent: '#c084fc',
  },
  netrunner_null: {
    bg: '#090d16',
    grid: 'rgba(56,189,248,0.2)',
    skin: '#9d7258',
    hair: '#09090b',
    coat: '#18181b',
    accent: '#38bdf8',
  },
};

export function drawCodecPortrait(
  canvas: HTMLCanvasElement,
  who: PortraitId,
  phase = 0,
  speaking = false,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const pal = PALETTES[who] ?? PALETTES.mitch;
  const customImg = getCustomPortraitImage(who);

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle radial ambient glow behind transparent custom portraits
  const bgGlow = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.08, w * 0.5, h * 0.5, w * 0.7);
  bgGlow.addColorStop(0, pal.accent);
  bgGlow.addColorStop(1, 'rgba(5, 5, 17, 0)');
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // Base scanline grid (behind portrait)
  const scanStep = Math.max(4, Math.round(h / 24));
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = Math.max(1, Math.round(h / 96));
  for (let y = 0; y < h; y += scanStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  if (customImg) {
    // Draw high-resolution custom portrait cleanly fitted with subtle headroom
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const scale = Math.min(w / customImg.naturalWidth, h / customImg.naturalHeight);
    const dw = customImg.naturalWidth * scale;
    const dh = customImg.naturalHeight * scale;
    const dx = (w - dw) * 0.5;
    const dy = h - dh;
    ctx.drawImage(customImg, dx, dy, dw, dh);
    ctx.restore();

    // Very light translucent Codec scanlines over the custom art
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = '#050511';
    ctx.lineWidth = Math.max(1, Math.round(h / 128));
    for (let y = 0; y < h; y += Math.max(4, Math.round(h / 32))) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle dark gradient along the bottom so the equalizer bars remain crisp
    const footGrad = ctx.createLinearGradient(0, h * 0.78, 0, h);
    footGrad.addColorStop(0, 'rgba(5, 5, 17, 0)');
    footGrad.addColorStop(1, 'rgba(5, 5, 17, 0.78)');
    ctx.fillStyle = footGrad;
    ctx.fillRect(0, h * 0.78, w, h * 0.22);

    // Animated Codec audio signal bar scaled to canvas dimensions
    const barCount = 12;
    const padX = w * 0.1;
    const totalW = w - padX * 2;
    const gap = w * 0.015;
    const barW = (totalW - gap * (barCount - 1)) / barCount;
    for (let i = 0; i < barCount; i++) {
      const amp = speaking
        ? h * (0.03 + Math.abs(Math.sin(phase * 9 + i * 0.85)) * 0.095)
        : h * (0.018 + Math.abs(Math.sin(phase * 2 + i * 0.5)) * 0.022);
      ctx.fillStyle = pal.accent;
      ctx.globalAlpha = speaking ? 0.9 : 0.45;
      ctx.fillRect(padX + i * (barW + gap), h - h * 0.035 - amp, barW, amp);
    }
    ctx.globalAlpha = 1;
    return;
  }

  // Fallback: scale existing 96x96 procedural portraits cleanly to any canvas size
  ctx.save();
  ctx.scale(w / 96, h / 96);

  if (who === 'system') {
    // Stylized terminal / radar reticle icon
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 60, 44);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(24, 26, 36, 4);
    ctx.fillRect(24, 36, 48, 3);
    ctx.fillRect(24, 44, 28, 3);
    ctx.fillRect(24, 52, 42, 3);
  } else {
    // Shoulders / Coat (or shirtless scarred chest for cyber_psycho)
    ctx.fillStyle = pal.coat;
    ctx.beginPath();
    ctx.ellipse(48, 86, 34, 24, 0, Math.PI, 0);
    ctx.fill();

    if (who === 'cyber_psycho') {
      // Shirtless scarred chest/neck + erratic chrome cyber-seams
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(26, 70);
      ctx.lineTo(42, 82);
      ctx.moveTo(64, 68);
      ctx.lineTo(54, 80);
      ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(32, 65);
      ctx.lineTo(48, 76);
      ctx.lineTo(64, 65);
      ctx.stroke();
    } else {
      // Collar highlight
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(32, 66);
      ctx.lineTo(48, 78);
      ctx.lineTo(64, 66);
      ctx.stroke();
    }

    // Neck & Head
    ctx.fillStyle = pal.skin;
    ctx.fillRect(42, 58, 12, 10);
    ctx.beginPath();
    ctx.ellipse(48, 42, 17, 21, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hair / Hood / Helmet
    if (who === 'cyber_psycho') {
      // Spiked neon #ff007f mohawk
      ctx.fillStyle = '#ff007f';
      ctx.beginPath();
      ctx.moveTo(43, 25);
      ctx.lineTo(39, 9);
      ctx.lineTo(46, 17);
      ctx.lineTo(48, 5);
      ctx.lineTo(51, 17);
      ctx.lineTo(57, 10);
      ctx.lineTo(53, 25);
      ctx.closePath();
      ctx.fill();
      // Shaved chrome-seamed sides
      ctx.fillStyle = '#18181b';
      ctx.fillRect(31, 31, 4, 10);
      ctx.fillRect(61, 31, 4, 10);
    } else if (who === 'eu_soldier' || who === 'trauma_team') {
      // Tactical helmet dome + side armor plates
      ctx.fillStyle = who === 'trauma_team' ? '#cbd5e1' : '#1e293b';
      ctx.beginPath();
      ctx.arc(48, 37, 20, Math.PI * 0.95, Math.PI * 0.05);
      ctx.fill();
      ctx.fillRect(28, 34, 6, 18);
      ctx.fillRect(62, 34, 6, 18);
      ctx.fillStyle = who === 'trauma_team' ? '#0f172a' : '#0f172a';
      ctx.fillRect(34, 48, 28, 14);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(48, 37, 19, Math.PI * 1.08, -Math.PI * 0.08);
      ctx.stroke();
      if (who === 'trauma_team') {
        // Red medical cross emblem on forehead plate
        ctx.fillStyle = '#ff2a4b';
        ctx.fillRect(46, 22, 4, 10);
        ctx.fillRect(43, 25, 10, 4);
      }
    } else if (who === 'c208_poncho') {
      // Deep hooded grey rain poncho obscuring upper face
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(48, 38, 23, Math.PI * 0.85, Math.PI * 0.15);
      ctx.lineTo(72, 86);
      ctx.lineTo(24, 86);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(48, 38, 22, Math.PI * 0.95, Math.PI * 0.05);
      ctx.stroke();
      // Deep hood shadow
      ctx.fillStyle = '#090914';
      ctx.beginPath();
      ctx.ellipse(48, 42, 14, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pal.hair;
      ctx.beginPath();
      ctx.arc(48, 35, 18, Math.PI, 0);
      ctx.fill();
    }

    if (who === 'elise' || who === 'skye' || who === 'jade_parker') {
      // Side hair framing
      ctx.fillStyle = pal.hair;
      ctx.fillRect(30, 34, 5, 22);
      ctx.fillRect(61, 34, 5, 22);
    }

    // Character-specific details
    if (who === 'pliskin') {
      // Tactical bandana + beard
      ctx.fillStyle = '#334155';
      ctx.fillRect(30, 27, 36, 6);
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(36, 51, 24, 8);
    } else if (who === 'skye') {
      // DJ Headphones
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(48, 36, 20, Math.PI * 1.05, -0.05);
      ctx.stroke();
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(26, 37, 5, 12);
      ctx.fillRect(65, 37, 5, 12);
    } else if (who === 'mitch') {
      // Codec headset mic
      ctx.strokeStyle = '#33ff88';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(65, 44);
      ctx.lineTo(54, 54);
      ctx.stroke();
    } else if (who === 'houston') {
      // Corpo tinted shades
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(34, 37, 28, 7);
    } else if (who === 'rich') {
      // Aviator headset + tinted pilot visor
      ctx.strokeStyle = '#ffb000';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(48, 36, 19, Math.PI * 1.05, -0.05);
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(34, 37, 28, 7);
    } else if (who === 'damian') {
      // Neural datajack temples
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(30, 40, 4, 4);
      ctx.fillRect(62, 40, 4, 4);
    } else if (who === 'bartender') {
      // Thick beard
      ctx.fillStyle = '#451a03';
      ctx.fillRect(35, 49, 26, 11);
    } else if (who === 'zhan_ping') {
      // OXXO store pink apron + straps & collar
      ctx.fillStyle = '#db2777';
      ctx.fillRect(32, 69, 32, 18);
      ctx.fillRect(34, 62, 5, 10);
      ctx.fillRect(57, 62, 5, 10);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(33, 70, 30, 16);
      // Subtle psychic temple shimmer
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
      ctx.beginPath();
      ctx.arc(48, 40, 20, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (who === 'cyber_psycho') {
      // Erratic chrome face seams
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(33, 35);
      ctx.lineTo(39, 44);
      ctx.lineTo(36, 54);
      ctx.moveTo(63, 36);
      ctx.lineTo(56, 45);
      ctx.lineTo(60, 52);
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(43, 53, 10, 4);
    } else if (who === 'mayor_delanoe') {
      // Crisp tie & gold EU lapel badge
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(44, 66, 8, 18);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(46, 68, 4, 16);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(36, 74, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (who === 'news_anchor') {
      // Broadcast headset mic + crimson collar badge
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(64, 42);
      ctx.lineTo(54, 52);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(43, 66, 10, 12);
    } else if (who === 'nomad_guard') {
      // Mismatched scrap jaw plate + protruding red NVG cyberoptics
      ctx.fillStyle = '#78716c';
      ctx.fillRect(34, 48, 14, 11);
      ctx.strokeStyle = '#a8a29e';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(34, 48, 14, 11);
    } else if (who === 'jade_parker') {
      // Luxury nano-collar shimmer & popstar earring
      ctx.strokeStyle = '#f9a8d4';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(41, 61);
      ctx.lineTo(55, 61);
      ctx.stroke();
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(29, 46, 3, 5);
      ctx.fillRect(64, 46, 3, 5);
    } else if (who === 'android_clerk') {
      // Uncanny synth seam lines + tidy service collar
      ctx.strokeStyle = 'rgba(100,116,139,0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(35, 44);
      ctx.lineTo(41, 56);
      ctx.moveTo(61, 44);
      ctx.lineTo(55, 56);
      ctx.stroke();
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(44, 67, 8, 3);
    } else if (who === 'hammerhead') {
      // Slicked black hair & crisp cyan holo trench-coat collar
      ctx.fillStyle = '#082f49';
      ctx.beginPath();
      ctx.arc(48, 34, 18, Math.PI * 1.02, -0.02);
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(28, 64);
      ctx.lineTo(38, 82);
      ctx.moveTo(68, 64);
      ctx.lineTo(58, 82);
      ctx.stroke();
    } else if (who === 'louis') {
      // Emperor of the Rats — scrap-metal crown & scruffy gray beard
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(32, 27);
      ctx.lineTo(36, 15);
      ctx.lineTo(43, 23);
      ctx.lineTo(48, 12);
      ctx.lineTo(53, 23);
      ctx.lineTo(60, 15);
      ctx.lineTo(64, 27);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(35, 49, 26, 12);
    } else if (who === 'madame') {
      // Violet mystic shawl & subtle psychic halo
      ctx.strokeStyle = 'rgba(192,132,252,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(48, 40, 22, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      ctx.fillStyle = '#581c87';
      ctx.fillRect(28, 66, 40, 18);
    } else if (who === 'bituitus') {
      // Slick corporate blazer, gold tie & faint psychic temple gleam
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(44, 66, 8, 18);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(46, 68, 4, 16);
      ctx.strokeStyle = 'rgba(217,70,239,0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(48, 40, 21, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (who === 'rayner') {
      // Massive broad shoulders & twin red shifting camera optics bolted to skull
      ctx.fillStyle = '#09090b';
      ctx.fillRect(26, 64, 44, 24);
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(32, 34, 14, 10);
      ctx.strokeRect(50, 34, 14, 10);
    } else if (who === 'enora' || who === 'enora_smoking') {
      // Short cropped men's-style blonde hair, black corporate blazer lapels, visible right cheek scar & lit cigarette
      ctx.fillStyle = '#e6c97a';
      ctx.beginPath();
      ctx.arc(48, 33, 18, Math.PI * 1.04, -0.04);
      ctx.fill();
      ctx.fillRect(30, 31, 6, 7);
      ctx.fillRect(60, 31, 6, 7);
      // Black blazer lapels & gold ForeignLegion collar pin
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(31, 65);
      ctx.lineTo(48, 82);
      ctx.lineTo(65, 65);
      ctx.lineTo(65, 86);
      ctx.lineTo(31, 86);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(35, 72, 4, 3);
      // Visible scar across right cheek
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(54, 44);
      ctx.lineTo(60, 52);
      ctx.stroke();
      // Cigarette & glowing orange ember ignoring NO SMOKING sign
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(54, 54, 13, 2.5);
      ctx.fillStyle = '#ff5a1f';
      ctx.fillRect(66, 54, 3, 2.5);
      // Faint rising smoke curl
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(67, 52);
      ctx.quadraticCurveTo(70 + Math.sin(phase * 3) * 2, 45, 66, 37);
      ctx.stroke();
    } else if (who === 'black_market_dealer') {
      // Hooded collar & green tech magnifying optic loupe
      ctx.strokeStyle = '#33ff88';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(56, 39, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (who === 'vercingetorix') {
      // High-collared obsidian coat, auburn mustache, golden forehead circuit runes
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(37, 49, 22, 5);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(41, 31);
      ctx.lineTo(48, 28);
      ctx.lineTo(55, 31);
      ctx.stroke();
    } else if (who === 'c208') {
      // Violet bob hair & cyan/magenta cybernetic collar
      ctx.fillStyle = '#9333ea';
      ctx.fillRect(29, 32, 6, 26);
      ctx.fillRect(61, 32, 6, 26);
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(32, 68);
      ctx.lineTo(48, 79);
      ctx.lineTo(64, 68);
      ctx.stroke();
    } else if (who === 'hades_anon') {
      // Shadowed back/side silhouette with sharp crimson & cobalt rim-lighting
      ctx.fillStyle = '#05050a';
      ctx.beginPath();
      ctx.ellipse(48, 44, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(48, 44, 19, Math.PI * 0.6, Math.PI * 1.4);
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(48, 44, 19, -Math.PI * 0.4, Math.PI * 0.4);
      ctx.stroke();
    } else if (who === 'pilot_radio') {
      // Aviation headset & boom mic
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(48, 36, 19, Math.PI * 1.05, -0.05);
      ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(64, 42);
      ctx.lineTo(52, 52);
      ctx.stroke();
    } else if (who === 'dex') {
      // Heavyweight Night-City fixer: plush fur collar, gold chain, trimmed beard & gold cigar ember
      ctx.fillStyle = '#92400e';
      ctx.fillRect(20, 62, 56, 14);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(48, 72, 13, 0.15, Math.PI - 0.15);
      ctx.stroke();
      // Full beard contour
      ctx.fillStyle = '#18181b';
      ctx.fillRect(34, 49, 28, 12);
      // Glowing cigar tip
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(55, 53, 14, 3);
      ctx.fillStyle = '#ff5a1f';
      ctx.fillRect(67, 53, 3, 3);
    } else if (who === 'maelstrom_gang' || who === 'maelstrom_royce') {
      // Exposed chrome face-plate seam & jagged borg jaw bolts
      ctx.fillStyle = who === 'maelstrom_royce' ? '#1e293b' : '#334155';
      ctx.fillRect(30, 30, 36, 18);
      ctx.strokeStyle = who === 'maelstrom_royce' ? '#ff5a1f' : '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(30, 30, 36, 18);
    } else if (who === 'princess_soldier') {
      // High neon-piped tactical collar
      ctx.strokeStyle = '#f43f8e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, 66);
      ctx.lineTo(48, 76);
      ctx.lineTo(66, 66);
      ctx.stroke();
    }

    // Eyes / Cyber-visor
    ctx.fillStyle = pal.accent;
    if (who === 'sav' || who === 'ens') {
      ctx.fillRect(34, 38, 28, 5);
    } else if (who === 'nomad_guard' || who === 'rayner') {
      // Twin protruding crimson cyberoptic / shifting camera lenses
      ctx.fillStyle = '#27272a';
      ctx.fillRect(33, 35, 13, 9);
      ctx.fillRect(50, 35, 13, 9);
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(39.5, 39.5, 4, 0, Math.PI * 2);
      ctx.arc(56.5, 39.5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fecdd3';
      ctx.fillRect(38, 38, 2, 2);
      ctx.fillRect(55, 38, 2, 2);
    } else if (who === 'trauma_team') {
      // Teal-cyan medical tactical visor
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(33, 37, 30, 6);
      ctx.fillStyle = '#ccfbf1';
      ctx.fillRect(36, 39, 24, 2);
    } else if (who === 'hammerhead') {
      // Piercing holographic tracking eyes + scanline sheen
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(38, 38, 7, 3);
      ctx.fillRect(51, 38, 7, 3);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.25)';
      for (let sy = 20; sy < 86; sy += 6) {
        ctx.fillRect(16, sy, 64, 1.5);
      }
    } else if (who === 'android_clerk') {
      // Slightly too-wide uncanny synth eyes
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(36, 37, 9, 5);
      ctx.fillRect(51, 37, 9, 5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(39, 38, 4, 3);
      ctx.fillRect(53, 38, 4, 3);
    } else if (who === 'c208_poncho') {
      // Subtle cyan-magenta rim glint under hood; face obscured
      ctx.fillStyle = 'rgba(0, 240, 255, 0.5)';
      ctx.fillRect(39, 40, 5, 2);
      ctx.fillRect(52, 40, 5, 2);
    } else if (who === 'eu_soldier') {
      // Glowing cyan tactical visor
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(33, 37, 30, 6);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(36, 39, 24, 2);
    } else if (who === 'zhan_ping') {
      // Calm psychic cyan-violet gaze
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(37, 38, 8, 4);
      ctx.fillRect(51, 38, 8, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(39, 39, 4, 2);
      ctx.fillRect(53, 39, 4, 2);
    } else if (who === 'cyber_psycho') {
      // Cracked red cyberoptics
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(36, 37, 8, 5);
      ctx.fillRect(52, 37, 8, 5);
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(37, 36);
      ctx.lineTo(43, 43);
      ctx.moveTo(57, 36);
      ctx.lineTo(53, 43);
      ctx.stroke();
    } else if (who === 'vercingetorix') {
      // Glowing violet Shroud eyes
      ctx.fillStyle = '#c84bff';
      ctx.fillRect(38, 38, 6, 3);
      ctx.fillRect(52, 38, 6, 3);
    } else if (who === 'c208') {
      // Icy blue cyber-assassin eyes
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(38, 38, 6, 3);
      ctx.fillRect(52, 38, 6, 3);
    } else if (who === 'hades_anon') {
      // Fully obscured shadowy silhouette — no facial features visible
    } else if (who === 'dex') {
      // Flashy gold-rimmed cyber-shades
      ctx.fillStyle = '#09090b';
      ctx.fillRect(33, 36, 13, 7);
      ctx.fillRect(50, 36, 13, 7);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(33, 36, 13, 7);
      ctx.strokeRect(50, 36, 13, 7);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(46, 38, 4, 2);
    } else if (who === 'maelstrom_gang' || who === 'maelstrom_royce') {
      // Iconic Maelstrom glowing crimson multi-optic visor cluster!
      ctx.fillStyle = '#09090b';
      ctx.fillRect(32, 33, 32, 13);
      ctx.fillStyle = '#ff2a4b';
      for (const [ox, oy, r] of [
        [37, 37, 2.5],
        [43, 41, 2.2],
        [48, 37, who === 'maelstrom_royce' ? 3.5 : 2.8],
        [54, 41, 2.2],
        [59, 37, 2.5],
      ]) {
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (who === 'maelstrom_royce') {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(46, 35, 4, 4);
      }
    } else if (who === 'princess_soldier') {
      // Sharp magenta neon street-visor
      ctx.fillStyle = '#f43f8e';
      ctx.fillRect(34, 37, 28, 5);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(38, 39, 20, 2);
    } else if (who === 'street_runner') {
      // Sleek cyan netrunner optic visor
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(35, 37, 26, 5);
      ctx.fillStyle = '#cffafe';
      ctx.fillRect(38, 39, 20, 2);
    } else if (who === 'houston') {
      ctx.fillStyle = 'rgba(226,232,240,0.65)';
      ctx.fillRect(36, 39, 9, 2);
      ctx.fillRect(51, 39, 9, 2);
    } else {
      ctx.fillRect(39, 39, 5, 3);
      ctx.fillRect(52, 39, 5, 3);
    }
  }

  // Animated Codec audio signal bar at bottom (96x96 procedural coordinate space)
  const barCount = 12;
  const barW = 5;
  const startX = 12;
  for (let i = 0; i < barCount; i++) {
    const amp = speaking
      ? 3 + Math.abs(Math.sin(phase * 9 + i * 0.85)) * 10
      : 2 + Math.abs(Math.sin(phase * 2 + i * 0.5)) * 2.5;
    ctx.fillStyle = pal.accent;
    ctx.globalAlpha = speaking ? 0.85 : 0.4;
    ctx.fillRect(startX + i * (barW + 1), 96 - 4 - amp, barW, amp);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

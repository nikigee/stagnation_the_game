import Phaser from 'phaser';

function createCanvasTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h);
  tex.refresh();
}

function drawTopDownHumanoid(
  ctx: CanvasRenderingContext2D,
  opts: {
    coat: string;
    accent: string;
    skin: string;
    hair: string;
    weapon?: 'pistol' | 'knife' | 'shotgun' | 'rifle' | 'magnum' | 'shroud' | 'none';
    visor?: boolean;
    bandana?: boolean;
    headphones?: boolean;
    bulky?: boolean;
  },
): void {
  const cx = 20;
  const cy = 20;
  const rx = opts.bulky ? 11 : 9;
  const ry = opts.bulky ? 15 : 13;

  // Ground drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(cx - 1, cy + 2, rx + 2, ry + 1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Psy-Mage Shroud aura ring
  if (opts.weapon === 'shroud') {
    ctx.strokeStyle = 'rgba(200, 75, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shoulders / Coat
  ctx.fillStyle = opts.coat;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = opts.accent;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Weapon / Hands extending right (+X)
  if (opts.weapon === 'pistol') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx + 6, cy + 2, 11, 4);
    ctx.fillStyle = opts.accent;
    ctx.fillRect(cx + 14, cy + 3, 5, 2);
  } else if (opts.weapon === 'magnum') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx + 6, cy + 2, 12, 4);
  } else if (opts.weapon === 'shotgun') {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(cx + 4, cy + 1, 15, 5);
    ctx.fillStyle = '#ffb000';
    ctx.fillRect(cx + 12, cy + 2, 4, 3);
  } else if (opts.weapon === 'rifle') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(cx + 4, cy + 2, 16, 4);
    ctx.fillStyle = '#ff2a4b';
    ctx.fillRect(cx + 15, cy + 3, 4, 2);
  } else if (opts.weapon === 'knife') {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy + 3);
    ctx.lineTo(cx + 19, cy + 1);
    ctx.lineTo(cx + 14, cy + 7);
    ctx.closePath();
    ctx.fill();
  } else if (opts.weapon === 'shroud') {
    ctx.fillStyle = '#c84bff';
    ctx.beginPath();
    ctx.arc(cx + 12, cy - 5, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + 12, cy + 5, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = opts.skin;
  ctx.beginPath();
  ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Hair on back/top side
  ctx.fillStyle = opts.hair;
  ctx.beginPath();
  ctx.arc(cx - 1.2, cy, 7.2, Math.PI * 0.45, Math.PI * 1.55);
  ctx.fill();

  if (opts.bandana) {
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 7, -Math.PI * 0.6, Math.PI * 0.6);
    ctx.stroke();
    // Bandana tails trailing behind
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy - 2);
    ctx.lineTo(cx - 13, cy - 5);
    ctx.moveTo(cx - 7, cy + 2);
    ctx.lineTo(cx - 12, cy + 6);
    ctx.stroke();
  }

  if (opts.headphones) {
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(cx - 2, cy - 9, 4, 3);
    ctx.fillRect(cx - 2, cy + 6, 4, 3);
  }

  if (opts.visor) {
    ctx.fillStyle = opts.accent;
    ctx.fillRect(cx + 3, cy - 4.5, 4, 9);
  }
}

function drawFallenBody(
  ctx: CanvasRenderingContext2D,
  coat: string,
  accent: string,
  skin: string,
): void {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(22, 16, 18, 9, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(22, 14, 16, 8, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(9, 13, 5.5, 0, Math.PI * 2);
  ctx.fill();
}

export class TextureFactory {
  static generateAll(scene: Phaser.Scene): void {
    this.generateTiles(scene);
    this.generateCharacters(scene);
    this.generateProps(scene);
    this.generateVfx(scene);
  }

  private static generateTiles(scene: Phaser.Scene): void {
    // Wet Parisian street asphalt
    createCanvasTex(scene, 'tile_asphalt', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#111520';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 48; i++) {
        const x = (i * 29) % w;
        const y = (i * 47) % h;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(90,120,160,0.08)' : 'rgba(0,0,0,0.22)';
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.fillStyle = 'rgba(0, 240, 255, 0.03)';
      ctx.fillRect(0, 30, w, 2);
    });

    // Sidewalk concrete slabs
    createCanvasTex(scene, 'tile_sidewalk', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#1b202d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.lineTo(32, h);
      ctx.stroke();
    });

    // Dark side alley
    createCanvasTex(scene, 'tile_alley', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#0d1018';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.strokeRect(0.5, 0.5, 31, 31);
      ctx.strokeRect(32.5, 32.5, 31, 31);
    });

    // Lobby hardwood planks
    createCanvasTex(scene, 'tile_hardwood', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#251c16';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = y % 32 === 0 ? 'rgba(255,210,160,0.04)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, y, w, 15);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(0, y + 15, w, 1);
        const seamX = (y * 3 + 22) % w;
        ctx.fillRect(seamX, y, 1, 15);
      }
    });

    // Security room slate tiles
    createCanvasTex(scene, 'tile_security', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#151c28';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)';
      ctx.strokeRect(1, 1, 30, 30);
      ctx.strokeRect(33, 1, 30, 30);
      ctx.strokeRect(1, 33, 30, 30);
      ctx.strokeRect(33, 33, 30, 30);
    });

    // Damian's apartment floor
    createCanvasTex(scene, 'tile_apartment', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#1c151c';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = y % 32 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, y, w, 15);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(0, y + 15, w, 1);
      }
    });

    // Bathroom ceramic tile
    createCanvasTex(scene, 'tile_bathroom', 32, 32, (ctx, w, h) => {
      ctx.fillStyle = '#17242b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(140, 220, 255, 0.09)';
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    });

    // Industrial steel overpass grating
    createCanvasTex(scene, 'tile_overpass', 32, 32, (ctx, w, h) => {
      ctx.fillStyle = '#181e2a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, h);
      ctx.moveTo(w, 0);
      ctx.lineTo(0, h);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    });

    // Arasake Noodle Soup interior floor
    createCanvasTex(scene, 'tile_ramen', 32, 32, (ctx, w, h) => {
      ctx.fillStyle = '#231318';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255, 42, 75, 0.12)';
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    });

    // Seine River dark water with neon shimmer
    createCanvasTex(scene, 'tile_water', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#07111e';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.fillRect(8, 14, 24, 2);
      ctx.fillRect(34, 38, 22, 2);
      ctx.fillStyle = 'rgba(255, 42, 75, 0.07)';
      ctx.fillRect(14, 52, 28, 2);
    });

    // Grizzly Grotto sticky dark club floor
    createCanvasTex(scene, 'tile_bar_floor', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#17131e';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.06)';
      ctx.strokeRect(0.5, 0.5, 31, 31);
      ctx.strokeRect(32.5, 32.5, 31, 31);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(12, 22, 5, 4);
      ctx.fillRect(46, 48, 4, 3);
    });

    // DJ stage illuminated floor
    createCanvasTex(scene, 'tile_stage', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#1d1230';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.fillRect(0, h - 4, w, 4);
    });

    // Industrial storage concrete
    createCanvasTex(scene, 'tile_storage', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#191d24';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    });

    // OXXO bright scuffed convenience-store linoleum tile
    createCanvasTex(scene, 'tile_oxxo', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#2d3544';
      ctx.fillRect(0, 0, w, h);
      // Alternating subtle linoleum checkerboard
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillRect(32, 32, 32, 32);
      ctx.strokeStyle = 'rgba(255, 79, 216, 0.1)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, 31, 31);
      ctx.strokeRect(32.5, 32.5, 31, 31);
      // Scuff marks
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
      ctx.beginPath();
      ctx.moveTo(8, 22);
      ctx.lineTo(18, 26);
      ctx.moveTo(42, 12);
      ctx.lineTo(50, 15);
      ctx.moveTo(20, 48);
      ctx.lineTo(31, 45);
      ctx.stroke();
    });

    // ENS back-room concrete barracks slab tile
    createCanvasTex(scene, 'tile_barracks', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#1b1f28';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(14, 18, 6, 4);
      ctx.fillRect(42, 44, 5, 5);
    });

    // Eastern Combat Zone rain-slick cracked asphalt
    createCanvasTex(scene, 'tile_combat_asphalt', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#0d1018';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i++) {
        const x = (i * 31) % w;
        const y = (i * 53) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 240, 255, 0.045)' : 'rgba(0, 0, 0, 0.3)';
        ctx.fillRect(x, y, 2, 2);
      }
      // Faint asphalt cracks & wet neon sheen
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(6, 14);
      ctx.lineTo(24, 22);
      ctx.lineTo(38, 18);
      ctx.stroke();
      ctx.fillStyle = 'rgba(217, 70, 239, 0.035)';
      ctx.fillRect(10, 42, 26, 3);
    });

    // Shelter Paris East: 1920s-meets-industrial mouldy concrete tile grid
    createCanvasTex(scene, 'tile_hotel_grunge', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#1d2026';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillRect(32, 32, 32, 32);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, 31, 31);
      ctx.strokeRect(32.5, 0.5, 31, 31);
      ctx.strokeRect(0.5, 32.5, 31, 31);
      ctx.strokeRect(32.5, 32.5, 31, 31);
      // Grime / damp concrete stains
      ctx.fillStyle = 'rgba(20, 40, 28, 0.22)';
      ctx.fillRect(10, 12, 9, 7);
      ctx.fillRect(40, 44, 11, 8);
    });
  }

  private static generateCharacters(scene: Phaser.Scene): void {
    createCanvasTex(scene, 'char_pliskin', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#1e293b',
        accent: '#00f0ff',
        skin: '#d8b494',
        hair: '#4a3525',
        weapon: 'pistol',
        bandana: true,
      });
    });

    createCanvasTex(scene, 'char_pliskin_knife', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#1e293b',
        accent: '#00f0ff',
        skin: '#d8b494',
        hair: '#4a3525',
        weapon: 'knife',
        bandana: true,
      });
    });

    createCanvasTex(scene, 'char_pliskin_shotgun', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#1e293b',
        accent: '#ffb000',
        skin: '#d8b494',
        hair: '#4a3525',
        weapon: 'shotgun',
        bandana: true,
      });
    });

    createCanvasTex(scene, 'char_pliskin_smg', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#1e293b',
        accent: '#33ff88',
        skin: '#d8b494',
        hair: '#4a3525',
        weapon: 'rifle',
        bandana: true,
      });
    });

    createCanvasTex(scene, 'char_mitch', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#143828',
        accent: '#33ff88',
        skin: '#5a3825',
        hair: '#18181b',
        weapon: 'pistol',
      });
    });

    createCanvasTex(scene, 'char_damian', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#1e293b',
        accent: '#33ff88',
        skin: '#e5d4cc',
        hair: '#18181b',
        weapon: 'none',
      });
    });

    createCanvasTex(scene, 'char_damian_kia', 44, 28, (ctx) => {
      drawFallenBody(ctx, '#1e293b', '#33ff88', '#e5d4cc');
    });

    createCanvasTex(scene, 'char_bartender', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#27272a',
        accent: '#94a3b8',
        skin: '#d2a282',
        hair: '#451a03',
        weapon: 'none',
        bulky: true,
      });
    });

    createCanvasTex(scene, 'char_patron', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#334155',
        accent: '#64748b',
        skin: '#d6b49c',
        hair: '#3f3f46',
        weapon: 'none',
      });
    });

    createCanvasTex(scene, 'char_marcus', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#0369a1',
        accent: '#38bdf8',
        skin: '#b97a56',
        hair: '#18181b',
        weapon: 'pistol',
      });
    });

    createCanvasTex(scene, 'char_houston', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#0f172a',
        accent: '#cbd5e1',
        skin: '#e2c2a8',
        hair: '#334155',
        weapon: 'pistol',
      });
    });

    createCanvasTex(scene, 'char_houston_ko', 44, 28, (ctx) => {
      // Subtle crimson pool under Houston's ruined charcoal suit
      ctx.fillStyle = 'rgba(185, 28, 28, 0.55)';
      ctx.beginPath();
      ctx.ellipse(23, 15, 14, 7.5, 0.08, 0, Math.PI * 2);
      ctx.fill();
      drawFallenBody(ctx, '#0f172a', '#cbd5e1', '#e2c2a8');
      // Dark hair cap matching char_houston
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(7.5, 12.5, 5.2, Math.PI * 0.55, Math.PI * 1.55);
      ctx.fill();
      // Skewered torso wound & emergency nano-stim glint
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(22, 13.5, 5, 3.2, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(16, 10, 4, 2);
    });

    createCanvasTex(scene, 'char_skye', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#3b0764',
        accent: '#c084fc',
        skin: '#e8d0c4',
        hair: '#9333ea',
        weapon: 'none',
        headphones: true,
      });
    });

    createCanvasTex(scene, 'char_kostika', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#9a3412',
        accent: '#fb923c',
        skin: '#d99b78',
        hair: '#7c2d12',
        weapon: 'none',
        bulky: true,
      });
    });

    createCanvasTex(scene, 'char_kostika_ko', 44, 28, (ctx) => {
      drawFallenBody(ctx, '#9a3412', '#fb923c', '#d99b78');
    });

    createCanvasTex(scene, 'char_sav', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#334155',
        accent: '#ff2a4b',
        skin: '#c48b6b',
        hair: '#1e1e24',
        weapon: 'pistol',
        visor: true,
        bulky: true,
      });
    });

    createCanvasTex(scene, 'char_sav_kia', 44, 28, (ctx) => {
      drawFallenBody(ctx, '#334155', '#ff2a4b', '#c48b6b');
    });

    createCanvasTex(scene, 'char_elise', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#27272a',
        accent: '#d946ef',
        skin: '#f0d2c0',
        hair: '#a855f7',
        weapon: 'magnum',
      });
    });

    createCanvasTex(scene, 'char_ens_rifle', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#241129',
        accent: '#f43f5e',
        skin: '#94a3b8',
        hair: '#09090b',
        weapon: 'rifle',
        visor: true,
      });
    });

    createCanvasTex(scene, 'char_ens_breacher', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#2b1024',
        accent: '#ffb000',
        skin: '#94a3b8',
        hair: '#09090b',
        weapon: 'shotgun',
        visor: true,
        bulky: true,
      });
    });

    createCanvasTex(scene, 'char_ens_psymage', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#3b0764',
        accent: '#c84bff',
        skin: '#cbd5e1',
        hair: '#1e1b4b',
        weapon: 'shroud',
        visor: true,
      });
    });

    // Zhan Ping: OXXO pink apron + dark hair + subtle psychic cyan-violet glow
    createCanvasTex(scene, 'char_zhan_ping', 40, 40, (ctx) => {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(20, 20, 15, 0, Math.PI * 2);
      ctx.stroke();

      drawTopDownHumanoid(ctx, {
        coat: '#db2777',
        accent: '#38bdf8',
        skin: '#dfb895',
        hair: '#18181b',
        weapon: 'none',
      });

      // Apron tie / collar detail
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(22, 13, 4, 14);
    });

    // Cyber-Psycho: shirtless, neon pink mohawk, chrome cyberarm/cyberleg, pop-out wrist gun
    createCanvasTex(scene, 'char_cyber_psycho', 40, 40, (ctx) => {
      const cx = 20;
      const cy = 20;
      // Ground drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx - 1, cy + 2, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shirtless torso
      ctx.fillStyle = '#c89e85';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 9.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff007f';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Chrome cyberarm (right arm) & cyberleg accent (left hip)
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx + 2, cy + 5, 12, 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 6, cy - 12, 6, 4);

      // Pop-out wrist gun barrel
      ctx.fillStyle = '#18181b';
      ctx.fillRect(cx + 12, cy + 5, 8, 4);
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(cx + 17, cy + 6, 4, 2);

      // Head + shaved sides
      ctx.fillStyle = '#c89e85';
      ctx.beginPath();
      ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
      ctx.fill();

      // Neon pink mohawk ridge
      ctx.fillStyle = '#ff007f';
      ctx.fillRect(cx - 6, cy - 2, 11, 4);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(cx - 4, cy - 1, 7, 2);

      // Red cyberoptic eyes
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(cx + 4, cy - 3.5, 3, 2.5);
      ctx.fillRect(cx + 4, cy + 1, 3, 2.5);
    });

    // EU Soldier: dark EU tactical armor + glowing cyan visor
    createCanvasTex(scene, 'char_eu_soldier', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#1e293b',
        accent: '#00f0ff',
        skin: '#334155',
        hair: '#0f172a',
        weapon: 'rifle',
        visor: true,
        bulky: true,
      });
    });

    // ENS Recruit: hooded/dark jacket with crimson/violet ENS armband
    createCanvasTex(scene, 'char_ens_recruit', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#1f1629',
        accent: '#f43f5e',
        skin: '#c7a48b',
        hair: '#18181b',
        weapon: 'pistol',
      });
      // Crimson/violet ENS armband
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(16, 7, 6, 3);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(16, 30, 6, 3);
    });

    // Nomad NVG Guard: mismatched scrappy armor + protruding red night-vision lenses
    createCanvasTex(scene, 'char_nomad_nvg', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#44403c',
        accent: '#ff2a4b',
        skin: '#b88b6d',
        hair: '#27272a',
        weapon: 'rifle',
      });
      // Protruding red NVG lenses
      ctx.fillStyle = '#18181b';
      ctx.fillRect(24, 14, 6, 5);
      ctx.fillRect(24, 21, 6, 5);
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(28, 15, 3, 3);
      ctx.fillRect(28, 22, 3, 3);
    });

    // Nomad Scrapper: bulky asymmetric chrome & rusted pauldrons
    createCanvasTex(scene, 'char_nomad_scrapper', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#3f3f46',
        accent: '#ffb000',
        skin: '#a87d60',
        hair: '#18181b',
        weapon: 'shotgun',
        visor: true,
        bulky: true,
      });
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(12, 6, 10, 4);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(13, 30, 10, 4);
    });

    // Nomad MRI Tech: violet-accented lab/scrap rig & magnetic disruptor
    createCanvasTex(scene, 'char_nomad_tech', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#2e1065',
        accent: '#c84bff',
        skin: '#cbd5e1',
        hair: '#1e1b4b',
        weapon: 'shroud',
        visor: true,
      });
    });

    // Jade Parker: A-list popstar with luxury magenta/pink trim
    createCanvasTex(scene, 'char_jade_parker', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#be185d',
        accent: '#f9a8d4',
        skin: '#ecd0c2',
        hair: '#f472b6',
        weapon: 'none',
      });
    });

    // Trauma Team Combat Medic: crisp white/teal armor + red cross shoulder badge
    createCanvasTex(scene, 'char_trauma_medic', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#e2e8f0',
        accent: '#2dd4bf',
        skin: '#0f172a',
        hair: '#0f172a',
        weapon: 'rifle',
        visor: true,
        bulky: true,
      });
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(16, 10, 6, 2);
      ctx.fillRect(18, 8, 2, 6);
    });

    // Uncanny-Valley Android Clerk
    createCanvasTex(scene, 'char_android_clerk', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#1e293b',
        accent: '#94a3b8',
        skin: '#e2e8f0',
        hair: '#334155',
        weapon: 'none',
      });
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(24, 16, 2, 2);
      ctx.fillRect(24, 22, 2, 2);
    });

    // Combat Zone Vagrant
    createCanvasTex(scene, 'char_vagrant', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#3f3f46',
        accent: '#78716c',
        skin: '#b8947a',
        hair: '#27272a',
        weapon: 'none',
      });
    });

    // C208 in charcoal-grey hooded rain poncho with cyan/magenta rim accents
    createCanvasTex(scene, 'char_c208_poncho', 44, 44, (ctx) => {
      const cx = 22;
      const cy = 22;
      // Rain shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.beginPath();
      ctx.ellipse(cx - 1, cy + 2, 13, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Charcoal-grey poncho drape
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 12, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Magenta rim highlight on poncho folds
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 11.5, Math.PI * 0.75, Math.PI * 1.45);
      ctx.stroke();

      // Deep hood obscuring face
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx + 1, cy, 7.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx + 1, cy, 7.6, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    });

    // Rooftop Cyberpsycho silhouette
    createCanvasTex(scene, 'char_psycho_rooftop', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#18181b',
        accent: '#ff007f',
        skin: '#64748b',
        hair: '#ff007f',
        weapon: 'knife',
      });
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(24, 16, 3, 2);
      ctx.fillRect(24, 22, 3, 2);
    });
  }

  private static generateProps(scene: Phaser.Scene): void {
    // Laser turret base & rotating head
    createCanvasTex(scene, 'prop_turret_base', 32, 32, (ctx) => {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(16, 16, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(16, 16, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_turret_head', 36, 36, (ctx) => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(14, 13, 18, 10);
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(18, 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(28, 16, 6, 4);
    });

    // Server rack
    createCanvasTex(scene, 'prop_server_rack', 58, 78, (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      for (let y = 10; y < h - 10; y += 12) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(7, y, w - 14, 8);
        ctx.fillStyle = y % 24 === 10 ? '#33ff88' : '#00f0ff';
        ctx.fillRect(10, y + 2, 12, 4);
        ctx.fillStyle = '#ffb000';
        ctx.fillRect(w - 18, y + 2, 5, 4);
      }
    });

    // Zetatech vending machine
    createCanvasTex(scene, 'prop_vending', 38, 54, (ctx, w, h) => {
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#020617';
      ctx.fillRect(6, 8, w - 12, 26);
      // Glowing rows
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(9, 12, 8, 4);
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(20, 12, 8, 4);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(9, 20, 19, 4);
      ctx.fillStyle = '#ffb000';
      ctx.fillRect(9, 28, 12, 3);
      // Dispenser slot
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(8, 39, w - 16, 9);
    });

    // Lobby check-in kiosk
    createCanvasTex(scene, 'prop_kiosk', 72, 30, (ctx, w, h) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.35)';
      ctx.fillRect(8, 7, 24, 14);
      ctx.fillRect(40, 7, 24, 14);
    });

    // Balcony desk (Hades's code & surveillance photos)
    createCanvasTex(scene, 'prop_desk_balcony', 56, 84, (ctx, w, h) => {
      ctx.fillStyle = '#3b2b20';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#6b4f3a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Monitor
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(8, 10, 22, 34);
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(11, 14, 14, 24);
      // Surveillance photos scattered
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(10, 52, 16, 12);
      ctx.fillRect(28, 48, 18, 14);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(12, 54, 12, 8);
      ctx.fillRect(30, 50, 14, 10);
    });

    // Conspiracy wall & burner table
    createCanvasTex(scene, 'prop_conspiracy', 64, 54, (ctx, w, h) => {
      ctx.fillStyle = '#293242';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Clippings & red conspiracy strings
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(8, 8, 14, 12);
      ctx.fillRect(40, 10, 14, 14);
      ctx.fillRect(22, 30, 16, 14);
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(15, 14);
      ctx.lineTo(47, 17);
      ctx.lineTo(30, 37);
      ctx.lineTo(15, 14);
      ctx.stroke();
    });

    // Kitchen island / No-Poz, Mother cans, pizza boxes
    createCanvasTex(scene, 'prop_nopoz', 84, 38, (ctx, w, h) => {
      ctx.fillStyle = '#33292a';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Pizza box
      ctx.fillStyle = '#d6b485';
      ctx.fillRect(8, 7, 22, 22);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(13, 12, 12, 12);
      // Glowing cyan No-Poz vials
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(40, 10, 5, 12);
      ctx.fillRect(48, 12, 5, 12);
      // Green stim & red/black Mother cans
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(58, 11, 6, 13);
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(72, 14, 4, 0, Math.PI * 2);
      ctx.arc(71, 25, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Self-destruct notes desk
    createCanvasTex(scene, 'prop_notes_desk', 58, 44, (ctx, w, h) => {
      ctx.fillStyle = '#3f2e21';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#7c5d43';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(8, 8, 18, 24);
      ctx.fillStyle = '#ffb000';
      ctx.fillRect(32, 10, 18, 14);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(11, 13, 12, 2);
      ctx.fillRect(11, 18, 10, 2);
      ctx.fillRect(11, 23, 13, 2);
    });

    // Messy bedroom bed
    createCanvasTex(scene, 'prop_bed', 78, 48, (ctx, w, h) => {
      ctx.fillStyle = '#312e81';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(6, 7, 16, 34);
    });

    // Arasake Ramen Shop counter
    createCanvasTex(scene, 'prop_ramen_counter', 160, 32, (ctx, w, h) => {
      ctx.fillStyle = '#451a1a';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Ramen bowls
      for (let x = 24; x < w - 20; x += 36) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(x, 16, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(x, 16, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Burner phone pickup
    createCanvasTex(scene, 'prop_burner_phone', 22, 22, (ctx) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(5, 2, 12, 18);
      ctx.strokeStyle = '#ffb000';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(5, 2, 12, 18);
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(7, 5, 8, 7);
    });

    // Shotgun pickup
    createCanvasTex(scene, 'prop_shotgun_pickup', 32, 14, (ctx) => {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(2, 4, 28, 6);
      ctx.fillStyle = '#ffb000';
      ctx.fillRect(4, 3, 9, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(14, 5, 14, 3);
    });

    // Stim pickup
    createCanvasTex(scene, 'prop_stim_pickup', 18, 18, (ctx) => {
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(6, 2, 6, 14);
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(7, 4, 4, 8);
    });

    // === GRIZZLY GROTTO PROPS ===
    createCanvasTex(scene, 'prop_bar_counter', 190, 48, (ctx, w, h) => {
      ctx.fillStyle = '#2d1c16';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Neon bottles & glasses
      const cols = ['#00f0ff', '#ffb000', '#33ff88', '#c84bff', '#ff2a4b'];
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(18 + i * 21, 10, 6, 12);
      }
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(14, 30, w - 28, 10);
    });

    createCanvasTex(scene, 'prop_round_table', 46, 46, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(24, 25, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b2434';
      ctx.beginPath();
      ctx.arc(23, 23, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(18, 18, 4, 4);
      ctx.fillStyle = '#ffb000';
      ctx.fillRect(26, 22, 4, 4);
    });

    createCanvasTex(scene, 'prop_dj_booth', 110, 38, (ctx, w, h) => {
      ctx.fillStyle = '#181028';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Turntables
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(28, 19, 12, 0, Math.PI * 2);
      ctx.arc(82, 19, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(28, 19, 8, 0, Math.PI * 2);
      ctx.arc(82, 19, 8, 0, Math.PI * 2);
      ctx.stroke();
      // Mixer LEDs
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(48, 10, 14, 4);
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(48, 18, 14, 4);
      ctx.fillStyle = '#ffb000';
      ctx.fillRect(48, 25, 14, 4);
    });

    createCanvasTex(scene, 'prop_roulette', 34, 34, (ctx) => {
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(2, 2, 30, 30);
      ctx.strokeStyle = '#ffb000';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, 30, 30);
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.arc(17, 17, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#33ff88';
      ctx.beginPath();
      ctx.arc(17, 17, 6, 0, Math.PI * 2);
      ctx.stroke();
    });

    createCanvasTex(scene, 'prop_toilet', 28, 34, (ctx) => {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(5, 2, 18, 10);
      ctx.beginPath();
      ctx.ellipse(14, 21, 9, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.ellipse(14, 21, 5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_sink', 56, 20, (ctx, w, h) => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(6, 4, 16, 12);
      ctx.fillRect(34, 4, 16, 12);
    });

    createCanvasTex(scene, 'prop_crates', 54, 42, (ctx) => {
      ctx.fillStyle = '#3b2f23';
      ctx.fillRect(2, 2, 26, 26);
      ctx.strokeStyle = '#785a3a';
      ctx.strokeRect(2, 2, 26, 26);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(41, 24, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.stroke();
    });

    createCanvasTex(scene, 'prop_fridge', 36, 44, (ctx, w, h) => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#94a3b8';
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(8, 8, 14, 10);
      ctx.fillStyle = '#ffb000';
      ctx.fillRect(8, 24, 18, 4);
    });

    createCanvasTex(scene, 'prop_cctv_desk', 68, 42, (ctx, w, h) => {
      ctx.fillStyle = '#292524';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#57534e';
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Dual CCTV monitors
      ctx.fillStyle = '#041a10';
      ctx.fillRect(8, 7, 22, 16);
      ctx.fillRect(36, 7, 22, 16);
      ctx.strokeStyle = '#33ff88';
      ctx.strokeRect(8, 7, 22, 16);
      ctx.strokeRect(36, 7, 22, 16);
      ctx.fillStyle = '#ffb000';
      ctx.fillRect(14, 28, 36, 6);
    });

    createCanvasTex(scene, 'prop_wine_cabinet', 46, 36, (ctx, w, h) => {
      ctx.fillStyle = '#3b1d26';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#ffb000';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#be123c';
      ctx.fillRect(10, 10, 8, 16);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(28, 12, 8, 12);
    });

    createCanvasTex(scene, 'prop_dumpster', 56, 34, (ctx, w, h) => {
      ctx.fillStyle = '#14532d';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#4ade80';
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#052e16';
      ctx.fillRect(6, 6, w - 12, h - 12);
    });

    createCanvasTex(scene, 'prop_techscanner', 22, 22, (ctx) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(3, 4, 16, 14);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(3, 4, 16, 14);
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(6, 7, 10, 5);
    });

    createCanvasTex(scene, 'prop_smg_pickup', 28, 14, (ctx) => {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(3, 4, 22, 6);
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(6, 3, 10, 8);
    });

    // === OXXO & ENS BARRACKS & CONVOY PROPS ===
    createCanvasTex(scene, 'prop_oxxo_shelf', 116, 22, (ctx, w, h) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1, 1, w - 2, h - 2);
      ctx.strokeStyle = '#ff4fd8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      const colors = ['#f43f5e', '#38bdf8', '#fbbf24', '#33ff88', '#c084fc', '#fb923c'];
      for (let x = 6; x < w - 10; x += 12) {
        ctx.fillStyle = colors[(x / 6) % colors.length];
        ctx.fillRect(x, 4, 8, 6);
        ctx.fillStyle = colors[((x / 6) + 2) % colors.length];
        ctx.fillRect(x, 12, 8, 6);
      }
    });

    createCanvasTex(scene, 'prop_hot_food', 34, 44, (ctx, w, h) => {
      ctx.fillStyle = '#29181c';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Glowing amber/red heat case ("30% FRESH MEAT" vibe)
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(6, 6, w - 12, h - 14);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(8, 9, 7, 10);
      ctx.fillRect(19, 9, 7, 10);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(8, 23, 18, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(7, 36, w - 14, 3);
    });

    createCanvasTex(scene, 'prop_coffee_machine', 30, 32, (ctx, w, h) => {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(6, 6, 18, 10);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(8, 8, 5, 3);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(16, 8, 5, 3);
      // Coffee carafe
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(15, 22, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_bunk_bed', 70, 32, (ctx, w, h) => {
      ctx.fillStyle = '#334155';
      ctx.fillRect(1, 1, w - 2, h - 2);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      // Mattress
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, 4, w - 8, h - 8);
      // Pillow & crimson/violet blanket
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(6, 6, 14, h - 12);
      ctx.fillStyle = '#4c1d95';
      ctx.fillRect(24, 5, w - 30, h - 10);
      ctx.fillStyle = '#9f1239';
      ctx.fillRect(24, 5, 10, h - 10);
    });

    createCanvasTex(scene, 'prop_ens_flag', 32, 42, (ctx, w, h) => {
      ctx.fillStyle = '#2e1065';
      ctx.fillRect(3, 3, w - 6, h - 6);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      // Gallic emblem diamond
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(w / 2, 9);
      ctx.lineTo(w - 9, h / 2);
      ctx.lineTo(w / 2, h - 9);
      ctx.lineTo(9, h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    createCanvasTex(scene, 'prop_vercingetorix_painting', 58, 28, (ctx, w, h) => {
      // Ornate gold frame
      ctx.fillStyle = '#78350f';
      ctx.fillRect(1, 1, w - 2, h - 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      // Classical dark canvas
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(5, 5, w - 10, h - 10);
      // Crimson cloak & bronze warrior figure
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(16, 11, 26, 12);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(29, 12, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(39, 7);
      ctx.lineTo(43, 21);
      ctx.stroke();
    });

    createCanvasTex(scene, 'prop_taxi', 88, 42, (ctx, w, h) => {
      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(2, 4, w - 2, h - 2);
      // Sleek cyber-yellow ZhengDrive body
      ctx.fillStyle = '#eab308';
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.strokeStyle = '#0d9488';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      // Teal side racing stripe & roof
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(10, 17, w - 20, 8);
      // Windshields
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(20, 7, 14, h - 14);
      ctx.fillRect(54, 7, 12, h - 14);
      // Glowing roof taxi sign
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(39, 15, 8, 12);
      // Headlights & taillights
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(w - 6, 7, 3, 7);
      ctx.fillRect(w - 6, h - 14, 3, 7);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(3, 7, 3, 7);
      ctx.fillRect(3, h - 14, 3, 7);
    });

    createCanvasTex(scene, 'prop_eu_tank', 128, 66, (ctx, w, h) => {
      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(4, 6, w - 12, h - 6);
      // Armored treads / hover skirts
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(6, 4, 92, 12);
      ctx.fillRect(6, h - 16, 92, 12);
      // Main hull
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(10, 12, 84, h - 24);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(10, 12, 84, h - 24);
      // Cyan EU tactical stripes
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(16, 15, 16, 4);
      ctx.fillRect(16, h - 19, 16, 4);
      // Turret & long cannon barrel (+X)
      ctx.fillStyle = '#334155';
      ctx.fillRect(32, 19, 38, h - 38);
      ctx.strokeStyle = '#64748b';
      ctx.strokeRect(32, 19, 38, h - 38);
      ctx.fillStyle = '#475569';
      ctx.fillRect(70, 29, 54, 8);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(118, 30, 6, 6);
    });

    createCanvasTex(scene, 'prop_eu_apc', 96, 48, (ctx, w, h) => {
      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(3, 5, w - 4, h - 4);
      // Wheels
      ctx.fillStyle = '#09090b';
      for (const wx of [14, 42, 70]) {
        ctx.fillRect(wx, 2, 14, 6);
        ctx.fillRect(wx, h - 8, 14, 6);
      }
      // Armored APC hull
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(6, 6, w - 12, h - 12);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      // Viewport slit & roof hatch
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(w - 18, 14, 5, h - 28);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(44, h / 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.stroke();
    });

    createCanvasTex(scene, 'prop_psycho_kia', 44, 28, (ctx) => {
      // Downed cyber-psycho corpse with failing chrome & sparks
      drawFallenBody(ctx, '#c89e85', '#ff007f', '#c89e85');
      // Failing chrome arm & leg plating
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(18, 18, 12, 5);
      ctx.fillRect(30, 8, 10, 4);
      // Neon pink mohawk on fallen head
      ctx.fillStyle = '#ff007f';
      ctx.fillRect(5, 11, 7, 3);
      // Failing sparks
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(23, 19, 3, 2);
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(14, 9, 3, 2);
    });

    // === EPISODE 4 — EASTERN COMBAT ZONE & SHELTER PARIS EAST PROPS ===
    createCanvasTex(scene, 'prop_mri_machine', 96, 68, (ctx, w, h) => {
      // Base platform
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, 6, w - 8, h - 12);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 6, w - 8, h - 12);
      // Cylindrical magnet ring
      ctx.fillStyle = '#334155';
      ctx.fillRect(14, 10, 42, h - 20);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 10, 42, h - 20);
      // Purple magnetic bore glow
      ctx.fillStyle = '#581c87';
      ctx.fillRect(24, 16, 22, h - 32);
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(30, 22, 10, h - 44);
      // Sliding patient gurney
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(46, 20, 44, 28);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(46, 20, 44, 28);
      // Pulsing red neck signal blocker node
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(60, 34, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_holo_pedestal', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(0, 240, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_billboard_fl', 92, 34, (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#ffb000';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(8, 8, 16, 18);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(30, 10, 52, 4);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(30, 18, 42, 4);
    });

    createCanvasTex(scene, 'prop_billboard_tt', 92, 34, (ctx, w, h) => {
      ctx.fillStyle = '#041a1c';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Red cross icon
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(14, 8, 5, 18);
      ctx.fillRect(8, 14, 17, 5);
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(31, 10, 52, 4);
      ctx.fillStyle = '#ccfbf1';
      ctx.fillRect(31, 18, 44, 4);
    });

    createCanvasTex(scene, 'prop_barricade_eu', 64, 24, (ctx, w, h) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2, 3, w - 4, h - 6);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 3, w - 4, h - 6);
      // Hazard stripes
      ctx.fillStyle = '#eab308';
      for (let x = 8; x < w - 12; x += 14) {
        ctx.fillRect(x, 6, 7, h - 12);
      }
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(4, 4, 4, 4);
      ctx.fillRect(w - 8, 4, 4, 4);
    });

    createCanvasTex(scene, 'prop_automated_kiosk', 86, 48, (ctx, w, h) => {
      ctx.fillStyle = '#181e29';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Barred service window
      ctx.fillStyle = '#090d16';
      ctx.fillRect(10, 8, w - 20, 20);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      for (let bx = 18; bx < w - 14; bx += 10) {
        ctx.beginPath();
        ctx.moveTo(bx, 8);
        ctx.lineTo(bx, 28);
        ctx.stroke();
      }
      // Automated payment terminal glow
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(14, 33, 20, 7);
      ctx.fillStyle = '#ffb000';
      ctx.fillRect(44, 33, 26, 7);
    });

    createCanvasTex(scene, 'prop_visa_dossier', 56, 38, (ctx, w, h) => {
      ctx.fillStyle = '#292524';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#78716c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Fake passports & VISA sheets
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(8, 8, 12, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(24, 9, 14, 18);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(27, 13, 8, 3);
      // Instant-message terminal
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(40, 8, 11, 22);
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(42, 11, 7, 14);
    });

    createCanvasTex(scene, 'prop_dropped_pistol', 22, 14, (ctx) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(3, 3, 15, 5);
      ctx.fillRect(5, 7, 5, 5);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(14, 4, 4, 2);
    });

    // ================= EPISODE 5: LA PITT TILES, CHARACTERS & PROPS =================
    createCanvasTex(scene, 'tile_pitt_market', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#151621';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
      ctx.fillRect(6, 6, 22, 18);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
      ctx.fillRect(36, 36, 20, 20);
    });

    createCanvasTex(scene, 'tile_metro_platform', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#181a20';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 32) {
        for (let y = 0; y < h; y += 32) {
          ctx.strokeRect(x, y, 32, 32);
        }
      }
      ctx.fillStyle = 'rgba(234, 179, 8, 0.06)';
      ctx.fillRect(0, 0, w, 6);
    });

    createCanvasTex(scene, 'tile_penthouse_marble', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#101222';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.12)';
      ctx.beginPath();
      ctx.moveTo(4, 52);
      ctx.lineTo(28, 36);
      ctx.lineTo(58, 14);
      ctx.stroke();
    });

    // Pliskin with Slot [5] FN-RAL Battle Rifle
    createCanvasTex(scene, 'char_pliskin_rifle', 40, 40, (ctx) => {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(18, 20, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#4a3525';
      ctx.beginPath();
      ctx.arc(18, 20, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillRect(12, 16, 12, 3);
      // Long FN-RAL battle rifle barrel
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(20, 17, 19, 5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(32, 18.5, 6, 2);
    });

    const makeTopDownUnit = (
      key: string,
      bodyCol: string,
      rimCol: string,
      headCol: string,
      weaponCol?: string,
      weaponLen = 12,
    ) => {
      createCanvasTex(scene, key, 40, 40, (ctx) => {
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(18, 20, 10, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = headCol;
        ctx.beginPath();
        ctx.arc(18, 20, 6.5, 0, Math.PI * 2);
        ctx.fill();
        if (weaponCol) {
          ctx.fillStyle = weaponCol;
          ctx.fillRect(22, 18, weaponLen, 4);
        }
      });
    };

    makeTopDownUnit('char_louis', '#44403c', '#f59e0b', '#94a3b8');
    makeTopDownUnit('char_madame', '#4c1d95', '#c084fc', '#e2e8f0');
    makeTopDownUnit('char_bituitus', '#1e1b4b', '#fbbf24', '#18181b', '#c84bff', 15);
    makeTopDownUnit('char_bituitus_guard', '#1e293b', '#ffb000', '#0f172a', '#ffb000', 14);
    makeTopDownUnit('char_rave_enforcer', '#3b0764', '#d946ef', '#18181b', '#d946ef', 13);
    makeTopDownUnit('char_pitt_dealer', '#1c1917', '#33ff88', '#27272a');
    makeTopDownUnit('char_tourist', '#334155', '#38bdf8', '#d6b485');
    makeTopDownUnit('char_rayner', '#0f172a', '#ff2a4b', '#18181b', '#ff2a4b', 14);

    // C208 standing on water in grey rain poncho hoisting an RPG launcher
    createCanvasTex(scene, 'char_c208_rpg', 48, 48, (ctx) => {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(22, 24, 12, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(22, 24, 13, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      ctx.strokeStyle = '#d946ef';
      ctx.beginPath();
      ctx.arc(22, 24, 13, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      // Hood
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(22, 24, 7.5, 0, Math.PI * 2);
      ctx.fill();
      // Shouldered RPG tube & crimson warhead tip
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(6, 13, 30, 5);
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(2, 12, 6, 7);
    });

    createCanvasTex(scene, 'prop_rpg_rocket', 24, 10, (ctx) => {
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(2, 2, 10, 6);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(12, 3, 10, 4);
    });

    // Sleek Luxury Corporate AV parked on La Pitt landing pads
    createCanvasTex(scene, 'prop_luxury_av', 148, 76, (ctx, _w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(14, 16);
      ctx.lineTo(120, 8);
      ctx.lineTo(144, h / 2);
      ctx.lineTo(120, h - 8);
      ctx.lineTo(14, h - 16);
      ctx.lineTo(4, h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Glossy cockpit canopy & silver trim
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(72, 20, 46, 36);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(16, 18, 12, 8);
      ctx.fillRect(16, h - 26, 12, 8);
    });

    createCanvasTex(scene, 'prop_market_stall', 96, 48, (ctx, w, h) => {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Corrugated sheet-metal ribs
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      for (let x = 12; x < w - 8; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, 4);
        ctx.lineTo(x, h - 4);
        ctx.stroke();
      }
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(10, h - 12, 28, 5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(54, h - 12, 30, 5);
    });

    createCanvasTex(scene, 'prop_gambling_table', 78, 52, (ctx, w, h) => {
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(28, 22, 8, 8);
      ctx.fillRect(42, 20, 8, 8);
    });

    createCanvasTex(scene, 'prop_metro_train', 240, 84, (ctx, w, h) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, 6, w - 8, h - 12);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 6, w - 8, h - 12);
      // Graffiti streaks & dark shattered windows
      ctx.fillStyle = '#090d16';
      for (let x = 22; x < w - 34; x += 44) {
        ctx.fillRect(x, 16, 30, 14);
        ctx.fillRect(x, h - 30, 30, 14);
      }
      ctx.fillStyle = 'rgba(217, 70, 239, 0.55)';
      ctx.fillRect(58, 34, 68, 14);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.fillRect(140, 36, 46, 12);
    });

    createCanvasTex(scene, 'prop_rave_speaker', 44, 44, (ctx, w, h) => {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#d946ef';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_penthouse_sofa', 92, 40, (ctx, w, h) => {
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(3, 3, w - 6, h - 6);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#581c87';
      ctx.fillRect(10, 10, w - 20, h - 18);
    });

    createCanvasTex(scene, 'prop_champagne_bar', 110, 42, (ctx, w, h) => {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(16, 12, 12, 18);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(42, 10, 10, 22);
      ctx.fillRect(58, 12, 10, 20);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(80, 14, 16, 14);
    });

    // ================= EPISODE 6: EIFFEL TOWER RESTAURANT ASSETS =================
    createCanvasTex(scene, 'tile_eiffel_parquet', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#14111d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.14)';
      ctx.lineWidth = 1;
      for (let y = 0; y < h; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.1)';
      ctx.strokeRect(1, 1, w - 2, h - 2);
    });

    createCanvasTex(scene, 'tile_paris_night_sky', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.fillRect(12, 18, 4, 4);
      ctx.fillStyle = 'rgba(192, 132, 252, 0.08)';
      ctx.fillRect(44, 42, 3, 3);
    });

    makeTopDownUnit('char_enora', '#09090b', '#fbbf24', '#e6c97a');
    makeTopDownUnit('char_fl_guard', '#0f172a', '#ff2a4b', '#1e293b', '#94a3b8', 14);
    makeTopDownUnit('char_affluent_diner', '#1e1b4b', '#94a3b8', '#cbd5e1');

    createCanvasTex(scene, 'prop_dining_table', 112, 92, (ctx, w, h) => {
      // Crisp white linen tablecloth trimmed with warm brass
      ctx.fillStyle = '#1e2436';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(8, 8, w - 16, h - 16);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      // Subtle center runner
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(16, h / 2 - 8, w - 32, 16);
    });

    createCanvasTex(scene, 'prop_seafood_platter', 46, 36, (ctx, w, h) => {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Fresh ice bed & crimson/amber seafood accents
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, 15, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(14, 13, 8, 5);
      ctx.fillRect(24, 18, 9, 5);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(20, 21, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_no_smoking_sign', 34, 34, (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 12, 0, Math.PI * 2);
      ctx.stroke();
      // Cigarette bar inside circle
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(10, 16, 13, 3);
      ctx.fillStyle = '#ff5a1f';
      ctx.fillRect(22, 16, 3, 3);
      // Red prohibition slash
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(9, 9);
      ctx.lineTo(25, 25);
      ctx.stroke();
    });

    createCanvasTex(scene, 'prop_elevator_doors', 38, 126, (ctx, w, h) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Glass & brass twin sliding panels
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.fillRect(8, 8, w - 16, h / 2 - 11);
      ctx.fillRect(8, h / 2 + 3, w - 16, h / 2 - 11);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(6, h / 2);
      ctx.lineTo(w - 6, h / 2);
      ctx.stroke();
    });

    createCanvasTex(scene, 'prop_holo_tablet', 26, 20, (ctx, w, h) => {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = 'rgba(255, 42, 75, 0.45)';
      ctx.fillRect(5, 5, w - 10, h - 10);
    });

    // ================= EPISODE 7: NOTRE DAME FINALE ASSETS =================
    createCanvasTex(scene, 'tile_bridge_cobble', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#141824';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      for (let y = 0; y < h; y += 16) {
        const offset = (y / 16) % 2 === 0 ? 0 : 12;
        for (let x = -12; x < w; x += 24) {
          ctx.strokeRect(x + offset, y, 24, 16);
        }
      }
      ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
      ctx.fillRect(0, 0, w, 12);
    });

    createCanvasTex(scene, 'tile_cathedral_stone', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#151422';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(1, 1, 30, 30);
      ctx.strokeRect(33, 1, 30, 30);
      ctx.strokeRect(1, 33, 30, 30);
      ctx.strokeRect(33, 33, 30, 30);
      ctx.fillStyle = 'rgba(192, 132, 252, 0.055)';
      ctx.fillRect(4, 4, 24, 24);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.04)';
      ctx.fillRect(36, 36, 24, 24);
    });

    createCanvasTex(scene, 'tile_crypt_flagstone', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#0e1018';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(2, 2, 28, 42);
      ctx.strokeRect(32, 2, 30, 26);
      ctx.strokeRect(32, 30, 30, 32);
      ctx.strokeRect(2, 46, 28, 16);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.05)';
      ctx.fillRect(8, 8, 16, 14);
    });

    createCanvasTex(scene, 'tile_sanctuary_mosaic', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#120d20';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.beginPath();
      ctx.moveTo(w / 2, 4);
      ctx.lineTo(w - 4, h / 2);
      ctx.lineTo(w / 2, h - 4);
      ctx.lineTo(4, h / 2);
      ctx.closePath();
      ctx.stroke();
    });

    // Pliskin with Slot [6] M-88 Electromagnetic Rail-Carbine
    createCanvasTex(scene, 'char_pliskin_rail', 40, 40, (ctx) => {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(17, 20, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#4a3525';
      ctx.beginPath();
      ctx.arc(17, 20, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillRect(11, 16, 12, 3);
      // Twin-rail glowing cyan M-88 barrel
      ctx.fillStyle = '#090d16';
      ctx.fillRect(19, 16, 20, 8);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(23, 17, 15, 2);
      ctx.fillRect(23, 21, 15, 2);
    });

    makeTopDownUnit('char_ens_zealot', '#2e1065', '#d946ef', '#18181b', '#d946ef', 13);

    // Heavy Armored ENS Juggernaut
    createCanvasTex(scene, 'char_ens_heavy', 42, 42, (ctx) => {
      ctx.fillStyle = '#1f0b18';
      ctx.beginPath();
      ctx.ellipse(20, 21, 12, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(20, 21, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(23, 17, 4, 8);
      ctx.fillStyle = '#475569';
      ctx.fillRect(24, 18, 16, 6);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(34, 19.5, 5, 3);
    });

    // Vercingetorix — High-collared obsidian coat, glowing violet Shroud aura, auburn hair & golden circuit runes
    createCanvasTex(scene, 'char_vercingetorix', 44, 44, (ctx) => {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(22, 22, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#181426';
      ctx.beginPath();
      ctx.ellipse(22, 22, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Metallic shoulder drape
      ctx.fillStyle = '#475569';
      ctx.fillRect(14, 10, 12, 6);
      // Auburn hair & glowing violet eyes / golden rune brow
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.arc(21, 22, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(25, 19, 2.5, 6);
      // Shroud orbs channeling in both hands
      ctx.fillStyle = '#c84bff';
      ctx.beginPath();
      ctx.arc(34, 15, 4, 0, Math.PI * 2);
      ctx.arc(34, 29, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Unmasked C208 — Violet bob hair, dark cybernetic bodysuit, twin gleaming mono-katanas
    createCanvasTex(scene, 'char_c208_unmasked', 44, 44, (ctx) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(20, 22, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Twin mono-katanas swept forward/back in cyan & magenta sheen
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(22, 12);
      ctx.lineTo(41, 6);
      ctx.moveTo(22, 32);
      ctx.lineTo(41, 38);
      ctx.stroke();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(24, 11);
      ctx.lineTo(41, 6);
      ctx.stroke();
      ctx.strokeStyle = '#d946ef';
      ctx.beginPath();
      ctx.moveTo(24, 33);
      ctx.lineTo(41, 38);
      ctx.stroke();
      // Pale head & violet bob hair
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(21, 22, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9333ea';
      ctx.beginPath();
      ctx.arc(19.5, 22, 7, Math.PI * 0.42, Math.PI * 1.58);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_shroud_relay', 52, 52, (ctx, w, h) => {
      ctx.fillStyle = '#140c24';
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#581c87';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_hijack_console', 68, 44, (ctx, w, h) => {
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(8, 8, 24, 16);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(36, 8, 24, 16);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(10, 30, w - 20, 6);
    });

    createCanvasTex(scene, 'prop_gothic_altar', 160, 72, (ctx, w, h) => {
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#0f0a1a';
      ctx.fillRect(18, 14, w - 36, h - 28);
      // Glowing Shroud-Athena neural conduit lines across the altar
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(22, h / 2);
      ctx.lineTo(w - 22, h / 2);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_shroud_brazier', 34, 34, (ctx, w, h) => {
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_gallic_banner', 30, 56, (ctx, w, h) => {
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(3, 3, w - 6, h - 6);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.moveTo(w / 2, 10);
      ctx.lineTo(w - 7, h / 2);
      ctx.lineTo(w / 2, h - 10);
      ctx.lineTo(7, h / 2);
      ctx.closePath();
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_armory_case', 64, 34, (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(14, 14, 36, 6);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(10, 4, 8, 4);
      ctx.fillRect(w - 18, 4, 8, 4);
    });

    createCanvasTex(scene, 'prop_eu_cruiser', 102, 48, (ctx, w, h) => {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(3, 5, w - 4, h - 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(5, 5, w - 10, h - 10);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      // Lightbar crimson & cyan
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(42, 9, 10, 14);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(42, 25, 10, 14);
      // Windshield
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(66, 9, 16, h - 18);
    });

    // ================= EPISODE 8 (ACT II OPENER): ATLANTIC VTOL CABIN =================
    createCanvasTex(scene, 'tile_atlantic_clouds', 128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#040711';
      ctx.fillRect(0, 0, w, h);
      // Subtle atmospheric night-sky wind strata (no repetitive oval polka-dots)
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(15, 29, 58, 0.14)');
      grad.addColorStop(0.5, 'rgba(4, 7, 17, 0)');
      grad.addColorStop(1, 'rgba(15, 29, 58, 0.14)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Sparse high-altitude starlight glints
      ctx.fillStyle = 'rgba(186, 230, 253, 0.18)';
      ctx.fillRect(22, 18, 1.5, 1.5);
      ctx.fillRect(102, 54, 1.5, 1.5);
      ctx.fillRect(58, 112, 1.5, 1.5);
    });

    createCanvasTex(scene, 'tile_vtol_deck', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#121826';
      ctx.fillRect(0, 0, w, h);
      // Riveted aerospace deck plates
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = '#1a2335';
      ctx.fillRect(4, 4, w - 8, h - 8);
      // Subtle floor tread ribs
      ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
      for (let y = 10; y < h - 8; y += 10) {
        ctx.fillRect(8, y, w - 16, 2);
      }
      // Corner rivets
      ctx.fillStyle = '#334155';
      for (const [rx, ry] of [
        [6, 6],
        [w - 8, 6],
        [6, h - 8],
        [w - 8, h - 8],
      ]) {
        ctx.fillRect(rx, ry, 2, 2);
      }
    });

    createCanvasTex(scene, 'char_rich', 40, 40, (ctx) => {
      // Air-Rich: shearling-collar brown aviator jacket, pilot goggles on dark hair
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(20, 22, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(20, 20, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Shearling collar
      ctx.fillStyle = '#e7d5b8';
      ctx.beginPath();
      ctx.arc(20, 20, 8, 0, Math.PI * 2);
      ctx.fill();
      // Head & aviator goggles
      ctx.fillStyle = '#f1c29b';
      ctx.beginPath();
      ctx.arc(21, 20, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#291d14';
      ctx.beginPath();
      ctx.arc(19.5, 20, 6, Math.PI * 0.45, Math.PI * 1.55);
      ctx.fill();
      // Flight goggles pushed up on forehead
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(21, 15.5, 3.5, 3.2);
      ctx.fillRect(21, 21.3, 3.5, 3.2);
    });

    createCanvasTex(scene, 'prop_cockpit_console', 46, 150, (ctx, w, h) => {
      ctx.fillStyle = '#0a0f1c';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Glowing holographic flight radar & engine gauges
      ctx.fillStyle = '#0f2942';
      ctx.fillRect(8, 12, 30, 36);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(12, 20, 22, 3);
      ctx.fillRect(12, 28, 16, 3);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(8, 56, 30, 38);
      ctx.strokeStyle = '#33ff88';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(23, 75, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(10, 106, 12, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(26, 106, 10, 8);
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(10, 122, 26, 10);
    });

    createCanvasTex(scene, 'prop_vtol_bench', 96, 30, (ctx, w, h) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Padded jumpseat ribs
      ctx.fillStyle = '#293548';
      for (let x = 8; x < w - 12; x += 28) {
        ctx.fillRect(x, 6, 22, h - 12);
      }
      // Harness straps
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(17, 6, 3, h - 12);
      ctx.fillRect(45, 6, 3, h - 12);
      ctx.fillRect(73, 6, 3, h - 12);
    });

    createCanvasTex(scene, 'prop_med_locker', 68, 34, (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#33ff88';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Medical cross & gear bay compartments
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(8, 7, 24, h - 14);
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(18, 10, 4, 14);
      ctx.fillRect(13, 15, 14, 4);
      ctx.fillStyle = '#334155';
      ctx.fillRect(38, 7, 22, h - 14);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(42, 14, 14, 5);
    });

    createCanvasTex(scene, 'prop_codec_pack', 44, 34, (ctx) => {
      // Canvas tactical rucksack + silent dark Codec handset with tiny crimson no-carrier LED
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(4, 5, 24, 24);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(4, 5, 24, 24);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(28, 10, 12, 16);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(28, 10, 12, 16);
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(32, 13, 4, 3);
    });

    createCanvasTex(scene, 'prop_cargo_ramp', 36, 176, (ctx, w, h) => {
      ctx.fillStyle = '#172030';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Yellow/black industrial ramp chevron stripes
      ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
      for (let y = 10; y < h - 12; y += 20) {
        ctx.fillRect(8, y, w - 16, 8);
      }
    });

    // ================= EPISODE 9 (ACT II): BAYSTATE CITY — EAST MARINA CONCOURSE =================
    createCanvasTex(scene, 'tile_baystate_asphalt', 96, 96, (ctx, w, h) => {
      ctx.fillStyle = '#0a0d16';
      ctx.fillRect(0, 0, w, h);
      // Rain-slick reflective wet sheen streaks (Night City cyan & magenta bounce)
      ctx.fillStyle = 'rgba(0, 240, 255, 0.045)';
      ctx.fillRect(0, 14, w, 14);
      ctx.fillStyle = 'rgba(244, 63, 142, 0.045)';
      ctx.fillRect(0, 56, w, 16);
      // Fine wet asphalt grit
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      for (let i = 0; i < 18; i++) {
        ctx.fillRect((i * 29) % w, (i * 43) % h, 2, 2);
      }
      // Subtle road lane seam
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    });

    createCanvasTex(scene, 'tile_baystate_pier', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#111622';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.04)';
      ctx.fillRect(6, 6, w - 12, 10);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.06)';
      ctx.fillRect(6, h - 12, w - 12, 4);
    });

    createCanvasTex(scene, 'tile_baystate_sidewalk', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#151b2c';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#26324d';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.05)';
      ctx.fillRect(4, 4, w - 8, 3);
      ctx.fillStyle = 'rgba(192, 132, 252, 0.04)';
      ctx.fillRect(4, h - 8, w - 8, 3);
    });

    createCanvasTex(scene, 'char_maelstrom_gunner', 40, 40, (ctx) => {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(20, 22, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      // Matte-black leather + exposed chrome shoulder plates
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.ellipse(20, 20, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(14, 9, 10, 4);
      ctx.fillRect(14, 27, 10, 4);
      // Chrome face-plate + glowing red multi-optic cluster
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(21, 20, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(22, 16, 4.5, 2.2);
      ctx.fillRect(22, 19.2, 4.5, 2.2);
      ctx.fillRect(22, 22.2, 4, 2);
      // Compact SMG barrel
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(24, 23, 12, 3);
    });

    createCanvasTex(scene, 'char_maelstrom_psycho', 44, 44, (ctx) => {
      // Hulking chrome-mangled Maelstrom borg
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(22, 24, 13, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.ellipse(22, 22, 12, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff5a1f';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Heavy chrome pauldrons
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(14, 8, 13, 5);
      ctx.fillRect(14, 31, 13, 5);
      // Borg headplate with blazing crimson optical cluster
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(23, 22, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(24, 17, 5, 3);
      ctx.fillRect(24, 21, 5, 3);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(25, 24.5, 3.5, 2);
      // Heavy street shotgun barrel
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(26, 25, 14, 4);
    });

    createCanvasTex(scene, 'char_street_vendor', 40, 40, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.beginPath();
      ctx.ellipse(20, 22, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(20, 20, 9.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#f1c29b';
      ctx.beginPath();
      ctx.arc(21, 20, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(18, 15, 7, 3);
    });

    createCanvasTex(scene, 'char_street_runner', 40, 40, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(20, 22, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.ellipse(20, 20, 9.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#d4b499';
      ctx.beginPath();
      ctx.arc(21, 20, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(22, 17, 4, 6);
    });

    createCanvasTex(scene, 'prop_vtol_landed', 196, 120, (ctx, w, h) => {
      // Twin wings & rear tail fins
      ctx.fillStyle = '#162033';
      ctx.fillRect(68, 6, 48, h - 12);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(68, 6, 48, h - 12);
      // Twin cooling turbine nacelles
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(64, 4, 52, 16);
      ctx.fillRect(64, h - 20, 52, 16);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(64, 4, 52, 16);
      ctx.strokeRect(64, h - 20, 52, 16);
      // Main smuggler VTOL hull
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(22, 28, w - 52, h - 56);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 28, w - 52, h - 56);
      // Tapered nose canopy
      ctx.fillStyle = '#0f2942';
      ctx.beginPath();
      ctx.moveTo(w - 30, 32);
      ctx.lineTo(w - 6, h / 2);
      ctx.lineTo(w - 30, h - 32);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#00f0ff';
      ctx.stroke();
      // Lowered rear cargo ramp
      ctx.fillStyle = '#293548';
      ctx.fillRect(4, 38, 18, h - 76);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.fillRect(8, 42, 10, 6);
      ctx.fillRect(8, h - 48, 10, 6);
    });

    createCanvasTex(scene, 'prop_baystate_dataterm', 50, 58, (ctx, w, h) => {
      // Kiosk base & glowing cyber terminal pedestal
      ctx.fillStyle = '#090f1d';
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      // Bright holographic screen face
      ctx.fillStyle = '#0c2742';
      ctx.fillRect(10, 10, w - 20, 26);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(13, 14, 20, 3);
      ctx.fillStyle = '#f43f8e';
      ctx.fillRect(13, 20, 15, 3);
      ctx.fillStyle = '#33ff88';
      ctx.fillRect(13, 26, 22, 3);
      // Input pad & card slot
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(10, 40, w - 20, 10);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(14, 43, 12, 4);
    });

    createCanvasTex(scene, 'prop_noodle_stand', 124, 54, (ctx, w, h) => {
      // Glowing Baystate street noodle booth
      ctx.fillStyle = '#1b1026';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Awning stripes
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(6, 6, w - 12, 18);
      ctx.fillStyle = '#fb923c';
      for (let x = 10; x < w - 14; x += 22) {
        ctx.fillRect(x, 6, 10, 18);
      }
      // Serving counter & warm bowls
      ctx.fillStyle = '#334155';
      ctx.fillRect(8, 28, w - 16, 18);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(32, 37, 5, 0, Math.PI * 2);
      ctx.arc(62, 37, 5, 0, Math.PI * 2);
      ctx.arc(92, 37, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'prop_cargo_van', 116, 58, (ctx, w, h) => {
      // Hijacked Baystate courier van
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, 6, w - 8, h - 12);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 6, w - 8, h - 12);
      // Roof ribs
      ctx.fillStyle = '#293548';
      ctx.fillRect(14, 12, 62, h - 24);
      // Windshield
      ctx.fillStyle = '#0f2942';
      ctx.fillRect(82, 12, 20, h - 24);
      // Flashing red/amber hazard corner lights
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(4, 10, 5, 9);
      ctx.fillRect(4, h - 19, 5, 9);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(w - 9, 10, 5, 9);
      ctx.fillRect(w - 9, h - 19, 5, 9);
    });

    createCanvasTex(scene, 'prop_container_cyan', 124, 52, (ctx, w, h) => {
      ctx.fillStyle = '#0d2238';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      for (let x = 10; x < w - 12; x += 14) {
        ctx.fillRect(x, 6, 5, h - 12);
      }
    });

    createCanvasTex(scene, 'prop_container_magenta', 124, 52, (ctx, w, h) => {
      ctx.fillStyle = '#271029';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#f43f8e';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = 'rgba(244, 63, 142, 0.16)';
      for (let x = 10; x < w - 12; x += 14) {
        ctx.fillRect(x, 6, 5, h - 12);
      }
    });

    // ================= EPISODE 10A & 10B: ALL-FOODS, DEX PENTHOUSE & MEDICAL CENTER =================
    createCanvasTex(scene, 'tile_factory_floor', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#120d11';
      ctx.fillRect(0, 0, w, h);
      // Stained industrial grating & drain grates
      ctx.strokeStyle = '#291c22';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = 'rgba(255, 42, 75, 0.05)';
      ctx.fillRect(8, 8, w - 16, 4);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
      for (let y = 18; y < h - 8; y += 12) {
        ctx.fillRect(6, y, w - 12, 2);
      }
    });

    createCanvasTex(scene, 'tile_penthouse_marble', 64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#10101a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
      // Subtle luxury marble diagonal vein
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.09)';
      ctx.beginPath();
      ctx.moveTo(4, 52);
      ctx.lineTo(58, 10);
      ctx.stroke();
    });

    createCanvasTex(scene, 'char_maelstrom_royce', 52, 52, (ctx) => {
      // Hulking heavy-chassis Maelstrom boss Royce
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(26, 28, 16, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.ellipse(26, 26, 15, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      // Oversized chrome exo-shoulders
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(14, 8, 18, 7);
      ctx.fillRect(14, 37, 18, 7);
      ctx.fillStyle = '#ff5a1f';
      ctx.fillRect(18, 10, 8, 3);
      ctx.fillRect(18, 39, 8, 3);
      // Blazing red multi-optic borg skull
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(28, 26, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(29, 20, 6, 3.5);
      ctx.fillRect(29, 24.5, 6, 3.5);
      ctx.fillRect(29, 29, 5, 2.5);
      // Heavy rotary/plasma cannon
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(31, 30, 17, 5);
    });

    createCanvasTex(scene, 'char_dex', 46, 46, (ctx) => {
      // Heavyweight fixer Dexter DeShawn: crimson vest, gold chains, dark shades
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(23, 25, 13, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.ellipse(23, 23, 12, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#5c341d';
      ctx.beginPath();
      ctx.arc(24, 23, 6.4, 0, Math.PI * 2);
      ctx.fill();
      // Gold-rimmed shades
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(26, 18, 3.5, 10);
    });

    createCanvasTex(scene, 'char_penthouse_guest', 40, 40, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(20, 22, 9.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.ellipse(20, 20, 9, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#d6b296';
      ctx.beginPath();
      ctx.arc(21, 20, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    const makeJoytoyTex = (key: string, coat: string, trim: string, hair: string) => {
      createCanvasTex(scene, key, 40, 40, (ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.36)';
        ctx.beginPath();
        ctx.ellipse(20, 22, 9.5, 11.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = coat;
        ctx.beginPath();
        ctx.ellipse(20, 20, 9, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = trim;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#e5be9e';
        ctx.beginPath();
        ctx.arc(21, 20, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.arc(19, 20, 5.4, Math.PI * 0.45, Math.PI * 1.55);
        ctx.fill();
      });
    };

    makeJoytoyTex('char_joytoy_1', '#831843', '#f43f8e', '#18181b');
    makeJoytoyTex('char_joytoy_2', '#164e63', '#00f0ff', '#f472b6');
    makeJoytoyTex('char_joytoy_3', '#4c1d95', '#c084fc', '#fbbf24');

    createCanvasTex(scene, 'char_princess_soldier', 42, 42, (ctx) => {
      // Sharp armed former-Joytoy enforcer for Princess's Gang
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(21, 23, 10.5, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.ellipse(21, 21, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f43f8e';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e2bea0';
      ctx.beginPath();
      ctx.arc(22, 21, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f43f8e';
      ctx.fillRect(23, 18, 3.5, 6);
      // Compact SMG held at ready
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(25, 24, 12, 3);
    });

    createCanvasTex(scene, 'prop_flathead_crate', 60, 46, (ctx, w, h) => {
      // Open military tech vault case holding the 4-legged Flathead spider-bot!
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Flathead spider-bot chassis & articulated legs
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 12);
      ctx.lineTo(46, 34);
      ctx.moveTo(46, 12);
      ctx.lineTo(14, 34);
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.fillRect(20, 14, 20, 18);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(26, 19, 8, 8);
    });

    createCanvasTex(scene, 'prop_conveyor_belt', 152, 46, (ctx, w, h) => {
      ctx.fillStyle = '#1f161b';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Moving slat ribs + synth-meat trays
      ctx.fillStyle = '#334155';
      for (let x = 10; x < w - 12; x += 16) {
        ctx.fillRect(x, 6, 4, h - 12);
      }
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(28, 12, 24, 22);
      ctx.fillRect(92, 12, 24, 22);
    });

    createCanvasTex(scene, 'prop_penthouse_couch', 176, 54, (ctx, w, h) => {
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Plush segmented cushions
      ctx.fillStyle = '#2e2646';
      ctx.fillRect(8, 14, 48, 32);
      ctx.fillRect(62, 14, 52, 32);
      ctx.fillRect(120, 14, 48, 32);
    });

    createCanvasTex(scene, 'prop_grand_illusion_marquee', 148, 42, (ctx, w, h) => {
      ctx.fillStyle = '#1a0b24';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(10, 10, w - 20, 4);
      ctx.fillStyle = '#f43f8e';
      ctx.fillRect(16, 26, w - 32, 5);
    });

    // ---- Short Circuit (Ep. 11) NPCs & Props ----
    createCanvasTex(scene, 'npc_livewire', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#231f20',
        accent: '#fbbf24',
        skin: '#5f3b26',
        hair: '#14110f',
        weapon: 'none',
        visor: true,
      });
    });

    createCanvasTex(scene, 'npc_netrunner_vex', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#0f272e',
        accent: '#2dd4bf',
        skin: '#c48f70',
        hair: '#1e293b',
        weapon: 'none',
        headphones: true,
      });
    });

    createCanvasTex(scene, 'npc_netrunner_kestrel', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#2e1065',
        accent: '#c084fc',
        skin: '#e2c2ab',
        hair: '#f43f8e',
        weapon: 'none',
        visor: true,
      });
    });

    createCanvasTex(scene, 'npc_netrunner_null', 40, 40, (ctx) => {
      drawTopDownHumanoid(ctx, {
        coat: '#18181b',
        accent: '#38bdf8',
        skin: '#9d7258',
        hair: '#09090b',
        weapon: 'none',
        headphones: true,
      });
    });

    createCanvasTex(scene, 'prop_netrunner_icebath', 84, 52, (ctx, w, h) => {
      ctx.fillStyle = '#111827';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      // Chilled water basin
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(14, 14, w - 28, h - 28);
      // Floating ice blocks & cooling coils
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.fillRect(18, 16, 10, 8);
      ctx.fillRect(48, 22, 12, 7);
      ctx.fillRect(32, 28, 9, 6);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(w - 10, 6, 4, h - 12);
    });

    createCanvasTex(scene, 'prop_server_rack', 46, 92, (ctx, w, h) => {
      ctx.fillStyle = '#0b0f19';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      for (let i = 0; i < 6; i++) {
        const y = 8 + i * 13;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(6, y, w - 12, 9);
        ctx.fillStyle = i % 3 === 0 ? '#00f0ff' : i % 3 === 1 ? '#2dd4bf' : '#f43f8e';
        ctx.fillRect(9, y + 3, 4, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(16, y + 3, 18, 2);
      }
    });

    createCanvasTex(scene, 'prop_black_suv', 156, 74, (ctx, w, h) => {
      // Heavy ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
      ctx.fillRect(6, 10, w - 8, h - 8);
      // Matte obsidian armored SUV chassis
      ctx.fillStyle = '#090b10';
      ctx.fillRect(4, 6, w - 12, h - 16);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 6, w - 12, h - 16);
      // Tinted windshield & roof rack
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(32, 12, 92, h - 28);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(46, 16, 62, h - 36);
      // Thin Princess magenta trim accent along flank
      ctx.fillStyle = '#f43f8e';
      ctx.fillRect(12, 9, w - 28, 2);
      ctx.fillRect(12, h - 15, w - 28, 2);
      // Headlights (facing left / west toward crew)
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(2, 12, 5, 11);
      ctx.fillRect(2, h - 27, 5, 11);
      // Tail lights
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(w - 11, 13, 4, 10);
      ctx.fillRect(w - 11, h - 27, 4, 10);
    });
  }

  private static generateVfx(scene: Phaser.Scene): void {
    // Smooth radial neon glow blob (white so setTint works for any color)
    createCanvasTex(scene, 'fx_glow', 128, 128, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.35)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });

    createCanvasTex(scene, 'fx_particle', 8, 8, (ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4, 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    createCanvasTex(scene, 'fx_shell', 6, 3, (ctx) => {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(0, 0, 6, 3);
    });

    createCanvasTex(scene, 'fx_scorch', 32, 32, (ctx) => {
      const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
      grad.addColorStop(0, 'rgba(10, 6, 18, 0.85)');
      grad.addColorStop(0.6, 'rgba(30, 15, 45, 0.4)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    });

    createCanvasTex(scene, 'fx_blood', 26, 26, (ctx) => {
      ctx.fillStyle = 'rgba(153, 27, 27, 0.65)';
      ctx.beginPath();
      ctx.arc(13, 13, 7, 0, Math.PI * 2);
      ctx.arc(19, 10, 3.5, 0, Math.PI * 2);
      ctx.arc(8, 18, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

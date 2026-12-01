/* DiamondIQ — Realistic Continuous Three.js Ballparks, Authentic 5 Composite Bats, Articulated Players & Multi-Camera Engine */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function detectSoftwareWebGL(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

/* =========================================================
   High-Detail Procedural Ballpark Textures (Zero 404)
   ========================================================= */
function makeMowedTurfTexture(maxAniso) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');

  const bands = 16;
  const bw = c.width / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#145a30' : '#268e4d';
    ctx.fillRect(i * bw, 0, bw, c.height);
  }
  // Subtle crisp cross-cut mowed checkerboard sheen
  ctx.globalAlpha = 0.22;
  for (let y = 0; y < bands; y++) {
    ctx.fillStyle = y % 2 === 0 ? '#093118' : '#4ade80';
    ctx.fillRect(0, y * bw, c.width, bw);
  }
  // Fine Kentucky bluegrass blade micro-grain & highlight flecks
  ctx.globalAlpha = 0.24;
  for (let i = 0; i < 14000; i++) {
    const x = (i * 97) % 1024;
    const y = (i * 193) % 1024;
    ctx.fillStyle = i % 3 === 0 ? '#0d3b1e' : i % 3 === 1 ? '#86efac' : '#1f7a42';
    ctx.fillRect(x, y, 2, 3);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeDirtTexture(maxAniso, hexA = '#c1733f', hexB = '#89471e') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = hexA;
  ctx.fillRect(0, 0, 512, 512);
  // Dragged clay-screen raked arcs for authentic diamond dirt grain
  ctx.strokeStyle = 'rgba(84, 38, 12, 0.16)';
  ctx.lineWidth = 2;
  for (let r = 24; r < 512; r += 22) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 9500; i++) {
    const x = (i * 67) % 512;
    const y = (i * 131) % 512;
    ctx.fillStyle = i % 4 === 0 ? hexB : i % 4 === 1 ? '#df9965' : '#a15a2d';
    ctx.globalAlpha = i % 4 === 0 ? 0.36 : 0.22;
    ctx.fillRect(x, y, 2 + (i % 2), 2);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeEmptyStadiumSeatsTexture(concreteHex, seatHex, trimHex, maxAniso) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = concreteHex;
  ctx.fillRect(0, 0, 512, 256);

  const rows = 8;
  const rowH = c.height / rows;
  const cols = 28;
  const colW = c.width / cols;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const riserGrad = ctx.createLinearGradient(0, y, 0, y + rowH);
    riserGrad.addColorStop(0, 'rgba(0,0,0,0.52)');
    riserGrad.addColorStop(0.28, concreteHex);
    riserGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = riserGrad;
    ctx.fillRect(0, y, 512, rowH);

    for (let col = 0; col < cols; col++) {
      const x = col * colW;
      if (col % 14 === 0) {
        // Concrete stair aisle with safety nosing ticks + center steel handrail
        ctx.fillStyle = '#334155';
        ctx.fillRect(x, y, colW, rowH);
        ctx.fillStyle = trimHex;
        ctx.fillRect(x + 2, y + rowH - 3, colW - 4, 2);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x + colW * 0.5 - 1, y, 2, rowH);
        continue;
      }

      const sx = x + 1.8;
      const sw = colW - 3.6;
      const sh = rowH - 7;
      const sy = y + 4;
      ctx.fillStyle = seatHex;
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, 2.5);
      ctx.fill();

      // Seat backrest sheen + dark cushion crease
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(sx + 1, sy + 1, sw - 2, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.fillRect(sx + 1, sy + sh - 4, sw - 2, 3.5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 1.5);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeMasonryTexture(baseHex, mortarHex, isAshlarStone, maxAniso) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 512, 256);

  const rows = isAshlarStone ? 6 : 12;
  const cols = isAshlarStone ? 8 : 16;
  const rh = 256 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = ((r * 7 + col * 13) % 5) - 2;
      ctx.fillStyle = baseHex;
      ctx.fillRect(col * cw + offset + 2, r * rh + 2, cw - 4, rh - 4);
      if (shade !== 0) {
        ctx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
        ctx.fillRect(col * cw + offset + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function drawAspectText(ctx, text, x, y, scaleX = 0.22) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX, 1);
  ctx.fillText(String(text), 0, 0);
  ctx.restore();
}

function makeChainLinkFenceTexture(stSpec, maxAniso) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 2048, 256);

  // Upper 38% translucent galvanized steel chain-link mesh
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
  ctx.lineWidth = 2.0;
  for (let x = -140; x <= 2188; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 98, 98);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 98, 0);
    ctx.lineTo(x, 98);
    ctx.stroke();
  }

  // Lower 62% opaque varsity team windscreen tarp with seams & school branding
  const screenBg = stSpec.wallColor || '#1e3a5f';
  ctx.fillStyle = screenBg;
  ctx.fillRect(0, 96, 2048, 160);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = 0; x < 2048; x += 64) {
    ctx.fillRect(x, 96, 2, 160);
  }

  // Windscreen team top safety tubing stripe
  ctx.fillStyle = stSpec.wallCap || '#facc15';
  ctx.fillRect(0, 0, 2048, 12);
  ctx.fillRect(0, 94, 2048, 10);

  const distLabels = [
    [90, Math.round(stSpec.wallDist(-0.785))],
    [540, Math.round(stSpec.wallDist(-0.39))],
    [1024, Math.round(stSpec.wallDist(0))],
    [1508, Math.round(stSpec.wallDist(0.39))],
    [1958, Math.round(stSpec.wallDist(0.785))]
  ];
  const drawDistNums = (inkHex = '#ffffff') => {
    ctx.fillStyle = inkHex;
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    distLabels.forEach(([lx, val]) => drawAspectText(ctx, val, lx, 232, 0.24));
  };

  if (stSpec.id === 'hs-poway') {
    // Clean Poway Titans navy windscreen w/ subtle team honor panels (no loud neon booster boxes)
    const panelShades = ['#172e6e', '#1e3a8a'];
    for (let col = 0; col < 6; col++) {
      const bx = 130 + col * 310;
      ctx.fillStyle = panelShades[col % 2];
      ctx.fillRect(bx, 118, 240, 120);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.36)';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, 118, 240, 120);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 34px sans-serif';
      ctx.textAlign = 'center';
      drawAspectText(ctx, col % 2 === 0 ? 'POWAY TITANS' : 'TITAN BASEBALL', bx + 120, 174, 0.28);
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 20px sans-serif';
      drawAspectText(ctx, col % 2 === 0 ? 'CIF SAN DIEGO' : 'PALOMAR LEAGUE', bx + 120, 212, 0.30);
    }
  } else if (stSpec.id === 'hs-monte-vista') {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'MONTE VISTA BASEBALL', 470, 186, 0.23);
    drawAspectText(ctx, 'HOME OF THE MONARCHS', 1520, 186, 0.23);
    drawDistNums('#fde68a');
  } else if (stSpec.id === 'hs-granite') {
    // Authentic dark navy GRANITE HILLS windscreen + 16-ft matte BLACK CF batter's eye mesh panel right beside LCF Sycuan board
    const eyeStart = 946;
    const eyeEnd = 1310;
    ctx.fillStyle = '#111827';
    ctx.fillRect(eyeStart, 10, eyeEnd - eyeStart, 246);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.22)';
    ctx.lineWidth = 2;
    for (let gx = eyeStart; gx <= eyeEnd; gx += 26) {
      ctx.beginPath();
      ctx.moveTo(gx, 10);
      ctx.lineTo(gx, 256);
      ctx.stroke();
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(eyeStart, 0, eyeEnd - eyeStart, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 78px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'GRANITE HILLS', 430, 188, 0.24);
    drawAspectText(ctx, 'GRANITE HILLS', 1640, 188, 0.24);
    drawDistNums('#e2e8f0');
  } else if (stSpec.id === 'hs-santana') {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 94px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'SANTANA', 600, 196, 0.28);
    ctx.font = '900 68px sans-serif';
    drawAspectText(ctx, 'SULTANS BASEBALL', 1520, 188, 0.23);
    drawDistNums('#facc15');
  } else if (stSpec.id === 'hs-valhalla') {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 76px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'VALHALLA BASEBALL', 520, 188, 0.23);
    drawAspectText(ctx, 'NORSEMEN', 1540, 188, 0.26);
    drawDistNums('#fde68a');
  } else if (stSpec.id === 'hs-corona') {
    // Red section in RCF + white LYLE WILKERSON FIELD + CF orange C emblem
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(1420, 96, 360, 160);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'LYLE WILKERSON FIELD', 540, 186, 0.23);
    drawAspectText(ctx, 'CORONA PANTHERS', 1600, 186, 0.22);
    ctx.fillStyle = '#f97316';
    ctx.font = '900 108px sans-serif';
    drawAspectText(ctx, 'C', 1024, 210, 0.34);
    drawDistNums('#facc15');
  } else if (stSpec.id === 'hs-tp') {
    // Authentic Torrey Pines Falcons forest-sage green windscreen w/ crisp white & cardinal trim (NO fake bright green 4-panel pads)
    ctx.fillStyle = '#1b352e';
    ctx.fillRect(880, 96, 288, 160);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'TORREY PINES FALCONS', 470, 186, 0.22);
    drawAspectText(ctx, 'FALCONS BASEBALL', 1570, 186, 0.22);
    drawDistNums('#facc15');
  } else if (stSpec.id === 'hs-cchs') {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'CATHEDRAL CATHOLIC', 540, 186, 0.22);
    drawAspectText(ctx, 'DONS BASEBALL', 1520, 186, 0.24);
    drawDistNums('#facc15');
  } else if (stSpec.id === 'hs-grossmont') {
    // Grossmont Gizoni Field (IRL Photos): Royal-blue LF-LCF + matte BLACK 395 CF fence + 17-ft tall RF ball-stop screen!
    const cfStart = 890;
    const cfEnd = 1236;
    const rfStart = cfEnd;
    // Centerfield matte BLACK batter's eye fence
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cfStart, 10, cfEnd - cfStart, 246);
    ctx.strokeStyle = 'rgba(203,213,225,0.22)';
    ctx.lineWidth = 2;
    for (let gx = cfStart; gx <= cfEnd; gx += 28) {
      ctx.beginPath();
      ctx.moveTo(gx, 10);
      ctx.lineTo(gx, 256);
      ctx.stroke();
    }
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cfStart, 0, cfEnd - cfStart, 12);

    // Tall RF fence protecting parking lot: dark ball-stop screen upper half + royal-blue windscreen bottom half
    ctx.clearRect(rfStart, 10, 2048 - rfStart, 128);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(rfStart, 10, 2048 - rfStart, 128);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
    ctx.lineWidth = 1.6;
    for (let x = rfStart; x <= 2048; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 10);
      ctx.lineTo(x + 64, 138);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 64, 10);
      ctx.lineTo(x, 138);
      ctx.stroke();
    }
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(rfStart, 138, 2048 - rfStart, 118);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(rfStart, 134, 2048 - rfStart, 8);
    ctx.fillRect(rfStart, 0, 2048 - rfStart, 12);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'GROSSMONT FOOTHILLERS', 450, 186, 0.21);
    drawAspectText(ctx, 'GIZONI FIELD', 1640, 205, 0.24);
    drawDistNums('#facc15');
    // Extra-crisp bold white 395 right in the middle of the black CF fence!
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 66px sans-serif';
    drawAspectText(ctx, '395', 1024, 152, 0.28);
  } else {
    drawDistNums('#ffffff');
    ctx.fillStyle = stSpec.wallCap || '#fde68a';
    ctx.font = '900 60px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, stSpec.name.toUpperCase(), 1024, 174, 0.24);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeBleacherPlankTexture(maxAniso) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 256);
  const rows = 10;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, y, 512, rh * 0.42);
    const benchGrad = ctx.createLinearGradient(0, y + rh * 0.42, 0, y + rh);
    benchGrad.addColorStop(0, '#e2e8f0');
    benchGrad.addColorStop(0.5, '#cbd5e1');
    benchGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = benchGrad;
    ctx.fillRect(0, y + rh * 0.46, 512, rh * 0.48);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeBaseballTexture(maxAniso) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(148,163,184,0.18)';
  for (let i = 0; i < 650; i++) {
    ctx.fillRect((i * 41) % 256, (i * 89) % 256, 2, 1);
  }

  const drawSeam = (cx, flip) => {
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    for (let y = 0; y <= 256; y += 4) {
      const wave = Math.sin((y / 256) * Math.PI * 2) * 24 * flip;
      const px = cx + wave;
      if (y === 0) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.stroke();

    ctx.lineWidth = 2.6;
    for (let y = 8; y < 252; y += 11) {
      const wave = Math.sin((y / 256) * Math.PI * 2) * 24 * flip;
      const px = cx + wave;
      ctx.beginPath();
      ctx.moveTo(px - 7, y - 3);
      ctx.lineTo(px + 7, y + 3);
      ctx.stroke();
    }
  };
  drawSeam(74, 1);
  drawSeam(182, -1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeParkWallTexture(stSpec, maxAniso) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 256;
  const ctx = c.getContext('2d');
  const id = stSpec.id;
  const wallBg = stSpec.wallColor || '#134e30';

  ctx.fillStyle = wallBg;
  ctx.fillRect(0, 0, 2048, 256);

  if (id === 'wrigley') {
    // Classic Chicago Red Brick covered in lush layered English Ivy
    ctx.fillStyle = '#7c2d23';
    ctx.fillRect(0, 0, 2048, 256);
    for (let row = 0; row < 14; row++) {
      for (let col = 0; col < 64; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#8c3328' : '#6c251c';
        ctx.fillRect(col * 32 + (row % 2) * 16 + 2, row * 18 + 2, 28, 14);
      }
    }
    for (let i = 0; i < 4200; i++) {
      const lx = (i * 53) % 2048;
      const ly = 16 + ((i * 89) % 236);
      ctx.fillStyle = i % 3 === 0 ? '#14532d' : i % 3 === 1 ? '#166534' : '#228b3e';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 9 + (i % 6), 6 + (i % 5), (i % 7) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'oracle') {
    // San Francisco Charcoal/Teal LF-CF Wall + Pierced Brick Arcade Wall in RF
    ctx.fillStyle = '#0f2830';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#7f2f22';
    ctx.fillRect(1360, 0, 688, 256);
    for (let a = 0; a < 4; a++) {
      const ax = 1445 + a * 162;
      ctx.fillStyle = '#0c1f2e';
      ctx.beginPath();
      ctx.arc(ax, 130, 48, Math.PI, 0);
      ctx.lineTo(ax + 48, 240);
      ctx.lineTo(ax - 48, 240);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  } else if (id === 'fenway') {
    // Left Field 37-ft Green Monster Wall Panel Seams + White Steel Ladder + Hand-Operated Scoreboard!
    ctx.fillStyle = '#2d5a42';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 3;
    for (let x = 0; x < 2048; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    // Classic White Vertical Monster Ladder in LCF
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.strokeRect(610, 12, 16, 244);
    for (let ly = 26; ly < 250; ly += 18) {
      ctx.beginPath();
      ctx.moveTo(610, ly);
      ctx.lineTo(626, ly);
      ctx.stroke();
    }
    // Hand-operated scoreboard strip on LF Monster
    ctx.fillStyle = '#143123';
    ctx.fillRect(130, 118, 420, 120);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.strokeRect(130, 118, 420, 120);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('1  2  3  4  5  6  7  8  9   R  H  E', 148, 148);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('V  0  0  1  0  2  0  0  1  0   4  7  0', 148, 184);
    ctx.fillText('BOS 0  2  0  1  0  3  0  0  -   6  9  1', 148, 218);
  } else if (id === 'petco') {
    // San Diego Padres Brown & Gold Padding + Western Metal Supply Corner Accents
    ctx.fillStyle = '#2f241d';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#ffc425';
    ctx.fillRect(0, 178, 2048, 10);
    ctx.fillStyle = '#7c2d23';
    ctx.fillRect(0, 188, 290, 68);
    ctx.fillStyle = '#ffc425';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'SAN DIEGO · PETCO PARK · GASLAMP QUARTER', 1024, 226, 0.25);
  } else if (id === 'coors') {
    // Rockies Forest Green Padding + Mile-High Purple Ribbon + Authentic 14-ft RF Out-of-Town Scoreboard Wall!
    ctx.fillStyle = '#15472d';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#33006f';
    ctx.fillRect(0, 174, 2048, 82);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 168, 2048, 6);
    // Out-of-town manual RF wall scoreboard grid (phi > 0.25 -> right third of texture)
    ctx.fillStyle = '#0c2718';
    ctx.fillRect(1420, 44, 490, 118);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(1420, 44, 490, 118);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('LAD 4  SD 3    SF 2  AZ 5    CHC 6  STL 1', 1438, 84);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('NYY 3  BOS 2   HOU 4 TEX 1   ELEV 5,280 FT', 1438, 130);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'COORS FIELD · ELEVATION 5,280 FT · BLAKE STREET', 880, 224, 0.24);
    drawAspectText(ctx, 'COLORADO ROCKIES · 20TH & BLAKE', 1660, 224, 0.24);
  } else if (id === 'pk-park') {
    // Oregon Ducks PK Park: Deep Forest Green + Lightning Yellow Stripe + PAT KILKENNY PARK
    ctx.fillStyle = '#0f281d';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#154733';
    ctx.fillRect(0, 176, 2048, 80);
    ctx.fillStyle = '#fee123';
    ctx.fillRect(0, 168, 2048, 8);
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'OREGON DUCKS  ·  PAT KILKENNY PARK  ·  EUGENE, OR', 1024, 224, 0.25);
  } else if (id === 'stanford') {
    // Stanford Klein Field at Sunken Diamond: Deep Cardinal Green Wall + Cardinal Trim
    ctx.fillStyle = '#14442b';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#8c1515';
    ctx.fillRect(0, 184, 2048, 72);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 178, 2048, 6);
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'STANFORD CARDINAL  ·  KLEIN FIELD AT SUNKEN DIAMOND', 1024, 224, 0.25);
  } else if (id === 'ucsb') {
    // UC Santa Barbara Caesar Uyesaka: Royal Blue (#003660) Wall & Gold Accent
    ctx.fillStyle = '#003660';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#002240';
    ctx.fillRect(0, 182, 2048, 74);
    ctx.fillStyle = '#febc11';
    ctx.fillRect(0, 174, 2048, 8);
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'UC SANTA BARBARA GAUCHOS  ·  CAESAR UYESAKA STADIUM', 1024, 224, 0.25);
  } else if (id === 'cal-poly') {
    // Cal Poly Pomona Scolinos Field: Forest Green Wall + Bronco Gold "CAL POLY POMONA · SCOLINOS FIELD"
    ctx.fillStyle = '#14442b';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#0c2b1b';
    ctx.fillRect(0, 182, 2048, 74);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 174, 2048, 8);
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'CAL POLY POMONA  ·  SCOLINOS FIELD  ·  BRONCOS', 1024, 224, 0.25);
  } else if (id === 'sdsu') {
    // SDSU Tony Gwynn Stadium: Deep Green Outfield Wall + Iconic Red "TONY GWYNN STADIUM" CF Banner + LF Sponsor Panels
    ctx.fillStyle = '#124229';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#0d2c1b';
    ctx.fillRect(0, 170, 2048, 86);
    // Authentic LF sponsor ribbon panels (Sharp / Toyota / San Diego / Viejas inspired clean boards)
    const lfSp = ['#a6192e', '#0f172a', '#ffffff', '#1e293b'];
    for (let si = 0; si < 4; si++) {
      ctx.fillStyle = lfSp[si];
      ctx.fillRect(140 + si * 130, 166, 120, 74);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(140 + si * 130, 166, 120, 74);
    }
    ctx.fillStyle = '#a6192e';
    ctx.fillRect(720, 162, 608, 82);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(720, 162, 608, 82);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'TONY GWYNN STADIUM  ·  #19  ·  .394  ·  AZTECS', 1024, 218, 0.25);
  } else if (id === 'sc-founders') {
    ctx.fillStyle = '#103b25';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#73000a';
    ctx.fillRect(0, 176, 2048, 80);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 168, 2048, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'FOUNDERS PARK  ·  HOME OF CAROLINA GAMECOCKS BASEBALL', 1024, 224, 0.25);
  } else if (id === 'usd') {
    ctx.fillStyle = '#0f2847';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#09182e';
    ctx.fillRect(0, 178, 2048, 78);
    ctx.fillStyle = '#75b2dd';
    ctx.fillRect(0, 170, 2048, 8);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, '33  CUNNINGHAM FIELD  ·  USD TOREROS  ·  FOWLER PARK', 1024, 224, 0.25);
  } else if (id === 'tcu') {
    ctx.fillStyle = '#103622';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#4d1979';
    ctx.fillRect(0, 176, 2048, 80);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 170, 2048, 6);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'TCU HORNED FROGS  ·  CHARLIE & MARIE LUPTON STADIUM', 1024, 224, 0.25);
  } else if (id === 'byu') {
    ctx.fillStyle = '#002e5d';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#001e3c';
    ctx.fillRect(0, 180, 2048, 76);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 172, 2048, 8);
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'BYU COUGARS  ·  LARRY H. MILLER FIELD  ·  PROVO, UT', 1024, 224, 0.25);
  } else if (id === 'app-state') {
    ctx.fillStyle = '#2d141a';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#181416';
    ctx.fillRect(0, 180, 2048, 76);
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(0, 172, 2048, 8);
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'APP STATE MOUNTAINEERS  ·  JIM & BETTIE SMITH STADIUM', 1024, 224, 0.25);
  } else if (id === 'vandy') {
    ctx.fillStyle = '#1c3e2b';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 174, 2048, 82);
    ctx.fillStyle = '#cfae70';
    ctx.fillRect(0, 168, 2048, 7);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'VANDERBILT COMMODORES  ·  HAWKINS FIELD  ·  VANDYBOYS', 1024, 224, 0.28);
  } else if (id === 'ucla') {
    ctx.fillStyle = '#113c26';
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#2774ae';
    ctx.fillRect(0, 184, 2048, 72);
    ctx.fillStyle = '#ffd100';
    ctx.fillRect(0, 176, 2048, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    drawAspectText(ctx, 'UCLA BRUINS  ·  JACKIE ROBINSON STADIUM  ·  #42 RETIRED', 1024, 224, 0.25);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    for (let x = 0; x < 2048; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  }

  // Top HR Coping Stripe
  ctx.fillStyle = stSpec.wallCap || '#facc15';
  ctx.fillRect(0, 0, 2048, 16);

  // Authentic Wall Distance Numbers matching wallDist at -45, -22, 0, +22, +45 deg
  const distLabels = [
    [76, Math.round(stSpec.wallDist(-0.785))],
    [520, Math.round(stSpec.wallDist(-0.39))],
    [1024, Math.round(stSpec.wallDist(0))],
    [1528, Math.round(stSpec.wallDist(0.39))],
    [1972, Math.round(stSpec.wallDist(0.785))]
  ];
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 56px sans-serif';
  ctx.textAlign = 'center';
  distLabels.forEach(([lx, val]) => drawAspectText(ctx, val, lx, 146, 0.25));

  ctx.fillStyle = stSpec.wallCap || '#fde68a';
  ctx.font = '900 46px sans-serif';
  drawAspectText(ctx, stSpec.name.toUpperCase(), 1024, 72, 0.25);
  if (stSpec.subBanner) {
    ctx.fillStyle = 'rgba(241,245,249,0.92)';
    ctx.font = 'bold 38px sans-serif';
    drawAspectText(ctx, stSpec.subBanner, 520, 72, 0.25);
    drawAspectText(ctx, stSpec.subBanner2 || stSpec.dimsLabel, 1528, 72, 0.25);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeCollegeVideoboardTexture(title, sub1, sub2, bgHex, accentHex, maxAniso, footer = '') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;

  const drawNormal = () => {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(24, 24, 464, 54);
    ctx.fillStyle = accentHex;
    ctx.font = '900 23px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 59);

    ctx.fillStyle = '#09111d';
    ctx.fillRect(32, 92, 448, 92);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 92, 448, 92);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('VIS   0 0 1  0 2 0  0 0 0   3  6 0', 48, 126);
    ctx.fillStyle = '#fde047';
    ctx.fillText('HOME  1 0 2  0 0 1  0 1 -   5  9 0', 48, 162);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(sub1, 256, 206);

    ctx.fillStyle = accentHex;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(footer || sub2 || 'STADIUM VIDEOBOARD', 256, 232);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  };

  const drawHomeRun = (info = {}, flashOn = true) => {
    const hi = info.accentHex || accentHex || '#fde047';
    ctx.fillStyle = flashOn ? '#09111d' : '#181026';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = flashOn ? '#fde047' : hi;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = flashOn ? 'rgba(250, 204, 21, 0.2)' : 'rgba(56, 189, 248, 0.16)';
    ctx.fillRect(22, 24, 468, 52);
    ctx.fillStyle = flashOn ? '#fde047' : '#ffffff';
    ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(info.outcome ? String(info.outcome).toUpperCase() : 'HOME RUN!', 256, 61);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 46px monospace';
    const distTxt = info.dist != null ? `${Math.round(info.dist)} FT` : 'CRUSHED!';
    ctx.fillText(distTxt, 256, 134);

    ctx.fillStyle = hi;
    ctx.font = 'bold 20px monospace';
    const evTxt = info.exitVelo != null ? `${info.exitVelo} MPH` : '105+ MPH';
    const laTxt = info.launchAngle != null ? `${info.launchAngle}° LA` : 'BARREL';
    ctx.fillText(`${evTxt}  ·  ${laTxt}`, 256, 182);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(title, 256, 224);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  };

  drawNormal();
  tex.userData.boardMeta = { canvas: c, ctx, tex, drawNormal, drawHomeRun };
  return tex;
}

function makeHsScoreboardTexture(headerText, schoolSub, bgHex, accentHex, maxAniso) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;

  const drawNormal = () => {
    ctx.fillStyle = bgHex || '#0f172a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = accentHex || '#facc15';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = accentHex || '#facc15';
    ctx.font = '900 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(headerText, 256, 46);

    ctx.fillStyle = '#090d16';
    ctx.fillRect(28, 62, 456, 118);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 62, 456, 118);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('INNING  1  2  3  4  5  6  7   R  H  E', 42, 90);
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('GUEST   0  1  0  0  1  0  0   2  5  1', 42, 128);
    ctx.fillStyle = '#facc15';
    ctx.fillText('HOME    1  0  2  0  1  0  -   4  7  0', 42, 162);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BALL [1]   STRIKE [2]   OUT [1]', 256, 208);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(schoolSub, 256, 232);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  };

  const drawHomeRun = (info = {}, flashOn = true) => {
    ctx.fillStyle = bgHex || '#0f172a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = flashOn ? '#fde047' : accentHex || '#facc15';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = flashOn ? '#fde047' : '#ffffff';
    ctx.font = '900 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOME RUN!', 256, 58);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px monospace';
    ctx.fillText(info.dist != null ? `${Math.round(info.dist)} FT` : 'YARD!', 256, 128);

    ctx.fillStyle = accentHex || '#facc15';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`${info.exitVelo != null ? info.exitVelo : 102} MPH · ${info.launchAngle != null ? info.launchAngle : 28}°`, 256, 176);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(headerText, 256, 222);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  };

  drawNormal();
  tex.userData.boardMeta = { canvas: c, ctx, tex, drawNormal, drawHomeRun };
  return tex;
}

function makeParkingLotTexture(maxAniso) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(15,23,42,0.22)';
  for (let i = 0; i < 4500; i++) {
    ctx.fillRect((i * 73) % 512, (i * 137) % 512, 2, 2);
  }
  ctx.fillStyle = '#e2e8f0';
  // Twin parking rows + driving aisle
  for (let x = 24; x < 500; x += 64) {
    ctx.fillRect(x, 20, 5, 130);
    ctx.fillRect(x, 362, 5, 130);
  }
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 252, 512, 5);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeFootballFieldTexture(maxAniso) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#166534' : '#15803d';
    ctx.fillRect(i * (512 / 12), 0, 512 / 12 + 1, 256);
  }
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 42, 256);
  ctx.fillRect(470, 0, 42, 256);
  ctx.fillStyle = '#f8fafc';
  for (let i = 1; i <= 11; i++) {
    ctx.fillRect(i * (512 / 12) - 1, 0, 3, 256);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 252);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeSdsuWallOfFameTexture(maxAniso) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 1024, 256);

  // Crimson Aztec top ribbon
  ctx.fillStyle = '#a6192e';
  ctx.fillRect(0, 0, 1024, 48);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 1012, 244);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TONY GWYNN STADIUM · AZTEC WALL OF FAME', 512, 33);

  const legends = [
    { x: 185, num: '37', name: 'STRASBURG', sub: '2009 #1 OVERALL', jersey: '#a6192e' },
    { x: 512, num: '19', name: 'TONY GWYNN', sub: '.394 · HOF · AZTEC LEGEND', jersey: '#111827' },
    { x: 839, num: '21', name: 'TRAVIS LEE', sub: '1996 GOLDEN SPIKES', jersey: '#a6192e' }
  ];
  legends.forEach((p) => {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(p.x - 135, 62, 270, 176);
    ctx.strokeStyle = '#a6192e';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - 135, 62, 270, 176);

    // Stylized silhouette / bust & retired jersey badge
    ctx.fillStyle = p.jersey;
    ctx.beginPath();
    ctx.roundRect(p.x - 42, 74, 84, 92, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px sans-serif';
    ctx.fillText(p.num, p.x, 134);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 22px sans-serif';
    ctx.fillText(p.name, p.x, 198);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(p.sub, p.x, 222);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeTurfStencilTexture(label, fgHex, outlineHex, shapeType, maxAniso) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);
  ctx.save();
  ctx.translate(256, 128);
  if (shapeType === 'oval') {
    ctx.fillStyle = outlineHex || '#002e5d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 175, 96, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.stroke();
  } else if (shapeType === 'ring') {
    ctx.strokeStyle = fgHex;
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.ellipse(0, 0, 130, 86, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (shapeType !== 'ring') {
    const isScript = shapeType === 'script';
    ctx.font = isScript ? 'italic 900 108px Georgia, serif' : '900 94px sans-serif';
    if (outlineHex && shapeType !== 'oval') {
      ctx.strokeStyle = outlineHex;
      ctx.lineWidth = 14;
      ctx.strokeText(label, 0, 4);
    }
    ctx.fillStyle = fgHex;
    ctx.fillText(label, 0, 4);
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeCageNetTexture(maxAniso) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
  ctx.lineWidth = 2;
  for (let i = -128; i <= 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeJerseyFrontTexture(bgHex, stripeHex, numText, maxAniso) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let x = 16; x < 256; x += 22) {
    ctx.fillRect(x, 0, 2, 256);
  }
  ctx.fillStyle = stripeHex;
  ctx.fillRect(122, 0, 12, 256);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(numText, 128, 152);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/* =========================================================
   Authentic 5-Bat Procedural Wrap Textures + Real 3D Construction
   ========================================================= */
function makeBatWrapTexture(batId, maxAniso) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d');

  // Note on LatheGeometry UV v: v=0 at bottom (y=0 knob), v=1 at top (y=3.64 cap).
  // Canvas y=0 corresponds to UV v=1 (TOP CAP / BARREL END), Canvas y=1024 to UV v=0 (KNOB).
  const paintSpiralGrip = (bg, stripe, startY = 672, endY = 986) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, startY, 512, endY - startY);
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 8;
    for (let y = startY - 120; y < endY + 120; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y + 104);
      ctx.stroke();
    }
  };

  if (batId === 'baum-gold') {
    // Photo 1: Baum Bat Gold — High-gloss SOLID JET-BLACK lacquer barrel & handle,
    // signature METALLIC GOLD oval with serif "Baum" on taper, and small gold BBCOR .50 AAA PRO MAPLE stamp.
    const blackLacquer = ctx.createLinearGradient(0, 0, 512, 0);
    blackLacquer.addColorStop(0, '#07080a');
    blackLacquer.addColorStop(0.28, '#1b1e25');
    blackLacquer.addColorStop(0.54, '#0c0d11');
    blackLacquer.addColorStop(0.82, '#21252f');
    blackLacquer.addColorStop(1, '#07080a');
    ctx.fillStyle = blackLacquer;
    ctx.fillRect(0, 0, 512, 1024);

    // Subtle black grip & knob
    paintSpiralGrip('#090a0d', '#1c1f27', 676, 988);
    ctx.fillStyle = '#07080a';
    ctx.fillRect(0, 988, 512, 36);
    ctx.fillRect(0, 0, 512, 18);

    const ovalGrad = ctx.createLinearGradient(0, 380, 0, 560);
    ovalGrad.addColorStop(0, '#ca8a04');
    ovalGrad.addColorStop(0.45, '#fef08a');
    ovalGrad.addColorStop(1, '#d97706');

    // Gold "Baum" Oval on taper + small BBCOR .50 gold stamp on mid-barrel (both faces)
    [136, 376].forEach((cx) => {
      ctx.save();
      ctx.translate(cx, 482);
      ctx.fillStyle = ovalGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 108, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#0b0c10';
      ctx.font = 'bold 56px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Baum', 0, 17);
      ctx.restore();

      // Tiny gold "GOLD EDITION · BBCOR .50 · AAA PRO MAPLE" stamp
      ctx.save();
      ctx.translate(cx, 290);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#eab308';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GOLD EDITION', 0, -14);
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2;
      ctx.strokeRect(-34, -8, 68, 22);
      ctx.font = 'bold 13px monospace';
      ctx.fillText('BBCOR .50', 0, 8);
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('AAA PRO MAPLE', 0, 28);
      ctx.restore();
    });
  } else if (batId === 'goods-2026') {
    // Photo 2: 2026 DeMarini The Goods —
    // Pale Ice-Blue/Aqua (#a2ebe5) X14 alloy barrel & taper + Flat Black composite handle & grip
    // + Crimson Red chevron arrows & stencil "GOODS" + White "THE GOODS" + Charcoal "DEMARINI" & D icon.
    const iceBlueGrad = ctx.createLinearGradient(0, 0, 512, 0);
    iceBlueGrad.addColorStop(0, '#7cd9d2');
    iceBlueGrad.addColorStop(0.28, '#c6f6f2');
    iceBlueGrad.addColorStop(0.55, '#9beae4');
    iceBlueGrad.addColorStop(0.84, '#bdf4ef');
    iceBlueGrad.addColorStop(1, '#78d4cd');
    ctx.fillStyle = iceBlueGrad;
    ctx.fillRect(0, 0, 512, 558);

    // Flat Black composite handle + black diamond-tex grip + black knob
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 558, 512, 466);
    paintSpiralGrip('#0c0e13', '#272b36', 674, 986);
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillRect(0, 986, 512, 38);

    // Front face (cx=136): White "THE GOODS" + bold crimson red stencil "GOODS" + charcoal D logo
    ctx.save();
    ctx.translate(136, 198);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE GOODS', 0, -24);
    ctx.fillStyle = '#ef4444';
    ctx.font = '900 58px sans-serif';
    ctx.fillText('GOODS', 0, 26);
    ctx.restore();

    // Charcoal DeMarini "D" arrow mark lower on barrel
    ctx.save();
    ctx.translate(136, 405);
    ctx.fillStyle = '#181a20';
    ctx.fillRect(-32, -26, 64, 52);
    ctx.fillStyle = '#a2ebe5';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Back face (cx=376): Charcoal "DEMARINI" + crimson red chevron arrows + "HUGE SWEET SPOT"
    ctx.save();
    ctx.translate(376, 224);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#ef4444';
    for (let ax = -125; ax <= 55; ax += 72) {
      ctx.beginPath();
      ctx.moveTo(ax, -44);
      ctx.lineTo(ax + 44, -44);
      ctx.lineTo(ax + 58, -32);
      ctx.lineTo(ax + 44, -20);
      ctx.lineTo(ax, -20);
      ctx.lineTo(ax + 14, -32);
      ctx.closePath();
      ctx.fill();
    }
    for (let ax = -45; ax <= 95; ax += 72) {
      ctx.beginPath();
      ctx.moveTo(ax, 18);
      ctx.lineTo(ax + 44, 18);
      ctx.lineTo(ax + 58, 30);
      ctx.lineTo(ax + 44, 42);
      ctx.lineTo(ax, 42);
      ctx.lineTo(ax + 14, 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#1e222a';
    ctx.font = '900 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DEMARINI', 0, 14);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('HUGE SWEET SPOT   ·   BUILT IN THE U.S.A.', 0, 56);
    ctx.restore();

    // Small BBCOR / stamp box on taper
    ctx.save();
    ctx.translate(376, 465);
    ctx.rotate(-Math.PI / 2);
    ctx.strokeStyle = '#1e222a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-26, -15, 52, 30);
    ctx.fillStyle = '#1e222a';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BBCOR .50', 0, 5);
    ctx.restore();
  } else if (batId === 'goods-2022') {
    // Photo 3: 2022 DeMarini The Goods —
    // Brushed metallic Chrome Silver X14 Alloy barrel + Flat Black composite handle +
    // Monochromatic SOLID BLACK graphics (no red!) + black notched end cap & knob.
    const silverGrad = ctx.createLinearGradient(0, 0, 512, 0);
    silverGrad.addColorStop(0, '#8d99a8');
    silverGrad.addColorStop(0.28, '#f8fafc');
    silverGrad.addColorStop(0.55, '#c8d1dc');
    silverGrad.addColorStop(0.84, '#f1f5f9');
    silverGrad.addColorStop(1, '#8c97a6');
    ctx.fillStyle = silverGrad;
    ctx.fillRect(0, 0, 512, 558);

    // Fine circumferential brushed alloy grain
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    for (let y = 36; y < 552; y += 5) ctx.fillRect(0, y, 512, 1.5);

    // Flat Black Paraflex composite handle & black diamond-tex grip
    ctx.fillStyle = '#14151a';
    ctx.fillRect(0, 558, 512, 466);
    paintSpiralGrip('#0e1015', '#272a33', 674, 986);
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillRect(0, 986, 512, 38);

    // Front face (cx=136): Black "The GOODS" near cap, circular black club stamp, black D logo
    ctx.save();
    ctx.translate(136, 178);
    ctx.fillStyle = '#111318';
    ctx.beginPath();
    ctx.arc(0, 42, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUILT IN', 0, 38);
    ctx.fillText('U.S.A.', 0, 52);
    ctx.restore();

    ctx.save();
    ctx.translate(136, 98);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#0f1217';
    ctx.font = 'italic bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The', -46, -24);
    ctx.font = '900 32px sans-serif';
    ctx.fillText('GOODS', 8, 2);
    ctx.restore();

    // Solid black D logo lower barrel
    ctx.save();
    ctx.translate(136, 396);
    ctx.fillStyle = '#111318';
    ctx.fillRect(-32, -26, 64, 52);
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Back face (cx=376): Monochromatic Black BBCOR .50 + X-14 spec strip
    ctx.save();
    ctx.translate(376, 290);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#111318';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BBCOR .50  ·  X-14 ALLOY BARREL  ·  2 5/8" DIA', 0, 5);
    ctx.restore();
  } else if (batId === 'combat-rodeo') {
    // Photo 4: Combat MFG Spec-A1 "NOT MY FIRST RODEO!" —
    // Warm vintage buttercream barrel AND handle + Crimson RED perforated grip & flared knob
    // + Crimson/burgundy red tilted "NOT MY FIRST RODEO!" & western bronco stamp.
    const creamGrad = ctx.createLinearGradient(0, 0, 512, 0);
    creamGrad.addColorStop(0, '#dfd0a8');
    creamGrad.addColorStop(0.32, '#fbf4df');
    creamGrad.addColorStop(0.66, '#f2e3be');
    creamGrad.addColorStop(1, '#dac89b');
    ctx.fillStyle = creamGrad;
    ctx.fillRect(0, 0, 512, 670);

    // Crimson RED perforated leather grip + bright red grip collar + deep red knob
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 656, 512, 18);
    paintSpiralGrip('#991b1b', '#7f1d1d', 674, 986);
    ctx.fillStyle = '#88131d';
    ctx.fillRect(0, 986, 512, 38);

    // Front face (cx=136): Bold tilted crimson "NOT MY FIRST RODEO!"
    ctx.save();
    ctx.translate(136, 250);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('NOT MY FIRST RODEO!', 0, 10);
    ctx.fillStyle = '#b45309';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('BBCOR .50  ·  LIMITED EDITION  ·  -3', 0, 34);
    ctx.restore();

    // Back face (cx=376): "COMBAT RODEO / ESTD. 2025" + red western bronco silhouette + "SPEC A1 (-3)"
    ctx.save();
    ctx.translate(376, 185);
    ctx.fillStyle = '#7f1d1d';
    ctx.font = 'bold 26px serif';
    ctx.textAlign = 'center';
    ctx.fillText('COMBAT', 0, -76);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('ESTD. 2025', 0, -56);
    // Stylized western bucking bronco emblem
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.ellipse(0, 10, 36, 22, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(0, 145, 22, 0, Math.PI * 2);
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#7f1d1d';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('SPEC A1', 0, 114);
    ctx.font = 'bold 22px serif';
    ctx.fillText('-3', 0, 152);
    ctx.restore();
  } else if (batId === 'combat-blue') {
    // Photo 5: Combat MFG Spec-A1 Members Club Blue —
    // Powder sky-blue barrel AND sky-blue handle AND sky-blue perforated grip
    // + Deep Royal/Navy Blue flared knob & end cap + thin gold/navy pinstripes
    // + Royal/Gold Lion Shield Country Club Crest & serif italic "Members Only".
    const skyGrad = ctx.createLinearGradient(0, 0, 512, 0);
    skyGrad.addColorStop(0, '#62ccf3');
    skyGrad.addColorStop(0.32, '#c5f0fe');
    skyGrad.addColorStop(0.66, '#87defb');
    skyGrad.addColorStop(1, '#58c3ec');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 512, 675);

    // Matching powder sky-blue perforated grip with subtle white spiral + Royal Navy flared knob & end cap
    paintSpiralGrip('#96e4fc', '#b9eefe', 675, 986);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 986, 512, 38);
    ctx.fillRect(0, 0, 512, 24);

    // Thin Royal Blue + Gold Pinstripe Rings near Barrel Tip and Lower Taper
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, 34, 512, 6);
    ctx.fillRect(0, 444, 512, 5);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 44, 512, 5);
    ctx.fillRect(0, 453, 512, 4);

    // Front face (cx=136): Royal Blue serif italic '"Members Only"'
    ctx.save();
    ctx.translate(136, 248);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'italic bold 38px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('“Members Only”', 0, 12);
    ctx.restore();

    // Back face (cx=376): Royal Blue & Gold Country Club Lion Shield + "Swing Easy, Hit Hard"
    ctx.save();
    ctx.translate(376, 215);
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.moveTo(-42, -48);
    ctx.lineTo(42, -48);
    ctx.lineTo(42, 12);
    ctx.lineTo(0, 54);
    ctx.lineTo(-42, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Spec A1', 0, -18);
    ctx.beginPath();
    ctx.arc(0, 14, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 15px serif';
    ctx.fillText('CCC', 0, 19);

    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 18px serif';
    ctx.fillText('COUNTRY CLUB', 0, -68);
    ctx.fillStyle = '#b45309';
    ctx.font = 'italic bold 14px Georgia, serif';
    ctx.fillText('Swing Easy,', 0, 82);
    ctx.fillText('Hit Hard', 0, 100);
    ctx.restore();
  } else if (batId === 'victus-v243') {
    // 7th Bat: Victus V243 Pro Reserve Maple — Honey Natural Flame Handle fading into Gloss Black Pro Maple Barrel + Gold Pro Ink Dot
    const blackBarrel = ctx.createLinearGradient(0, 0, 512, 0);
    blackBarrel.addColorStop(0, '#07080a');
    blackBarrel.addColorStop(0.3, '#1e2026');
    blackBarrel.addColorStop(0.58, '#0c0d11');
    blackBarrel.addColorStop(0.84, '#242730');
    blackBarrel.addColorStop(1, '#07080a');
    ctx.fillStyle = blackBarrel;
    ctx.fillRect(0, 0, 512, 560);

    const honeyHandle = ctx.createLinearGradient(0, 520, 0, 1024);
    honeyHandle.addColorStop(0, '#0b0c10');
    honeyHandle.addColorStop(0.16, '#b4773e');
    honeyHandle.addColorStop(0.45, '#d89b5a');
    honeyHandle.addColorStop(1, '#9d622c');
    ctx.fillStyle = honeyHandle;
    ctx.fillRect(0, 520, 512, 504);

    // Subtle maple grain streaks on handle
    ctx.strokeStyle = 'rgba(84, 43, 12, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 24; x < 512; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 580);
      ctx.lineTo(x + ((x % 3) - 1) * 8, 990);
      ctx.stroke();
    }
    paintSpiralGrip('#1c1917', '#44403c', 735, 988);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, 565, 512, 7);
    ctx.fillRect(0, 988, 512, 36);

    [136, 376].forEach((cx, fIdx) => {
      ctx.save();
      ctx.translate(cx, 250);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#facc15';
      ctx.font = '900 44px Georgia, serif';
      ctx.fillText(fIdx === 0 ? 'VICTUS' : 'V243 PRO', 0, 12);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('PRO RESERVE MAPLE · INK DOT TESTED', 0, 38);
      ctx.restore();
    });
  } else if (batId === 'ls-c271') {
    // 8th Bat: Louisville Slugger Prime C271 Maple — Rich Espresso Black Maple + Metallic Gold Pro Crest
    const esprGrad = ctx.createLinearGradient(0, 0, 512, 0);
    esprGrad.addColorStop(0, '#140c08');
    esprGrad.addColorStop(0.32, '#2d1c14');
    esprGrad.addColorStop(0.62, '#1a100b');
    esprGrad.addColorStop(0.88, '#342219');
    esprGrad.addColorStop(1, '#140c08');
    ctx.fillStyle = esprGrad;
    ctx.fillRect(0, 0, 512, 1024);

    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 540, 512, 5);
    paintSpiralGrip('#111827', '#334155', 715, 988);
    ctx.fillStyle = '#140c08';
    ctx.fillRect(0, 988, 512, 36);

    [136, 376].forEach((cx) => {
      ctx.save();
      ctx.translate(cx, 290);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 128, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'italic bold 36px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Louisville Slugger', 0, 6);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('PRIME C271 · EXOPRO MAPLE', 0, 32);
      ctx.restore();
    });
  } else if (batId === 'voodoo-one') {
    // 9th Bat: 2026 DeMarini Voodoo One BBCOR — 1-Piece X14 Crimson Red Barrel + Dark Charcoal Skeleton Filigree & Black Grip
    const crimsonGrad = ctx.createLinearGradient(0, 0, 512, 0);
    crimsonGrad.addColorStop(0, '#7f1d1d');
    crimsonGrad.addColorStop(0.3, '#ef4444');
    crimsonGrad.addColorStop(0.56, '#b91c1c');
    crimsonGrad.addColorStop(0.84, '#dc2626');
    crimsonGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = crimsonGrad;
    ctx.fillRect(0, 0, 512, 650);

    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 650, 512, 374);
    paintSpiralGrip('#090b0f', '#dc2626', 674, 986);
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillRect(0, 986, 512, 38);

    // Charcoal skull filigree stripes
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 6;
    for (let y = 58; y < 580; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y + 26);
      ctx.stroke();
    }

    [136, 376].forEach((cx, fIdx) => {
      ctx.save();
      ctx.translate(cx, 240);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 44px sans-serif';
      ctx.fillText(fIdx === 0 ? 'VOODOO ONE' : 'DEMARINI', 0, 12);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('1-PC X14 ALLOY · BBCOR .50 · -3', 0, 36);
      ctx.restore();
    });
  } else if (batId === 'ls-atlas') {
    // 10th Bat: Louisville Slugger Atlas EVO-K BBCOR — Gunmetal/Graphite 1-Pc SL Hyper Alloy + Electric Cyan & Gold Aero Rings
    const gunGrad = ctx.createLinearGradient(0, 0, 512, 0);
    gunGrad.addColorStop(0, '#1e293b');
    gunGrad.addColorStop(0.28, '#475569');
    gunGrad.addColorStop(0.56, '#334155');
    gunGrad.addColorStop(0.84, '#64748b');
    gunGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = gunGrad;
    ctx.fillRect(0, 0, 512, 668);

    // Electric Cyan & Gold Aero Rings
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(0, 38, 512, 10);
    ctx.fillRect(0, 444, 512, 10);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 52, 512, 5);
    ctx.fillRect(0, 458, 512, 5);

    paintSpiralGrip('#0f172a', '#06b6d4', 668, 984);
    ctx.fillStyle = '#0891b2';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillRect(0, 984, 512, 40);

    [136, 376].forEach((cx, fIdx) => {
      ctx.save();
      ctx.translate(cx, 240);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      ctx.font = '900 50px sans-serif';
      ctx.fillText(fIdx === 0 ? 'ATLAS' : 'SLUGGER', 0, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('EVO-K SL HYPER ALLOY · BBCOR .50', 0, 38);
      ctx.restore();
    });
  } else if (batId === 'rawlings-icon') {
    // Rawlings Icon (-3 In/Tense Carbon Composite): Matte Warm Sand/Cream Carbon Barrel + Black Carbon Weave Handle + Bronze/Copper Chevrons
    const sandGrad = ctx.createLinearGradient(0, 0, 512, 0);
    sandGrad.addColorStop(0, '#c4b49a');
    sandGrad.addColorStop(0.3, '#f3ead9');
    sandGrad.addColorStop(0.58, '#dfd2bc');
    sandGrad.addColorStop(0.86, '#efe6d5');
    sandGrad.addColorStop(1, '#c4b49a');
    ctx.fillStyle = sandGrad;
    ctx.fillRect(0, 0, 512, 558);

    // Flat matte black composite weave handle & black diamond grip
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 558, 512, 466);
    paintSpiralGrip('#090b0f', '#262932', 674, 986);
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillRect(0, 986, 512, 38);

    // Subtle carbon-fiber micro weave on taper
    ctx.fillStyle = 'rgba(15, 23, 42, 0.09)';
    for (let y = 420; y < 556; y += 8) {
      for (let x = (y % 16); x < 512; x += 16) ctx.fillRect(x, y, 6, 4);
    }
    // Bronze/Gold geometric rings
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 38, 512, 8);
    ctx.fillRect(0, 446, 512, 8);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 48, 512, 6);

    [136, 376].forEach((cx, fIdx) => {
      ctx.save();
      ctx.translate(cx, 244);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#111318';
      ctx.font = '900 54px sans-serif';
      ctx.fillText(fIdx === 0 ? 'ICON' : 'RAWLINGS', 0, 12);
      ctx.fillStyle = '#b45309';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('IN/TENSE CARBON COMPOSITE · -3', 0, 38);
      ctx.restore();
    });
  } else if (batId === 'easton-hype') {
    // Easton Hype Fire (-3 Thermo-Composite): Ember Orange/Coral Barrel fading into Obsidian Carbon + Electric Cyan Accent Bands
    const fireGrad = ctx.createLinearGradient(0, 0, 0, 560);
    fireGrad.addColorStop(0, '#ea580c');
    fireGrad.addColorStop(0.45, '#f97316');
    fireGrad.addColorStop(0.75, '#fb7185');
    fireGrad.addColorStop(0.95, '#18181b');
    fireGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = fireGrad;
    ctx.fillRect(0, 0, 512, 560);

    // Obsidian composite handle & ember spiral grip
    ctx.fillStyle = '#0f1116';
    ctx.fillRect(0, 560, 512, 464);
    paintSpiralGrip('#0b0d12', '#f97316', 674, 986);
    ctx.fillStyle = '#090a0d';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillRect(0, 986, 512, 38);

    // Diagonal Thermo-Flame Speed Strokes & Icy Cyan Accent Collar
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 5;
    for (let y = 54; y < 440; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y - 46);
      ctx.stroke();
    }
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(0, 38, 512, 8);
    ctx.fillRect(0, 540, 512, 10);

    [136, 376].forEach((cx, fIdx) => {
      ctx.save();
      ctx.translate(cx, 240);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#09090b';
      ctx.font = '900 46px sans-serif';
      ctx.fillText(fIdx === 0 ? 'HYPE FIRE' : 'EASTON', 0, 12);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('THERMO-COMPOSITE · BBCOR .50', 0, 38);
      ctx.restore();
    });
  } else if (batId === 'warstic-bonesaber') {
    // Warstic Bonesaber Hybrid (-3): Ivory Bone Alloy Barrel + Obsidian Handle + Crimson Warstripe Feather + Patented Tsuka Pommel
    const boneGrad = ctx.createLinearGradient(0, 0, 512, 0);
    boneGrad.addColorStop(0, '#c8bfa9');
    boneGrad.addColorStop(0.28, '#f6f1e7');
    boneGrad.addColorStop(0.56, '#e5dcc8');
    boneGrad.addColorStop(0.84, '#f3ede1');
    boneGrad.addColorStop(1, '#c8bfa9');
    ctx.fillStyle = boneGrad;
    ctx.fillRect(0, 0, 512, 558);

    // Matte Obsidian Composite Handle + Tsuka Grip
    ctx.fillStyle = '#121318';
    ctx.fillRect(0, 558, 512, 466);
    paintSpiralGrip('#090a0e', '#dc2626', 674, 982);
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 982, 512, 42);
    ctx.fillRect(0, 0, 512, 30);

    // Crimson & Charcoal Warstic Chevron Accents
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 36, 512, 9);
    ctx.fillRect(0, 444, 512, 9);
    ctx.fillStyle = '#14161b';
    ctx.fillRect(0, 48, 512, 6);

    [136, 376].forEach((cx, fIdx) => {
      ctx.save();
      ctx.translate(cx, 240);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#111318';
      ctx.font = '900 44px sans-serif';
      ctx.fillText(fIdx === 0 ? 'BONESABER' : 'WARSTIC', 0, 12);
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('KATANA2X ALLOY · TSUKA POMMEL · -3', 0, 36);
      ctx.restore();
    });
  } else if (batId === 'stringking-metal2') {
    // StringKing Metal 2 Pro (-3): Raw Brushed Gunmetal/Titanium 1-Pc Alloy + Electric Cyan/Ice Aero Rings
    const tiGrad = ctx.createLinearGradient(0, 0, 512, 0);
    tiGrad.addColorStop(0, '#64748b');
    tiGrad.addColorStop(0.28, '#f1f5f9');
    tiGrad.addColorStop(0.56, '#94a3b8');
    tiGrad.addColorStop(0.84, '#e2e8f0');
    tiGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = tiGrad;
    ctx.fillRect(0, 0, 512, 668);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
    for (let y = 38; y < 560; y += 4) ctx.fillRect(0, y, 512, 1.5);

    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(0, 36, 512, 10);
    ctx.fillRect(0, 448, 512, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 48, 512, 6);
    paintSpiralGrip('#0b1120', '#06b6d4', 668, 984);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 512, 32);
    ctx.fillRect(0, 984, 512, 40);

    [136, 376].forEach((cx, fIdx) => {
      ctx.save();
      ctx.translate(cx, 240);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 44px sans-serif';
      ctx.fillText(fIdx === 0 ? 'METAL 2 PRO' : 'STRINGKING', 0, 12);
      ctx.fillStyle = '#0284c7';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('1-PC RAW ALLOY · BBCOR .50', 0, 36);
      ctx.restore();
    });
  } else if (batId === 'victus-vandal') {
    // Victus Vandal BBCOR (-3): Stealth Matte Black Ringless Alloy + Metallic Gold Vandal Bands + Hollow Carbon Cap
    const stealthGrad = ctx.createLinearGradient(0, 0, 512, 0);
    stealthGrad.addColorStop(0, '#121318');
    stealthGrad.addColorStop(0.28, '#2d313d');
    stealthGrad.addColorStop(0.56, '#181a21');
    stealthGrad.addColorStop(0.84, '#323644');
    stealthGrad.addColorStop(1, '#121318');
    ctx.fillStyle = stealthGrad;
    ctx.fillRect(0, 0, 512, 668);

    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 42, 512, 8);
    ctx.fillRect(0, 448, 512, 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 54, 512, 4);
    paintSpiralGrip('#090a0f', '#eab308', 668, 984);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 512, 36);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 984, 512, 40);

    [136, 376].forEach((cx, fIdx) => {
      ctx.save();
      ctx.translate(cx, 244);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#facc15';
      ctx.font = '900 50px sans-serif';
      ctx.fillText(fIdx === 0 ? 'VANDAL' : 'VICTUS', 0, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('CARBON CAP 1-PC ALLOY · BBCOR .50', 0, 36);
      ctx.restore();
    });
  } else if (batId === 'old-hickory-j143') {
    // Old Hickory J143M Pro Maple (-3): Two-Tone Chestnut Flame Maple Barrel fading into Espresso Walnut Handle
    const flameGrad = ctx.createLinearGradient(0, 0, 0, 620);
    flameGrad.addColorStop(0, '#b8733b');
    flameGrad.addColorStop(0.45, '#d18c52');
    flameGrad.addColorStop(0.82, '#693c1e');
    flameGrad.addColorStop(1, '#3b2214');
    ctx.fillStyle = flameGrad;
    ctx.fillRect(0, 0, 512, 620);

    ctx.fillStyle = '#3b2214';
    ctx.fillRect(0, 620, 512, 404);
    ctx.strokeStyle = 'rgba(54, 26, 8, 0.25)';
    ctx.lineWidth = 2.2;
    for (let x = 18; x < 512; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x + ((x % 3) - 1) * 7, 985);
      ctx.stroke();
    }
    paintSpiralGrip('#1c1917', '#78350f', 730, 988);
    ctx.fillStyle = '#261409';
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillRect(0, 988, 512, 36);

    [136, 376].forEach((cx) => {
      ctx.save();
      ctx.translate(cx, 286);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 114, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 32px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('OLD HICKORY', 0, 6);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('J143M PRO MAPLE · HAND RUBBED', 0, 30);
      ctx.restore();
    });
  } else {
    // Marucci CATX2 Alloy (-3)
    const azrGrad = ctx.createLinearGradient(0, 0, 512, 0);
    azrGrad.addColorStop(0, '#94a3b8');
    azrGrad.addColorStop(0.28, '#f8fafc');
    azrGrad.addColorStop(0.56, '#cbd5e1');
    azrGrad.addColorStop(0.84, '#f1f5f9');
    azrGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = azrGrad;
    ctx.fillRect(0, 0, 512, 578);

    // Matte White/Silver taper transition -> Crimson/Charcoal accent rings -> Black Grip -> Red Liquid-Gel Knob
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 578, 512, 94);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 446, 512, 16);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 464, 512, 12);
    ctx.fillRect(0, 46, 512, 8);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 512, 34);

    paintSpiralGrip('#0f1116', '#2b303c', 672, 976);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 976, 512, 48);

    [136, 376].forEach((cx, faceIdx) => {
      ctx.save();
      ctx.translate(cx, 240);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      if (faceIdx === 0) {
        ctx.fillStyle = '#111827';
        ctx.font = '900 54px sans-serif';
        ctx.fillText('CATX2', 0, 14);
        ctx.fillStyle = '#dc2626';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText('AZR ALLOY · RING-FREE', 0, 38);
      } else {
        ctx.fillStyle = '#dc2626';
        ctx.font = '900 44px Georgia, serif';
        ctx.fillText('MARUCCI', 0, 10);
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('BBCOR .50 · LIQUID-GEL KNOB', 0, 34);
      }
      ctx.restore();
    });
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/* =========================================================
   True Multi-Part 3D Composite Bat Assembly (Lathe + Collars + End Caps + Knobs)
   ========================================================= */
function buildCompositeBatGroup(batConfig, tex) {
  const group = new THREE.Group();
  const barrelR =
    batConfig.id === 'baum-gold' || batConfig.id === 'victus-v243' || batConfig.id === 'ls-c271' || batConfig.id === 'old-hickory-j143'
      ? 0.168
      : 0.184;
  const is2Pc = batConfig.construction === '2pc';
  const isMetal =
    batConfig.id === 'goods-2022' ||
    batConfig.id === 'marucci-catx2' ||
    batConfig.id === 'ls-atlas' ||
    batConfig.id === 'stringking-metal2' ||
    batConfig.id === 'victus-vandal';
  const isComposite = batConfig.id === 'rawlings-icon' || batConfig.id === 'easton-hype';
  const isWood =
    batConfig.id === 'baum-gold' ||
    batConfig.id === 'victus-v243' ||
    batConfig.id === 'ls-c271' ||
    batConfig.id === 'old-hickory-j143';
  const isGloss =
    batConfig.id === 'combat-rodeo' ||
    batConfig.id === 'combat-blue' ||
    batConfig.id === 'baum-gold' ||
    batConfig.id === 'victus-v243' ||
    batConfig.id === 'old-hickory-j143' ||
    batConfig.id === 'easton-hype';
  const isAnodized = batConfig.id === 'goods-2026' || batConfig.id === 'voodoo-one' || batConfig.id === 'warstic-bonesaber';

  // Main Sculpted Pro Lathe Profile (Knob -> Tapered Handle -> Barrel -> Tip)
  const knobFlareR = batConfig.capStyle === 'flared' || batConfig.capStyle === 'tsuka' ? 0.158 : 0.146;
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(knobFlareR, 0.025),
    new THREE.Vector2(knobFlareR * 0.96, 0.088),
    new THREE.Vector2(0.084, 0.145),
    new THREE.Vector2(0.072, 1.15),
    new THREE.Vector2(0.089, 1.38),
    new THREE.Vector2(0.118, 1.68),
    new THREE.Vector2(barrelR * 0.9, 2.02),
    new THREE.Vector2(barrelR, 2.18),
    new THREE.Vector2(barrelR, 3.55),
    new THREE.Vector2(barrelR * 0.86, 3.63),
    new THREE.Vector2(batConfig.capStyle === 'cupped' ? 0.05 : 0.11, 3.63),
    new THREE.Vector2(0.0, batConfig.capStyle === 'cupped' ? 3.54 : 3.64)
  ];

  const mainGeom = new THREE.LatheGeometry(pts, 36);
  const mainMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: isMetal ? 0.17 : isAnodized ? 0.26 : isComposite ? 0.22 : isWood ? 0.14 : 0.2,
    metalness: isMetal ? 0.9 : isAnodized ? 0.28 : isComposite ? 0.14 : isWood ? 0.06 : 0.26,
    clearcoat: isGloss ? 0.92 : isMetal ? 0.56 : isComposite ? 0.45 : 0.34,
    clearcoatRoughness: isGloss ? 0.08 : 0.18
  });

  const bodyMesh = new THREE.Mesh(mainGeom, mainMat);
  bodyMesh.castShadow = true;
  bodyMesh.rotation.y = Math.PI * 0.56;
  group.add(bodyMesh);

  // Subtle Knob Weight/Model Sticker Medallion on Bottom of Knob
  const knobCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.015, 20),
    new THREE.MeshStandardMaterial({ color: batConfig.knobColor || batConfig.trimColor || '#0f172a', roughness: 0.35, metalness: 0.35 })
  );
  knobCap.position.y = 0.005;
  group.add(knobCap);

  // Physical Protruding 3D Direct-Connection Cuff Collar for 2-Piece DeMarini Hybrids (Black charcoal per photos)
  if (is2Pc) {
    const cuffMat = new THREE.MeshPhysicalMaterial({
      color: batConfig.cuffColor || '#181a20',
      roughness: 0.34,
      metalness: 0.32,
      clearcoat: 0.4
    });
    const cuffMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.102, 0.24, 24), cuffMat);
    cuffMesh.position.y = 1.54;
    cuffMesh.castShadow = true;
    group.add(cuffMesh);

    const ringMat = new THREE.MeshStandardMaterial({
      color: batConfig.cuffTrim || '#334155',
      roughness: 0.35,
      metalness: 0.45
    });
    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.011, 8, 24), ringMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = 1.66;
    const botRing = new THREE.Mesh(new THREE.TorusGeometry(0.101, 0.01, 8, 24), ringMat);
    botRing.rotation.x = Math.PI / 2;
    botRing.position.y = 1.42;
    group.add(topRing, botRing);
  }

  // Authentic 3D End Cap Features matching uploaded photos
  if (batConfig.capStyle === 'tremor' || batConfig.capStyle === 'dish') {
    // 2026 & 2022 DeMarini Notched Black Composite End Cap
    const toothMat = new THREE.MeshStandardMaterial({ color: '#090b10', roughness: 0.35, metalness: 0.3 });
    const baseCapRing = new THREE.Mesh(
      new THREE.TorusGeometry(barrelR * 0.78, 0.014, 8, 24),
      toothMat
    );
    baseCapRing.rotation.x = Math.PI / 2;
    baseCapRing.position.y = 3.635;
    group.add(baseCapRing);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.045, 0.055), toothMat);
      tooth.position.set(Math.cos(a) * (barrelR * 0.78), 3.64, Math.sin(a) * (barrelR * 0.78));
      tooth.rotation.y = -a;
      group.add(tooth);
    }
  } else if (batConfig.capStyle === 'cupped') {
    // Photo 1: Baum Gold sleek solid black cupped rim
    const cupRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.02, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#111318', roughness: 0.25 })
    );
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.y = 3.61;
    group.add(cupRim);
  } else if (batConfig.capStyle === 'flared' || batConfig.capStyle === 'tsuka') {
    const pommel = new THREE.Mesh(
      new THREE.TorusGeometry(0.128, 0.022, 10, 24),
      new THREE.MeshStandardMaterial({ color: batConfig.knobColor || batConfig.capColor, roughness: 0.45 })
    );
    pommel.rotation.x = Math.PI / 2;
    pommel.position.y = 0.095;
    group.add(pommel);
    if (batConfig.capStyle === 'tsuka') {
      // Warstic Aerophite Speed Cap + Flared Tsuka-Warrior Taper Ring
      const aeroCap = new THREE.Mesh(
        new THREE.CylinderGeometry(barrelR * 0.78, barrelR * 0.88, 0.05, 24),
        new THREE.MeshStandardMaterial({ color: '#0b0c10', roughness: 0.4, metalness: 0.2 })
      );
      aeroCap.position.y = 3.64;
      group.add(aeroCap);
    }
  } else if (batConfig.capStyle === 'carbon-cap') {
    // Victus Vandal Woven Carbon Composite Cap + Gold Halo Ring
    const carbonCap = new THREE.Mesh(
      new THREE.CylinderGeometry(barrelR * 0.72, barrelR * 0.88, 0.06, 24),
      new THREE.MeshStandardMaterial({ color: '#181a20', roughness: 0.45, metalness: 0.15 })
    );
    carbonCap.position.y = 3.64;
    const goldHalo = new THREE.Mesh(
      new THREE.TorusGeometry(barrelR * 0.86, 0.014, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.25, metalness: 0.8 })
    );
    goldHalo.rotation.x = Math.PI / 2;
    goldHalo.position.y = 3.61;
    group.add(carbonCap, goldHalo);
  }

  return group;
}

/* =========================================================
   Smooth Swept Continuous Stadium Geometry Helpers (Zero Blocks)
   ========================================================= */
function createSweptWallGeometry(distFn, heightFn, startPhi = -0.785, endPhi = 0.785, slices = 96, depth = 3.5) {
  const pos = [];
  const uv = [];
  const idx = [];

  // Arc distances & heights
  const pts = [];
  let totalArc = 0;
  for (let i = 0; i <= slices; i++) {
    const t = i / slices;
    const phi = startPhi + t * (endPhi - startPhi);
    const d = distFn(phi);
    const h = heightFn(phi);
    const x = Math.sin(phi) * d;
    const z = -Math.cos(phi) * d;
    if (i > 0) {
      totalArc += Math.hypot(x - pts[i - 1].x, z - pts[i - 1].z);
    }
    pts.push({ phi, d, h, x, z, arc: totalArc });
  }

  // Front face (facing Home Plate) + Top face + Back face
  for (let i = 0; i <= slices; i++) {
    const p = pts[i];
    const nx = Math.sin(p.phi);
    const nz = -Math.cos(p.phi);
    const u = p.arc / Math.max(1, totalArc);

    // 0: Front bottom, 1: Front top, 2: Back top, 3: Back bottom
    pos.push(p.x, 0, p.z);
    uv.push(u, 0);

    pos.push(p.x, p.h, p.z);
    uv.push(u, 1);

    pos.push(p.x + nx * depth, p.h, p.z + nz * depth);
    uv.push(u, 1);

    pos.push(p.x + nx * depth, 0, p.z + nz * depth);
    uv.push(u, 0);
  }

  for (let i = 0; i < slices; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    // Front face
    idx.push(a + 0, b + 0, b + 1, a + 0, b + 1, a + 1);
    // Top face
    idx.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2);
    // Back face
    idx.push(a + 2, b + 2, b + 3, a + 2, b + 3, a + 3);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function createSweptStripGeometry(innerDistFn, outerDistFn, yInnerFn, yOuterFn, startPhi = -0.785, endPhi = 0.785, slices = 72) {
  const pos = [];
  const uv = [];
  const idx = [];

  for (let i = 0; i <= slices; i++) {
    const t = i / slices;
    const phi = startPhi + t * (endPhi - startPhi);
    const di = innerDistFn(phi);
    const dOut = outerDistFn(phi);
    const yi = yInnerFn(phi);
    const yOut = yOuterFn(phi);

    pos.push(Math.sin(phi) * di, yi, -Math.cos(phi) * di);
    uv.push(t, 0);

    pos.push(Math.sin(phi) * dOut, yOut, -Math.cos(phi) * dOut);
    uv.push(t, 1);
  }

  for (let i = 0; i < slices; i++) {
    const a = i * 2;
    const b = (i + 1) * 2;
    idx.push(a, b, b + 1, a, b + 1, a + 1);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildTopCopingTube(distFn, heightFn, startPhi, endPhi, slices, radius, mat) {
  // Break cleanly at vertical wall height steps (Fenway 37->17->5, Grossmont 7.5->14->17, Granite 7.5->16)
  const segments = [[]];
  let prevH = null;
  for (let i = 0; i <= slices; i++) {
    const phi = startPhi + (i / slices) * (endPhi - startPhi);
    const d = distFn(phi);
    const h = heightFn(phi);
    if (prevH !== null && Math.abs(h - prevH) > 2.2) {
      segments.push([]);
    }
    segments[segments.length - 1].push(new THREE.Vector3(Math.sin(phi) * d, h + radius * 0.65, -Math.cos(phi) * d));
    prevH = h;
  }
  const grp = new THREE.Group();
  for (const seg of segments) {
    if (seg.length < 2) continue;
    const curve = new THREE.CatmullRomCurve3(seg);
    const tube = new THREE.TubeGeometry(curve, Math.max(8, seg.length * 2), radius, 8, false);
    grp.add(new THREE.Mesh(tube, mat));
  }
  return grp;
}

function buildMountainRange(opts = {}) {
  // Continuous Multi-Octave Distant Topographic Ridge — broad natural foothills or crags, smoothly haze-blended on the horizon
  const cols = 80;
  const rows = 20;
  const minDist = opts.minDist || 680;
  const depth = opts.depth || 300;
  const maxHeight = opts.maxHeight || 135;
  const phiSpan = opts.phiSpan || 1.24;
  const phiCenter = opts.phiCenter != null ? opts.phiCenter : 0;
  const seed = opts.seed || 1.3;
  const cragPhi = opts.cragPhi != null ? opts.cragPhi : null;
  const cragAmp = opts.cragAmp || 0;
  const snowThreshold = opts.snowThreshold != null ? opts.snowThreshold : 2.0;
  const sharpFold = Boolean(opts.sharpFold);

  const cLow = new THREE.Color(opts.lowHex || '#2c3d2a');
  const cMid = new THREE.Color(opts.midHex || '#4c5f4c');
  const cPeak = new THREE.Color(opts.peakHex || '#7b8fa3');
  const cSnow = new THREE.Color(opts.snowHex || '#e2e8f0');

  const pos = [];
  const colors = [];
  const idx = [];

  for (let r = 0; r <= rows; r++) {
    const vr = r / rows;
    const dist = minDist + vr * depth;
    const ridgeEnv = Math.pow(Math.sin(vr * Math.PI), 0.68);
    for (let c = 0; c <= cols; c++) {
      const uc = c / cols;
      const phi = phiCenter - phiSpan + uc * (phiSpan * 2);
      const edgeFade = Math.sin(uc * Math.PI);
      const o1 = Math.sin(uc * Math.PI * 2.4 + seed) * 0.34;
      const o2 = Math.cos(uc * Math.PI * 5.6 + vr * 2.1 + seed * 1.7) * 0.22;
      const o3 = Math.sin(uc * Math.PI * 13.0 + vr * 4.4 + seed * 0.6) * 0.10;
      const fold = sharpFold
        ? (1 - Math.abs(Math.sin(uc * Math.PI * 4.2 + seed * 2.1 + vr * 1.1))) * 0.24
        : Math.cos(uc * Math.PI * 4.0 + seed * 2.1) * 0.08;
      const crag =
        cragPhi != null && cragAmp > 0
          ? Math.exp(-Math.pow((phi - cragPhi) / 0.18, 2)) * Math.exp(-Math.pow((vr - 0.56) / 0.26, 2)) * cragAmp
          : 0;

      const shapeF = Math.max(0.06, (0.42 + o1 + o2 + o3 + fold) * (0.35 + 0.65 * edgeFade));
      const rawH = Math.max(0, shapeF * maxHeight * ridgeEnv + crag * edgeFade);

      const x = Math.sin(phi) * dist;
      const z = -Math.cos(phi) * dist;
      pos.push(x, rawH - 4, z);

      const hNorm = clamp(rawH / Math.max(40, maxHeight + cragAmp * 0.45), 0, 1);
      const col = cLow
        .clone()
        .lerp(cMid, clamp(hNorm * 1.45, 0, 1))
        .lerp(cPeak, clamp((hNorm - 0.42) * 1.9, 0, 1));
      if (hNorm > snowThreshold) {
        const snowT = clamp((hNorm - snowThreshold) / Math.max(0.08, 1 - snowThreshold), 0, 1);
        col.lerp(cSnow, snowT * 0.92);
      }
      colors.push(col.r, col.g, col.b);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = (r + 1) * (cols + 1) + c;
      const e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.98,
      metalness: 0.0,
      side: THREE.DoubleSide
    })
  );
}

function buildCaliforniaPalmTree(height, curveOffsetX, curveOffsetZ) {
  const grp = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(curveOffsetX * 0.35, height * 0.36, curveOffsetZ * 0.35),
    new THREE.Vector3(curveOffsetX * 0.85, height * 0.72, curveOffsetZ * 0.85),
    new THREE.Vector3(curveOffsetX, height, curveOffsetZ)
  ]);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.92 });
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.95, 7, false), trunkMat);
  grp.add(trunk);

  const crownPos = curve.getPoint(1);
  const frondMat = new THREE.MeshStandardMaterial({ color: '#1b6b3a', roughness: 0.78, side: THREE.DoubleSide });
  for (let f = 0; f < 9; f++) {
    const a = (f / 9) * Math.PI * 2;
    const frondCurve = new THREE.CatmullRomCurve3([
      crownPos.clone(),
      crownPos.clone().add(new THREE.Vector3(Math.cos(a) * 5.2, 2.4, Math.sin(a) * 5.2)),
      crownPos.clone().add(new THREE.Vector3(Math.cos(a) * 10.5, -1.6, Math.sin(a) * 10.5))
    ]);
    const frond = new THREE.Mesh(new THREE.TubeGeometry(frondCurve, 6, 0.45, 5, false), frondMat);
    grp.add(frond);
  }
  return grp;
}

function makeCurvedCapVisorGeom(width = 0.68, depth = 0.48, arch = 0.09) {
  // Authentic curved baseball cap bill: curved crescent shape + slight vertical bill camber
  const s = new THREE.Shape();
  const hw = width * 0.5;
  s.moveTo(-hw, 0);
  s.quadraticCurveTo(0, depth * 0.24, hw, 0);
  s.quadraticCurveTo(hw * 0.92, depth * 0.78, 0, depth);
  s.quadraticCurveTo(-hw * 0.92, depth * 0.78, -hw, 0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 14
  });
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / hw;
    const ny = Math.max(0, y / depth);
    // Natural pro bill arch across width + subtle downward lip droop
    pos.setZ(i, pos.getZ(i) - nx * nx * arch * ny);
  }
  g.computeVertexNormals();
  return g;
}

function makeSculptedGloveMesh(leatherMat, laceMat, scale = 1.0, isCatcherMitt = false) {
  const grp = new THREE.Group();
  // Cupped leather palm bowl via partial LatheGeometry (concave pocket facing -Z/+Z)
  const pocketPts = isCatcherMitt
    ? [
        new THREE.Vector2(0.0, 0.04),
        new THREE.Vector2(0.18 * scale, 0.02),
        new THREE.Vector2(0.36 * scale, 0.09 * scale),
        new THREE.Vector2(0.42 * scale, 0.2 * scale),
        new THREE.Vector2(0.34 * scale, 0.26 * scale)
      ]
    : [
        new THREE.Vector2(0.0, 0.03),
        new THREE.Vector2(0.15 * scale, 0.02),
        new THREE.Vector2(0.28 * scale, 0.08 * scale),
        new THREE.Vector2(0.33 * scale, 0.18 * scale),
        new THREE.Vector2(0.26 * scale, 0.24 * scale)
      ];
  const shellGeom = new THREE.LatheGeometry(pocketPts, 20);
  shellGeom.rotateX(Math.PI / 2);
  const shell = new THREE.Mesh(shellGeom, leatherMat);
  shell.scale.set(isCatcherMitt ? 1.08 : 0.94, isCatcherMitt ? 1.14 : 1.18, 0.95);
  grp.add(shell);

  // Sculpted thumb stall + pocket web
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 * scale, 0.22 * scale, 6, 10), leatherMat);
  thumb.position.set(-0.24 * scale, 0.04 * scale, 0.08 * scale);
  thumb.rotation.z = 0.45;
  thumb.rotation.x = 0.35;
  grp.add(thumb);

  const webLoop = new THREE.Mesh(new THREE.TorusGeometry(0.11 * scale, 0.032 * scale, 8, 16), laceMat);
  webLoop.position.set(-0.12 * scale, 0.14 * scale, 0.12 * scale);
  webLoop.rotation.y = 0.25;
  grp.add(webLoop);

  if (!isCatcherMitt) {
    for (let f = 0; f < 3; f++) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.056 * scale, 0.18 * scale, 5, 8), leatherMat);
      finger.position.set((0.02 + f * 0.095) * scale, 0.24 * scale, 0.05 * scale);
      finger.rotation.x = 0.36;
      finger.rotation.z = -0.1 * (f - 1);
      grp.add(finger);
    }
  } else {
    const padRim = new THREE.Mesh(new THREE.TorusGeometry(0.35 * scale, 0.065 * scale, 8, 22), laceMat);
    padRim.scale.set(1.04, 1.1, 0.72);
    padRim.position.set(0, 0, 0.16 * scale);
    grp.add(padRim);
  }
  return grp;
}

function buildNaturalPineOrOakGrove(positions, trunkMat, leafMat, isPine = true) {
  const grp = new THREE.Group();
  const count = positions.length;
  const trunkGeom = new THREE.CylinderGeometry(0.75, 1.35, 18, 10);
  trunkGeom.translate(0, 9, 0);
  const trunks = new THREE.InstancedMesh(trunkGeom, trunkMat, count);

  // Organic displaced multi-lobe canopy (never cone pyramids)
  const crownGeom = new THREE.IcosahedronGeometry(isPine ? 8.2 : 10.5, 2);
  const cPos = crownGeom.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i);
    const vy = cPos.getY(i);
    const vz = cPos.getZ(i);
    const bump = 1 + 0.18 * Math.sin(vx * 0.9 + vy * 0.7) * Math.cos(vz * 0.8);
    const taper = isPine ? clamp(1.18 - (vy / 10) * 0.42, 0.48, 1.25) : 1.0;
    cPos.setXYZ(i, vx * bump * taper, vy * (isPine ? 1.45 : 0.92) * bump, vz * bump * taper);
  }
  crownGeom.computeVertexNormals();
  const crowns = new THREE.InstancedMesh(crownGeom, leafMat, count * 2);

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const canopyPalette = isPine
    ? ['#143620', '#194227', '#1e4f2f', '#122f1c']
    : ['#1f4b28', '#26582f', '#2d6336', '#1b4022'];
  positions.forEach((p, idx) => {
    const s = 0.85 + ((idx * 37) % 30) / 100;
    dummy.position.set(p[0], 0, p[1]);
    dummy.rotation.set(0, idx * 1.1, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p[0], 17 * s, p[1]);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    crowns.setMatrixAt(idx * 2, dummy.matrix);

    dummy.position.set(p[0] + Math.sin(idx) * 2.2, 23 * s, p[1] + Math.cos(idx) * 2.2);
    dummy.scale.set(s * 0.78, s * 0.76, s * 0.78);
    dummy.updateMatrix();
    crowns.setMatrixAt(idx * 2 + 1, dummy.matrix);

    tint.set(canopyPalette[idx % canopyPalette.length]).convertSRGBToLinear();
    crowns.setColorAt(idx * 2, tint);
    tint.set(canopyPalette[(idx + 1) % canopyPalette.length]).convertSRGBToLinear();
    crowns.setColorAt(idx * 2 + 1, tint);
  });
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  grp.add(trunks, crowns);
  return grp;
}

function createSolidSteppedBowlParts(wallDistFn, dOff, dSpan, steps, y0, y1, yBase, startPhi, endPhi, slices, backConcourseDepth = 11, rearExtraH = 7) {
  const stepD = dSpan / steps;
  const stepH = (y1 - y0) / steps;
  const clampPhi = (p) => clamp(p, -0.785, 0.785);
  const baseDist = (phi) => (phi >= -0.785 && phi <= 0.785 ? wallDistFn(clampPhi(phi)) : wallDistFn(clampPhi(phi)));

  // 1. Seats/Bleacher Treads Geometry + Top Concourse Deck
  const sPos = [];
  const sUv = [];
  const sIdx = [];
  let vBase = 0;

  for (let s = 0; s < steps; s++) {
    const dIn = dOff + s * stepD;
    const dOut = dIn + stepD;
    const yStep = y0 + s * stepH;
    const v0 = s / steps;
    const v1 = (s + 1) / steps;

    for (let i = 0; i <= slices; i++) {
      const t = i / slices;
      const phi = startPhi + t * (endPhi - startPhi);
      const rIn = baseDist(phi) + dIn;
      const rOut = baseDist(phi) + dOut;
      sPos.push(Math.sin(phi) * rIn, yStep, -Math.cos(phi) * rIn);
      sUv.push(t, v0);
      sPos.push(Math.sin(phi) * rOut, yStep, -Math.cos(phi) * rOut);
      sUv.push(t, v1);
    }
    for (let i = 0; i < slices; i++) {
      const a = vBase + i * 2;
      const b = a + 2;
      sIdx.push(a, b, b + 1, a, b + 1, a + 1);
    }
    vBase += (slices + 1) * 2;
  }

  const seatsGeom = new THREE.BufferGeometry();
  seatsGeom.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  seatsGeom.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
  seatsGeom.setIndex(sIdx);
  seatsGeom.computeVertexNormals();

  // 2. Watertight Solid Structural Shell Geometry (Front fascia + Risers + Rear Concourse + Solid Exterior Back Wall + Soffit)
  const cPos = [];
  const cUv = [];
  const cIdx = [];
  let cBase = 0;

  const pushQuadRibbon = (r1Fn, y1Fn, r2Fn, y2Fn, uRepeat = 6) => {
    for (let i = 0; i <= slices; i++) {
      const t = i / slices;
      const phi = startPhi + t * (endPhi - startPhi);
      const r1 = r1Fn(phi);
      const r2 = r2Fn(phi);
      cPos.push(Math.sin(phi) * r1, y1Fn(phi), -Math.cos(phi) * r1);
      cUv.push(t * uRepeat, 0);
      cPos.push(Math.sin(phi) * r2, y2Fn(phi), -Math.cos(phi) * r2);
      cUv.push(t * uRepeat, 1);
    }
    for (let i = 0; i < slices; i++) {
      const a = cBase + i * 2;
      const b = a + 2;
      cIdx.push(a, b, b + 1, a, b + 1, a + 1);
    }
    cBase += (slices + 1) * 2;
  };

  // Front fascia from yBase up to y0 + 1.2 knee-wall lip
  pushQuadRibbon(
    (phi) => baseDist(phi) + dOff,
    () => yBase,
    (phi) => baseDist(phi) + dOff,
    () => y0 + 1.15,
    6
  );

  // Closed vertical risers between every seating row (zero air gaps!)
  for (let s = 1; s < steps; s++) {
    const dIn = dOff + s * stepD;
    const yPrev = y0 + (s - 1) * stepH;
    const yStep = y0 + s * stepH;
    pushQuadRibbon(
      (phi) => baseDist(phi) + dIn,
      () => yPrev,
      (phi) => baseDist(phi) + dIn,
      () => yStep,
      5
    );
  }

  // Rear upper concourse ledge & parapet wall
  const dDeckEnd = dOff + dSpan + backConcourseDepth;
  const yTopParapet = y1 + rearExtraH;
  pushQuadRibbon(
    (phi) => baseDist(phi) + dOff + dSpan,
    () => y1 - stepH,
    (phi) => baseDist(phi) + dDeckEnd,
    () => y1 - stepH,
    6
  );
  // Inner parapet wall at back of concourse
  pushQuadRibbon(
    (phi) => baseDist(phi) + dDeckEnd - 2,
    () => y1 - stepH,
    (phi) => baseDist(phi) + dDeckEnd - 2,
    () => yTopParapet,
    6
  );
  // Parapet top cap
  pushQuadRibbon(
    (phi) => baseDist(phi) + dDeckEnd - 2,
    () => yTopParapet,
    (phi) => baseDist(phi) + dDeckEnd,
    () => yTopParapet,
    6
  );
  // Solid exterior enclosing wall from yTopParapet down to yBase (grounds entire stadium cleanly!)
  pushQuadRibbon(
    (phi) => baseDist(phi) + dDeckEnd,
    () => yTopParapet,
    (phi) => baseDist(phi) + dDeckEnd,
    () => yBase,
    8
  );
  // Solid sloped underside soffit closing the bottom of upper decks
  pushQuadRibbon(
    (phi) => baseDist(phi) + dOff,
    () => yBase,
    (phi) => baseDist(phi) + dDeckEnd,
    () => yBase,
    6
  );

  const shellGeom = new THREE.BufferGeometry();
  shellGeom.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
  shellGeom.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
  shellGeom.setIndex(cIdx);
  shellGeom.computeVertexNormals();

  return { seatsGeom, shellGeom };
}

function buildSupportColumns(wallDistFn, dCenter, yBottom, yTopOrFn, startPhi, endPhi, count, rad, mat) {
  const isFn = typeof yTopOrFn === 'function';
  const baseH = isFn ? 1.0 : Math.max(2, yTopOrFn - yBottom);
  const geom = new THREE.CylinderGeometry(rad * 0.88, rad * 1.08, baseH, 12);
  geom.translate(0, isFn ? 0.5 : yBottom + baseH * 0.5, 0);
  const inst = new THREE.InstancedMesh(geom, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const phi = startPhi + t * (endPhi - startPhi);
    const phiC = clamp(phi, -0.785, 0.785);
    const r = wallDistFn(phiC) + dCenter;
    dummy.position.set(Math.sin(phi) * r, isFn ? yBottom : 0, -Math.cos(phi) * r);
    dummy.rotation.set(0, -phi, 0);
    if (isFn) {
      dummy.scale.set(1, Math.max(2, yTopOrFn(phiC) - yBottom), 1);
    } else {
      dummy.scale.set(1, 1, 1);
    }
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}

function buildOutfieldBerm(wallDistFn, dOff, depth, baseY, peakY, startPhi, endPhi, slices, grassMat, curbMat) {
  const grp = new THREE.Group();
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= slices; i++) {
    const t = i / slices;
    const phi = startPhi + t * (endPhi - startPhi);
    const d0 = wallDistFn(clamp(phi, -0.785, 0.785)) + dOff;
    const dMid = d0 + depth * 0.58;
    const dBack = d0 + depth;
    const dome = 0.78 + 0.22 * Math.sin(t * Math.PI);

    pos.push(Math.sin(phi) * d0, baseY, -Math.cos(phi) * d0);
    uv.push(t * 4, 0);
    pos.push(Math.sin(phi) * dMid, peakY * dome, -Math.cos(phi) * dMid);
    uv.push(t * 4, 0.6);
    pos.push(Math.sin(phi) * dBack, 0, -Math.cos(phi) * dBack);
    uv.push(t * 4, 1);
  }
  for (let i = 0; i < slices; i++) {
    const a = i * 3;
    const b = a + 3;
    idx.push(a, b, b + 1, a, b + 1, a + 1);
    idx.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const berm = new THREE.Mesh(g, grassMat);
  berm.receiveShadow = true;

  const curbGeom = createSweptWallGeometry(
    (phi) => wallDistFn(clamp(phi, -0.785, 0.785)) + dOff,
    () => baseY + 0.8,
    startPhi,
    endPhi,
    slices,
    1.8
  );
  const curb = new THREE.Mesh(curbGeom, curbMat);
  grp.add(berm, curb);
  return grp;
}

function buildAluminumBleacherSection(width, rows, steelMat, plankMat) {
  const grp = new THREE.Group();
  const rowDepth = 2.6;
  const rowRise = 1.45;
  const frameCount = Math.max(3, Math.round(width / 12));
  for (let f = 0; f < frameCount; f++) {
    const fx = -width * 0.45 + (f / (frameCount - 1)) * (width * 0.9);
    for (let r = 1; r < rows; r++) {
      const h = 1.4 + r * rowRise;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, h, 0.45), steelMat);
      post.position.set(fx, h * 0.5, r * rowDepth);
      grp.add(post);
    }
    const stringerLen = Math.hypot(rows * rowDepth, rows * rowRise);
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, stringerLen), steelMat);
    stringer.position.set(fx, (rows * rowRise) * 0.5 + 0.9, (rows * rowDepth) * 0.5);
    stringer.rotation.x = -Math.atan2(rowRise, rowDepth);
    grp.add(stringer);
  }
  for (let r = 0; r < rows; r++) {
    const ry = 1.4 + r * rowRise;
    const rz = r * rowDepth;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.35, 1.85), plankMat);
    plank.position.set(0, ry, rz);
    plank.castShadow = true;
    plank.receiveShadow = true;
    const footRest = new THREE.Mesh(new THREE.BoxGeometry(width, 0.2, 1.35), steelMat);
    footRest.position.set(0, ry - 0.55, rz - 0.7);
    grp.add(plank, footRest);
  }
  // Back top safety guardrail
  const topY = 1.4 + (rows - 1) * rowRise;
  const topZ = (rows - 1) * rowDepth + 0.95;
  const backRail = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, width, 8), steelMat);
  backRail.rotation.z = Math.PI / 2;
  backRail.position.set(0, topY + 3.2, topZ);
  grp.add(backRail);
  return grp;
}

function makeRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rad = Math.min(r, hw * 0.45, hh * 0.45);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

function makeSculptedLimbGeom(rTop, rBot, len) {
  // Smooth organic LatheGeometry limb profile (slight muscular calf/bicep swell + rounded joint caps)
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(rTop * 0.88, -len * 0.06),
    new THREE.Vector2(rTop * 1.08, -len * 0.28),
    new THREE.Vector2((rTop + rBot) * 0.52, -len * 0.58),
    new THREE.Vector2(rBot * 0.96, -len * 0.92),
    new THREE.Vector2(0.0, -len)
  ];
  return new THREE.LatheGeometry(pts, 18);
}

function makeSculptedTorsoGeom(height, chestR, waistR, hipR) {
  const h = height;
  const pts = [
    new THREE.Vector2(0.0, -h * 0.5),
    new THREE.Vector2(hipR * 0.85, -h * 0.46),
    new THREE.Vector2(hipR, -h * 0.34),
    new THREE.Vector2(waistR, -h * 0.06),
    new THREE.Vector2(chestR, h * 0.26),
    new THREE.Vector2(chestR * 0.92, h * 0.44),
    new THREE.Vector2(chestR * 0.32, h * 0.5),
    new THREE.Vector2(0.0, h * 0.5)
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function makeSculptedCleatMesh(mat, scale = 1.0) {
  const grp = new THREE.Group();
  const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.145 * scale, 0.36 * scale, 6, 12), mat);
  shoe.rotation.x = Math.PI / 2;
  shoe.scale.set(1.0, 1.0, 0.68);
  shoe.position.set(0, -1.33, 0.14 * scale);
  const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.135 * scale, 0.15 * scale, 0.16 * scale, 14), mat);
  ankleCollar.position.set(0, -1.24, 0.01);
  grp.add(shoe, ankleCollar);
  return grp;
}

function buildStadiumLightTowers(stSpec, towerAngles, concreteMat, steelMat) {
  const grp = new THREE.Group();
  const bulbMatEven = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const bulbMatOdd = new THREE.MeshBasicMaterial({ color: '#f8fafc' });

  // Soft radial bulb halo texture (zero hard circle edges against night sky)
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 64;
  haloCanvas.height = 64;
  const hctx = haloCanvas.getContext('2d');
  const hGrad = hctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  hGrad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  hGrad.addColorStop(0.35, 'rgba(224, 242, 254, 0.55)');
  hGrad.addColorStop(0.7, 'rgba(186, 230, 253, 0.14)');
  hGrad.addColorStop(1, 'rgba(186, 230, 253, 0.0)');
  hctx.fillStyle = hGrad;
  hctx.fillRect(0, 0, 64, 64);
  const haloTex = new THREE.CanvasTexture(haloCanvas);

  // Smooth vertical-fade volumetric beam texture so floodlight cones dissolve naturally into night air
  const beamCanvas = document.createElement('canvas');
  beamCanvas.width = 32;
  beamCanvas.height = 128;
  const bctx = beamCanvas.getContext('2d');
  const bGrad = bctx.createLinearGradient(0, 0, 0, 128);
  bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  bGrad.addColorStop(0.28, 'rgba(224, 242, 254, 0.36)');
  bGrad.addColorStop(0.68, 'rgba(186, 230, 253, 0.09)');
  bGrad.addColorStop(1, 'rgba(186, 230, 253, 0.0)');
  bctx.fillStyle = bGrad;
  bctx.fillRect(0, 0, 32, 128);
  const beamTex = new THREE.CanvasTexture(beamCanvas);

  const glowHaloMat = new THREE.MeshBasicMaterial({
    color: '#e0f2fe',
    map: haloTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  const beamMats = [];
  const headGroups = [];
  const frameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.46, metalness: 0.52 });

  const colsPerBank = 6;
  const rowsPerBank = 3;
  const bulbGeom = new THREE.SphereGeometry(0.95, 10, 8);
  const glowHaloGeom = new THREE.PlaneGeometry(4.6, 4.6);
  const dummy = new THREE.Object3D();

  // Tapered LatheGeometry architectural concrete-steel stanchion tower
  const towerProfile = [
    new THREE.Vector2(2.6, 0),
    new THREE.Vector2(2.3, 18),
    new THREE.Vector2(1.6, 68),
    new THREE.Vector2(1.05, 124),
    new THREE.Vector2(1.3, 127),
    new THREE.Vector2(0, 128)
  ];
  const poleGeom = new THREE.LatheGeometry(towerProfile, 16);
  const housingGeom = new THREE.ExtrudeGeometry(makeRoundedRectShape(24.5, 11.2, 2.2), {
    depth: 1.5,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.35,
    bevelSegments: 2
  });
  const coneGeom = new THREE.ConeGeometry(34, 165, 18, 1, true);
  coneGeom.translate(0, -82.5, 0);
  coneGeom.rotateX(-Math.PI / 2);

  towerAngles.forEach((phi, tIdx) => {
    const d = stSpec.wallDist(phi) + 86;
    const tx = Math.sin(phi) * d;
    const tz = -Math.cos(phi) * d;

    const pole = new THREE.Mesh(poleGeom, steelMat);
    pole.position.set(tx, 0, tz);
    grp.add(pole);

    const headGrp = new THREE.Group();
    headGrp.position.set(tx, 126, tz);
    headGrp.lookAt(0, 12, 0);

    const backing = new THREE.Mesh(housingGeom, frameMat);
    backing.position.set(0, 0, -1.6);
    headGrp.add(backing);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -6, -4.5),
      new THREE.Vector3(0, -3, -2.5),
      new THREE.Vector3(0, 0, -1.0)
    ]);
    headGrp.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 8, 0.72, 10, false), concreteMat));

    const bulbsEven = new THREE.InstancedMesh(bulbGeom, bulbMatEven, 9);
    const bulbsOdd = new THREE.InstancedMesh(bulbGeom, bulbMatOdd, 9);
    const halos = new THREE.InstancedMesh(glowHaloGeom, glowHaloMat, 18);
    let ei = 0;
    let oi = 0;
    let hi = 0;
    for (let r = 0; r < rowsPerBank; r++) {
      for (let c = 0; c < colsPerBank; c++) {
        dummy.position.set(-9.5 + c * 3.8, -3.0 + r * 3.0, 0.35);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        if ((r + c) % 2 === 0) bulbsEven.setMatrixAt(ei++, dummy.matrix);
        else bulbsOdd.setMatrixAt(oi++, dummy.matrix);
        dummy.position.z = 0.65;
        dummy.updateMatrix();
        halos.setMatrixAt(hi++, dummy.matrix);
      }
    }
    bulbsEven.instanceMatrix.needsUpdate = true;
    bulbsOdd.instanceMatrix.needsUpdate = true;
    halos.instanceMatrix.needsUpdate = true;
    bulbsEven.computeBoundingSphere();
    bulbsOdd.computeBoundingSphere();
    halos.computeBoundingSphere();
    headGrp.add(bulbsEven, bulbsOdd, halos);

    const beamMat = new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      map: beamTex,
      transparent: true,
      opacity: 0.035,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    beamMats.push(beamMat);
    const beamCone = new THREE.Mesh(coneGeom, beamMat);
    beamCone.position.set(0, 0, 1.5);
    headGrp.add(beamCone);

    grp.add(headGrp);
    headGroups.push({
      headGrp,
      idx: tIdx,
      baseRx: headGrp.rotation.x,
      baseRy: headGrp.rotation.y,
      baseRz: headGrp.rotation.z
    });
  });

  grp.userData.bulbMat = bulbMatEven;
  grp.userData.bulbMatEven = bulbMatEven;
  grp.userData.bulbMatOdd = bulbMatOdd;
  grp.userData.glowHaloMat = glowHaloMat;
  grp.userData.beamMats = beamMats;
  grp.userData.headGroups = headGroups;
  return grp;
}

/* =========================================================
   Sculpted 6.0-ft Pitcher + Smooth Lathe Torso & Capsule Limbs
   ========================================================= */
function makePlayerShadowDisc(radius = 0.95) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 22),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.36, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.035;
  return m;
}

function buildCompositePitcher(maxAniso, ballTex) {
  const root = new THREE.Group();
  root.position.set(0, 0.83, -60.5);
  root.add(makePlayerShadowDisc(1.2));

  const pantsMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.72 });
  const stirrupMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.62 });
  const stripeWhiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 });
  const jerseyTex = makeJerseyFrontTexture('#1e3a8a', '#ef4444', '24', maxAniso);
  const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.56 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.62 });
  const undershirtMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.68 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d99b72', roughness: 0.62 });
  const navyMat = new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.42, clearcoat: 0.35 });
  const gloveMat = new THREE.MeshPhysicalMaterial({ color: '#854d0e', roughness: 0.42, clearcoat: 0.4 });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.24, 6, 16), pantsMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(0.85, 0.65, 0.75);
  pelvis.position.set(0, 2.86, 0);
  bodyPivot.add(pelvis);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 8, 22), navyMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.84, 1);
  belt.position.set(0, 3.04, 0);
  const buckle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.78, roughness: 0.22 }));
  buckle.scale.set(1.2, 0.8, 0.45);
  buckle.position.set(0, 3.04, 0.42);
  bodyPivot.add(belt, buckle);

  // Smooth Contoured Anatomical Torso
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 3.06, 0);
  bodyPivot.add(torsoPivot);

  const torso = new THREE.Mesh(makeSculptedTorsoGeom(1.88, 0.68, 0.48, 0.53), jerseyMat);
  torso.position.set(0, 0.94, 0);
  torso.scale.set(1.05, 1.0, 0.8);
  torso.castShadow = true;
  torsoPivot.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 18), stirrupMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.85, 0);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.18, 6, 12), skinMat);
  neck.position.set(0, 1.98, 0);
  torsoPivot.add(collar, neck);

  // Sculpted Head + Fitted Curved Baseball Cap with Cambered Crescent Bill
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.28, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 18, 14), skinMat);
  head.scale.set(0.9, 1.06, 0.96);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.425, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), navyMat);
  cap.position.y = 0.07;
  const capBtn = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), stirrupMat);
  capBtn.position.set(0, 0.495, 0);
  const visor = new THREE.Mesh(makeCurvedCapVisorGeom(0.68, 0.48, 0.1), navyMat);
  visor.rotation.x = Math.PI / 2 - 0.12;
  visor.position.set(0, 0.13, 0.34);
  headGroup.add(head, cap, capBtn, visor);
  torsoPivot.add(headGroup);

  // Smooth Organic Legs (Lathe thigh/calf + double-striped stirrup sock + Capsule cleat)
  const thighGeom = makeSculptedLimbGeom(0.245, 0.185, 1.4);
  const calfGeom = makeSculptedLimbGeom(0.185, 0.13, 1.24);
  const sockGeom = makeSculptedLimbGeom(0.168, 0.134, 0.68);
  sockGeom.translate(0, -0.5, 0);

  const makeLeg = (xPos) => {
    const hip = new THREE.Group();
    hip.position.set(xPos, 2.86, 0);
    hip.add(new THREE.Mesh(thighGeom, pantsMat));
    const knee = new THREE.Group();
    knee.position.set(0, -1.36, 0);
    const calf = new THREE.Mesh(calfGeom, pantsMat);
    const stirrup = new THREE.Mesh(sockGeom, stirrupMat);
    const sockBand = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 6, 14), stripeWhiteMat);
    sockBand.rotation.x = Math.PI / 2;
    sockBand.position.set(0, -0.56, 0);
    const shoe = makeSculptedCleatMesh(navyMat, 1.0);
    knee.add(calf, stirrup, sockBand, shoe);
    hip.add(knee);
    return { hip, knee };
  };

  const rLeg = makeLeg(-0.3);
  const lLeg = makeLeg(0.3);
  root.add(rLeg.hip, lLeg.hip);

  // Smooth Articulated Arms
  const upperArmGeom = makeSculptedLimbGeom(0.175, 0.135, 0.92);
  const foreArmGeom = makeSculptedLimbGeom(0.13, 0.095, 0.94);

  const gloveArmPivot = new THREE.Group();
  gloveArmPivot.position.set(0.68, 1.7, 0);
  gloveArmPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), sleeveMat));
  gloveArmPivot.add(new THREE.Mesh(upperArmGeom, sleeveMat));
  const gloveElbowPivot = new THREE.Group();
  gloveElbowPivot.position.set(0, -0.88, 0);
  gloveElbowPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), undershirtMat));
  gloveElbowPivot.add(new THREE.Mesh(foreArmGeom, undershirtMat));
  const gloveShell = makeSculptedGloveMesh(gloveMat, new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.65 }), 0.92, false);
  gloveShell.position.set(0, -1.04, 0.12);
  gloveShell.rotation.x = -Math.PI * 0.28;
  gloveElbowPivot.add(gloveShell);
  gloveArmPivot.add(gloveElbowPivot);
  torsoPivot.add(gloveArmPivot);

  const throwArmPivot = new THREE.Group();
  throwArmPivot.position.set(-0.68, 1.7, 0);
  throwArmPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), sleeveMat));
  throwArmPivot.add(new THREE.Mesh(upperArmGeom, sleeveMat));
  const throwElbowPivot = new THREE.Group();
  throwElbowPivot.position.set(0, -0.88, 0);
  throwElbowPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), undershirtMat));
  throwElbowPivot.add(new THREE.Mesh(foreArmGeom, undershirtMat));
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), skinMat);
  hand.position.set(0, -0.96, 0);
  const handBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 12),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.4 })
  );
  handBall.position.set(0, -1.06, 0.14);
  throwElbowPivot.add(hand, handBall);
  throwArmPivot.add(throwElbowPivot);
  torsoPivot.add(throwArmPivot);

  return {
    root,
    torsoPivot,
    leftLegPivot: lLeg.hip,
    leftKneePivot: lLeg.knee,
    rightLegPivot: rLeg.hip,
    rightKneePivot: rLeg.knee,
    gloveArmPivot,
    gloveElbowPivot,
    throwArmPivot,
    throwElbowPivot,
    handBall
  };
}

/* =========================================================
   Sculpted 6.0-ft RH Batter + Contoured C-Flap Helmet & Tapered Anatomy
   ========================================================= */
function buildCompositeBatter(maxAniso) {
  const root = new THREE.Group();
  root.position.set(-2.95, 0.05, 0.25);
  root.add(makePlayerShadowDisc(1.2));

  const pantsMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.72 });
  const stirrupMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.6 });
  const jerseyTex = makeJerseyFrontTexture('#0f172a', '#38bdf8', '17', maxAniso);
  const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.54 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.58 });
  const helmetMat = new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.16, metalness: 0.25, clearcoat: 0.92 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d99b72', roughness: 0.64 });
  const gloveMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.38, clearcoat: 0.25 });
  const wristStrapMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.45 });
  const cleatMat = new THREE.MeshPhysicalMaterial({ color: '#090d14', roughness: 0.38, clearcoat: 0.35 });

  const thighGeom = makeSculptedLimbGeom(0.235, 0.18, 1.38);
  const calfGeom = makeSculptedLimbGeom(0.18, 0.128, 1.24);
  const sockGeom = makeSculptedLimbGeom(0.165, 0.132, 0.66);
  sockGeom.translate(0, -0.5, 0);

  const makeBatterLeg = (zOffset, tiltZ) => {
    const hip = new THREE.Group();
    hip.position.set(0.02, 2.8, zOffset);
    hip.rotation.z = tiltZ;
    hip.add(new THREE.Mesh(thighGeom, pantsMat));
    const knee = new THREE.Group();
    knee.position.set(0, -1.34, 0);
    const shoe = makeSculptedCleatMesh(cleatMat, 1.0);
    shoe.rotation.y = Math.PI / 2;
    const sockBand = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.02, 6, 14), wristStrapMat);
    sockBand.rotation.x = Math.PI / 2;
    sockBand.position.set(0, -0.55, 0);
    knee.add(
      new THREE.Mesh(calfGeom, pantsMat),
      new THREE.Mesh(sockGeom, stirrupMat),
      sockBand,
      shoe
    );
    hip.add(knee);
    return { hip, knee };
  };

  const backLeg = makeBatterLeg(0.56, -0.06);
  const strideLeg = makeBatterLeg(-0.56, 0.06);
  root.add(backLeg.hip, strideLeg.hip);

  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 2.82, 0);
  const pelvisMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.41, 0.28, 6, 16), pantsMat);
  pelvisMesh.rotation.x = Math.PI / 2;
  pelvisMesh.scale.set(0.84, 1.0, 0.72);
  pelvisGroup.add(pelvisMesh);
  root.add(pelvisGroup);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 2.88, 0);
  root.add(torsoPivot);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 8, 22), cleatMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(0.84, 1.05, 1);
  belt.position.set(0, 0.06, 0);
  torsoPivot.add(belt);

  const torso = new THREE.Mesh(makeSculptedTorsoGeom(1.86, 0.64, 0.46, 0.51), jerseyMat);
  torso.position.set(0, 1.02, 0);
  torso.rotation.y = Math.PI * 0.5;
  torso.scale.set(0.84, 1.0, 1.05);
  torso.castShadow = true;
  torsoPivot.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.036, 8, 18), wristStrapMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0.06, 1.9, 0);
  const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), sleeveMat);
  shoulderL.position.set(0.18, 1.76, 0.52);
  const shoulderR = shoulderL.clone();
  shoulderR.position.z = -0.52;
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.16, 6, 12), skinMat);
  neck.position.set(0.06, 2.02, 0);
  torsoPivot.add(collar, shoulderL, shoulderR, neck);

  // Smooth Contoured C-Flap Batting Helmet + Curved Crescent Visor + Metallic Ridge Trim
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 18, 14), skinMat);
  head.position.set(0.1, 2.34, 0);
  head.scale.set(0.95, 1.05, 0.92);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.445, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), helmetMat);
  helmet.position.set(0.1, 2.4, 0);

  const earFlap = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10, 0, Math.PI, 0, Math.PI * 0.7), helmetMat);
  earFlap.scale.set(1.0, 1.15, 0.45);
  earFlap.position.set(0.12, 2.24, -0.4);
  const cFlap = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 14, Math.PI * 0.68), helmetMat);
  cFlap.position.set(0.27, 2.18, -0.34);
  cFlap.rotation.set(0.18, -0.38, -0.3);

  const visor = new THREE.Mesh(makeCurvedCapVisorGeom(0.66, 0.44, 0.08), helmetMat);
  visor.rotation.x = Math.PI / 2 - 0.1;
  visor.rotation.z = -Math.PI * 0.5 + 0.4;
  visor.position.set(0.32, 2.44, -0.18);
  torsoPivot.add(head, helmet, earFlap, cFlap, visor);

  const upperArmGeom = makeSculptedLimbGeom(0.145, 0.115, 0.86);
  const foreArmGeom = makeSculptedLimbGeom(0.115, 0.085, 0.82);

  const topArm = new THREE.Group();
  topArm.position.set(0.22, 1.76, 0.5);
  const topUpper = new THREE.Mesh(upperArmGeom, sleeveMat);
  const topElbow = new THREE.Group();
  topElbow.position.set(0, -0.84, 0);
  const topFore = new THREE.Mesh(foreArmGeom, skinMat);
  const topWrist = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.095, 0.16, 10), wristStrapMat);
  topWrist.position.set(0, -0.76, 0);
  topElbow.add(topFore, topWrist);
  topArm.add(topUpper, topElbow);

  const bottomArm = new THREE.Group();
  bottomArm.position.set(0.28, 1.72, -0.46);
  const botUpper = new THREE.Mesh(upperArmGeom, sleeveMat);
  const botElbow = new THREE.Group();
  botElbow.position.set(0, -0.84, 0);
  const botFore = new THREE.Mesh(foreArmGeom, skinMat);
  const botWrist = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.095, 0.16, 10), wristStrapMat);
  botWrist.position.set(0, -0.76, 0);
  botElbow.add(botFore, botWrist);
  bottomArm.add(botUpper, botElbow);

  const handsGroup = new THREE.Group();
  handsGroup.position.set(0.62, 1.32, 0.12);
  const topHand = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), gloveMat);
  topHand.scale.set(1.0, 1.15, 0.92);
  topHand.position.set(0, 0.11, 0);
  const botHand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), gloveMat);
  botHand.scale.set(1.0, 1.15, 0.92);
  botHand.position.set(0, -0.11, 0);
  handsGroup.add(topHand, botHand);
  torsoPivot.add(topArm, bottomArm, handsGroup);

  return {
    root,
    pelvisGroup,
    backLeg,
    strideLeg,
    strideLegPivot: strideLeg.hip,
    strideKneePivot: strideLeg.knee,
    backKneePivot: backLeg.knee,
    torsoPivot,
    torso,
    shoulderL,
    shoulderR,
    neck,
    head,
    helmet,
    earFlap,
    cFlap,
    visor,
    handsGroup,
    topArm,
    topElbow,
    bottomArm,
    botElbow
  };
}

/* =========================================================
   Sculpted 3D Catcher (Connected Catching Arm, Knee-Savers & Mask) + Umpire WITH ARMS
   ========================================================= */
function buildCatcherAndUmpire() {
  const grp = new THREE.Group();
  const gearMat = new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.24, metalness: 0.26, clearcoat: 0.85 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.46 });
  const ribAccentMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.36 });
  const jerseyMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.62 });
  const pantMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d99b72', roughness: 0.62 });
  const umpShirtMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.62 });
  const umpPantMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72 });
  const mittMat = new THREE.MeshPhysicalMaterial({ color: '#854d0e', roughness: 0.42, clearcoat: 0.38 });
  const maskMetalMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 });

  // 1. Anatomically Proportioned Squatting Catcher (Feet flat in catcher's box, connected glove arm + mitt!)
  const catcher = new THREE.Group();
  catcher.position.set(0.0, 0, 4.55);
  catcher.add(makePlayerShadowDisc(1.25));

  // Pelvis sits back in deep squat
  const cPelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.3, 6, 14), pantMat);
  cPelvis.rotation.z = Math.PI / 2;
  cPelvis.position.set(0, 1.32, 0.28);
  catcher.add(cPelvis);

  // Flexed Legs + Contoured Shin Guards + Knee Savers + Cleats
  [-0.56, 0.56].forEach((sx) => {
    const thigh = new THREE.Mesh(makeSculptedLimbGeom(0.24, 0.19, 1.18), pantMat);
    thigh.position.set(sx * 0.72, 1.38, 0.28);
    thigh.rotation.x = 1.16;
    thigh.rotation.z = sx > 0 ? -0.18 : 0.18;

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), ribAccentMat);
    kneeCap.position.set(sx, 1.02, -0.72);

    const shinGuard = new THREE.Mesh(makeSculptedLimbGeom(0.2, 0.145, 1.14), padMat);
    shinGuard.position.set(sx, 1.04, -0.72);
    shinGuard.rotation.x = -0.16;

    const kneeSaver = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.3, 5, 10), gearMat);
    kneeSaver.position.set(sx, 0.62, -0.34);
    kneeSaver.rotation.x = 0.72;

    const cleat = makeSculptedCleatMesh(gearMat, 0.96);
    cleat.position.set(sx, 1.24, -0.54);
    cleat.rotation.y = sx > 0 ? -0.22 : 0.22;

    catcher.add(thigh, kneeCap, shinGuard, kneeSaver, cleat);
  });

  // Forward-leaning Catcher Torso & Ribbed Chest Protector + Shoulder Straps & Buckles
  const cTorso = new THREE.Group();
  cTorso.position.set(0, 1.4, 0.2);
  cTorso.rotation.x = 0.28; // natural forward athletic lean toward home plate
  catcher.add(cTorso);

  const cJersey = new THREE.Mesh(makeSculptedTorsoGeom(1.72, 0.58, 0.46, 0.49), jerseyMat);
  cJersey.position.set(0, 0.88, 0);
  cJersey.scale.set(1.06, 1.0, 0.84);
  const cBib = new THREE.Mesh(makeSculptedTorsoGeom(1.36, 0.5, 0.42, 0.4), padMat);
  cBib.position.set(0, 0.84, -0.22);
  cBib.scale.set(1.02, 1.0, 0.58);
  cTorso.add(cJersey, cBib);

  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.52 - r * 0.05, 6, 10), ribAccentMat);
    rib.rotation.z = Math.PI / 2;
    rib.position.set(0, 1.16 - r * 0.24, -0.49 + r * 0.02);
    cTorso.add(rib);
  }
  [-0.58, 0.58].forEach((sx) => {
    const shCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), ribAccentMat);
    shCap.scale.set(1.1, 0.75, 1.0);
    shCap.position.set(sx, 1.56, -0.04);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.05), maskMetalMat);
    buckle.position.set(sx * 0.55, 1.38, -0.42);
    cTorso.add(shCap, buckle);
  });

  // Neck + Hockey-Style Catcher Helmet + Wire Mask + Dangling Throat Guard
  const cNeck = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.16, 6, 10), skinMat);
  cNeck.position.set(0, 1.78, 0);
  const cHelmet = new THREE.Mesh(new THREE.SphereGeometry(0.41, 20, 16), gearMat);
  cHelmet.scale.set(0.95, 1.05, 1.12);
  cHelmet.position.set(0, 2.04, 0.02);
  const cBackSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.24, 16, 1, false, Math.PI * 0.65, Math.PI * 0.7), gearMat);
  cBackSkirt.position.set(0, 1.78, 0.16);

  const cMaskFrame = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.026, 8, 18), maskMetalMat);
  cMaskFrame.position.set(0, 2.0, -0.4);
  const cBarV = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.36, 4, 8), maskMetalMat);
  cBarV.position.set(0, 2.0, -0.44);
  const cBarH1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.36, 4, 8), maskMetalMat);
  cBarH1.rotation.z = Math.PI / 2;
  cBarH1.position.set(0, 2.05, -0.44);
  const cBarH2 = cBarH1.clone();
  cBarH2.position.y = 1.94;
  const cThroat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.06), gearMat);
  cThroat.position.set(0, 1.66, -0.39);
  cThroat.rotation.x = 0.2;
  cTorso.add(cNeck, cHelmet, cBackSkirt, cMaskFrame, cBarV, cBarH1, cBarH2, cThroat);

  // Connected Catcher Left Glove Arm (Shoulder -> Forearm -> Catcher's Mitt)
  const upperArmG = makeSculptedLimbGeom(0.16, 0.125, 0.84);
  const foreArmG = makeSculptedLimbGeom(0.12, 0.09, 0.82);

  const catcherArmPivot = new THREE.Group();
  catcherArmPivot.position.set(0.62, 1.5, -0.05);
  catcherArmPivot.add(new THREE.Mesh(upperArmG, jerseyMat));
  const catcherElbowPivot = new THREE.Group();
  catcherElbowPivot.position.set(0, -0.82, 0);
  catcherElbowPivot.add(new THREE.Mesh(foreArmG, skinMat));

  const mitt = makeSculptedGloveMesh(mittMat, new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.65 }), 1.08, true);
  mitt.position.set(0, -0.86, -0.06);
  catcherElbowPivot.add(mitt);
  catcherArmPivot.add(catcherElbowPivot);
  cTorso.add(catcherArmPivot);

  // Right Throwing Arm safely tucked behind catcher's right hip/thigh
  const catcherThrowArm = new THREE.Group();
  catcherThrowArm.position.set(-0.62, 1.5, -0.02);
  catcherThrowArm.rotation.set(-0.22, 0, -0.25);
  catcherThrowArm.add(new THREE.Mesh(upperArmG, jerseyMat));
  const cThrowElb = new THREE.Group();
  cThrowElb.position.set(0, -0.82, 0);
  cThrowElb.rotation.set(-1.35, -0.3, 0);
  cThrowElb.add(new THREE.Mesh(foreArmG, skinMat));
  const cHand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skinMat);
  cHand.position.set(0, -0.84, 0);
  cThrowElb.add(cHand);
  catcherThrowArm.add(cThrowElb);
  cTorso.add(catcherThrowArm);

  grp.add(catcher);

  // 2. Sculpted Home Plate Umpire WITH FULL ARTICULATED ARMS & Animated Strike/Ball Calls
  const ump = new THREE.Group();
  ump.position.set(-0.85, 0, 7.35);
  ump.add(makePlayerShadowDisc(1.15));

  const uThighG = makeSculptedLimbGeom(0.22, 0.17, 1.28);
  const uShinG = makeSculptedLimbGeom(0.17, 0.13, 1.2);
  [-0.36, 0.36].forEach((sx) => {
    const uThigh = new THREE.Mesh(uThighG, umpPantMat);
    uThigh.position.set(sx, 2.48, 0);
    uThigh.rotation.x = 0.25;
    const uShin = new THREE.Mesh(uShinG, umpPantMat);
    uShin.position.set(sx, 1.24, -0.28);
    uShin.rotation.x = -0.12;
    const uShoe = makeSculptedCleatMesh(gearMat, 1.0);
    uShoe.position.set(sx, 1.32, -0.14);
    ump.add(uThigh, uShin, uShoe);
  });

  const umpTorso = new THREE.Group();
  umpTorso.position.set(0, 2.45, 0.04);
  umpTorso.rotation.x = 0.16;
  ump.add(umpTorso);

  const uShirt = new THREE.Mesh(makeSculptedTorsoGeom(1.86, 0.64, 0.52, 0.56), umpShirtMat);
  uShirt.position.set(0, 0.96, 0);
  uShirt.scale.set(1.06, 1.0, 0.88);
  const uProtector = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeRoundedRectShape(0.88, 0.94, 0.16), {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2
    }),
    gearMat
  );
  uProtector.position.set(0, 1.1, -0.44);
  const uBallBag = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeRoundedRectShape(0.36, 0.4, 0.08), { depth: 0.12, bevelEnabled: false }),
    gearMat
  );
  uBallBag.rotation.y = Math.PI / 2;
  uBallBag.position.set(-0.56, 0.28, 0);
  const uNeck = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.16, 6, 10), skinMat);
  uNeck.position.set(0, 1.92, 0);
  const uHead = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), skinMat);
  uHead.position.set(0, 2.24, 0);
  const uCap = new THREE.Mesh(new THREE.SphereGeometry(0.41, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), gearMat);
  uCap.position.set(0, 2.31, 0);
  const uMask = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 18), maskMetalMat);
  uMask.position.set(0, 2.18, -0.38);
  const uMaskBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.34, 4, 8), maskMetalMat);
  uMaskBar.rotation.z = Math.PI / 2;
  uMaskBar.position.set(0, 2.18, -0.4);
  umpTorso.add(uShirt, uProtector, uBallBag, uNeck, uHead, uCap, uMask, uMaskBar);

  // Full Articulated Umpire Arms (Left & Right shoulders -> biceps -> elbows -> forearms -> fists)
  const makeUmpArm = (sx) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.68, 1.66, 0);
    shoulder.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), umpShirtMat));
    shoulder.add(new THREE.Mesh(upperArmG, umpShirtMat));
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.82, 0);
    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), skinMat));
    elbow.add(new THREE.Mesh(foreArmG, skinMat));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), skinMat);
    hand.position.set(0, -0.86, 0);
    elbow.add(hand);
    shoulder.add(elbow);
    umpTorso.add(shoulder);
    return { shoulder, elbow };
  };
  const umpArmL = makeUmpArm(1);
  const umpArmR = makeUmpArm(-1);

  grp.add(ump);

  return {
    grp,
    catcher,
    cTorso,
    catcherArmPivot,
    catcherElbowPivot,
    mitt,
    ump,
    umpTorso,
    umpArmL,
    umpArmR
  };
}

function buildPitchingMachine() {
  const grp = new THREE.Group();
  grp.position.set(0, 0.83, -55.0);
  grp.visible = false;

  const blueMetal = new THREE.MeshStandardMaterial({ color: '#0369a1', metalness: 0.52, roughness: 0.35 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.78, roughness: 0.28 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.82 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.62 });
  const netMat = new THREE.MeshBasicMaterial({ color: '#94a3b8', wireframe: true, transparent: true, opacity: 0.45 });

  // Tripod Legs on Mound Slope
  [
    [0, -1.6],
    [-1.4, 1.15],
    [1.4, 1.15]
  ].forEach(([lx, lz]) => {
    const legCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(lx, 0, lz), new THREE.Vector3(0, 2.75, 0)]);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 4, 0.085, 8, false), steelMat));
  });

  // Upright Steel Column & Yoke Head
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 12), steelMat);
  mast.position.set(0, 3.1, 0);
  const headPlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.2, 0.55), blueMetal);
  headPlate.position.set(0, 3.65, 0);
  grp.add(mast, headPlate);

  // Dual High-Speed Spinning Rubber Flywheels (Top & Bottom)
  const makeWheel = (yPos) => {
    const w = new THREE.Group();
    w.position.set(0, yPos, 0.12);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 20), wheelMat);
    hub.rotation.z = Math.PI / 2;
    const tread = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 10, 24), tireMat);
    tread.rotation.y = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.72, 0.14), steelMat);
    w.add(hub, tread, spoke);
    return w;
  };
  const wheelTop = makeWheel(4.28);
  const wheelBot = makeWheel(3.15);
  grp.add(wheelTop, wheelBot);

  // Stainless Ball-Feed Chute pointing toward Home Plate (+Z)
  const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.65, 14, 1, true), steelMat);
  chute.rotation.x = Math.PI * 0.46;
  chute.position.set(0, 3.62, -0.68);
  grp.add(chute);

  // Protective Pro L-Screen offset to the left side
  const lScreen = new THREE.Group();
  lScreen.position.set(-2.5, 0, 2.8);
  const lPost1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 6.8, 8), steelMat);
  lPost1.position.set(-1.5, 3.4, 0);
  const lPost2 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 4.0, 8), steelMat);
  lPost2.position.set(1.5, 2.0, 0);
  const lMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 5.2), netMat);
  lMesh.position.set(0, 3.4, 0);
  lScreen.add(lPost1, lPost2, lMesh);
  grp.add(lScreen);

  return { grp, wheelTop, wheelBot };
}

function buildFieldDefenders() {
  // 7 Sculpted Articulated Field Defenders (1B, 2B, SS, 3B, LF, CF, RF) using Lathe limbs & curved caps
  const grp = new THREE.Group();
  const jerseyMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.54 });
  const stirrupMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.62 });
  const sockBandMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.7 });
  const beltMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d99b72', roughness: 0.62 });
  const capMat = new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.4, clearcoat: 0.32 });
  const gloveMat = new THREE.MeshPhysicalMaterial({ color: '#854d0e', roughness: 0.42, clearcoat: 0.38 });
  const laceMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.52 });

  const thighGeom = makeSculptedLimbGeom(0.24, 0.17, 1.38);
  const shinGeom = makeSculptedLimbGeom(0.17, 0.125, 1.32);
  const sockGeom = makeSculptedLimbGeom(0.155, 0.126, 0.64);
  sockGeom.translate(0, -0.5, 0);
  const upperArmGeom = makeSculptedLimbGeom(0.17, 0.13, 0.88);
  const foreArmGeom = makeSculptedLimbGeom(0.13, 0.095, 0.84);
  const torsoGeom = makeSculptedTorsoGeom(1.9, 0.62, 0.49, 0.54);
  const pelvisGeom = new THREE.CapsuleGeometry(0.42, 0.26, 6, 14);
  const headGeom = new THREE.SphereGeometry(0.36, 16, 12);
  const capCrownGeom = new THREE.SphereGeometry(0.39, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const capVisorGeom = makeCurvedCapVisorGeom(0.62, 0.42, 0.08);
  const handGeom = new THREE.SphereGeometry(0.13, 10, 8);

  const slots = [
    { id: '1B', x: 74, z: -92, speed: 23.0, accel: 18.0, react: 0.24, baseYaw: 0.36, phase: 0.2 },
    { id: '2B', x: 34, z: -146, speed: 24.8, accel: 18.0, react: 0.26, baseYaw: 0.18, phase: 1.1 },
    { id: 'SS', x: -34, z: -146, speed: 25.6, accel: 18.0, react: 0.26, baseYaw: -0.18, phase: 2.0 },
    { id: '3B', x: -74, z: -92, speed: 23.5, accel: 18.0, react: 0.24, baseYaw: -0.36, phase: 2.9 },
    { id: 'LF', x: -146, z: -248, speed: 26.2, accel: 18.0, react: 0.36, baseYaw: -0.46, phase: 3.7 },
    { id: 'CF', x: 0, z: -304, speed: 27.4, accel: 18.0, react: 0.36, baseYaw: 0.0, phase: 4.5 },
    { id: 'RF', x: 146, z: -248, speed: 26.2, accel: 18.0, react: 0.36, baseYaw: 0.46, phase: 5.3 }
  ];

  const lockRingGeom = new THREE.RingGeometry(2.0, 2.75, 24);
  const defenders = [];
  for (const s of slots) {
    const root = new THREE.Group();
    root.position.set(s.x, 0, s.z);
    root.rotation.y = s.baseYaw;
    root.add(makePlayerShadowDisc(1.2));

    const lockRing = new THREE.Mesh(
      lockRingGeom,
      new THREE.MeshBasicMaterial({ color: '#00e5ff', side: THREE.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false })
    );
    lockRing.rotation.x = -Math.PI / 2;
    lockRing.position.set(0, 0.09, 0);
    lockRing.visible = false;
    root.add(lockRing);

    const makeDefLeg = (lx) => {
      const hip = new THREE.Group();
      hip.position.set(lx, 2.66, 0);
      hip.rotation.set(0.3, 0, lx < 0 ? 0.06 : -0.06);
      hip.add(new THREE.Mesh(thighGeom, pantsMat));
      const knee = new THREE.Group();
      knee.position.set(0, -1.34, 0);
      knee.rotation.set(-0.28, 0, 0);
      const shin = new THREE.Mesh(shinGeom, pantsMat);
      const sock = new THREE.Mesh(sockGeom, stirrupMat);
      const sockBand = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 6, 12), sockBandMat);
      sockBand.rotation.x = Math.PI / 2;
      sockBand.position.set(0, -0.54, 0);
      const cleat = makeSculptedCleatMesh(beltMat, 1.0);
      knee.add(shin, sock, sockBand, cleat);
      hip.add(knee);
      root.add(hip);
      return { hip, knee };
    };
    const lLeg = makeDefLeg(0.34);
    const rLeg = makeDefLeg(-0.34);

    const pelvis = new THREE.Mesh(pelvisGeom, pantsMat);
    pelvis.rotation.z = Math.PI / 2;
    pelvis.scale.set(0.84, 0.66, 0.78);
    pelvis.position.set(0, 2.68, 0);
    const dBelt = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 6, 18), beltMat);
    dBelt.rotation.x = Math.PI / 2;
    dBelt.scale.set(1.04, 0.82, 1);
    dBelt.position.set(0, 2.86, 0);
    root.add(pelvis, dBelt);

    const upper = new THREE.Group();
    upper.position.set(0, 2.7, 0);
    upper.rotation.x = 0.26;
    root.add(upper);

    const torso = new THREE.Mesh(torsoGeom, jerseyMat);
    torso.position.set(0, 0.94, 0);
    torso.scale.set(1.06, 1.0, 0.84);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.036, 6, 14), stirrupMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.84, 0.04);
    const neck = new THREE.Mesh(headGeom, skinMat);
    neck.scale.set(0.42, 0.55, 0.42);
    neck.position.set(0, 1.9, 0.04);
    const head = new THREE.Mesh(headGeom, skinMat);
    head.position.set(0, 2.22, 0.06);
    const cap = new THREE.Mesh(capCrownGeom, capMat);
    cap.position.set(0, 2.28, 0.06);
    const visor = new THREE.Mesh(capVisorGeom, capMat);
    visor.rotation.x = Math.PI * 0.5 + 0.08;
    visor.position.set(0, 2.34, 0.28);
    upper.add(collar);

    // Glove arm (+X left side facing plate) & throwing arm (-X right side)
    const gloveArm = new THREE.Group();
    gloveArm.position.set(0.64, 1.62, 0.04);
    gloveArm.rotation.set(0.68, 0, -0.18);
    gloveArm.add(new THREE.Mesh(upperArmGeom, jerseyMat));
    const gFore = new THREE.Group();
    gFore.position.set(0, -0.82, 0);
    gFore.rotation.set(0.56, 0, 0.14);
    gFore.add(new THREE.Mesh(foreArmGeom, skinMat));
    const glove = makeSculptedGloveMesh(gloveMat, laceMat, 0.95, false);
    glove.position.set(0, -0.82, 0.12);
    glove.rotation.set(0.6, 0.3, 0);
    gFore.add(glove);
    gloveArm.add(gFore);

    const throwArm = new THREE.Group();
    throwArm.position.set(-0.64, 1.62, 0.04);
    throwArm.rotation.set(0.62, 0, 0.18);
    throwArm.add(new THREE.Mesh(upperArmGeom, jerseyMat));
    const tFore = new THREE.Group();
    tFore.position.set(0, -0.82, 0);
    tFore.rotation.set(0.55, 0, -0.14);
    tFore.add(new THREE.Mesh(foreArmGeom, skinMat));
    const hand = new THREE.Mesh(handGeom, skinMat);
    hand.position.set(0, -0.82, 0);
    tFore.add(hand);
    throwArm.add(tFore);

    upper.add(torso, neck, head, cap, visor, gloveArm, throwArm);
    grp.add(root);
    defenders.push({
      id: s.id,
      root,
      upper,
      lockRing,
      lHip: lLeg.hip,
      lKnee: lLeg.knee,
      rHip: rLeg.hip,
      rKnee: rLeg.knee,
      gloveArm,
      gFore,
      throwArm,
      tFore,
      baseX: s.x,
      baseZ: s.z,
      runSpeed: s.speed,
      runAccel: s.accel,
      react: s.react,
      runSpeedNow: 0,
      baseYaw: s.baseYaw,
      phase: s.phase,
      stridePhase: 0,
      curYaw: s.baseYaw
    });
  }

  return { grp, defenders };
}

function buildBaserunner(maxAniso) {
  const root = new THREE.Group();
  root.add(makePlayerShadowDisc(1.15));
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.72 });
  const stirrupMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.6 });
  const jerseyMat = new THREE.MeshStandardMaterial({ map: makeJerseyFrontTexture('#0f172a', '#38bdf8', '17', maxAniso), roughness: 0.54 });
  const helmetMat = new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.16, metalness: 0.25, clearcoat: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d99b72', roughness: 0.64 });
  const cleatMat = new THREE.MeshPhysicalMaterial({ color: '#090d14', roughness: 0.38, clearcoat: 0.35 });

  const thighG = makeSculptedLimbGeom(0.23, 0.17, 1.36);
  const shinG = makeSculptedLimbGeom(0.17, 0.125, 1.26);
  const armG = makeSculptedLimbGeom(0.15, 0.11, 0.86);
  const foreG = makeSculptedLimbGeom(0.115, 0.085, 0.8);

  const makeRunnerLeg = (lx) => {
    const hip = new THREE.Group();
    hip.position.set(lx, 2.66, 0);
    hip.add(new THREE.Mesh(thighG, pantsMat));
    const knee = new THREE.Group();
    knee.position.set(0, -1.32, 0);
    knee.add(new THREE.Mesh(shinG, pantsMat), makeSculptedCleatMesh(cleatMat, 0.98));
    hip.add(knee);
    root.add(hip);
    return { hip, knee };
  };
  const lLeg = makeRunnerLeg(0.32);
  const rLeg = makeRunnerLeg(-0.32);

  const upper = new THREE.Group();
  upper.position.set(0, 2.7, 0);
  root.add(upper);
  const torso = new THREE.Mesh(makeSculptedTorsoGeom(1.86, 0.62, 0.46, 0.51), jerseyMat);
  torso.position.set(0, 0.94, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), skinMat);
  head.position.set(0, 2.22, 0.04);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.41, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), helmetMat);
  helmet.position.set(0, 2.28, 0.04);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.036, 6, 12), stirrupMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.84, 0.04);

  const makeRunnerArm = (ax) => {
    const sh = new THREE.Group();
    sh.position.set(ax, 1.64, 0);
    sh.add(new THREE.Mesh(armG, jerseyMat));
    const el = new THREE.Group();
    el.position.set(0, -0.82, 0);
    el.rotation.x = -0.95;
    el.add(new THREE.Mesh(foreG, skinMat));
    sh.add(el);
    upper.add(sh);
    return sh;
  };
  const lArm = makeRunnerArm(0.62);
  const rArm = makeRunnerArm(-0.62);
  upper.add(torso, head, helmet, collar);
  root.visible = false;

  return { root, upper, lHip: lLeg.hip, lKnee: lLeg.knee, rHip: rLeg.hip, rKnee: rLeg.knee, lArm, rArm, stridePhase: 0 };
}

/* =========================================================
   Main Exported Factory: createStadium3DEngine
   ========================================================= */
export function createStadium3DEngine(canvas, batSpecs, stadiumSpecs) {
  let isSoftwareGl = false;
  try {
    const probeCanvas = document.createElement('canvas');
    const probeGl =
      probeCanvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
      probeCanvas.getContext('webgl', { powerPreference: 'high-performance' });
    if (probeGl) {
      isSoftwareGl = detectSoftwareWebGL(probeGl);
      const loseExt = probeGl.getExtension('WEBGL_lose_context');
      if (loseExt) loseExt.loseContext();
    }
  } catch {
    isSoftwareGl = false;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance'
    });
  } catch {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'default'
    });
  }

  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
    },
    false
  );

  renderer.setPixelRatio(
    isSoftwareGl ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 2)
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = !isSoftwareGl;
  if (!isSoftwareGl) renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();
  } catch {
    /* Fallback to direct hemi/key/rim scene lighting if PMREM is unavailable */
  }

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.4, 1900);
  camera.position.set(0.22, 4.9, 14.5);
  camera.lookAt(0, 3.1, -55);

  const hemi = new THREE.HemisphereLight('#c8e0ff', '#1e4228', 1.04);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff4e0', 2.55);
  keyLight.position.set(95, 165, 80);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 20;
  keyLight.shadow.camera.far = 420;
  keyLight.shadow.camera.left = -120;
  keyLight.shadow.camera.right = 120;
  keyLight.shadow.camera.top = 120;
  keyLight.shadow.camera.bottom = -120;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#7dd3fc', 0.85);
  rimLight.position.set(-140, 80, -240);
  scene.add(rimLight);

  // Shared High-Res Park & Field Textures
  const turfTex = makeMowedTurfTexture(maxAniso);
  const dirtTex = makeDirtTexture(maxAniso);
  const ballTex = makeBaseballTexture(maxAniso);
  const cageNetTex = makeCageNetTexture(maxAniso);
  const bleacherTex = makeBleacherPlankTexture(maxAniso);

  // Sky Gradient Dome
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1020, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene.add(skyMesh);

  function paintSky(topHex, midHex, lowHex) {
    const sctx = skyCanvas.getContext('2d');
    const g = sctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, topHex);
    g.addColorStop(0.45, midHex);
    g.addColorStop(0.75, lowHex);
    g.addColorStop(1, lowHex);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 4, 256);
    skyTex.needsUpdate = true;
    scene.fog = new THREE.Fog(lowHex, 660, 1480);
  }

  /* =========================================================
     Diamond Turf, Dirt Infield, Bases, Dugouts & Foul Lines
     ========================================================= */
  const fieldGroup = new THREE.Group();
  scene.add(fieldGroup);

  const turfMat = new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.9, metalness: 0.0 });
  const dirtMat = new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.95, metalness: 0.0 });
  const chalkMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
  const baseMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 });
  const dugoutRoofMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
  const dugoutTrimMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.45 });

  const turfGround = new THREE.Mesh(new THREE.CircleGeometry(990, 96), turfMat);
  turfGround.rotation.x = -Math.PI / 2;
  turfGround.receiveShadow = true;
  fieldGroup.add(turfGround);

  // Extended Home-Plate Dirt Apron + 95-ft Skinned Infield Dirt Arc (zero green grass directly behind plate/catcher/umpire!)
  const skinnedShape = new THREE.Shape();
  const arcCx = 0;
  const arcCy = 60.5;
  const arcR = 95.0;
  const arcStartA = Math.PI - 0.54;
  const arcEndA = 0.54;
  const x3bStart = arcCx + Math.cos(arcStartA) * arcR;
  const y3bStart = arcCy + Math.sin(arcStartA) * arcR;
  skinnedShape.moveTo(-18.5, 2.5);
  skinnedShape.lineTo(x3bStart, y3bStart);
  const arcSteps = 56;
  for (let i = 1; i <= arcSteps; i++) {
    const a = arcStartA + (i / arcSteps) * (arcEndA - arcStartA);
    skinnedShape.lineTo(arcCx + Math.cos(a) * arcR, arcCy + Math.sin(a) * arcR);
  }
  skinnedShape.lineTo(18.5, 2.5);
  skinnedShape.quadraticCurveTo(0, -34.0, -18.5, 2.5);
  skinnedShape.closePath();

  const infieldDirt = new THREE.Mesh(new THREE.ShapeGeometry(skinnedShape), dirtMat);
  infieldDirt.rotation.x = -Math.PI / 2;
  infieldDirt.position.set(0, 0.022, 0);
  infieldDirt.receiveShadow = true;
  fieldGroup.add(infieldDirt);

  // Contoured Inner Infield Turf Diamond with Clean Curved Bag Cutouts & Keyhole Dirt Apron (zero z-fighting!)
  const diamondShape = new THREE.Shape();
  diamondShape.moveTo(-10.5, 19.2);
  diamondShape.quadraticCurveTo(0, 14.5, 10.5, 19.2);    // curved front of 26-ft plate circle
  diamondShape.lineTo(50.2, 57.6);
  diamondShape.quadraticCurveTo(45.5, 64.0, 50.2, 70.4);   // 1B curved sliding-pit cutout
  diamondShape.lineTo(9.0, 111.6);
  diamondShape.quadraticCurveTo(0, 107.2, -9.0, 111.6);    // 2B curved sliding-pit cutout
  diamondShape.lineTo(-50.2, 70.4);
  diamondShape.quadraticCurveTo(-45.5, 64.0, -50.2, 57.6); // 3B curved sliding-pit cutout
  diamondShape.closePath();

  const innerGrass = new THREE.Mesh(new THREE.ShapeGeometry(diamondShape), turfMat);
  innerGrass.rotation.x = -Math.PI / 2;
  innerGrass.position.y = 0.036;
  innerGrass.receiveShadow = true;
  fieldGroup.add(innerGrass);

  // Unified Home-Plate Dirt Circle + Tapered Keyhole Runner Lane + Mound Apron (single non-overlapping ShapeGeometry!)
  const keyholeShape = new THREE.Shape();
  keyholeShape.absarc(0, -0.5, 13.8, 0.16, Math.PI - 0.16, true); // home plate circle
  keyholeShape.lineTo(-2.1, 14.0);
  keyholeShape.lineTo(-2.1, 52.0);
  keyholeShape.absarc(0, 60.5, 10.2, Math.PI + 1.36, -1.36, true); // smooth blend into 18-ft mound ring
  keyholeShape.lineTo(2.1, 52.0);
  keyholeShape.lineTo(2.1, 14.0);
  keyholeShape.closePath();

  const homeKeyholeMesh = new THREE.Mesh(new THREE.ShapeGeometry(keyholeShape), dirtMat);
  homeKeyholeMesh.rotation.x = -Math.PI / 2;
  homeKeyholeMesh.position.y = 0.041;
  homeKeyholeMesh.receiveShadow = true;
  fieldGroup.add(homeKeyholeMesh);

  // Contoured Bell-Curve Pitcher's Mound (LatheGeometry — zero sharp cylinder frustum)
  const moundPts = [
    new THREE.Vector2(0.0, 0.83),
    new THREE.Vector2(2.8, 0.82),
    new THREE.Vector2(5.4, 0.56),
    new THREE.Vector2(8.0, 0.22),
    new THREE.Vector2(9.6, 0.01)
  ];
  const moundMesh = new THREE.Mesh(new THREE.LatheGeometry(moundPts, 36), dirtMat);
  moundMesh.position.set(0, 0, -60.5);
  moundMesh.receiveShadow = true;
  fieldGroup.add(moundMesh);

  const rubber = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeRoundedRectShape(2.0, 0.5, 0.08), { depth: 0.07, bevelEnabled: false }),
    baseMat
  );
  rubber.rotation.x = -Math.PI / 2;
  rubber.position.set(0, 0.82, -60.5);
  fieldGroup.add(rubber);

  const plateShape = new THREE.Shape();
  plateShape.moveTo(-0.71, 0.71);
  plateShape.lineTo(0.71, 0.71);
  plateShape.lineTo(0.71, 0.0);
  plateShape.lineTo(0.0, -0.71);
  plateShape.lineTo(-0.71, 0.0);
  plateShape.closePath();
  const plateEdgeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.75 });
  const plateRim = new THREE.Mesh(
    new THREE.ExtrudeGeometry(plateShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.08, bevelSegments: 2 }),
    plateEdgeMat
  );
  plateRim.rotation.x = -Math.PI / 2;
  plateRim.position.set(0, 0.015, 0);
  const plate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(plateShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }),
    baseMat
  );
  plate.rotation.x = -Math.PI / 2;
  plate.position.set(0, 0.04, 0);
  fieldGroup.add(plateRim, plate);

  const bagGeom = new THREE.ExtrudeGeometry(makeRoundedRectShape(1.5, 1.5, 0.22), {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2
  });
  const baseAnchorMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.52, metalness: 0.45 });
  const makeBase = (x, z) => {
    const anchor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 1.1), baseAnchorMat);
    anchor.rotation.y = Math.PI / 4;
    anchor.position.set(x, 0.03, z);
    const b = new THREE.Mesh(bagGeom, baseMat);
    b.rotation.x = -Math.PI / 2;
    b.rotation.z = Math.PI / 4;
    b.position.set(x, 0.055, z);
    b.castShadow = true;
    fieldGroup.add(anchor, b);
  };
  makeBase(63.64, -63.64);
  makeBase(0, -127.28);
  makeBase(-63.64, -63.64);

  const dugoutRoofGeom = new THREE.ExtrudeGeometry(makeRoundedRectShape(37, 8.6, 1.4), {
    depth: 0.9,
    bevelEnabled: true,
    bevelThickness: 0.25,
    bevelSize: 0.25,
    bevelSegments: 3
  });
  const dugoutWallGeom = new THREE.ExtrudeGeometry(makeRoundedRectShape(36, 5.8, 0.8), {
    depth: 0.85,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.15,
    bevelSegments: 2
  });

  const dugoutWoodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.72 });
  const coolerMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.42 });
  const rackWoodMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.56 });
  const rackAlloyMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.65, roughness: 0.28 });
  const dugHelmetMat = new THREE.MeshPhysicalMaterial({ color: '#1e3a8a', roughness: 0.18, metalness: 0.12, clearcoat: 0.92, clearcoatRoughness: 0.08 });
  const foulBaselineDirtMat = dirtMat;

  [-1, 1].forEach((side) => {
    // Continuous clay baseline apron extending from home plate circle cleanly down 1B/3B lines to the warning track
    const baselineDirt = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 316), foulBaselineDirtMat);
    baselineDirt.rotation.x = -Math.PI / 2;
    baselineDirt.rotation.z = side * (Math.PI / 4);
    const dirMid = 178;
    baselineDirt.position.set(-side * dirMid * Math.SQRT1_2, 0.023, -dirMid * Math.SQRT1_2);
    baselineDirt.receiveShadow = true;
    fieldGroup.add(baselineDirt);

    const lineLen = 355;
    const chalk = new THREE.Mesh(new THREE.PlaneGeometry(0.42, lineLen), chalkMat);
    chalk.rotation.x = -Math.PI / 2;
    chalk.rotation.z = side * (Math.PI / 4);
    const mid = lineLen / 2;
    chalk.position.set(-side * mid * Math.SQRT1_2, 0.05, -mid * Math.SQRT1_2);
    fieldGroup.add(chalk);

    // Sculpted Architectural 1B & 3B Dugout Shells with Interior Bench, Helmet Cubbies, Bat Rack & Cooler
    const dug = new THREE.Group();
    dug.position.set(side * 68, 0, -28);
    dug.rotation.y = side * (Math.PI / 4);
    const roof = new THREE.Mesh(dugoutRoofGeom, dugoutRoofMat);
    roof.rotation.x = -Math.PI / 2;
    roof.position.set(0, 6.2, 0);
    const backWall = new THREE.Mesh(dugoutWallGeom, dugoutRoofMat);
    backWall.position.set(0, 3.1, side * 3.5);
    const trim = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 35.5, 6, 10), dugoutTrimMat);
    trim.rotation.z = Math.PI / 2;
    trim.position.set(0, 6.35, -side * 3.9);
    const rail = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 34.5, 6, 10), baseMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 2.5, -side * 3.8);
    const benchPlank = new THREE.Mesh(new THREE.BoxGeometry(31, 0.36, 1.8), dugoutWoodMat);
    benchPlank.position.set(0, 1.55, side * 1.4);
    const stepTread1 = new THREE.Mesh(new THREE.BoxGeometry(33, 0.35, 1.6), dugoutRoofMat);
    stepTread1.position.set(0, 0.22, -side * 2.4);
    const stepTread2 = new THREE.Mesh(new THREE.BoxGeometry(32, 0.35, 1.6), dugoutRoofMat);
    stepTread2.position.set(0, 0.6, -side * 1.0);
    // Helmet cubby shelf + 5 clearcoat helmets along back wall
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.18, 0.9), dugoutWoodMat);
    shelf.position.set(-4.5, 3.8, side * 2.55);
    dug.add(shelf);
    for (let hi = 0; hi < 5; hi++) {
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), dugHelmetMat);
      hm.position.set(-8.3 + hi * 1.9, 3.92, side * 2.55);
      dug.add(hm);
    }
    // Dugout bat rack + 4 upright bats
    const batRackBar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 0.6), dugoutWoodMat);
    batRackBar.position.set(6.5, 3.15, side * 2.55);
    dug.add(batRackBar);
    for (let bi = 0; bi < 4; bi++) {
      const dbat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.055, 2.75, 8), bi % 2 === 0 ? rackWoodMat : rackAlloyMat);
      dbat.position.set(4.6 + bi * 1.25, 2.15, side * 2.55);
      dug.add(dbat);
    }
    // Sideline hydration cooler on stand
    const cooler = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.68, 1.65, 14), coolerMat);
    cooler.position.set(13.6, 2.05, side * 1.3);
    const coolerLid = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.22, 14), baseMat);
    coolerLid.position.set(13.6, 2.95, side * 1.3);
    dug.add(roof, backWall, trim, rail, benchPlank, stepTread1, stepTread2, cooler, coolerLid);
    fieldGroup.add(dug);

    const onDeckClay = new THREE.Mesh(new THREE.CircleGeometry(3.8, 24), foulBaselineDirtMat);
    onDeckClay.rotation.x = -Math.PI / 2;
    onDeckClay.position.set(side * 16, 0.042, 8);
    fieldGroup.add(onDeckClay);

    const onDeck = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 28), chalkMat);
    onDeck.rotation.x = -Math.PI / 2;
    onDeck.position.set(side * 16, 0.055, 8);
    fieldGroup.add(onDeck);
  });

  const addRectChalkBox = (cx, cz, width, length, lineW = 0.18, ry = 0) => {
    const boxGrp = new THREE.Group();
    boxGrp.position.set(cx, 0.054, cz);
    boxGrp.rotation.y = ry;
    const hw = width * 0.5;
    const hl = length * 0.5;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(width + lineW, lineW), chalkMat);
    top.rotation.x = -Math.PI / 2;
    top.position.set(0, 0, -hl);
    const bot = top.clone();
    bot.position.z = hl;
    const left = new THREE.Mesh(new THREE.PlaneGeometry(lineW, length + lineW), chalkMat);
    left.rotation.x = -Math.PI / 2;
    left.position.set(-hw, 0, 0);
    const right = left.clone();
    right.position.x = hw;
    boxGrp.add(top, bot, left, right);
    fieldGroup.add(boxGrp);
  };

  // True MLB/NCAA Rulebook 4ft x 16ft Rectangular 1B & 3B Chalk Coach's Boxes aligned cleanly to baselines
  addRectChalkBox(-79, -62, 4.2, 16.0, 0.22, Math.PI / 4);
  addRectChalkBox(79, -62, 4.2, 16.0, 0.22, -Math.PI / 4);

  // True 4ft x 6ft Rectangular Left & Right Batter's Boxes (MLB rulebook proportions)
  addRectChalkBox(-3.0, 0.35, 4.0, 6.0, 0.17);
  addRectChalkBox(3.0, 0.35, 4.0, 6.0, 0.17);

  // Authentic Catcher's Chalk Box behind Home Plate
  addRectChalkBox(0, 5.2, 3.6, 4.4, 0.16);

  // 1st-Base Foul-Territory 3-ft Running Lane (halfway down 1B line)
  const laneLen = 45;
  const runLane = new THREE.Mesh(new THREE.PlaneGeometry(0.16, laneLen), chalkMat);
  runLane.rotation.x = -Math.PI / 2;
  runLane.rotation.z = Math.PI / 4;
  runLane.position.set(34.5, 0.053, -31.5);
  fieldGroup.add(runLane);

  // Players & Equipment
  const pitcher = buildCompositePitcher(maxAniso, ballTex);
  scene.add(pitcher.root);

  const pitchingMachine = buildPitchingMachine();
  scene.add(pitchingMachine.grp);

  const batter = buildCompositeBatter(maxAniso);
  scene.add(batter.root);

  const plateCrew = buildCatcherAndUmpire();
  scene.add(plateCrew.grp);

  const fieldDefenders = buildFieldDefenders();
  scene.add(fieldDefenders.grp);

  const baserunner = buildBaserunner(maxAniso);
  scene.add(baserunner.root);

  const batPivot = new THREE.Group();
  batPivot.position.set(-2.32, 3.85, 0.58);
  batPivot.scale.setScalar(0.9);
  scene.add(batPivot);

  const batGroups = {};
  for (const id of Object.keys(batSpecs)) {
    const tex = makeBatWrapTexture(id, maxAniso);
    const batGrp = buildCompositeBatGroup(batSpecs[id], tex);
    batGrp.visible = false;
    batPivot.add(batGrp);
    batGroups[id] = batGrp;
  }

  // Stitched Baseball + Thrown Fielding Ball + Shadow + Apex + Landing Ring
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 18, 14),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.42, metalness: 0.05 })
  );
  ballMesh.castShadow = true;
  ballMesh.visible = false;
  scene.add(ballMesh);

  const throwBallMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 14, 12),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.42, metalness: 0.05 })
  );
  throwBallMesh.castShadow = true;
  throwBallMesh.visible = false;
  scene.add(throwBallMesh);

  const ballShadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 16),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.44, depthWrite: false })
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.08;
  ballShadow.visible = false;
  scene.add(ballShadow);

  const apexMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.MeshPhysicalMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88
    })
  );
  apexMarker.visible = false;
  scene.add(apexMarker);

  const landingRing = new THREE.Group();
  const landingOuterRing = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 3.8, 32),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  landingOuterRing.rotation.x = -Math.PI / 2;
  const landingInnerDot = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 24),
    new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  landingInnerDot.rotation.x = -Math.PI / 2;
  landingInnerDot.position.y = 0.04;
  const landingBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.42, 8.5, 12),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.36, depthWrite: false })
  );
  landingBeacon.position.y = 4.25;
  landingRing.add(landingOuterRing, landingInnerDot, landingBeacon);
  landingRing.visible = false;
  scene.add(landingRing);

  // Zero-GC Spark Pool
  const SPARK_COUNT = 24;
  const sparks = [];
  const sparkGeom = new THREE.SphereGeometry(0.16, 6, 6);
  const sparkGroup = new THREE.Group();
  scene.add(sparkGroup);
  for (let i = 0; i < SPARK_COUNT; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#fde047' : '#38bdf8', transparent: true, opacity: 0 });
    const mesh = new THREE.Mesh(sparkGeom, mat);
    mesh.visible = false;
    sparkGroup.add(mesh);
    sparks.push({ mesh, mat, vx: 0, vy: 0, vz: 0, life: 0 });
  }
  let lastImpactToken = 0;

  function triggerImpactBurst(x, y, z, colorHex) {
    for (let i = 0; i < SPARK_COUNT; i++) {
      const sp = sparks[i];
      const ang = (i / SPARK_COUNT) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 8 + Math.random() * 14;
      sp.mesh.position.set(x, y, z);
      sp.vx = Math.cos(ang) * spd;
      sp.vy = (Math.random() - 0.15) * spd * 0.9;
      sp.vz = -Math.abs(Math.sin(ang)) * spd - 4;
      sp.life = 0.42 + Math.random() * 0.22;
      sp.mat.color.set(i % 2 === 0 ? '#fde047' : (colorHex || '#38bdf8'));
      sp.mat.opacity = 1;
      sp.mesh.visible = true;
    }
  }

  // Zero-GC 3D Home Run Fireworks InstancedMesh + Celebration Light Show State
  const FIREWORK_COUNT = 96;
  const fwPx = new Float32Array(FIREWORK_COUNT);
  const fwPy = new Float32Array(FIREWORK_COUNT);
  const fwPz = new Float32Array(FIREWORK_COUNT);
  const fwVx = new Float32Array(FIREWORK_COUNT);
  const fwVy = new Float32Array(FIREWORK_COUNT);
  const fwVz = new Float32Array(FIREWORK_COUNT);
  const fwLife = new Float32Array(FIREWORK_COUNT);
  const fwMaxLife = new Float32Array(FIREWORK_COUNT);
  const fwPalette = ['#fde047', '#38bdf8', '#f43f5e', '#a855f7', '#4ade80', '#ffffff'];
  const _fwDummy = new THREE.Object3D();
  const _fwColor = new THREE.Color('#fde047');
  const fwGeom = new THREE.SphereGeometry(0.68, 7, 6);
  const fwMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  const fwMesh = new THREE.InstancedMesh(fwGeom, fwMat, FIREWORK_COUNT);
  fwMesh.frustumCulled = false;
  fwMesh.visible = false;
  for (let i = 0; i < FIREWORK_COUNT; i++) {
    _fwDummy.position.set(0, -100, 0);
    _fwDummy.scale.set(0, 0, 0);
    _fwDummy.updateMatrix();
    fwMesh.setMatrixAt(i, _fwDummy.matrix);
    _fwColor.set(fwPalette[i % fwPalette.length]);
    fwMesh.setColorAt(i, _fwColor);
  }
  fwMesh.instanceMatrix.needsUpdate = true;
  if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
  fwMesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 75, -240), 750);
  scene.add(fwMesh);

  const celebrationState = {
    active: false,
    timer: 0,
    lightShowTimer: 0,
    burstWave: 0,
    flashStep: -1,
    info: { outcome: 'HOME RUN', dist: 420, exitVelo: 108, launchAngle: 28, accentHex: '#38bdf8' }
  };

  function launchFireworkWave(waveIdx) {
    if (curStadiumId === 'cage') return;
    const st = stadiumSpecs[curStadiumId] || stadiumSpecs.sdsu;
    const cfR = typeof st.wallDist === 'function' ? st.wallDist(0) : 400;
    const waveOffset = (waveIdx % 3) * 32;
    const centers = [
      [-cfR * 0.34, 88 + (waveIdx % 2) * 24, -cfR * 0.96],
      [0, 108 + (waveIdx % 2) * 18, -cfR * 1.06],
      [cfR * 0.34, 92 + ((waveIdx + 1) % 2) * 24, -cfR * 0.96]
    ];
    for (let k = 0; k < 32; k++) {
      const i = waveOffset + k;
      const c = centers[k % 3];
      const theta = ((k * 137.5) % 360) * (Math.PI / 180);
      const elev = (((k * 53) % 100) / 100 - 0.32) * Math.PI * 0.85;
      const spd = 28 + ((k * 19) % 24);
      fwPx[i] = c[0];
      fwPy[i] = c[1];
      fwPz[i] = c[2];
      fwVx[i] = Math.cos(theta) * Math.cos(elev) * spd;
      fwVy[i] = Math.sin(elev) * spd + 14;
      fwVz[i] = Math.sin(theta) * Math.cos(elev) * spd;
      fwMaxLife[i] = 1.65 + ((k * 7) % 5) * 0.14;
      fwLife[i] = fwMaxLife[i];
      _fwColor.set(fwPalette[(k + waveIdx) % fwPalette.length]);
      fwMesh.setColorAt(i, _fwColor);
    }
    if (fwMesh.instanceColor) fwMesh.instanceColor.needsUpdate = true;
    fwMesh.visible = true;
  }

  function triggerCelebration(info = {}) {
    celebrationState.active = true;
    celebrationState.timer = 5.2;
    celebrationState.lightShowTimer = 5.2;
    celebrationState.burstWave = 1;
    celebrationState.flashStep = 0;
    celebrationState.info = {
      outcome: info.outcome || 'HOME RUN',
      dist: info.dist || 420,
      exitVelo: info.exitVelo || 108,
      launchAngle: info.launchAngle || 28,
      accentHex: info.accentHex || '#38bdf8'
    };
    launchFireworkWave(0);
    const activeGrp = stadiumGroups[curStadiumId];
    if (activeGrp && activeGrp.userData && activeGrp.userData.boardMeta && typeof activeGrp.userData.boardMeta.drawHomeRun === 'function') {
      activeGrp.userData.boardMeta.drawHomeRun(celebrationState.info, true);
    }
  }

  function resetCelebration() {
    celebrationState.active = false;
    celebrationState.timer = 0;
    celebrationState.lightShowTimer = 0;
    celebrationState.burstWave = 0;
    celebrationState.flashStep = -1;
    fwMesh.visible = false;
    for (let i = 0; i < FIREWORK_COUNT; i++) {
      fwLife[i] = 0;
      _fwDummy.position.set(0, -100, 0);
      _fwDummy.scale.set(0, 0, 0);
      _fwDummy.updateMatrix();
      fwMesh.setMatrixAt(i, _fwDummy.matrix);
    }
    fwMesh.instanceMatrix.needsUpdate = true;
    const activeGrp = stadiumGroups[curStadiumId];
    if (activeGrp && activeGrp.userData && activeGrp.userData.boardMeta && typeof activeGrp.userData.boardMeta.drawNormal === 'function') {
      activeGrp.userData.boardMeta.drawNormal();
    }
    applyLightingToActivePark();
  }

  // Zero-GC 3D Wind-Drift Chalk/Air Mote Layer across Outfield
  const WIND_MOTE_COUNT = 96;
  const windMotePos = new Float32Array(WIND_MOTE_COUNT * 3);
  const windMotePhase = new Float32Array(WIND_MOTE_COUNT);
  for (let i = 0; i < WIND_MOTE_COUNT; i++) {
    windMotePos[i * 3 + 0] = (((i * 73) % 440) - 220);
    windMotePos[i * 3 + 1] = 3 + ((i * 29) % 62);
    windMotePos[i * 3 + 2] = 18 - ((i * 97) % 455);
    windMotePhase[i] = i * 0.71;
  }
  const windMotesGeom = new THREE.BufferGeometry();
  windMotesGeom.setAttribute('position', new THREE.BufferAttribute(windMotePos, 3));
  const windMotesMat = new THREE.PointsMaterial({
    color: '#e2e8f0',
    size: 1.35,
    transparent: true,
    opacity: 0.14,
    depthWrite: false
  });
  const windMotes = new THREE.Points(windMotesGeom, windMotesMat);
  windMotes.frustumCulled = false;
  scene.add(windMotes);

  // Pre-allocated Dynamic 3D Comet Trail Ribbon
  const MAX_TRAIL_PTS = 180;
  const trailVerts = new Float32Array(MAX_TRAIL_PTS * 2 * 3);
  const trailGeom = new THREE.BufferGeometry();
  trailGeom.setAttribute('position', new THREE.BufferAttribute(trailVerts, 3));
  trailGeom.setDrawRange(0, 0);
  const trailMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.86,
    depthWrite: false
  });
  const trailMesh = new THREE.Mesh(trailGeom, trailMat);
  trailMesh.frustumCulled = false;
  scene.add(trailMesh);

  function updateTrailRibbon(points, maxIdx, colorHex) {
    if (!points || maxIdx < 1) {
      trailGeom.setDrawRange(0, 0);
      return;
    }
    trailMat.color.set(colorHex || '#38bdf8');
    const totalAvail = Math.min(maxIdx + 1, points.length);
    const count = Math.min(totalAvail, MAX_TRAIL_PTS);
    const pos = trailGeom.attributes.position.array;
    const width = 0.72;

    for (let i = 0; i < count; i++) {
      // Stride evenly across [0..maxIdx] so 469+ ft flights ALWAYS render smoothly all the way to final landing!
      const srcIdx =
        i === count - 1
          ? maxIdx
          : totalAvail <= MAX_TRAIL_PTS
            ? i
            : Math.min(maxIdx, Math.round((i / Math.max(1, count - 1)) * maxIdx));
      const p = points[srcIdx];
      const wx = p.x;
      const wy = Math.max(0.15, p.z);
      const wz = -p.y;
      const taper = 0.24 + 0.76 * (i / Math.max(1, count - 1));
      const w = width * taper;

      pos[i * 6 + 0] = wx - w;
      pos[i * 6 + 1] = wy;
      pos[i * 6 + 2] = wz;
      pos[i * 6 + 3] = wx + w;
      pos[i * 6 + 4] = wy;
      pos[i * 6 + 5] = wz;
    }
    trailGeom.attributes.position.needsUpdate = true;
    trailGeom.setDrawRange(0, Math.max(0, (count - 1) * 6));
  }

  const trailIndices = [];
  for (let i = 0; i < MAX_TRAIL_PTS - 1; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    trailIndices.push(a, b, c, b, d, c);
  }
  trailGeom.setIndex(trailIndices);

  /* =========================================================
     Continuous Realistic Stadium Builder (Zero Blocky Boxes!)
     ========================================================= */
  const stadiumGroups = {};
  const windFlags = [];

  function buildStadiumGroup(stSpec) {
    const grp = new THREE.Group();
    const id = stSpec.id;
    const isPro = stSpec.tier === 'pro';
    const isHs = stSpec.tier === 'hs';
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.36, metalness: 0.18 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.86, side: THREE.DoubleSide });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.34 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: '#bae6fd', transparent: true, opacity: 0.42, roughness: 0.08, side: THREE.DoubleSide });
    const warnMat = new THREE.MeshStandardMaterial({
      map: dirtTex,
      color: id === 'hs-corona' ? '#8c4c28' : id === 'hs-santana' ? '#8b3a24' : '#7c4728',
      roughness: 0.94,
      side: THREE.DoubleSide
    });

    if (id === 'cage') {
      // Natural Indoor D1 Performance Hitting Tunnel & Rapsodo Bay (Zero outdoor infield dirt, bases, dugouts, or foul lines!)
      const netMat = new THREE.MeshBasicMaterial({ map: cageNetTex, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
      const glowMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe' });
      const darkDeckMat = new THREE.MeshStandardMaterial({ color: '#0b1524', roughness: 0.82, side: THREE.DoubleSide });
      const padWallMat = new THREE.MeshStandardMaterial({ color: '#142947', roughness: 0.74, side: THREE.DoubleSide });

      const cageW = 58;
      const cagePeak = 34;

      // Full-facility indoor synthetic turf floor + outer rubberized border (no diamond grass or dirt!)
      const cageZBack = 44;
      const cageZFront = -296;
      const cageLen = cageZBack - cageZFront;
      const cageZMid = (cageZBack + cageZFront) * 0.5;

      const outerFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(cageW * 2 + 180, 620),
        new THREE.MeshStandardMaterial({ color: '#090f18', roughness: 0.92 })
      );
      outerFloor.rotation.x = -Math.PI / 2;
      outerFloor.position.set(0, -0.01, cageZMid);
      outerFloor.receiveShadow = true;
      grp.add(outerFloor);

      const indoorTurfMat = new THREE.MeshStandardMaterial({ map: turfTex, color: '#17422e', roughness: 0.88 });
      const cageTurfFloor = new THREE.Mesh(new THREE.PlaneGeometry(cageW * 2, cageLen + 2), indoorTurfMat);
      cageTurfFloor.rotation.x = -Math.PI / 2;
      cageTurfFloor.position.set(0, 0.02, cageZMid);
      cageTurfFloor.receiveShadow = true;
      grp.add(cageTurfFloor);

      // Center hitting lane white guide lines + black rubberized hitting mat + crisp box chalk & plate
      [-12, 12].forEach((lx) => {
        const laneLine = new THREE.Mesh(new THREE.PlaneGeometry(0.35, cageLen - 6), chalkMat);
        laneLine.rotation.x = -Math.PI / 2;
        laneLine.position.set(lx, 0.032, cageZMid);
        grp.add(laneLine);
      });

      const hitMat = new THREE.Mesh(
        new THREE.BoxGeometry(13.5, 0.09, 12.5),
        new THREE.MeshStandardMaterial({ color: '#141920', roughness: 0.86 })
      );
      hitMat.position.set(0, 0.045, 0.4);
      hitMat.receiveShadow = true;
      grp.add(hitMat);

      const matPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.06, 5), baseMat);
      matPlate.position.set(0, 0.095, 0);
      matPlate.rotation.y = Math.PI;
      grp.add(matPlate);

      [-3.0, 3.0].forEach((bx) => {
        const top = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 0.16), chalkMat);
        top.rotation.x = -Math.PI / 2;
        top.position.set(bx, 0.098, -2.6);
        const bot = top.clone();
        bot.position.z = 3.3;
        const left = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 6.0), chalkMat);
        left.rotation.x = -Math.PI / 2;
        left.position.set(bx - 2.0, 0.098, 0.35);
        const right = left.clone();
        right.position.x = bx + 2.0;
        grp.add(top, bot, left, right);
      });

      // Low indoor pitcher turf rubber at 60'6" (no dirt mound!)
      const indoorRubber = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 0.55), baseMat);
      indoorRubber.position.set(0, 0.065, -60.5);
      grp.add(indoorRubber);

      [-296, -240, -180, -120, -60, 0, cageZBack].forEach((z) => {
        const archPts = [];
        for (let s = 0; s <= 16; s++) {
          const t = (s / 16) * 2 - 1;
          const ax = t * cageW;
          const ay = cagePeak * (1 - 0.36 * t * t);
          if (s === 0) archPts.push(new THREE.Vector3(-cageW, 0, z));
          archPts.push(new THREE.Vector3(ax, ay, z));
          if (s === 16) archPts.push(new THREE.Vector3(cageW, 0, z));
        }
        const archCurve = new THREE.CatmullRomCurve3(archPts);
        grp.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 28, 0.85, 8, false), steelMat));

        if (z <= 0) {
          const lightCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-34, cagePeak - 5.5, z),
            new THREE.Vector3(0, cagePeak - 1.2, z),
            new THREE.Vector3(34, cagePeak - 5.5, z)
          ]);
          grp.add(new THREE.Mesh(new THREE.TubeGeometry(lightCurve, 14, 0.42, 6, false), glowMat));
        }
      });

      [-cageW, 0, cageW].forEach((rx) => {
        const ry = rx === 0 ? cagePeak : cagePeak * 0.64;
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, cageLen + 2, 8), steelMat);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(rx, ry, cageZMid);
        grp.add(rail);
      });

      const roofPos = [];
      const roofUv = [];
      const roofIdx = [];
      const rSlices = 18;
      for (let zStep = 0; zStep <= 1; zStep++) {
        const z = zStep === 0 ? cageZBack : cageZFront;
        for (let s = 0; s <= rSlices; s++) {
          const t = (s / rSlices) * 2 - 1;
          roofPos.push(t * cageW, cagePeak * (1 - 0.36 * t * t), z);
          roofUv.push(s / rSlices, zStep * 4);
        }
      }
      for (let s = 0; s < rSlices; s++) {
        const a = s;
        const b = s + 1;
        const c = rSlices + 1 + s;
        const d = rSlices + 1 + s + 1;
        roofIdx.push(a, c, b, b, c, d);
      }
      const roofNetGeom = new THREE.BufferGeometry();
      roofNetGeom.setAttribute('position', new THREE.Float32BufferAttribute(roofPos, 3));
      roofNetGeom.setAttribute('uv', new THREE.Float32BufferAttribute(roofUv, 2));
      roofNetGeom.setIndex(roofIdx);
      roofNetGeom.computeVertexNormals();
      grp.add(new THREE.Mesh(roofNetGeom, netMat));

      [-1, 1].forEach((side) => {
        const sidePad = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.2, cageLen + 2), padWallMat);
        sidePad.position.set(side * (cageW + 0.6), 3.1, cageZMid);
        const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(cageLen + 2, cagePeak * 0.64 - 5.5), netMat);
        sideNet.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        sideNet.position.set(side * cageW, 5.8 + (cagePeak * 0.64 - 5.5) * 0.5, cageZMid);
        grp.add(sidePad, sideNet);
      });

      const backstopPad = new THREE.Mesh(new THREE.BoxGeometry(cageW * 2, 5.5, 1.5), padWallMat);
      backstopPad.position.set(0, 2.75, cageZBack);
      const backstopNet = new THREE.Mesh(new THREE.PlaneGeometry(cageW * 2, cagePeak - 5), netMat);
      backstopNet.position.set(0, 5.5 + (cagePeak - 5) * 0.5, cageZBack);
      const backEndWall = new THREE.Mesh(new THREE.BoxGeometry(cageW * 2 + 4, cagePeak + 4, 2.0), darkDeckMat);
      backEndWall.position.set(0, (cagePeak + 4) * 0.5, cageZBack + 2.2);

      const farWall = new THREE.Mesh(new THREE.BoxGeometry(cageW * 2 + 2, 14, 2.2), padWallMat);
      farWall.position.set(0, 7, cageZFront);
      const farTopCap = new THREE.Mesh(new THREE.BoxGeometry(cageW * 2 + 2, 1.0, 2.5), yellowMat);
      farTopCap.position.set(0, 14.3, cageZFront);
      const farEndUpper = new THREE.Mesh(new THREE.BoxGeometry(cageW * 2 + 4, cagePeak - 12, 2.0), darkDeckMat);
      farEndUpper.position.set(0, 14 + (cagePeak - 12) * 0.5, cageZFront - 2.2);
      const farNet = new THREE.Mesh(new THREE.PlaneGeometry(cageW * 2, cagePeak - 13), netMat);
      farNet.position.set(0, 14 + (cagePeak - 13) * 0.5, cageZFront + 0.5);
      grp.add(backstopPad, backstopNet, backEndWall, farWall, farTopCap, farEndUpper, farNet);

      // Opaque insulated facility side walls sealing out outdoor sky dome
      [-1, 1].forEach((side) => {
        const extSideWall = new THREE.Mesh(new THREE.BoxGeometry(2.0, cagePeak * 0.72, cageLen + 8), darkDeckMat);
        extSideWall.position.set(side * (cageW + 2.4), cagePeak * 0.36, cageZMid);
        grp.add(extSideWall);
      });

      [100, 200, 280].forEach((d) => {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(cageW * 1.9, 1.2), d === 280 ? yellowMat : chalkMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(0, 0.036, -d);
        grp.add(stripe);
      });

      const lScreen = new THREE.Group();
      lScreen.position.set(-2.9, 0.05, -55.0);
      const lPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7.0, 8), steelMat);
      lPostL.position.set(-1.6, 3.5, 0);
      const lPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.2, 8), steelMat);
      lPostR.position.set(1.6, 2.1, 0);
      const lNet = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.2), netMat);
      lNet.position.set(0, 3.6, 0);
      lScreen.add(lPostL, lPostR, lNet);
      grp.add(lScreen);

      const extRoof = new THREE.Mesh(roofNetGeom, darkDeckMat);
      extRoof.position.y = 0.6;
      grp.add(extRoof);

      // Rapsodo Tripod + Live Telemetry Wall Monitor
      const rapGrp = new THREE.Group();
      rapGrp.position.set(5.6, 0, -14.5);
      for (let t = 0; t < 3; t++) {
        const a = (t / 3) * Math.PI * 2;
        const legCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85),
          new THREE.Vector3(0, 2.2, 0)
        ]);
        rapGrp.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 4, 0.04, 8, false), steelMat));
      }
      const podMat = new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.28, metalness: 0.4, clearcoat: 0.65 });
      const unitBody = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(0.85, 0.45, 0.12), {
          depth: 0.42,
          bevelEnabled: true,
          bevelThickness: 0.05,
          bevelSize: 0.05,
          bevelSegments: 2
        }),
        podMat
      );
      unitBody.position.set(0, 2.42, -0.2);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 2.42, 0.26);
      rapGrp.add(unitBody, lens);
      grp.add(rapGrp);

      const kc = document.createElement('canvas');
      kc.width = 512;
      kc.height = 256;
      const kctx = kc.getContext('2d');
      kctx.fillStyle = '#09111d';
      kctx.fillRect(0, 0, 512, 256);
      kctx.strokeStyle = '#38bdf8';
      kctx.lineWidth = 8;
      kctx.strokeRect(8, 8, 496, 240);
      kctx.fillStyle = 'rgba(56,189,248,0.14)';
      kctx.fillRect(20, 20, 472, 48);
      kctx.fillStyle = '#38bdf8';
      kctx.font = '900 24px sans-serif';
      kctx.textAlign = 'center';
      kctx.fillText('RAPSODO HITTING 2.0 LAB', 256, 52);
      kctx.fillStyle = '#f8fafc';
      kctx.font = 'bold 20px monospace';
      kctx.textAlign = 'left';
      kctx.fillText('EXIT VELO :  LIVE TRACKING', 40, 108);
      kctx.fillStyle = '#fde047';
      kctx.fillText('LAUNCH °  :  OPTICAL CAPTURE', 40, 144);
      kctx.fillStyle = '#7dd3fc';
      kctx.fillText('SPIN RPM  :  HIGH-SPEED CAM', 40, 180);
      kctx.fillStyle = '#94a3b8';
      kctx.font = 'bold 15px sans-serif';
      kctx.textAlign = 'center';
      kctx.fillText('D1 INDOOR PERFORMANCE BAY · PRO TURF CAGE', 256, 224);
      const kioskTex = new THREE.CanvasTexture(kc);
      kioskTex.colorSpace = THREE.SRGBColorSpace;
      kioskTex.anisotropy = maxAniso;
      const kioskScreen = new THREE.Mesh(new THREE.PlaneGeometry(14, 7.5), new THREE.MeshBasicMaterial({ map: kioskTex, fog: false }));
      kioskScreen.position.set(-22, 6.2, -32);
      kioskScreen.rotation.y = 0.56;
      const kioskStand = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 6.2, 8), steelMat);
      kioskStand.position.set(-22, 3.1, -32);
      grp.add(kioskScreen, kioskStand);

      return grp;
    }

    // 1. Continuous Warning Track Strip (16 ft deep inside wall)
    const warnGeom = createSweptStripGeometry(
      (phi) => stSpec.wallDist(phi) - 16,
      (phi) => stSpec.wallDist(phi) + 1.5,
      () => 0.055,
      () => 0.065,
      -0.8,
      0.8,
      96
    );
    const warnMesh = new THREE.Mesh(warnGeom, warnMat);
    warnMesh.receiveShadow = true;
    grp.add(warnMesh);

    const backWallPalette = {
      fenway: '#1e3a2f',
      petco: '#2f241d',
      coors: '#163c29',
      oracle: '#7c2d23',
      wrigley: '#0c3b2e',
      yankee: '#0d2240',
      sdsu: '#a6192e',
      ucsb: '#003660',
      'cal-poly': '#14442b',
      'pk-park': '#154733',
      'sc-founders': '#73000a',
      stanford: '#8c1515',
      usd: '#0f2847',
      tcu: '#4d1979',
      byu: '#002e5d',
      'app-state': '#2d141a',
      vandy: '#1c3e2b',
      ucla: '#113c26',
      'hs-eastlake': '#0f294a',
      'hs-corona': '#143b24',
      'hs-rb': '#133a24',
      'hs-cchs': '#14532d',
      'hs-tp': '#23423a',
      'hs-monte-vista': '#7f1d1d',
      'hs-poway': '#1e3a8a',
      'hs-granite': '#172554',
      'hs-santana': '#18181b',
      'hs-grossmont': '#1d4ed8',
      'hs-valhalla': '#1e3a8a'
    };
    const chairPalette = {
      fenway: '#166534',
      petco: '#292524',
      coors: '#166534',
      oracle: '#c2410c',
      wrigley: '#15803d',
      yankee: '#1e3a8a',
      sdsu: '#991b1b',
      ucsb: '#003660',
      'cal-poly': '#154734',
      'pk-park': '#154733',
      'sc-founders': '#73000a',
      stanford: '#8c1515',
      usd: '#0f2847',
      tcu: '#3b0764',
      byu: '#002e5d',
      'app-state': '#27272a',
      vandy: '#1c1917',
      ucla: '#1d4ed8',
      'hs-eastlake': '#475569',
      'hs-corona': '#475569',
      'hs-rb': '#475569',
      'hs-cchs': '#14532d',
      'hs-tp': '#23423a',
      'hs-monte-vista': '#7f1d1d',
      'hs-poway': '#1e3a8a',
      'hs-granite': '#1e40af',
      'hs-santana': '#581c87',
      'hs-grossmont': '#1e40af',
      'hs-valhalla': '#1e3a8a'
    };

    const accentColor = stSpec.wallCap || '#00E5FF';
    const chairHex = chairPalette[id] || '#1d4ed8';
    const padHex = backWallPalette[id] || '#102a4e';
    const wallCapMat = new THREE.MeshStandardMaterial({ color: stSpec.wallCap || '#facc15', roughness: 0.36, metalness: 0.18 });
    const hsPressMat = new THREE.MeshStandardMaterial({
      color: id === 'hs-monte-vista' || id === 'hs-corona' ? '#efe5d0' : '#e2e8f0',
      roughness: 0.74
    });

    // Park-Specific Architectural Masonry/Facade Material (Brick ONLY on real brick parks; Sandstone on Petco; Concrete/Stucco elsewhere)
    let masonryTex = null;
    if (
      id === 'fenway' ||
      id === 'wrigley' ||
      id === 'oracle' ||
      id === 'coors' ||
      id === 'sc-founders' ||
      id === 'app-state'
    ) {
      const bHex = id === 'coors' ? '#8b3a2e' : id === 'sc-founders' || id === 'app-state' ? '#7a2722' : '#7f2f22';
      masonryTex = makeMasonryTexture(bHex, '#cbbcb0', false, maxAniso);
    } else if (id === 'petco') {
      masonryTex = makeMasonryTexture('#dfd0b4', '#b8a88c', true, maxAniso);
    } else if (id === 'yankee' || id === 'sdsu' || id === 'usd' || id === 'byu' || id === 'stanford') {
      const sHex =
        id === 'sdsu' || id === 'usd'
          ? '#e7dec8'
          : id === 'byu'
            ? '#c8a97e'
            : id === 'stanford'
              ? '#e2d7c1'
              : '#dbd7cc';
      masonryTex = makeMasonryTexture(sHex, '#8b96a6', true, maxAniso);
    }
    const exteriorMat = masonryTex
      ? new THREE.MeshStandardMaterial({ map: masonryTex, roughness: 0.82, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ color: isHs ? '#334155' : '#2c3a4f', roughness: 0.85, side: THREE.DoubleSide });

    // Exterior Apron / Plaza Pavement extending cleanly out to horizon (zero abrupt hollow edge!)
    const outerGroundR = 990;
    const outerRadiusFn = (phi) => {
      const aPhi = Math.abs(phi);
      if (aPhi <= 0.785) return stSpec.wallDist(phi) + 2;
      // Smoothly taper along 1B/3B foul walls back to home plate
      const foulT = clamp((aPhi - 0.785) / (Math.PI * 0.56 - 0.785), 0, 1);
      const poleD = stSpec.wallDist(phi >= 0 ? 0.785 : -0.785);
      return poleD * (1 - foulT) + (isHs ? 44 : 58) * foulT;
    };
    const plazaStrip = createSweptStripGeometry(
      outerRadiusFn,
      () => outerGroundR,
      () => 0.02,
      () => 0.02,
      -Math.PI,
      Math.PI,
      108
    );
    const plazaColor = isHs ? '#1b3526' : id === 'oracle' || id === 'petco' ? '#1a2736' : id === 'cal-poly' ? '#243528' : '#1b2432';
    const plazaMesh = new THREE.Mesh(
      plazaStrip,
      new THREE.MeshStandardMaterial({ color: plazaColor, roughness: 0.94, side: THREE.DoubleSide })
    );
    plazaMesh.receiveShadow = true;
    grp.add(plazaMesh);

    // 2. Outfield Perimeter Wall (HS = Variable-Height Chain-Link + Windscreen + Steel Posts; Pro/Col = Solid Padded Wall)
    if (isHs) {
      const hsHeightFn = (phi) => (typeof stSpec.wallHeight === 'function' ? stSpec.wallHeight(phi) : 8.0);
      const fenceTex = makeChainLinkFenceTexture(stSpec, maxAniso);
      const fenceMat = new THREE.MeshStandardMaterial({
        map: fenceTex,
        transparent: true,
        alphaTest: 0.14,
        roughness: 0.65,
        side: THREE.DoubleSide
      });
      const fenceGeom = createSweptWallGeometry(stSpec.wallDist, hsHeightFn, -0.785, 0.785, 84, 0.15);
      grp.add(new THREE.Mesh(fenceGeom, fenceMat));
      grp.add(buildTopCopingTube(stSpec.wallDist, hsHeightFn, -0.785, 0.785, 84, 0.42, wallCapMat));
      // Galvanized steel fence posts every ~12ft matching local height along LF/CF/RF
      grp.add(buildSupportColumns(stSpec.wallDist, 0.2, 0, (phi) => hsHeightFn(phi) + 0.3, -0.785, 0.785, 28, 0.24, steelMat));
    } else {
      const wallTex = makeParkWallTexture(stSpec, maxAniso);
      const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.56, side: THREE.DoubleSide });
      const wallGeom = createSweptWallGeometry(stSpec.wallDist, stSpec.wallHeight, -0.785, 0.785, 96, 3.8);
      const wallMesh = new THREE.Mesh(wallGeom, wallMat);
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      grp.add(wallMesh);
      grp.add(buildTopCopingTube(stSpec.wallDist, stSpec.wallHeight, -0.785, 0.785, 96, 0.82, yellowMat));
    }

    // Backstop Knee Wall + Netting Behind Home Plate + Smooth Sweeping Curved Foul-Line Walls + Foul Warning Track Apron
    const backstopRadius = isHs ? 44 : 56;
    const railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.68, roughness: 0.28 });
    const backstopWallMat = new THREE.MeshStandardMaterial({ color: padHex, roughness: 0.62, side: THREE.DoubleSide });
    const foulNetMat = new THREE.MeshBasicMaterial({ map: cageNetTex, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false });
    grp.add(
      new THREE.Mesh(
        createSweptWallGeometry(() => backstopRadius, () => (isHs ? 3.2 : 4.6), Math.PI * 0.72, Math.PI * 1.28, 36, 2.2),
        backstopWallMat
      )
    );
    grp.add(
      new THREE.Mesh(
        createSweptWallGeometry(() => backstopRadius + 0.4, () => (isHs ? 18 : 25), Math.PI * 0.74, Math.PI * 1.26, 28, 0.2),
        foulNetMat
      )
    );
    grp.add(buildSupportColumns(() => backstopRadius + 0.4, 0, 0, isHs ? 18.4 : 25.4, Math.PI * 0.74, Math.PI * 1.26, 7, 0.34, railMat));
    grp.add(buildTopCopingTube(() => backstopRadius + 0.4, () => (isHs ? 18.2 : 25.2), Math.PI * 0.74, Math.PI * 1.26, 28, 0.26, railMat));

    const makeCurvedFoulWallFn = (side) => (phi) => {
      const startA = 0.785;
      const endA = Math.PI * 0.72;
      const u = clamp((Math.abs(phi) - startA) / (endA - startA), 0, 1);
      const poleD = stSpec.wallDist(side * 0.785);
      const eased = u * u * (3 - 2 * u);
      const bow = Math.sin(u * Math.PI) * (isHs ? 18 : 26);
      return poleD * (1 - eased) + backstopRadius * eased + bow;
    };

    [-1, 1].forEach((side) => {
      const sPhi = side < 0 ? -Math.PI * 0.72 : 0.785;
      const ePhi = side < 0 ? -0.785 : Math.PI * 0.72;
      const foulDistFn = makeCurvedFoulWallFn(side);
      const wallH = isHs ? 4.4 : 4.8;
      const wallMat = new THREE.MeshStandardMaterial({ color: padHex, roughness: 0.62, side: THREE.DoubleSide });
      const foulWall = new THREE.Mesh(
        createSweptWallGeometry(foulDistFn, () => wallH, sPhi, ePhi, 36, isHs ? 1.4 : 2.6),
        wallMat
      );
      foulWall.receiveShadow = true;
      grp.add(foulWall);
      grp.add(buildTopCopingTube(foulDistFn, () => wallH, sPhi, ePhi, 36, 0.36, isHs ? wallCapMat : railMat));

      // Continuous clay warning track apron sweeping smoothly inside 1B & 3B foul walls
      const foulWarnMesh = new THREE.Mesh(
        createSweptStripGeometry(
          (phi) => foulDistFn(phi) - (isHs ? 9.5 : 12.0),
          (phi) => foulDistFn(phi) + 1.0,
          () => 0.032,
          () => 0.038,
          sPhi,
          ePhi,
          36
        ),
        warnMat
      );
      foulWarnMesh.receiveShadow = true;
      grp.add(foulWarnMesh);

      // Protective foul-territory netting sweeping cleanly around 1B/3B dugouts
      const netEndPhi = side < 0 ? -1.42 : 1.42;
      grp.add(
        new THREE.Mesh(
          createSweptWallGeometry(
            foulDistFn,
            () => (isHs ? 13 : 16),
            side < 0 ? -Math.PI * 0.72 : netEndPhi,
            side < 0 ? netEndPhi : Math.PI * 0.72,
            24,
            0.18
          ),
          foulNetMat
        )
      );
    });

    // 3. Sculpted Tapered Lathe Foul Poles + Mesh Screens
    const poleH = isHs ? 36 : isPro ? 78 : 66;
    const foulPoleProfile = [
      new THREE.Vector2(isHs ? 0.34 : 0.58, 0),
      new THREE.Vector2(isHs ? 0.26 : 0.42, poleH * 0.5),
      new THREE.Vector2(isHs ? 0.18 : 0.28, poleH),
      new THREE.Vector2(0, poleH + 0.5)
    ];
    const foulPoleGeom = new THREE.LatheGeometry(foulPoleProfile, 14);
    [-0.785, 0.785].forEach((phi) => {
      const d = stSpec.wallDist(phi);
      const pole = new THREE.Mesh(foulPoleGeom, yellowMat);
      pole.position.set(Math.sin(phi) * d, 0, -Math.cos(phi) * d);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(isHs ? 2.0 : 3.2, poleH * 0.74),
        new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      screen.position.set(Math.sin(phi) * (d - 1.5), poleH * 0.52, -Math.cos(phi) * (d - 1.5));
      screen.rotation.y = phi;
      grp.add(pole, screen);
    });

    // 4. Watertight Solid Stepped Stadium Bowls (Distinct Architecture Per Every Single Park — ZERO generic twins!)
    const seatsTex = isHs
      ? bleacherTex
      : makeEmptyStadiumSeatsTexture('#1e293b', chairHex, accentColor, maxAniso);
    const seatsMat = new THREE.MeshStandardMaterial({
      map: seatsTex,
      roughness: isHs ? 0.45 : 0.76,
      metalness: isHs ? 0.32 : 0.05,
      side: THREE.DoubleSide
    });
    const chairMat = new THREE.MeshStandardMaterial({ color: chairHex, roughness: 0.42, metalness: 0.12 });
    const grassBermMat = new THREE.MeshStandardMaterial({ map: turfTex, color: '#276741', roughness: 0.92, side: THREE.DoubleSide });

    const seatTransforms = [];
    const addBowlSection = (distFn, tc, customSeatMat = seatsMat, customShellMat = exteriorMat) => {
      const steps = tc.steps || 7;
      const { seatsGeom, shellGeom } = createSolidSteppedBowlParts(
        distFn,
        tc.dOff,
        tc.dSpan,
        steps,
        tc.y0,
        tc.y1,
        tc.yBase != null ? tc.yBase : 0,
        tc.startPhi,
        tc.endPhi,
        tc.slices || 40,
        tc.backDepth || 11,
        tc.rearExtraH != null ? tc.rearExtraH : 7
      );
      const sMesh = new THREE.Mesh(seatsGeom, customSeatMat);
      sMesh.receiveShadow = true;
      const shMesh = new THREE.Mesh(shellGeom, customShellMat);
      shMesh.castShadow = true;
      shMesh.receiveShadow = true;
      grp.add(sMesh, shMesh);

      if (tc.yBase && tc.yBase > 4) {
        grp.add(buildSupportColumns(distFn, tc.dOff + 6, 0, tc.yBase + 1, tc.startPhi + 0.04, tc.endPhi - 0.04, Math.max(4, Math.round((tc.endPhi - tc.startPhi) * 10)), 1.75, concreteMat));
      }

      grp.add(
        buildTopCopingTube(
          (phi) => distFn(clamp(phi, -0.785, 0.785)) + tc.dOff,
          () => tc.y0 + 1.4,
          tc.startPhi,
          tc.endPhi,
          tc.slices || 34,
          0.3,
          railMat
        )
      );

      if (!isHs && !tc.noChairs) {
        const stepD = tc.dSpan / steps;
        const stepH = (tc.y1 - tc.y0) / steps;
        for (let s = 0; s < steps; s++) {
          const dMid = tc.dOff + (s + 0.52) * stepD;
          const yStep = tc.y0 + s * stepH;
          const nChairs = Math.max(8, Math.floor((tc.endPhi - tc.startPhi) * 34));
          for (let ci = 1; ci < nChairs; ci++) {
            if (ci % 9 === 0) continue;
            const phi = tc.startPhi + (ci / nChairs) * (tc.endPhi - tc.startPhi);
            const dist = distFn(clamp(phi, -0.785, 0.785)) + dMid;
            seatTransforms.push({ x: Math.sin(phi) * dist, y: yStep + 1.25, z: -Math.cos(phi) * dist, ry: -phi });
          }
        }
      }
    };

    // --- OUTFIELD GRANDSTANDS / BERMS / DECKS PER PARK ---
    if (isHs) {
      // High School Fields: Open grass outfields, dugout benches, varsity aluminum bleachers along 1B/3B lines
      [-1, 1].forEach((side) => {
        const b1 = buildAluminumBleacherSection(58, 5, steelMat, seatsMat);
        b1.position.set(side * 68, 0, 6);
        b1.rotation.y = side * (Math.PI * 0.25);
        grp.add(b1);
      });
    } else if (id === 'sdsu') {
      // SDSU TONY GWYNN STADIUM: Aztec scarlet/black LF seating pavilion + RCF Tony Gwynn Plaza berm (leaving RF open for enclosed bullpen & Wall of Fame)
      addBowlSection(stSpec.wallDist, { startPhi: -0.77, endPhi: -0.26, dOff: 6, dSpan: 38, y0: 8, y1: 22, steps: 6, yBase: 0 });
      grp.add(buildOutfieldBerm(stSpec.wallDist, 6, 40, 2.8, 15, 0.15, 0.36, 20, grassBermMat, exteriorMat));
    } else if (id === 'sc-founders') {
      // SOUTH CAROLINA FOUNDERS PARK: Garnet & black LF/RF lower seating pavilions + berm
      addBowlSection(stSpec.wallDist, { startPhi: -0.77, endPhi: -0.34, dOff: 6, dSpan: 38, y0: 8, y1: 24, steps: 6, yBase: 0 });
      addBowlSection(stSpec.wallDist, { startPhi: 0.34, endPhi: 0.77, dOff: 6, dSpan: 34, y0: 8, y1: 20, steps: 5, yBase: 0 });
    } else if (id === 'vandy') {
      // VANDERBILT HAWKINS FIELD: Clean 35-ft LF Monster backed by dark brick athletic complex (NO fake Monster top seats!) + RCF Commodore bleachers
      const vandyMonsterFacade = new THREE.Mesh(
        createSweptWallGeometry((phi) => stSpec.wallDist(clamp(phi, -0.785, 0.785)) + 14, () => 43, -0.77, -0.26, 24, 16),
        new THREE.MeshStandardMaterial({ map: makeMasonryTexture('#5c2d23', '#cbd5e1', false, maxAniso), roughness: 0.78, side: THREE.DoubleSide })
      );
      grp.add(vandyMonsterFacade);
      addBowlSection(stSpec.wallDist, { startPhi: 0.24, endPhi: 0.77, dOff: 8, dSpan: 36, y0: 8, y1: 22, steps: 6, yBase: 0 });
    } else if (id === 'pk-park') {
      // OREGON PK PARK: Lush emerald grass berms behind LF/CF + cozy Ducks bullpen terrace
      grp.add(buildOutfieldBerm(stSpec.wallDist, 6, 44, 3.0, 16, -0.75, -0.20, 28, grassBermMat, concreteMat));
      grp.add(buildOutfieldBerm(stSpec.wallDist, 6, 44, 3.0, 16, 0.20, 0.75, 28, grassBermMat, concreteMat));
    } else if (id === 'stanford') {
      // STANFORD SUNKEN DIAMOND: Authentic continuous sunken grass berm amphitheater sweeping across the entire outfield
      grp.add(buildOutfieldBerm(stSpec.wallDist, 5, 52, 2.5, 21, -0.78, 0.78, 56, grassBermMat, exteriorMat));
    } else if (id === 'ucsb' || id === 'cal-poly' || id === 'usd' || id === 'tcu' || id === 'byu' || id === 'app-state' || id === 'ucla') {
      // Open college outfield sightlines
      grp.add(buildOutfieldBerm(stSpec.wallDist, 6, 36, 2.0, 12, -0.74, -0.22, 24, grassBermMat, concreteMat));
      grp.add(buildOutfieldBerm(stSpec.wallDist, 6, 36, 2.0, 12, 0.22, 0.74, 24, grassBermMat, concreteMat));
    } else if (id === 'fenway') {
      // FENWAY PARK: Solid Green Monster Top Seats ON TOP of 37-ft LF wall + Low Cozy Right-Center/Right Field Bleachers
      addBowlSection(stSpec.wallDist, { startPhi: -0.77, endPhi: -0.26, dOff: 4, dSpan: 24, y0: 38, y1: 48, yBase: 37, steps: 4, backDepth: 5, rearExtraH: 4 });
      addBowlSection(stSpec.wallDist, { startPhi: 0.08, endPhi: 0.77, dOff: 7, dSpan: 48, y0: 8, y1: 28, steps: 8, yBase: 0 });
    } else if (id === 'petco') {
      // PETCO PARK: LF & RF sandstone bowls flanking Western Metal + Park at the Park lawn + LF/RF 2nd Upper Porch!
      addBowlSection(stSpec.wallDist, { startPhi: -0.56, endPhi: -0.22, dOff: 10, dSpan: 38, y0: 10, y1: 27, steps: 6, yBase: 0 });
      addBowlSection(stSpec.wallDist, { startPhi: -0.56, endPhi: -0.24, dOff: 52, dSpan: 34, y0: 32, y1: 50, yBase: 28, steps: 5 });
      grp.add(buildOutfieldBerm(stSpec.wallDist, 8, 56, 3.0, 22, -0.18, 0.20, 26, grassBermMat, exteriorMat));
      addBowlSection(stSpec.wallDist, { startPhi: 0.22, endPhi: 0.77, dOff: 10, dSpan: 38, y0: 10, y1: 27, steps: 6, yBase: 0 });
      addBowlSection(stSpec.wallDist, { startPhi: 0.24, endPhi: 0.77, dOff: 52, dSpan: 34, y0: 32, y1: 50, yBase: 28, steps: 5 });
    } else if (id === 'coors') {
      // COORS FIELD: LF Lower/Upper Decks + Tiered CF Rockpile Flanking Cascade + RF Lower & "The Rooftop" Party Deck w/ Forest-Green Steel Roof!
      addBowlSection(stSpec.wallDist, { startPhi: -0.77, endPhi: -0.21, dOff: 10, dSpan: 40, y0: 10, y1: 29, steps: 7, yBase: 0 });
      addBowlSection(stSpec.wallDist, { startPhi: -0.76, endPhi: -0.22, dOff: 55, dSpan: 36, y0: 35, y1: 56, yBase: 30, steps: 6 });
      // Center-Field Rockpile tiered bleacher wings flanking the Cascade Waterfall
      addBowlSection(stSpec.wallDist, { startPhi: -0.20, endPhi: -0.09, dOff: 16, dSpan: 44, y0: 14, y1: 35, steps: 6, yBase: 6, slices: 14 });
      addBowlSection(stSpec.wallDist, { startPhi: 0.09, endPhi: 0.20, dOff: 16, dSpan: 44, y0: 14, y1: 35, steps: 6, yBase: 6, slices: 14 });
      addBowlSection(stSpec.wallDist, { startPhi: 0.21, endPhi: 0.77, dOff: 10, dSpan: 40, y0: 10, y1: 29, steps: 7, yBase: 0 });
      // RF "The Rooftop" tiered pavilion deck + cantilevered forest-green steel roof & pergola
      addBowlSection(stSpec.wallDist, { startPhi: 0.22, endPhi: 0.76, dOff: 54, dSpan: 40, y0: 35, y1: 54, yBase: 30, steps: 5 });
      const coorsGreenSteelMat = new THREE.MeshStandardMaterial({ color: '#164e34', roughness: 0.42, metalness: 0.48 });
      const cedarDeckMat = new THREE.MeshStandardMaterial({ color: '#7c4a26', roughness: 0.82, side: THREE.DoubleSide });
      const rooftopFloor = new THREE.Mesh(
        createSweptStripGeometry((phi) => stSpec.wallDist(clamp(phi, -0.785, 0.785)) + 50, (phi) => stSpec.wallDist(clamp(phi, -0.785, 0.785)) + 92, () => 34.5, () => 34.5, 0.23, 0.75, 26),
        cedarDeckMat
      );
      const rooftopCanopy = new THREE.Mesh(
        createSweptStripGeometry((phi) => stSpec.wallDist(clamp(phi, -0.785, 0.785)) + 54, (phi) => stSpec.wallDist(clamp(phi, -0.785, 0.785)) + 94, () => 56, () => 58, 0.24, 0.74, 26),
        coorsGreenSteelMat
      );
      grp.add(rooftopFloor, rooftopCanopy);
      grp.add(buildSupportColumns(stSpec.wallDist, 72, 34, 57, 0.25, 0.73, 8, 1.15, coorsGreenSteelMat));
      grp.add(buildTopCopingTube((phi) => stSpec.wallDist(clamp(phi, -0.785, 0.785)) + 54, () => 56, 0.24, 0.74, 24, 0.95, coorsGreenSteelMat));
      const umbPurpleMat = new THREE.MeshStandardMaterial({ color: '#6d28d9', roughness: 0.55, side: THREE.DoubleSide });
      const umbGreenMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.55, side: THREE.DoubleSide });
      for (let ui = 0; ui < 6; ui++) {
        const uphi = 0.27 + ui * 0.088;
        const ud = stSpec.wallDist(uphi) + 64 + (ui % 2) * 14;
        const ux = Math.sin(uphi) * ud;
        const uz = -Math.cos(uphi) * ud;
        const uy = 38 + (ui % 2) * 5;
        const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 8, 8), coorsGreenSteelMat);
        uPole.position.set(ux, uy + 4, uz);
        const uCanopy = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.4, 8, 1, true), ui % 2 === 0 ? umbPurpleMat : umbGreenMat);
        uCanopy.position.set(ux, uy + 8.4, uz);
        grp.add(uPole, uCanopy);
      }
    } else if (id === 'oracle') {
      // ORACLE PARK: Deep LF Lower & Upper Deck + Pierced Brick RF Arcade Opening onto McCovey Cove!
      addBowlSection(stSpec.wallDist, { startPhi: -0.76, endPhi: -0.14, dOff: 10, dSpan: 40, y0: 10, y1: 28, steps: 7, yBase: 0 });
      addBowlSection(stSpec.wallDist, { startPhi: -0.76, endPhi: -0.16, dOff: 54, dSpan: 32, y0: 34, y1: 52, yBase: 30, steps: 5 });
      const rfArcade = new THREE.Mesh(
        createSweptStripGeometry((phi) => stSpec.wallDist(phi) + 4, (phi) => stSpec.wallDist(phi) + 22, () => 24, () => 24, 0.34, 0.78, 22),
        exteriorMat
      );
      grp.add(rfArcade);
    } else if (id === 'wrigley') {
      // WRIGLEY FIELD: Compact Vintage Single-Tier Waveland/Sheffield Green Outfield Bleachers framing the CF Manual Scoreboard
      addBowlSection(stSpec.wallDist, { startPhi: -0.76, endPhi: -0.24, dOff: 8, dSpan: 44, y0: 12, y1: 32, steps: 7, yBase: 0 });
      addBowlSection(stSpec.wallDist, { startPhi: 0.24, endPhi: 0.76, dOff: 8, dSpan: 44, y0: 12, y1: 32, steps: 7, yBase: 0 });
    } else {
      // YANKEE STADIUM: Monumental Two-Tier Wrapped Stadium Bowl synced 1:1 with physics.js (dOff: 64)!
      addBowlSection(stSpec.wallDist, { startPhi: -0.78, endPhi: -0.16, dOff: 10, dSpan: 44, y0: 9.5, y1: 31, steps: 7, yBase: 0 });
      addBowlSection(stSpec.wallDist, { startPhi: 0.16, endPhi: 0.78, dOff: 10, dSpan: 44, y0: 9.5, y1: 31, steps: 7, yBase: 0 });
      addBowlSection(stSpec.wallDist, { startPhi: -0.78, endPhi: -0.22, dOff: 64, dSpan: 40, y0: 41, y1: 63, yBase: 36, steps: 6 });
      addBowlSection(stSpec.wallDist, { startPhi: 0.22, endPhi: 0.78, dOff: 64, dSpan: 40, y0: 41, y1: 63, yBase: 36, steps: 6 });
    }

    // --- SOLID INFIELD & HOME-PLATE GRANDSTAND COMPLEX ---
    const infRadiusFn = () => (isPro ? 62 : 56);
    if (isHs) {
      // Sculpted Varsity Press Box Booth behind Home Plate backstop (ExtrudeGeometry + Gabled Roof Canopy + Mullioned Windows)
      const hsPressGrp = new THREE.Group();
      hsPressGrp.position.set(0, 0, 56);
      [-10.5, 10.5].forEach((cx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 11.4, 12), steelMat);
        col.position.set(cx, 5.7, 0);
        hsPressGrp.add(col);
      });
      const boothBody = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(26, 9.6, 1.1), {
          depth: 12,
          bevelEnabled: true,
          bevelThickness: 0.35,
          bevelSize: 0.35,
          bevelSegments: 2
        }),
        hsPressMat
      );
      boothBody.position.set(0, 15.6, -6.0);
      const boothWin = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(22, 4.2, 0.5), { depth: 0.4, bevelEnabled: false }),
        glassMat
      );
      boothWin.position.set(0, 16.3, -6.45);
      // Gabled hipped roof cap (non-blocky!)
      const gablePts = new THREE.Shape();
      gablePts.moveTo(-15.5, 0);
      gablePts.lineTo(15.5, 0);
      gablePts.lineTo(0, 4.2);
      gablePts.closePath();
      const boothRoof = new THREE.Mesh(
        new THREE.ExtrudeGeometry(gablePts, { depth: 15.5, bevelEnabled: true, bevelThickness: 0.28, bevelSize: 0.28, bevelSegments: 2 }),
        new THREE.MeshStandardMaterial({ color: padHex, roughness: 0.48 })
      );
      boothRoof.position.set(0, 20.4, -7.75);
      hsPressGrp.add(boothBody, boothWin, boothRoof);
      grp.add(hsPressGrp);
    } else {
      // Watertight Solid Closed Stepped Infield Bowl curving smoothly from 1B corner (0.54*PI) around Home Plate (PI) to 3B corner (1.46*PI)
      addBowlSection(infRadiusFn, {
        startPhi: Math.PI * 0.54,
        endPhi: Math.PI * 1.46,
        dOff: 0,
        dSpan: isPro ? 58 : 48,
        y0: 4.5,
        y1: isPro ? 30 : 25,
        yBase: 0,
        steps: isPro ? 9 : 7,
        slices: 44,
        backDepth: 14,
        rearExtraH: 8,
        noChairs: true
      });

      // Wrap-Around Press Box & Luxury Suite Glass Mezzanine Behind Home Plate
      const suiteR = infRadiusFn() + (isPro ? 52 : 42);
      const suiteY = isPro ? 30 : 25;
      grp.add(
        new THREE.Mesh(
          createSweptWallGeometry(() => suiteR, () => 11, Math.PI * 0.72, Math.PI * 1.28, 32, 12),
          exteriorMat
        )
      );
      const suiteGlass = new THREE.Mesh(
        createSweptWallGeometry(() => suiteR - 0.5, () => 5.5, Math.PI * 0.75, Math.PI * 1.25, 28, 0.4),
        glassMat
      );
      suiteGlass.position.y = suiteY + 3.2;
      grp.add(suiteGlass);

      // Smooth Baseline Concave Interpolation so 1B & 3B grandstands seamlessly bridge Infield Corner -> Foul Pole!
      const baselineDistFn = (phi) => {
        const aPhi = Math.abs(phi);
        const startA = 0.79;
        const endA = Math.PI * 0.55;
        const u = clamp((aPhi - startA) / (endA - startA), 0, 1);
        const poleD = stSpec.wallDist(phi >= 0 ? 0.785 : -0.785);
        const cornerD = infRadiusFn();
        // Smooth foul-line apron curve that stays just outside foul territory
        return poleD * Math.pow(1 - u, 1.35) + cornerD * (1 - Math.pow(1 - u, 1.35)) + 16;
      };

      // Close 3B (-1.72..-0.79) and 1B (+0.79..+1.72) Seating Wings so ZERO hollow gaps exist behind left & right seats!
      addBowlSection(baselineDistFn, {
        startPhi: -Math.PI * 0.55,
        endPhi: -0.79,
        dOff: 0,
        dSpan: isPro ? 52 : 42,
        y0: 5.5,
        y1: isPro ? 30 : 24,
        yBase: 0,
        steps: isPro ? 8 : 6,
        slices: 26,
        backDepth: 12,
        rearExtraH: 7
      });
      addBowlSection(baselineDistFn, {
        startPhi: 0.79,
        endPhi: Math.PI * 0.55,
        dOff: 0,
        dSpan: isPro ? 52 : 42,
        y0: 5.5,
        y1: isPro ? 30 : 24,
        yBase: 0,
        steps: isPro ? 8 : 6,
        slices: 26,
        backDepth: 12,
        rearExtraH: 7
      });

      // Architectural Grandstand Rear Facade Wall Behind Infield & 1B/3B Seating ONLY — keeps ALL outfields open to mountains, bays & skylines!
      const grandstandPerimeterR = () => infRadiusFn() + (isPro ? 96 : 62);
      const wingPerimeterR = (phi) => baselineDistFn(phi) + (isPro ? 58 : 48);
      const wallH = isPro ? 44 : 30;
      const rearGrandstandWall = new THREE.Mesh(
        createSweptWallGeometry(grandstandPerimeterR, () => wallH, Math.PI * 0.54, Math.PI * 1.46, 52, 8),
        exteriorMat
      );
      rearGrandstandWall.castShadow = true;
      rearGrandstandWall.receiveShadow = true;
      grp.add(rearGrandstandWall);
      grp.add(buildTopCopingTube(grandstandPerimeterR, () => wallH + 0.5, Math.PI * 0.54, Math.PI * 1.46, 52, 1.3, masonryTex ? concreteMat : railMat));
      grp.add(buildSupportColumns(grandstandPerimeterR, -4, 0, wallH, Math.PI * 0.56, Math.PI * 1.44, 18, 1.9, concreteMat));
      [[-Math.PI * 0.55, -0.79], [0.79, Math.PI * 0.55]].forEach(([wStart, wEnd]) => {
        const wingWall = new THREE.Mesh(
          createSweptWallGeometry(wingPerimeterR, () => wallH * 0.86, wStart, wEnd, 24, 6),
          exteriorMat
        );
        wingWall.castShadow = true;
        grp.add(wingWall);
        grp.add(buildTopCopingTube(wingPerimeterR, () => wallH * 0.86 + 0.4, wStart, wEnd, 24, 1.1, concreteMat));
      });

      // Park-Specific Infield Grandstand Upper Deck / Signature Canopy Roof
      if (isPro) {
        addBowlSection(infRadiusFn, { startPhi: Math.PI * 0.54, endPhi: Math.PI * 1.46, dOff: 58, dSpan: 44, y0: 41, y1: 66, yBase: 36, steps: 7, slices: 38, noChairs: true });
        if (id === 'coors') {
          // Coors Field iconic Mile-High Purple Row 20 fascia ribbon + Forest-Green structural trusses
          const purpleRowMat = new THREE.MeshStandardMaterial({ color: '#6d28d9', roughness: 0.42 });
          const homeRibbon = new THREE.Mesh(
            createSweptWallGeometry(() => infRadiusFn() + 74, () => 1.7, Math.PI * 0.55, Math.PI * 1.45, 38, 1.4),
            purpleRowMat
          );
          homeRibbon.position.y = 48.5;
          const lfRibbon = new THREE.Mesh(
            createSweptWallGeometry((phi) => stSpec.wallDist(clamp(phi, -0.785, 0.785)) + 68, () => 1.6, -0.75, -0.24, 24, 1.2),
            purpleRowMat
          );
          lfRibbon.position.y = 43.5;
          const trussMat = new THREE.MeshStandardMaterial({ color: '#164e34', roughness: 0.4, metalness: 0.5 });
          grp.add(homeRibbon, lfRibbon);
          grp.add(buildSupportColumns(infRadiusFn, 60, 62, 76, Math.PI * 0.60, Math.PI * 1.40, 14, 1.05, trussMat));
          grp.add(buildTopCopingTube(() => infRadiusFn() + 58, () => 74.5, Math.PI * 0.58, Math.PI * 1.42, 42, 1.15, trussMat));
        }
        const roofHex =
          id === 'fenway'
            ? '#1e3a2f'
            : id === 'wrigley'
              ? '#14532d'
              : id === 'petco'
                ? '#e2e8f0'
                : id === 'coors'
                  ? '#164e34'
                  : '#0f172a';
        grp.add(
          new THREE.Mesh(
            createSweptStripGeometry(() => infRadiusFn() + 56, () => infRadiusFn() + 114, () => 74, () => 78, Math.PI * 0.58, Math.PI * 1.42, 42),
            new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.45, side: THREE.DoubleSide })
          )
        );
      } else {
        const canopyColor =
          id === 'pk-park' || id === 'byu'
            ? '#f1f5f9'
            : id === 'sdsu'
              ? '#111827'
              : id === 'sc-founders'
                ? '#73000a'
                : id === 'stanford'
                  ? '#8c1515'
                  : id === 'ucsb'
                    ? '#003660'
                    : id === 'tcu'
                      ? '#4d1979'
                      : id === 'app-state'
                        ? '#27272a'
                        : '#154734';
        const infRoof = new THREE.Mesh(
          createSweptStripGeometry(() => infRadiusFn() + 34, () => infRadiusFn() + 68, () => 40, () => 44, Math.PI * 0.62, Math.PI * 1.38, 36),
          new THREE.MeshStandardMaterial({ color: canopyColor, roughness: 0.42, side: THREE.DoubleSide })
        );
        grp.add(infRoof);
        grp.add(buildSupportColumns(infRadiusFn, 56, 25, 43, Math.PI * 0.66, Math.PI * 1.34, 9, 1.35, steelMat));
      }
    }

    if (seatTransforms.length > 0) {
      const chairShape = makeRoundedRectShape(2.4, 2.3, 0.45);
      const chairGeom = new THREE.ExtrudeGeometry(chairShape, {
        depth: 0.48,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.08,
        bevelSegments: 2
      });
      const chairInst = new THREE.InstancedMesh(chairGeom, chairMat, seatTransforms.length);
      const cDummy = new THREE.Object3D();
      seatTransforms.forEach((stf, idx) => {
        cDummy.position.set(stf.x, stf.y, stf.z);
        cDummy.rotation.set(0.14, stf.ry, 0);
        cDummy.updateMatrix();
        chairInst.setMatrixAt(idx, cDummy.matrix);
      });
      chairInst.instanceMatrix.needsUpdate = true;
      chairInst.computeBoundingSphere();
      grp.add(chairInst);
    }

    // 5. Enclosed Foul Territory Warmup Bullpen Pads + Double Mounds & Plates (Zero floating dirt on open grass)
    const bpTurfMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.88 });
    const bpFrameMat = new THREE.MeshStandardMaterial({ color: padHex, roughness: 0.65 });
    [-1, 1].forEach((side) => {
      const bpGrp = new THREE.Group();
      bpGrp.position.set(side * (isHs ? 96 : 122), 0, -104);
      bpGrp.rotation.y = side * (Math.PI / 4);
      const bpPad = new THREE.Mesh(new THREE.PlaneGeometry(14, 44), bpTurfMat);
      bpPad.rotation.x = -Math.PI / 2;
      bpPad.position.y = 0.034;
      const bpCurb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 45), bpFrameMat);
      bpCurb.position.set(-side * 7.2, 0.7, 0);
      bpGrp.add(bpPad, bpCurb);
      [-8, 8].forEach((mz) => {
        const bpM = new THREE.Mesh(new THREE.LatheGeometry(moundPts, 16), dirtMat);
        bpM.scale.set(0.56, 0.68, 0.56);
        bpM.position.set(0, 0.03, mz);
        const bpP = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.42), baseMat);
        bpP.rotation.x = -Math.PI / 2;
        bpP.position.set(0, 0.62, mz);
        const bpHome = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.05, 5), baseMat);
        bpHome.position.set(0, 0.06, mz + (mz < 0 ? -12 : 12));
        bpGrp.add(bpM, bpP, bpHome);
      });
      grp.add(bpGrp);
    });

    // 6. Sculpted LED Stadium Light Towers
    const towerAngles = isHs ? [-0.55, 0.55] : [-0.64, -0.35, -0.1, 0.1, 0.35, 0.64];
    const lightGroup = buildStadiumLightTowers(stSpec, towerAngles, concreteMat, steelMat);
    if (isHs) lightGroup.scale.set(1, 0.72, 1);
    grp.add(lightGroup);
    grp.userData.lightGroup = lightGroup;

    // 7. Crisp High-Contrast CF Batter's Eye (Essential for picking up white baseball seams on EVERY park!) + Scoreboards
    const cfDist = stSpec.wallDist(0);
    const buildBattersEye = (width, height, distFromOrigin, eyeColorHex, isHedge = false) => {
      const beGrp = new THREE.Group();
      beGrp.position.set(0, 0, -distFromOrigin);
      const matteMat = new THREE.MeshStandardMaterial({
        color: eyeColorHex,
        roughness: 0.96,
        metalness: 0.0
      });
      const frameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.65 });
      const centerFace = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(width * 0.64, height, 1.4), {
          depth: 4.5,
          bevelEnabled: true,
          bevelThickness: 0.5,
          bevelSize: 0.5,
          bevelSegments: 2
        }),
        matteMat
      );
      centerFace.position.set(0, height * 0.5, 0);
      beGrp.add(centerFace);

      // Angled Wing Baffles framing the Batter's Eye cleanly without boxy look
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(
          new THREE.ExtrudeGeometry(makeRoundedRectShape(width * 0.24, height * 0.92, 1.2), {
            depth: 3.8,
            bevelEnabled: true,
            bevelThickness: 0.4,
            bevelSize: 0.4,
            bevelSegments: 2
          }),
          matteMat
        );
        wing.position.set(side * (width * 0.39), height * 0.46, 2.8);
        wing.rotation.y = -side * 0.24;
        beGrp.add(wing);
      });
      if (isHedge) {
        // Terraced sculpted hedge planters on Batter's Eye
        const planter = new THREE.Mesh(new THREE.BoxGeometry(width + 8, 4.2, 12), concreteMat);
        planter.position.set(0, 2.1, 4.5);
        beGrp.add(planter);
      } else {
        const headerCap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.68, 1.8, 5.4), frameMat);
        headerCap.position.set(0, height + 0.9, 2.2);
        beGrp.add(headerCap);
      }
      return beGrp;
    };

    const hsBoardSpecs = {
      'hs-granite': ['SYCUAN · GRANITE HILLS', 'EAGLES BASEBALL · 388 CF', '#0f172a', '#cbd5e1'],
      'hs-grossmont': ['GROSSMONT FOOTHILLERS', 'GIZONI FIELD · 395 CF', '#0f172a', '#facc15'],
      'hs-valhalla': ['VALHALLA NORSEMEN', 'EL CAJON · 382 CF', '#172554', '#fbbf24'],
      'hs-corona': ['CORONA PANTHERS', 'LYLE WILKERSON FIELD · 380 CF', '#0f172a', '#facc15'],
      'hs-monte-vista': ['MONTE VISTA MONARCHS', 'SPRING VALLEY · 385 CF', '#450a0a', '#fde68a'],
      'hs-santana': ['SANTANA SULTANS', 'SANTEE · 376 CF', '#3b0764', '#f8fafc'],
      'hs-poway': ['POWAY TITANS', 'TITAN FIELD · 380 CF', '#0f172a', '#93c5fd'],
      'hs-tp': ['TORREY PINES FALCONS', 'FALCONS FIELD · 384 CF', '#450a0a', '#f8fafc'],
      'hs-cchs': ['CATHEDRAL CATHOLIC DONS', 'MANCHESTER FIELD · 382 CF', '#450a0a', '#facc15'],
      'hs-eastlake': ['EASTLAKE TITANS', 'CHULA VISTA · 385 CF', '#0f172a', '#60a5fa'],
      'hs-rb': ['RANCHO BERNARDO BRONCOS', 'SAN DIEGO · 385 CF', '#0f172a', '#93c5fd']
    };
    const boardTex = isHs
      ? (() => {
          const [hdr, sub, bgH, acH] = hsBoardSpecs[id] || [stSpec.name.toUpperCase(), stSpec.dimsLabel, padHex, accentColor];
          return makeHsScoreboardTexture(hdr, sub, bgH, acH, maxAniso);
        })()
      : makeCollegeVideoboardTexture(
          stSpec.name.toUpperCase(),
          stSpec.dimsLabel,
          isPro ? 'MLB BALLPARK VIDEOBOARD' : 'NCAA D1 STADIUM VIDEOBOARD',
          padHex,
          accentColor,
          maxAniso,
          isPro ? 'MLB BALLPARK VIDEOBOARD' : 'NCAA D1 STADIUM VIDEOBOARD'
        );

    const buildVideoboardAt = (x, y, z, w, h, ry = 0, pylonMat = concreteMat, customTex = boardTex) => {
      const sb = new THREE.Group();
      sb.position.set(x, y, z);
      sb.rotation.y = ry;
      const frame = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(w, h, 3.2), {
          depth: 3.5,
          bevelEnabled: true,
          bevelThickness: 0.6,
          bevelSize: 0.6,
          bevelSegments: 2
        }),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.68, metalness: 0.25 })
      );
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 7, h - 5), new THREE.MeshBasicMaterial({ map: customTex, fog: false }));
      face.position.z = 4.35;
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, y * 1.15, 10), pylonMat);
      pL.position.set(-w * 0.28, -y * 0.56, 1.6);
      const pR = pL.clone();
      pR.position.x = w * 0.28;
      sb.add(frame, face, pL, pR);
      if (customTex && customTex.userData && customTex.userData.boardMeta) {
        sb.userData.boardMeta = customTex.userData.boardMeta;
      }
      return sb;
    };

    // Photo-Verified Per-Park Scoreboard & Batter's Eye Placement across ALL 29 Outdoor Ballparks
    const PARK_BOARD_CONFIG = {
      fenway: { eye: false, sbPhi: 0.02, sbW: 66, sbH: 24, sbY: 42, frameHex: '#143123' },
      petco: { eye: true, eyeW: 62, eyeH: 22, eyeHex: '#0b131e', sbPhi: -0.40, sbW: 94, sbH: 46, sbY: 64, frameHex: '#0f172a' },
      coors: { eye: true, eyeW: 72, eyeH: 25, eyeHex: '#0f2d1d', sbPhi: -0.38, sbW: 86, sbH: 44, sbY: 62, frameHex: '#164e34' },
      oracle: { eye: true, eyeW: 74, eyeH: 24, eyeHex: '#0b131e', sbPhi: -0.02, sbW: 88, sbH: 38, sbY: 56, frameHex: '#0f172a' },
      yankee: { eye: true, eyeW: 88, eyeH: 30, eyeHex: '#091524', sbPhi: 0.0, sbW: 98, sbH: 42, sbY: 66, frameHex: '#0f172a' },
      sdsu: { eye: true, eyeW: 68, eyeH: 22, eyeHex: '#090f16', sbPhi: 0.34, sbW: 68, sbH: 34, sbY: 42, frameHex: '#18181b' },
      ucsb: { eye: true, eyeW: 54, eyeH: 17, eyeHex: '#0c2c1b', sbPhi: -0.44, sbW: 52, sbH: 24, sbY: 30, frameHex: '#003660' },
      'cal-poly': { eye: true, eyeW: 52, eyeH: 20, eyeHex: '#12291c', sbPhi: 0.44, sbW: 50, sbH: 24, sbY: 30, frameHex: '#14442b' },
      stanford: { eye: true, eyeW: 56, eyeH: 16, eyeHex: '#103421', sbPhi: 0.19, sbW: 48, sbH: 18, sbY: 22, frameHex: '#14442b' },
      'sc-founders': { eye: true, eyeW: 64, eyeH: 22, eyeHex: '#0c1f16', sbPhi: -0.54, sbW: 64, sbH: 32, sbY: 42, frameHex: '#73000a' },
      tcu: { eye: true, eyeW: 64, eyeH: 22, eyeHex: '#102418', sbPhi: -0.44, sbW: 62, sbH: 32, sbY: 42, frameHex: '#4d1979' },
      ucla: { eye: true, eyeW: 60, eyeH: 20, eyeHex: '#0f281d', sbPhi: 0.17, sbW: 56, sbH: 26, sbY: 34, frameHex: '#003b5c' },
      'app-state': { eye: false, sbPhi: 0.56, sbW: 42, sbH: 20, sbY: 26, frameHex: '#18181b' },
      vandy: { eye: true, eyeW: 64, eyeH: 22, eyeHex: '#18181b', sbPhi: -0.48, sbW: 80, sbH: 34, sbY: 64, frameHex: '#1c1917' },
      byu: { eye: false, sbPhi: -0.36, sbW: 48, sbH: 22, sbY: 28, frameHex: '#002e5d' },
      usd: { eye: true, eyeW: 70, eyeH: 26, eyeHex: '#0f2847', sbPhi: -0.45, sbW: 44, sbH: 22, sbY: 30, frameHex: '#09182e' },
      'pk-park': { eye: true, eyeW: 72, eyeH: 26, eyeHex: '#092416', sbPhi: -0.44, sbW: 78, sbH: 34, sbY: 44, frameHex: '#0f281d' },
      'hs-corona': { eye: true, eyeW: 48, eyeH: 18, eyeHex: '#111827', sbPhi: -0.50, sbW: 40, sbH: 18, sbY: 22, frameHex: '#b91c1c' },
      'hs-eastlake': { eye: false, sbPhi: 0.42, sbW: 36, sbH: 16, sbY: 20, frameHex: '#1e3a8a' },
      'hs-rb': { eye: false, sbPhi: -0.38, sbW: 36, sbH: 16, sbY: 20, frameHex: '#0f294a' },
      'hs-cchs': { eye: false, sbPhi: -0.52, sbW: 36, sbH: 16, sbY: 20, frameHex: '#b91c1c' },
      'hs-tp': { eye: false, sbPhi: 0.42, sbW: 36, sbH: 16, sbY: 20, frameHex: '#23423a' },
      'hs-monte-vista': { eye: false, sbPhi: 0.36, sbW: 36, sbH: 16, sbY: 20, frameHex: '#7f1d1d' },
      'hs-poway': { eye: false, sbPhi: -0.18, sbW: 38, sbH: 17, sbY: 21, frameHex: '#1e3a8a' },
      'hs-granite': { eye: false, sbPhi: -0.22, sbW: 32, sbH: 15, sbY: 18, frameHex: '#0f172a' },
      'hs-santana': { eye: false, sbPhi: -0.34, sbW: 36, sbH: 16, sbY: 20, frameHex: '#18181b' },
      'hs-grossmont': { eye: false, sbPhi: -0.44, sbW: 32, sbH: 14, sbY: 16, frameHex: '#1e3a8a' },
      'hs-valhalla': { eye: false, sbPhi: 0.24, sbW: 36, sbH: 17, sbY: 21, frameHex: '#1e3a8a' }
    };

    if (id === 'wrigley') {
      // Sculpted dark ivy CF Batter's Eye right beneath classic green manual scoreboard
      grp.add(buildBattersEye(80, 28, cfDist + 12, '#092415', true));
      const wrigBoard = new THREE.Group();
      wrigBoard.position.set(0, 52, -(cfDist + 24));
      const wbBody = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(84, 34, 1.5), { depth: 4, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.5, bevelSegments: 2 }),
        new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.58 })
      );
      const wbFace = new THREE.Mesh(new THREE.PlaneGeometry(76, 28), new THREE.MeshBasicMaterial({ map: boardTex, fog: false }));
      wbFace.position.z = 4.75;
      const clockFace = new THREE.Mesh(new THREE.CircleGeometry(7.5, 24), new THREE.MeshBasicMaterial({ color: '#fef9c3' }));
      clockFace.position.set(0, 23.5, 2.2);
      const clockRim = new THREE.Mesh(new THREE.TorusGeometry(7.8, 1.1, 8, 24), new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.4 }));
      clockRim.position.set(0, 23.5, 2.2);
      const handH = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.8, 0.4), new THREE.MeshBasicMaterial({ color: '#0f172a' }));
      handH.position.set(1.2, 24.8, 2.5);
      handH.rotation.z = -0.6;
      wrigBoard.add(wbBody, wbFace, clockFace, clockRim, handH);
      grp.add(wrigBoard);
      if (boardTex && boardTex.userData && boardTex.userData.boardMeta) {
        grp.userData.boardMeta = boardTex.userData.boardMeta;
      }
    } else if (PARK_BOARD_CONFIG[id]) {
      const cfg = PARK_BOARD_CONFIG[id];
      if (cfg.eye) {
        grp.add(buildBattersEye(cfg.eyeW, cfg.eyeH, cfDist + (isHs ? 8 : 12), cfg.eyeHex, id === 'coors'));
      }
      const sbD = stSpec.wallDist(cfg.sbPhi) + (isHs ? 20 : 28);
      const sbMat = cfg.frameHex ? new THREE.MeshStandardMaterial({ color: cfg.frameHex, roughness: 0.48, metalness: 0.25 }) : steelMat;
      const mainBoard = buildVideoboardAt(Math.sin(cfg.sbPhi) * sbD, cfg.sbY, -Math.cos(cfg.sbPhi) * sbD, cfg.sbW, cfg.sbH, -cfg.sbPhi, sbMat);
      if (id === 'coors') {
        // Coors Field iconic Rockies jagged mountain crest crown atop LF main videoboard
        const crestShape = new THREE.Shape();
        crestShape.moveTo(-42, 0);
        crestShape.lineTo(-24, 9);
        crestShape.lineTo(-10, 4);
        crestShape.lineTo(0, 14);
        crestShape.lineTo(14, 5);
        crestShape.lineTo(28, 10);
        crestShape.lineTo(42, 0);
        crestShape.closePath();
        const crestMesh = new THREE.Mesh(
          new THREE.ExtrudeGeometry(crestShape, { depth: 3.0, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 2 }),
          new THREE.MeshStandardMaterial({ color: '#6d28d9', roughness: 0.38, metalness: 0.2 })
        );
        crestMesh.position.set(0, cfg.sbH * 0.5 + 0.5, 0.2);
        mainBoard.add(crestMesh);
      } else if (id === 'sc-founders') {
        // South Carolina Founders Park iconic garnet crown + clock crest atop LF videoboard
        const scClock = new THREE.Mesh(new THREE.CircleGeometry(5.4, 20), new THREE.MeshBasicMaterial({ color: '#fef9c3', fog: false }));
        scClock.position.set(0, cfg.sbH * 0.5 + 5.8, 2.2);
        const scClockRim = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.85, 8, 20), new THREE.MeshStandardMaterial({ color: '#73000a', roughness: 0.4 }));
        scClockRim.position.set(0, cfg.sbH * 0.5 + 5.8, 2.2);
        mainBoard.add(scClock, scClockRim);
      }
      grp.add(mainBoard);
      if (mainBoard.userData && mainBoard.userData.boardMeta) {
        grp.userData.boardMeta = mainBoard.userData.boardMeta;
      }
    }

    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4b3626', roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });

    const addTurfDecal = (tex, x, z, w, h, rotY = 0) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = rotY;
      m.position.set(x, 0.058, z);
      grp.add(m);
    };

    const addBuilding = (x, z, w, d, h, mat, roofHex, ry = 0) => {
      const bGrp = new THREE.Group();
      bGrp.position.set(x, 0, z);
      bGrp.rotation.y = ry;
      // Beveled architectural body with recessed facade cornice
      const body = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(w, h, Math.min(2.2, w * 0.08)), {
          depth: d,
          bevelEnabled: true,
          bevelThickness: 0.35,
          bevelSize: 0.35,
          bevelSegments: 2
        }),
        mat
      );
      body.position.set(0, h * 0.5, -d * 0.5);
      bGrp.add(body);
      // Cornice band + window mullions on tall multi-story buildings
      const cornice = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(w + 2.4, 1.8, 0.5), { depth: d + 2.4, bevelEnabled: false }),
        concreteMat
      );
      cornice.position.set(0, h + 0.4, -(d + 2.4) * 0.5);
      bGrp.add(cornice);
      if (h >= 18 && w >= 28) {
        const winRows = Math.min(3, Math.floor(h / 14));
        const winCols = Math.min(5, Math.floor(w / 22));
        for (let r = 0; r < winRows; r++) {
          for (let c = 0; c < winCols; c++) {
            const wx = -w * 0.35 + (winCols === 1 ? 0 : (c / (winCols - 1)) * w * 0.7);
            const wy = h * 0.32 + r * 11;
            const win = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.2), glassMat);
            win.position.set(wx, wy, d * 0.5 + 0.45);
            bGrp.add(win);
          }
        }
      }
      if (roofHex) {
        // Pitched hipped/gabled architectural roof instead of flat rectangular box
        const rShape = new THREE.Shape();
        rShape.moveTo(-(w + 3.4) * 0.5, 0);
        rShape.lineTo((w + 3.4) * 0.5, 0);
        rShape.lineTo(0, Math.min(9.5, Math.max(3.6, h * 0.16)));
        rShape.closePath();
        const roof = new THREE.Mesh(
          new THREE.ExtrudeGeometry(rShape, {
            depth: d + 3.6,
            bevelEnabled: true,
            bevelThickness: 0.3,
            bevelSize: 0.3,
            bevelSegments: 2
          }),
          new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.54 })
        );
        roof.position.set(0, h + 1.1, -(d + 3.6) * 0.5);
        bGrp.add(roof);
      }
      grp.add(bGrp);
      return bGrp;
    };

    const buildParkedCarsGroup = (carPositions, yaw = 0) => {
      const cGrp = new THREE.Group();
      const bodyColors = ['#f8fafc', '#1e293b', '#94a3b8', '#b91c1c', '#1d4ed8', '#334155', '#e2e8f0'];
      const wheelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 });
      const cabinMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.3 });
      carPositions.forEach(([cx, cz], ci) => {
        const car = new THREE.Group();
        car.position.set(cx, 0, cz);
        car.rotation.y = yaw + (ci % 2 === 0 ? 0.04 : -0.04);
        const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColors[ci % bodyColors.length], roughness: 0.38, metalness: 0.35 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.5, 13.5), bodyMat);
        body.position.y = 2.0;
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.0, 7.2), cabinMat);
        cabin.position.set(0, 4.1, -0.4);
        [[-2.8, -4.2], [2.8, -4.2], [-2.8, 4.2], [2.8, 4.2]].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.9, 10), wheelMat);
          w.rotation.z = Math.PI / 2;
          w.position.set(wx, 1.1, wz);
          car.add(w);
        });
        car.add(body, cabin);
        cGrp.add(car);
      });
      return cGrp;
    };

    // 8. Signature Stadium Landmarks, Turf Stencils, Surrounding Buildings & Real Topographic Backdrops
    if (id === 'fenway') {
      // Iconic Fenway Kenmore Square glowing white-and-striped CITGO triangle sign
      const citgoGrp = new THREE.Group();
      citgoGrp.position.set(-255, 76, -365);
      citgoGrp.rotation.y = 0.56;
      const citC = document.createElement('canvas');
      citC.width = 256;
      citC.height = 256;
      const cctx = citC.getContext('2d');
      cctx.fillStyle = '#f8fafc';
      cctx.fillRect(0, 0, 256, 256);
      cctx.fillStyle = '#1e3a8a';
      cctx.fillRect(0, 20, 256, 28);
      cctx.fillStyle = '#dc2626';
      cctx.fillRect(0, 56, 256, 22);
      cctx.fillStyle = '#dc2626';
      cctx.beginPath();
      cctx.moveTo(128, 72);
      cctx.lineTo(204, 198);
      cctx.lineTo(52, 198);
      cctx.closePath();
      cctx.fill();
      cctx.fillStyle = '#0f172a';
      cctx.font = '900 40px sans-serif';
      cctx.textAlign = 'center';
      cctx.fillText('CITGO', 128, 240);
      const citTex = new THREE.CanvasTexture(citC);
      citTex.colorSpace = THREE.SRGBColorSpace;
      const signTruss = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(48, 44, 2.5), { depth: 2.0, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 2 }),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 })
      );
      const signFace = new THREE.Mesh(new THREE.PlaneGeometry(42, 38), new THREE.MeshBasicMaterial({ map: citTex, fog: false }));
      signFace.position.z = 2.6;
      citgoGrp.add(signTruss, signFace);
      grp.add(citgoGrp);
      grp.add(buildSupportColumns(stSpec.wallDist, 2.8, 0, 37.5, -0.76, -0.28, 7, 0.9, steelMat));
      const fenBrick = new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.82 });
      addBuilding(-245, -275, 84, 34, 34, fenBrick, '#143123', 0.68);
    } else if (id === 'petco') {
      const wmsb = new THREE.Group();
      wmsb.position.set(-244, 0, -252);
      wmsb.rotation.y = 0.78;
      const wmsbMat = new THREE.MeshStandardMaterial({
        map: makeMasonryTexture('#8f3424', '#cbbcb0', false, maxAniso),
        roughness: 0.78,
        side: THREE.DoubleSide
      });
      const bldgMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(84, 52, 2.2), { depth: 46, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.8, bevelSegments: 2 }),
        wmsbMat
      );
      bldgMesh.position.set(0, 26, -23);
      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(88, 3.2, 50), concreteMat);
      roofCap.position.y = 53;
      const awningMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.45, metalness: 0.3 });
      for (let ax = -26; ax <= 26; ax += 26) {
        const awning = new THREE.Mesh(new THREE.BoxGeometry(20, 1.2, 7.5), awningMat);
        awning.position.set(ax, 10.5, 25.5);
        awning.rotation.x = 0.25;
        wmsb.add(awning);
      }
      for (let wy = 14; wy <= 42; wy += 12) {
        for (let wx = -28; wx <= 28; wx += 14) {
          const w = new THREE.Mesh(new THREE.BoxGeometry(6.5, 7.5, 0.7), glassMat);
          w.position.set(wx, wy, 23.4);
          wmsb.add(w);
        }
      }
      wmsb.add(bldgMesh, roofCap);
      grp.add(wmsb);
      const towerMat = new THREE.MeshPhysicalMaterial({ color: '#1e293b', roughness: 0.25, metalness: 0.55, clearcoat: 0.5 });
      [[-150, -565, 52, 165], [-60, -610, 60, 210], [85, -595, 54, 185], [195, -550, 48, 145], [275, -515, 44, 130]].forEach(([tx, tz, tw, th]) => {
        const b = new THREE.Mesh(
          new THREE.ExtrudeGeometry(makeRoundedRectShape(tw, tw * 0.78, 3), { depth: th, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1.2, bevelSegments: 2 }),
          towerMat
        );
        b.rotation.x = -Math.PI / 2;
        b.position.set(tx, 0, tz);
        grp.add(b);
      });
      [[-85, -(cfDist + 28), 38, 2.8, -1.2], [75, -(cfDist + 30), 36, -2.5, 1.5], [185, -(cfDist + 10), 40, 2.2, 1.0]].forEach(([px, pz, ph, cx, cz]) => {
        const p = buildCaliforniaPalmTree(ph, cx, cz);
        p.position.set(px, 0, pz);
        grp.add(p);
      });
    } else if (id === 'coors') {
      // Dramatic Snow-Capped Colorado Front Range Rocky Mountains
      grp.add(
        buildMountainRange({
          minDist: 685,
          depth: 330,
          maxHeight: 225,
          phiSpan: 1.30,
          seed: 2.4,
          sharpFold: true,
          lowHex: '#1f2d27',
          midHex: '#475569',
          peakHex: '#cbd5e1',
          snowThreshold: 0.50
        })
      );
      // Coors Field Blake Street red-brick lofts behind LF + CR home-plate stencil + Clock Tower
      const crTex = makeTurfStencilTexture('CR', '#6d28d9', '#f8fafc', 'block', maxAniso);
      addTurfDecal(crTex, 0, 15, 16, 8, 0);
      addBuilding(-245, -280, 96, 36, 46, exteriorMat, '#164e34', 0.62);
      const clockTower = new THREE.Group();
      clockTower.position.set(-118, 0, 126);
      clockTower.rotation.y = 0.68;
      const ctBase = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(24, 72, 1.4), { depth: 24, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.45, bevelSegments: 2 }),
        exteriorMat
      );
      ctBase.position.set(0, 36, -12);
      const ctCornice = new THREE.Mesh(new THREE.BoxGeometry(27, 2.4, 27), concreteMat);
      ctCornice.position.y = 73;
      const ctFace = new THREE.Mesh(new THREE.CircleGeometry(5.6, 24), new THREE.MeshBasicMaterial({ color: '#fef9c3', fog: false }));
      ctFace.position.set(0, 58, 12.6);
      const ctRim = new THREE.Mesh(new THREE.TorusGeometry(5.8, 0.75, 8, 24), new THREE.MeshStandardMaterial({ color: '#164e34', roughness: 0.35 }));
      ctRim.position.set(0, 58, 12.6);
      const ctSpire = new THREE.Mesh(
        new THREE.ConeGeometry(16, 22, 4),
        new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.42, metalness: 0.3 })
      );
      ctSpire.rotation.y = Math.PI / 4;
      ctSpire.position.y = 85;
      clockTower.add(ctBase, ctCornice, ctFace, ctRim, ctSpire);
      grp.add(clockTower);

      // Sculpted Dark Colorado Sandstone Ledges + Triple Cascade Waterfall + Pine Grove (NO bright orange icosahedrons!)
      const rockMatDark = new THREE.MeshStandardMaterial({ color: '#543326', roughness: 0.94 });
      const rockMatLight = new THREE.MeshStandardMaterial({ color: '#3f261c', roughness: 0.92 });
      const waterMat = new THREE.MeshPhysicalMaterial({ color: '#38bdf8', roughness: 0.14, metalness: 0.2, clearcoat: 0.85, transparent: true, opacity: 0.86 });
      const foamMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.82 });
      const rockGrp = new THREE.Group();
      rockGrp.position.set(0, 0, -(cfDist + 24));
      [
        [-28, 6, 4, 14, true], [28, 6, 4, 14, false],
        [-19, 12, 0, 15, false], [19, 12, 0, 15, true],
        [-10, 17, -4, 14, true], [10, 17, -4, 14, false],
        [0, 20, -6, 16, true], [-34, 3.5, 6, 10, false], [34, 3.5, 6, 10, true]
      ].forEach(([rx, ry, rz, rad, isDark]) => {
        const ledge = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), isDark ? rockMatDark : rockMatLight);
        ledge.scale.set(1.75, 0.56, 1.15);
        ledge.position.set(rx, ry, rz);
        ledge.rotation.set(0.08, rx * 0.08, 0.05);
        rockGrp.add(ledge);
      });
      [-9, 0, 9].forEach((cx, ci) => {
        const ch = new THREE.Mesh(new THREE.CylinderGeometry(ci === 1 ? 6.5 : 4.2, ci === 1 ? 10.5 : 7.0, ci === 1 ? 24 : 18, 12, 1, false, -0.5, 1.0), waterMat);
        ch.position.set(cx, ci === 1 ? 12 : 9, 4 + (ci === 1 ? 0 : 1));
        const plume = new THREE.Mesh(new THREE.ConeGeometry(ci === 1 ? 2.6 : 1.9, ci === 1 ? 15 : 11, 10), foamMat);
        plume.position.set(cx, ci === 1 ? 8 : 6, 12);
        rockGrp.add(ch, plume);
      });
      const splashPool = new THREE.Mesh(new THREE.CircleGeometry(28, 28), waterMat);
      splashPool.rotation.x = -Math.PI / 2;
      splashPool.position.set(0, 0.35, 11);
      const splashFoam = new THREE.Mesh(new THREE.RingGeometry(11, 21, 24), foamMat);
      splashFoam.rotation.x = -Math.PI / 2;
      splashFoam.position.set(0, 0.45, 10);
      rockGrp.add(splashPool, splashFoam);
      grp.add(rockGrp);
      const coorsPines = [];
      for (let pi = 0; pi < 9; pi++) {
        coorsPines.push([-125 + pi * 11, -(cfDist + 20 + (pi % 3) * 8)]);
        coorsPines.push([38 + pi * 11, -(cfDist + 20 + ((pi + 1) % 3) * 8)]);
      }
      grp.add(buildNaturalPineOrOakGrove(coorsPines, trunkMat, leafMat, true));
    } else if (id === 'oracle') {
      const bayWater = new THREE.Mesh(
        new THREE.PlaneGeometry(720, 620),
        new THREE.MeshPhysicalMaterial({ color: '#0369a1', roughness: 0.14, metalness: 0.35, clearcoat: 0.85 })
      );
      bayWater.rotation.x = -Math.PI / 2;
      bayWater.position.set(425, 0.25, -265);
      grp.add(bayWater);
      grp.add(buildSupportColumns(stSpec.wallDist, 8, 24, 38, 0.35, 0.77, 10, 1.4, exteriorMat));
      [[275, -210], [325, -175], [355, -255]].forEach(([bx, bz], i) => {
        const boat = new THREE.Group();
        boat.position.set(bx, 0.5, bz);
        boat.rotation.y = 0.4 + i * 0.5;
        const hull = new THREE.Mesh(
          new THREE.ExtrudeGeometry(makeRoundedRectShape(5.8, 15, 1.8), { depth: 2.0, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 2 }),
          new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
        );
        hull.rotation.x = -Math.PI / 2;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 18, 8), steelMat);
        mast.position.y = 9.5;
        const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 2, 0), new THREE.Vector3(0, 17, 0), new THREE.Vector3(0, 3, 9)
        ]), new THREE.MeshStandardMaterial({ color: '#e2e8f0', side: THREE.DoubleSide }));
        sail.geometry.computeVertexNormals();
        const wake = new THREE.Mesh(
          new THREE.RingGeometry(4.2, 6.2, 16),
          new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.45, side: THREE.DoubleSide })
        );
        wake.rotation.x = -Math.PI / 2;
        wake.position.set(0, 0.1, -6.5);
        boat.add(hull, mast, sail, wake);
        grp.add(boat);
      });
      const brTower = new THREE.Group();
      brTower.position.set(420, 0, -490);
      const bLeg1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.8, 138, 10), steelMat);
      bLeg1.position.set(-14, 69, 0);
      const bLeg2 = bLeg1.clone();
      bLeg2.position.x = 14;
      const bCross1 = new THREE.Mesh(new THREE.BoxGeometry(34, 5, 5), steelMat);
      bCross1.position.y = 65;
      const bCross2 = bCross1.clone();
      bCross2.position.y = 115;
      brTower.add(bLeg1, bLeg2, bCross1, bCross2);
      // Bay Bridge suspension cables
      [[-14, -95], [-14, 95], [14, -95], [14, 95]].forEach(([lx, lz]) => {
        const cabCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(lx, 135, 0), new THREE.Vector3(lx, 75, lz * 0.55), new THREE.Vector3(lx, 36, lz)]);
        brTower.add(new THREE.Mesh(new THREE.TubeGeometry(cabCurve, 10, 0.65, 6, false), steelMat));
      });
      grp.add(brTower);
      const cokeBottle = new THREE.Mesh(
        new THREE.LatheGeometry([new THREE.Vector2(3, 0), new THREE.Vector2(4.2, 18), new THREE.Vector2(2.2, 32), new THREE.Vector2(1.4, 42), new THREE.Vector2(0, 42.5)], 16),
        new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.35 })
      );
      cokeBottle.position.set(-195, 28, -320);
      const cokeCap = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 2.2, 14), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }));
      cokeCap.position.set(-195, 71, -320);
      const gloveMonument = makeSculptedGloveMesh(new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.55 }), concreteMat, 22, false);
      gloveMonument.position.set(-158, 42, -335);
      gloveMonument.rotation.y = 0.45;
      grp.add(cokeBottle, cokeCap, gloveMonument);
    } else if (id === 'wrigley') {
      grp.add(buildTopCopingTube(stSpec.wallDist, (phi) => stSpec.wallHeight(phi) + 1.1, -0.785, 0.785, 72, 0.28, railMat));
      const ivyLeaf = new THREE.IcosahedronGeometry(2.1, 1);
      const ivyInst = new THREE.InstancedMesh(ivyLeaf, new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.86 }), 140);
      const iDum = new THREE.Object3D();
      for (let i = 0; i < 140; i++) {
        const phi = -0.77 + (i / 139) * 1.54;
        const d = stSpec.wallDist(phi) - 0.6;
        iDum.position.set(Math.sin(phi) * d, 2.2 + ((i * 19) % 7), -Math.cos(phi) * d);
        iDum.scale.set(1.2, 1.0, 0.55);
        iDum.rotation.set(0, -phi, 0);
        iDum.updateMatrix();
        ivyInst.setMatrixAt(i, iDum.matrix);
      }
      ivyInst.instanceMatrix.needsUpdate = true;
      ivyInst.computeBoundingSphere();
      grp.add(ivyInst);
      // Iconic LF WINTRUST & RF Red Budweiser Video Boards flanking Waveland/Sheffield rooftops
      const lfWrigTex = makeCollegeVideoboardTexture('WRIGLEY FIELD · LF', 'CHICAGO CUBS · WINTRUST', 'FRIENDLY CONFINES', '#0f294a', '#e2e8f0', maxAniso, '1060 W ADDISON ST');
      const rfWrigTex = makeCollegeVideoboardTexture('BUDWEISER SIGN · RF', 'CHICAGO CUBS · SHEFFIELD', 'FRIENDLY CONFINES', '#991b1b', '#f8fafc', maxAniso, 'WAVERLY / SHEFFIELD');
      const lfD = stSpec.wallDist(-0.56) + 34;
      const rfD = stSpec.wallDist(0.56) + 34;
      grp.add(buildVideoboardAt(Math.sin(-0.56) * lfD, 50, -Math.cos(-0.56) * lfD, 74, 34, 0.56, steelMat, lfWrigTex));
      grp.add(buildVideoboardAt(Math.sin(0.56) * rfD, 48, -Math.cos(0.56) * rfD, 62, 28, -0.56, steelMat, rfWrigTex));
      [-0.64, -0.44, 0.44, 0.64].forEach((phi) => {
        const bd = stSpec.wallDist(phi) + 86;
        const brown = new THREE.Group();
        brown.position.set(Math.sin(phi) * bd, 0, -Math.cos(phi) * bd);
        brown.rotation.y = -phi;
        const bldg = new THREE.Mesh(
          new THREE.ExtrudeGeometry(makeRoundedRectShape(58, 46, 1.8), { depth: 36, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 2 }),
          exteriorMat
        );
        bldg.position.set(0, 23, -18);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(62, 2.8, 39), concreteMat);
        cornice.position.set(0, 46.5, 0);
        for (let wy = 14; wy <= 34; wy += 10) {
          for (let wx = -18; wx <= 18; wx += 12) {
            const win = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6.2, 0.6), glassMat);
            win.position.set(wx, wy, 18.2);
            brown.add(win);
          }
        }
        const roofStand = buildAluminumBleacherSection(44, 4, steelMat, seatsMat);
        roofStand.position.set(0, 47.8, -4);
        roofStand.rotation.y = Math.PI;
        brown.add(bldg, cornice, roofStand);
        grp.add(brown);
      });
    } else if (id === 'yankee') {
      const frieze = new THREE.Mesh(
        createSweptWallGeometry((phi) => stSpec.wallDist(clamp(phi, -0.785, 0.785)) + 74, () => 6.8, -0.82, 0.82, 64, 1.8),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.34 })
      );
      frieze.position.y = 62;
      grp.add(frieze);
      const friezeRibsMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4 });
      grp.add(buildSupportColumns(stSpec.wallDist, 72.5, 58, 69, -0.80, 0.80, 22, 0.9, friezeRibsMat));
      const monGrp = new THREE.Group();
      monGrp.position.set(0, 0, -(cfDist + 24));
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(42, 46, 12, 24, 1, false, -0.7, 1.4), concreteMat);
      terrace.position.y = 6;
      const pilasterG = new THREE.CylinderGeometry(1.1, 1.3, 18, 10);
      [-28, -14, 0, 14, 28].forEach((px) => {
        const pil = new THREE.Mesh(pilasterG, new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.5 }));
        pil.position.set(px, 16, 12);
        monGrp.add(pil);
      });
      grp.add(monGrp);
      const viaductGrp = new THREE.Group();
      viaductGrp.position.set(350, 0, -240);
      viaductGrp.rotation.y = -0.35;
      const deckSpan = new THREE.Mesh(new THREE.BoxGeometry(16, 5.5, 520), steelMat);
      deckSpan.position.y = 46;
      const railSpan = new THREE.Mesh(new THREE.BoxGeometry(17.5, 2.2, 520), concreteMat);
      railSpan.position.y = 49.8;
      viaductGrp.add(deckSpan, railSpan);
      for (let vz = -220; vz <= 220; vz += 88) {
        [-5, 5].forEach((vx) => {
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.6, 46, 12), concreteMat);
          pier.position.set(vx, 23, vz);
          viaductGrp.add(pier);
        });
      }
      grp.add(viaductGrp);
    } else if (id === 'sdsu') {
      // SDSU Tony Gwynn Stadium: Red "TG" foul decals + RF Wall of Fame Mural (#37 Strasburg, #19 Gwynn, #21 Travis Lee) above enclosed RF bullpen + Zura Hall LF tower + Mission dorms + distant Cowles Mtn!
      const tgTex = makeTurfStencilTexture('TG', '#a6192e', '#f8fafc', 'block', maxAniso);
      addTurfDecal(tgTex, -24, -10, 14, 7, 0.65);
      addTurfDecal(tgTex, 24, -10, 14, 7, -0.65);

      // Enclosed RF Bullpen directly behind RF wall (phi 0.42..0.72) with double mounds & crimson trim
      const rfBpPhi = 0.56;
      const rfBpDist = stSpec.wallDist(rfBpPhi) + 15;
      const rfBpGrp = new THREE.Group();
      rfBpGrp.position.set(Math.sin(rfBpPhi) * rfBpDist, 0, -Math.cos(rfBpPhi) * rfBpDist);
      rfBpGrp.rotation.y = -rfBpPhi;
      const rfBpPad = new THREE.Mesh(new THREE.PlaneGeometry(80, 22), new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.88 }));
      rfBpPad.rotation.x = -Math.PI / 2;
      rfBpPad.position.y = 0.14;
      rfBpGrp.add(rfBpPad);
      [-18, 18].forEach((mx) => {
        const bpM = new THREE.Mesh(new THREE.LatheGeometry(moundPts, 16), dirtMat);
        bpM.scale.set(0.68, 0.78, 0.68);
        bpM.position.set(mx, 0.14, 0);
        const bpP = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.48), baseMat);
        bpP.rotation.x = -Math.PI / 2;
        bpP.position.set(mx, 0.82, 0);
        const bpH = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 5), baseMat);
        bpH.position.set(mx < 0 ? mx - 18 : mx + 18, 0.18, 0);
        rfBpGrp.add(bpM, bpP, bpH);
      });
      const bpBackFence = new THREE.Mesh(new THREE.BoxGeometry(82, 7.5, 1.2), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72 }));
      bpBackFence.position.set(0, 3.75, -11.5);
      const bpTopRail = new THREE.Mesh(new THREE.BoxGeometry(82, 0.7, 1.5), new THREE.MeshStandardMaterial({ color: '#a6192e', roughness: 0.5 }));
      bpTopRail.position.set(0, 7.6, -11.5);
      rfBpGrp.add(bpBackFence, bpTopRail);
      grp.add(rfBpGrp);

      // Iconic Aztec RF Wall of Fame Mural rising cleanly above RF bullpen wall (Strasburg #37, Gwynn #19, Travis Lee #21)
      const wofPhi = 0.52;
      const wofDist = stSpec.wallDist(wofPhi) + 25;
      const wofGrp = new THREE.Group();
      wofGrp.position.set(Math.sin(wofPhi) * wofDist, 17.5, -Math.cos(wofPhi) * wofDist);
      wofGrp.lookAt(0, 12, 0);
      const wofFrame = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(88, 25, 1.4), { depth: 2.2, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 2 }),
        new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.6 })
      );
      const wofTex = makeSdsuWallOfFameTexture(maxAniso);
      const wofFace = new THREE.Mesh(new THREE.PlaneGeometry(84, 21.5), new THREE.MeshBasicMaterial({ map: wofTex, fog: false }));
      wofFace.position.z = 2.68;
      [-28, 0, 28].forEach((px) => {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 18, 10), steelMat);
        pil.position.set(px, -9, 1.1);
        wofGrp.add(pil);
      });
      wofGrp.add(wofFrame, wofFace);
      grp.add(wofGrp);

      // Zura Hall tower behind LF + Spanish Mission dorms behind LF + Peterson/ARC cream gym facade behind RF
      const whiteStucco = new THREE.MeshStandardMaterial({ color: '#f1ede4', roughness: 0.78 });
      const stuccoMat = new THREE.MeshStandardMaterial({ color: '#efe5cc', roughness: 0.82 });
      addBuilding(-265, -455, 84, 52, 74, whiteStucco, '#475569', 0.45);
      addBuilding(-250, -320, 114, 42, 34, stuccoMat, '#a8442a', 0.56);
      addBuilding(-285, -215, 92, 38, 28, stuccoMat, '#a8442a', 0.72);
      addBuilding(295, -240, 88, 36, 26, whiteStucco, '#9a3412', -0.72);
      grp.add(buildMountainRange({ minDist: 760, depth: 260, maxHeight: 88, phiSpan: 1.18, seed: 2.8, sharpFold: false, lowHex: '#253526', midHex: '#52523d', peakHex: '#737059' }));
      [[-245, -365, 36, 2.8, -1.2], [-140, -(cfDist + 16), 38, -2.1, 1.4], [-35, -(cfDist + 22), 34, 1.4, -0.9], [140, -(cfDist + 18), 36, 2.2, 1.0], [235, -365, 40, -2.8, -1.0]].forEach(([px, pz, ph, cx, cz]) => {
        const p = buildCaliforniaPalmTree(ph, cx, cz);
        p.position.set(px, 0, pz);
        grp.add(p);
      });
    } else if (id === 'ucsb') {
      // UCSB Caesar Uyesaka: Cursive white "Gauchos" foul decals, dense coastal eucalyptus windbreak, broad distant Santa Ynez mountain ridge
      const gTex = makeTurfStencilTexture('Gauchos', '#f8fafc', '#003660', 'script', maxAniso);
      addTurfDecal(gTex, -28, -14, 18, 9, 0.72);
      addTurfDecal(gTex, 28, -14, 18, 9, -0.72);
      grp.add(buildMountainRange({ minDist: 720, depth: 260, maxHeight: 145, phiSpan: 1.22, seed: 5.2, sharpFold: false, lowHex: '#253324', midHex: '#59503d', peakHex: '#8d7b66' }));
      grp.add(buildNaturalPineOrOakGrove([[-215, -365], [-145, -415], [-70, -432], [0, -440], [70, -432], [145, -415], [220, -365]], trunkMat, leafMat, false));
      [[-235, -340, 34, 2.5, -1], [235, -340, 36, -2.6, 1]].forEach(([px, pz, ph, cx, cz]) => {
        const p = buildCaliforniaPalmTree(ph, cx, cz);
        p.position.set(px, 0, pz);
        grp.add(p);
      });
    } else if (id === 'cal-poly') {
      // Cal Poly Pomona Scolinos Field: Gold "BRONCOS" stencil, 3B cypress row, RF track + green containers, RF asphalt parking lot + cars + tan campus buildings + rolling Pomona hills!
      const cppTex = makeTurfStencilTexture('BRONCOS', '#eab308', '#14442b', 'block', maxAniso);
      addTurfDecal(cppTex, 0, 14, 18, 9, 0);
      const trackMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.85 });
      const rfTrack = new THREE.Mesh(new THREE.RingGeometry(48, 70, 32), trackMat);
      rfTrack.rotation.x = -Math.PI / 2;
      rfTrack.position.set(270, 0.08, -280);
      grp.add(rfTrack);
      // Real asphalt parking lot & cars behind RF fence
      const lotMat = new THREE.MeshStandardMaterial({ map: makeParkingLotTexture(maxAniso), roughness: 0.88 });
      const rfLot = new THREE.Mesh(new THREE.PlaneGeometry(170, 120), lotMat);
      rfLot.rotation.x = -Math.PI / 2;
      rfLot.rotation.z = -0.35;
      rfLot.position.set(215, 0.06, -(cfDist + 6));
      grp.add(rfLot);
      grp.add(buildParkedCarsGroup([
        [155, -(cfDist + 24)], [174, -(cfDist + 18)], [193, -(cfDist + 12)], [212, -(cfDist + 6)], [231, -(cfDist - 1)],
        [178, -(cfDist - 26)], [198, -(cfDist - 32)], [218, -(cfDist - 38)], [238, -(cfDist - 44)], [258, -(cfDist - 50)]
      ], -0.35));
      addBuilding(148, -108, 16, 30, 9.5, new THREE.MeshStandardMaterial({ color: '#14442b', roughness: 0.62 }), null, -0.78);
      const campusTan = new THREE.MeshStandardMaterial({ color: '#d6cbb5', roughness: 0.8 });
      addBuilding(-245, -395, 92, 40, 26, campusTan, '#475569', 0.42);
      grp.add(buildMountainRange({ minDist: 720, depth: 260, maxHeight: 112, phiSpan: 1.22, seed: 6.1, sharpFold: false, lowHex: '#253523', midHex: '#3f5a34', peakHex: '#637652' }));
      grp.add(buildNaturalPineOrOakGrove([[-210, -140], [-195, -200], [-180, -260], [-170, -320], [0, -435], [185, -390], [240, -330]], trunkMat, leafMat, true));
    } else if (id === 'pk-park') {
      // Oregon PK Park: Giant yellow "O" in CF turf, yellow "DUCKS" behind plate, dark green RF cage canopy + Willamette pines!
      const oTex = makeTurfStencilTexture('', '#fee123', null, 'ring', maxAniso);
      addTurfDecal(oTex, 0, -275, 64, 46, 0);
      const ducksTex = makeTurfStencilTexture('DUCKS', '#fee123', '#154733', 'block', maxAniso);
      addTurfDecal(ducksTex, 0, 14, 18, 8, 0);
      addBuilding(110, -45, 22, 68, 18, new THREE.MeshStandardMaterial({ color: '#154733', roughness: 0.5 }), '#0f281d', -0.78);
      grp.add(buildMountainRange({ minDist: 740, depth: 250, maxHeight: 96, phiSpan: 1.18, seed: 4.1, sharpFold: false, lowHex: '#0d261a', midHex: '#18442e', peakHex: '#335c47' }));
      grp.add(buildNaturalPineOrOakGrove([[-270, -370], [-200, -435], [-115, -475], [85, -475], [205, -430], [315, -365]], trunkMat, leafMat, true));
    } else if (id === 'sc-founders') {
      // South Carolina Founders Park: Garnet/white "SC" behind plate, thick Carolina trees + distant Columbia skyline far back on horizon
      const scTex = makeTurfStencilTexture('SC', '#ffffff', '#990000', 'script', maxAniso);
      addTurfDecal(scTex, 0, 14, 18, 10, 0);
      const cityMat = new THREE.MeshPhysicalMaterial({ color: '#334155', roughness: 0.45, metalness: 0.3 });
      [[-140, -760, 44, 125], [-40, -820, 52, 165], [75, -790, 42, 115], [180, -740, 38, 100]].forEach(([tx, tz, tw, th]) => {
        addBuilding(tx, tz, tw, 36, th, cityMat, '#1e293b', 0);
      });
      grp.add(buildNaturalPineOrOakGrove([[-230, -355], [-150, -430], [-65, -445], [0, -455], [65, -445], [155, -425], [235, -350]], trunkMat, leafMat, false));
    } else if (id === 'stanford') {
      // Stanford Klein Field at Sunken Diamond: White "9" behind plate, twin LCF/CF scoreboards, Hoover Tower spire + eucalyptus/oak grove + Coast Range hills
      const nineTex = makeTurfStencilTexture('9', '#f8fafc', '#8c1515', 'block', maxAniso);
      addTurfDecal(nineTex, 0, 15, 11, 10, 0);
      const auxBoardTex = makeCollegeVideoboardTexture('STANFORD CARDINAL', 'SUNKEN DIAMOND · 335-400-335', 'PAC / ACC BASEBALL', '#8c1515', '#ffffff', maxAniso, 'KLEIN FIELD');
      const sbD2 = stSpec.wallDist(-0.22) + 26;
      grp.add(buildVideoboardAt(Math.sin(-0.22) * sbD2, 20, -Math.cos(-0.22) * sbD2, 36, 15, 0.22, steelMat, auxBoardTex));
      const hoover = new THREE.Group();
      hoover.position.set(-185, 0, -(cfDist + 210));
      const limestoneMat = new THREE.MeshStandardMaterial({ color: '#e5dcc5', roughness: 0.65 });
      const bronzeMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.36, metalness: 0.3 });
      const hBase = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(28, 36, 2.5), { depth: 28, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 2 }),
        limestoneMat
      );
      hBase.position.set(0, 18, -14);
      const hShaft = new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(20, 74, 2.0), { depth: 20, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.5, bevelSegments: 2 }),
        limestoneMat
      );
      hShaft.position.set(0, 70, -10);
      const hBelfry = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 10.2, 16, 12), limestoneMat);
      hBelfry.position.set(0, 114, 0);
      const hDome = new THREE.Mesh(new THREE.SphereGeometry(9.6, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), bronzeMat);
      hDome.position.set(0, 122, 0);
      const hFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.4, 9, 8), bronzeMat);
      hFinial.position.set(0, 134, 0);
      hoover.add(hBase, hShaft, hBelfry, hDome, hFinial);
      grp.add(hoover);
      grp.add(buildMountainRange({ minDist: 740, depth: 250, maxHeight: 86, phiSpan: 1.15, seed: 3.3, sharpFold: false, lowHex: '#1f2d21', midHex: '#435334', peakHex: '#6c6a4a' }));
      grp.add(buildNaturalPineOrOakGrove([[-230, -365], [-160, -430], [-75, -445], [75, -445], [165, -425], [235, -360]], trunkMat, leafMat, false));
    } else if (id === 'usd') {
      // USD Fowler Park: Powder-blue "SD" behind plate, 4-story Cream Spanish Mission Dorm w/ terracotta roof behind RF/RCF, distant San Diego hills!
      const sdTex = makeTurfStencilTexture('SD', '#75b2dd', '#0f2847', 'block', maxAniso);
      addTurfDecal(sdTex, 0, 14, 15, 9, 0);
      const missionDorm = new THREE.MeshStandardMaterial({ color: '#f3e7c8', roughness: 0.78 });
      const dormGrp = addBuilding(168, -(cfDist + 32), 152, 46, 54, missionDorm, '#9a3f28', -0.34);
      for (let bx = -54; bx <= 54; bx += 27) {
        const archCol = new THREE.Mesh(new THREE.BoxGeometry(3.2, 50, 2.2), missionDorm);
        archCol.position.set(bx, 25, 24.4);
        dormGrp.add(archCol);
      }
      grp.add(buildMountainRange({ minDist: 740, depth: 250, maxHeight: 78, phiSpan: 1.18, seed: 4.9, sharpFold: false, lowHex: '#1f2c22', midHex: '#4b4735', peakHex: '#6f6954' }));
      [[-215, -345, 36, 2.5, -1], [-115, -(cfDist + 24), 38, -2.0, 1.2], [235, -320, 36, -2.6, 1]].forEach(([px, pz, ph, cx, cz]) => {
        const p = buildCaliforniaPalmTree(ph, cx, cz);
        p.position.set(px, 0, pz);
        grp.add(p);
      });
    } else if (id === 'tcu') {
      // TCU Lupton Stadium: White cursive "Frogs" behind plate + Fort Worth treeline horizon
      const frogsTex = makeTurfStencilTexture('Frogs', '#ffffff', '#4d1979', 'script', maxAniso);
      addTurfDecal(frogsTex, 0, 15, 22, 11, 0);
      grp.add(buildNaturalPineOrOakGrove([[-235, -380], [-145, -445], [145, -445], [235, -380]], trunkMat, leafMat, false));
    } else if (id === 'byu') {
      // BYU Larry H. Miller Field: Royal blue oval "Y" behind plate, tan brick indoor fieldhouse behind CF, dramatic snowy Wasatch mountains!
      const byuTex = makeTurfStencilTexture('Y', '#ffffff', '#002e5d', 'oval', maxAniso);
      addTurfDecal(byuTex, 0, 15, 20, 11, 0);
      addBuilding(0, -(cfDist + 95), 148, 66, 56, new THREE.MeshStandardMaterial({ color: '#c4a47c', roughness: 0.78 }), '#92400e', 0);
      grp.add(
        buildMountainRange({
          minDist: 650,
          depth: 320,
          maxHeight: 245,
          phiSpan: 1.24,
          seed: 7.7,
          sharpFold: true,
          cragPhi: -0.22,
          cragAmp: 78,
          lowHex: '#2c302b',
          midHex: '#475569',
          peakHex: '#64748b',
          snowThreshold: 0.44
        })
      );
      grp.add(buildNaturalPineOrOakGrove([[-230, -370], [-150, -430], [150, -430], [230, -370]], trunkMat, leafMat, true));
    } else if (id === 'app-state') {
      // App State Beaver Field: Maroon infield apron + "APPSTATE", giant "A" in CF turf, 3B hitting barn + RF pond + autumn Blue Ridge foliage!
      const maroonApron = new THREE.Mesh(
        new THREE.CircleGeometry(118, 42, -Math.PI * 0.76, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: '#6b1d2f', roughness: 0.76 })
      );
      maroonApron.rotation.x = -Math.PI / 2;
      maroonApron.position.set(0, 0.042, 0);
      grp.add(maroonApron);
      const appTex = makeTurfStencilTexture('APPSTATE', '#ffcc00', '#111827', 'block', maxAniso);
      addTurfDecal(appTex, 0, 14, 22, 8, 0);
      const appCfTex = makeTurfStencilTexture('A', '#ffcc00', '#111827', 'block', maxAniso);
      addTurfDecal(appCfTex, 0, -275, 58, 44, 0);
      const autumnMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.82 });
      grp.add(buildNaturalPineOrOakGrove([[-250, -320], [-175, -405], [-75, -445], [75, -445], [175, -405], [250, -320]], trunkMat, autumnMat, false));
      const rfPond = new THREE.Mesh(
        new THREE.CircleGeometry(36, 24),
        new THREE.MeshPhysicalMaterial({ color: '#0369a1', roughness: 0.16, clearcoat: 0.8 })
      );
      rfPond.rotation.x = -Math.PI / 2;
      rfPond.position.set(225, 0.12, -335);
      grp.add(rfPond);
      addBuilding(-140, -145, 28, 72, 20, new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.7 }), '#18181b', 0.78);
      grp.add(buildMountainRange({ minDist: 620, depth: 280, maxHeight: 160, phiSpan: 1.24, seed: 8.8, sharpFold: false, lowHex: '#6d3012', midHex: '#b45309', peakHex: '#d97706' }));
    } else if (id === 'vandy') {
      // Vanderbilt Hawkins Field: Cursive "VandyBoys" + gold "V" decals + brick LF clubhouse behind 35-ft Monster + night treeline + distant Nashville spire
      const vbTex = makeTurfStencilTexture('VandyBoys', '#ffffff', '#1c3e2b', 'script', maxAniso);
      addTurfDecal(vbTex, 0, 16, 26, 10, 0);
      const vTex = makeTurfStencilTexture('V', '#facc15', '#18181b', 'block', maxAniso);
      addTurfDecal(vTex, -34, -22, 11, 7, 0.78);
      addTurfDecal(vTex, 34, -22, 11, 7, -0.78);
      const vandyBrick = new THREE.MeshStandardMaterial({ color: '#5c2d23', roughness: 0.78 });
      addBuilding(-245, -265, 92, 42, 40, vandyBrick, '#1c1917', 0.62);
      const nashMat = new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.5 });
      addBuilding(340, -720, 42, 34, 145, nashMat, '#1e293b', 0);
      grp.add(buildNaturalPineOrOakGrove([[-120, -435], [40, -445], [140, -430], [220, -370]], trunkMat, leafMat, false));
    } else if (id === 'ucla') {
      // UCLA Jackie Robinson Stadium: Teal infield apron cutout, #13 & #42 plaques, open 2-tier steel Gifford RF hitting pavilion & Westwood palms!
      const uclaTealApron = new THREE.Mesh(
        new THREE.RingGeometry(94.5, 102.5, 48, 1, Math.PI * 0.14, Math.PI * 0.72),
        new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.76 })
      );
      uclaTealApron.rotation.x = -Math.PI / 2;
      uclaTealApron.position.set(0, 0.043, -60.5);
      grp.add(uclaTealApron);

      const uclaTex = makeTurfStencilTexture('Ucla', '#2774ae', '#ffd100', 'script', maxAniso);
      addTurfDecal(uclaTex, 0, 15, 24, 11, 0);

      // Retired #13 (LF) and #42 Jackie Robinson (RCF) circular wall plaques
      [[-0.56, '13'], [0.46, '42']].forEach(([pPhi, pNum]) => {
        const pd = stSpec.wallDist(pPhi) - 0.6;
        const pTex = makeTurfStencilTexture(pNum, '#ffffff', '#003b5c', 'oval', maxAniso);
        const plaque = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), new THREE.MeshBasicMaterial({ map: pTex, fog: false }));
        plaque.position.set(Math.sin(pPhi) * pd, 5.2, -Math.cos(pPhi) * pd);
        plaque.rotation.y = -pPhi;
        grp.add(plaque);
      });

      const giffGrp = new THREE.Group();
      giffGrp.position.set(205, 0, -295);
      giffGrp.rotation.y = -0.58;
      const giffRoof = new THREE.Mesh(new THREE.BoxGeometry(74, 1.8, 26), new THREE.MeshStandardMaterial({ color: '#003b5c', roughness: 0.45 }));
      giffRoof.position.y = 26;
      const giffMid = new THREE.Mesh(new THREE.BoxGeometry(72, 1.4, 24), steelMat);
      giffMid.position.y = 13;
      const giffNet = new THREE.Mesh(new THREE.PlaneGeometry(68, 24), new THREE.MeshBasicMaterial({ map: cageNetTex, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
      giffNet.position.set(0, 13, 10);
      giffGrp.add(giffRoof, giffMid, giffNet);
      [-32, -10, 10, 32].forEach((gx) => {
        [-10, 10].forEach((gz) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 26, 8), steelMat);
          col.position.set(gx, 13, gz);
          giffGrp.add(col);
        });
      });
      grp.add(giffGrp);

      [[-225, -340, 38, 2.6, -1], [-140, -(cfDist + 20), 40, -2.1, 1.3], [140, -(cfDist + 20), 38, 2.2, 1.0], [235, -335, 38, -2.5, -1]].forEach(([px, pz, ph, cx, cz]) => {
        const p = buildCaliforniaPalmTree(ph, cx, cz);
        p.position.set(px, 0, pz);
        grp.add(p);
      });
      grp.add(buildNaturalPineOrOakGrove([[-90, -445], [0, -455], [90, -445]], trunkMat, leafMat, false));
    } else if (id === 'hs-eastlake') {
      // Eastlake HS (Chula Vista): Iconic bright blue cylindrical EHS water tower beyond LF + flat suburban campus low roofs & scrub oaks (NO mountains!)
      const tankMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.38, metalness: 0.25 });
      const waterTank = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 52, 24), tankMat);
      waterTank.position.set(-205, 26, -340);
      grp.add(waterTank);
      addBuilding(148, -110, 14, 24, 8, new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.72 }), '#0f172a', -0.78);
      const flatCampus = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.8 });
      addBuilding(95, -(cfDist + 95), 88, 30, 14, flatCampus, '#475569', -0.18);
      grp.add(buildNaturalPineOrOakGrove([[-175, -395], [-60, -415], [60, -415], [160, -390]], trunkMat, leafMat, false));
    } else if (id === 'hs-corona') {
      // Corona HS (CA): Subtle gold/red "C" stencil behind plate, LF red "MRS. WILK'S BOARD" header above scoreboard, 5 tall palms & far Inland Empire ridge
      const cTex = makeTurfStencilTexture('C', '#facc15', '#991b1b', 'block', maxAniso);
      addTurfDecal(cTex, 0, 14, 13, 8, 0);
      const mrsC = document.createElement('canvas');
      mrsC.width = 512;
      mrsC.height = 96;
      const mctx = mrsC.getContext('2d');
      mctx.fillStyle = '#b91c1c';
      mctx.fillRect(0, 0, 512, 96);
      mctx.strokeStyle = '#facc15';
      mctx.lineWidth = 6;
      mctx.strokeRect(4, 4, 504, 88);
      mctx.fillStyle = '#ffffff';
      mctx.font = '900 38px sans-serif';
      mctx.textAlign = 'center';
      mctx.textBaseline = 'middle';
      mctx.fillText("MRS. WILK'S BOARD", 256, 50);
      const mrsTex = new THREE.CanvasTexture(mrsC);
      mrsTex.colorSpace = THREE.SRGBColorSpace;
      mrsTex.anisotropy = maxAniso;
      const sbDCor = stSpec.wallDist(-0.50) + 20;
      const mrsSign = new THREE.Mesh(new THREE.BoxGeometry(40, 6.2, 2.0), [
        new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.5 }),
        new THREE.MeshBasicMaterial({ map: mrsTex, fog: false }),
        new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.5 })
      ]);
      mrsSign.position.set(Math.sin(-0.50) * sbDCor, 33.8, -Math.cos(-0.50) * sbDCor);
      mrsSign.rotation.y = 0.50;
      grp.add(mrsSign);

      const coronaCampus = new THREE.MeshStandardMaterial({ color: '#efe5d0', roughness: 0.84 });
      addBuilding(145, -(cfDist + 76), 74, 28, 9, coronaCampus, '#78350f', -0.14);
      addBuilding(-140, -(cfDist + 82), 68, 28, 8.5, coronaCampus, '#475569', 0.18);
      grp.add(buildMountainRange({ minDist: 760, depth: 250, maxHeight: 118, phiSpan: 1.18, seed: 7.4, sharpFold: false, lowHex: '#273222', midHex: '#5c523b', peakHex: '#84745c' }));
      [[-150, -(cfDist + 24), 40, 2.2, -1], [-95, -(cfDist + 26), 38, -1.8, 1.2], [54, -(cfDist + 26), 42, 1.5, -0.8], [95, -(cfDist + 24), 39, 2.0, 1.0], [165, -(cfDist + 18), 37, -2.2, -1]].forEach(([px, pz, ph, cx, cz]) => {
        const p = buildCaliforniaPalmTree(ph, cx, cz);
        p.position.set(px, 0, pz);
        grp.add(p);
      });
    } else if (id === 'hs-cchs') {
      // Cathedral Catholic HS (Carmel Valley): Crimson-gold "CC" turf logo behind plate, berm strictly OUTSIDE RF fence topped by 3-story Spanish stucco complex + pines/eucalyptus!
      const ccTex = makeTurfStencilTexture('CC', '#facc15', '#991b1b', 'block', maxAniso);
      addTurfDecal(ccTex, 0, 14, 15, 8, 0);
      grp.add(buildOutfieldBerm(stSpec.wallDist, 14, 56, 1.8, 18, 0.14, 0.76, 30, grassBermMat, concreteMat));
      const cchsStucco = new THREE.MeshStandardMaterial({ color: '#e8dcc2', roughness: 0.8 });
      const dormDist = stSpec.wallDist(0.45) + 52;
      const rfCampus = addBuilding(Math.sin(0.45) * dormDist, -Math.cos(0.45) * dormDist, 114, 38, 30, cchsStucco, '#9a3412', -0.45);
      rfCampus.position.y = 14;
      const darkWindowMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 });
      for (let wr = 0; wr < 2; wr++) {
        for (let wc = -2; wc <= 2; wc++) {
          const wPane = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 6.2), darkWindowMat);
          wPane.position.set(wc * 20, 10 + wr * 11.5, 19.6);
          rfCampus.add(wPane);
        }
      }
      grp.add(buildMountainRange({ minDist: 760, depth: 240, maxHeight: 68, phiSpan: 1.18, seed: 10.4, sharpFold: false, lowHex: '#1f2e22', midHex: '#4f553c', peakHex: '#737059' }));
      grp.add(buildNaturalPineOrOakGrove([[-215, -330], [-125, -405], [-35, -425], [65, -420], [135, -395]], trunkMat, leafMat, true));
    } else if (id === 'hs-tp') {
      // Torrey Pines HS — Falcons Field: Forest-green windscreen, terraced concrete/bronze hillside bleachers behind LF–CF & Del Mar coastal pines + hillside homes (NO terracotta berm!)
      const tpTex = makeTurfStencilTexture('TP', '#f8fafc', '#23423a', 'block', maxAniso);
      addTurfDecal(tpTex, 0, 14, 16, 8, 0);
      const tpTerraceMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.88, side: THREE.DoubleSide });
      const tpBleacherMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72 });
      [-0.36, 0.0].forEach((bPhi) => {
        const bd = stSpec.wallDist(bPhi) + 28;
        const sec = buildAluminumBleacherSection(76, 6, concreteMat, tpBleacherMat);
        sec.position.set(Math.sin(bPhi) * bd, 2, -Math.cos(bPhi) * bd);
        sec.rotation.y = -bPhi;
        grp.add(sec);
      });
      grp.add(buildOutfieldBerm(stSpec.wallDist, 36, 48, 0, 12, -0.50, 0.25, 24, tpTerraceMat, concreteMat));
      const tpHomeMat = new THREE.MeshStandardMaterial({ color: '#f1ede4', roughness: 0.82 });
      [[-140, -(cfDist + 64)], [10, -(cfDist + 68)], [135, -(cfDist + 60)]].forEach(([hx, hz]) => {
        const h = addBuilding(hx, hz, 36, 26, 12, tpHomeMat, '#7c2d12', 0.14);
        h.position.y = 10;
      });
      grp.add(buildNaturalPineOrOakGrove([[-235, -305], [-165, -385], [-85, -420], [0, -430], [85, -420], [165, -385], [235, -305]], trunkMat, leafMat, true));
      [[-195, -245, 36, 3.2, -1.2], [195, -245, 36, -3.2, -1.2]].forEach(([px, pz, ph, cx, cz]) => {
        const p = buildCaliforniaPalmTree(ph, cx, cz);
        p.position.set(px, 0, pz);
        grp.add(p);
      });
    } else if (id === 'hs-monte-vista') {
      // Monte Vista HS — Monarchs Field (Spring Valley): Maroon foul aprons w/ gold "MV", maroon fence, dry chaparral olive-tan berm (NO turfTex stripes!) & hillside homes nestled cleanly into slope!
      const mvApronMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.78 });
      [-1, 1].forEach((side) => {
        const apron = new THREE.Mesh(new THREE.PlaneGeometry(28, 18), mvApronMat);
        apron.rotation.x = -Math.PI / 2;
        apron.rotation.z = -side * 0.72;
        apron.position.set(side * 25, 0.044, -9);
        grp.add(apron);
      });
      const mvTex = makeTurfStencilTexture('MV', '#fde68a', '#7f1d1d', 'block', maxAniso);
      addTurfDecal(mvTex, -25, -9, 13, 8, 0.72);
      addTurfDecal(mvTex, 25, -9, 13, 8, -0.72);
      const mvBermMat = new THREE.MeshStandardMaterial({ color: '#6b5e3c', roughness: 0.96, side: THREE.DoubleSide });
      grp.add(buildOutfieldBerm(stSpec.wallDist, 14, 76, 1.5, 18, -0.28, 0.68, 32, mvBermMat, concreteMat));
      const mvHouseMat = new THREE.MeshStandardMaterial({ color: '#efe5d0', roughness: 0.82 });
      [[-110, -(cfDist + 56)], [0, -(cfDist + 60)], [110, -(cfDist + 54)], [200, -(cfDist + 38)]].forEach(([hx, hz]) => {
        const h = addBuilding(hx, hz, 34, 24, 12, mvHouseMat, '#7c2d12', 0.12);
        h.position.y = 7.0;
      });
      grp.add(buildMountainRange({ minDist: 680, depth: 240, maxHeight: 95, phiSpan: 1.2, seed: 12.1, sharpFold: false, lowHex: '#253322', midHex: '#5a5038', peakHex: '#84745c' }));
      grp.add(buildNaturalPineOrOakGrove([[-210, -335], [-115, -405], [-15, -425], [140, -405], [220, -335]], trunkMat, leafMat, false));
    } else if (id === 'hs-poway') {
      // Poway HS — Titan Field (North County): Navy windscreen, subtle concentric mowed grass rings around mound, light-green 3B shack & courts
      const titanTex = makeTurfStencilTexture('TITANS', '#ffffff', '#1e3a8a', 'block', maxAniso);
      addTurfDecal(titanTex, 0, 14, 17, 8, 0);
      const mowLightMat = new THREE.MeshBasicMaterial({ color: '#bef264', transparent: true, opacity: 0.075, depthWrite: false, side: THREE.DoubleSide });
      for (let ri = 0; ri < 7; ri++) {
        const rIn = 104 + ri * 44;
        const rOut = rIn + 22;
        const mowBand = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 48, 1, Math.PI * 0.22, Math.PI * 0.56), mowLightMat);
        mowBand.rotation.x = -Math.PI / 2;
        mowBand.position.set(0, 0.038, -60.5);
        grp.add(mowBand);
      }
      const lightGreenDug = new THREE.MeshStandardMaterial({ color: '#6b9080', roughness: 0.76 });
      addBuilding(-138, -110, 26, 48, 12, lightGreenDug, '#334155', 0.78);
      const tennisCourt = new THREE.Mesh(new THREE.PlaneGeometry(54, 40), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 }));
      tennisCourt.rotation.x = -Math.PI / 2;
      tennisCourt.position.set(-225, 0.08, -220);
      grp.add(tennisCourt);
      grp.add(buildMountainRange({ minDist: 760, depth: 240, maxHeight: 95, phiSpan: 1.22, seed: 12.6, sharpFold: false, lowHex: '#253322', midHex: '#5a5038', peakHex: '#84745c' }));
      grp.add(buildNaturalPineOrOakGrove([[-195, -370], [185, -365], [115, -415]], trunkMat, leafMat, false));
    } else if (id === 'hs-granite') {
      // Granite Hills HS — Eagles Field (El Cajon): 16-ft black CF mesh wall, palm treeline, red football track outside LF, campus pool/gym behind RF & smooth distant El Cajon ridge
      const eaglesTex = makeTurfStencilTexture('EAGLES', '#cbd5e1', '#172554', 'block', maxAniso);
      addTurfDecal(eaglesTex, 0, 14, 18, 8, 0);
      const lfTrack = new THREE.Mesh(new THREE.RingGeometry(48, 72, 32), new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.84 }));
      lfTrack.rotation.x = -Math.PI / 2;
      lfTrack.position.set(-265, 0.08, -260);
      const lfField = new THREE.Mesh(new THREE.CircleGeometry(47, 28), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.86 }));
      lfField.rotation.x = -Math.PI / 2;
      lfField.position.set(-265, 0.09, -260);
      grp.add(lfTrack, lfField);
      addBuilding(245, -285, 76, 36, 16, new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.78 }), '#1e3a8a', -0.45);
      [[-215, -330, 36, 2.2, -1], [-165, -365, 38, -1.8, 1], [165, -360, 38, 1.8, -1], [215, -320, 36, -2.0, 1]].forEach(([px, pz, ph, cx, cz]) => {
        const p = buildCaliforniaPalmTree(ph, cx, cz);
        p.position.set(px, 0, pz);
        grp.add(p);
      });
      grp.add(buildMountainRange({ minDist: 720, depth: 250, maxHeight: 96, phiSpan: 1.22, seed: 14.1, sharpFold: false, lowHex: '#2f3b26', midHex: '#5a523c', peakHex: '#736a54' }));
    } else if (id === 'hs-santana') {
      // Santana HS — Sultans Field (Santee): Purple home-plate halo circle, 3B courts, white campus roof & distant Santee ridge
      const purpleHalo = new THREE.Mesh(new THREE.CircleGeometry(15.2, 36), new THREE.MeshStandardMaterial({ color: '#581c87', roughness: 0.78 }));
      purpleHalo.rotation.x = -Math.PI / 2;
      purpleHalo.position.set(0, 0.039, 0.2);
      grp.add(purpleHalo);
      const sultansTex = makeTurfStencilTexture('SANTANA', '#f8fafc', '#581c87', 'block', maxAniso);
      addTurfDecal(sultansTex, 0, 14, 18, 8, 0);
      const court3b = new THREE.Mesh(new THREE.PlaneGeometry(58, 42), new THREE.MeshStandardMaterial({ color: '#1e40af', roughness: 0.84 }));
      court3b.rotation.x = -Math.PI / 2;
      court3b.rotation.z = 0.75;
      court3b.position.set(-158, 0.08, -125);
      grp.add(court3b);
      const santeeStucco = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.76 });
      addBuilding(-205, -340, 88, 34, 15, santeeStucco, '#cbd5e1', 0.42);
      grp.add(buildMountainRange({ minDist: 720, depth: 250, maxHeight: 112, phiSpan: 1.22, seed: 15.7, sharpFold: false, lowHex: '#273124', midHex: '#5a4f3c', peakHex: '#7c7058' }));
      grp.add(buildNaturalPineOrOakGrove([[-210, -345], [0, -425], [140, -405], [215, -345]], trunkMat, leafMat, false));
    } else if (id === 'hs-grossmont') {
      // Grossmont HS — Gizoni Field (La Mesa): Blue/Black-CF/17-ft-RF fence, "Welcome to / GIZONI FIELD" in LCF, asphalt parking lot + cars + twin solar carport canopies behind CF–RF, teal LF park shack & open urban horizon (NO mountains!)
      const ghsTex = makeTurfStencilTexture('FOOTHILLERS', '#f8fafc', '#1d4ed8', 'block', maxAniso);
      addTurfDecal(ghsTex, 0, 14, 21, 8, 0);
      const gizC = document.createElement('canvas');
      gizC.width = 512;
      gizC.height = 256;
      const gctx = gizC.getContext('2d');
      gctx.fillStyle = '#1e3a8a';
      gctx.fillRect(0, 0, 512, 256);
      gctx.strokeStyle = '#facc15';
      gctx.lineWidth = 10;
      gctx.strokeRect(8, 8, 496, 240);
      gctx.fillStyle = '#fef08a';
      gctx.font = 'bold 34px Georgia, serif';
      gctx.textAlign = 'center';
      gctx.fillText('Welcome to', 256, 72);
      gctx.fillStyle = '#facc15';
      gctx.font = '900 72px Georgia, serif';
      gctx.fillText('GIZONI FIELD', 256, 178);
      const gizoniTex = new THREE.CanvasTexture(gizC);
      gizoniTex.colorSpace = THREE.SRGBColorSpace;
      gizoniTex.anisotropy = maxAniso;
      const gizPhi = -0.19;
      const gizDist = stSpec.wallDist(gizPhi) + 18;
      const gizSign = new THREE.Group();
      gizSign.position.set(Math.sin(gizPhi) * gizDist, 18.0, -Math.cos(gizPhi) * gizDist);
      gizSign.rotation.y = -gizPhi;
      const gizBoard = new THREE.Mesh(new THREE.BoxGeometry(38, 16.5, 1.4), [
        new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.5 }),
        new THREE.MeshBasicMaterial({ map: gizoniTex, fog: false }),
        new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.5 })
      ]);
      const gizPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 18.5, 8), steelMat);
      gizPostL.position.set(-14, -9.2, -0.4);
      const gizPostR = gizPostL.clone();
      gizPostR.position.x = 14;
      gizSign.add(gizBoard, gizPostL, gizPostR);
      grp.add(gizSign);

      // Large Asphalt Parking Lot behind CF–RF + 12 parked cars + 2 long rows of angled solar carport canopies
      const ghsLotMat = new THREE.MeshStandardMaterial({ map: makeParkingLotTexture(maxAniso), roughness: 0.88 });
      const ghsLot = new THREE.Mesh(new THREE.PlaneGeometry(340, 165), ghsLotMat);
      ghsLot.rotation.x = -Math.PI / 2;
      ghsLot.rotation.z = -0.28;
      ghsLot.position.set(170, 0.06, -(cfDist + 30));
      grp.add(ghsLot);
      grp.add(buildParkedCarsGroup([
        [68, -(cfDist + 46)], [88, -(cfDist + 40)], [108, -(cfDist + 34)], [128, -(cfDist + 28)], [148, -(cfDist + 22)], [168, -(cfDist + 16)],
        [188, -(cfDist + 10)], [208, -(cfDist + 4)], [228, -(cfDist - 6)], [248, -(cfDist - 16)], [140, -(cfDist + 56)], [170, -(cfDist + 48)]
      ], -0.28));

      const solarPanelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.45, roughness: 0.34 });
      const solarRimMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.5, roughness: 0.4 });
      [[108, -(cfDist + 42), 148, -0.28], [218, -(cfDist - 4), 148, -0.52]].forEach(([sx, sz, sLen, sYaw]) => {
        const scGrp = new THREE.Group();
        scGrp.position.set(sx, 0, sz);
        scGrp.rotation.y = sYaw;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(sLen, 1.3, 28), solarPanelMat);
        deck.position.y = 14.5;
        deck.rotation.x = 0.16;
        const edgeRim = new THREE.Mesh(new THREE.BoxGeometry(sLen + 2, 1.4, 1.4), solarRimMat);
        edgeRim.position.set(0, 12.6, 13.8);
        scGrp.add(deck, edgeRim);
        for (let px = -sLen * 0.4; px <= sLen * 0.4; px += sLen * 0.2) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 14.5, 8), steelMat);
          col.position.set(px, 7.25, 0);
          scGrp.add(col);
        }
        grp.add(scGrp);
      });

      // Small teal LF park shack + mature park trees behind LF/LCF + 1B tennis courts
      addBuilding(-165, -(cfDist + 28), 32, 22, 11, new THREE.MeshStandardMaterial({ color: '#477688', roughness: 0.78 }), '#334155', 0.32);
      const ghsCourts = new THREE.Mesh(new THREE.PlaneGeometry(54, 40), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 }));
      ghsCourts.rotation.x = -Math.PI / 2;
      ghsCourts.rotation.z = -0.75;
      ghsCourts.position.set(162, 0.08, -118);
      grp.add(ghsCourts);
      grp.add(buildNaturalPineOrOakGrove([[-215, -310], [-145, -385], [-65, -425], [20, -430]], trunkMat, leafMat, false));
      [[-185, -(cfDist + 24), 38, 2.4, -1], [210, -(cfDist + 14), 38, -2.4, 1]].forEach(([px, pz, ph, cx, cz]) => {
        const p = buildCaliforniaPalmTree(ph, cx, cz);
        p.position.set(px, 0, pz);
        grp.add(p);
      });
    } else if (id === 'hs-valhalla') {
      // Valhalla HS — Norsemen Field (Rancho San Diego): Alternating orange/blue "V A L" behind plate + Left-Field Football Stadium Complex + Olive Chaparral Hill behind CF/RCF!
      const vOrangeTex = makeTurfStencilTexture('V', '#f97316', '#1e3a8a', 'block', maxAniso);
      const aBlueTex = makeTurfStencilTexture('A', '#3b82f6', '#1e3a8a', 'block', maxAniso);
      const lBlueTex = makeTurfStencilTexture('L', '#3b82f6', '#1e3a8a', 'block', maxAniso);
      addTurfDecal(vOrangeTex, -9, 14, 7, 7, 0);
      addTurfDecal(aBlueTex, 0, 14, 7, 7, 0);
      addTurfDecal(lBlueTex, 9, 14, 7, 7, 0);

      // Left-Field Football Stadium Complex clearly visible over LF wall: red oval track, lined football turf, goalposts, elevated multi-tier bleachers, press box & stadium lights
      const fbGrp = new THREE.Group();
      fbGrp.position.set(-265, 0, -265);
      fbGrp.rotation.y = 0.62;
      const fbTrack = new THREE.Mesh(new THREE.RingGeometry(52, 74, 36), new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.85 }));
      fbTrack.rotation.x = -Math.PI / 2;
      fbTrack.scale.set(1.45, 0.92, 1);
      fbTrack.position.y = 0.08;
      const fbTurf = new THREE.Mesh(new THREE.PlaneGeometry(142, 76), new THREE.MeshStandardMaterial({ map: makeFootballFieldTexture(maxAniso), roughness: 0.86 }));
      fbTurf.rotation.x = -Math.PI / 2;
      fbTurf.position.y = 0.12;
      const gpMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4, metalness: 0.3 });
      [-66, 66].forEach((gx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 9, 8), gpMat);
        post.position.set(gx, 4.5, 0);
        const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 14, 8), gpMat);
        cross.rotation.x = Math.PI / 2;
        cross.position.set(gx, 9, 0);
        const upL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 11, 8), gpMat);
        upL.position.set(gx, 14.5, -7);
        const upR = upL.clone();
        upR.position.z = 7;
        fbGrp.add(post, cross, upL, upR);
      });
      const fbBleachers = buildAluminumBleacherSection(126, 12, steelMat, new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6 }));
      fbBleachers.position.set(0, 2, -62);
      const pressBox = addBuilding(0, -96, 36, 12, 11, new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.6 }), '#0f172a', 0);
      grp.remove(pressBox);
      pressBox.position.y = 20;
      fbGrp.add(pressBox);
      [-76, 76].forEach((lx) => {
        const fbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.05, 68, 10), steelMat);
        fbPole.position.set(lx, 34, -76);
        const fbHead = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 1.5), new THREE.MeshBasicMaterial({ color: '#e2e8f0' }));
        fbHead.position.set(lx, 67, -75);
        fbGrp.add(fbPole, fbHead);
      });
      fbGrp.add(fbTrack, fbTurf, fbBleachers);
      grp.add(fbGrp);

      // Olive chaparral mound strictly behind CF–RCF ONLY (LF sky stays completely open behind football stadium!)
      grp.add(
        buildMountainRange({
          minDist: 495,
          depth: 245,
          maxHeight: 118,
          phiCenter: 0.32,
          phiSpan: 0.60,
          seed: 18.2,
          sharpFold: false,
          lowHex: '#2f3f26',
          midHex: '#465432',
          peakHex: '#5b6640'
        })
      );
      const chapPts = [];
      for (let i = 0; i < 12; i++) {
        const phi = 0.06 + (i / 11) * 0.56;
        const d = 468 + ((i * 19) % 24);
        chapPts.push([Math.sin(phi) * d, -Math.cos(phi) * d]);
      }
      grp.add(buildNaturalPineOrOakGrove(chapPts, trunkMat, new THREE.MeshStandardMaterial({ color: '#3f522d', roughness: 0.88 }), false));
    } else {
      // Rancho Bernardo HS (San Diego): 8-lane bright blue swimming pool complex outside 3B + adjacent softball dirt + 4 spaced palms + distant Carmel Mtn ranch ridge!
      const poolMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(42, 68),
        new THREE.MeshPhysicalMaterial({ color: '#0284c7', roughness: 0.14, clearcoat: 0.85 })
      );
      poolMesh.rotation.x = -Math.PI / 2;
      poolMesh.rotation.z = 0.42;
      poolMesh.position.set(-148, 0.14, -42);
      grp.add(poolMesh);
      const sbDirt = new THREE.Mesh(new THREE.CircleGeometry(46, 24), dirtMat);
      sbDirt.rotation.x = -Math.PI / 2;
      sbDirt.position.set(78, 0.08, -(cfDist + 95));
      grp.add(sbDirt);
      const roofTerr = '#b45309';
      const stucco = new THREE.MeshStandardMaterial({ color: '#efe5cc', roughness: 0.84 });
      [[-210, -685], [-105, -700], [5, -715], [115, -705], [220, -680]].forEach(([hx, hz]) => {
        addBuilding(hx, hz, 34, 26, 13, stucco, roofTerr, 0.15);
      });
      [[-185, -(cfDist + 22), 36, 2.0, -1], [-105, -(cfDist + 26), 38, -1.6, 1.1], [62, -(cfDist + 26), 37, 1.5, -0.8], [148, -(cfDist + 20), 35, -2.0, 1.0]].forEach(([px, pz, ph, cx, cz]) => {
        const p = buildCaliforniaPalmTree(ph, cx, cz);
        p.position.set(px, 0, pz);
        grp.add(p);
      });
      grp.add(buildNaturalPineOrOakGrove([[-150, -455], [0, -470], [160, -455]], trunkMat, leafMat, false));
      grp.add(buildMountainRange({ minDist: 740, depth: 240, maxHeight: 72, phiSpan: 1.18, seed: 8.3, sharpFold: false, lowHex: '#253526', midHex: '#4f5439', peakHex: '#737054' }));
    }

    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.48, 24, 10), steelMat);
    flagPole.position.set(48, 34, -(cfDist + 42));
    const flagPivot = new THREE.Group();
    flagPivot.position.set(48, 44, -(cfDist + 42));
    const flagMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 5.5),
      new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide })
    );
    flagMesh.position.set(8, 0, 0);
    flagPivot.add(flagMesh);
    grp.add(flagPole, flagPivot);
    windFlags.push(flagPivot);

    return grp;
  }

  function getOrBuildStadiumGroup(id) {
    if (stadiumGroups[id]) return stadiumGroups[id];
    const spec = stadiumSpecs[id] || stadiumSpecs.sdsu;
    const g = buildStadiumGroup(spec);
    g.visible = false;
    scene.add(g);
    stadiumGroups[id] = g;
    return g;
  }

  /* =========================================================
     Pre-Allocated Camera & State Sync API (4 Views)
     ========================================================= */
  const _camTargetPos = new THREE.Vector3();
  const _camTargetLook = new THREE.Vector3();
  const _camCurLook = new THREE.Vector3(0, 3.1, -55);
  const _camStartPos = new THREE.Vector3(0.22, 4.9, 14.5);
  const _camStartLook = new THREE.Vector3(0, 3.1, -55);
  const _camArcDir = new THREE.Vector3();
  const _projVec = new THREE.Vector3();
  const _batUp = new THREE.Vector3(0, 1, 0);
  const _batDown = new THREE.Vector3(0, -1, 0);
  const _batKnob = new THREE.Vector3();
  const _batDir = new THREE.Vector3();
  const _batStanceAimK = new THREE.Vector3();
  const _batStanceAimD = new THREE.Vector3();
  const _batHandsLocal = new THREE.Vector3();
  const _armVec = new THREE.Vector3();
  const _armDir = new THREE.Vector3();
  const _armQuat = new THREE.Quaternion();
  const _invArmQuat = new THREE.Quaternion();
  const _elbowLocal = new THREE.Vector3();
  const _elbowDir = new THREE.Vector3();
  const _foreDir = new THREE.Vector3();
  const _batStanceK = new THREE.Vector3(-2.46, 4.18, 0.62);
  const _batStanceD = new THREE.Vector3(-0.18, 0.94, 0.29).normalize();
  const _batSlotK = new THREE.Vector3(-2.55, 3.24, 0.72);
  const _batSlotD = new THREE.Vector3(-0.34, 0.36, 0.87).normalize();
  const _batFollowK = new THREE.Vector3(-2.36, 4.12, -0.68);
  const _batFollowD = new THREE.Vector3(-0.56, 0.56, -0.61).normalize();
  const _batFollowOneHandK = new THREE.Vector3(-2.62, 4.48, -0.92);
  const _batFollowOneHandD = new THREE.Vector3(-0.74, 0.42, -0.52).normalize();
  const _batContactK = new THREE.Vector3();
  const _batContactD = new THREE.Vector3();
  const _topHandReleaseTarget = new THREE.Vector3();

  const CAMERA_FOVS = {
    'strike-zone': 40,
    'fish-eye': 55,
    'show-15': 43,
    broadcast: 34,
    'swing-lab': 42
  };
  const camTrans = {
    active: false,
    t: 0,
    dur: 0.6,
    arcLift: 1.4,
    arcOut: 2.8,
    fromFov: 40
  };
  let impactShake = 0;
  let lastRenderPhase = 'idle';

  function startCamTransition(dur = 0.6, arcLift = 1.4, arcOut = 2.8) {
    _camStartPos.copy(camera.position);
    _camStartLook.copy(_camCurLook);
    camTrans.fromFov = camera.fov;
    camTrans.dur = Math.max(0.18, dur);
    camTrans.arcLift = arcLift;
    camTrans.arcOut = arcOut;
    camTrans.t = 0;
    camTrans.active = true;
  }

  let curStadiumId = '';
  let curLightingMode = 'auto'; // 'auto' | 'morning' | 'day' | 'golden' | 'night'
  let curBatId = '';
  let curCameraMode = 'strike-zone'; // 'strike-zone' | 'fish-eye' | 'show-15' | 'broadcast' | 'swing-lab'
  let curFollowBall = true; // true = Track Ball mid-air; false = Let It Fly from plate
  let curBatterHand = 'R'; // 'R' | 'L'
  let curPitcherHand = 'R'; // 'R' | 'L'
  let curDeliveryMode = 'pitcher'; // 'pitcher' | 'machine'

  function applyBatterHandLayout() {
    const hSign = curBatterHand === 'L' ? -1 : 1;
    batter.root.position.set(-2.95 * hSign, 0.05, 0.25);
    batter.torso.rotation.y = hSign * Math.PI * 0.5;
    batter.head.position.x = 0.1 * hSign;
    batter.helmet.position.x = 0.1 * hSign;
    batter.earFlap.position.x = 0.12 * hSign;
    batter.earFlap.rotation.y = hSign === -1 ? Math.PI : 0;
    batter.cFlap.position.x = 0.27 * hSign;
    batter.cFlap.rotation.set(0.18, -0.38 * hSign, -0.3 * hSign);
    batter.visor.position.x = 0.32 * hSign;
    batter.visor.rotation.z = hSign * (-Math.PI * 0.5 + 0.4);
    batter.neck.position.x = 0.06 * hSign;
    batter.shoulderL.position.x = 0.18 * hSign;
    batter.shoulderR.position.x = 0.18 * hSign;
    batter.topArm.position.x = 0.22 * hSign;
    batter.bottomArm.position.x = 0.28 * hSign;
    batter.backLeg.hip.position.x = 0.02 * hSign;
    batter.backLeg.hip.rotation.z = -0.06 * hSign;
    batter.strideLeg.hip.position.x = 0.02 * hSign;
    batter.strideLeg.hip.rotation.z = 0.06 * hSign;
    const bShoe = batter.backLeg.knee.children[2];
    const sShoe = batter.strideLeg.knee.children[2];
    if (bShoe) bShoe.rotation.y = hSign * (Math.PI / 2);
    if (sShoe) sShoe.rotation.y = hSign * (Math.PI / 2);

    _batStanceK.set(-2.46 * hSign, 4.18, 0.62);
    _batStanceD.set(-0.18 * hSign, 0.94, 0.29).normalize();
    _batSlotK.set(-2.55 * hSign, 3.24, 0.72);
    _batSlotD.set(-0.34 * hSign, 0.36, 0.87).normalize();
    _batFollowK.set(-2.36 * hSign, 4.12, -0.68);
    _batFollowD.set(-0.56 * hSign, 0.56, -0.61).normalize();
    _batFollowOneHandK.set(-2.62 * hSign, 4.48, -0.92);
    _batFollowOneHandD.set(-0.74 * hSign, 0.42, -0.52).normalize();
  }

  function applyPitcherHandLayout() {
    const pSign = curPitcherHand === 'L' ? -1 : 1;
    pitcher.throwArmPivot.position.x = -0.68 * pSign;
    pitcher.gloveArmPivot.position.x = 0.68 * pSign;
  }

  function setBatterHand(hand) {
    const next = hand === 'L' ? 'L' : 'R';
    if (curBatterHand === next) return;
    curBatterHand = next;
    applyBatterHandLayout();
    startCamTransition(0.46, 0.6, 1.4);
  }

  function setPitcherHand(hand) {
    const next = hand === 'L' ? 'L' : 'R';
    if (curPitcherHand === next) return;
    curPitcherHand = next;
    applyPitcherHandLayout();
  }

  function setDeliveryMode(mode) {
    curDeliveryMode = mode === 'machine' ? 'machine' : 'pitcher';
  }

  const LIGHTING_PRESETS = {
    morning: {
      skyTop: '#3b82f6',
      skyMid: '#93c5fd',
      skyLow: '#e0f2fe',
      hemiSky: '#e0f2fe',
      hemiGround: '#1e3a28',
      hemiInt: 1.08,
      keyHex: '#fffbeb',
      keyInt: 2.38,
      keyPos: [145, 92, 60],
      rimHex: '#bae6fd',
      rimInt: 0.72,
      exposure: 1.16,
      lightsOn: false
    },
    day: {
      skyTop: '#2563eb',
      skyMid: '#60a5fa',
      skyLow: '#dbeafe',
      hemiSky: '#e0f2fe',
      hemiGround: '#1f492d',
      hemiInt: 1.2,
      keyHex: '#fff7e6',
      keyInt: 2.8,
      keyPos: [95, 175, 80],
      rimHex: '#7dd3fc',
      rimInt: 0.85,
      exposure: 1.2,
      lightsOn: false
    },
    golden: {
      skyTop: '#1e293b',
      skyMid: '#b45309',
      skyLow: '#fdba74',
      hemiSky: '#fed7aa',
      hemiGround: '#24341f',
      hemiInt: 0.96,
      keyHex: '#ffb057',
      keyInt: 2.6,
      keyPos: [-165, 58, -110],
      rimHex: '#fb923c',
      rimInt: 1.05,
      exposure: 1.16,
      lightsOn: false
    },
    night: {
      skyTop: '#020617',
      skyMid: '#0b1628',
      skyLow: '#172844',
      hemiSky: '#93c5fd',
      hemiGround: '#132a1d',
      hemiInt: 0.92,
      keyHex: '#f1f5f9',
      keyInt: 2.2,
      keyPos: [70, 155, 45],
      rimHex: '#38bdf8',
      rimInt: 0.9,
      exposure: 1.18,
      lightsOn: true
    }
  };

  function applyLightingToActivePark() {
    const st = stadiumSpecs[curStadiumId] || stadiumSpecs.sdsu;
    const isCage = curStadiumId === 'cage';
    const resolvedMode =
      isCage
        ? 'night'
        : curLightingMode === 'auto'
          ? st.defaultLighting || 'day'
          : LIGHTING_PRESETS[curLightingMode]
            ? curLightingMode
            : 'day';
    const p = LIGHTING_PRESETS[resolvedMode] || LIGHTING_PRESETS.day;
    if (isCage) {
      paintSky(st.skyTop, st.skyMid, st.skyLow);
    } else {
      paintSky(p.skyTop, p.skyMid, p.skyLow);
    }
    hemi.color.set(p.hemiSky);
    hemi.groundColor.set(p.hemiGround);
    hemi.intensity = p.hemiInt;
    keyLight.color.set(p.keyHex);
    keyLight.intensity = p.keyInt;
    keyLight.position.set(p.keyPos[0], p.keyPos[1], p.keyPos[2]);
    rimLight.color.set(p.rimHex);
    rimLight.intensity = p.rimInt;
    renderer.toneMappingExposure = p.exposure;

    const grp = stadiumGroups[curStadiumId];
    if (grp && grp.userData && grp.userData.lightGroup) {
      const lg = grp.userData.lightGroup;
      const offHex = '#64748b';
      const onHex = '#f8fafc';
      if (lg.userData.bulbMatEven) lg.userData.bulbMatEven.color.set(p.lightsOn ? onHex : offHex);
      if (lg.userData.bulbMatOdd) lg.userData.bulbMatOdd.color.set(p.lightsOn ? onHex : offHex);
      if (lg.userData.glowHaloMat) {
        lg.userData.glowHaloMat.color.set('#e0f2fe');
        lg.userData.glowHaloMat.opacity = p.lightsOn ? 0.24 : 0.0;
      }
      if (Array.isArray(lg.userData.headGroups)) {
        for (const hg of lg.userData.headGroups) {
          hg.headGrp.rotation.set(hg.baseRx, hg.baseRy, hg.baseRz);
        }
      }
      if (Array.isArray(lg.userData.beamMats)) {
        for (const bm of lg.userData.beamMats) {
          bm.color.set('#e0f2fe');
          bm.opacity = p.lightsOn ? 0.052 : 0.0;
        }
      }
    }
    if (canvas) {
      canvas.dataset.stadium = curStadiumId;
      canvas.dataset.lighting = resolvedMode;
    }
  }

  function setLighting(mode) {
    const allowed = ['auto', 'morning', 'day', 'golden', 'night'];
    const next = allowed.includes(mode) ? mode : 'auto';
    curLightingMode = next;
    applyLightingToActivePark();
  }

  function setStadium(id) {
    const resolvedId = stadiumSpecs[id] ? id : 'sdsu';
    if (curStadiumId === resolvedId && stadiumGroups[resolvedId]) {
      applyLightingToActivePark();
      return;
    }
    if (celebrationState && celebrationState.active) {
      resetCelebration();
    }
    curStadiumId = resolvedId;
    const activeGrp = getOrBuildStadiumGroup(resolvedId);
    for (const k of Object.keys(stadiumGroups)) {
      stadiumGroups[k].visible = k === resolvedId;
    }
    activeGrp.visible = true;
    fieldGroup.visible = resolvedId !== 'cage';
    fieldDefenders.grp.visible = resolvedId !== 'cage';
    baserunner.root.visible = false;
    throwBallMesh.visible = false;
    const st = stadiumSpecs[resolvedId] || stadiumSpecs.sdsu;
    applyLightingToActivePark();

    // Subtle Surface & Dugout Team Trim Character Per Ballpark (bright base tints so textures pop!)
    if (resolvedId === 'coors') {
      turfMat.color.set('#e6f7ea');
      dirtMat.color.set('#efc29a');
    } else if (resolvedId === 'pk-park') {
      turfMat.color.set('#ddf7e8');
      dirtMat.color.set('#7c4a30');
    } else if (resolvedId === 'app-state') {
      turfMat.color.set('#e2f2d2');
      dirtMat.color.set('#7a2130');
    } else if (
      resolvedId === 'hs-corona' ||
      resolvedId === 'hs-rb' ||
      resolvedId === 'hs-eastlake' ||
      resolvedId === 'hs-cchs' ||
      resolvedId === 'hs-tp' ||
      resolvedId === 'hs-monte-vista' ||
      resolvedId === 'hs-poway' ||
      resolvedId === 'hs-granite' ||
      resolvedId === 'hs-santana' ||
      resolvedId === 'hs-grossmont' ||
      resolvedId === 'hs-valhalla'
    ) {
      turfMat.color.set(resolvedId === 'hs-tp' || resolvedId === 'hs-poway' || resolvedId === 'hs-santana' ? '#d9f2d0' : '#e2f2d2');
      dirtMat.color.set('#e3a77d');
    } else if (resolvedId === 'oracle' || resolvedId === 'petco' || resolvedId === 'ucsb' || resolvedId === 'sdsu') {
      turfMat.color.set('#ddf7e8');
      dirtMat.color.set('#dcb08e');
    } else {
      turfMat.color.set('#ffffff');
      dirtMat.color.set('#ffffff');
    }
    dugoutTrimMat.color.set(st.wallCap || '#00E5FF');
  }

  function setBat(id) {
    if (curBatId === id) return;
    curBatId = id;
    for (const k of Object.keys(batGroups)) {
      batGroups[k].visible = k === id;
    }
  }

  function setCameraMode(mode) {
    const aliases = {
      pov: 'strike-zone',
      track: 'broadcast',
      side: 'swing-lab',
      'strike-zone': 'strike-zone',
      'fish-eye': 'fish-eye',
      'show-15': 'show-15',
      broadcast: 'broadcast',
      'swing-lab': 'swing-lab'
    };
    const next = aliases[mode];
    if (next && next !== curCameraMode) {
      curCameraMode = next;
      const isSideSwap = next === 'swing-lab' || next === 'broadcast';
      startCamTransition(isSideSwap ? 0.64 : 0.52, isSideSwap ? 1.8 : 0.9, isSideSwap ? 4.2 : 1.6);
    }
  }

  function setFollowBall(enabled) {
    const next = Boolean(enabled);
    if (curFollowBall === next) return;
    curFollowBall = next;
    startCamTransition(0.42, 0.8, 0.5);
  }

  applyBatterHandLayout();
  applyPitcherHandLayout();
  setStadium('sdsu');
  setBat('goods-2026');

  function resize(width, height) {
    const w = Math.max(160, Math.round(Number(width) || 0));
    const h = Math.max(90, Math.round(Number(height) || 0));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function projectWorldToNorm(wx, wy, wz) {
    _projVec.set(wx, wy, wz).project(camera);
    return {
      nx: (_projVec.x + 1) * 0.5,
      ny: (1 - _projVec.y) * 0.5
    };
  }

  function smoothStep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function updateAndRender(simState, dt) {
    const pSign = curPitcherHand === 'L' ? -1 : 1;
    const hSign = curBatterHand === 'L' ? -1 : 1;
    const useMachine = (simState.deliveryMode || curDeliveryMode) === 'machine';

    pitcher.root.visible = !useMachine;
    pitchingMachine.grp.visible = useMachine;
    if (useMachine) {
      pitchingMachine.wheelTop.rotation.x -= dt * 34;
      pitchingMachine.wheelBot.rotation.x += dt * 34;
    } else {
      const pStridePivot = pSign > 0 ? pitcher.leftLegPivot : pitcher.rightLegPivot;
      const pStrideKnee = pSign > 0 ? pitcher.leftKneePivot : pitcher.rightKneePivot;
      const pPlantPivot = pSign > 0 ? pitcher.rightLegPivot : pitcher.leftLegPivot;
      const pPlantKnee = pSign > 0 ? pitcher.rightKneePivot : pitcher.leftKneePivot;

      // Fluid Multi-Phase Pitcher Biomechanics (RHP & LHP Stride + High 3/4 Whip)
      if (simState.phase === 'windup') {
        const p = clamp(simState.t, 0, 1);
        const lift = smoothStep(0.0, 0.44, p);
        const drop = smoothStep(0.42, 0.85, p);
        const whip = smoothStep(0.62, 1.0, p);

        pStridePivot.rotation.x = -lift * 1.12 + drop * 1.48;
        pStrideKnee.rotation.x = lift * 1.32 - drop * 1.12;
        pPlantPivot.rotation.x = 0;
        pPlantKnee.rotation.x = 0.12 + drop * 0.32;
        pitcher.torsoPivot.rotation.y = pSign * (-0.34 * lift + 0.52 * whip);
        pitcher.torsoPivot.rotation.x = 0.24 * whip;
        pitcher.throwArmPivot.rotation.x = -whip * 2.55 + Math.sin(whip * Math.PI) * 0.45;
        pitcher.throwArmPivot.rotation.z = pSign * (-0.25 * drop + 0.15 * whip);
        pitcher.throwElbowPivot.rotation.x = -0.95 * Math.sin(p * Math.PI);
        pitcher.gloveArmPivot.rotation.x = -0.52 * lift + 0.18 * whip;
        pitcher.gloveElbowPivot.rotation.x = -0.82;
        pitcher.root.position.z = -60.5 + drop * 4.8;
        pitcher.handBall.visible = p < 0.96;
      } else if (simState.phase === 'pitch') {
        pStridePivot.rotation.x = THREE.MathUtils.damp(pStridePivot.rotation.x, 0.28, 12, dt);
        pStrideKnee.rotation.x = THREE.MathUtils.damp(pStrideKnee.rotation.x, 0.14, 12, dt);
        pPlantPivot.rotation.x = THREE.MathUtils.damp(pPlantPivot.rotation.x, 0, 12, dt);
        pPlantKnee.rotation.x = THREE.MathUtils.damp(pPlantKnee.rotation.x, 0.2, 12, dt);
        pitcher.torsoPivot.rotation.y = THREE.MathUtils.damp(pitcher.torsoPivot.rotation.y, pSign * 0.24, 10, dt);
        pitcher.torsoPivot.rotation.x = THREE.MathUtils.damp(pitcher.torsoPivot.rotation.x, 0.18, 10, dt);
        pitcher.throwArmPivot.rotation.x = THREE.MathUtils.damp(pitcher.throwArmPivot.rotation.x, 1.24, 14, dt);
        pitcher.throwElbowPivot.rotation.x = THREE.MathUtils.damp(pitcher.throwElbowPivot.rotation.x, -0.24, 12, dt);
        pitcher.gloveArmPivot.rotation.x = THREE.MathUtils.damp(pitcher.gloveArmPivot.rotation.x, -0.25, 10, dt);
        pitcher.gloveElbowPivot.rotation.x = THREE.MathUtils.damp(pitcher.gloveElbowPivot.rotation.x, -0.95, 10, dt);
        pitcher.root.position.z = THREE.MathUtils.damp(pitcher.root.position.z, -56.6, 12, dt);
        pitcher.handBall.visible = false;
      } else {
        pitcher.leftLegPivot.rotation.x = THREE.MathUtils.damp(pitcher.leftLegPivot.rotation.x, 0, 7, dt);
        pitcher.leftKneePivot.rotation.x = THREE.MathUtils.damp(pitcher.leftKneePivot.rotation.x, 0.08, 7, dt);
        pitcher.rightLegPivot.rotation.x = THREE.MathUtils.damp(pitcher.rightLegPivot.rotation.x, 0, 7, dt);
        pitcher.rightKneePivot.rotation.x = THREE.MathUtils.damp(pitcher.rightKneePivot.rotation.x, 0.06, 7, dt);
        pitcher.torsoPivot.rotation.y = THREE.MathUtils.damp(pitcher.torsoPivot.rotation.y, 0, 7, dt);
        pitcher.torsoPivot.rotation.x = THREE.MathUtils.damp(pitcher.torsoPivot.rotation.x, 0, 7, dt);
        pitcher.throwArmPivot.rotation.x = THREE.MathUtils.damp(pitcher.throwArmPivot.rotation.x, 0.12, 7, dt);
        pitcher.throwArmPivot.rotation.z = THREE.MathUtils.damp(pitcher.throwArmPivot.rotation.z, 0, 7, dt);
        pitcher.throwElbowPivot.rotation.x = THREE.MathUtils.damp(pitcher.throwElbowPivot.rotation.x, -0.35, 7, dt);
        pitcher.gloveArmPivot.rotation.x = THREE.MathUtils.damp(pitcher.gloveArmPivot.rotation.x, -0.32, 7, dt);
        pitcher.gloveElbowPivot.rotation.x = THREE.MathUtils.damp(pitcher.gloveElbowPivot.rotation.x, -0.6, 7, dt);
        pitcher.root.position.z = THREE.MathUtils.damp(pitcher.root.position.z, -60.5, 5, dt);
        pitcher.handBall.visible = true;
      }
    }

    const swingRaw = clamp((simState.swingAngle + 0.42) / 1.37, 0, 1);
    // Keep batter & barrel ALWAYS visible during swings & flights! Keep umpire clear of tight catcher cameras (Strike Zone / Show 15 / Fish Eye).
    const hideCloseBackCrew = curCameraMode === 'strike-zone' && curStadiumId !== 'cage';
    const hideCloseUmpire = (curCameraMode === 'strike-zone' || curCameraMode === 'show-15' || curCameraMode === 'fish-eye') && curStadiumId !== 'cage';
    batPivot.visible = true;
    batter.root.visible = true;
    plateCrew.grp.visible = !hideCloseBackCrew;
    plateCrew.ump.visible = !hideCloseUmpire && curStadiumId !== 'cage';

    // Umpire Articulated Strike/Ball Call Animations
    if (plateCrew.ump.visible) {
      const umpCall = simState.umpCall || '';
      const isStrikeCall = umpCall === 'strike' || umpCall === 'strikeout';
      const isBallCall = umpCall === 'ball';
      const targetRx = isStrikeCall ? -1.65 : isBallCall ? -0.45 : 0.25;
      const targetRz = isStrikeCall ? -0.38 : 0.08;
      const targetElb = isStrikeCall ? -0.32 : -0.82;
      const targetLx = isBallCall ? -0.45 : 0.25;
      plateCrew.umpArmR.shoulder.rotation.x = THREE.MathUtils.damp(plateCrew.umpArmR.shoulder.rotation.x, targetRx, 14, dt);
      plateCrew.umpArmR.shoulder.rotation.z = THREE.MathUtils.damp(plateCrew.umpArmR.shoulder.rotation.z, targetRz, 14, dt);
      plateCrew.umpArmR.elbow.rotation.x = THREE.MathUtils.damp(plateCrew.umpArmR.elbow.rotation.x, targetElb, 14, dt);
      plateCrew.umpArmL.shoulder.rotation.x = THREE.MathUtils.damp(plateCrew.umpArmL.shoulder.rotation.x, targetLx, 10, dt);
      plateCrew.umpArmL.elbow.rotation.x = THREE.MathUtils.damp(plateCrew.umpArmL.elbow.rotation.x, -0.85, 10, dt);
      plateCrew.umpTorso.rotation.x = THREE.MathUtils.damp(plateCrew.umpTorso.rotation.x, isStrikeCall ? 0.02 : 0.22, 10, dt);
    }

    const pitchLoad = simState.phase === 'windup' ? smoothStep(0, 1, simState.t) * 0.28 : 0;
    const hipLead = smoothStep(0.0, 0.72, swingRaw);
    const torsoSep = smoothStep(0.14, 0.96, swingRaw);
    batter.pelvisGroup.rotation.y = THREE.MathUtils.damp(batter.pelvisGroup.rotation.y, hSign * (-0.16 - pitchLoad * 0.85 + hipLead * 1.32), 22, dt);
    batter.torsoPivot.rotation.y = THREE.MathUtils.damp(batter.torsoPivot.rotation.y, hSign * (-0.22 - pitchLoad + torsoSep * 1.56), 18, dt);
    batter.root.position.z = THREE.MathUtils.damp(batter.root.position.z, 0.25 - pitchLoad * 0.22 - clamp(swingRaw * 2.2, 0, 1) * 0.14, 16, dt);
    batter.backLeg.hip.rotation.y = THREE.MathUtils.damp(batter.backLeg.hip.rotation.y, hSign * (swingRaw * 0.62), 16, dt);
    batter.strideLegPivot.rotation.x = THREE.MathUtils.damp(batter.strideLegPivot.rotation.x, -pitchLoad * 0.58 + swingRaw * 0.16, 16, dt);
    const frontKneeFlex = swingRaw > 0.44 ? Math.max(0.04, 0.22 - (swingRaw - 0.44) * 0.32) : pitchLoad * 0.48 + 0.16;
    batter.strideKneePivot.rotation.x = THREE.MathUtils.damp(batter.strideKneePivot.rotation.x, frontKneeFlex, 18, dt);
    batter.backKneePivot.rotation.x = THREE.MathUtils.damp(batter.backKneePivot.rotation.x, 0.18 + swingRaw * 0.26, 16, dt);

    // Subtle MLB-The-Show-style Stance Bat Tracking following live PCI (pciLiveX, pciLiveY)
    const pciAimX = clamp(simState.pciLiveX || 0, -1.45, 1.45);
    const pciAimY = clamp(simState.pciLiveY || 0, -1.45, 1.45);
    _batStanceAimK.copy(_batStanceK);
    _batStanceAimK.x += pciAimX * 0.18;
    _batStanceAimK.y -= pciAimY * 0.16;
    _batStanceAimD.copy(_batStanceD);
    _batStanceAimD.x += pciAimX * 0.09;
    _batStanceAimD.y -= pciAimY * 0.07;
    _batStanceAimD.normalize();

    // Exact Vector Bat-to-Ball Contact Kinematics (barrel meets PCI target cleanly at swingRaw = 0.569)
    const sweetLen = 2.35;
    const tx = clamp(simState.swingTargetX != null ? simState.swingTargetX : pciAimX * 0.65, -1.05, 1.05);
    const ty = clamp(simState.swingTargetY != null ? simState.swingTargetY : 2.65 - pciAimY * 0.72, 1.45, 3.85);
    const kxC = hSign > 0 ? clamp(tx - 2.26, -2.62, -1.45) : clamp(tx + 2.26, 1.45, 2.62);
    const kyC = clamp(ty - 0.25, 1.45, 3.5);
    const dxC = tx - kxC;
    const dyC = ty - kyC;
    const remSq = Math.max(0.02, sweetLen * sweetLen - dxC * dxC - dyC * dyC);
    const kzC = Math.sqrt(remSq);
    _batContactK.set(kxC, kyC, kzC);
    _batContactD.set(dxC, dyC, -kzC).normalize();

    const sContact = 0.569343;
    const sSlot = 0.26;
    const isOneHandFinish = simState.finishStyle === 'one-hand';
    const followTargetK = isOneHandFinish ? _batFollowOneHandK : _batFollowK;
    const followTargetD = isOneHandFinish ? _batFollowOneHandD : _batFollowD;

    if (swingRaw <= sSlot) {
      const u = smoothStep(0, sSlot, swingRaw);
      _batKnob.lerpVectors(_batStanceAimK, _batSlotK, u);
      _batDir.lerpVectors(_batStanceAimD, _batSlotD, u).normalize();
    } else if (swingRaw <= sContact) {
      const u = smoothStep(sSlot, sContact, swingRaw);
      _batKnob.lerpVectors(_batSlotK, _batContactK, u);
      _batDir.lerpVectors(_batSlotD, _batContactD, u).normalize();
    } else {
      const u = smoothStep(sContact, 1.0, swingRaw);
      _batKnob.lerpVectors(_batContactK, followTargetK, u);
      _batDir.lerpVectors(_batContactD, followTargetD, u).normalize();
    }

    batPivot.position.copy(_batKnob);
    batPivot.quaternion.setFromUnitVectors(_batUp, _batDir);

    // Glue batter's bottom hand cleanly to grip; release top hand on 1-hand follow-through!
    batter.torsoPivot.updateMatrixWorld(true);
    _batHandsLocal.copy(_batKnob).addScaledVector(_batDir, 0.34);
    batter.torsoPivot.worldToLocal(_batHandsLocal);
    batter.handsGroup.position.copy(_batHandsLocal);

    const oneHandRelease = isOneHandFinish && swingRaw > sContact ? smoothStep(sContact + 0.04, 0.92, swingRaw) : 0;
    const topHandMesh = batter.handsGroup.children[0];
    if (topHandMesh) {
      topHandMesh.position.set(
        oneHandRelease * (0.42 * hSign),
        0.11 - oneHandRelease * 0.45,
        oneHandRelease * 0.48
      );
    }

    const aimArmToTarget = (armPivot, elbowPivot, targetLocal, poleX, poleY, poleZ) => {
      const L1 = 0.84;
      const L2 = 0.82;
      _armVec.copy(targetLocal).sub(armPivot.position);
      const rawDist = _armVec.length();
      if (rawDist < 0.04) return;
      const reach = clamp(rawDist, 0.24, L1 + L2 - 0.02);
      _armDir.copy(_armVec).multiplyScalar(1 / rawDist);
      const cosA = clamp((L1 * L1 + reach * reach - L2 * L2) / (2 * L1 * reach), -0.98, 0.98);
      const along = L1 * cosA;
      const perp = Math.sqrt(Math.max(0, L1 * L1 - along * along));
      const dotP = poleX * _armDir.x + poleY * _armDir.y + poleZ * _armDir.z;
      _elbowDir.set(poleX - _armDir.x * dotP, poleY - _armDir.y * dotP, poleZ - _armDir.z * dotP);
      if (_elbowDir.lengthSq() < 1e-4) _elbowDir.set(0, 1, 0);
      else _elbowDir.normalize();

      _elbowLocal.copy(armPivot.position).addScaledVector(_armDir, along).addScaledVector(_elbowDir, perp);
      _foreDir.copy(targetLocal).sub(_elbowLocal);
      const foreLen = _foreDir.length();
      _armDir.copy(_elbowLocal).sub(armPivot.position).normalize();
      _armQuat.setFromUnitVectors(_batDown, _armDir);
      armPivot.quaternion.copy(_armQuat);
      elbowPivot.position.set(0, -L1, 0);
      if (foreLen > 0.04) {
        _foreDir.multiplyScalar(1 / foreLen);
        _invArmQuat.copy(_armQuat).invert();
        _foreDir.applyQuaternion(_invArmQuat).normalize();
        elbowPivot.quaternion.setFromUnitVectors(_batDown, _foreDir);
      } else {
        elbowPivot.quaternion.setFromUnitVectors(_batDown, _batDown);
      }
    };

    _topHandReleaseTarget.copy(_batHandsLocal);
    if (oneHandRelease > 0.01) {
      _topHandReleaseTarget.x += oneHandRelease * (0.42 * hSign);
      _topHandReleaseTarget.y -= oneHandRelease * 0.45;
      _topHandReleaseTarget.z += oneHandRelease * 0.48;
    }
    aimArmToTarget(batter.topArm, batter.topElbow, _topHandReleaseTarget, 0.64 * hSign, 0.24, 0.72);
    aimArmToTarget(batter.bottomArm, batter.botElbow, _batHandsLocal, -0.44 * hSign, -0.38, 0.62);

    // Connected Catcher Shoulder & Elbow Articulation (zero floating detached mitt!)
    if (simState.phase === 'pitch' && simState.pitchPos) {
      const targetArmX = 1.25 + clamp((simState.pitchPos.y - 2.45) * 0.38, -0.45, 0.55);
      const targetArmZ = clamp(-simState.pitchPos.x * 0.46, -0.58, 0.58);
      plateCrew.catcherArmPivot.rotation.x = THREE.MathUtils.damp(plateCrew.catcherArmPivot.rotation.x, targetArmX, 15, dt);
      plateCrew.catcherArmPivot.rotation.z = THREE.MathUtils.damp(plateCrew.catcherArmPivot.rotation.z, targetArmZ, 15, dt);
      plateCrew.catcherElbowPivot.rotation.x = THREE.MathUtils.damp(plateCrew.catcherElbowPivot.rotation.x, -0.62, 14, dt);
      plateCrew.cTorso.rotation.z = THREE.MathUtils.damp(plateCrew.cTorso.rotation.z, clamp(-simState.pitchPos.x * 0.12, -0.16, 0.16), 12, dt);
    } else {
      plateCrew.catcherArmPivot.rotation.x = THREE.MathUtils.damp(plateCrew.catcherArmPivot.rotation.x, 1.15, 8, dt);
      plateCrew.catcherArmPivot.rotation.z = THREE.MathUtils.damp(plateCrew.catcherArmPivot.rotation.z, 0, 8, dt);
      plateCrew.catcherElbowPivot.rotation.x = THREE.MathUtils.damp(plateCrew.catcherElbowPivot.rotation.x, -0.78, 8, dt);
      plateCrew.cTorso.rotation.z = THREE.MathUtils.damp(plateCrew.cTorso.rotation.z, 0, 8, dt);
    }

    if (simState.impactBurstId && simState.impactBurstId !== lastImpactToken) {
      lastImpactToken = simState.impactBurstId;
      const ip = simState.impactPos || { x: 0, y: 2.6, z: 0 };
      triggerImpactBurst(ip.x, ip.y, ip.z, simState.flightColor);
      const ev = simState.lastExitVelo || 92;
      impactShake = clamp((ev - 76) / 34, 0.14, 1.0) * 0.34;
    }
    for (let i = 0; i < SPARK_COUNT; i++) {
      const sp = sparks[i];
      if (sp.life > 0) {
        sp.life -= dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.vy -= 28 * dt;
        sp.mat.opacity = clamp(sp.life * 2.2, 0, 1);
        if (sp.life <= 0) sp.mesh.visible = false;
      }
    }

    const wDir = simState.windVec || { x: 0, y: 0 };
    const wMagFtS = Math.hypot(wDir.x || 0, wDir.y || 0);
    const windMph = wMagFtS / 1.46667;
    const nowSec = performance.now() * 0.001;

    // Zero-GC Home Run Light Show, Sweeping Stadium Tower Beams, HR Videoboard Flash & 3D Fireworks
    if (celebrationState.active) {
      celebrationState.timer = Math.max(0, celebrationState.timer - dt);
      celebrationState.lightShowTimer = Math.max(0, celebrationState.lightShowTimer - dt);
      if (celebrationState.burstWave === 1 && celebrationState.timer <= 4.35) {
        celebrationState.burstWave = 2;
        launchFireworkWave(1);
      } else if (celebrationState.burstWave === 2 && celebrationState.timer <= 3.55) {
        celebrationState.burstWave = 3;
        launchFireworkWave(2);
      }

      const nextFlash = Math.floor((5.2 - celebrationState.timer) / 0.38);
      if (nextFlash !== celebrationState.flashStep) {
        celebrationState.flashStep = nextFlash;
        const cGrp = stadiumGroups[curStadiumId];
        if (cGrp && cGrp.userData && cGrp.userData.boardMeta && typeof cGrp.userData.boardMeta.drawHomeRun === 'function') {
          cGrp.userData.boardMeta.drawHomeRun(celebrationState.info, nextFlash % 2 === 0);
        }
      }

      const cGrp = stadiumGroups[curStadiumId];
      if (cGrp && cGrp.userData && cGrp.userData.lightGroup) {
        const lg = cGrp.userData.lightGroup;
        // Keep physical stadium light heads firmly aimed on the field (no robotic wobbling!)
        if (Array.isArray(lg.userData.headGroups)) {
          for (let li = 0; li < lg.userData.headGroups.length; li++) {
            const hg = lg.userData.headGroups[li];
            hg.headGrp.rotation.set(hg.baseRx, hg.baseRy, hg.baseRz);
          }
        }
        const flashPhase = celebrationState.flashStep % 2 === 0;
        const teamAccent = (celebrationState.info && celebrationState.info.accentHex) || '#38bdf8';
        if (lg.userData.bulbMatEven) {
          lg.userData.bulbMatEven.color.set(flashPhase ? '#fde047' : teamAccent);
        }
        if (lg.userData.bulbMatOdd) {
          lg.userData.bulbMatOdd.color.set(flashPhase ? teamAccent : '#f8fafc');
        }
        if (lg.userData.glowHaloMat) {
          lg.userData.glowHaloMat.color.set(flashPhase ? '#fde047' : teamAccent);
          lg.userData.glowHaloMat.opacity = 0.36 + 0.24 * Math.abs(Math.sin(nowSec * 7.5));
        }
        if (Array.isArray(lg.userData.beamMats)) {
          for (let bi = 0; bi < lg.userData.beamMats.length; bi++) {
            const wave = 0.5 + 0.5 * Math.sin(nowSec * 7.2 + bi * 0.95);
            lg.userData.beamMats[bi].color.set(flashPhase ? '#fef08a' : teamAccent);
            lg.userData.beamMats[bi].opacity = 0.08 + 0.09 * wave;
          }
        }
      }

      let anyFwAlive = false;
      for (let i = 0; i < FIREWORK_COUNT; i++) {
        if (fwLife[i] > 0) {
          anyFwAlive = true;
          fwLife[i] -= dt;
          fwPx[i] += fwVx[i] * dt;
          fwPy[i] += fwVy[i] * dt;
          fwPz[i] += fwVz[i] * dt;
          fwVx[i] *= Math.exp(-1.1 * dt);
          fwVz[i] *= Math.exp(-1.1 * dt);
          fwVy[i] -= 26 * dt;
          const fade = clamp(fwLife[i] / Math.max(0.1, fwMaxLife[i]), 0, 1);
          const sc = fade * 1.35;
          _fwDummy.position.set(fwPx[i], Math.max(0.5, fwPy[i]), fwPz[i]);
          _fwDummy.scale.set(sc, sc, sc);
          _fwDummy.updateMatrix();
          fwMesh.setMatrixAt(i, _fwDummy.matrix);
        } else {
          _fwDummy.position.set(0, -100, 0);
          _fwDummy.scale.set(0, 0, 0);
          _fwDummy.updateMatrix();
          fwMesh.setMatrixAt(i, _fwDummy.matrix);
        }
      }
      fwMesh.instanceMatrix.needsUpdate = true;
      fwMesh.visible = anyFwAlive;

      if (celebrationState.timer <= 0) {
        resetCelebration();
      }
    }

    // Flag extends along +X locally -> rotate Y by atan2(wDir.y, wDir.x) so it points strictly downwind in 3D world (X, -Z)!
    const wAngle = wMagFtS > 0.5 ? Math.atan2(wDir.y, wDir.x) : -0.35;
    const flutterSpeed = 4.2 + windMph * 0.85;
    const flutterAmp = 0.03 + clamp(windMph / 12, 0, 1.2) * 0.15;
    const droopZ = -0.46 * (1 - clamp(windMph / 9.5, 0, 1));
    const stretchX = 0.72 + clamp(windMph / 12, 0, 1) * 0.32;
    for (let i = 0; i < windFlags.length; i++) {
      windFlags[i].rotation.y = wAngle + Math.sin(nowSec * flutterSpeed + i * 1.1) * flutterAmp;
      windFlags[i].rotation.z = droopZ + Math.cos(nowSec * (flutterSpeed * 0.7) + i) * (flutterAmp * 0.25);
      windFlags[i].scale.x = stretchX;
    }

    // Zero-GC 3D HitTrax Field Defenders, Baserunner & Ball Relay Throw
    const showFielders = curStadiumId !== 'cage';
    const inFlight = simState.phase === 'flight' && simState.flightCur;
    const fl = inFlight ? simState.flight : null;
    const fp = fl && fl.fieldingPlay ? fl.fieldingPlay : null;
    const playT = fl ? fl.playTime || 0 : 0;

    fieldDefenders.grp.visible = showFielders;

    // 1. Live Baserunner Sprint (Home -> 1B -> 2B on extra-base hits/HRs)
    if (showFielders && inFlight && fl && fl.fair && playT > 0.16) {
      baserunner.root.visible = true;
      const runElapsed = playT - 0.16;
      const isExtraBase = Boolean(fl.isHr) || (fp && fp.playType === 'hit' && fp.throwTarget === '2B');
      const maxPathFt = isExtraBase ? 180 : 102;
      const distRan = Math.min(maxPathFt, runElapsed * 26.8);
      let rx = 0;
      let rz = 0;
      let rYaw = Math.PI * 0.25;
      if (distRan <= 90) {
        const u = distRan / 90;
        rx = 63.64 * u;
        rz = -63.64 * u;
        rYaw = Math.atan2(63.64, -63.64);
      } else {
        const u = clamp((distRan - 90) / 90, 0, 1);
        rx = 63.64 * (1 - u);
        rz = -63.64 - 63.64 * u;
        rYaw = Math.atan2(-63.64, -63.64);
      }
      baserunner.root.position.set(rx, 0, rz);
      baserunner.root.rotation.y = THREE.MathUtils.damp(baserunner.root.rotation.y, rYaw, 14.0, dt);
      const isStillSprinting = distRan < maxPathFt - 0.6;
      if (isStillSprinting) {
        baserunner.stridePhase += dt * 15.5;
        const rSw = Math.sin(baserunner.stridePhase);
        baserunner.upper.rotation.x = THREE.MathUtils.damp(baserunner.upper.rotation.x, 0.28, 10, dt);
        baserunner.lHip.rotation.x = -rSw * 0.72;
        baserunner.rHip.rotation.x = rSw * 0.72;
        baserunner.lKnee.rotation.x = 0.2 + Math.max(0, -rSw) * 0.72;
        baserunner.rKnee.rotation.x = 0.2 + Math.max(0, rSw) * 0.72;
        baserunner.lArm.rotation.x = rSw * 0.68;
        baserunner.rArm.rotation.x = -rSw * 0.68;
      } else {
        baserunner.upper.rotation.x = THREE.MathUtils.damp(baserunner.upper.rotation.x, 0.06, 8, dt);
        baserunner.lHip.rotation.x = THREE.MathUtils.damp(baserunner.lHip.rotation.x, 0.06, 8, dt);
        baserunner.rHip.rotation.x = THREE.MathUtils.damp(baserunner.rHip.rotation.x, -0.06, 8, dt);
        baserunner.lKnee.rotation.x = THREE.MathUtils.damp(baserunner.lKnee.rotation.x, 0.08, 8, dt);
        baserunner.rKnee.rotation.x = THREE.MathUtils.damp(baserunner.rKnee.rotation.x, 0.08, 8, dt);
        baserunner.lArm.rotation.x = THREE.MathUtils.damp(baserunner.lArm.rotation.x, 0.25, 8, dt);
        baserunner.rArm.rotation.x = THREE.MathUtils.damp(baserunner.rArm.rotation.x, 0.25, 8, dt);
      }
    } else {
      baserunner.root.visible = false;
      baserunner.root.position.set(0, 0, 0);
      baserunner.stridePhase = 0;
    }

    // 2. Visible Thrown Baseball Arc from Fielding Point to Bag Target (1B or 2B)
    let isThrowingNow = false;
    let ballPickedUp = false;
    if (showFielders && inFlight && fp && fp.interceptPos && !fl.isHr && fp.playType !== 'foul') {
      const pickupTime = fp.interceptPos.t;
      const releaseDelay = fp.throwReleaseDelay == null ? 0.42 : fp.throwReleaseDelay;
      const releaseTime = pickupTime + releaseDelay;
      ballPickedUp = playT >= pickupTime;

      if (ballPickedUp && playT < (fp.throwTarget ? releaseTime : pickupTime + 0.8)) {
        const holder = fieldDefenders.defenders.find((item) => item.id === fp.primaryRole);
        const gather = clamp((playT - pickupTime) / Math.min(0.28, releaseDelay), 0, 1);
        const heldY = fp.playType === 'catch'
          ? clamp(fp.interceptPos.z + 0.55, 3.0, 6.4)
          : 1.65;
        const gloveX = holder ? holder.root.position.x + Math.cos(holder.root.rotation.y) * 0.86 : fp.interceptPos.x;
        const gloveZ = holder ? holder.root.position.z - Math.sin(holder.root.rotation.y) * 0.86 : -fp.interceptPos.y;
        throwBallMesh.visible = true;
        throwBallMesh.position.set(
          THREE.MathUtils.lerp(fp.interceptPos.x, gloveX, gather),
          THREE.MathUtils.lerp(Math.max(0.3, fp.interceptPos.z), heldY, gather),
          THREE.MathUtils.lerp(-fp.interceptPos.y, gloveZ, gather)
        );
        throwBallMesh.rotation.x -= dt * 38;
        throwBallMesh.rotation.z += dt * 16;
      } else if (fp.throwTarget && fp.throwArrivalTime && playT >= releaseTime && playT <= fp.throwArrivalTime) {
        isThrowingNow = true;
        const u = clamp((playT - releaseTime) / Math.max(0.18, fp.throwArrivalTime - releaseTime), 0, 1);
        const sx = fp.interceptPos.x;
        const sz = -fp.interceptPos.y;
        const ex = fp.throwTarget === '2B' ? 0 : 63.64;
        const ez = fp.throwTarget === '2B' ? -127.28 : -63.64;
        const throwDist = Math.hypot(ex - sx, ez - sz);
        const arcH = clamp(throwDist * 0.042, 2.2, 11.0);
        throwBallMesh.visible = true;
        throwBallMesh.position.set(
          THREE.MathUtils.lerp(sx, ex, u),
          THREE.MathUtils.lerp(4.1, 3.6, u) + Math.sin(u * Math.PI) * arcH,
          THREE.MathUtils.lerp(sz, ez, u)
        );
        throwBallMesh.rotation.x -= dt * 38;
        throwBallMesh.rotation.z += dt * 16;
      }
    }
    const isSecuringBall = showFielders && inFlight && fp && fp.interceptPos && !fl.isHr && fp.playType !== 'foul' &&
      ballPickedUp && playT < (fp.throwTarget ? fp.interceptPos.t + (fp.throwReleaseDelay == null ? 0.42 : fp.throwReleaseDelay) : fp.interceptPos.t + 0.8);
    if (!isThrowingNow && !isSecuringBall) {
      throwBallMesh.visible = false;
    }

    // 3. Field Defenders Pursuit, Interception, Throw Follow-Through & Bag Backup
    if (showFielders) {
      const defList = fieldDefenders.defenders;
      const fxWorld = inFlight ? simState.flightCur.x : 0;
      const fzWorld = inFlight ? -simState.flightCur.y : 0;
      const flEnd = fl && fl.points && fl.points.length
        ? fl.points[fl.points.length - 1]
        : null;
      let endXWorld = flEnd ? flEnd.x : fxWorld;
      let endZWorld = flEnd ? -flEnd.y : fzWorld;
      let chaseX = endXWorld;
      let chaseZ = endZWorld;
      let isDeepOverFence = Boolean(fl && fl.isHr);
      let bestIdx = -1;

      if (inFlight) {
        if (fp && fp.interceptPos) {
          const fielderPos = fp.fielderPos || fp.interceptPos;
          chaseX = fielderPos.x;
          chaseZ = -fielderPos.y;
          bestIdx = defList.findIndex((item) => item.id === fp.primaryRole);
        } else {
          const curSpec = stadiumSpecs[curStadiumId] || stadiumSpecs.sdsu;
          const endPhi = Math.atan2(endXWorld, -endZWorld);
          const rawEndDist = Math.hypot(endXWorld, endZWorld);
          if (Math.abs(endPhi) <= 0.80 && curSpec && typeof curSpec.wallDist === 'function') {
            const wallR = curSpec.wallDist(clamp(endPhi, -0.785, 0.785));
            if (rawEndDist > wallR - 7) {
              isDeepOverFence = rawEndDist > wallR + 2;
              const clampR = Math.max(120, wallR - 7);
              chaseX = Math.sin(endPhi) * clampR;
              chaseZ = -Math.cos(endPhi) * clampR;
            }
          }
          let bestDist = Infinity;
          const preferOf = rawEndDist > 152;
          for (let i = 0; i < defList.length; i++) {
            if (preferOf && i < 4) continue;
            const d = defList[i];
            const dist = Math.hypot(chaseX - d.baseX, chaseZ - d.baseZ);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = i;
            }
          }
        }
        if (bestIdx < 0) bestIdx = 5;
      }

      for (let i = 0; i < defList.length; i++) {
        const d = defList[i];
        const isPrimary = inFlight && i === bestIdx;
        d.lockRing.visible = isPrimary;
        if (isPrimary) {
          const pulse = 1.0 + Math.sin(nowSec * 8.5) * 0.12;
          d.lockRing.scale.set(pulse, pulse, 1);
        }

        let targetX = d.baseX;
        let targetZ = d.baseZ;
        let maxSpeed = 14.5;
        if (inFlight) {
          if (isPrimary) {
            targetX = chaseX;
            targetZ = chaseZ;
            if (fp && fp.interceptPos && d.runSpeed != null) {
              if (playT <= d.react) {
                d.runSpeedNow = 0;
                maxSpeed = 0;
              } else {
                d.runSpeedNow = Math.min(d.runSpeed, d.runSpeedNow + d.runAccel * dt * 1.05);
                maxSpeed = d.runSpeedNow;
              }
            } else {
              maxSpeed = i >= 4 ? 27.0 : 24.5;
            }
          } else if (fp && fp.backupRoles && fp.backupRoles[d.id]) {
            const bk = fp.backupRoles[d.id];
            targetX = bk.x;
            targetZ = -bk.y;
            maxSpeed = 21.0;
          } else {
            const dToLanding = Math.hypot(chaseX - d.baseX, chaseZ - d.baseZ);
            if (dToLanding < 185) {
              const frac = i >= 4 ? 0.34 : 0.28;
              targetX = d.baseX + (chaseX - d.baseX) * frac;
              targetZ = d.baseZ + (chaseZ - d.baseZ) * frac;
              maxSpeed = 16.5;
            }
          }
        }

        const dx = targetX - d.root.position.x;
        const dz = targetZ - d.root.position.z;
        const distLeft = Math.hypot(dx, dz);
        let speedNow = 0;
        if (distLeft > 0.45) {
          const step = Math.min(distLeft, maxSpeed * dt);
          const invD = 1 / distLeft;
          d.root.position.x += dx * invD * step;
          d.root.position.z += dz * invD * step;
          speedNow = step / Math.max(0.001, dt);
        } else if (!inFlight) {
          d.root.position.x = d.baseX;
          d.root.position.z = d.baseZ;
        }

        let isCloseWallLeap = false;
        let leapLift = 0;
        if (isPrimary && inFlight && fl && distLeft < 9) {
          const curSpec = stadiumSpecs[curStadiumId] || stadiumSpecs.sdsu;
          const endPhi = Math.atan2(endXWorld, -endZWorld);
          const rawEndDist = Math.hypot(endXWorld, endZWorld);
          const wallR = curSpec && typeof curSpec.wallDist === 'function' ? curSpec.wallDist(clamp(endPhi, -0.785, 0.785)) : 380;
          const remT = (fl.totalTime || 2) - playT;
          if (rawEndDist > wallR - 14 && rawEndDist <= wallR + 6 && remT >= 0 && remT < 0.48) {
            isCloseWallLeap = true;
            leapLift = Math.sin(clamp(1 - remT / 0.48, 0, 1) * Math.PI) * 2.85;
          }
        }
        d.root.position.y = THREE.MathUtils.damp(d.root.position.y, leapLift, 16.0, dt);

        const pickupTime = fp && fp.interceptPos ? fp.interceptPos.t : Infinity;
        const releaseDelay = fp && fp.throwReleaseDelay != null ? fp.throwReleaseDelay : 0.42;
        const isThrowPose =
          isPrimary &&
          inFlight &&
          fp &&
          fp.throwTarget &&
          fp.interceptPos &&
          playT >= pickupTime + releaseDelay &&
          playT <= pickupTime + releaseDelay + 0.32;
        const isFieldingPose =
          isPrimary &&
          inFlight &&
          fp &&
          fp.interceptPos &&
          fp.playType !== 'homerun' &&
          fp.playType !== 'foul' &&
          playT >= pickupTime - 0.22 &&
          playT < pickupTime + releaseDelay;

        const isMoving = speedNow > 2.0 && !isThrowPose;
        if (isThrowPose) {
          const ex = fp.throwTarget === '2B' ? 0 : 63.64;
          const ez = fp.throwTarget === '2B' ? -127.28 : -63.64;
          const throwYaw = Math.atan2(ex - d.root.position.x, ez - d.root.position.z);
          d.root.rotation.y = THREE.MathUtils.damp(d.root.rotation.y, throwYaw, 18.0, dt);
          const throwPhase = clamp((playT - pickupTime - releaseDelay) / 0.32, 0, 1);
          const armSwing = throwPhase < 0.45 ? -2.2 : THREE.MathUtils.lerp(-2.2, 1.45, (throwPhase - 0.45) / 0.55);
          d.upper.rotation.x = THREE.MathUtils.damp(d.upper.rotation.x, throwPhase < 0.45 ? -0.1 : 0.34, 16.0, dt);
          d.lHip.rotation.x = THREE.MathUtils.damp(d.lHip.rotation.x, -0.35, 12.0, dt);
          d.rHip.rotation.x = THREE.MathUtils.damp(d.rHip.rotation.x, 0.35, 12.0, dt);
          d.lKnee.rotation.x = THREE.MathUtils.damp(d.lKnee.rotation.x, 0.25, 12.0, dt);
          d.rKnee.rotation.x = THREE.MathUtils.damp(d.rKnee.rotation.x, 0.25, 12.0, dt);
          d.gloveArm.rotation.x = THREE.MathUtils.damp(d.gloveArm.rotation.x, 0.55, 14.0, dt);
          d.gFore.rotation.x = THREE.MathUtils.damp(d.gFore.rotation.x, 0.56, 14.0, dt);
          d.throwArm.rotation.x = THREE.MathUtils.damp(d.throwArm.rotation.x, armSwing, 20.0, dt);
        } else if (isFieldingPose) {
          const isGroundPickup = fp.playType !== 'catch';
          d.upper.rotation.x = THREE.MathUtils.damp(d.upper.rotation.x, isGroundPickup ? 0.58 : -0.12, 14.0, dt);
          d.lHip.rotation.x = THREE.MathUtils.damp(d.lHip.rotation.x, isGroundPickup ? 0.48 : -0.08, 12.0, dt);
          d.rHip.rotation.x = THREE.MathUtils.damp(d.rHip.rotation.x, isGroundPickup ? 0.48 : -0.08, 12.0, dt);
          d.lKnee.rotation.x = THREE.MathUtils.damp(d.lKnee.rotation.x, isGroundPickup ? 0.88 : 0.16, 12.0, dt);
          d.rKnee.rotation.x = THREE.MathUtils.damp(d.rKnee.rotation.x, isGroundPickup ? 0.88 : 0.16, 12.0, dt);
          const gloveReach = isGroundPickup ? 1.08 : fp.interceptPos.z > 5.4 ? -2.05 : -1.45;
          d.gloveArm.rotation.x = THREE.MathUtils.damp(d.gloveArm.rotation.x, gloveReach, 16.0, dt);
          d.gFore.rotation.x = THREE.MathUtils.damp(d.gFore.rotation.x, 0.22, 16.0, dt);
          d.throwArm.rotation.x = THREE.MathUtils.damp(d.throwArm.rotation.x, 0.45, 12.0, dt);
        } else if (isCloseWallLeap) {
          d.upper.rotation.x = THREE.MathUtils.damp(d.upper.rotation.x, -0.18, 12.0, dt);
          d.lHip.rotation.x = THREE.MathUtils.damp(d.lHip.rotation.x, 0.32, 12.0, dt);
          d.rHip.rotation.x = THREE.MathUtils.damp(d.rHip.rotation.x, -0.24, 12.0, dt);
          d.lKnee.rotation.x = THREE.MathUtils.damp(d.lKnee.rotation.x, -0.34, 12.0, dt);
          d.rKnee.rotation.x = THREE.MathUtils.damp(d.rKnee.rotation.x, 0.42, 12.0, dt);
          d.gloveArm.rotation.x = THREE.MathUtils.damp(d.gloveArm.rotation.x, -2.35, 16.0, dt);
          d.gFore.rotation.x = THREE.MathUtils.damp(d.gFore.rotation.x, 0.56, 12.0, dt);
          d.throwArm.rotation.x = THREE.MathUtils.damp(d.throwArm.rotation.x, 0.48, 12.0, dt);
        } else if (isMoving) {
          d.stridePhase += dt * clamp(speedNow * 0.72, 7.5, 16.0);
          const sw = Math.sin(d.stridePhase);
          const runYaw = Math.atan2(dx, dz);
          d.root.rotation.y = THREE.MathUtils.damp(d.root.rotation.y, runYaw, 11.0, dt);
          d.upper.rotation.x = THREE.MathUtils.damp(d.upper.rotation.x, isPrimary ? 0.28 : 0.22, 9.0, dt);
          d.upper.rotation.y = THREE.MathUtils.damp(d.upper.rotation.y, sw * 0.14, 12.0, dt);
          d.lHip.rotation.x = -sw * 0.68;
          d.rHip.rotation.x = sw * 0.68;
          d.lKnee.rotation.x = 0.18 + Math.max(0, -sw) * 0.68;
          d.rKnee.rotation.x = 0.18 + Math.max(0, sw) * 0.68;
          const gloveLift = isPrimary && distLeft < 9 && !isDeepOverFence ? -0.92 : sw * 0.56 + 0.35;
          d.gloveArm.rotation.x = THREE.MathUtils.damp(d.gloveArm.rotation.x, gloveLift, 11.0, dt);
          d.gFore.rotation.x = THREE.MathUtils.damp(d.gFore.rotation.x, 0.56, 11.0, dt);
          d.throwArm.rotation.x = THREE.MathUtils.damp(d.throwArm.rotation.x, -sw * 0.56 + 0.35, 11.0, dt);
        } else if (inFlight) {
          const trackYaw = Math.atan2(fxWorld - d.root.position.x, fzWorld - d.root.position.z);
          d.root.rotation.y = THREE.MathUtils.damp(d.root.rotation.y, trackYaw, 9.0, dt);
          d.upper.rotation.x = THREE.MathUtils.damp(d.upper.rotation.x, isDeepOverFence ? -0.14 : 0.12, 7.5, dt);
          d.upper.rotation.y = THREE.MathUtils.damp(d.upper.rotation.y, Math.sin(nowSec * 1.45 + d.phase) * 0.04, 8.0, dt);
          d.lHip.rotation.x = THREE.MathUtils.damp(d.lHip.rotation.x, 0.24, 9.0, dt);
          d.rHip.rotation.x = THREE.MathUtils.damp(d.rHip.rotation.x, 0.24, 9.0, dt);
          d.lKnee.rotation.x = THREE.MathUtils.damp(d.lKnee.rotation.x, -0.22, 9.0, dt);
          d.rKnee.rotation.x = THREE.MathUtils.damp(d.rKnee.rotation.x, -0.22, 9.0, dt);
          const readyGlove = isPrimary && !isDeepOverFence ? -0.68 : 0.68;
          d.gloveArm.rotation.x = THREE.MathUtils.damp(d.gloveArm.rotation.x, readyGlove, 9.0, dt);
          d.gFore.rotation.x = THREE.MathUtils.damp(d.gFore.rotation.x, 0.56, 9.0, dt);
          d.throwArm.rotation.x = THREE.MathUtils.damp(d.throwArm.rotation.x, 0.62, 9.0, dt);
        } else {
          d.runSpeedNow = 0;
          d.root.rotation.y = THREE.MathUtils.damp(d.root.rotation.y, d.baseYaw, 6.0, dt);
          d.upper.rotation.x = THREE.MathUtils.damp(d.upper.rotation.x, 0.26, 6.0, dt);
          d.upper.rotation.y = THREE.MathUtils.damp(d.upper.rotation.y, Math.sin(nowSec * 1.45 + d.phase) * 0.04, 6.0, dt);
          d.lHip.rotation.x = THREE.MathUtils.damp(d.lHip.rotation.x, 0.3, 8.0, dt);
          d.rHip.rotation.x = THREE.MathUtils.damp(d.rHip.rotation.x, 0.3, 8.0, dt);
          d.lKnee.rotation.x = THREE.MathUtils.damp(d.lKnee.rotation.x, -0.28, 8.0, dt);
          d.rKnee.rotation.x = THREE.MathUtils.damp(d.rKnee.rotation.x, -0.28, 8.0, dt);
          d.gloveArm.rotation.x = THREE.MathUtils.damp(d.gloveArm.rotation.x, 0.68, 8.0, dt);
          d.gFore.rotation.x = THREE.MathUtils.damp(d.gFore.rotation.x, 0.56, 8.0, dt);
          d.throwArm.rotation.x = THREE.MathUtils.damp(d.throwArm.rotation.x, 0.62, 8.0, dt);
        }
      }
    }

    // Zero-GC 3D Outfield Wind-Drift Air Motes
    const showMotes = curStadiumId !== 'cage';
    windMotes.visible = showMotes;
    if (showMotes) {
      windMotesMat.opacity = windMph < 1 ? 0.05 : clamp(0.11 + windMph * 0.015, 0.11, 0.34);
      const driftX = (wDir.x || 0) * 1.35;
      const driftZ = -(wDir.y || 0) * 1.35;
      for (let i = 0; i < WIND_MOTE_COUNT; i++) {
        const idx = i * 3;
        const ph = windMotePhase[i];
        let mx = windMotePos[idx + 0] + (driftX + Math.sin(nowSec * 1.4 + ph) * 1.8) * dt;
        let my = windMotePos[idx + 1] + Math.sin(nowSec * 1.8 + ph) * 1.4 * dt;
        let mz = windMotePos[idx + 2] + (driftZ + Math.cos(nowSec * 1.3 + ph) * 1.8) * dt;
        if (mx > 220) mx -= 440;
        else if (mx < -220) mx += 440;
        if (my > 66) my = 6;
        else if (my < 3) my = 62;
        if (mz > 20) mz -= 460;
        else if (mz < -440) mz += 460;
        windMotePos[idx + 0] = mx;
        windMotePos[idx + 1] = my;
        windMotePos[idx + 2] = mz;
      }
      windMotesGeom.attributes.position.needsUpdate = true;
    }

    let followX = 0;
    let followY = 3.1;
    let followZ = -55;
    let trackMarkX = 0;
    let trackMarkY = 0.25;
    let trackMarkZ = -180;

    if (simState.phase === 'pitch' && simState.pitchPos) {
      ballMesh.visible = true;
      ballShadow.visible = true;
      apexMarker.visible = false;
      landingRing.visible = false;
      ballMesh.position.set(simState.pitchPos.x, simState.pitchPos.y, simState.pitchPos.z);
      ballMesh.rotation.x -= dt * 38;
      ballMesh.rotation.z += dt * 16;
      ballShadow.position.set(simState.pitchPos.x, 0.08, simState.pitchPos.z);
      ballShadow.scale.set(0.85, 0.85, 1);
      trailGeom.setDrawRange(0, 0);
    } else if (simState.phase === 'flight' && simState.flightCur) {
      const cur = simState.flightCur;
      const bx = cur.x;
      const by = Math.max(0.32, cur.z);
      const bz = -cur.y;

      const flCur = simState.flight;
      const spinRad = flCur && flCur.backspinRpm != null ? (flCur.backspinRpm * 2 * Math.PI) / 60 : 210;
      const sideRad = flCur && flCur.sidespinRpm != null ? (flCur.sidespinRpm * 2 * Math.PI) / 60 : 0;
      ballMesh.visible = !ballPickedUp;
      ballShadow.visible = !ballPickedUp;
      ballMesh.position.set(bx, by, bz);
      ballMesh.rotation.x += dt * Math.max(-45, Math.min(45, spinRad * 0.18));
      ballMesh.rotation.y -= dt * Math.max(-25, Math.min(25, sideRad * 0.18));
      ballShadow.position.set(bx, 0.08, bz);
      const shScale = clamp(1 + by * 0.028, 1, 3.0);
      ballShadow.scale.set(shScale, shScale, 1);

      updateTrailRibbon(simState.flightPoints, simState.flightMaxIdx, simState.flightColor);

      if (fl && fl.apexPos && fl.playTime >= (fl.apexTime || 99)) {
        apexMarker.visible = curFollowBall;
        apexMarker.position.set(fl.apexPos.x, fl.apexPos.z, -fl.apexPos.y);
        apexMarker.rotation.y += dt * 2.5;
      } else {
        apexMarker.visible = false;
      }

      if (fl && fl.points && fl.points.length > 0) {
        const lastPt = fl.points[fl.points.length - 1];
        trackMarkX = lastPt.x;
        trackMarkY = Math.max(0.22, lastPt.z);
        trackMarkZ = -lastPt.y;
        if (curFollowBall || fl.playTime >= fl.totalTime * 0.85) {
          landingRing.visible = true;
          landingRing.position.set(trackMarkX, trackMarkY, trackMarkZ);
          const col = fl.color || '#38bdf8';
          landingOuterRing.material.color.set(col);
          landingBeacon.material.color.set(col);
          landingBeacon.visible = curFollowBall;
        } else {
          landingRing.visible = false;
        }
      } else {
        landingRing.visible = false;
      }

      followX = bx * 0.78;
      followY = Math.max(12, by * 0.85);
      followZ = bz * 0.88;
    } else {
      ballMesh.visible = false;
      ballShadow.visible = false;
      apexMarker.visible = false;
      landingRing.visible = false;
      trailGeom.setDrawRange(0, 0);
    }

    // Helper: Base MLB The Show Hitting Camera Pose at Home Plate
    const setPlatePose = () => {
      if (curCameraMode === 'fish-eye') {
        _camTargetPos.set(0.28 * hSign, 5.4, 17.8);
        _camTargetLook.set(0, 3.3, -58);
      } else if (curCameraMode === 'show-15') {
        _camTargetPos.set(-2.45 * hSign, 5.15, 14.2);
        _camTargetLook.set(0.35 * hSign, 3.15, -55);
      } else if (curCameraMode === 'broadcast') {
        _camTargetPos.set(3.8, 15.6, 32.0);
        _camTargetLook.set(0, 4.2, -95);
      } else if (curCameraMode === 'swing-lab') {
        _camTargetPos.set(15.5 * hSign, 4.35, -3.0);
        _camTargetLook.set(-1.4 * hSign, 3.0, 0.2);
      } else {
        // 'strike-zone' (MLB The Show default tight view right above plate edge)
        _camTargetPos.set(0.18 * hSign, 3.85, 3.9);
        _camTargetLook.set(0, 2.95, -56);
      }
    };

    if (simState.phase === 'flight' && simState.flightCur && curFollowBall) {
      // TRACK BALL MODE: Dynamic chase camera following ball arc + landing marker
      const cur = simState.flightCur;
      const bx = cur.x;
      const by = Math.max(1.2, cur.z);
      const bz = -cur.y;
      const distOut = Math.hypot(cur.x, cur.y);
      if (curCameraMode === 'broadcast') {
        const horiz = Math.max(8, Math.hypot(trackMarkX, trackMarkZ));
        const dirX = trackMarkX / horiz;
        const dirZ = trackMarkZ / horiz;
        const sideSign = bx >= 0 ? -1 : 1;
        _camTargetPos.set(
          bx - dirX * 26 - dirZ * (14 * sideSign),
          Math.max(12, by + 11.5),
          Math.min(18, bz - dirZ * 26 + dirX * (14 * sideSign))
        );
        const prog = simState.flight ? clamp(simState.flight.playTime / Math.max(0.6, simState.flight.totalTime), 0, 1) : 0.4;
        const w = 0.25 + prog * 0.28;
        _camTargetLook.set(bx + (trackMarkX - bx) * w, Math.max(1.5, by + (trackMarkY - by) * w), bz + (trackMarkZ - bz) * w);
      } else if (curCameraMode === 'swing-lab') {
        _camTargetPos.set(17.5 * hSign, 6.2 + cur.z * 0.22, -2.5);
        _camTargetLook.set(cur.x * 0.55, Math.max(3, cur.z * 0.65), -Math.max(12, cur.y * 0.75));
      } else {
        const chaseFactor = clamp(distOut / 195, 0, 1);
        const chaseZ = THREE.MathUtils.lerp(18, Math.min(-28, bz + 82), chaseFactor);
        _camTargetPos.set(
          cur.x * 0.65,
          19 + Math.max(0, cur.z) * 0.52 + chaseFactor * 18,
          chaseZ
        );
        _camTargetLook.set(followX, Math.max(4, followY * 0.82), Math.min(-35, bz * 0.96));
      }
    } else if (simState.phase === 'flight' && simState.flightCur && !curFollowBall) {
      // LET IT FLY MODE: Hold the hitting camera steadily anchored at home plate & pan smoothly to watch the ball soar out!
      setPlatePose();
      if (curCameraMode !== 'swing-lab') {
        const cur = simState.flightCur;
        _camTargetLook.set(
          cur.x * 0.65,
          Math.max(2.6, Math.min(48, cur.z * 0.55 + 2.4)),
          Math.min(-42, -cur.y * 0.72)
        );
      }
    } else {
      setPlatePose();
    }

    // Smooth phase return dolly (flight -> idle)
    if (lastRenderPhase === 'flight' && simState.phase !== 'flight') {
      startCamTransition(0.72, 1.3, 2.2);
    }
    lastRenderPhase = simState.phase;

    const baseFov = CAMERA_FOVS[curCameraMode] || 40;
    const targetFov = simState.phase === 'flight' && curFollowBall ? baseFov + 4 : baseFov;

    if (camTrans.active) {
      camTrans.t = Math.min(1, camTrans.t + dt / camTrans.dur);
      const u = camTrans.t;
      const e = 1 - Math.pow(1 - u, 3); // Cubic ease-out dolly
      const bell = Math.sin(Math.PI * e);

      // Orbital outward swing around plate so camera never clips through the batter
      _camArcDir.lerpVectors(_camStartPos, _camTargetPos, e);
      _camArcDir.y = 0;
      const horizLen = _camArcDir.length();
      const invLen = horizLen > 0.25 ? 1 / horizLen : 0;
      camera.position.set(
        THREE.MathUtils.lerp(_camStartPos.x, _camTargetPos.x, e) + _camArcDir.x * invLen * camTrans.arcOut * bell,
        THREE.MathUtils.lerp(_camStartPos.y, _camTargetPos.y, e) + camTrans.arcLift * bell,
        THREE.MathUtils.lerp(_camStartPos.z, _camTargetPos.z, e) + _camArcDir.z * invLen * camTrans.arcOut * bell
      );
      _camCurLook.lerpVectors(_camStartLook, _camTargetLook, e);

      const prevFov = camera.fov;
      camera.fov = THREE.MathUtils.lerp(camTrans.fromFov, targetFov, e);
      if (Math.abs(camera.fov - prevFov) > 0.015) camera.updateProjectionMatrix();

      if (u >= 1) camTrans.active = false;
    } else {
      const dampK = simState.phase === 'flight' ? (curFollowBall ? 5.6 : 4.2) : 6.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, dampK, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, dampK, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, dampK, dt);

      _camCurLook.x = THREE.MathUtils.damp(_camCurLook.x, _camTargetLook.x, dampK + 1.5, dt);
      _camCurLook.y = THREE.MathUtils.damp(_camCurLook.y, _camTargetLook.y, dampK + 1.5, dt);
      _camCurLook.z = THREE.MathUtils.damp(_camCurLook.z, _camTargetLook.z, dampK + 1.5, dt);

      const prevFov = camera.fov;
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7.5, dt);
      if (Math.abs(camera.fov - prevFov) > 0.015) camera.updateProjectionMatrix();
    }

    // Broadcast impact micro-shake (exponential decay on hard barrels)
    if (impactShake > 0.004) {
      const sPhase = nowSec * 68;
      camera.position.x += Math.sin(sPhase) * impactShake;
      camera.position.y += Math.cos(sPhase * 1.3) * impactShake * 0.72;
      impactShake *= Math.exp(-15 * dt);
    } else {
      impactShake = 0;
    }

    camera.lookAt(_camCurLook);
    renderer.render(scene, camera);
  }

  function getCameraInfo() {
    return {
      mode: curCameraMode,
      fov: Number(camera.fov.toFixed(2)),
      transitioning: camTrans.active,
      pos: {
        x: Number(camera.position.x.toFixed(2)),
        y: Number(camera.position.y.toFixed(2)),
        z: Number(camera.position.z.toFixed(2))
      }
    };
  }

  return {
    isSoftwareGl,
    setStadium,
    setLighting,
    setBat,
    setBatterHand,
    setPitcherHand,
    setDeliveryMode,
    setCameraMode,
    setFollowBall,
    triggerCelebration,
    resetCelebration,
    getCameraInfo,
    resize,
    projectWorldToNorm,
    updateAndRender
  };
}

window.createStadium3DEngine = createStadium3DEngine;
window.dispatchEvent(new CustomEvent('diamondiq-3d-ready'));

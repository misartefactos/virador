import * as THREE from 'three';

const FONT_STACK = "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif";

export function drawRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function finalizeColorTexture(canvas, anisotropy = 4) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createIndustrialFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#9aa4b2';
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const sz = 1 + Math.random() * 3.5;
    const shade = 135 + Math.floor(Math.random() * 42);
    ctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 9}, 0.25)`;
    ctx.fillRect(x, y, sz, sz);
  }

  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.06)';
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 1024,
      Math.random() * 1024,
      60 + Math.random() * 140,
      20 + Math.random() * 55,
      Math.random() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
  ctx.lineWidth = 3;
  for (let p = 0; p <= 1024; p += 256) {
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(1024, p); ctx.stroke();
  }

  const tex = finalizeColorTexture(canvas, 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 8);
  return tex;
}

export function createConcreteBlockTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const bh = 512 / rows;
  const bw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw / 2);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset;
      const y = r * bh;
      const tone = 148 + ((r * 13 + c * 29) % 24);
      ctx.fillStyle = `rgb(${tone}, ${tone + 4}, ${tone + 8})`;
      ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);

      ctx.fillStyle = 'rgba(51, 65, 85, 0.14)';
      for (let k = 0; k < 12; k++) {
        ctx.fillRect(x + 6 + Math.random() * (bw - 12), y + 6 + Math.random() * (bh - 12), 2, 2);
      }
    }
  }

  const tex = finalizeColorTexture(canvas, 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 2);
  return tex;
}

export function createCorrugatedWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#dbe4ee';
  ctx.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.fillRect(x, 0, 6, 512);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(x + 6, 0, 4, 512);
  }

  const tex = finalizeColorTexture(canvas, 2);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 2);
  return tex;
}

export function createHazardStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#0f172a';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i - 224, 256);
    ctx.lineTo(i - 256, 256);
    ctx.closePath();
    ctx.fill();
  }

  const tex = finalizeColorTexture(canvas, 2);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 1);
  return tex;
}

/**
 * Sombra de contacto estática suave (radial/rectangular) para objetos
 * fijos fuera del frustum de sombra dinámica (acopio, planchas, maqueta, atril).
 */
export function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 124);
  grad.addColorStop(0.0, 'rgba(15, 23, 42, 0.44)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Mapa lineal procedural de acero laminado en caliente (calamina + cepillado)
 * para aportar micro-relieve y variación real de rugosidad al girar la virola.
 */
export function createRolledSteelMicroTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#9e9e9e';
  ctx.fillRect(0, 0, 256, 256);

  // Bandas suaves de laminación circunferencial
  for (let y = 0; y < 256; y += 2) {
    const v = 132 + Math.floor(Math.sin(y * 0.19) * 14 + (Math.random() - 0.5) * 26);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 2);
  }
  // Micro-moteado de calamina industrial
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 105 + Math.floor(Math.random() * 80);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(x, y, 2 + Math.random() * 5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

/**
 * Mapa lineal de goma/poliuretano estriado para rodillos del virador.
 */
export function createRubberGripTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b0b0b0';
  ctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 8) {
    ctx.fillStyle = '#707070';
    ctx.fillRect(x, 0, 3, 128);
  }
  for (let i = 0; i < 500; i++) {
    const v = 120 + Math.floor(Math.random() * 60);
    ctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  return tex;
}

export function createSafetySignTexture(type, title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');

  const palette = {
    warning:   { header: '#eab308', textHeader: '#0f172a', border: '#ca8a04', icon: '⚠' },
    mandatory: { header: '#0284c7', textHeader: '#ffffff', border: '#0369a1', icon: '⛑' },
    danger:    { header: '#dc2626', textHeader: '#ffffff', border: '#991b1b', icon: '🔥' },
    info:      { header: '#15803d', textHeader: '#ffffff', border: '#166534', icon: '✓' }
  };
  const pal = palette[type] || palette.warning;

  ctx.fillStyle = '#f8fafc';
  drawRoundRect(ctx, 8, 8, 624, 344, 20);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = pal.border;
  ctx.stroke();

  ctx.fillStyle = pal.header;
  drawRoundRect(ctx, 18, 18, 604, 110, 12);
  ctx.fill();

  ctx.fillStyle = pal.textHeader;
  ctx.font = `900 54px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(pal.icon, 42, 74);

  ctx.font = `900 36px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.fillText(title, 345, 74);

  ctx.fillStyle = '#0f172a';
  ctx.font = `800 30px ${FONT_STACK}`;
  const lines = subtitle.split('\n');
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 320, 195 + idx * 54);
  });

  return finalizeColorTexture(canvas, 4);
}

export function createBannerTexture(topText, mainText, bgColor, textColor, accentColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor || '#0f172a';
  drawRoundRect(ctx, 10, 10, 1004, 236, 22);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = accentColor || '#facc15';
  ctx.stroke();

  ctx.fillStyle = accentColor || '#facc15';
  ctx.font = `800 40px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(topText, 512, 76);

  ctx.fillStyle = textColor || '#ffffff';
  ctx.font = `900 78px ${FONT_STACK}`;
  ctx.fillText(mainText, 512, 168);

  return finalizeColorTexture(canvas, 4);
}

export function createVirolaLabelTexture(code, sub, project) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  drawRoundRect(ctx, 10, 10, 492, 236, 20);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#38bdf8';
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  drawRoundRect(ctx, 26, 24, 460, 48, 10);
  ctx.fill();

  ctx.fillStyle = '#020617';
  ctx.font = `900 24px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(project || 'PROY. TE-01', 256, 49);

  ctx.fillStyle = '#ffffff';
  ctx.font = code.length > 8 ? `900 46px ${FONT_STACK}` : `900 62px ${FONT_STACK}`;
  ctx.fillText(code, 256, 134);

  ctx.fillStyle = '#bae6fd';
  ctx.font = `700 23px ${FONT_STACK}`;
  ctx.fillText(sub || '', 256, 206);

  return finalizeColorTexture(canvas, 4);
}

export function createShellStencilTexture(projectCode, shellCode, details) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
  drawRoundRect(ctx, 14, 14, 484, 228, 16);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = `800 30px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(projectCode, 256, 56);

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 64px ${FONT_STACK}`;
  ctx.fillText(shellCode, 256, 132);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `700 24px ${FONT_STACK}`;
  ctx.fillText(details, 256, 200);

  return finalizeColorTexture(canvas, 4);
}

export function createModelVirolaBadgeTexture(code, isActive) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 128);

  ctx.fillStyle = isActive ? 'rgba(217, 119, 6, 0.92)' : 'rgba(15, 23, 42, 0.86)';
  drawRoundRect(ctx, 18, 18, 220, 92, 18);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = isActive ? '#fef08a' : '#38bdf8';
  ctx.stroke();

  ctx.fillStyle = isActive ? '#020617' : '#f8fafc';
  ctx.font = `900 54px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 128, 66);

  return finalizeColorTexture(canvas, 4);
}

export function createBlueprintTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0c2748';
  ctx.fillRect(0, 0, 1024, 720);

  ctx.strokeStyle = 'rgba(148, 210, 255, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 1024; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 720); ctx.stroke();
  }
  for (let y = 32; y < 720; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
  }

  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 984, 680);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, 968, 664);

  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 28px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillText('PLANO DE CONJUNTO · TORRE EÓLICA PROYECTO TE-01', 48, 68);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `600 18px ${FONT_STACK}`;
  ctx.fillText('IDENTIFICACIÓN DE VIROLAS (V1–V6) · SOLDADURA SAW POSICIÓN PA / 1G', 48, 96);

  const towerX = 240;
  const baseY = 620;
  const sections = [
    { code: 'V1', wBot: 130, wTop: 130, h: 72, active: true,  note: 'Ø 3,30 m · EN VIRADOR' },
    { code: 'V2', wBot: 130, wTop: 130, h: 72, active: true,  note: 'Ø 3,30 m · EN VIRADOR' },
    { code: 'V3', wBot: 130, wTop: 130, h: 72, active: false, note: 'Ø 3,30 m · ACOPIO' },
    { code: 'V4', wBot: 130, wTop: 130, h: 72, active: false, note: 'Ø 3,30 m · ACOPIO' },
    { code: 'V5', wBot: 130, wTop: 130, h: 72, active: false, note: 'Ø 3,30 m · ACOPIO' },
    { code: 'V6 (TC)', wBot: 130, wTop: 78, h: 82, active: false, note: 'Ø 3,30→1,96 m · CONO' }
  ];

  let curY = baseY;
  sections.forEach((sec, idx) => {
    const topY = curY - sec.h;
    ctx.beginPath();
    ctx.moveTo(towerX - sec.wBot / 2, curY);
    ctx.lineTo(towerX + sec.wBot / 2, curY);
    ctx.lineTo(towerX + sec.wTop / 2, topY);
    ctx.lineTo(towerX - sec.wTop / 2, topY);
    ctx.closePath();

    ctx.fillStyle = sec.active ? 'rgba(250, 204, 21, 0.22)' : 'rgba(56, 189, 248, 0.12)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = sec.active ? '#facc15' : '#e0f2fe';
    ctx.stroke();

    const seamX = towerX + (idx % 2 === 0 ? -sec.wTop * 0.22 : sec.wTop * 0.22);
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(seamX, curY - 4);
    ctx.lineTo(seamX, topY + 4);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = sec.active ? '#fde047' : '#ffffff';
    ctx.font = `800 20px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(sec.code, towerX, (curY + topY) / 2 + 7);

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(towerX + sec.wBot / 2 + 6, (curY + topY) / 2);
    ctx.lineTo(towerX + 108, (curY + topY) / 2);
    ctx.stroke();

    ctx.fillStyle = sec.active ? '#fde047' : '#bae6fd';
    ctx.font = `700 16px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(sec.note, towerX + 116, (curY + topY) / 2 + 6);

    curY = topY;
  });

  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(towerX - 46, curY - 34, 92, 34);
  ctx.beginPath();
  ctx.arc(towerX, curY - 17, 10, 0, Math.PI * 2);
  ctx.stroke();
  for (let b = 0; b < 3; b++) {
    const ang = -Math.PI / 2 + b * (Math.PI * 2 / 3);
    ctx.beginPath();
    ctx.moveTo(towerX, curY - 17);
    ctx.lineTo(towerX + Math.cos(ang) * 72, curY - 17 + Math.sin(ang) * 72);
    ctx.stroke();
  }

  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(118, baseY); ctx.lineTo(118, curY);
  ctx.moveTo(108, baseY); ctx.lineTo(128, baseY);
  ctx.moveTo(108, curY);  ctx.lineTo(128, curY);
  ctx.stroke();
  ctx.save();
  ctx.translate(98, (baseY + curY) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#bae6fd';
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.fillText('TORRE COMPLETA · 6 VIROLAS', 0, 0);
  ctx.restore();

  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2;
  ctx.strokeRect(590, 130, 376, 250);
  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 19px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillText('DETALLE A · BISEL DOBLE U (TULIPA)', 608, 160);
  ctx.fillStyle = '#93c5fd';
  ctx.font = `600 15px ${FONT_STACK}`;
  ctx.fillText('Espesor chapa: e = 60 mm · Acero S355J2', 608, 184);

  const bx = 778;
  const by = 278;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(bx + dir * 135, by - 58);
    ctx.lineTo(bx + dir * 32, by - 58);
    ctx.quadraticCurveTo(bx + dir * 12, by - 32, bx + dir * 4, by - 8);
    ctx.lineTo(bx + dir * 4, by + 8);
    ctx.quadraticCurveTo(bx + dir * 12, by + 32, bx + dir * 32, by + 58);
    ctx.lineTo(bx + dir * 135, by + 58);
    ctx.stroke();
  });
  ctx.fillStyle = '#fde047';
  ctx.font = `700 15px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.fillText('Talón raíz 4 mm · Aporte reducido SAW', bx, 362);

  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2;
  ctx.strokeRect(590, 398, 376, 132);
  ctx.fillStyle = '#fde047';
  ctx.font = `800 17px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillText('CONTROL DE TRAZABILIDAD · TE-01', 608, 424);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = `600 15px ${FONT_STACK}`;
  ctx.fillText('• Cada virola lleva código de proyecto + nº.', 608, 452);
  ctx.fillText('• Garantiza colada, espesor y ensayos END.', 608, 478);
  ctx.fillText('• Contrapeo obligatorio 180° entre tramos.', 608, 504);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.fillRect(590, 548, 376, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(590, 548, 376, 128);
  ctx.beginPath();
  ctx.moveTo(590, 594); ctx.lineTo(966, 594);
  ctx.moveTo(590, 636); ctx.lineTo(966, 636);
  ctx.moveTo(780, 594); ctx.lineTo(780, 676);
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.font = `900 22px ${FONT_STACK}`;
  ctx.fillText('CIFP CERDEÑO · CALDERERÍA', 608, 578);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 16px ${FONT_STACK}`;
  ctx.fillText('PROYECTO: TE-01', 608, 621);
  ctx.fillText('ESCALA: 1:15', 796, 621);
  ctx.fillText('PROCESO: SAW 1G', 608, 661);
  ctx.fillText('REV. 02 · AULA VR', 796, 661);

  return finalizeColorTexture(canvas, 4);
}

export function createSawPowerDisplayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#facc15';
  ctx.font = `800 26px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.fillText('FUENTE SAW 1000 A · DC+', 256, 48);

  ctx.fillStyle = '#38bdf8';
  ctx.font = `900 58px ${FONT_STACK}`;
  ctx.fillText('650 A  ·  31 V', 256, 132);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = `700 24px ${FONT_STACK}`;
  ctx.fillText('Hilo Ø 4,0 mm · Vel. 55 cm/min', 256, 206);

  return finalizeColorTexture(canvas, 4);
}

export function createUtScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 304);

  ctx.fillStyle = '#22c55e';
  ctx.font = `900 24px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillText('END · ULTRASONIDOS (UT) · A-SCAN', 28, 44);

  ctx.strokeStyle = 'rgba(34, 197, 94, 0.22)';
  ctx.lineWidth = 1.5;
  for (let x = 28; x <= 484; x += 38) {
    ctx.beginPath(); ctx.moveTo(x, 68); ctx.lineTo(x, 248); ctx.stroke();
  }
  for (let y = 68; y <= 248; y += 36) {
    ctx.beginPath(); ctx.moveTo(28, y); ctx.lineTo(484, y); ctx.stroke();
  }

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(28, 122);
  ctx.quadraticCurveTo(240, 145, 484, 192);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(28, 240);
  ctx.lineTo(66, 240);
  ctx.lineTo(78, 88);
  ctx.lineTo(92, 240);
  ctx.lineTo(252, 240);
  ctx.lineTo(264, 186);
  ctx.lineTo(276, 240);
  ctx.lineTo(418, 240);
  ctx.lineTo(430, 112);
  ctx.lineTo(444, 240);
  ctx.lineTo(484, 240);
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `700 20px ${FONT_STACK}`;
  ctx.fillText('100 % UT / RT · TE-01 · CONFORME', 28, 286);

  return finalizeColorTexture(canvas, 4);
}

export function createMarkerTexture(label, accentColor, highlighted) {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.beginPath();
  ctx.arc(80, 80, 66, 0, Math.PI * 2);
  ctx.fillStyle = highlighted ? accentColor : 'rgba(15, 23, 42, 0.92)';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = highlighted ? '#ffffff' : accentColor;
  ctx.stroke();

  ctx.fillStyle = highlighted ? '#020617' : '#ffffff';
  ctx.font = label.length > 1 ? `900 54px ${FONT_STACK}` : `900 66px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 80, 83);

  return finalizeColorTexture(canvas, 4);
}

export function createInfoCardTexture(title, lines, accentColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 330;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 720, 330);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  drawRoundRect(ctx, 10, 10, 700, 270, 24);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(332, 277);
  ctx.lineTo(360, 322);
  ctx.lineTo(388, 277);
  ctx.closePath();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
  ctx.fillRect(336, 270, 48, 12);

  ctx.fillStyle = accentColor;
  drawRoundRect(ctx, 26, 26, 668, 56, 12);
  ctx.fill();

  ctx.fillStyle = '#020617';
  ctx.font = `900 26px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 44, 55);

  ctx.fillStyle = '#f1f5f9';
  ctx.font = `600 23px ${FONT_STACK}`;
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 38, 124 + idx * 52);
  });

  return finalizeColorTexture(canvas, 4);
}

import * as THREE from 'three';
import type { BottleSpec } from '../data/catalog';

/** Subtle paper grain helper */
function addPaperGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha: number
) {
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.random() - 0.5) * 255 * alpha;
    data[i] = Math.max(0, Math.min(255, data[i] + n));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Generates an editorial Aesop/Byredo-inspired apothecary label texture
 * tailored to each bottle edition.
 */
export function createLabelTexture(bottle: BottleSpec): THREE.CanvasTexture {
  const w = 1024;
  const h = 680;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Cotton paper base
  ctx.fillStyle = bottle.labelBg;
  ctx.fillRect(0, 0, w, h);
  addPaperGrain(ctx, w, h, 0.032);

  // Subtle horizontal fiber sheen
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.04)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Double hairline border
  ctx.strokeStyle = bottle.labelBorder;
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(50, 50, w - 100, h - 100);

  // Edition badge top left & volume top right
  ctx.fillStyle = bottle.labelMuted;
  ctx.font = '500 22px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`ED. ${bottle.edition}`, 92, 92);

  ctx.textAlign = 'right';
  ctx.fillText('300 ML · 10.1 FL OZ', w - 92, 92);

  // Minimal hairline divider under header
  ctx.strokeStyle = bottle.labelBorder;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(92, 140);
  ctx.lineTo(w - 92, 140);
  ctx.stroke();

  // Brand wordmark
  ctx.fillStyle = bottle.labelInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '500 112px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('SANA', w / 2, 245);

  // Delicate geometric lotus/drop ornament
  ctx.strokeStyle = bottle.labelMuted;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(w / 2, 314);
  ctx.bezierCurveTo(w / 2 + 18, 336, w / 2 + 14, 356, w / 2, 356);
  ctx.bezierCurveTo(w / 2 - 14, 356, w / 2 - 18, 336, w / 2, 314);
  ctx.stroke();

  // Edition name
  ctx.fillStyle = bottle.labelInk;
  ctx.font = '500 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(bottle.name, w / 2, 418);

  // Subtitle
  ctx.fillStyle = bottle.labelMuted;
  ctx.font = '400 21px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText(bottle.subtitle.toUpperCase(), w / 2, 466);

  // Fine dot divider
  ctx.beginPath();
  ctx.moveTo(220, 512);
  ctx.lineTo(w - 220, 512);
  ctx.strokeStyle = bottle.labelBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Botanical notes
  ctx.fillStyle = bottle.labelInk;
  ctx.font = 'italic 28px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(bottle.notes, w / 2, 558);

  // Bottom formulation mark
  ctx.fillStyle = bottle.labelMuted;
  ctx.font = '400 18px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText('70% BOTANICAL ETHANOL  ·  MINDFUL HAND CLEANSER', w / 2, 608);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural organic travertine / stone texture for the plinth */
export function createStoneTexture(baseHex: string, contrast = 0.08): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Soft mineral veining bands
  for (let i = 0; i < 42; i++) {
    const y = Math.random() * size;
    const h = 2 + Math.random() * 14;
    const dark = Math.random() > 0.45;
    ctx.fillStyle = dark
      ? `rgba(40,35,28,${(Math.random() * contrast).toFixed(3)})`
      : `rgba(255,252,245,${(Math.random() * contrast * 1.1).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 5);
    }
    ctx.lineTo(size, y + h);
    ctx.lineTo(0, y + h);
    ctx.closePath();
    ctx.fill();
  }

  // Fine mineral pores
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 1.6;
    ctx.fillStyle = Math.random() > 0.5
      ? `rgba(0,0,0,${(Math.random() * contrast * 0.85).toFixed(3)})`
      : `rgba(255,255,255,${(Math.random() * contrast * 0.65).toFixed(3)})`;
    ctx.fillRect(x, y, r * 2, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Soft radial caustic/sunlight projection beneath the glass bottle */
export function createCausticTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  const base = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.48);
  base.addColorStop(0, 'rgba(255,255,255,0.62)');
  base.addColorStop(0.28, 'rgba(255,255,255,0.28)');
  base.addColorStop(0.55, 'rgba(255,255,255,0.12)');
  base.addColorStop(0.8, 'rgba(255,255,255,0.03)');
  base.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric refraction rings
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, size * (0.16 + i * 0.065), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,255,255,${0.26 - i * 0.05})`;
    ctx.lineWidth = 4 - i * 0.6;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Soft glowing bokeh circle sprite for dust motes and droplets */
export function createSoftCircleTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.32, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Soft fluted normal/bump texture for luxury crystal decanter */
export function createFlutedBumpTexture(ribs = 36): THREE.CanvasTexture {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  for (let x = 0; x < w; x++) {
    const t = (x / w) * ribs * Math.PI * 2;
    const v = Math.floor((Math.sin(t) * 0.5 + 0.5) * 255);
    for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Soft dark contact shadow disc for grounding bottles and vases onto stone */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(20,16,12,0.44)');
  grad.addColorStop(0.45, 'rgba(20,16,12,0.22)');
  grad.addColorStop(0.76, 'rgba(20,16,12,0.06)');
  grad.addColorStop(1, 'rgba(20,16,12,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Creates a high-contrast studio softbox reflection environment map (dark flags + bright strips = photoreal glass!) */
export function createStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  // Mid-low neutral background so bright softboxes and dark negative-fill flags carve crisp glass edges!
  envScene.background = new THREE.Color('#6a645b');

  // Overhead warm diffuser
  const topPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fffaf2').multiplyScalar(2.1), side: THREE.DoubleSide })
  );
  topPanel.position.set(0, 7.2, 0);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  // Dark negative-fill vertical flags left & right (essential for realistic glass contours!)
  const darkFlagMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#1c1a17'), side: THREE.DoubleSide });
  const leftFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 12), darkFlagMat);
  leftFlag.position.set(-5.4, 2.0, 1.0);
  leftFlag.lookAt(0, 1.5, 0);
  envScene.add(leftFlag);

  const rightFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 12), darkFlagMat);
  rightFlag.position.set(5.4, 2.0, -0.4);
  rightFlag.lookAt(0, 1.5, 0);
  envScene.add(rightFlag);

  // Crisp key vertical softbox strip (front-right gleam)
  const keyStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 11),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(4.4), side: THREE.DoubleSide })
  );
  keyStrip.position.set(4.8, 2.2, 4.4);
  keyStrip.lookAt(0, 1.5, 0);
  envScene.add(keyStrip);

  // Razor-thin specular highlight strip (front-left gleam)
  const rimStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 10.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#e4f2f7').multiplyScalar(3.4), side: THREE.DoubleSide })
  );
  rimStrip.position.set(-4.5, 2.5, 4.0);
  rimStrip.lookAt(0, 1.5, 0);
  envScene.add(rimStrip);

  // Warm back-left soft highlight
  const backGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 7),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffecd0').multiplyScalar(2.3), side: THREE.DoubleSide })
  );
  backGlow.position.set(-3.0, 3.0, -5.5);
  backGlow.lookAt(0, 1.2, 0);
  envScene.add(backGlow);

  // Subtle floor bounce
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#4d463e'), side: THREE.DoubleSide })
  );
  floorBounce.position.set(0, -3.5, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const envRT = pmrem.fromScene(envScene, 0.025);
  pmrem.dispose();

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (obj.material instanceof THREE.Material) obj.material.dispose();
    }
  });

  return envRT.texture;
}

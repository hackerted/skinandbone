import * as THREE from 'three';

export interface ProceduralTexturePack {
  stageFloorColor: THREE.CanvasTexture;
  stageFloorRoughness: THREE.CanvasTexture;
  wetAsphaltColor: THREE.CanvasTexture;
  wetAsphaltRoughness: THREE.CanvasTexture;
  warmWoodColor: THREE.CanvasTexture;
  warmWoodRoughness: THREE.CanvasTexture;
  rainGlassAlpha: THREE.CanvasTexture;
  fanSignColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random helper for repeatable procedural textures
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  const rand = seededRandom(11272026);

  // 1. Brushed Obsidian Stage Floor
  const [stageCanvas, stageCtx] = makeCanvas(512, 512);
  stageCtx.fillStyle = '#0d0f15';
  stageCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) {
    const y = i * 32;
    stageCtx.fillStyle = i % 2 === 0 ? '#11141c' : '#0b0d13';
    stageCtx.fillRect(0, y, 512, 31);
    stageCtx.fillStyle = 'rgba(255,255,255,0.03)';
    stageCtx.fillRect(0, y + 31, 512, 1);
  }
  for (let i = 0; i < 600; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 18 + rand() * 54;
    stageCtx.fillStyle = `rgba(255,255,255,${(rand() * 0.025).toFixed(4)})`;
    stageCtx.fillRect(x, y, w, 1);
  }
  const stageFloorColor = configureTexture(stageCanvas, maxAnisotropy, true, 6, 6);

  const [stageRoughCanvas, stageRoughCtx] = makeCanvas(512, 512);
  stageRoughCtx.fillStyle = '#484848';
  stageRoughCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 350; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 10 + rand() * 40;
    const v = Math.floor(35 + rand() * 60);
    stageRoughCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    stageRoughCtx.beginPath();
    stageRoughCtx.ellipse(x, y, r * 1.8, r * 0.5, 0, 0, Math.PI * 2);
    stageRoughCtx.fill();
  }
  const stageFloorRoughness = configureTexture(stageRoughCanvas, maxAnisotropy, false, 6, 6);

  // 2. Wet Asphalt & Puddles
  const [asphaltCanvas, asphaltCtx] = makeCanvas(512, 512);
  asphaltCtx.fillStyle = '#12151d';
  asphaltCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const c = Math.floor(14 + rand() * 24);
    asphaltCtx.fillStyle = `rgb(${c},${c + 2},${c + 6})`;
    asphaltCtx.fillRect(x, y, 2, 2);
  }
  // Subtle road seam
  asphaltCtx.fillStyle = 'rgba(200, 180, 140, 0.08)';
  asphaltCtx.fillRect(252, 0, 8, 512);
  const wetAsphaltColor = configureTexture(asphaltCanvas, maxAnisotropy, true, 5, 5);

  const [asphaltRoughCanvas, asphaltRoughCtx] = makeCanvas(512, 512);
  asphaltRoughCtx.fillStyle = '#888888';
  asphaltRoughCtx.fillRect(0, 0, 512, 512);
  // Dark low-roughness puddle blobs
  for (let i = 0; i < 26; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rx = 32 + rand() * 78;
    const ry = 22 + rand() * 58;
    const grad = asphaltRoughCtx.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
    grad.addColorStop(0, 'rgba(12,12,12,0.95)');
    grad.addColorStop(0.7, 'rgba(28,28,28,0.8)');
    grad.addColorStop(1, 'rgba(136,136,136,0)');
    asphaltRoughCtx.fillStyle = grad;
    asphaltRoughCtx.beginPath();
    asphaltRoughCtx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    asphaltRoughCtx.fill();
  }
  const wetAsphaltRoughness = configureTexture(asphaltRoughCanvas, maxAnisotropy, false, 4, 4);

  // 3. Warm Oak Timber (Kitchen & Staircase)
  const [woodCanvas, woodCtx] = makeCanvas(512, 512);
  woodCtx.fillStyle = '#5a3a22';
  woodCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 220; i++) {
    const y = rand() * 512;
    const h = 1 + rand() * 3;
    const shade = rand() > 0.5 ? 'rgba(30,16,8,0.22)' : 'rgba(165,112,68,0.16)';
    woodCtx.fillStyle = shade;
    woodCtx.fillRect(0, y, 512, h);
  }
  const warmWoodColor = configureTexture(woodCanvas, maxAnisotropy, true, 2, 2);

  const [woodRoughCanvas, woodRoughCtx] = makeCanvas(256, 256);
  woodRoughCtx.fillStyle = '#7c7c7c';
  woodRoughCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const y = rand() * 256;
    woodRoughCtx.fillStyle = `rgba(95,95,95,0.3)`;
    woodRoughCtx.fillRect(0, y, 256, 2);
  }
  const warmWoodRoughness = configureTexture(woodRoughCanvas, maxAnisotropy, false, 2, 2);

  // 4. Rain Window Streaks
  const [rainCanvas, rainCtx] = makeCanvas(512, 512);
  rainCtx.fillStyle = '#182230';
  rainCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 180; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 24 + rand() * 90;
    const grad = rainCtx.createLinearGradient(x, y, x, y + len);
    grad.addColorStop(0, 'rgba(200,225,255,0.0)');
    grad.addColorStop(0.85, 'rgba(220,240,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0.85)');
    rainCtx.strokeStyle = grad;
    rainCtx.lineWidth = 1.2 + rand() * 1.4;
    rainCtx.beginPath();
    rainCtx.moveTo(x, y);
    rainCtx.lineTo(x + (rand() - 0.5) * 4, y + len);
    rainCtx.stroke();
  }
  const rainGlassAlpha = configureTexture(rainCanvas, maxAnisotropy, true, 1, 1);

  // 5. Fan Picket Sign ("SOO-AH · 이름으로 불러줘")
  const [signCanvas, signCtx] = makeCanvas(512, 256);
  signCtx.fillStyle = '#161419';
  signCtx.fillRect(0, 0, 512, 256);
  signCtx.strokeStyle = '#f59e0b';
  signCtx.lineWidth = 6;
  signCtx.strokeRect(14, 14, 484, 228);
  signCtx.fillStyle = '#fde68a';
  signCtx.font = 'bold 54px "Noto Serif KR", Georgia, serif';
  signCtx.textAlign = 'center';
  signCtx.textBaseline = 'middle';
  signCtx.fillText('이름으로 불러줘', 256, 108);
  signCtx.fillStyle = '#f8fafc';
  signCtx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  signCtx.fillText('SOO-AH · SKIN AND BONE AND NAME', 256, 174);
  const fanSignColor = configureTexture(signCanvas, maxAnisotropy, true, 1, 1);
  fanSignColor.wrapS = THREE.ClampToEdgeWrapping;
  fanSignColor.wrapT = THREE.ClampToEdgeWrapping;

  // 6. Soft Radial Contact Shadow
  const [shadowCanvas, shadowCtx] = makeCanvas(256, 256);
  const sGrad = shadowCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.85)');
  sGrad.addColorStop(0.55, 'rgba(0,0,0,0.42)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0.0)');
  shadowCtx.fillStyle = sGrad;
  shadowCtx.fillRect(0, 0, 256, 256);
  const contactShadow = configureTexture(shadowCanvas, maxAnisotropy, false, 1, 1);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    stageFloorColor,
    stageFloorRoughness,
    wetAsphaltColor,
    wetAsphaltRoughness,
    warmWoodColor,
    warmWoodRoughness,
    rainGlassAlpha,
    fanSignColor,
    contactShadow,
    dispose: () => {
      stageFloorColor.dispose();
      stageFloorRoughness.dispose();
      wetAsphaltColor.dispose();
      wetAsphaltRoughness.dispose();
      warmWoodColor.dispose();
      warmWoodRoughness.dispose();
      rainGlassAlpha.dispose();
      fanSignColor.dispose();
      contactShadow.dispose();
    },
  };
}

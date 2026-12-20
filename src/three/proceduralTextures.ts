import * as THREE from 'three';

/**
 * Generates a soft radial luminance sprite texture for stars, firework sparks,
 * and lantern halos — zero external network dependencies.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.22, 'rgba(255, 248, 228, 0.85)');
  grad.addColorStop(0.55, 'rgba(229, 194, 122, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a fine engraved degree-marking strip mapped around the celestial
 * armillary ring so grazing angles stay crisp and horological.
 */
export function createMeridianScaleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 64;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#B89248';
  ctx.fillRect(0, 0, width, height);

  // Brushed horizontal grain lines
  ctx.fillStyle = 'rgba(255, 244, 214, 0.14)';
  for (let y = 0; y < height; y += 3) {
    ctx.fillRect(0, y, width, 1);
  }
  ctx.fillStyle = 'rgba(42, 30, 12, 0.16)';
  for (let y = 1; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
  }

  // Degree ticks
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * width;
    const isMajor = i % 6 === 0;
    ctx.fillStyle = isMajor ? '#FFF3D1' : 'rgba(28, 20, 8, 0.65)';
    ctx.fillRect(x, isMajor ? 8 : 16, isMajor ? 3 : 1.5, isMajor ? 48 : 32);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a tileable brushed-metal bump/roughness map for gold & blued steel.
 */
export function createBrushedBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = 112 + Math.floor(Math.sin(y * 1.7) * 14 + (Math.random() - 0.5) * 18);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a warm translucent rice-paper texture for 3D sky lanterns.
 */
export function createLanternPaperTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#E89B42');
  grad.addColorStop(0.45, '#FFE0A3');
  grad.addColorStop(0.82, '#FFF3D4');
  grad.addColorStop(1, '#CC7330');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle vertical bamboo ribs
  ctx.strokeStyle = 'rgba(130, 62, 18, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const x = (i / 8) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

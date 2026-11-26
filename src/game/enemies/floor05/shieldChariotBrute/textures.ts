import * as THREE from 'three';

export interface BruteTextureSuite {
  prowMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Heavy war-chariot prow chevron hazard stripe & riveted crimson siege armor texture.
 */
export function createBruteTextures(): BruteTextureSuite {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#363b45';
  ctx.fillRect(0, 0, size, size);

  // Crimson-and-gold war-chariot bull-ram chevron stripes
  ctx.fillStyle = '#9b1c26';
  ctx.fillRect(0, 36, size, 120);

  ctx.strokeStyle = '#e6a846';
  ctx.lineWidth = 10;
  for (let y = 58; y <= 136; y += 38) {
    ctx.beginPath();
    ctx.moveTo(16, y + 18);
    ctx.lineTo(128, y - 14);
    ctx.lineTo(240, y + 18);
    ctx.stroke();
  }

  // Heavy industrial rivets along prow border
  ctx.fillStyle = '#d8dee8';
  for (let x = 16; x < size; x += 28) {
    ctx.beginPath();
    ctx.arc(x, 18, 4, 0, Math.PI * 2);
    ctx.arc(x, size - 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const prowMap = new THREE.CanvasTexture(canvas);
  prowMap.colorSpace = THREE.SRGBColorSpace;

  return {
    prowMap,
    dispose() {
      prowMap.dispose();
    },
  };
}

import * as THREE from 'three';

export interface NetShooterTextureSuite {
  harnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Tactical Retiarius hexagonal snare-mesh armor weave with cyan circuit accents.
 */
export function createNetShooterTextures(): NetShooterTextureSuite {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#252e3a';
  ctx.fillRect(0, 0, size, size);

  // Diagonal Retiarius net lattice embossed into tactical armor weave
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + size, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  // Dark slate plate seam bands
  ctx.fillStyle = 'rgba(12, 16, 22, 0.6)';
  for (let y = 0; y < size; y += 64) {
    ctx.fillRect(0, y, size, 4);
  }

  const harnessMap = new THREE.CanvasTexture(canvas);
  harnessMap.wrapS = THREE.RepeatWrapping;
  harnessMap.wrapT = THREE.RepeatWrapping;
  harnessMap.colorSpace = THREE.SRGBColorSpace;

  return {
    harnessMap,
    dispose() {
      harnessMap.dispose();
    },
  };
}

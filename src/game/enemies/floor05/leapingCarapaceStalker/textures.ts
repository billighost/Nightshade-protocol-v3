import * as THREE from 'three';

export interface StalkerTextureSuite {
  carapaceMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Bioluminescent striated carapace markings for the Leaping Carapace Stalker.
 */
export function createStalkerTextures(): StalkerTextureSuite {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#2a3d42');
  grad.addColorStop(0.5, '#1d2d33');
  grad.addColorStop(1, '#31494f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Organic predator rib-chevron markings with subtle acid-lime veining
  for (let y = 16; y < size; y += 32) {
    ctx.strokeStyle = 'rgba(132, 230, 88, 0.34)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, y + 12);
    ctx.lineTo(128, y - 8);
    ctx.lineTo(236, y + 12);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(10, 18, 22, 0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, y + 18);
    ctx.lineTo(128, y);
    ctx.lineTo(256, y + 18);
    ctx.stroke();
  }

  const carapaceMap = new THREE.CanvasTexture(canvas);
  carapaceMap.wrapS = THREE.RepeatWrapping;
  carapaceMap.wrapT = THREE.RepeatWrapping;
  carapaceMap.colorSpace = THREE.SRGBColorSpace;

  return {
    carapaceMap,
    dispose() {
      carapaceMap.dispose();
    },
  };
}

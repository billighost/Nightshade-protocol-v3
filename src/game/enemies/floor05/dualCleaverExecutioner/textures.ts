import * as THREE from 'three';

export interface ExecutionerTextureSuite {
  furnacePlateMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Scorched furnace-iron armor lacing with molten forge fissures for Dual-Cleaver Executioner.
 */
export function createExecutionerTextures(): ExecutionerTextureSuite {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#24252a';
  ctx.fillRect(0, 0, size, size);

  // Hammered forged iron bands & ember-hot cracks
  for (let y = 0; y < size; y += 42) {
    ctx.fillStyle = '#33363e';
    ctx.fillRect(0, y, size, 32);
    ctx.fillStyle = '#15161a';
    ctx.fillRect(0, y + 32, size, 10);
  }

  ctx.strokeStyle = 'rgba(255, 102, 34, 0.68)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const sx = 24 + i * 40;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 14, 72);
    ctx.lineTo(sx - 10, 152);
    ctx.lineTo(sx + 16, 256);
    ctx.stroke();
  }

  const furnacePlateMap = new THREE.CanvasTexture(canvas);
  furnacePlateMap.wrapS = THREE.RepeatWrapping;
  furnacePlateMap.wrapT = THREE.RepeatWrapping;
  furnacePlateMap.colorSpace = THREE.SRGBColorSpace;

  return {
    furnacePlateMap,
    dispose() {
      furnacePlateMap.dispose();
    },
  };
}

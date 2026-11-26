import * as THREE from 'three';

export interface HopliteTextureSuite {
  shieldMap: THREE.CanvasTexture;
  cuirassBump: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Procedural Spartan-Gladiator sunburst bronze buckler crest & engraved cuirass relief.
 */
export function createHopliteTextures(): HopliteTextureSuite {
  const size = 256;
  const sCanvas = document.createElement('canvas');
  sCanvas.width = size;
  sCanvas.height = size;
  const ctx = sCanvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
  grad.addColorStop(0, '#f3c669');
  grad.addColorStop(0.32, '#99212c');
  grad.addColorStop(0.76, '#5c141d');
  grad.addColorStop(0.86, '#d9a14a');
  grad.addColorStop(1, '#4c3820');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Spartan chevron emblem (Lambda) + radial sunburst lines
  ctx.strokeStyle = 'rgba(254, 232, 160, 0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(86, 174);
  ctx.lineTo(128, 76);
  ctx.lineTo(170, 174);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 200, 110, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84);
    ctx.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
    ctx.stroke();
  }

  const shieldMap = new THREE.CanvasTexture(sCanvas);
  shieldMap.colorSpace = THREE.SRGBColorSpace;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 128;
  bCanvas.height = 128;
  const bctx = bCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 128, 128);
  bctx.strokeStyle = '#d0d0d0';
  bctx.lineWidth = 3;
  for (let y = 16; y < 128; y += 24) {
    bctx.beginPath();
    bctx.moveTo(12, y);
    bctx.lineTo(64, y + 10);
    bctx.lineTo(116, y);
    bctx.stroke();
  }
  const cuirassBump = new THREE.CanvasTexture(bCanvas);
  cuirassBump.wrapS = THREE.RepeatWrapping;
  cuirassBump.wrapT = THREE.RepeatWrapping;

  return {
    shieldMap,
    cuirassBump,
    dispose() {
      shieldMap.dispose();
      cuirassBump.dispose();
    },
  };
}

import * as THREE from 'three';
import { createBeveledBox, createLoftedAnatomy } from '../../../core/sculptUtils';
import { createEnemyContactShadow, createEnemyHitboxMesh } from '../../core/enemyMeshShared';
import type { EnemyAnimationInput, EnemyRigHandle } from '../../core/types';
import type { Floor05EnemyMaterials } from '../materials';
import type { ExecutionerTextureSuite } from './textures';

export type ExecutionerPoseMode =
  | 'stalk'
  | 'x_cleave'
  | 'whirlwind'
  | 'leap_crouch'
  | 'leap_air'
  | 'guillotine'
  | 'wave';

export interface DualCleaverExecutionerRigHandle extends EnemyRigHandle {
  setPoseMode: (mode: ExecutionerPoseMode) => void;
  setCleaverHeat: (heat: number) => void;
}

function buildExecutionerCleaver(
  steelMat: THREE.Material,
  darkMat: THREE.Material,
  moltenEdgeMat: THREE.Material,
  ownedGeos: THREE.BufferGeometry[]
): THREE.Group {
  const cleaver = new THREE.Group();

  // Heavy wrap grip + spiked pommel
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.44, 10), darkMat);
  grip.rotation.x = Math.PI * 0.5;
  grip.position.z = 0.05;
  cleaver.add(grip);

  const guard = new THREE.Mesh(createBeveledBox(0.16, 0.24, 0.075, 0.014), darkMat);
  guard.position.set(0, 0.03, -0.18);
  cleaver.add(guard);

  // Sculpted wide executioner butcher-cleaver blade profile extending forward along -Z
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.06);
  bladeShape.lineTo(1.22, -0.16);
  bladeShape.lineTo(1.38, 0.06);
  bladeShape.lineTo(1.18, 0.28);
  bladeShape.lineTo(0, 0.12);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.021);
  bladeGeo.rotateY(Math.PI * 0.5);
  ownedGeos.push(bladeGeo);

  const bladeMesh = new THREE.Mesh(bladeGeo, steelMat);
  bladeMesh.position.set(0, 0.02, -0.2);
  bladeMesh.castShadow = true;
  cleaver.add(bladeMesh);

  // Molten thermal plasma cutting edge along lower bevel
  const moltenEdge = new THREE.Mesh(createBeveledBox(0.026, 0.055, 1.32, 0.006), moltenEdgeMat);
  moltenEdge.position.set(0, -0.11, -0.84);
  moltenEdge.rotation.x = -0.07;
  cleaver.add(moltenEdge);

  return cleaver;
}

function buildHeavyLeg(
  armorMat: THREE.Material,
  darkMat: THREE.Material,
  bronzeMat: THREE.Material
) {
  const hip = new THREE.Group();
  const thigh = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.145, rz: 0.155, squareness: 2.5 },
        { y: -0.26, rx: 0.135, rz: 0.145, squareness: 2.6 },
        { y: -0.5, rx: 0.105, rz: 0.115, squareness: 2.3 },
      ],
      14
    ),
    darkMat
  );
  thigh.castShadow = true;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.set(0, -0.5, 0);
  hip.add(knee);

  const kneeSpike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), bronzeMat);
  kneeSpike.rotation.x = -Math.PI * 0.5;
  kneeSpike.position.set(0, 0.02, -0.16);
  knee.add(kneeSpike);

  const shin = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.11, rz: 0.12, squareness: 2.5 },
        { y: -0.25, rx: 0.13, rz: 0.14, squareness: 2.7 },
        { y: -0.52, rx: 0.115, rz: 0.125, squareness: 2.5 },
      ],
      14
    ),
    armorMat
  );
  shin.castShadow = true;
  knee.add(shin);

  const ankle = new THREE.Group();
  ankle.position.set(0, -0.52, 0);
  knee.add(ankle);

  const boot = new THREE.Mesh(createBeveledBox(0.22, 0.11, 0.36, 0.018), darkMat);
  boot.position.set(0, -0.055, -0.05);
  boot.castShadow = true;
  ankle.add(boot);

  return { hip, knee, ankle };
}

export function buildDualCleaverExecutionerRig(
  enemyId: string,
  mats: Floor05EnemyMaterials,
  textures: ExecutionerTextureSuite
): DualCleaverExecutionerRigHandle {
  const root = new THREE.Group();
  root.name = `DualCleaverExecutioner_${enemyId}`;
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const hitboxes: THREE.Mesh[] = [];

  const furnaceArmorMat = mats.createFlashArmorMaterial(0x3a3e48, 0.64, 0.44, 'gladiator');
  furnaceArmorMat.map = textures.furnacePlateMap;
  const crimsonMat = mats.createFlashArmorMaterial(0x9b1824, 0.38, 0.46, 'gladiator');
  const weakpointMat = mats.createWeakpointMaterial(0xff6b2b, 0xef4444);
  const cleaverEdgeMat = mats.createWeakpointMaterial(0xff8a4c, 0xea2a1e);
  ownedMats.push(furnaceArmorMat, crimsonMat, weakpointMat, cleaverEdgeMat);

  const shadow = createEnemyContactShadow(1.16, mats.shadowDisc);
  root.add(shadow);

  // Pelvis at y = 1.13m (0.50 + 0.52 + 0.11 = 1.13m -> boots flush!)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.13, 0);
  root.add(pelvis);

  const waist = new THREE.Mesh(createBeveledBox(0.58, 0.24, 0.44, 0.032), furnaceArmorMat);
  pelvis.add(waist);

  // Crimson Executioner Battle Skirt / Front Chain-Tabard
  const tabard = new THREE.Mesh(createBeveledBox(0.32, 0.58, 0.05, 0.012), crimsonMat);
  tabard.position.set(0, -0.28, -0.22);
  tabard.castShadow = true;
  pelvis.add(tabard);

  const leftLeg = buildHeavyLeg(furnaceArmorMat, mats.arenaObsidianSteel, mats.arenaBronze);
  leftLeg.hip.position.set(-0.22, 0, 0);
  pelvis.add(leftLeg.hip);

  const rightLeg = buildHeavyLeg(furnaceArmorMat, mats.arenaObsidianSteel, mats.arenaBronze);
  rightLeg.hip.position.set(0.22, 0, 0);
  pelvis.add(rightLeg.hip);

  // Broad Towering Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.18, 0);
  pelvis.add(torso);

  const chest = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.27, rz: 0.22, squareness: 2.5 },
        { y: 0.3, rx: 0.39, rz: 0.3, squareness: 2.7, pinchFront: 0.045 },
        { y: 0.68, rx: 0.46, rz: 0.33, squareness: 2.8, pinchFront: 0.055 },
        { y: 0.88, rx: 0.38, rz: 0.26, squareness: 2.5 },
      ],
      18
    ),
    furnaceArmorMat
  );
  chest.castShadow = true;
  torso.add(chest);

  // Glowing Chest Forge Grate Ribs
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(createBeveledBox(0.36 - i * 0.06, 0.045, 0.05, 0.008), cleaverEdgeMat);
    rib.position.set(0, 0.62 - i * 0.14, -0.32);
    torso.add(rib);
  }

  // Blazing DORSAL SPINE FURNACE (Weakpoint on Back +Z)
  const weakpointAnchor = new THREE.Group();
  weakpointAnchor.position.set(0, 0.56, 0.38);
  torso.add(weakpointAnchor);

  const furnaceCage = new THREE.Mesh(createBeveledBox(0.42, 0.64, 0.26, 0.032), mats.arenaObsidianSteel);
  furnaceCage.castShadow = true;
  weakpointAnchor.add(furnaceCage);

  const furnaceCore = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.52, 12), weakpointMat);
  furnaceCore.position.set(0, 0.02, 0.12);
  weakpointAnchor.add(furnaceCore);

  // Twin exhaust smokestacks crowning the dorsal furnace
  for (const sx of [-0.18, 0.18]) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 0.44, 10), mats.gunmetalJoint);
    stack.position.set(sx, 0.42, 0.02);
    stack.rotation.z = -Math.sign(sx) * 0.22;
    weakpointAnchor.add(stack);

    const ventGlow = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), weakpointMat);
    ventGlow.position.set(sx * 1.24, 0.64, 0.02);
    weakpointAnchor.add(ventGlow);
  }

  // Grated Iron Executioner Cage-Mask Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.9, -0.05);
  torso.add(headGroup);

  const maskHelm = new THREE.Mesh(createBeveledBox(0.32, 0.38, 0.34, 0.036), mats.arenaObsidianSteel);
  maskHelm.position.set(0, 0.16, 0);
  maskHelm.castShadow = true;
  headGroup.add(maskHelm);

  const crownBar = new THREE.Mesh(createBeveledBox(0.36, 0.075, 0.36, 0.016), mats.arenaBronze);
  crownBar.position.set(0, 0.33, 0);
  headGroup.add(crownBar);

  // Glowing Crimson Grated Eye Slit
  const eyeGlow = new THREE.Mesh(createBeveledBox(0.24, 0.055, 0.045, 0.008), mats.moltenCrimsonGlow);
  eyeGlow.position.set(0, 0.19, -0.168);
  headGroup.add(eyeGlow);

  // Spiked Shoulder Pauldrons & Twin Massive Cleaver Arms
  const buildArmWithCleaver = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.56, 0.72, 0);
    torso.add(shoulder);

    const pauldron = new THREE.Mesh(
      createBeveledBox(0.32, 0.32, 0.38, 0.04),
      side === -1 ? crimsonMat : mats.arenaBronze
    );
    pauldron.position.set(side * 0.04, 0.06, 0);
    pauldron.rotation.z = -side * 0.24;
    pauldron.castShadow = true;
    shoulder.add(pauldron);

    for (let s = 0; s < 3; s++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.24, 6), mats.crucibleSteel);
      spike.position.set(side * 0.14, 0.24, -0.12 + s * 0.12);
      spike.rotation.z = -side * 0.42;
      shoulder.add(spike);
    }

    const bicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.32, 4, 10), mats.gladiatorUndersuit);
    bicep.position.set(0, -0.22, 0);
    shoulder.add(bicep);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.44, 0);
    shoulder.add(elbow);

    const gauntlet = new THREE.Mesh(createBeveledBox(0.16, 0.38, 0.17, 0.022), furnaceArmorMat);
    gauntlet.position.set(0, -0.18, 0);
    gauntlet.castShadow = true;
    elbow.add(gauntlet);

    const cleaver = buildExecutionerCleaver(
      mats.crucibleSteel,
      mats.arenaObsidianSteel,
      cleaverEdgeMat,
      ownedGeos
    );
    cleaver.position.set(0, -0.38, -0.06);
    elbow.add(cleaver);

    return { shoulder, elbow, cleaver };
  };

  const leftArm = buildArmWithCleaver(-1);
  const rightArm = buildArmWithCleaver(1);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.56, -0.95);
  torso.add(muzzleAnchor);

  // Hitboxes
  const bodyHb = createEnemyHitboxMesh(enemyId, 'body', new THREE.BoxGeometry(1.06, 1.9, 0.84));
  bodyHb.position.set(0, 0.38, 0);
  pelvis.add(bodyHb);

  const headHb = createEnemyHitboxMesh(enemyId, 'head', new THREE.BoxGeometry(0.46, 0.46, 0.46));
  headHb.position.set(0, 0.18, 0);
  headGroup.add(headHb);

  const wpHb = createEnemyHitboxMesh(
    enemyId,
    'weakpoint',
    new THREE.BoxGeometry(0.58, 0.78, 0.46),
    'spine_furnace'
  );
  wpHb.position.set(0, 0.1, 0.12);
  weakpointAnchor.add(wpHb);
  hitboxes.push(bodyHb, headHb, wpHb);

  let poseMode: ExecutionerPoseMode = 'stalk';
  let cleaverHeat = 0;

  return {
    root,
    hitboxes,
    weakpointMaterials: [weakpointMat],
    armorFlashMaterials: [furnaceArmorMat, crimsonMat],
    setPoseMode(mode) {
      poseMode = mode;
    },
    setCleaverHeat(heat) {
      cleaverHeat = heat;
    },
    getMuzzleWorldPos(out) {
      return muzzleAnchor.getWorldPosition(out);
    },
    getWeakpointWorldPos(out) {
      return weakpointAnchor.getWorldPosition(out);
    },
    updateAnimation(input: EnemyAnimationInput) {
      const {
        elapsed,
        behavior,
        speedRatio,
        attackProgress,
        flinchTimer,
        staggerTimer,
        deadProgress,
        airborneHeight,
        phase,
      } = input;

      shadow.scale.setScalar(Math.max(0.45, 1 - airborneHeight * 0.12));

      if (behavior === 'dead') {
        const d = Math.min(1, deadProgress);
        pelvis.position.y = 1.13 - d * 0.9;
        pelvis.rotation.x = d * 1.48;
        leftArm.shoulder.rotation.set(0, 0, 0.6 * d);
        rightArm.shoulder.rotation.set(0, 0, -0.6 * d);
        shadow.scale.setScalar(Math.max(0.25, 1 - d * 0.4));
        return;
      }

      pelvis.rotation.set(0, 0, 0);
      torso.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);

      const spd = Math.min(1.5, speedRatio);
      const stride = elapsed * (5.0 + spd * 3.5);
      const swing = Math.sin(stride) * 0.5 * spd;
      pelvis.position.y = 1.13 + airborneHeight + Math.abs(Math.cos(stride)) * 0.06 * spd;
      leftLeg.hip.rotation.x = swing;
      leftLeg.knee.rotation.x = Math.max(0, -Math.cos(stride) * 0.55 * spd);
      rightLeg.hip.rotation.x = -swing;
      rightLeg.knee.rotation.x = Math.max(0, Math.cos(stride) * 0.55 * spd);

      // Menacing dual-cleaver stalking guard (cleavers forward along -Z)
      leftArm.shoulder.rotation.set(0.48, 0.22, 0.24);
      leftArm.elbow.rotation.set(0.72, 0, 0);
      rightArm.shoulder.rotation.set(0.48, -0.22, -0.24);
      rightArm.elbow.rotation.set(0.72, 0, 0);

      if (staggerTimer > 0) {
        torso.rotation.x = 0.52;
        torso.rotation.z = Math.sin(elapsed * 18) * 0.12;
        leftArm.shoulder.rotation.set(-0.35, 0.4, 0.72);
        rightArm.shoulder.rotation.set(-0.35, -0.4, -0.72);
      } else if (poseMode === 'whirlwind') {
        torso.rotation.y = elapsed * (phase === 2 ? 19.5 : 15.5);
        leftArm.shoulder.rotation.set(1.25, 0.45, 0.95);
        rightArm.shoulder.rotation.set(1.25, -0.45, -0.95);
        leftArm.elbow.rotation.set(0.15, 0, 0);
        rightArm.elbow.rotation.set(0.15, 0, 0);
      } else if (poseMode === 'x_cleave') {
        const p = Math.min(1, attackProgress);
        if (behavior === 'windup') {
          torso.rotation.x = -0.22 * p;
          leftArm.shoulder.rotation.set(1.45 * p, -0.65 * p, 0.85 * p);
          rightArm.shoulder.rotation.set(1.45 * p, 0.65 * p, -0.85 * p);
        } else {
          const slash = -0.9 + p * 2.1;
          torso.rotation.x = 0.32;
          leftArm.shoulder.rotation.set(1.05, slash, 0.35);
          rightArm.shoulder.rotation.set(1.05, -slash, -0.35);
          leftArm.elbow.rotation.set(0.2, 0, 0);
          rightArm.elbow.rotation.set(0.2, 0, 0);
        }
      } else if (poseMode === 'guillotine') {
        const p = Math.min(1, attackProgress);
        if (behavior === 'windup') {
          torso.rotation.x = -0.35 * p;
          leftArm.shoulder.rotation.set(2.55 * p, 0.18, 0.12);
          rightArm.shoulder.rotation.set(2.55 * p, -0.18, -0.12);
        } else {
          torso.rotation.x = 0.48;
          leftArm.shoulder.rotation.set(0.15 - p * 0.2, 0.1, 0.1);
          rightArm.shoulder.rotation.set(0.15 - p * 0.2, -0.1, -0.1);
        }
      } else if (poseMode === 'leap_crouch') {
        const p = Math.min(1, attackProgress);
        pelvis.position.y = 1.13 - p * 0.26;
        torso.rotation.x = 0.25 * p;
        leftArm.shoulder.rotation.set(-0.35, 0.3, 0.45);
        rightArm.shoulder.rotation.set(-0.35, -0.3, -0.45);
      } else if (poseMode === 'leap_air') {
        torso.rotation.x = -0.25 + attackProgress * 0.72;
        leftArm.shoulder.rotation.set(2.35 - attackProgress * 1.9, 0.2, 0.22);
        rightArm.shoulder.rotation.set(2.35 - attackProgress * 1.9, -0.2, -0.22);
      } else if (poseMode === 'wave') {
        const p = Math.min(1, attackProgress);
        const a = behavior === 'windup' ? -0.75 * p : -0.75 + p * 1.9;
        torso.rotation.y = a * 0.55;
        leftArm.shoulder.rotation.set(1.1, a, 0.45);
        rightArm.shoulder.rotation.set(1.1, -a, -0.45);
      }

      if (flinchTimer > 0) {
        torso.rotation.x -= flinchTimer * 0.65;
        torso.rotation.z += input.flinchDirX * flinchTimer * 0.45;
      }

      const phaseBoost = phase === 2 ? 1.45 : 0;
      weakpointMat.emissiveIntensity = input.weakpointBroken
        ? 0.25
        : 2.2 + phaseBoost + Math.sin(elapsed * 9.5) * 0.6;
      cleaverEdgeMat.emissiveIntensity = 1.8 + phaseBoost + cleaverHeat * 2.2;
    },
    dispose() {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
    },
  };
}

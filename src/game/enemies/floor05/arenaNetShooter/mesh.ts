import * as THREE from 'three';
import { createBeveledBox, createLoftedAnatomy } from '../../../core/sculptUtils';
import { createEnemyContactShadow, createEnemyHitboxMesh } from '../../core/enemyMeshShared';
import type { EnemyAnimationInput, EnemyRigHandle } from '../../core/types';
import type { Floor05EnemyMaterials } from '../materials';
import type { NetShooterTextureSuite } from './textures';

export interface ArenaNetShooterRigHandle extends EnemyRigHandle {
  setAimLaser: (active: boolean, length?: number) => void;
  setChargeLevel: (level: number) => void;
}

function buildShooterLeg(
  side: -1 | 1,
  armorMat: THREE.Material,
  undersuitMat: THREE.Material,
  jointMat: THREE.Material
) {
  const hip = new THREE.Group();
  const thigh = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.082, rz: 0.088, squareness: 2.3 },
        { y: -0.2, rx: 0.078, rz: 0.084, squareness: 2.4 },
        { y: -0.42, rx: 0.06, rz: 0.066, squareness: 2.2 },
      ],
      12
    ),
    undersuitMat
  );
  thigh.castShadow = true;
  hip.add(thigh);

  const thighPad = new THREE.Mesh(createBeveledBox(0.056, 0.24, 0.125, 0.012), armorMat);
  thighPad.position.set(side * 0.058, -0.2, 0);
  hip.add(thighPad);

  const knee = new THREE.Group();
  knee.position.set(0, -0.43, 0);
  hip.add(knee);

  const shin = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.062, rz: 0.068, squareness: 2.3 },
        { y: -0.18, rx: 0.066, rz: 0.076, squareness: 2.5 },
        { y: -0.43, rx: 0.046, rz: 0.052, squareness: 2.2 },
      ],
      12
    ),
    armorMat
  );
  shin.castShadow = true;
  knee.add(shin);

  const ankle = new THREE.Group();
  ankle.position.set(0, -0.43, 0);
  knee.add(ankle);

  const boot = new THREE.Mesh(createBeveledBox(0.105, 0.074, 0.23, 0.012), jointMat);
  boot.position.set(0, -0.036, -0.038);
  boot.castShadow = true;
  ankle.add(boot);

  return { hip, knee, ankle };
}

export function buildArenaNetShooterRig(
  enemyId: string,
  mats: Floor05EnemyMaterials,
  textures: NetShooterTextureSuite
): ArenaNetShooterRigHandle {
  const root = new THREE.Group();
  root.name = `ArenaNetShooter_${enemyId}`;
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const hitboxes: THREE.Mesh[] = [];

  const armorMat = mats.createFlashArmorMaterial(0x3a4658, 0.52, 0.44, 'gladiator');
  armorMat.map = textures.harnessMap;
  const bronzeMat = mats.createFlashArmorMaterial(0xc88e42, 0.72, 0.34, 'gladiator');
  const weakpointMat = mats.createWeakpointMaterial(0x38bdf8, 0x0ea5e9);
  const laserMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  ownedMats.push(armorMat, bronzeMat, weakpointMat, laserMat);

  const shadow = createEnemyContactShadow(0.7, mats.shadowDisc);
  root.add(shadow);

  // Pelvis at y = 0.94m (0.43 + 0.43 + 0.075 = 0.935m -> flush boots)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.94, 0);
  root.add(pelvis);

  const hipsMesh = new THREE.Mesh(createBeveledBox(0.32, 0.16, 0.24, 0.025), armorMat);
  pelvis.add(hipsMesh);

  const leftLeg = buildShooterLeg(-1, armorMat, mats.gladiatorUndersuit, mats.gunmetalJoint);
  leftLeg.hip.position.set(-0.125, 0, 0);
  pelvis.add(leftLeg.hip);

  const rightLeg = buildShooterLeg(1, armorMat, mats.gladiatorUndersuit, mats.gunmetalJoint);
  rightLeg.hip.position.set(0.125, 0, 0);
  pelvis.add(rightLeg.hip);

  // Sleek Retiarius Tactical Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.1, 0);
  pelvis.add(torso);

  const chest = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0, rx: 0.145, rz: 0.115, squareness: 2.3 },
        { y: 0.22, rx: 0.195, rz: 0.145, squareness: 2.5 },
        { y: 0.48, rx: 0.225, rz: 0.155, squareness: 2.65 },
        { y: 0.56, rx: 0.19, rz: 0.13, squareness: 2.3 },
      ],
      16
    ),
    armorMat
  );
  chest.castShadow = true;
  torso.add(chest);

  // Asymmetric Retiarius Galerus Shoulder Shield-Fin on Left Shoulder
  const galerusFin = new THREE.Mesh(createBeveledBox(0.055, 0.34, 0.26, 0.016), bronzeMat);
  galerusFin.position.set(-0.29, 0.56, 0.02);
  galerusFin.rotation.z = 0.22;
  galerusFin.castShadow = true;
  torso.add(galerusFin);

  // Twin Glowing CYAN SHOULDER SNARE-COILS (Weakpoint!)
  const weakpointAnchor = new THREE.Group();
  weakpointAnchor.position.set(0, 0.62, 0.14);
  torso.add(weakpointAnchor);

  const coilRotors: THREE.Mesh[] = [];
  for (const sx of [-0.17, 0.17]) {
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.32, 10), mats.arenaObsidianSteel);
    pylon.position.set(sx, 0.1, 0);
    pylon.rotation.z = -Math.sign(sx) * 0.18;
    weakpointAnchor.add(pylon);

    const coreBulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), weakpointMat);
    coreBulb.position.set(sx * 1.12, 0.26, 0);
    weakpointAnchor.add(coreBulb);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 8, 16), weakpointMat);
    ring.position.set(sx * 1.1, 0.22, 0);
    ring.rotation.x = Math.PI * 0.5;
    weakpointAnchor.add(ring);
    coilRotors.push(ring);
  }

  // Hunter Rangefinder Mask Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.6, -0.02);
  torso.add(headGroup);

  const helm = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: -0.02, rx: 0.095, rz: 0.11, squareness: 2.3 },
        { y: 0.11, rx: 0.115, rz: 0.135, squareness: 2.5, pinchFront: 0.03 },
        { y: 0.25, rx: 0.1, rz: 0.115, squareness: 2.2 },
      ],
      14
    ),
    armorMat
  );
  helm.castShadow = true;
  headGroup.add(helm);

  // Triple glowing cyan rangefinder optics
  for (const [ox, oy] of [
    [-0.048, 0.13],
    [0.048, 0.13],
    [0, 0.175],
  ] as const) {
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mats.snareCyanGlow);
    lens.position.set(ox, oy, -0.135);
    headGroup.add(lens);
  }

  // Dual Arms cradling the Forked ARC-NET LAUNCHER cleanly forward along -Z
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.14, 0.42, -0.22);
  torso.add(weaponPivot);

  const receiver = new THREE.Mesh(createBeveledBox(0.16, 0.17, 0.64, 0.02), mats.arenaObsidianSteel);
  receiver.position.set(0, 0, -0.24);
  receiver.castShadow = true;
  weaponPivot.add(receiver);

  // Forked twin electric snare emitter prongs!
  for (const px of [-0.14, 0.14]) {
    const prong = new THREE.Mesh(createBeveledBox(0.044, 0.068, 0.52, 0.01), bronzeMat);
    prong.position.set(px, 0.01, -0.62);
    prong.rotation.y = Math.sign(px) * 0.14;
    prong.castShadow = true;
    weaponPivot.add(prong);

    const tipGlow = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mats.snareCyanGlow);
    tipGlow.position.set(px * 1.24, 0.01, -0.88);
    weaponPivot.add(tipGlow);
  }

  // Central spinning plasma-snare arc barrel
  const arcBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), mats.snareCyanGlow);
  arcBar.rotation.z = Math.PI * 0.5;
  arcBar.position.set(0, 0.01, -0.84);
  weaponPivot.add(arcBar);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.01, -0.92);
  weaponPivot.add(muzzleAnchor);

  // Telegraph cyan laser sight beam
  const laserGeo = new THREE.CylinderGeometry(0.014, 0.014, 1.0, 6);
  laserGeo.rotateX(Math.PI * 0.5);
  laserGeo.translate(0, 0, -0.5);
  ownedGeos.push(laserGeo);
  const laserBeam = new THREE.Mesh(laserGeo, laserMat);
  laserBeam.position.copy(muzzleAnchor.position);
  laserBeam.visible = false;
  weaponPivot.add(laserBeam);

  // Sculpted arms connecting shoulders to launcher grip
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.27, 0.46, 0);
  torso.add(leftShoulder);
  const lArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.42, 4, 8), mats.gladiatorUndersuit);
  lArmMesh.rotation.x = Math.PI * 0.42;
  lArmMesh.rotation.z = -0.55;
  lArmMesh.position.set(0.16, -0.06, -0.24);
  leftShoulder.add(lArmMesh);

  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.27, 0.46, 0);
  torso.add(rightShoulder);
  const rArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.4, 4, 8), mats.gladiatorUndersuit);
  rArmMesh.rotation.x = Math.PI * 0.44;
  rArmMesh.rotation.z = 0.22;
  rArmMesh.position.set(-0.08, -0.06, -0.22);
  rightShoulder.add(rArmMesh);

  // Hitboxes
  const bodyHb = createEnemyHitboxMesh(enemyId, 'body', new THREE.BoxGeometry(0.62, 1.32, 0.5));
  bodyHb.position.set(0, 0.18, 0);
  pelvis.add(bodyHb);

  const headHb = createEnemyHitboxMesh(enemyId, 'head', new THREE.BoxGeometry(0.34, 0.36, 0.36));
  headHb.position.set(0, 0.14, 0);
  headGroup.add(headHb);

  const wpHb = createEnemyHitboxMesh(
    enemyId,
    'weakpoint',
    new THREE.BoxGeometry(0.56, 0.42, 0.34),
    'snare_coils'
  );
  wpHb.position.set(0, 0.2, 0);
  weakpointAnchor.add(wpHb);
  hitboxes.push(bodyHb, headHb, wpHb);

  let chargeLevel = 0;

  return {
    root,
    hitboxes,
    weakpointMaterials: [weakpointMat],
    armorFlashMaterials: [armorMat, bronzeMat],
    setAimLaser(active, length = 20) {
      laserBeam.visible = active;
      if (active) laserBeam.scale.set(1, 1, Math.max(2, length));
    },
    setChargeLevel(level) {
      chargeLevel = level;
    },
    getMuzzleWorldPos(out) {
      return muzzleAnchor.getWorldPosition(out);
    },
    getWeakpointWorldPos(out) {
      return weakpointAnchor.getWorldPosition(out);
    },
    updateAnimation(input: EnemyAnimationInput) {
      const { elapsed, behavior, speedRatio, aimPitch, attackProgress, flinchTimer, staggerTimer, deadProgress } =
        input;

      if (behavior === 'dead') {
        laserBeam.visible = false;
        const d = Math.min(1, deadProgress);
        pelvis.position.y = 0.94 - d * 0.76;
        pelvis.rotation.x = -d * 1.42;
        shadow.scale.setScalar(Math.max(0.2, 1 - d * 0.4));
        return;
      }

      pelvis.rotation.set(0, 0, 0);
      torso.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);

      const spd = Math.min(1.4, speedRatio);
      const stridePhase = elapsed * (6.0 + spd * 3.8);
      const swing = Math.sin(stridePhase) * 0.52 * spd;
      pelvis.position.y = 0.94 + Math.abs(Math.cos(stridePhase)) * 0.045 * spd;
      leftLeg.hip.rotation.x = swing;
      leftLeg.knee.rotation.x = Math.max(0, -Math.cos(stridePhase) * 0.55 * spd);
      rightLeg.hip.rotation.x = -swing;
      rightLeg.knee.rotation.x = Math.max(0, Math.cos(stridePhase) * 0.55 * spd);

      // Pitch weapon smoothly toward player elevation (crucial on +4.4m VIP balconies!)
      const clampedPitch = Math.max(-0.72, Math.min(0.55, aimPitch));
      weaponPivot.rotation.x = clampedPitch;
      weaponPivot.position.z =
        behavior === 'attack' ? -0.22 + Math.sin(attackProgress * Math.PI) * 0.14 : -0.22;
      headGroup.rotation.x = clampedPitch * 0.45;

      // Spin shoulder snare-coil rings faster while charging
      const spin = elapsed * (3.5 + chargeLevel * 12.0);
      coilRotors[0].rotation.z = spin;
      coilRotors[1].rotation.z = -spin;
      arcBar.scale.setScalar(0.9 + chargeLevel * 0.45 + Math.sin(elapsed * 22) * 0.1);

      if (staggerTimer > 0) {
        laserBeam.visible = false;
        torso.rotation.x = -0.35;
        torso.rotation.z = Math.sin(elapsed * 18) * 0.12;
        weaponPivot.rotation.x = 0.45;
      }

      if (flinchTimer > 0) {
        torso.rotation.x -= flinchTimer * 0.95;
        torso.rotation.z += input.flinchDirX * flinchTimer * 0.65;
      }

      weakpointMat.emissiveIntensity = input.weakpointBroken
        ? 0.2
        : 2.0 + chargeLevel * 1.8 + Math.sin(elapsed * 8.5) * 0.45;
    },
    dispose() {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
    },
  };
}

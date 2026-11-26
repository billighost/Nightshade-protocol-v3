import * as THREE from 'three';
import { createBeveledBox, createLoftedAnatomy } from '../../../core/sculptUtils';
import { createEnemyContactShadow, createEnemyHitboxMesh } from '../../core/enemyMeshShared';
import type { EnemyAnimationInput, EnemyRigHandle } from '../../core/types';
import type { Floor05EnemyMaterials } from '../materials';
import type { HopliteTextureSuite } from './textures';

export type HoplitePoseMode = 'march' | 'brace' | 'lunge' | 'sweep' | 'javelin';

export interface PlasmaSpearHopliteRigHandle extends EnemyRigHandle {
  setPoseMode: (mode: HoplitePoseMode) => void;
  setSpearCharge: (charge: number) => void;
  getSpearTipWorldPos: (out: THREE.Vector3) => THREE.Vector3;
}

function buildHopliteLeg(
  side: -1 | 1,
  armorMat: THREE.Material,
  bronzeMat: THREE.Material,
  undersuitMat: THREE.Material,
  jointMat: THREE.Material
) {
  const hip = new THREE.Group();

  const thigh = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0.0, rx: 0.092, rz: 0.098, squareness: 2.3 },
        { y: -0.18, rx: 0.088, rz: 0.095, squareness: 2.4 },
        { y: -0.42, rx: 0.068, rz: 0.074, squareness: 2.2 },
      ],
      14
    ),
    undersuitMat
  );
  thigh.castShadow = true;
  hip.add(thigh);

  const cuisse = new THREE.Mesh(createBeveledBox(0.065, 0.28, 0.145, 0.014), armorMat);
  cuisse.position.set(side * 0.062, -0.2, -0.015);
  cuisse.castShadow = true;
  hip.add(cuisse);

  const knee = new THREE.Group();
  knee.position.set(0, -0.43, 0);
  hip.add(knee);

  const kneeGuard = new THREE.Mesh(createBeveledBox(0.11, 0.12, 0.068, 0.016), bronzeMat);
  kneeGuard.position.set(0, 0.01, -0.068);
  kneeGuard.castShadow = true;
  knee.add(kneeGuard);

  const shin = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0.0, rx: 0.068, rz: 0.076, squareness: 2.3 },
        { y: -0.16, rx: 0.076, rz: 0.092, squareness: 2.6, pinchFront: 0.024 },
        { y: -0.36, rx: 0.056, rz: 0.064, squareness: 2.4 },
        { y: -0.44, rx: 0.048, rz: 0.056, squareness: 2.2 },
      ],
      14
    ),
    armorMat
  );
  shin.castShadow = true;
  knee.add(shin);

  const greaveRidge = new THREE.Mesh(createBeveledBox(0.036, 0.34, 0.028, 0.008), bronzeMat);
  greaveRidge.position.set(0, -0.2, -0.088);
  knee.add(greaveRidge);

  const ankle = new THREE.Group();
  ankle.position.set(0, -0.44, 0);
  knee.add(ankle);

  const boot = new THREE.Mesh(createBeveledBox(0.118, 0.076, 0.25, 0.014), armorMat);
  boot.position.set(0, -0.038, -0.042);
  boot.castShadow = true;
  ankle.add(boot);

  const sole = new THREE.Mesh(createBeveledBox(0.128, 0.026, 0.27, 0.006), jointMat);
  sole.position.set(0, -0.072, -0.042);
  ankle.add(sole);

  return { hip, knee, ankle };
}

export function buildPlasmaSpearHopliteRig(
  enemyId: string,
  mats: Floor05EnemyMaterials,
  textures: HopliteTextureSuite
): PlasmaSpearHopliteRigHandle {
  const root = new THREE.Group();
  root.name = `Hoplite_${enemyId}`;
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const hitboxes: THREE.Mesh[] = [];

  const bodyArmorMat = mats.createFlashArmorMaterial(0x525b6a, 0.56, 0.44, 'gladiator');
  bodyArmorMat.bumpMap = textures.cuirassBump;
  const crimsonMat = mats.createFlashArmorMaterial(0x9b1c2c, 0.34, 0.46, 'gladiator');
  const bucklerFaceMat = new THREE.MeshStandardMaterial({
    map: textures.shieldMap,
    metalness: 0.52,
    roughness: 0.38,
  });
  const weakpointMat = mats.createWeakpointMaterial(0xfbbf24, 0xf59e0b);
  const spearEnergyMat = mats.createWeakpointMaterial(0xfef08a, 0xf59e0b);
  ownedMats.push(bodyArmorMat, crimsonMat, bucklerFaceMat, weakpointMat, spearEnergyMat);

  // Contact shadow
  const shadow = createEnemyContactShadow(0.76, mats.shadowDisc);
  root.add(shadow);

  // Pelvis pivot at y = 0.96m (leg total height = 0.43 + 0.44 + 0.085 = 0.955m -> boots flush!)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.96, 0);
  root.add(pelvis);

  const waistMesh = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: -0.08, rx: 0.16, rz: 0.125, squareness: 2.3 },
        { y: 0.05, rx: 0.185, rz: 0.14, squareness: 2.5 },
        { y: 0.13, rx: 0.165, rz: 0.125, squareness: 2.4 },
      ],
      16
    ),
    mats.gladiatorUndersuit
  );
  pelvis.add(waistMesh);

  // Sculpted Gladiator Belt & Hanging Pteruges Tassets
  const belt = new THREE.Mesh(createBeveledBox(0.39, 0.09, 0.3, 0.016), mats.arenaBronze);
  belt.position.set(0, 0.05, 0);
  belt.castShadow = true;
  pelvis.add(belt);

  for (let i = -2; i <= 2; i++) {
    const tasset = new THREE.Mesh(createBeveledBox(0.068, 0.24, 0.026, 0.008), crimsonMat);
    tasset.position.set(i * 0.072, -0.1, -0.135);
    tasset.rotation.x = -0.1;
    tasset.castShadow = true;
    pelvis.add(tasset);
  }

  // Legs
  const leftLeg = buildHopliteLeg(
    -1,
    bodyArmorMat,
    mats.arenaBronze,
    mats.gladiatorUndersuit,
    mats.gunmetalJoint
  );
  leftLeg.hip.position.set(-0.135, 0, 0);
  pelvis.add(leftLeg.hip);

  const rightLeg = buildHopliteLeg(
    1,
    bodyArmorMat,
    mats.arenaBronze,
    mats.gladiatorUndersuit,
    mats.gunmetalJoint
  );
  rightLeg.hip.position.set(0.135, 0, 0);
  pelvis.add(rightLeg.hip);

  // Torso / Muscular Sculpted Spartan Cuirass
  const torso = new THREE.Group();
  torso.position.set(0, 0.12, 0);
  pelvis.add(torso);

  const chestMesh = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: 0.0, rx: 0.165, rz: 0.13, squareness: 2.4 },
        { y: 0.18, rx: 0.215, rz: 0.165, squareness: 2.6, pinchFront: 0.026 },
        { y: 0.38, rx: 0.255, rz: 0.175, squareness: 2.75, pinchFront: 0.032 },
        { y: 0.54, rx: 0.225, rz: 0.145, squareness: 2.4 },
      ],
      18
    ),
    bodyArmorMat
  );
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Bronze Pectoral Crest & Gorget Collar
  const breastCrest = new THREE.Mesh(createBeveledBox(0.32, 0.18, 0.075, 0.018), mats.arenaBronze);
  breastCrest.position.set(0, 0.36, -0.168);
  breastCrest.castShadow = true;
  torso.add(breastCrest);

  const chestCore = new THREE.Mesh(createBeveledBox(0.08, 0.08, 0.035, 0.01), mats.plasmaGoldGlow);
  chestCore.position.set(0, 0.37, -0.205);
  torso.add(chestCore);

  // Glowing DORSAL PHALANX CAPACITOR (Weakpoint on Back +Z)
  const weakpointAnchor = new THREE.Group();
  weakpointAnchor.position.set(0, 0.36, 0.22);
  torso.add(weakpointAnchor);

  const wpHousing = new THREE.Mesh(createBeveledBox(0.24, 0.28, 0.13, 0.02), mats.arenaObsidianSteel);
  wpHousing.castShadow = true;
  weakpointAnchor.add(wpHousing);

  const wpCore = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.24, 12), weakpointMat);
  wpCore.position.set(0, 0.01, 0.058);
  weakpointAnchor.add(wpCore);

  const wpFinL = new THREE.Mesh(createBeveledBox(0.032, 0.22, 0.08, 0.008), mats.arenaBronze);
  wpFinL.position.set(-0.11, 0.02, 0.04);
  weakpointAnchor.add(wpFinL);
  const wpFinR = wpFinL.clone();
  wpFinR.position.x = 0.11;
  weakpointAnchor.add(wpFinR);

  // Corinthian Spartan Gladiator Helm + Crimson Horsehair Plume Crest
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.58, -0.01);
  torso.add(headGroup);

  const helmDome = new THREE.Mesh(
    createLoftedAnatomy(
      [
        { y: -0.02, rx: 0.105, rz: 0.118, squareness: 2.3 },
        { y: 0.1, rx: 0.125, rz: 0.138, squareness: 2.5, pinchFront: 0.022 },
        { y: 0.22, rx: 0.115, rz: 0.128, squareness: 2.2 },
        { y: 0.29, rx: 0.068, rz: 0.078, squareness: 2.0 },
      ],
      16
    ),
    mats.arenaBronze
  );
  helmDome.castShadow = true;
  headGroup.add(helmDome);

  // T-slit glowing Spartan visor
  const visorBar = new THREE.Mesh(createBeveledBox(0.165, 0.034, 0.04, 0.006), mats.plasmaGoldGlow);
  visorBar.position.set(0, 0.13, -0.128);
  headGroup.add(visorBar);
  const visorVert = new THREE.Mesh(createBeveledBox(0.032, 0.11, 0.035, 0.005), mats.plasmaGoldGlow);
  visorVert.position.set(0, 0.075, -0.132);
  headGroup.add(visorVert);

  // Sweeping Crimson Gladiator Plume Crest
  const plumeShape = new THREE.Shape();
  plumeShape.moveTo(-0.12, 0.24);
  plumeShape.quadraticCurveTo(-0.02, 0.44, 0.15, 0.36);
  plumeShape.quadraticCurveTo(0.24, 0.28, 0.21, 0.08);
  plumeShape.lineTo(0.12, 0.12);
  plumeShape.quadraticCurveTo(0.11, 0.26, -0.04, 0.26);
  plumeShape.closePath();
  const plumeGeo = new THREE.ExtrudeGeometry(plumeShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
  });
  plumeGeo.translate(0, 0, -0.018);
  plumeGeo.rotateY(Math.PI * 0.5);
  ownedGeos.push(plumeGeo);
  const plumeMesh = new THREE.Mesh(plumeGeo, crimsonMat);
  plumeMesh.castShadow = true;
  headGroup.add(plumeMesh);

  // Left Arm + Round Phalanx Buckler Shield
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.3, 0.48, 0);
  torso.add(leftShoulder);

  const lPauldron = new THREE.Mesh(createBeveledBox(0.17, 0.16, 0.21, 0.026), mats.arenaBronze);
  lPauldron.position.set(-0.04, 0.03, 0);
  lPauldron.rotation.z = 0.24;
  lPauldron.castShadow = true;
  leftShoulder.add(lPauldron);

  const lBicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.21, 4, 10), mats.gladiatorUndersuit);
  lBicep.position.set(0, -0.16, 0);
  leftShoulder.add(lBicep);

  const leftElbow = new THREE.Group();
  leftElbow.position.set(0, -0.3, 0);
  leftShoulder.add(leftElbow);

  const lForearm = new THREE.Mesh(createBeveledBox(0.095, 0.27, 0.105, 0.018), bodyArmorMat);
  lForearm.position.set(0, -0.13, 0);
  lForearm.castShadow = true;
  leftElbow.add(lForearm);

  // Round Phalanx Buckler Shield mounted on outer left forearm
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.09, -0.15, -0.06);
  shieldGroup.rotation.y = Math.PI * 0.45;
  leftElbow.add(shieldGroup);

  const bucklerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.045, 22), bucklerFaceMat);
  bucklerDisc.rotation.x = Math.PI * 0.5;
  bucklerDisc.castShadow = true;
  shieldGroup.add(bucklerDisc);

  const bucklerRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.034, 8, 24), mats.arenaBronze);
  shieldGroup.add(bucklerRim);

  const bucklerEnergyField = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.02, 22),
    mats.gladiatorAegisShield
  );
  bucklerEnergyField.rotation.x = Math.PI * 0.5;
  bucklerEnergyField.position.z = -0.03;
  bucklerEnergyField.visible = false;
  shieldGroup.add(bucklerEnergyField);

  // Right Arm + 2.55m Plasma War-Spear
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.3, 0.48, 0);
  torso.add(rightShoulder);

  const rPauldron = new THREE.Mesh(createBeveledBox(0.17, 0.16, 0.21, 0.026), crimsonMat);
  rPauldron.position.set(0.04, 0.03, 0);
  rPauldron.rotation.z = -0.24;
  rPauldron.castShadow = true;
  rightShoulder.add(rPauldron);

  const rBicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.21, 4, 10), mats.gladiatorUndersuit);
  rBicep.position.set(0, -0.16, 0);
  rightShoulder.add(rBicep);

  const rightElbow = new THREE.Group();
  rightElbow.position.set(0, -0.3, 0);
  rightShoulder.add(rightElbow);

  const rForearm = new THREE.Mesh(createBeveledBox(0.095, 0.27, 0.105, 0.018), bodyArmorMat);
  rForearm.position.set(0, -0.13, 0);
  rForearm.castShadow = true;
  rightElbow.add(rForearm);

  // Plasma War-Spear extending cleanly forward along -Z when arm is levelled!
  const spearPivot = new THREE.Group();
  spearPivot.position.set(0, -0.28, -0.04);
  rightElbow.add(spearPivot);

  const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 2.05, 10), mats.crucibleSteel);
  haft.rotation.x = Math.PI * 0.5;
  haft.position.z = -0.38;
  haft.castShadow = true;
  spearPivot.add(haft);

  const spearSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.034, 0.22, 10), mats.arenaBronze);
  spearSocket.rotation.x = Math.PI * 0.5;
  spearSocket.position.z = -1.42;
  spearPivot.add(spearSocket);

  // Forked Plasma-Gold Spearhead
  const bladeCore = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.52, 6), spearEnergyMat);
  bladeCore.rotation.x = -Math.PI * 0.5;
  bladeCore.position.z = -1.78;
  spearPivot.add(bladeCore);

  const guardFinL = new THREE.Mesh(createBeveledBox(0.022, 0.18, 0.22, 0.006), mats.arenaBronze);
  guardFinL.position.set(-0.052, 0, -1.52);
  guardFinL.rotation.y = 0.28;
  spearPivot.add(guardFinL);
  const guardFinR = guardFinL.clone();
  guardFinR.position.x = 0.052;
  guardFinR.rotation.y = -0.28;
  spearPivot.add(guardFinR);

  const spearTip = new THREE.Object3D();
  spearTip.position.set(0, 0, -2.04);
  spearPivot.add(spearTip);

  // Hitboxes (Body, Head, Weakpoint, Shield)
  const bodyHb = createEnemyHitboxMesh(enemyId, 'body', new THREE.BoxGeometry(0.68, 1.38, 0.56));
  bodyHb.position.set(0, 0.18, 0);
  pelvis.add(bodyHb);

  const headHb = createEnemyHitboxMesh(enemyId, 'head', new THREE.BoxGeometry(0.38, 0.42, 0.38));
  headHb.position.set(0, 0.16, 0);
  headGroup.add(headHb);

  const wpHb = createEnemyHitboxMesh(
    enemyId,
    'weakpoint',
    new THREE.BoxGeometry(0.42, 0.44, 0.3),
    'dorsal_capacitor'
  );
  wpHb.position.set(0, 0, 0.04);
  weakpointAnchor.add(wpHb);

  const shieldHb = createEnemyHitboxMesh(enemyId, 'shield', new THREE.CylinderGeometry(0.58, 0.58, 0.2, 12));
  shieldHb.rotation.x = Math.PI * 0.5;
  shieldGroup.add(shieldHb);
  hitboxes.push(bodyHb, headHb, wpHb, shieldHb);

  let poseMode: HoplitePoseMode = 'march';
  let spearCharge = 0;

  return {
    root,
    hitboxes,
    shieldGroup: bucklerEnergyField,
    weakpointMaterials: [weakpointMat],
    armorFlashMaterials: [bodyArmorMat, crimsonMat],
    setPoseMode(mode) {
      poseMode = mode;
    },
    setSpearCharge(charge) {
      spearCharge = charge;
    },
    getMuzzleWorldPos(out) {
      return spearTip.getWorldPosition(out);
    },
    getSpearTipWorldPos(out) {
      return spearTip.getWorldPosition(out);
    },
    getWeakpointWorldPos(out) {
      return weakpointAnchor.getWorldPosition(out);
    },
    updateAnimation(input: EnemyAnimationInput) {
      const { elapsed, behavior, speedRatio, attackProgress, flinchTimer, staggerTimer, deadProgress, shieldActive } =
        input;

      bucklerEnergyField.visible = shieldActive && behavior !== 'dead';

      if (behavior === 'dead') {
        const d = Math.min(1, deadProgress);
        pelvis.position.y = 0.96 - d * 0.78;
        pelvis.rotation.x = d * 1.42;
        pelvis.rotation.z = d * 0.25;
        rightShoulder.rotation.set(-0.3 * d, 0, -0.5 * d);
        leftShoulder.rotation.set(-0.2 * d, 0, 0.45 * d);
        shadow.scale.setScalar(Math.max(0.2, 1 - d * 0.4));
        return;
      }

      // Reset base transforms
      pelvis.rotation.set(0, 0, 0);
      torso.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);

      // Anatomically clean bipedal stride (-Z forward!)
      const clampedSpd = Math.min(1.4, speedRatio);
      const stridePhase = elapsed * (5.8 + clampedSpd * 3.8);
      const swing = Math.sin(stridePhase) * 0.56 * clampedSpd;
      const bounce = Math.abs(Math.cos(stridePhase)) * 0.055 * clampedSpd;
      pelvis.position.y = 0.96 + bounce;

      leftLeg.hip.rotation.x = swing;
      leftLeg.knee.rotation.x = Math.max(0, -Math.cos(stridePhase) * 0.65 * clampedSpd);
      rightLeg.hip.rotation.x = -swing;
      rightLeg.knee.rotation.x = Math.max(0, Math.cos(stridePhase) * 0.65 * clampedSpd);

      // Default combat-ready Spartan stance (spear pointed forward -Z, buckler angled front-left)
      torso.rotation.y = 0.18;
      leftShoulder.rotation.set(0.45, 0.35, 0.14);
      leftElbow.rotation.set(0.85, 0.25, 0);
      shieldGroup.rotation.set(0, Math.PI * 0.38, 0);

      rightShoulder.rotation.set(0.52, -0.15, -0.12);
      rightElbow.rotation.set(0.95, 0, 0);
      spearPivot.rotation.set(0.05, 0, 0);

      if (staggerTimer > 0) {
        const wobble = Math.sin(elapsed * 18) * 0.1;
        torso.rotation.x = 0.42;
        torso.rotation.z = wobble;
        headGroup.rotation.x = 0.35;
        rightShoulder.rotation.set(-0.2, -0.35, -0.45);
        leftShoulder.rotation.set(-0.1, 0.4, 0.55);
      } else if (poseMode === 'brace' || shieldActive) {
        // Phalanx shield wall stance: buckler locked squarely in front, spear couched beneath!
        torso.rotation.x = 0.14;
        torso.rotation.y = 0.36;
        leftShoulder.rotation.set(0.95, 0.65, -0.18);
        leftElbow.rotation.set(0.55, 0.45, 0);
        shieldGroup.rotation.set(0, Math.PI * 0.15, 0);
        rightShoulder.rotation.set(0.68, -0.25, -0.1);
        rightElbow.rotation.set(0.88, 0, 0);
      } else if (poseMode === 'lunge') {
        if (behavior === 'windup') {
          const p = Math.min(1, attackProgress);
          torso.rotation.y = -0.35 * p;
          torso.rotation.x = 0.18 * p;
          rightShoulder.rotation.set(0.35 - p * 0.45, -0.3, -0.18);
          rightElbow.rotation.set(1.25, 0, 0);
          spearPivot.position.z = -0.04 + p * 0.32;
        } else {
          const p = Math.min(1, attackProgress);
          torso.rotation.y = 0.42;
          torso.rotation.x = 0.28;
          rightShoulder.rotation.set(1.38, 0.12, -0.06);
          rightElbow.rotation.set(0.18, 0, 0);
          spearPivot.position.z = -0.04 - Math.sin(p * Math.PI) * 0.48;
        }
      } else if (poseMode === 'sweep') {
        if (behavior === 'windup') {
          const p = Math.min(1, attackProgress);
          torso.rotation.y = -0.62 * p;
          rightShoulder.rotation.set(0.85, -0.75 * p, -0.45 * p);
          rightElbow.rotation.set(0.55, 0, 0);
        } else {
          const p = Math.min(1, attackProgress);
          const arc = -0.72 + p * 1.65;
          torso.rotation.y = arc * 0.72;
          rightShoulder.rotation.set(1.05, arc, -0.28);
          rightElbow.rotation.set(0.35, 0, 0);
        }
      } else if (poseMode === 'javelin') {
        if (behavior === 'windup') {
          const p = Math.min(1, attackProgress);
          torso.rotation.y = -0.58 * p;
          torso.rotation.x = -0.16 * p;
          rightShoulder.rotation.set(2.25 * p, -0.28 * p, -0.35 * p);
          rightElbow.rotation.set(0.75 * p, 0, 0);
          spearPivot.rotation.set(-0.32 * p, 0, 0);
        } else {
          const p = Math.min(1, attackProgress);
          torso.rotation.y = 0.46;
          torso.rotation.x = 0.22;
          rightShoulder.rotation.set(1.25 - p * 0.4, 0.18, -0.1);
          rightElbow.rotation.set(0.25, 0, 0);
        }
      } else {
        spearPivot.position.z = -0.04;
      }

      if (flinchTimer > 0) {
        torso.rotation.x -= flinchTimer * 1.1;
        torso.rotation.z += input.flinchDirX * flinchTimer * 0.8;
      }

      // Pulse weakpoint & spear energy glow
      const wpPulse = input.weakpointBroken
        ? 0.22
        : 1.9 + Math.sin(elapsed * 7.5) * 0.55 + (input.weakpointExposed ? 1.0 : 0);
      weakpointMat.emissiveIntensity = wpPulse;
      spearEnergyMat.emissiveIntensity = 2.0 + spearCharge * 2.4 + Math.sin(elapsed * 10) * 0.35;
    },
    dispose() {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
    },
  };
}

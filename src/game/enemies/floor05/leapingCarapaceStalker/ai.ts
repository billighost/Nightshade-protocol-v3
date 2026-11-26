import * as THREE from 'three';
import { F5_PIT_Y } from '../../../arena/hideout/floors/floor05/layout';
import type { EnemyAiStepContext, EnemyArchetypeBrain } from '../../core/enemyManager';
import {
  computeFacingYaw,
  hasEnemyLineOfSight,
  rotateYawTowards,
  stepEnemyMovement,
} from '../../core/enemyNav';
import type { Floor05EnemyMaterials } from '../materials';
import { LEAPING_CARAPACE_STALKER_CONFIG } from './config';
import {
  buildLeapingCarapaceStalkerRig,
  type LeapingCarapaceStalkerRigHandle,
  type StalkerPoseMode,
} from './mesh';
import { computeSpineFanAngles, selectStalkerAction, solveStalkerPounce } from './tactics';
import { createStalkerTextures, type StalkerTextureSuite } from './textures';

const F5_MIN_FLOOR_Y = F5_PIT_Y - 0.6;

type StalkerPhase =
  | 'patrol'
  | 'prowl'
  | 'sidestep'
  | 'pounce_crouch'
  | 'pounce_air'
  | 'slash1_windup'
  | 'slash1_hit'
  | 'slash2_windup'
  | 'slash2_hit'
  | 'spine_windup'
  | 'spine_fire'
  | 'recover';

interface StalkerAiState {
  phase: StalkerPhase;
  timer: number;
  maxTimer: number;
  patrolIdx: number;
  pounceCooldown: number;
  clawCooldown: number;
  spineCooldown: number;
  sidestepCooldown: number;
  strafeSign: number;
  leapVx: number;
  leapVz: number;
  leapPeak: number;
  hitDone: boolean;
}

const _origin = new THREE.Vector3();
const _jaw = new THREE.Vector3();
const _dir = new THREE.Vector3();

let sharedStalkerTex: StalkerTextureSuite | null = null;
function getSharedStalkerTextures(): StalkerTextureSuite {
  if (!sharedStalkerTex) sharedStalkerTex = createStalkerTextures();
  return sharedStalkerTex;
}

export function createLeapingCarapaceStalkerBrain(
  mats: Floor05EnemyMaterials
): EnemyArchetypeBrain {
  return {
    config: LEAPING_CARAPACE_STALKER_CONFIG,
    createRig: (enemyId) =>
      buildLeapingCarapaceStalkerRig(enemyId, mats, getSharedStalkerTextures()),
    createAiState: (): Record<string, unknown> => ({
      phase: 'patrol',
      timer: 0,
      maxTimer: 1,
      patrolIdx: 0,
      pounceCooldown: 1.0 + Math.random() * 1.2,
      clawCooldown: 0.3,
      spineCooldown: 2.2 + Math.random() * 1.5,
      sidestepCooldown: 1.5,
      strafeSign: Math.random() < 0.5 ? -1 : 1,
      leapVx: 0,
      leapVz: 0,
      leapPeak: 2.2,
      hitDone: false,
    }),
    stepAi(ctx: EnemyAiStepContext) {
      const ai = ctx.aiState as unknown as StalkerAiState;
      const rig = ctx.rig as LeapingCarapaceStalkerRigHandle;
      const { dt, elapsed, state, spatial, playerPos, world, callbacks, patrolPoints } = ctx;
      const cfg = LEAPING_CARAPACE_STALKER_CONFIG;

      ai.pounceCooldown = Math.max(0, ai.pounceCooldown - dt);
      ai.clawCooldown = Math.max(0, ai.clawCooldown - dt);
      ai.spineCooldown = Math.max(0, ai.spineCooldown - dt);
      ai.sidestepCooldown = Math.max(0, ai.sidestepCooldown - dt);

      if (state.staggerTimer > 0) {
        ai.phase = 'prowl';
        rig.setPoseMode('prowl');
        stepEnemyMovement(spatial, 0, 0, world, dt, F5_MIN_FLOOR_Y);
        rig.updateAnimation({
          dt,
          elapsed,
          behavior: 'staggered',
          speedRatio: 0,
          localMoveX: 0,
          localMoveZ: 0,
          aimPitch: 0,
          attackProgress: 0,
          attackVariant: 0,
          flinchTimer: state.flinchTimer,
          flinchDirX: state.flinchDirX,
          staggerTimer: state.staggerTimer,
          deadProgress: 0,
          weakpointExposed: true,
          weakpointBroken: state.weakpoint.broken,
          shieldActive: false,
          phase: 1,
          airborneHeight: 0,
        });
        return;
      }

      const dx = playerPos.x - spatial.x;
      const dy = playerPos.y + 1.15 - (spatial.y + 1.05);
      const dz = playerPos.z - spatial.z;
      const horizDist = Math.hypot(dx, dz);
      const vertDist = Math.abs(playerPos.y - spatial.y);

      const hasLos =
        horizDist <= cfg.detectRange &&
        hasEnemyLineOfSight(
          spatial.x,
          spatial.y + 1.15,
          spatial.z,
          playerPos.x,
          playerPos.y + 1.2,
          playerPos.z,
          world
        );

      if (hasLos || horizDist < 17.5 || state.hp < state.maxHp) {
        state.engaged = true;
      }

      const targetYaw = computeFacingYaw(spatial.x, spatial.z, playerPos.x, playerPos.z);
      const dirX = horizDist > 0.01 ? dx / horizDist : -Math.sin(spatial.yaw);
      const dirZ = horizDist > 0.01 ? dz / horizDist : -Math.cos(spatial.yaw);

      let desVx = 0;
      let desVz = 0;
      let attackProgress = 0;
      let airborneHeight = 0;
      let poseMode: StalkerPoseMode = 'prowl';

      if (!state.engaged) {
        state.behavior = 'patrol';
        if (patrolPoints.length > 0) {
          const wp = patrolPoints[ai.patrolIdx % patrolPoints.length];
          const pdx = wp.x - spatial.x;
          const pdz = wp.z - spatial.z;
          const pdist = Math.hypot(pdx, pdz);
          if (pdist < 0.9) {
            ai.patrolIdx = (ai.patrolIdx + 1) % patrolPoints.length;
          } else {
            desVx = (pdx / pdist) * cfg.moveSpeed * 0.58;
            desVz = (pdz / pdist) * cfg.moveSpeed * 0.58;
            spatial.yaw = rotateYawTowards(
              spatial.yaw,
              computeFacingYaw(spatial.x, spatial.z, wp.x, wp.z),
              5.4,
              dt
            );
          }
        }
      } else if (ai.phase === 'patrol' || ai.phase === 'prowl') {
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 8.2, dt);
        const action = selectStalkerAction({
          horizDist,
          vertDist,
          hasLos,
          hasAttackToken: ctx.hasAttackToken,
          pounceCooldown: ai.pounceCooldown,
          clawCooldown: ai.clawCooldown,
          spineCooldown: ai.spineCooldown,
          sidestepCooldown: ai.sidestepCooldown,
          roll: Math.random(),
        });

        if (action === 'rend_claw_flurry') {
          ai.phase = 'slash1_windup';
          ai.timer = 0.28;
          ai.maxTimer = 0.28;
          ai.hitDone = false;
          callbacks.onTelegraphAudio('melee');
          rig.getJawWorldPos(_jaw);
          callbacks.spawnPerilGlint(_jaw, 0x84cc16);
        } else if (action === 'tier_pounce_leap') {
          ai.phase = 'pounce_crouch';
          ai.timer = 0.42;
          ai.maxTimer = 0.42;
          ai.hitDone = false;
          callbacks.onTelegraphAudio('dash');
          rig.getWeakpointWorldPos(_jaw);
          callbacks.spawnPerilGlint(_jaw, 0xa3e635);
          ctx.exposeWeakpoint(1.2);
        } else if (action === 'acid_spine_volley') {
          ai.phase = 'spine_windup';
          ai.timer = 0.48;
          ai.maxTimer = 0.48;
          ai.hitDone = false;
          callbacks.onTelegraphAudio('mortar');
          rig.getJawWorldPos(_jaw);
          callbacks.spawnPerilGlint(_jaw, 0x22c55e);
        } else if (action === 'evasive_sidestep') {
          ai.phase = 'sidestep';
          ai.timer = 0.72;
          ai.maxTimer = 0.72;
          ai.strafeSign = -ai.strafeSign;
          ai.sidestepCooldown = 3.2 + Math.random() * 1.4;
        } else {
          state.behavior = 'chase';
          const spd = horizDist > 8.0 ? cfg.sprintSpeed : cfg.moveSpeed;
          desVx = dirX * spd + ctx.separation.x * 2.5;
          desVz = dirZ * spd + ctx.separation.y * 2.5;
        }
      } else if (ai.phase === 'sidestep') {
        state.behavior = 'strafe';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 9.0, dt);
        ai.timer -= dt;
        desVx = (-dirZ * ai.strafeSign * 0.85 + dirX * 0.45) * cfg.sprintSpeed;
        desVz = (dirX * ai.strafeSign * 0.85 + dirZ * 0.45) * cfg.sprintSpeed;
        if (ai.timer <= 0) ai.phase = 'prowl';
      } else if (ai.phase === 'pounce_crouch') {
        state.behavior = 'windup';
        poseMode = 'crouch';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 9.5, dt);
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        if (ai.timer <= 0) {
          const leap = solveStalkerPounce(dx, dz, 0.56);
          ai.leapVx = leap.vx;
          ai.leapVz = leap.vz;
          ai.leapPeak = leap.peakHeight;
          ai.phase = 'pounce_air';
          ai.timer = 0.56;
          ai.maxTimer = 0.56;
          rig.getWeakpointWorldPos(_origin);
          callbacks.spawnBoosterBurst(_origin, _dir.set(-dirX, 0.35, -dirZ).normalize(), 0x84cc16, 8);
        }
      } else if (ai.phase === 'pounce_air') {
        state.behavior = 'attack';
        poseMode = 'pounce';
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        airborneHeight = Math.sin(attackProgress * Math.PI) * ai.leapPeak;
        desVx = ai.leapVx;
        desVz = ai.leapVz;
        if (!ai.hitDone && (horizDist <= 2.85 || attackProgress >= 0.82)) {
          ai.hitDone = true;
          _origin.set(spatial.x, spatial.y + 1.0, spatial.z);
          callbacks.spawnBladeSlashArc(_origin, spatial.yaw, 0.35, 0.1, 2.7, 0x84cc16, true, 1);
          callbacks.onKatanaSlashAudio?.(true);
          if (horizDist <= 3.35 && vertDist <= 2.4) {
            callbacks.applyPlayerMeleeHit(24, _origin, 0.74);
          }
        }
        if (ai.timer <= 0) {
          ai.pounceCooldown = 4.2 + Math.random() * 1.6;
          ai.phase = 'recover';
          ai.timer = 0.46;
          ai.maxTimer = 0.46;
        }
      } else if (ai.phase === 'slash1_windup') {
        state.behavior = 'windup';
        poseMode = 'slash1';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 9.2, dt);
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        if (ai.timer <= 0) {
          ai.phase = 'slash1_hit';
          ai.timer = 0.24;
          ai.maxTimer = 0.24;
        }
      } else if (ai.phase === 'slash1_hit') {
        state.behavior = 'attack';
        poseMode = 'slash1';
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        desVx = dirX * 5.2;
        desVz = dirZ * 5.2;
        if (!ai.hitDone && attackProgress >= 0.35) {
          ai.hitDone = true;
          _origin.set(spatial.x, spatial.y + 1.0, spatial.z);
          callbacks.spawnBladeSlashArc(_origin, spatial.yaw, 0.42, 0.08, 2.4, 0x84cc16, false, 1);
          callbacks.onKatanaSlashAudio?.(false);
          if (horizDist <= 3.2 && vertDist <= 2.2) {
            callbacks.applyPlayerMeleeHit(16, _origin, 0.48);
          }
        }
        if (ai.timer <= 0) {
          if (horizDist <= 4.6) {
            ai.phase = 'slash2_windup';
            ai.timer = 0.2;
            ai.maxTimer = 0.2;
            ai.hitDone = false;
          } else {
            ai.clawCooldown = 1.4;
            ai.phase = 'recover';
            ai.timer = 0.4;
            ai.maxTimer = 0.4;
          }
        }
      } else if (ai.phase === 'slash2_windup') {
        state.behavior = 'windup';
        poseMode = 'slash2';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 9.5, dt);
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        if (ai.timer <= 0) {
          ai.phase = 'slash2_hit';
          ai.timer = 0.26;
          ai.maxTimer = 0.26;
        }
      } else if (ai.phase === 'slash2_hit') {
        state.behavior = 'attack';
        poseMode = 'slash2';
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        desVx = dirX * 6.0;
        desVz = dirZ * 6.0;
        if (!ai.hitDone && attackProgress >= 0.32) {
          ai.hitDone = true;
          _origin.set(spatial.x, spatial.y + 1.0, spatial.z);
          callbacks.spawnBladeSlashArc(_origin, spatial.yaw, -0.45, 0.1, 2.55, 0xa3e635, true, -1);
          callbacks.onKatanaSlashAudio?.(true);
          if (horizDist <= 3.35 && vertDist <= 2.2) {
            callbacks.applyPlayerMeleeHit(20, _origin, 0.65);
          }
        }
        if (ai.timer <= 0) {
          ai.clawCooldown = 1.7 + Math.random() * 0.6;
          ai.phase = 'recover';
          ai.timer = 0.48;
          ai.maxTimer = 0.48;
        }
      } else if (ai.phase === 'spine_windup') {
        state.behavior = 'windup';
        poseMode = 'spit';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 7.6, dt);
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        if (ai.timer <= 0) {
          ai.phase = 'spine_fire';
          ai.timer = 0.3;
          ai.maxTimer = 0.3;
        }
      } else if (ai.phase === 'spine_fire') {
        state.behavior = 'attack';
        poseMode = 'spit';
        ai.timer -= dt;
        attackProgress = 1 - Math.max(0, ai.timer / ai.maxTimer);
        if (!ai.hitDone && attackProgress >= 0.25) {
          ai.hitDone = true;
          rig.getJawWorldPos(_jaw);
          const pitch = Math.atan2(dy, Math.max(1, horizDist));
          const cosP = Math.cos(pitch);
          const sinP = Math.sin(pitch);
          const fan = computeSpineFanAngles();
          for (let i = 0; i < fan.length; i++) {
            const yawOff = spatial.yaw + fan[i];
            _dir.set(-Math.sin(yawOff) * cosP, sinP, -Math.cos(yawOff) * cosP).normalize();
            callbacks.spawnProjectile({
              origin: _jaw.clone(),
              direction: _dir.clone(),
              speed: 23.0,
              damage: 13,
              kind: 'plasma_bolt',
              color: 0x84cc16,
              radius: 0.16,
              staggerStrength: 0.32,
            });
          }
          callbacks.spawnMuzzleFlash(_jaw, _dir, 0xa3e635, false);
          callbacks.onFireAudio('shotgun');
        }
        if (ai.timer <= 0) {
          ai.spineCooldown = 4.0 + Math.random() * 1.5;
          ai.phase = 'recover';
          ai.timer = 0.44;
          ai.maxTimer = 0.44;
        }
      } else if (ai.phase === 'recover') {
        state.behavior = 'recover';
        spatial.yaw = rotateYawTowards(spatial.yaw, targetYaw, 4.2, dt);
        ai.timer -= dt;
        if (ai.timer <= 0) ai.phase = 'prowl';
      }

      rig.setPoseMode(poseMode);
      stepEnemyMovement(spatial, desVx, desVz, world, dt, F5_MIN_FLOOR_Y);
      const speed = Math.hypot(spatial.vx, spatial.vz);

      rig.updateAnimation({
        dt,
        elapsed,
        behavior: state.behavior,
        speedRatio: speed / cfg.moveSpeed,
        localMoveX: 0,
        localMoveZ: speed / cfg.moveSpeed,
        aimPitch: 0,
        attackProgress,
        attackVariant: 0,
        flinchTimer: state.flinchTimer,
        flinchDirX: state.flinchDirX,
        staggerTimer: 0,
        deadProgress: 0,
        weakpointExposed: state.weakpoint.exposed,
        weakpointBroken: state.weakpoint.broken,
        shieldActive: false,
        phase: 1,
        airborneHeight,
      });
    },
  };
}

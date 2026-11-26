export type StalkerAction =
  | 'prowl_chase'
  | 'evasive_sidestep'
  | 'rend_claw_flurry'
  | 'tier_pounce_leap'
  | 'acid_spine_volley';

export interface StalkerTacticsInput {
  horizDist: number;
  vertDist: number;
  hasLos: boolean;
  hasAttackToken: boolean;
  pounceCooldown: number;
  clawCooldown: number;
  spineCooldown: number;
  sidestepCooldown: number;
  roll: number;
}

export function selectStalkerAction(input: StalkerTacticsInput): StalkerAction {
  if (input.hasAttackToken && input.horizDist <= 3.1 && input.vertDist <= 2.3 && input.clawCooldown <= 0) {
    return 'rend_claw_flurry';
  }

  if (
    input.hasAttackToken &&
    input.hasLos &&
    input.horizDist >= 4.4 &&
    input.horizDist <= 13.5 &&
    input.pounceCooldown <= 0
  ) {
    return 'tier_pounce_leap';
  }

  if (
    input.hasAttackToken &&
    input.hasLos &&
    input.horizDist >= 6.5 &&
    input.horizDist <= 22.0 &&
    input.spineCooldown <= 0 &&
    input.roll < 0.65
  ) {
    return 'acid_spine_volley';
  }

  if (input.hasLos && input.horizDist >= 4.0 && input.horizDist <= 10.5 && input.sidestepCooldown <= 0 && input.roll < 0.4) {
    return 'evasive_sidestep';
  }

  return 'prowl_chase';
}

export function solveStalkerPounce(
  dx: number,
  dz: number,
  airTimeSec = 0.56
): { vx: number; vz: number; peakHeight: number } {
  const dist = Math.hypot(dx, dz);
  const clamped = Math.min(12.2, Math.max(4.0, dist * 0.96));
  const dirX = dist > 1e-4 ? dx / dist : 0;
  const dirZ = dist > 1e-4 ? dz / dist : -1;
  const spd = clamped / Math.max(0.25, airTimeSec);
  return {
    vx: dirX * spd,
    vz: dirZ * spd,
    peakHeight: Math.min(3.1, 1.45 + clamped * 0.14),
  };
}

export function computeSpineFanAngles(): readonly number[] {
  return [-0.17, 0, 0.17];
}

export type HopliteAction =
  | 'advance'
  | 'phalanx_brace_advance'
  | 'spear_lunge_thrust'
  | 'phalanx_sweep_combo'
  | 'plasma_javelin_throw';

export interface HopliteTacticsInput {
  horizDist: number;
  vertDist: number;
  hasLos: boolean;
  hasAttackToken: boolean;
  capacitorBroken: boolean;
  lungeCooldown: number;
  sweepCooldown: number;
  javelinCooldown: number;
  braceCooldown: number;
  damageBurstAccum: number;
  roll: number;
}

/**
 * Pure tactical decision selector for Plasma-Spear Hoplite (unit-testable, zero Three.js dependency).
 */
export function selectHopliteAction(input: HopliteTacticsInput): HopliteAction {
  if (!input.hasLos && input.horizDist > 7.5) {
    return 'advance';
  }

  // Reactive shield-brace advance when under sustained gunfire at mid-range
  if (
    !input.capacitorBroken &&
    input.braceCooldown <= 0 &&
    input.damageBurstAccum >= 30 &&
    input.horizDist >= 4.2 &&
    input.horizDist <= 18.0
  ) {
    return 'phalanx_brace_advance';
  }

  if (input.hasAttackToken && input.vertDist <= 2.4) {
    if (input.horizDist <= 3.6 && input.sweepCooldown <= 0) {
      return 'phalanx_sweep_combo';
    }
    if (input.horizDist >= 3.2 && input.horizDist <= 9.2 && input.lungeCooldown <= 0 && input.roll < 0.68) {
      return 'spear_lunge_thrust';
    }
  }

  if (
    input.hasAttackToken &&
    input.hasLos &&
    input.horizDist >= 6.8 &&
    input.horizDist <= 24.0 &&
    input.javelinCooldown <= 0
  ) {
    return 'plasma_javelin_throw';
  }

  return 'advance';
}

/**
 * Computes lateral strafe + lead javelin velocity vector offsets for Hoplite throws.
 */
export function computeJavelinSpreadAngles(count: 1 | 2): readonly number[] {
  if (count === 2) return [-0.075, 0.075];
  return [0];
}

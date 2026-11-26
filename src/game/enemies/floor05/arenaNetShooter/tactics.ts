export type NetShooterAction =
  | 'hold_aim'
  | 'strafe_reposition'
  | 'electric_snare_net'
  | 'shock_bola_mortar'
  | 'arc_rail_snipe';

export interface NetShooterTacticsInput {
  horizDist: number;
  hasLos: boolean;
  hasAttackToken: boolean;
  netCooldown: number;
  mortarCooldown: number;
  snipeCooldown: number;
  strafeCooldown: number;
  roll: number;
}

export function selectNetShooterAction(input: NetShooterTacticsInput): NetShooterAction {
  if (input.hasAttackToken && input.hasLos) {
    if (input.horizDist <= 18.5 && input.netCooldown <= 0 && input.roll < 0.58) {
      return 'electric_snare_net';
    }
    if (input.horizDist >= 7.0 && input.horizDist <= 28.0 && input.mortarCooldown <= 0 && input.roll < 0.72) {
      return 'shock_bola_mortar';
    }
    if (input.horizDist >= 10.0 && input.horizDist <= 32.0 && input.snipeCooldown <= 0) {
      return 'arc_rail_snipe';
    }
    if (input.netCooldown <= 0) {
      return 'electric_snare_net';
    }
  }

  if (input.strafeCooldown <= 0 && (input.horizDist < 7.5 || !input.hasLos)) {
    return 'strafe_reposition';
  }

  return 'hold_aim';
}

/**
 * Horizontal fan angles for the 4-bolt Retiarius Electric Snare-Net volley.
 */
export function computeSnareNetSpreadAngles(): readonly number[] {
  return [-0.15, -0.05, 0.05, 0.15];
}

/**
 * Solves a clean lobbed arc velocity vector for the Shock-Bola Mortar canister.
 */
export function solveShockBolaArc(
  originX: number,
  originY: number,
  originZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  gravity = 16.0,
  flightTime = 1.05
): { vx: number; vy: number; vz: number } {
  const t = Math.max(0.45, flightTime);
  return {
    vx: (targetX - originX) / t,
    vy: (targetY - originY + 0.5 * gravity * t * t) / t,
    vz: (targetZ - originZ) / t,
  };
}

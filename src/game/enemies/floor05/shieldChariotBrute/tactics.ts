export type BruteAction =
  | 'advance'
  | 'ram_shield_bash'
  | 'seismic_prow_slam'
  | 'chariot_bull_rush'
  | 'flak_scatter_barrage';

export interface BruteTacticsInput {
  horizDist: number;
  vertDist: number;
  hasLos: boolean;
  hasAttackToken: boolean;
  shieldActive: boolean;
  rushCooldown: number;
  slamCooldown: number;
  flakCooldown: number;
  bashCooldown: number;
  roll: number;
}

export function selectBruteAction(input: BruteTacticsInput): BruteAction {
  if (input.hasAttackToken && input.vertDist <= 2.4) {
    if (input.horizDist <= 3.6 && input.bashCooldown <= 0) {
      return 'ram_shield_bash';
    }
    if (input.horizDist <= 6.2 && input.slamCooldown <= 0 && input.roll < 0.65) {
      return 'seismic_prow_slam';
    }
    if (
      input.hasLos &&
      input.horizDist >= 5.2 &&
      input.horizDist <= 16.5 &&
      input.rushCooldown <= 0
    ) {
      return 'chariot_bull_rush';
    }
  }

  if (
    input.hasAttackToken &&
    input.hasLos &&
    input.horizDist >= 6.5 &&
    input.horizDist <= 22.0 &&
    input.flakCooldown <= 0
  ) {
    return 'flak_scatter_barrage';
  }

  return 'advance';
}

export function computeFlakScatterOffsets(): ReadonlyArray<{ yaw: number; pitch: number }> {
  return [
    { yaw: -0.14, pitch: 0.02 },
    { yaw: -0.07, pitch: -0.03 },
    { yaw: 0, pitch: 0.01 },
    { yaw: 0.07, pitch: -0.03 },
    { yaw: 0.14, pitch: 0.02 },
  ];
}

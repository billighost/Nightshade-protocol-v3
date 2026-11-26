export { LEAPING_CARAPACE_STALKER_CONFIG } from './config';
export {
  selectStalkerAction,
  solveStalkerPounce,
  computeSpineFanAngles,
  type StalkerAction,
  type StalkerTacticsInput,
} from './tactics';
export { createStalkerTextures, type StalkerTextureSuite } from './textures';
export {
  buildLeapingCarapaceStalkerRig,
  type StalkerPoseMode,
  type LeapingCarapaceStalkerRigHandle,
} from './mesh';
export { createLeapingCarapaceStalkerBrain } from './ai';

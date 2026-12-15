// Shared game constants for Big Rig Wrecker: canvas size, road
// geometry, lane centers, and the vehicle-upgrade checkpoint milestones.
export const W = 800;
export const H = 450;
export const ROAD_LEFT = 200;
export const ROAD_RIGHT = 600;
export const ROAD_W = ROAD_RIGHT - ROAD_LEFT;
export const LANES = [250, 333, 417, 500, 550];

// Checkpoint system - vehicle upgrade milestones
export const CHECKPOINTS = [
  { distance: 5000, vehicle: 'truck', label: 'SEMI TRUCK', size: [92, 46], trailer: 'trailer' },
  { distance: 15000, vehicle: 'big_rig', label: 'BIG RIG', size: [110, 55], trailer: 'trailer_large' },
  { distance: 30000, vehicle: 'road_train', label: 'ROAD TRAIN', size: [130, 65], trailer: 'trailer_roadtrain' },
  { distance: 50000, vehicle: 'juggernaut', label: 'JUGGERNAUT', size: [150, 75], trailer: 'trailer_massive' },
];

// Starting vehicle (before any upgrades)
export const STARTING_VEHICLE = {
  vehicle: 'pickup',
  label: 'PICKUP TRUCK',
  size: [65, 35],
  trailer: null
};

// Emberfall Vale — shared tuning numbers and palette.
// One place for every magic number so the other files stay readable.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 2600;
export const WORLD_H = 1900;

export const DAY_LENGTH = 100; // seconds for one full day/night cycle
export const NIGHT_START = 0.58; // fraction of the day when dusk begins
export const NIGHT_END = 0.96; // fraction when dawn breaks

export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 20;
export const GATHER_RANGE = 150;
export const GATHER_TIME = 0.55; // seconds of holding the mouse on a node

export const WOLF_SPEED = 132;
export const WOLF_BITE_RANGE = 34;
export const WOLF_BITE_DAMAGE = 9;
export const WOLF_BITE_COOLDOWN = 1.1;
export const FIRE_REPEL_RADIUS = 190;
export const TORCH_REPEL_RADIUS = 130;

export const HUNGER_DRAIN = 0.55; // points per second in daylight
export const HUNGER_DRAIN_NIGHT = 0.95;
export const STARVE_DAMAGE = 2.2; // health per second while hunger is empty
export const BERRY_FOOD = 26;
export const BERRY_HEAL = 6;
export const FIRE_HEAL = 1.6; // health per second while warm by a fire

export const COST = {
  torch: { wood: 2, fibre: 1 },
  campfire: { wood: 5, stone: 3 },
  wall: { wood: 4 },
};

export const PALETTE = {
  grassLight: '#7fae56',
  grassDark: '#5d8f43',
  grassNight: '#2c4a33',
  dirt: '#8a6b48',
  dirtDark: '#6e5439',
  pine: '#2f6b3a',
  pineDark: '#245430',
  trunk: '#6b4a2c',
  rock: '#8d8d94',
  rockDark: '#6f6f77',
  berry: '#c73e5e',
  berryLeaf: '#3f7d3a',
  fibre: '#c9b458',
  water: '#4f8fb5',
  waterDark: '#3a6f92',
  fireCore: '#ffd76a',
  fireMid: '#ff8c2e',
  fireEdge: '#e5482e',
  hudBg: 'rgba(20, 26, 18, 0.78)',
  hudLine: '#d8c690',
  text: '#f4ead2',
  textDim: '#c9bd9a',
  danger: '#ff6b57',
  good: '#9ed67a',
};

export const NIGHTS_TO_WIN = 3;

export const START_INVENTORY = { wood: 0, stone: 0, berry: 2, fibre: 0 };

export const HELP_LINES = [
  'WASD / arrows — move    Mouse — gather, chop, scare wolves',
  'E — eat a berry    T — craft a torch (2 wood + 1 fibre)',
  'C — build a campfire (5 wood + 3 stone)    B — build a fence (4 wood)',
  'K — recipes    P — pause    M — sound on/off    R — restart',
  'Wolves hunt at night. Firelight keeps them back. Survive 3 nights.',
];

// Emberfall Vale — deterministic screenshot presets.
// ?shot=day|night|build|craft&seed=N freezes one readable moment so the
// cover and the other screenshots reproduce exactly.

import { VIEW_W, VIEW_H } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createCreatures } from './creatures.js';
import { hashSeed } from './random.js';

function placeWolvesNear(state, count, dist) {
  const { player, creatures } = state;
  creatures.wolves = [];
  for (let i = 0; i < count; i++) {
    // Spread the wolves by the seed so each seed stages them differently.
    const a = -0.6 + i * 0.7 + (state.world.seed % 7) * 0.05;
    creatures.wolves.push({
      x: player.x + Math.cos(a) * dist,
      y: player.y + Math.sin(a) * dist - 40,
      hp: 3, biteTimer: 0, state: 'hunt', fear: 0, howled: true,
      speed: 132, gone: false,
    });
  }
}

function give(state, items) {
  for (const [kind, n] of Object.entries(items)) state.player.inventory[kind] = n;
}

export function applyShot(state, name, seed) {
  const { world, player, creatures } = state;
  world.rainLevel = 0;
  world.rainTarget = 0;
  world.campfires = [];
  world.walls = [];
  creatures.wolves = [];
  player.torch = false;
  player.gatherTarget = null;
  player.gatherProgress = 0;
  player.alive = true;
  player.won = false;
  state.phase = 'play';
  state.showRecipes = false;
  state.message = '';
  state.messageTimer = 0;

  if (name === 'night') {
    world.time = 0.78;
    world.day = 1;
    world.rainLevel = 0.7;
    world.rainTarget = 1;
    player.x = 1300;
    player.y = 950;
    player.health = 82;
    player.hunger = 61;
    player.torch = true;
    player.torchFuel = 44;
    player.nightsSurvived = 1;
    player.wolvesRepelled = 2;
    give(state, { wood: 6, stone: 4, berry: 3, fibre: 2 });
    world.campfires.push({ x: player.x + 120, y: player.y + 60, flicker: 2 });
    world.walls.push({ x: player.x - 190, y: player.y + 30, facing: -1 });
    world.walls.push({ x: player.x - 190, y: player.y + 90, facing: -1 });
    placeWolvesNear(state, 3, 260);
    state.message = 'Night falls — the fire holds the wolves back.';
    state.messageTimer = 99;
    return true;
  }

  if (name === 'build') {
    world.time = 0.52; // golden dusk
    world.day = 1;
    player.health = 94;
    player.hunger = 74;
    give(state, { wood: 9, stone: 5, berry: 4, fibre: 3 });
    // Set the ranger's spot first, then build around them so the
    // campfire and fences stay inside the camera frame.
    const tree = world.trees[0];
    player.x = tree.x - 120;
    player.y = tree.y + 60;
    world.campfires.push({ x: player.x + 170, y: player.y + 80, flicker: 4 });
    world.walls.push({ x: player.x - 170, y: player.y - 30, facing: -1 });
    world.walls.push({ x: player.x - 170, y: player.y + 30, facing: -1 });
    player.gatherTarget = tree;
    player.gatherProgress = 0.6;
    placeWolvesNear(state, 1, 560);
    state.message = 'Chop wood, raise a fire before dark.';
    state.messageTimer = 99;
    return true;
  }

  if (name === 'craft') {
    world.time = 0.3;
    world.day = 2;
    player.x = 1300;
    player.y = 950;
    player.health = 100;
    player.hunger = 88;
    player.nightsSurvived = 1;
    player.wolvesRepelled = 3;
    player.gathered = 21;
    give(state, { wood: 12, stone: 8, berry: 5, fibre: 4 });
    world.campfires.push({ x: player.x + 170, y: player.y + 80, flicker: 1 });
    state.showRecipes = true;
    state.message = 'Gather first, then craft — every recipe answers a danger.';
    state.messageTimer = 99;
    return true;
  }

  // Default: 'day' — the cover.
  world.time = 0.3;
  world.day = 1;
  player.x = 1300;
  player.y = 950;
  player.health = 100;
  player.hunger = 92;
  player.gathered = 7;
  give(state, { wood: 4, stone: 2, berry: 3, fibre: 1 });
  const tree = world.trees[0];
  player.x = tree.x - 130;
  player.y = tree.y + 70;
  player.gatherTarget = tree;
  player.gatherProgress = 0.45;
  placeWolvesNear(state, 1, 430);
  state.message = 'Gather wood and berries — night is coming.';
  state.messageTimer = 99;
  return true;
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || '1') || 1;
  return { shot, seed: hashSeed(`emberfall-${seed}`) };
}

export function createStateForShot(shot, seed) {
  const world = createWorld(seed);
  const player = createPlayer();
  const creatures = createCreatures(seed);
  const state = {
    world, player, creatures,
    phase: 'play',
    camera: { x: 0, y: 0 },
    message: '', messageTimer: 0,
    showRecipes: false,
    shotMode: true,
  };
  applyShot(state, shot, seed);
  return state;
}

export { VIEW_W, VIEW_H };

// Emberfall Vale — crafting and building: recipes, costs, placement.
// Gathering leads to crafting, and crafting answers the night:
// a torch buys light, a campfire buys safety, a fence buys room.

import { COST } from './config.js';
import { hasCost, payCost } from './player.js';
import { distance } from './random.js';
import { pointInPond } from './world.js';

export const RECIPES = [
  {
    id: 'torch', key: 'T', name: 'Ember Torch',
    cost: COST.torch,
    text: '2 wood + 1 fibre — light that wolves will not cross, 60s of flame.',
  },
  {
    id: 'campfire', key: 'C', name: 'Campfire',
    cost: COST.campfire,
    text: '5 wood + 3 stone — warm light, heals you, holds wolves at bay.',
  },
  {
    id: 'wall', key: 'B', name: 'Branch Fence',
    cost: COST.wall,
    text: '4 wood — a fence post line that blocks wolves.',
  },
  {
    id: 'berry', key: 'E', name: 'Eat a Berry',
    cost: { berry: 1 },
    text: '1 berry — restores 26 hunger and 6 health.',
  },
];

export function canAfford(player, recipe) {
  return hasCost(player, recipe.cost);
}

export function craftTorch(player) {
  if (player.torch) return 'already';
  if (!payCost(player, COST.torch)) return 'poor';
  player.torch = true;
  player.torchFuel = 60;
  return 'ok';
}

export function buildCampfire(player, world) {
  if (!payCost(player, COST.campfire)) return 'poor';
  const spot = { x: player.x + 70 * player.facing, y: player.y + 30 };
  if (pointInPond(world, spot.x, spot.y)) {
    // Refund: a fire cannot be lit on the water.
    player.inventory.wood += COST.campfire.wood;
    player.inventory.stone += COST.campfire.stone;
    return 'blocked';
  }
  world.campfires.push({ x: spot.x, y: spot.y, flicker: Math.random() * 10 });
  player.built += 1;
  return 'ok';
}

export function buildWall(player, world) {
  if (!payCost(player, COST.wall)) return 'poor';
  const px = player.x + 64 * player.facing;
  const py = player.y;
  if (world.walls.some((w) => distance(w.x, w.y, px, py) < 40)) return 'blocked';
  world.walls.push({ x: px, y: py, facing: player.facing });
  player.built += 1;
  return 'ok';
}

// What a resource node gives up when it is worked.
export function yieldOf(node) {
  if (node.kind === 'tree') return { kind: 'wood', amount: 1, left: node.wood };
  if (node.kind === 'rock') return { kind: 'stone', amount: 1, left: node.stone };
  if (node.kind === 'bush') return { kind: 'berry', amount: 1, left: node.berries };
  if (node.kind === 'tuft') return { kind: 'fibre', amount: 1, left: node.fibre };
  return { kind: 'wood', amount: 0, left: 0 };
}

export function takeFrom(node) {
  if (node.kind === 'tree') node.wood = Math.max(0, node.wood - 1);
  if (node.kind === 'rock') node.stone = Math.max(0, node.stone - 1);
  if (node.kind === 'bush') node.berries = Math.max(0, node.berries - 1);
  if (node.kind === 'tuft') node.fibre = Math.max(0, node.fibre - 1);
}

export function nodeDepleted(node) {
  if (node.kind === 'tree') return node.wood <= 0;
  if (node.kind === 'rock') return node.stone <= 0;
  if (node.kind === 'bush') return node.berries <= 0;
  if (node.kind === 'tuft') return node.fibre <= 0;
  return true;
}

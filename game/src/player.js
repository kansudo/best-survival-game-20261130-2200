// Emberfall Vale — the survivor: movement, hunger, health, inventory.
// The player trades one resource for another: berries for hunger,
// wood and stone for fire, fire for safety.

import {
  PLAYER_SPEED, PLAYER_RADIUS, HUNGER_DRAIN, HUNGER_DRAIN_NIGHT,
  STARVE_DAMAGE, BERRY_FOOD, BERRY_HEAL, FIRE_HEAL, START_INVENTORY,
} from './config.js';
import { clamp, distance } from './random.js';
import { isNight, pointInPond, clampToWorld } from './world.js';

export function createPlayer() {
  return {
    x: 1300, y: 950,
    vx: 0, vy: 0,
    facing: 1, // 1 right, -1 left
    moving: false,
    stepTimer: 0,
    health: 100, maxHealth: 100,
    hunger: 100, maxHunger: 100,
    inventory: { ...START_INVENTORY },
    torch: false,
    torchFuel: 0,
    gatherTarget: null,
    gatherProgress: 0,
    hurtFlash: 0,
    eatFlash: 0,
    nightsSurvived: 0,
    wolvesRepelled: 0,
    gathered: 0,
    built: 0,
    alive: true,
    won: false,
  };
}

export function movePlayer(player, input, dt, world) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  const len = Math.hypot(dx, dy);
  player.moving = len > 0;
  if (len > 0) {
    dx /= len;
    dy /= len;
    if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
    const nx = player.x + dx * PLAYER_SPEED * dt;
    const ny = player.y + dy * PLAYER_SPEED * dt;
    const clamped = clampToWorld(nx, ny);
    if (!pointInPond(world, clamped.x, clamped.y)) {
      player.x = clamped.x;
      player.y = clamped.y;
    } else {
      // Slide along the pond edge instead of stopping dead.
      const cx = clampToWorld(nx, player.y);
      const cy = clampToWorld(player.x, ny);
      if (!pointInPond(world, cx.x, cx.y)) player.x = cx.x;
      else if (!pointInPond(world, cy.x, cy.y)) player.y = cy.y;
    }
    player.stepTimer -= dt;
  }
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.eatFlash > 0) player.eatFlash -= dt;
}

// Hunger falls faster at night; an empty belly eats health.
export function updateNeeds(player, world, dt) {
  if (!player.alive) return;
  const drain = isNight(world) ? HUNGER_DRAIN_NIGHT : HUNGER_DRAIN;
  player.hunger = clamp(player.hunger - drain * dt, 0, player.maxHunger);
  if (player.hunger <= 0) {
    player.health = clamp(player.health - STARVE_DAMAGE * dt, 0, player.maxHealth);
  }
  const nearFire = world.campfires.some(
    (f) => distance(player.x, player.y, f.x, f.y) < 170,
  );
  if (nearFire && player.health < player.maxHealth) {
    player.health = clamp(player.health + FIRE_HEAL * dt, 0, player.maxHealth);
  } else if (player.hunger > 70 && player.health < player.maxHealth && player.hunger > 0) {
    // A well-fed ranger slowly recovers away from the fire too.
    player.health = clamp(player.health + FIRE_HEAL * 0.25 * dt, 0, player.maxHealth);
  }
  if (player.torch) {
    player.torchFuel -= dt;
    if (player.torchFuel <= 0) player.torch = false;
  }
  if (player.health <= 0) player.alive = false;
}

export function eatBerry(player) {
  if (!player.alive) return false;
  if (player.inventory.berry <= 0) return false;
  if (player.hunger >= player.maxHunger && player.health >= player.maxHealth) return false;
  player.inventory.berry -= 1;
  player.hunger = clamp(player.hunger + BERRY_FOOD, 0, player.maxHunger);
  player.health = clamp(player.health + BERRY_HEAL, 0, player.maxHealth);
  player.eatFlash = 0.6;
  return true;
}

export function addItem(player, kind, amount) {
  player.inventory[kind] = (player.inventory[kind] || 0) + amount;
  player.gathered += amount;
}

export function hasCost(player, cost) {
  return Object.entries(cost).every(([kind, n]) => (player.inventory[kind] || 0) >= n);
}

export function payCost(player, cost) {
  if (!hasCost(player, cost)) return false;
  for (const [kind, n] of Object.entries(cost)) player.inventory[kind] -= n;
  return true;
}

export function hurtPlayer(player, damage) {
  if (!player.alive) return;
  player.health = clamp(player.health - damage, 0, player.maxHealth);
  player.hurtFlash = 0.45;
  if (player.health <= 0) player.alive = false;
}

export function playerRadius() {
  return PLAYER_RADIUS;
}

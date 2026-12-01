// Emberfall Vale — the world: terrain, resource nodes, weather, time of day.
// The world is a fixed meadow with a pond, pine woods, rocks and berry
// bushes, grown once from a seed so every playthrough starts alike.

import { WORLD_W, WORLD_H, DAY_LENGTH, NIGHT_START, NIGHT_END } from './config.js';
import { makeRng, range, intRange, clamp } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    time: 0.12, // fraction of the day; 0 is dawn, 0.5 is noon
    day: 1,
    trees: [],
    rocks: [],
    bushes: [],
    tufts: [],
    flowers: [],
    pond: { x: WORLD_W * 0.72, y: WORLD_H * 0.68, rx: 260, ry: 150 },
    campfires: [],
    walls: [],
    rain: [],
    clouds: [],
    rainLevel: 0,
    rainTarget: 0,
    rainTimer: 14,
  };

  const clearOf = (x, y, margin) => {
    const dx = x - world.pond.x;
    const dy = y - world.pond.y;
    const inPond = (dx * dx) / ((world.pond.rx + margin) ** 2) + (dy * dy) / ((world.pond.ry + margin) ** 2) < 1;
    if (inPond) return false;
    const cx = WORLD_W / 2;
    const cy = WORLD_H / 2;
    return Math.hypot(x - cx, y - cy) > 130 + margin;
  };

  const scatter = (count, margin, make) => {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < count * 40) {
      guard++;
      const x = range(rng, 70, WORLD_W - 70);
      const y = range(rng, 70, WORLD_H - 70);
      if (!clearOf(x, y, margin)) continue;
      if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < 64)) continue;
      const node = make(x, y);
      placed.push(node);
    }
    return placed;
  };

  world.trees = scatter(46, 30, (x, y) => ({
    kind: 'tree', x, y, wood: 3, maxWood: 3,
    size: range(rng, 0.85, 1.25), sway: range(rng, 0, Math.PI * 2),
  }));
  world.rocks = scatter(20, 20, (x, y) => ({
    kind: 'rock', x, y, stone: 3, maxStone: 3,
    size: range(rng, 0.8, 1.3), tone: range(rng, 0, 1),
  }));
  world.bushes = scatter(16, 20, (x, y) => ({
    kind: 'bush', x, y, berries: 3, maxBerries: 3,
    size: range(rng, 0.9, 1.2),
  }));
  world.tufts = scatter(26, 10, (x, y) => ({
    kind: 'tuft', x, y, fibre: 2, maxFibre: 2,
    size: range(rng, 0.8, 1.2),
  }));
  world.flowers = scatter(60, 6, (x, y) => ({
    x, y, hue: intRange(rng, 0, 3), size: range(rng, 0.7, 1.1),
  }));
  for (let i = 0; i < 7; i++) {
    world.clouds.push({
      x: range(rng, 0, WORLD_W), y: range(rng, 40, 500),
      w: range(rng, 180, 340), speed: range(rng, 6, 14),
    });
  }
  for (let i = 0; i < 90; i++) {
    world.rain.push({ x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H), speed: range(rng, 420, 620) });
  }
  return world;
}

// Advance the clock, drift the clouds, and roll the weather.
export function updateWorld(world, dt) {
  const before = world.time;
  world.time += dt / DAY_LENGTH;
  if (world.time >= 1) {
    world.time -= 1;
    world.day += 1;
  }
  for (const cloud of world.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x - cloud.w > WORLD_W) cloud.x = -cloud.w;
  }
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    world.rainTimer = range(Math.random, 12, 26);
    world.rainTarget = Math.random() < 0.45 ? 1 : 0;
  }
  world.rainLevel += (world.rainTarget - world.rainLevel) * Math.min(1, dt * 0.25);
  for (const drop of world.rain) {
    drop.y += drop.speed * dt * (0.4 + world.rainLevel);
    drop.x -= drop.speed * 0.18 * dt * world.rainLevel;
    if (drop.y > WORLD_H) {
      drop.y = -20;
      drop.x = Math.random() * WORLD_W;
    }
  }
}

export function isNight(world) {
  return world.time >= NIGHT_START && world.time < NIGHT_END;
}

// 0 at noon, 1 at deep night. Used for light, sky colour and wolf courage.
export function darkness(world) {
  const t = world.time;
  if (t < NIGHT_START) return 0;
  if (t < NIGHT_START + 0.07) return (t - NIGHT_START) / 0.07;
  if (t < NIGHT_END - 0.07) return 1;
  if (t < NIGHT_END) return 1 - (t - (NIGHT_END - 0.07)) / 0.07;
  return 0;
}

export function timeLabel(world) {
  const t = world.time;
  if (t < 0.08) return 'Dawn';
  if (t < NIGHT_START - 0.08) return 'Day';
  if (t < NIGHT_START) return 'Dusk';
  if (t < NIGHT_END - 0.08) return 'Night';
  return 'Dawn';
}

// A resource node slowly grows back, so the vale never runs dry.
export function regrowNodes(world, dt) {
  const tick = dt * 0.05;
  for (const tree of world.trees) tree.wood = Math.min(tree.maxWood, tree.wood + tick);
  for (const rock of world.rocks) rock.stone = Math.min(rock.maxStone, rock.stone + tick * 0.6);
  for (const bush of world.bushes) bush.berries = Math.min(bush.maxBerries, bush.berries + tick * 0.8);
  for (const tuft of world.tufts) tuft.fibre = Math.min(tuft.maxFibre, tuft.fibre + tick);
}

export function nodesNear(world, x, y, radius) {
  const out = [];
  const all = [...world.trees, ...world.rocks, ...world.bushes, ...world.tufts];
  for (const node of all) {
    if (Math.hypot(node.x - x, node.y - y) <= radius) out.push(node);
  }
  return out;
}

export function pointInPond(world, x, y) {
  const dx = x - world.pond.x;
  const dy = y - world.pond.y;
  return (dx * dx) / (world.pond.rx * world.pond.rx) + (dy * dy) / (world.pond.ry * world.pond.ry) < 1;
}

export function clampToWorld(x, y) {
  return {
    x: clamp(x, 40, WORLD_W - 40),
    y: clamp(y, 40, WORLD_H - 40),
  };
}

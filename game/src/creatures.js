// Emberfall Vale — the creatures: night wolves and daytime rabbits.
// Wolves hunt the survivor after dusk, but firelight and a lit torch
// drive them back. Rabbits are harmless and show the vale is alive.

import { WOLF_SPEED, WOLF_BITE_RANGE, WOLF_BITE_DAMAGE, WOLF_BITE_COOLDOWN, FIRE_REPEL_RADIUS, TORCH_REPEL_RADIUS } from './config.js';
import { makeRng, range, clamp, distance } from './random.js';
import { isNight } from './world.js';

export function createCreatures(seed) {
  const rng = makeRng(seed + 77);
  const creatures = { wolves: [], rabbits: [], nextWolfIn: 6, spawnTimer: 0 };
  for (let i = 0; i < 5; i++) {
    creatures.rabbits.push({
      x: range(rng, 300, 2300), y: range(rng, 300, 1600),
      hop: range(rng, 0, 2), dir: range(rng, 0, Math.PI * 2),
      speed: range(rng, 30, 55),
    });
  }
  return creatures;
}

function nearestFire(world, x, y) {
  let best = Infinity;
  for (const fire of world.campfires) {
    best = Math.min(best, distance(x, y, fire.x, fire.y));
  }
  return best;
}

function spawnWolf(creatures, player, world, rng) {
  const angle = rng() * Math.PI * 2;
  const dist = range(rng, 520, 700);
  const x = clamp(player.x + Math.cos(angle) * dist, 60, 2540);
  const y = clamp(player.y + Math.sin(angle) * dist, 60, 1840);
  creatures.wolves.push({
    x, y, hp: 3, biteTimer: 0, state: 'hunt', fear: 0,
    howled: false, speed: WOLF_SPEED * range(rng, 0.9, 1.15),
  });
}

export function updateCreatures(creatures, player, world, dt, rng, onEvent) {
  // Rabbits hop about by day and hide at night.
  for (const rabbit of creatures.rabbits) {
    rabbit.hop -= dt;
    if (rabbit.hop <= 0) {
      rabbit.hop = range(rng, 0.6, 2.2);
      rabbit.dir = range(rng, 0, Math.PI * 2);
    }
    if (!isNight(world)) {
      rabbit.x += Math.cos(rabbit.dir) * rabbit.speed * dt * 0.4;
      rabbit.y += Math.sin(rabbit.dir) * rabbit.speed * dt * 0.4;
      rabbit.x = clamp(rabbit.x, 60, 2540);
      rabbit.y = clamp(rabbit.y, 60, 1840);
    }
  }

  // Wolves only come out at night, a few at a time.
  if (isNight(world) && player.alive) {
    creatures.spawnTimer -= dt;
    const want = Math.min(2 + Math.floor(world.day / 1), 5);
    if (creatures.spawnTimer <= 0 && creatures.wolves.length < want) {
      creatures.spawnTimer = range(rng, 7, 13);
      spawnWolf(creatures, player, world, rng);
      onEvent('howl');
    }
  }

  for (const wolf of creatures.wolves) {
    wolf.biteTimer -= dt;
    const dPlayer = distance(wolf.x, wolf.y, player.x, player.y);
    const dFire = nearestFire(world, wolf.x, wolf.y);
    const torchNear = player.torch && dPlayer < TORCH_REPEL_RADIUS;
    if (dFire < FIRE_REPEL_RADIUS || torchNear) {
      wolf.state = 'flee';
      wolf.fear = Math.max(wolf.fear, 1.2);
    } else if (wolf.fear > 0) {
      wolf.fear -= dt;
      if (wolf.fear <= 0) wolf.state = 'hunt';
    }

    if (wolf.state === 'flee') {
      const away = Math.atan2(wolf.y - player.y, wolf.x - player.x);
      wolf.x += Math.cos(away) * wolf.speed * 1.25 * dt;
      wolf.y += Math.sin(away) * wolf.speed * 1.25 * dt;
      if (dPlayer > 700 || dFire > FIRE_REPEL_RADIUS + 260) {
        wolf.gone = true;
        if (player.alive) player.wolvesRepelled += 1;
      }
    } else if (player.alive) {
      const angle = Math.atan2(player.y - wolf.y, player.x - wolf.x);
      wolf.x += Math.cos(angle) * wolf.speed * dt;
      wolf.y += Math.sin(angle) * wolf.speed * dt;
      if (dPlayer < WOLF_BITE_RANGE && wolf.biteTimer <= 0) {
        wolf.biteTimer = WOLF_BITE_COOLDOWN;
        onEvent('bite', { damage: WOLF_BITE_DAMAGE });
      }
    }
    wolf.x = clamp(wolf.x, 40, 2560);
    wolf.y = clamp(wolf.y, 40, 1860);
  }
  creatures.wolves = creatures.wolves.filter((w) => !w.gone);
}

// A torch swipe or a click on a wolf scares it off at once.
export function scareWolf(creatures, x, y) {
  for (const wolf of creatures.wolves) {
    if (distance(wolf.x, wolf.y, x, y) < 90) {
      wolf.state = 'flee';
      wolf.fear = 2.0;
      return true;
    }
  }
  return false;
}

export function wolvesNearPlayer(creatures, player, radius) {
  return creatures.wolves.filter((w) => distance(w.x, w.y, player.x, player.y) < radius);
}

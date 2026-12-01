// Emberfall Vale — the game loop: input, gathering, nights, winning.
// A full loop in one file: it starts the world, steps it, and hands each
// frame to the renderer. Shot mode freezes a preset moment instead.

import { VIEW_W, VIEW_H, GATHER_RANGE, GATHER_TIME, NIGHTS_TO_WIN } from './config.js';
import { createWorld, updateWorld, regrowNodes, isNight, nodesNear } from './world.js';
import { createPlayer, movePlayer, updateNeeds, eatBerry, hurtPlayer } from './player.js';
import { createCreatures, updateCreatures, scareWolf } from './creatures.js';
import { craftTorch, buildCampfire, buildWall, yieldOf, takeFrom, nodeDepleted } from './craft.js';
import { createInput, consumePress, clearPresses } from './input.js';
import {
  createAudio, unlockAudio, playChop, playPickup, playEat, playCraft,
  playFire, playHowl, playBite, playHurt, playDeny, playDawn, playWin,
} from './audio.js';
import { render, cameraFor } from './render.js';
import { shotFromUrl, createStateForShot } from './shots.js';
import { makeRng } from './random.js';

const SEED = 20261130;

function freshState() {
  const world = createWorld(SEED);
  const player = createPlayer();
  const creatures = createCreatures(SEED);
  return {
    world, player, creatures,
    phase: 'title',
    camera: { x: 0, y: 0 },
    message: 'Welcome to Emberfall Vale.',
    messageTimer: 4,
    showRecipes: false,
    shotMode: false,
    wasNight: false,
    rng: makeRng(SEED + 5),
  };
}

function setMessage(state, text, seconds = 3) {
  state.message = text;
  state.messageTimer = seconds;
}

function worldPoint(state, input) {
  return { x: input.mouseX + state.camera.x, y: input.mouseY + state.camera.y };
}

function tryGather(state, input, audio, dt) {
  const { player, world } = state;
  if (!input.mouseDown) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return;
  }
  const point = worldPoint(state, input);
  if (!player.gatherTarget) {
    const near = nodesNear(world, point.x, point.y, 70)
      .filter((n) => Math.hypot(n.x - player.x, n.y - player.y) <= GATHER_RANGE);
    if (near.length > 0) {
      player.gatherTarget = near[0];
      player.gatherProgress = 0;
      if (near[0].kind === 'tree') playChop(audio);
    }
  }
  const target = player.gatherTarget;
  if (!target) return;
  if (Math.hypot(target.x - player.x, target.y - player.y) > GATHER_RANGE + 30 || nodeDepleted(target)) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return;
  }
  player.gatherProgress += dt / GATHER_TIME;
  if (player.gatherProgress >= 1) {
    const got = yieldOf(target);
    if (got.left > 0) {
      takeFrom(target);
      player.inventory[got.kind] = (player.inventory[got.kind] || 0) + got.amount;
      player.gathered += got.amount;
      playPickup(audio);
      const names = { wood: 'wood', stone: 'stone', berry: 'berries', fibre: 'fibre' };
      setMessage(state, `+1 ${names[got.kind]}`, 1.4);
    }
    player.gatherProgress = 0;
    if (nodeDepleted(target)) player.gatherTarget = null;
  }
}

function handleKeys(state, input, audio) {
  if (consumePress(input, 'Enter') || consumePress(input, 'Space')) {
    if (state.phase === 'title') {
      state.phase = 'play';
      unlockAudio(audio);
      setMessage(state, 'Gather wood and berries — night is coming.', 4);
      return;
    }
  }
  if (consumePress(input, 'KeyR')) {
    const fresh = freshState();
    Object.assign(state, fresh, { phase: 'play' });
    setMessage(state, 'A new dawn in Emberfall Vale.', 3);
    return;
  }
  if (state.phase !== 'play') return;
  if (consumePress(input, 'KeyP')) {
    state.phase = 'paused';
    return;
  }
  if (consumePress(input, 'KeyM')) {
    audio.enabled = !audio.enabled;
    setMessage(state, audio.enabled ? 'Sound on.' : 'Sound off.', 1.5);
    return;
  }
  if (consumePress(input, 'KeyK')) {
    state.showRecipes = !state.showRecipes;
    return;
  }
  if (state.showRecipes) return;
  if (consumePress(input, 'KeyE')) {
    if (eatBerry(state.player)) playEat(audio);
    else {
      playDeny(audio);
      setMessage(state, 'No berries — or nothing to heal.', 2);
    }
    return;
  }
  if (consumePress(input, 'KeyT')) {
    const result = craftTorch(state.player);
    if (result === 'ok') {
      playCraft(audio);
      setMessage(state, 'Ember Torch crafted — wolves keep their distance.', 3);
    } else if (result === 'already') {
      setMessage(state, 'Your torch is already lit.', 2);
    } else {
      playDeny(audio);
      setMessage(state, 'Need 2 wood + 1 fibre for a torch.', 2.5);
    }
    return;
  }
  if (consumePress(input, 'KeyC')) {
    const result = buildCampfire(state.player, state.world);
    if (result === 'ok') {
      playFire(audio);
      setMessage(state, 'Campfire built — warmth, light and safety.', 3);
    } else {
      playDeny(audio);
      setMessage(state, 'Need 5 wood + 3 stone for a campfire.', 2.5);
    }
    return;
  }
  if (consumePress(input, 'KeyB')) {
    const result = buildWall(state.player, state.world);
    if (result === 'ok') {
      playCraft(audio);
      setMessage(state, 'Branch fence raised.', 2.5);
    } else if (result === 'blocked') {
      setMessage(state, 'Too close to the last fence.', 2);
    } else {
      playDeny(audio);
      setMessage(state, 'Need 4 wood for a fence.', 2.5);
    }
  }
}

function handleMouse(state, input, audio) {
  if (!input.mouseClicked) return;
  input.mouseClicked = false;
  if (state.phase === 'title') {
    state.phase = 'play';
    unlockAudio(audio);
    return;
  }
  if (state.phase !== 'play') return;
  const point = worldPoint(state, input);
  const scared = scareWolf(state.creatures, point.x, point.y);
  if (scared) {
    playHowl(audio);
    setMessage(state, 'The wolf backs off!', 2);
  }
}

function step(state, input, audio, dt) {
  const { player, world, creatures } = state;
  handleKeys(state, input, audio);
  handleMouse(state, input, audio);
  // Keys pressed on the title or pause screens must not leak into play.
  clearPresses(input);
  if (state.phase === 'paused') return;
  if (state.phase !== 'play') return;

  const nightBefore = isNight(world);
  updateWorld(world, dt);
  regrowNodes(world, dt);
  movePlayer(player, input, dt, world);
  updateNeeds(player, world, dt);
  updateCreatures(creatures, player, world, dt, state.rng, (event, data) => {
    if (event === 'howl') playHowl(audio);
    if (event === 'bite') {
      hurtPlayer(player, data.damage);
      playBite(audio);
      playHurt(audio);
      setMessage(state, 'A wolf bites you!', 1.6);
    }
  });
  tryGather(state, input, audio, dt);

  // Dawn after a night counts as a survived night.
  if (nightBefore && !isNight(world)) {
    player.nightsSurvived += 1;
    playDawn(audio);
    setMessage(state, `Dawn of day ${world.day} — you survived the night!`, 4);
    if (player.nightsSurvived >= NIGHTS_TO_WIN) {
      player.won = true;
      state.phase = 'won';
      playWin(audio);
    }
  }
  if (!player.alive && state.phase === 'play') {
    state.phase = 'over';
    playHurt(audio);
  }
  if (state.messageTimer > 0) state.messageTimer -= dt;
  state.camera = cameraFor(player);
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();
  const shot = shotFromUrl();

  let state;
  if (shot) {
    state = createStateForShot(shot.shot, shot.seed);
    state.camera = cameraFor(state.player);
  } else {
    state = freshState();
    state.camera = cameraFor(state.player);
  }
  window.__game = state;
  window.__input = input;
  window.__shotReady = false;

  let last = performance.now();
  let elapsed = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state.shotMode || shot) {
      // Frozen preset: render the same moment every frame.
      elapsed += 0.016;
      render(ctx, state, elapsed);
      window.__shotReady = true;
    } else {
      elapsed += dt;
      step(state, input, audio, dt);
      render(ctx, state, elapsed);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);

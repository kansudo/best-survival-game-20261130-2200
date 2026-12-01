// Emberfall Vale — rendering: the whole look of the game.
// Canvas-drawn art only: grass, pines, pond, firelight, wolves, and a HUD
// painted in the same colours as the world, so a screenshot reads at once.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, HELP_LINES } from './config.js';
import { darkness, timeLabel, isNight, pointInPond } from './world.js';
import { RECIPES, canAfford } from './craft.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, empty) {
  ctx.fillStyle = empty;
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0.02) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * Math.min(1, frac), h - 4, 4);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 5);
  ctx.stroke();
}

function drawGround(ctx, world, cam) {
  const dark = darkness(world);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, dark > 0.5 ? '#3d5c39' : PALETTE.grassLight);
  g.addColorStop(1, dark > 0.5 ? '#2c4a33' : PALETTE.grassDark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mown patches and dirt clearings break up the green.
  ctx.save();
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 26; i++) {
    const px = ((i * 397) % WORLD_W) - cam.x;
    const py = ((i * 251) % WORLD_H) - cam.y;
    ctx.fillStyle = i % 2 ? '#6a9a4e' : '#8a7a52';
    ctx.beginPath();
    ctx.ellipse(px, py, 90 + (i % 5) * 22, 46 + (i % 3) * 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The pond, ringed with sand.
  const pond = world.pond;
  ctx.fillStyle = '#cbb37e';
  ctx.beginPath();
  ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx + 14, pond.ry + 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark > 0.5 ? PALETTE.waterDark : PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx - 40, pond.ry - 26, 0, 0.4, 2.2);
  ctx.stroke();
  // Flowers.
  for (const f of world.flowers) {
    const sx = f.x - cam.x;
    const sy = f.y - cam.y;
    if (sx < -20 || sx > VIEW_W + 20 || sy < -20 || sy > VIEW_H + 20) continue;
    const cols = ['#e86a8a', '#f2d06b', '#ffffff', '#b07fe8'];
    ctx.fillStyle = cols[f.hue];
    ctx.beginPath();
    ctx.arc(sx, sy, 3.4 * f.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNode(ctx, node, cam, world) {
  const sx = node.x - cam.x;
  const sy = node.y - cam.y;
  if (sx < -90 || sx > VIEW_W + 90 || sy < -120 || sy > VIEW_H + 90) return;
  if (node.kind === 'tree') {
    const sway = Math.sin(world.time * 40 + node.sway) * 2;
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(sx - 5, sy - 6, 10, 26);
    ctx.fillStyle = PALETTE.pine;
    ctx.beginPath();
    ctx.moveTo(sx + sway - 30 * node.size, sy - 2);
    ctx.lineTo(sx + sway, sy - 78 * node.size);
    ctx.lineTo(sx + sway + 30 * node.size, sy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.pineDark;
    ctx.beginPath();
    ctx.moveTo(sx + sway - 20 * node.size, sy - 18);
    ctx.lineTo(sx + sway, sy - 62 * node.size);
    ctx.lineTo(sx + sway + 20 * node.size, sy - 18);
    ctx.closePath();
    ctx.fill();
    if (node.wood <= 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(sx, sy - 40, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (node.kind === 'rock') {
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 30 * node.size, 20 * node.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.ellipse(sx - 3, sy - 4, 24 * node.size, 16 * node.size, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx - 10, sy - 10, 8, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'bush') {
    ctx.fillStyle = PALETTE.berryLeaf;
    ctx.beginPath();
    ctx.arc(sx - 12, sy, 16, 0, Math.PI * 2);
    ctx.arc(sx + 12, sy, 16, 0, Math.PI * 2);
    ctx.arc(sx, sy - 10, 18, 0, Math.PI * 2);
    ctx.fill();
    if (node.berries > 0) {
      ctx.fillStyle = PALETTE.berry;
      for (let i = 0; i < Math.ceil(node.berries); i++) {
        ctx.beginPath();
        ctx.arc(sx - 14 + i * 13, sy - 8 + (i % 2) * 10, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (node.kind === 'tuft') {
    ctx.strokeStyle = PALETTE.fibre;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 6, sy + 4);
      ctx.quadraticCurveTo(sx + i * 8, sy - 14, sx + i * 11, sy - 22);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, player, cam, t) {
  const sx = player.x - cam.x;
  const sy = player.y - cam.y;
  const bob = player.moving ? Math.sin(t * 14) * 2.5 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 16, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak, hood and satchel: a ranger of the vale.
  ctx.fillStyle = player.hurtFlash > 0 ? '#d84a3a' : '#3f7d4a';
  ctx.beginPath();
  ctx.moveTo(sx - 15, sy + 14);
  ctx.quadraticCurveTo(sx - 17, sy - 8, sx, sy - 12 - bob);
  ctx.quadraticCurveTo(sx + 17, sy - 8, sx + 15, sy + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c5a35';
  ctx.beginPath();
  ctx.arc(sx, sy - 16 - bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(sx + player.facing * 4, sy - 15 - bob, 7, 0, Math.PI * 2);
  ctx.fill();
  // Torch in hand.
  if (player.torch) {
    const flick = Math.sin(t * 11) * 2;
    ctx.strokeStyle = '#6b4a2c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx + player.facing * 12, sy + 2);
    ctx.lineTo(sx + player.facing * 22, sy - 14);
    ctx.stroke();
    const fg = ctx.createRadialGradient(sx + player.facing * 22, sy - 18, 2, sx + player.facing * 22, sy - 18, 20 + flick);
    fg.addColorStop(0, PALETTE.fireCore);
    fg.addColorStop(0.6, PALETTE.fireMid);
    fg.addColorStop(1, 'rgba(229,72,46,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(sx + player.facing * 22, sy - 18, 20 + flick, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWolf(ctx, wolf, cam, t) {
  const sx = wolf.x - cam.x;
  const sy = wolf.y - cam.y;
  const run = Math.sin(t * 12 + wolf.x) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 12, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = wolf.state === 'flee' ? '#5a5a66' : '#4a4a55';
  ctx.beginPath();
  ctx.ellipse(sx, sy, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx + 22, sy - 8, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx + 16, sy - 16);
  ctx.lineTo(sx + 20, sy - 26);
  ctx.lineTo(sx + 24, sy - 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5a4a';
  ctx.beginPath();
  ctx.arc(sx + 25, sy - 10, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Tail, raised when fleeing.
  ctx.strokeStyle = '#4a4a55';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx - 24, sy - 2);
  ctx.lineTo(sx - 36, sy - 10 + run);
  ctx.stroke();
}

function drawRabbit(ctx, rabbit, cam, t) {
  const sx = rabbit.x - cam.x;
  const sy = rabbit.y - cam.y;
  const hop = Math.abs(Math.sin(t * 3 + rabbit.hop)) * -4;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 8, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cbb59a';
  ctx.beginPath();
  ctx.ellipse(sx, sy + hop, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx + 9, sy - 6 + hop, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#cbb59a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx + 7, sy - 10 + hop);
  ctx.lineTo(sx + 6, sy - 20 + hop);
  ctx.moveTo(sx + 11, sy - 10 + hop);
  ctx.lineTo(sx + 11, sy - 20 + hop);
  ctx.stroke();
}

function drawStructures(ctx, world, cam, t) {
  for (const wall of world.walls) {
    const sx = wall.x - cam.x;
    const sy = wall.y - cam.y;
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(sx - 4, sy - 34, 8, 44);
    ctx.fillStyle = '#8a6b48';
    ctx.fillRect(sx - 26, sy - 30, 52, 7);
    ctx.fillRect(sx - 26, sy - 14, 52, 7);
  }
  for (const fire of world.campfires) {
    const sx = fire.x - cam.x;
    const sy = fire.y - cam.y;
    const flick = Math.sin(t * 9 + fire.flicker) * 3 + Math.sin(t * 17) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 10, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d4026';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 18, sy + 6);
    ctx.lineTo(sx + 18, sy - 4);
    ctx.moveTo(sx + 18, sy + 6);
    ctx.lineTo(sx - 18, sy - 4);
    ctx.stroke();
    const flame = ctx.createRadialGradient(sx, sy - 12, 2, sx, sy - 12, 34 + flick);
    flame.addColorStop(0, PALETTE.fireCore);
    flame.addColorStop(0.55, PALETTE.fireMid);
    flame.addColorStop(1, 'rgba(229,72,46,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 34 - flick);
    ctx.quadraticCurveTo(sx + 16, sy - 12, sx + 8, sy + 2);
    ctx.quadraticCurveTo(sx, sy + 8, sx - 8, sy + 2);
    ctx.quadraticCurveTo(sx - 16, sy - 12, sx, sy - 34 - flick);
    ctx.fill();
    // Stone ring.
    ctx.fillStyle = PALETTE.rock;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 26, sy + Math.sin(a) * 10 + 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLighting(ctx, world, cam, player) {
  const dark = darkness(world);
  if (dark <= 0.02) return;
  // Paint the night on a scratch canvas so the light holes only cut
  // the darkness, never the game art underneath.
  if (!drawLighting.scratch) {
    drawLighting.scratch = document.createElement('canvas');
    drawLighting.scratch.width = VIEW_W;
    drawLighting.scratch.height = VIEW_H;
  }
  const s = drawLighting.scratch.getContext('2d');
  s.clearRect(0, 0, VIEW_W, VIEW_H);
  s.fillStyle = `rgba(8, 12, 34, ${0.62 * dark})`;
  s.fillRect(0, 0, VIEW_W, VIEW_H);
  s.globalCompositeOperation = 'destination-out';
  const holes = [];
  for (const fire of world.campfires) holes.push({ x: fire.x - cam.x, y: fire.y - cam.y, r: 190 });
  if (player.torch) holes.push({ x: player.x - cam.x, y: player.y - cam.y, r: 150 });
  holes.push({ x: player.x - cam.x, y: player.y - cam.y, r: 70 });
  for (const h of holes) {
    const g = s.createRadialGradient(h.x, h.y, 8, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    s.fillStyle = g;
    s.beginPath();
    s.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    s.fill();
  }
  s.globalCompositeOperation = 'source-over';
  ctx.drawImage(drawLighting.scratch, 0, 0);
  // Warm tint over the lit areas.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const fire of world.campfires) {
    const sx = fire.x - cam.x;
    const sy = fire.y - cam.y;
    const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 170);
    g.addColorStop(0, 'rgba(255,150,50,0.20)');
    g.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, 170, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Moon and stars.
  ctx.save();
  ctx.fillStyle = 'rgba(240,240,210,0.9)';
  ctx.beginPath();
  ctx.arc(VIEW_W - 120, 84, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(8,12,34,${0.5 * dark})`;
  ctx.beginPath();
  ctx.arc(VIEW_W - 110, 76, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${0.85 * dark})`;
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173) % VIEW_W;
    const sy = (i * 97) % 260;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.restore();
}

function drawWeather(ctx, world, cam, t) {
  // Clouds drift over the vale.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#ffffff';
  for (const cloud of world.clouds) {
    const sx = cloud.x - cam.x * 0.4;
    const sy = cloud.y - cam.y * 0.4;
    if (sx < -360 || sx > VIEW_W + 360) continue;
    ctx.beginPath();
    ctx.ellipse(sx, sy, cloud.w / 2, 26, 0, 0, Math.PI * 2);
    ctx.ellipse(sx - cloud.w / 4, sy + 8, cloud.w / 3, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + cloud.w / 4, sy + 8, cloud.w / 3, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Rain streaks, only when the weather turns.
  if (world.rainLevel > 0.05) {
    ctx.save();
    ctx.strokeStyle = `rgba(180,200,230,${0.5 * world.rainLevel})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const drop of world.rain) {
      const sx = drop.x - cam.x;
      const sy = drop.y - cam.y;
      if (sx < -20 || sx > VIEW_W + 20 || sy < -20 || sy > VIEW_H + 20) continue;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 4, sy + 14);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawGatherRing(ctx, player, cam, t) {
  if (!player.gatherTarget) return;
  const node = player.gatherTarget;
  const sx = node.x - cam.x;
  const sy = node.y - cam.y;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(sx, sy - 10, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * player.gatherProgress);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('gathering…', sx, sy - 46);
}

function drawHud(ctx, state) {
  const { player, world, creatures } = state;
  const dark = darkness(world);
  ctx.save();
  // Top bar: title, day, time, weather, wolves.
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 12, 10, 560, 54, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 12, 10, 560, 54, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Emberfall Vale', 26, 34);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '15px sans-serif';
  const sun = dark > 0.5 ? '☾' : '☀';
  ctx.fillText(`${sun} Day ${world.day} · ${timeLabel(world)}`, 26, 54);
  const wolves = creatures.wolves.length;
  ctx.fillStyle = wolves > 0 ? PALETTE.danger : PALETTE.textDim;
  ctx.fillText(wolves > 0 ? `⚠ ${wolves} wolf${wolves > 1 ? 'ves' : ''} near` : 'No wolves near', 330, 54);
  ctx.fillStyle = world.rainLevel > 0.4 ? '#9ec4e8' : PALETTE.textDim;
  ctx.fillText(world.rainLevel > 0.4 ? '☂ rain' : 'clear sky', 470, 54);

  // Health and hunger bars.
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 12, 72, 300, 64, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  roundRect(ctx, 12, 72, 300, 64, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('❤ Health', 24, 94);
  bar(ctx, 110, 82, 180, 14, player.health / player.maxHealth, '#e5482e', '#3a1f1c');
  ctx.fillText('🍖 Hunger', 24, 120);
  bar(ctx, 110, 108, 180, 14, player.hunger / player.maxHunger, '#e8a13c', '#3a2c1c');
  if (player.torch) {
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`🔥 Torch ${Math.ceil(player.torchFuel)}s`, 24, 152);
    bar(ctx, 110, 140, 180, 10, player.torchFuel / 60, '#ffd76a', '#3a2c1c');
  }

  // Inventory slots.
  const items = [
    ['🪵', 'wood', player.inventory.wood],
    ['🪨', 'stone', player.inventory.stone],
    ['🫐', 'berry', player.inventory.berry],
    ['🌾', 'fibre', player.inventory.fibre],
  ];
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, VIEW_W - 396, VIEW_H - 66, 384, 54, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  roundRect(ctx, VIEW_W - 396, VIEW_H - 66, 384, 54, 10);
  ctx.stroke();
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('Pack', VIEW_W - 384, VIEW_H - 44);
  items.forEach(([icon, kind, count], i) => {
    const x = VIEW_W - 336 + i * 84;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, x, VIEW_H - 58, 74, 38, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(icon, x + 20, VIEW_H - 30);
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(count), x + 38, VIEW_H - 30);
  });

  // Recipe hints: what you can afford right now, on a dark panel
  // so the text reads on bright grass as well as at night.
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 12, VIEW_H - 158, 330, 92, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  roundRect(ctx, 12, VIEW_H - 158, 330, 92, 10);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '13px sans-serif';
  let hintY = VIEW_H - 138;
  for (const recipe of RECIPES) {
    const ok = canAfford(player, recipe);
    ctx.fillStyle = ok ? PALETTE.good : 'rgba(244,234,210,0.45)';
    ctx.fillText(`${recipe.key} ${recipe.name} — ${ok ? 'ready' : 'need more'}`, 16, hintY);
    hintY += 18;
  }

  // Score line, on its own dark strip so it reads on any ground.
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 12, VIEW_H - 34, 520, 24, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '13px sans-serif';
  ctx.fillText(
    `Nights survived: ${player.nightsSurvived}   Wolves repelled: ${player.wolvesRepelled}   Gathered: ${player.gathered}`,
    22, VIEW_H - 17,
  );
  ctx.restore();
}

function drawMessage(ctx, state) {
  const { message, messageTimer } = state;
  if (!message || messageTimer <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, messageTimer);
  ctx.fillStyle = PALETTE.hudBg;
  ctx.font = 'bold 15px sans-serif';
  const w = ctx.measureText(message).width + 36;
  roundRect(ctx, (VIEW_W - w) / 2, 84, w, 34, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.fillText(message, VIEW_W / 2, 106);
  ctx.restore();
}

function drawRecipesPanel(ctx, state) {
  if (!state.showRecipes) return;
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 330, 120, 620, 460, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 2;
  roundRect(ctx, 330, 120, 620, 460, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Recipes of the Vale', VIEW_W / 2, 168);
  ctx.textAlign = 'left';
  let y = 216;
  for (const recipe of RECIPES) {
    const ok = canAfford(state.player, recipe);
    ctx.fillStyle = ok ? PALETTE.good : PALETTE.text;
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(`[${recipe.key}] ${recipe.name}`, 370, y);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '15px sans-serif';
    ctx.fillText(recipe.text, 370, y + 24);
    y += 62;
  }
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '15px sans-serif';
  ctx.fillText('Gather first, then craft: every recipe answers a danger of the night.', 370, y + 10);
  ctx.fillText('Press K to close.', 370, y + 36);
  ctx.restore();
}

function drawScreens(ctx, state, t) {
  const { player } = state;
  ctx.save();
  ctx.textAlign = 'center';
  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(8,16,10,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('Emberfall Vale', VIEW_W / 2, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '21px Georgia, serif';
    ctx.fillText('A top-down survival tale: gather by day, keep the fire lit by night.', VIEW_W / 2, 258);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = PALETTE.textDim;
    HELP_LINES.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 310 + i * 26));
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Press Enter or click to begin', VIEW_W / 2, 500 + Math.sin(t * 3) * 4);
  } else if (state.phase === 'over') {
    ctx.fillStyle = 'rgba(20,6,6,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ff6b57';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('The vale claims you…', VIEW_W / 2, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px sans-serif';
    ctx.fillText(`You survived ${player.nightsSurvived} night${player.nightsSurvived === 1 ? '' : 's'} and repelled ${player.wolvesRepelled} wolves.`, VIEW_W / 2, 352);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press R to try again', VIEW_W / 2, 410);
  } else if (state.phase === 'won') {
    ctx.fillStyle = 'rgba(10,20,10,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('Three nights survived!', VIEW_W / 2, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px sans-serif';
    ctx.fillText('Dawn breaks over Emberfall Vale — the fire held, and so did you.', VIEW_W / 2, 352);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press R to play again', VIEW_W / 2, 410);
  } else if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(8,12,10,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('Paused', VIEW_W / 2, 330);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P to carry on', VIEW_W / 2, 372);
  }
  ctx.restore();
}

export function render(ctx, state, t) {
  const { world, player, creatures, camera } = state;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGround(ctx, world, camera);
  // World-space draw order: pond-side nodes, structures, creatures, player.
  const allNodes = [...world.trees, ...world.rocks, ...world.bushes, ...world.tufts];
  for (const node of allNodes) drawNode(ctx, node, camera, world);
  drawStructures(ctx, world, camera, t);
  for (const rabbit of creatures.rabbits) drawRabbit(ctx, rabbit, camera, t);
  for (const wolf of creatures.wolves) drawWolf(ctx, wolf, camera, t);
  drawPlayer(ctx, player, camera, t);
  drawGatherRing(ctx, player, camera, t);
  drawLighting(ctx, world, camera, player);
  drawWeather(ctx, world, camera, t);
  // World border: the vale ends in pine forest.
  ctx.strokeStyle = 'rgba(20,40,20,0.9)';
  ctx.lineWidth = 10;
  ctx.strokeRect(-camera.x - 5, -camera.y - 5, WORLD_W + 10, WORLD_H + 10);
  drawHud(ctx, state);
  drawMessage(ctx, state);
  drawRecipesPanel(ctx, state);
  drawScreens(ctx, state, t);
  if (player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200,30,20,${0.22 * player.hurtFlash})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

export function cameraFor(player) {
  return {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, player.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, player.y - VIEW_H / 2)),
  };
}

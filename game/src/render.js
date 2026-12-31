// Northlight Curling Club — drawing the rink.
// A top-down sheet under aurora light: pebbled ice, painted house, granite
// stones with coloured handles, brush trails in the frost, and a scoreboard
// in the sport's own spirit — end, hammer, stones in hand and the score
// always on screen. Everything is canvas shapes; there are no image files.

import { BUTTONS, DELIVERY, SHEET, STONE_RADIUS, TEAMS, VIEW } from './config.js';
import { distanceToButton } from './physics.js';

const INK = '#12263d';
const GOLD = '#d9a441';
const PAPER = '#f4ecd9';

export function drawScene(ctx, state) {
  drawBackdrop(ctx, state.time);
  drawTopBar(ctx, state);
  drawSheet(ctx, state);
  drawBrushTrail(ctx, state);
  if (state.phase === 'aim' || state.phase === 'charge' || state.phase === 'aiAim') {
    drawAimGuide(ctx, state);
  }
  drawStones(ctx, state);
  if (state.phase === 'aim' || state.phase === 'charge') drawThrower(ctx, state);
  if (state.sweeping && state.delivered) drawSweepers(ctx, state);
  drawSparks(ctx, state);
  drawCommentary(ctx, state);
  drawHud(ctx, state);
  if (state.phase === 'menu') drawMenu(ctx, state);
  if (state.phase === 'endScore') drawEndScore(ctx, state);
  if (state.phase === 'matchEnd') drawMatchEnd(ctx, state);
  if (state.help) drawHelp(ctx);
}

// ---------------------------------------------------------------- backdrop

function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#0a1a30');
  sky.addColorStop(0.55, '#0e2745');
  sky.addColorStop(1, '#081426');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Aurora ribbons drifting over the club roofline.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 32) {
      const y = 18 + band * 16 + Math.sin(x / 210 + time * 0.25 + band * 1.7) * 12;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(${band === 1 ? '120,200,255' : '70,230,180'},${0.16 - band * 0.04})`;
    ctx.lineWidth = 13 - band * 3;
    ctx.stroke();
  }
}

// ----------------------------------------------------------------- top bar

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(7,18,34,0.92)';
  ctx.fillRect(0, 0, VIEW.width, 84);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 84, VIEW.width, 2);

  ctx.textAlign = 'left';
  ctx.fillStyle = PAPER;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('NORTHLIGHT', 28, 40);
  ctx.font = '600 13px Arial, sans-serif';
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText('C U R L I N G   C L U B', 30, 63);

  drawScoreboard(ctx, state);
  drawEndGrid(ctx, state);
}

function drawScoreboard(ctx, state) {
  const cx = 640;
  ctx.textAlign = 'center';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = '#9fc3e8';
  const hammerName = TEAMS[state.hammer].name;
  ctx.fillText(`END ${state.end} OF ${state.endsTotal}    ·    🔨 HAMMER: ${hammerName}`, cx, 27);

  ctx.font = '800 40px Arial, sans-serif';
  ctx.fillStyle = TEAMS.red.handleLight;
  ctx.textAlign = 'right';
  ctx.fillText(String(state.score.red), cx - 26, 70);
  ctx.fillStyle = PAPER;
  ctx.textAlign = 'center';
  ctx.font = '700 26px Arial, sans-serif';
  ctx.fillText('—', cx, 66);
  ctx.font = '800 40px Arial, sans-serif';
  ctx.fillStyle = TEAMS.yellow.handleLight;
  ctx.textAlign = 'left';
  ctx.fillText(String(state.score.yellow), cx + 26, 70);

  ctx.font = '700 14px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f2c9c4';
  ctx.fillText(`● YOU`, cx - 92, 66);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`NORTH ●`, cx + 92, 66);
  drawStonesInHand(ctx, state, cx);
}

function drawStonesInHand(ctx, state, cx) {
  for (const team of ['red', 'yellow']) {
    const thrown = state.stones.filter((s) => s.team === team).length;
    const left = Math.max(0, state.stonesPerTeam - thrown);
    const startX = team === 'red' ? cx - 238 : cx + 178;
    for (let i = 0; i < state.stonesPerTeam; i++) {
      const x = startX + i * 17;
      ctx.beginPath();
      ctx.arc(x, 60, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = i < left ? TEAMS[team].handle : 'rgba(255,255,255,0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function drawEndGrid(ctx, state) {
  const x0 = 984;
  const y0 = 14;
  const cell = 32;
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText('END', x0 - 26, y0 + 13);
  for (let end = 1; end <= state.endsTotal; end++) {
    const x = x0 + (end - 1) * cell;
    ctx.fillStyle = end === state.end ? 'rgba(217,164,65,0.35)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, y0, cell - 4, 18, 4);
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.fillText(String(end), x + (cell - 4) / 2, y0 + 13);
    const result = state.endScores[end - 1];
    ctx.font = '700 14px Arial, sans-serif';
    ctx.fillStyle = TEAMS.red.handleLight;
    ctx.fillText(result ? String(result.red) : '·', x + (cell - 4) / 2, y0 + 38);
    ctx.fillStyle = TEAMS.yellow.handleLight;
    ctx.fillText(result ? String(result.yellow) : '·', x + (cell - 4) / 2, y0 + 58);
    ctx.font = '700 11px Arial, sans-serif';
  }
  ctx.fillStyle = TEAMS.red.handleLight;
  ctx.fillText('YOU', x0 - 26, y0 + 38);
  ctx.fillStyle = TEAMS.yellow.handleLight;
  ctx.fillText('NOR', x0 - 26, y0 + 58);
}

// ------------------------------------------------------------------- sheet

function drawSheet(ctx, state) {
  // Boards around the ice, with the club's sponsors painted on.
  ctx.fillStyle = '#173a5e';
  roundRect(ctx, 40, 90, 1200, 536, 14);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(244,236,217,0.8)';
  ctx.fillText('★ NORTHLIGHT ★', 300, 622);
  ctx.fillText('AURORA ICE CO.', 640, 622);
  ctx.fillText('EST. 2027 · SHEET 1', 980, 622);

  // Ice.
  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#dceef7');
  ice.addColorStop(0.5, '#eef7fb');
  ice.addColorStop(1, '#d4e9f4');
  ctx.fillStyle = ice;
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  drawPebble(ctx);
  drawSheetLines(ctx);
  drawHouse(ctx);
  drawHack(ctx);

  ctx.strokeStyle = '#7fb2d9';
  ctx.lineWidth = 2;
  ctx.strokeRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
}

// Deterministic frost speckle: the same pebble every frame, no flicker.
function drawPebble(ctx) {
  ctx.fillStyle = 'rgba(140,180,210,0.35)';
  for (let i = 0; i < 900; i++) {
    const x = SHEET.left + hash(i * 2 + 1) * (SHEET.right - SHEET.left);
    const y = SHEET.top + hash(i * 2 + 2) * (SHEET.bottom - SHEET.top);
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

function hash(n) {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
}

function drawSheetLines(ctx) {
  const midY = SHEET.centreY;
  ctx.lineWidth = 2;
  // Centre line.
  ctx.strokeStyle = 'rgba(90,140,190,0.55)';
  line(ctx, SHEET.left, midY, SHEET.right, midY);
  // Hog line, in red as it should be.
  ctx.strokeStyle = 'rgba(193,39,45,0.8)';
  ctx.lineWidth = 5;
  line(ctx, SHEET.hogLineX, SHEET.top, SHEET.hogLineX, SHEET.bottom);
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(193,39,45,0.85)';
  ctx.fillText('HOG LINE', SHEET.hogLineX, SHEET.top + 16);
  // Tee and back lines.
  ctx.strokeStyle = 'rgba(90,140,190,0.7)';
  ctx.lineWidth = 2;
  line(ctx, SHEET.teeLineX, SHEET.top, SHEET.teeLineX, SHEET.bottom);
  line(ctx, SHEET.backLineX, SHEET.top, SHEET.backLineX, SHEET.bottom);
  ctx.fillStyle = 'rgba(60,100,150,0.8)';
  ctx.fillText('BACK LINE', SHEET.backLineX, SHEET.top + 16);
  // Free-guard zone shading between hog line and house.
  ctx.fillStyle = 'rgba(255,205,80,0.045)';
  ctx.fillRect(SHEET.hogLineX, SHEET.top, SHEET.houseX - SHEET.houseRings[0] - SHEET.hogLineX, SHEET.bottom - SHEET.top);
  ctx.fillStyle = 'rgba(150,110,20,0.75)';
  ctx.fillText('FREE GUARD ZONE', (SHEET.hogLineX + SHEET.houseX - SHEET.houseRings[0]) / 2, SHEET.bottom - 12);
}

function drawHouse(ctx) {
  const rings = [
    { r: SHEET.houseRings[0], colour: '#2e6fb7' },
    { r: SHEET.houseRings[1], colour: '#f7fbff' },
    { r: SHEET.houseRings[2], colour: '#c1272d' },
    { r: SHEET.houseRings[3], colour: '#f7fbff' },
  ];
  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(SHEET.houseX, SHEET.centreY, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.colour;
    ctx.fill();
    ctx.strokeStyle = 'rgba(18,38,61,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(SHEET.houseX, SHEET.centreY, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
}

function drawHack(ctx) {
  ctx.fillStyle = '#33475e';
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY - 7, 30, 14, 4);
  ctx.fill();
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(60,100,150,0.85)';
  ctx.fillText('HACK', SHEET.hackX - 11, SHEET.centreY + 30);
}

// ------------------------------------------------------------------ stones

function drawStones(ctx, state) {
  const sorted = [...state.stones].filter((s) => !s.out).sort((a, b) => a.y - b.y);
  for (const stone of sorted) {
    const counting = state.countingIds?.includes(stone.id);
    drawStone(ctx, stone, counting, state.time);
  }
  // Shot-stone marker: a small gold chevron over the stone that is counting.
  const live = state.stones.filter((s) => !s.out);
  if (live.length > 0 && state.phase !== 'menu') {
    const shot = [...live].sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
    if (distanceToButton(shot) <= SHEET.houseRings[0] + STONE_RADIUS) {
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(shot.x - 8, shot.y - STONE_RADIUS - 14);
      ctx.lineTo(shot.x + 8, shot.y - STONE_RADIUS - 14);
      ctx.lineTo(shot.x, shot.y - STONE_RADIUS - 5);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawStone(ctx, stone, counting = false, time = 0) {
  const team = TEAMS[stone.team];
  // Shadow.
  ctx.beginPath();
  ctx.ellipse(stone.x + 3, stone.y + 5, STONE_RADIUS, STONE_RADIUS * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(30,60,90,0.28)';
  ctx.fill();
  if (counting) {
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE_RADIUS + 5 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Granite body.
  const granite = ctx.createRadialGradient(
    stone.x - 5, stone.y - 6, 3,
    stone.x, stone.y, STONE_RADIUS,
  );
  granite.addColorStop(0, '#f2f4f6');
  granite.addColorStop(0.55, '#c9d2d9');
  granite.addColorStop(1, '#8fa0ac');
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = granite;
  ctx.fill();
  ctx.strokeStyle = '#5d707d';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Running band.
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS - 3.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(93,112,125,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Handle, turning with the stone's rotation.
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle);
  ctx.fillStyle = team.handleDark;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5);
  ctx.fill();
  const grip = ctx.createLinearGradient(0, -5, 0, 5);
  grip.addColorStop(0, team.handleLight);
  grip.addColorStop(0.5, team.handle);
  grip.addColorStop(1, team.handleDark);
  ctx.fillStyle = grip;
  roundRect(ctx, -11, -5.5, 22, 8, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#e8edf0';
  ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------- brush trail

function drawBrushTrail(ctx, state) {
  for (const mark of state.trail) {
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.angle);
    ctx.fillStyle = `rgba(255,255,255,${0.5 * mark.life})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(150,190,220,${0.55 * mark.life})`;
    ctx.lineWidth = 1.4;
    for (let bristle = -2; bristle <= 2; bristle++) {
      line(ctx, -24, bristle * 3, 24, bristle * 3 + (bristle % 2 ? 2 : -2));
    }
    ctx.restore();
  }
}

function drawSweepers(ctx, state) {
  const stone = state.delivered;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const dirX = stone.vx / speed;
  const dirY = stone.vy / speed;
  for (const side of [-1, 1]) {
    const sway = Math.sin(state.time * 16 + side) * 12;
    const bx = stone.x + dirX * 34 - dirY * side * 20 + sway * -dirY;
    const by = stone.y + dirY * 34 + dirX * side * 20 + sway * dirX;
    // Broom handle reaching back toward the sweeper.
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    line(ctx, bx, by, bx - dirX * 44 - dirY * side * 16, by - dirY * 44 + dirX * side * 16);
    // Brush head.
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(dirY, dirX));
    ctx.fillStyle = TEAMS[stone.team].handle;
    roundRect(ctx, -5, -17, 10, 34, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = -14; i <= 14; i += 4) ctx.fillRect(4, i, 5, 2);
    ctx.restore();
    // Sweeper's head and shoulders, top-down.
    const hx = bx - dirX * 58 - dirY * side * 20;
    const hy = by - dirY * 58 + dirX * side * 20;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 15, 11, Math.atan2(dirY, dirX), 0, Math.PI * 2);
    ctx.fillStyle = '#1d3a5f';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, hy, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e8b48c';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, hy, 7.5, Math.PI, Math.PI * 2);
    ctx.fillStyle = TEAMS[stone.team].handle;
    ctx.fill();
  }
  ctx.font = '800 24px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c1272d';
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 5;
  const label = 'SWEEP!';
  ctx.strokeText(label, stone.x, stone.y - 52);
  ctx.fillText(label, stone.x, stone.y - 52);
}

// ------------------------------------------------------------------- aiming

function drawAimGuide(ctx, state) {
  const points = state.preview ?? [];
  ctx.fillStyle = 'rgba(18,60,110,0.75)';
  points.forEach((point, i) => {
    if (point.rest) return;
    ctx.beginPath();
    ctx.arc(point.x, point.y, i % 2 ? 2.4 : 3.4, 0, Math.PI * 2);
    ctx.fill();
  });
  const rest = points[points.length - 1];
  if (rest) {
    ctx.beginPath();
    ctx.arc(rest.x, rest.y, STONE_RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(18,60,110,0.8)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // The skip's broom: the line to aim at, out by the house.
  const aimX = SHEET.houseX - 40;
  const aimY = SHEET.centreY + Math.tan(state.aimAngle) * (aimX - SHEET.hackX);
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 4;
  line(ctx, aimX, aimY - 26, aimX, aimY + 26);
  ctx.fillStyle = TEAMS[state.turn].handle;
  roundRect(ctx, aimX - 6, aimY - 30, 12, 12, 3);
  ctx.fill();
  ctx.font = '700 12px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.fillText('AIM', aimX, aimY - 38);
}

function drawThrower(ctx, state) {
  // Stone in hand at the hack, and the thrower stretched out behind it.
  drawStone(ctx, {
    team: state.turn, x: SHEET.hackX, y: SHEET.centreY, angle: state.spin * 0.4, id: 0,
  });
  const x = SHEET.hackX - 52;
  const y = SHEET.centreY;
  // Sliding leg stretched back to the hack, body low over the ice.
  ctx.strokeStyle = '#1d3a5f';
  ctx.lineWidth = 7;
  line(ctx, x - 6, y + 8, SHEET.hackX - 24, y + 16);
  ctx.beginPath();
  ctx.ellipse(x, y, 24, 11, -0.12, 0, Math.PI * 2);
  ctx.fillStyle = '#1d3a5f';
  ctx.fill();
  ctx.strokeStyle = TEAMS[state.turn].handle;
  ctx.lineWidth = 3;
  line(ctx, x - 18, y - 6, x + 16, y - 9);
  ctx.beginPath();
  ctx.arc(x + 24, y - 8, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b48c';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 24, y - 8, 8, Math.PI * 0.95, Math.PI * 1.95);
  ctx.fillStyle = TEAMS[state.turn].handle;
  ctx.fill();
  ctx.strokeStyle = '#1d3a5f';
  ctx.lineWidth = 6;
  line(ctx, x + 26, y - 2, SHEET.hackX - 13, SHEET.centreY + 2);
}

function drawSparks(ctx, state) {
  for (const spark of state.sparks) {
    ctx.strokeStyle = `rgba(255,190,60,${spark.life})`;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + spark.seed;
      const r0 = 8 + (1 - spark.life) * 16;
      line(
        ctx,
        spark.x + Math.cos(a) * r0, spark.y + Math.sin(a) * r0,
        spark.x + Math.cos(a) * (r0 + 11), spark.y + Math.sin(a) * (r0 + 11),
      );
    }
  }
}

function drawCommentary(ctx, state) {
  if (!state.message || state.phase === 'menu') return;
  ctx.font = '700 19px Georgia, serif';
  const width = ctx.measureText(state.message).width + 44;
  const x = (VIEW.width - width) / 2;
  ctx.fillStyle = 'rgba(10,28,50,0.88)';
  roundRect(ctx, x, 100, width, 36, 18);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.textAlign = 'center';
  ctx.fillText(state.message, VIEW.width / 2, 124);
}

// ---------------------------------------------------------------------- HUD

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(7,18,34,0.95)';
  ctx.fillRect(0, 628, VIEW.width, VIEW.height - 628);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 628, VIEW.width, 2);

  // Turn and instruction.
  ctx.textAlign = 'left';
  ctx.font = '800 19px Arial, sans-serif';
  ctx.fillStyle = TEAMS[state.turn].handleLight;
  const turnLabel = state.phase === 'sliding'
    ? `${TEAMS[state.turn].name} STONE RUNNING`
    : `${TEAMS[state.turn].name} TO THROW`;
  ctx.fillText(turnLabel, 28, 660);
  ctx.font = '400 14px Arial, sans-serif';
  ctx.fillStyle = '#c7d9ec';
  ctx.fillText(state.hint ?? '', 28, 686);
  ctx.font = '400 12px Arial, sans-serif';
  ctx.fillStyle = '#7e97b2';
  ctx.fillText('Mouse aim · Q/E curl · hold Space weight · S sweep · H help', 28, 708);

  drawWeightMeter(ctx, state);
  drawButtons(ctx, state);
}

function drawWeightMeter(ctx, state) {
  const x = 366;
  const y = 666;
  const w = 212;
  const h = 19;
  ctx.font = '700 12px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText('WEIGHT', x, y - 9);
  ctx.fillStyle = PAPER;
  ctx.fillText(state.spin < 0 ? 'CURL ⟲ up-sheet' : 'CURL ⟳ down-sheet', x + 62, y - 9);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();

  const power = state.power;
  const fill = ctx.createLinearGradient(x, 0, x + w, 0);
  fill.addColorStop(0, '#57b6e8');
  fill.addColorStop(0.45, '#57d977');
  fill.addColorStop(0.8, '#f2b63c');
  fill.addColorStop(1, '#e84c3d');
  ctx.fillStyle = fill;
  if (power > 0.01) {
    roundRect(ctx, x, y, Math.max(12, w * power), h, 6);
    ctx.fill();
  }
  for (const mark of DELIVERY.weightMarks) {
    const mx = x + w * mark.power;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    line(ctx, mx, y - 4, mx, y + h + 4);
    ctx.font = '700 10px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dcebf7';
    const labelShift = mark.name === 'GUARD' ? -15 : mark.name === 'DRAW' ? 15 : 0;
    ctx.fillText(mark.name, mx + labelShift, y + h + 17);
  }
}

function drawButtons(ctx, state) {
  for (const button of BUTTONS) {
    const active =
      (button.id === 'curl-left' && state.spin < 0) ||
      (button.id === 'curl-right' && state.spin > 0) ||
      (button.id === 'sweep' && state.sweeping) ||
      (button.id === 'sound' && !state.muted) ||
      (button.id === 'help' && state.help);
    ctx.fillStyle = active ? GOLD : 'rgba(255,255,255,0.10)';
    roundRect(ctx, button.x, button.y, button.w, button.h, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = '800 14px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#1a2c44' : PAPER;
    ctx.fillText(button.label, button.x + button.w / 2, button.y + 26);
  }
}

// ----------------------------------------------------------------- overlays

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,22,42,0.94)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(5,14,28,0.45)';
  ctx.fillRect(0, 86, VIEW.width, 542);
  panel(ctx, 330, 150, 620, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('★  EST. 2027  ·  SHEET 1  ★', 640, 196);
  ctx.fillStyle = PAPER;
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('Northlight', 640, 252);
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('CURLING CLUB', 640, 292);
  ctx.font = '400 17px Arial, sans-serif';
  ctx.fillStyle = '#c7d9ec';
  ctx.fillText('Eight ends against the Aurora skip. Draw, guard, freeze,', 640, 336);
  ctx.fillText('take out — and sweep your stone home.', 640, 362);
  ctx.fillStyle = GOLD;
  roundRect(ctx, 510, 398, 260, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#1a2c44';
  ctx.font = '800 22px Arial, sans-serif';
  ctx.fillText('▶  PLAY THE MATCH', 640, 434);
  ctx.font = '400 14px Arial, sans-serif';
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText(state.hammer === 'red' ? 'You hold the hammer in the first end.' : 'North holds the hammer.', 640, 492);
  ctx.fillText('Mouse aim · Q/E curl · hold Space for weight · S to sweep', 640, 518);
}

function drawEndScore(ctx, state) {
  const result = state.lastEndResult ?? { team: null, points: 0 };
  panel(ctx, 96, 196, 430, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText(`END ${state.end} COMPLETE`, 311, 240);
  ctx.fillStyle = PAPER;
  ctx.font = '700 34px Georgia, serif';
  const headline = result.team === null
    ? 'A blank end'
    : result.team === 'red'
      ? `You score ${result.points}!`
      : `North scores ${result.points}`;
  ctx.fillText(headline, 311, 288);
  ctx.font = '400 16px Arial, sans-serif';
  ctx.fillStyle = '#c7d9ec';
  ctx.fillText(
    result.team === null
      ? 'No stones in the house. The hammer stays put.'
      : 'Counting stones are ringed in gold.',
    311, 322,
  );
  ctx.font = '800 30px Arial, sans-serif';
  ctx.fillStyle = TEAMS.red.handleLight;
  ctx.fillText(`YOU ${state.score.red}`, 311, 372);
  ctx.fillStyle = TEAMS.yellow.handleLight;
  ctx.fillText(`NORTH ${state.score.yellow}`, 311, 410);
  ctx.font = '400 15px Arial, sans-serif';
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText(`🔨 Hammer next end: ${TEAMS[state.hammer].name}`, 311, 444);
  ctx.fillStyle = GOLD;
  ctx.font = '800 16px Arial, sans-serif';
  ctx.fillText(state.end >= state.endsTotal ? 'CLICK FOR THE RESULT' : 'CLICK FOR THE NEXT END', 311, 478);
}

function drawMatchEnd(ctx, state) {
  ctx.fillStyle = 'rgba(5,14,28,0.45)';
  ctx.fillRect(0, 86, VIEW.width, 542);
  panel(ctx, 340, 170, 600, 360);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('FINAL SCORE', 640, 218);
  ctx.fillStyle = PAPER;
  ctx.font = '700 46px Georgia, serif';
  const headline = state.winner === 'red'
    ? '🏆 You take the match!'
    : state.winner === 'yellow'
      ? 'North takes the match'
      : 'An honourable draw';
  ctx.fillText(headline, 640, 274);
  ctx.font = '800 44px Arial, sans-serif';
  ctx.fillStyle = TEAMS.red.handleLight;
  ctx.fillText(`YOU ${state.score.red}`, 640, 340);
  ctx.fillStyle = TEAMS.yellow.handleLight;
  ctx.fillText(`NORTH ${state.score.yellow}`, 640, 394);
  ctx.font = '400 16px Arial, sans-serif';
  ctx.fillStyle = '#c7d9ec';
  ctx.fillText('Good curling. The ice is yours again whenever you like.', 640, 440);
  ctx.fillStyle = GOLD;
  roundRect(ctx, 520, 462, 240, 48, 12);
  ctx.fill();
  ctx.fillStyle = '#1a2c44';
  ctx.font = '800 19px Arial, sans-serif';
  ctx.fillText('↻  PLAY AGAIN', 640, 493);
}

function drawHelp(ctx) {
  panel(ctx, 290, 120, 700, 470);
  ctx.textAlign = 'left';
  ctx.fillStyle = PAPER;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('How to curl at Northlight', 340, 172);
  ctx.font = '400 16.5px Arial, sans-serif';
  ctx.fillStyle = '#dcebf7';
  const lines = [
    'Aim — move the mouse: the skip’s broom is your line, the dotted',
    'path shows where the stone will curl to at the weight shown.',
    'Curl — Q / E (or the CURL buttons) chooses which way it bends.',
    'Weight — hold Space or the mouse, release to deliver. The meter',
    'marks guard, draw and take-out weight.',
    'Sweep — hold S, Shift or the mouse while your stone runs:',
    'sweeping straightens the line and carries it farther.',
    '',
    'Eight ends, six stones each. Closest stone to the button counts,',
    'and every stone nearer than the foe’s best adds a point. The team',
    'that scores gives up the hammer — last stone — next end.',
    'Guards in the free-guard zone cannot be removed by the first',
    'four stones. Stones crossing a side or back line leave play.',
    '',
    'H closes this card · M sound · R restart the match',
  ];
  lines.forEach((text, i) => ctx.fillText(text, 340, 212 + i * 25));
}

// ------------------------------------------------------------------ helpers

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Northlight Curling Club — match flow and input.
// Eight ends against the Aurora skip. You aim with the mouse, pick a turn
// with Q/E, set weight by holding and releasing, and sweep your stone home
// with S. The AI plans each reply by simulating candidate shots (ai.js);
// physics, scoring and the free-guard rule are the sport's own.

import {
  BUTTONS,
  DELIVERY,
  ENDS_IN_MATCH,
  SHEET,
  STONES_PER_TEAM,
  TEAMS,
  otherTeam,
  speedForPower,
} from './config.js';
import {
  anyStoneMoving,
  clamp,
  makeStone,
  previewPath,
  stepStones,
  stoneSpeed,
} from './physics.js';
import { applyHogLineRule, chooseAiShot, countScore } from './ai.js';
import { RinkAudio } from './audio.js';
import { DEMO_SCENES } from './demo-scenes.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const audio = new RinkAudio();

const state = {
  phase: 'menu',
  stones: [],
  end: 1,
  endsTotal: ENDS_IN_MATCH,
  stonesPerTeam: STONES_PER_TEAM,
  score: { red: 0, yellow: 0 },
  endScores: [],
  hammer: 'red',
  turn: 'yellow',
  aimAngle: 0,
  spin: 1,
  power: 0.4,
  charging: false,
  sweeping: false,
  delivered: null,
  message: '',
  hint: 'Click Play to start the match',
  trail: [],
  sparks: [],
  preview: [],
  help: false,
  muted: false,
  time: 0,
  countingIds: [],
  lastEndResult: null,
  winner: null,
  demo: false,
};

let aiTimer = 0;
let guardSnapshot = null;
const keysDown = new Set();
let mouseSweeping = false;
let buttonSweeping = false;

// ------------------------------------------------------------- match setup

function resetMatch() {
  state.stones = [];
  state.end = 1;
  state.score = { red: 0, yellow: 0 };
  state.endScores = [];
  state.hammer = 'red';
  state.winner = null;
  state.lastEndResult = null;
  startEnd();
  state.phase = 'menu';
  state.message = '';
  state.hint = 'Click Play to start the match';
}

function startEnd() {
  state.stones = [];
  state.trail = [];
  state.sparks = [];
  state.countingIds = [];
  state.delivered = null;
  state.sweeping = false;
  state.power = 0.4;
  state.aimAngle = 0;
  state.turn = otherTeam(state.hammer); // hammer throws last
  beginTurn();
}

function beginTurn() {
  if (state.turn === 'yellow') {
    state.phase = 'aiAim';
    aiTimer = 1.0;
    state.message = 'North is reading the house…';
    state.hint = 'The Aurora skip is planning its reply';
  } else {
    state.phase = 'aim';
    state.message = state.hammer === 'red' && stonesLeft('red') === 1
      ? 'Last stone — the hammer is yours'
      : 'Your stone: pick a line';
    state.hint = 'Aim, hold Space, release to deliver';
  }
  announce(state.message);
}

function stonesLeft(team) {
  return STONES_PER_TEAM - state.stones.filter((s) => s.team === team).length;
}

function endComplete() {
  return stonesLeft('red') === 0 && stonesLeft('yellow') === 0;
}

// --------------------------------------------------------------- delivering

function deliver(team, angle, power, spin) {
  const thrownBefore = state.stones.length;
  guardSnapshot = snapshotFreeGuards(team, thrownBefore);
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  const speed = speedForPower(clamp(power, 0, 1));
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.angle = spin * 0.4;
  state.stones.push(stone);
  state.delivered = stone;
  state.phase = 'sliding';
  state.charging = false;
  state.message = team === 'red' ? 'Stone away…' : `North plays the ${state.aiPlan ?? 'draw'}`;
  state.hint = team === 'red'
    ? 'Hold S to sweep it home'
    : 'Watch the line it takes';
  announce(state.message);
}

function snapshotFreeGuards(deliveringTeam, thrownBefore) {
  if (thrownBefore >= 4) return null;
  const foe = otherTeam(deliveringTeam);
  return state.stones
    .filter((s) => s.team === foe && !s.out && isFreeGuard(s))
    .map((s) => ({ id: s.id, x: s.x, y: s.y }));
}

function isFreeGuard(stone) {
  return (
    stone.x > SHEET.hogLineX &&
    stone.x < SHEET.houseX - SHEET.houseRings[0] &&
    Math.abs(stone.y - SHEET.centreY) < 150
  );
}

// The free-guard rule: in the first four stones, a guard in the zone cannot
// be removed from play. If it is knocked out, it goes back and the delivered
// stone is taken off — as the rule book has it.
function enforceFreeGuardRule() {
  if (!guardSnapshot || !state.delivered) return false;
  for (const saved of guardSnapshot) {
    const guard = state.stones.find((s) => s.id === saved.id);
    if (guard && guard.out) {
      guard.out = false;
      guard.x = saved.x;
      guard.y = saved.y;
      guard.vx = 0;
      guard.vy = 0;
      state.delivered.out = true;
      state.message = 'Free-guard rule: guard restored, stone removed';
      return true;
    }
  }
  return false;
}

function finishDelivery() {
  const hogged = state.delivered ? applyHogLineRule(state.stones, state.delivered) : false;
  const guarded = enforceFreeGuardRule();
  state.sweeping = false;
  audio.setSlideLevel(0, false);
  const deliveredTeam = state.turn;
  state.delivered = null;
  state.power = 0.4;

  if (endComplete()) {
    scoreEnd();
    return;
  }
  state.turn = otherTeam(state.turn);
  beginTurn();
  if (hogged) state.message = 'Hogged — short of the hog line, stone removed';
  else if (guarded) state.message = 'Free-guard rule: guard restored, stone removed';
  else state.message = commentaryAfterShot(deliveredTeam);
  announce(state.message);
}

function commentaryAfterShot(team) {
  const counting = countScore(state.stones);
  if (!counting.team) return 'House is empty — the end is wide open';
  const who = counting.team === 'red' ? 'You lie' : 'North lies';
  const noun = counting.points === 1 ? 'shot stone' : `${counting.points} counters`;
  const thrown = team === 'red' ? 'Nice weight.' : 'North answers.';
  return `${thrown} ${who} ${noun}.`;
}

function scoreEnd() {
  const result = countScore(state.stones);
  state.lastEndResult = result;
  const entry = { red: 0, yellow: 0 };
  if (result.team) {
    entry[result.team] = result.points;
    state.score[result.team] += result.points;
    state.hammer = otherTeam(result.team); // scoring team gives up the hammer
  }
  state.endScores[state.end - 1] = entry;
  state.countingIds = countingStoneIds();
  state.phase = 'endScore';
  state.message = result.team === null
    ? 'Blank end — hammer stays where it is'
    : `${TEAMS[result.team].name} scores ${result.points}`;
  state.hint = 'Click to continue';
  audio.chime(result.team === 'red');
  announce(state.message);
}

function countingStoneIds() {
  const ranked = state.stones
    .filter((s) => !s.out)
    .sort((a, b) => Math.hypot(a.x - SHEET.houseX, a.y - SHEET.centreY)
      - Math.hypot(b.x - SHEET.houseX, b.y - SHEET.centreY));
  const ids = [];
  const result = countScore(state.stones);
  if (!result.team) return ids;
  for (const stone of ranked) {
    if (stone.team !== result.team) break;
    ids.push(stone.id);
  }
  return ids;
}

function advanceAfterEnd() {
  if (state.end >= state.endsTotal) {
    state.phase = 'matchEnd';
    state.winner = state.score.red === state.score.yellow
      ? null
      : state.score.red > state.score.yellow ? 'red' : 'yellow';
    state.message = '';
    state.hint = 'Click Play Again for another match';
    audio.chime(state.winner === 'red');
    return;
  }
  state.end += 1;
  startEnd();
}

// ------------------------------------------------------------------- update

let lastTimestamp = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!state.demo) update(dt);
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}

function update(dt) {
  state.time += dt;
  decayEffects(dt);

  if (state.phase === 'aim' || state.phase === 'charge') {
    if (keysDown.has('arrowleft') || keysDown.has('a')) {
      state.aimAngle = clamp(state.aimAngle - dt * 0.09, -DELIVERY.maxAimAngle, DELIVERY.maxAimAngle);
    }
    if (keysDown.has('arrowright') || keysDown.has('d')) {
      state.aimAngle = clamp(state.aimAngle + dt * 0.09, -DELIVERY.maxAimAngle, DELIVERY.maxAimAngle);
    }
    if (state.charging) state.power = clamp(state.power + dt * 0.55, 0, 1);
    state.preview = previewPath(state.aimAngle, speedForPower(state.power), state.spin, state.stones);
  }

  if (state.phase === 'aiAim') {
    aiTimer -= dt;
    if (aiTimer <= 0) playAiShot();
  }

  if (state.phase === 'sliding') {
    updateSweeping();
    const impacts = stepStones(state.stones, dt, state.sweeping ? state.delivered?.id : null);
    for (const impact of impacts) {
      audio.clack(impact.strength);
      if (impact.strength > 0.18) {
        state.sparks.push({ x: impact.x, y: impact.y, life: 1, seed: Math.random() * 3 });
      }
    }
    if (state.sweeping && state.delivered) layBrushTrail();
    const speed = state.delivered ? stoneSpeed(state.delivered) : 0;
    audio.setSlideLevel(speed, state.sweeping);
    if (!anyStoneMoving(state.stones)) finishDelivery();
  }
}

function playAiShot() {
  const shot = chooseAiShot(
    state.stones,
    'yellow',
    state.hammer === 'yellow',
    stonesLeft('yellow'),
    Math.random,
  );
  state.aiPlan = shot.plan;
  state.aimAngle = shot.angle;
  state.spin = shot.spin;
  state.power = clamp(shot.power, 0, 1);
  deliver('yellow', shot.angle, state.power, shot.spin);
}

function updateSweeping() {
  if (!state.delivered) {
    state.sweeping = false;
    return;
  }
  if (state.turn === 'red') {
    state.sweeping = keysDown.has('s') || keysDown.has('shift') || mouseSweeping || buttonSweeping;
  } else {
    // North's sweepers work a draw that is dying short of the house.
    const stone = state.delivered;
    state.sweeping = state.power < 0.55
      && stone.x > SHEET.hogLineX
      && stone.x < SHEET.houseX - 120
      && stoneSpeed(stone) < 190;
  }
}

let trailClock = 0;
function layBrushTrail() {
  trailClock -= 1;
  if (trailClock > 0) return;
  trailClock = 3;
  const stone = state.delivered;
  state.trail.push({
    x: stone.x + stone.vx * 0.09,
    y: stone.y + stone.vy * 0.09,
    angle: Math.atan2(stone.vy, stone.vx),
    life: 1,
  });
  if (state.trail.length > 90) state.trail.shift();
}

function decayEffects(dt) {
  for (const mark of state.trail) mark.life -= dt * 0.16;
  state.trail = state.trail.filter((m) => m.life > 0.25);
  for (const spark of state.sparks) spark.life -= dt * 2.6;
  state.sparks = state.sparks.filter((s) => s.life > 0);
}

function announce(text) {
  statusLine.textContent = text;
}

// -------------------------------------------------------------------- input

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

function buttonAt(point) {
  return BUTTONS.find(
    (b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h,
  );
}

canvas.addEventListener('mousemove', (event) => {
  const point = canvasPoint(event);
  if (state.phase === 'aim' || state.phase === 'charge') {
    const aimY = clamp(point.y, SHEET.top + 30, SHEET.bottom - 30);
    state.aimAngle = clamp(
      Math.atan2(aimY - SHEET.centreY, SHEET.houseX - SHEET.hackX),
      -DELIVERY.maxAimAngle,
      DELIVERY.maxAimAngle,
    );
  }
});

canvas.addEventListener('mousedown', (event) => {
  audio.ensureStarted();
  const point = canvasPoint(event);
  const button = buttonAt(point);
  if (button) {
    pressButton(button.id, true);
    return;
  }
  if (state.phase === 'menu') {
    if (point.x > 510 && point.x < 770 && point.y > 398 && point.y < 454) startMatch();
    return;
  }
  if (state.phase === 'endScore') {
    advanceAfterEnd();
    return;
  }
  if (state.phase === 'matchEnd') {
    if (point.x > 520 && point.x < 760 && point.y > 462 && point.y < 510) {
      resetMatch();
      startMatch();
    }
    return;
  }
  if (state.phase === 'aim') {
    state.phase = 'charge';
    state.charging = true;
    state.power = 0.05;
  } else if (state.phase === 'sliding') {
    mouseSweeping = true;
  }
});

window.addEventListener('mouseup', () => {
  buttonSweeping = false;
  mouseSweeping = false;
  if (state.phase === 'charge' && state.charging) {
    deliver('red', state.aimAngle, state.power, state.spin);
  }
});

function pressButton(id, down) {
  if (id === 'curl-left') state.spin = -1;
  else if (id === 'curl-right') state.spin = 1;
  else if (id === 'sweep') buttonSweeping = down;
  else if (id === 'help') state.help = !state.help;
  else if (id === 'sound') state.muted = audio.toggleMute();
}

function startMatch() {
  state.end = 1;
  state.score = { red: 0, yellow: 0 };
  state.endScores = [];
  state.hammer = 'red';
  startEnd();
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keysDown.add(key);
  audio.ensureStarted();
  if (key === 'q') state.spin = -1;
  else if (key === 'e') state.spin = 1;
  else if (key === 'h') state.help = !state.help;
  else if (key === 'm') state.muted = audio.toggleMute();
  else if (key === 'r') {
    resetMatch();
    startMatch();
  } else if (key === ' ') {
    event.preventDefault();
    if (state.phase === 'menu') startMatch();
    else if (state.phase === 'endScore') advanceAfterEnd();
    else if (state.phase === 'aim' && !state.charging) {
      state.phase = 'charge';
      state.charging = true;
      state.power = 0.05;
    }
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keysDown.delete(key);
  if (key === ' ' && state.phase === 'charge' && state.charging) {
    deliver('red', state.aimAngle, state.power, state.spin);
  }
});

// --------------------------------------------------------------------- boot

resetMatch();

const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName && DEMO_SCENES[shotName]) {
  state.demo = true;
  state.time = 1.35;
  DEMO_SCENES[shotName](state);
  if (state.phase === 'aim') {
    state.preview = previewPath(state.aimAngle, speedForPower(state.power), state.spin, state.stones);
  }
  announce(state.message);
}

requestAnimationFrame(frame);

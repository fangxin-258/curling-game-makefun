// Northlight Curling Club — stone physics: sliding, curl, sweeping, collisions.
// Pure functions over plain stone objects, so the AI can simulate whole shots
// on cloned stones and the aiming guide can preview the same path the stone
// will really take.

import { ICE, SHEET, STONE_RADIUS } from './config.js';

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    spin: 0,       // -1 curls up-sheet, +1 curls down-sheet
    angle: 0,      // handle rotation, for drawing
    out: false,    // removed from play (side line, back line, hog line)
    touched: false, // has made contact during this delivery
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.centreY);
}

export function isInHouse(stone) {
  return !stone.out && distanceToButton(stone) <= SHEET.houseRings[0] + STONE_RADIUS;
}

// Advance every moving stone by dt seconds. `sweepingId` is the delivered
// stone being swept, or null. Returns impact events for sound and sparks:
// { x, y, strength } with strength 0..1.
export function stepStones(stones, dt, sweepingId = null) {
  const impacts = [];
  for (const stone of stones) {
    if (stone.out) continue;
    const speed = stoneSpeed(stone);
    if (speed <= 0) continue;
    slideStone(stone, dt, stone.id === sweepingId);
  }
  resolveCollisions(stones, impacts);
  for (const stone of stones) {
    if (!stone.out) applySheetBoundaries(stone);
  }
  return impacts;
}

// One stone's slide: friction along its travel, plus the sideways bend its
// rotation bites into the ice. The bend grows as the stone slows — that late
// curl is the whole art of the draw — and sweeping straightens and extends it.
function slideStone(stone, dt, swept) {
  let speed = stoneSpeed(stone);
  if (speed <= ICE.stopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    return;
  }
  const dirX = stone.vx / speed;
  const dirY = stone.vy / speed;

  const friction = ICE.friction * (swept ? ICE.sweptFrictionScale : 1);
  const lateCurl = Math.min(1.7, Math.max(0.35, 190 / (speed + 70)));
  const curlAccel = stone.spin * ICE.curlStrength * lateCurl * (swept ? ICE.sweptCurlScale : 1);

  // Perpendicular to travel, in the direction of the stone's rotation.
  stone.vx += (-dirY * curlAccel - dirX * friction) * dt;
  stone.vy += (dirX * curlAccel - dirY * friction) * dt;

  speed = stoneSpeed(stone);
  if (speed <= ICE.stopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    return;
  }
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt * 0.9;
}

// Equal-mass elastic collisions with a whisper of energy loss: a centre hit
// transfers almost everything (the take-out), a glancing hit splits the
// stones apart (the raise and the roll).
function resolveCollisions(stones, impacts) {
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.out) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.out) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = STONE_RADIUS * 2;
      if (dist === 0 || dist >= minDist) continue;

      const nx = dx / dist;
      const ny = dy / dist;
      // Separate the overlap so stones never sit inside each other.
      const push = (minDist - dist) / 2;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;

      const relative = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (relative <= 0) continue;
      const impulse = (relative * (1 + ICE.restitution)) / 2;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;
      // A struck stone picks up a hint of the striker's rotation.
      b.spin = clamp(b.spin + a.spin * 0.25, -1, 1);
      a.touched = true;
      b.touched = true;
      impacts.push({
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        strength: Math.min(1, relative / 420),
      });
    }
  }
}

// Stones that cross a side line or the back line leave play at once.
function applySheetBoundaries(stone) {
  if (
    stone.y - STONE_RADIUS < SHEET.top ||
    stone.y + STONE_RADIUS > SHEET.bottom ||
    stone.x - STONE_RADIUS > SHEET.backLineX
  ) {
    stone.out = true;
    stone.vx = 0;
    stone.vy = 0;
  }
}

export function anyStoneMoving(stones) {
  return stones.some((s) => !s.out && stoneSpeed(s) > 0);
}

// Run a cloned position to rest: the AI's crystal ball and the aiming
// guide's dotted line both read the same future the real stone will live.
export function simulateToRest(stones, sweepingId = null, maxSeconds = 14) {
  const dt = 1 / 120;
  let elapsed = 0;
  while (anyStoneMoving(stones) && elapsed < maxSeconds) {
    stepStones(stones, dt, sweepingId);
    elapsed += dt;
  }
  return stones;
}

// The dotted preview path for a delivery about to be played.
export function previewPath(angle, speed, spin, existingStones) {
  const ghost = makeStone('red', SHEET.hackX, SHEET.centreY);
  ghost.vx = Math.cos(angle) * speed;
  ghost.vy = Math.sin(angle) * speed;
  ghost.spin = spin;
  const world = [...cloneStones(existingStones), ghost];
  const points = [];
  const dt = 1 / 60;
  for (let step = 0; step < 60 * 12; step++) {
    stepStones(world, dt, null);
    if (step % 7 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.out || stoneSpeed(ghost) === 0) break;
  }
  points.push({ x: ghost.x, y: ghost.y, rest: true });
  return points;
}

export function clamp(value, lo, hi) {
  return Math.min(hi, Math.max(lo, value));
}

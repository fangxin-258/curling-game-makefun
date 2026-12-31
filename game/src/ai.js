// Northlight Curling Club — the Aurora skip: an AI opponent that plans.
// It does not aim at a script. For every candidate delivery (line, weight,
// turn) it simulates the whole shot on cloned stones — curl, collisions,
// rolls and all — then scores the position it would leave, the way a skip
// reads the house: shot stone first, then counters, guards and the hammer.

import { SHEET, STONES_PER_TEAM, speedForPower } from './config.js';
import {
  cloneStones,
  distanceToButton,
  isInHouse,
  makeStone,
  simulateToRest,
} from './physics.js';

// Stones ranked by closeness to the button, best first.
export function rankedHouseStones(stones) {
  return stones
    .filter((s) => isInHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
}

// Who is counting, and how many: the scoring rule of the sport.
export function countScore(stones) {
  const ranked = rankedHouseStones(stones);
  if (ranked.length === 0) return { team: null, points: 0 };
  const team = ranked[0].team;
  let points = 0;
  for (const stone of ranked) {
    if (stone.team !== team) break;
    points++;
  }
  return { team, points };
}

function isGuard(stone) {
  return (
    !stone.out &&
    stone.x > SHEET.hogLineX &&
    stone.x < SHEET.houseX - SHEET.houseRings[0] &&
    Math.abs(stone.y - SHEET.centreY) < 120
  );
}

// How good a resting position is for `team`, in rough "points of advantage".
// Shot stone and counters dominate; guards matter most with the hammer,
// because the last stone can hide behind them.
export function evaluatePosition(stones, team, hasHammer, stonesLeft) {
  const foe = team === 'red' ? 'yellow' : 'red';
  const ranked = rankedHouseStones(stones);
  let value = 0;

  if (ranked.length > 0) {
    const counting = countScore(stones);
    value += (counting.team === team ? 1 : -1) * (2.2 + counting.points * 1.5);
    // Closeness of the shot stone, and buried stones the foe cannot shift.
    const shot = ranked[0];
    value += (shot.team === team ? 1 : -1) * (1 - distanceToButton(shot) / 160);
    for (const stone of ranked) {
      const buried = stones.some(
        (g) => g.team === stone.team && isGuard(g) && Math.abs(g.y - stone.y) < 34 && g.x < stone.x,
      );
      if (buried) value += stone.team === team ? 0.55 : -0.55;
    }
  }

  const myGuards = stones.filter((s) => s.team === team && isGuard(s)).length;
  const foeGuards = stones.filter((s) => s.team === foe && isGuard(s)).length;
  value += (myGuards - foeGuards) * (hasHammer ? 0.5 : 0.22);

  // With the hammer and stones running out, an empty house is a fine blank;
  // without it, leaving the foe counting is the thing to avoid.
  if (stonesLeft <= 1 && ranked.length === 0) value += hasHammer ? 0.8 : -0.4;
  return value;
}

// Try a grid of deliveries against the live position and keep the best.
// Returns { angle, power, spin, plan } where plan names the shot for the
// commentary line: draw, take-out, guard, freeze or hit-and-roll.
export function chooseAiShot(stones, team, hasHammer, stonesLeft, rng) {
  const foe = team === 'red' ? 'yellow' : 'red';
  const rankedBefore = rankedHouseStones(stones);
  const foeShot = rankedBefore.find((s) => s.team === foe);
  let best = null;

  for (const spin of [-1, 1]) {
    for (let angleStep = -12; angleStep <= 12; angleStep++) {
      const angle = angleStep * 0.011;
      for (let powerStep = 0; powerStep <= 16; powerStep++) {
        const power = 0.18 + powerStep * 0.045;
        const world = cloneStones(stones);
        const delivered = makeStone(team, SHEET.hackX, SHEET.centreY);
        const speed = speedForPower(power);
        delivered.vx = Math.cos(angle) * speed;
        delivered.vy = Math.sin(angle) * speed;
        delivered.spin = spin;
        world.push(delivered);
        simulateToRest(world);
        applyHogLineRule(world, delivered);
        const value = evaluatePosition(world, team, hasHammer, stonesLeft);
        if (!best || value > best.value) {
          best = { angle, power, spin, value, world, delivered };
        }
      }
    }
  }

  // Human hands are not perfect: a little line and weight error, less of it
  // when the shot is a straightforward take-out.
  const wobble = foeShot && best.power > 0.6 ? 0.5 : 1;
  best.angle += (rng() - 0.5) * 0.017 * wobble;
  best.power += (rng() - 0.5) * 0.042 * wobble;
  best.plan = nameTheShot(best, foeShot, stonesLeft, hasHammer);
  return best;
}

function nameTheShot(shot, foeShot, stonesLeft, hasHammer) {
  if (shot.power > 0.72) return foeShot ? 'take-out' : 'clearing hit';
  if (shot.power < 0.34) return 'guard';
  if (foeShot && shot.delivered && !shot.delivered.out && isInHouse(shot.delivered)) {
    return 'freeze';
  }
  if (stonesLeft === 1 && hasHammer) return 'draw for the end';
  return 'draw';
}

// A delivered stone that stops short of the hog line without touching
// anything never entered play. Shared by the live game and the AI's sims.
export function applyHogLineRule(stones, delivered) {
  const live = stones.find((s) => s.id === delivered.id) ?? delivered;
  if (!live.out && !live.touched && live.x + 15 < SHEET.hogLineX) {
    live.out = true;
    return true;
  }
  return false;
}

export function stonesThrown(stones, team) {
  return stones.filter((s) => s.team === team).length;
}

export function stonesRemaining(stones, team) {
  return STONES_PER_TEAM - stonesThrown(stones, team);
}

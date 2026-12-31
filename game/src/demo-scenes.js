// Northlight Curling Club — staged positions for screenshots and practice.
// Each scene is a real game state rendered by the same code as a live match:
// ?shot=cover, ?shot=aim, ?shot=takeout and ?shot=score are the four frames
// in screenshots/, taken from these positions in a browser.

import { SHEET } from './config.js';
import { makeStone } from './physics.js';

function placed(team, dx, dy, angle = 0.4) {
  const stone = makeStone(team, SHEET.houseX + dx, SHEET.centreY + dy);
  stone.angle = angle;
  stone.touched = true;
  return stone;
}

function brushTrailBehind(x, y, count = 16) {
  const trail = [];
  for (let i = 0; i < count; i++) {
    trail.push({
      x: x - i * 22,
      y: y + Math.sin(i * 0.9) * 7 - i * 1.6,
      angle: 0.06,
      life: 1 - i / (count + 4),
    });
  }
  return trail;
}

// Cover frame: mid-end, your draw running with both sweepers on it, guards
// up, stones from both teams in the house, hammer and score on the board.
export function coverScene(state) {
  state.end = 4;
  state.score = { red: 4, yellow: 3 };
  state.endScores = [
    { red: 2, yellow: 0 },
    { red: 0, yellow: 2 },
    { red: 2, yellow: 1 },
  ];
  state.hammer = 'red';
  state.turn = 'red';
  state.phase = 'sliding';
  state.message = 'Sweep! Hold the line to the button…';
  state.hint = 'Holding S to sweep the draw home';
  const running = makeStone('red', 684, SHEET.centreY - 22);
  running.vx = 205;
  running.vy = 12;
  running.spin = 1;
  running.angle = 0.8;
  state.stones = [
    placed('yellow', -248, -74, 0.2), // centre guard
    placed('red', -204, 98, 1.1),     // corner guard
    placed('yellow', -18, -30, 0.7),  // shot stone, top of the four-foot
    placed('red', 26, 20, 2.0),
    placed('yellow', 58, -58, 1.4),
    placed('red', -64, 44, 0.1),
    placed('yellow', 96, 40, 2.6),
    running,
  ];
  state.delivered = running;
  state.sweeping = true;
  state.trail = brushTrailBehind(running.x - 26, running.y + 8, 18);
  state.power = 0.42;
  state.spin = 1;
}

// Aiming frame: the dotted curl line bending around the guard, weight set
// to draw, skip's broom on the line.
export function aimScene(state) {
  state.end = 2;
  state.score = { red: 2, yellow: 2 };
  state.endScores = [{ red: 2, yellow: 0 }, { red: 0, yellow: 2 }];
  state.hammer = 'yellow';
  state.turn = 'red';
  state.phase = 'aim';
  state.message = 'Draw around the guard to the button';
  state.hint = 'Aim low, curl up to the button';
  state.aimAngle = 0.1;
  state.spin = -1;
  state.power = 0.48;
  state.stones = [
    placed('yellow', -232, -6, 0.3),
    placed('red', -188, 88, 1.2),
    placed('yellow', 8, -14, 0.9),
    placed('red', 66, 52, 2.2),
    placed('yellow', -52, 66, 1.7),
    placed('red', -150, 128, 0.6),
  ];
  state.trail = brushTrailBehind(612, SHEET.centreY + 58, 10);
}

// Take-out frame: your stone arriving with weight, North's shot stone about
// to leave the house, impact sparks flying.
export function takeoutScene(state) {
  state.end = 6;
  state.score = { red: 5, yellow: 5 };
  state.endScores = [
    { red: 2, yellow: 0 },
    { red: 0, yellow: 2 },
    { red: 1, yellow: 0 },
    { red: 0, yellow: 3 },
    { red: 2, yellow: 0 },
  ];
  state.hammer = 'yellow';
  state.turn = 'red';
  state.phase = 'sliding';
  state.message = 'Take-out weight — clear the shot stone!';
  state.hint = 'Centre hit: shooter stays, yellow goes';
  const shooter = makeStone('red', SHEET.houseX - 34, SHEET.centreY - 18);
  shooter.vx = 330;
  shooter.vy = 26;
  shooter.spin = -1;
  shooter.angle = 1.9;
  const target = placed('yellow', -2, -12, 0.6);
  target.vx = 150;
  target.vy = 18;
  state.stones = [
    placed('yellow', -226, 42, 0.4),
    placed('red', 30, 34, 2.4),
    placed('yellow', 72, -64, 1.3),
    placed('red', -78, -70, 0.8),
    placed('red', -262, -104, 1.9),
    target,
    shooter,
  ];
  state.delivered = shooter;
  state.sweeping = false;
  state.trail = brushTrailBehind(shooter.x - 30, shooter.y + 6, 14);
  state.sparks = [
    { x: SHEET.houseX - 16, y: SHEET.centreY - 15, life: 0.95, seed: 0.4 },
  ];
  state.power = 0.86;
  state.spin = -1;
}

// Scoring frame: end complete, counting stones ringed in gold, hammer
// changing hands on the board.
export function scoreScene(state) {
  state.end = 5;
  state.score = { red: 7, yellow: 4 };
  state.endScores = [
    { red: 2, yellow: 0 },
    { red: 0, yellow: 2 },
    { red: 2, yellow: 0 },
    { red: 0, yellow: 2 },
    { red: 3, yellow: 0 },
  ];
  state.hammer = 'yellow';
  state.turn = 'yellow';
  state.phase = 'endScore';
  state.message = 'Three red counters — a steal of three!';
  state.hint = 'Click for the next end';
  state.lastEndResult = { team: 'red', points: 3 };
  const counters = [
    placed('red', -6, -8, 0.5),
    placed('red', 24, 18, 1.6),
    placed('red', -38, 30, 2.5),
  ];
  const removed = (team) => {
    const stone = placed(team, 300, 0, 0);
    stone.out = true;
    return stone;
  };
  state.stones = [
    placed('yellow', -214, -70, 0.2),
    placed('yellow', 64, -44, 1.1),
    placed('yellow', 88, 58, 2.1),
    placed('red', -96, -84, 0.9),
    ...counters,
    removed('red'),
    removed('red'),
    removed('yellow'),
    removed('yellow'),
    removed('yellow'),
  ];
  state.countingIds = counters.map((s) => s.id);
  state.trail = brushTrailBehind(700, SHEET.centreY - 52, 12);
  state.power = 0.4;
  state.spin = 1;
}

export const DEMO_SCENES = {
  cover: coverScene,
  aim: aimScene,
  takeout: takeoutScene,
  score: scoreScene,
};

// Northlight Curling Club — sheet geometry, teams and tuning constants.
// One clear job: every number the rest of the game agrees on lives here.

export const VIEW = { width: 1280, height: 720 };

// The sheet, seen from above. Stones are delivered from the hack on the left
// toward the house on the right. Distances are canvas pixels, tuned for feel
// rather than survey accuracy: the house and stones are drawn generously so
// the position reads at a glance.
export const SHEET = {
  left: 56,
  top: 96,
  right: 1224,
  bottom: 612,
  get centreY() { return (this.top + this.bottom) / 2; },
  hackX: 158,
  hogLineX: 438,
  houseX: 1008,
  teeLineX: 1008,
  backLineX: 1146,
  houseRings: [118, 80, 44, 15], // 12-foot, 8-foot, 4-foot, button
};

export const STONE_RADIUS = 15;
export const STONES_PER_TEAM = 6;
export const ENDS_IN_MATCH = 8;

// Ice physics. A draw-weight stone leaves the hand near 330 px/s and the
// sheet's friction stops it on the button; take-out weight is far livelier.
export const ICE = {
  friction: 62,          // px/s^2 of sliding deceleration on unswept ice
  sweptFrictionScale: 0.68, // sweeping polishes the pebble: the stone runs on
  sweptCurlScale: 0.4,      // ...and holds a straighter line while it does
  curlStrength: 5.4,        // lateral bend from the stone's rotation
  restitution: 0.92,        // stone-on-stone liveliness
  stopSpeed: 4,             // below this a stone is at rest
};

export const DELIVERY = {
  minSpeed: 175,
  maxSpeed: 565,
  maxAimAngle: 0.17, // radians either side of the centre line
  // Where the named weights sit on the power meter, so the weight a player
  // sets is the shot they meant to play.
  weightMarks: [
    { name: 'GUARD', power: 0.25 },
    { name: 'DRAW', power: 0.40 },
    { name: 'TAKE-OUT', power: 0.84 },
  ],
};

export const TEAMS = {
  red: {
    id: 'red',
    name: 'YOU',
    club: 'Ember Reds',
    handle: '#c1272d',
    handleDark: '#7e161c',
    handleLight: '#f0645a',
  },
  yellow: {
    id: 'yellow',
    name: 'NORTH',
    club: 'Aurora Yellows',
    handle: '#e9a812',
    handleDark: '#9a6a05',
    handleLight: '#ffd94d',
  },
};

export function otherTeam(teamId) {
  return teamId === 'red' ? 'yellow' : 'red';
}

// Bottom-HUD buttons, shared by the renderer (which draws them) and the
// input handler (which hit-tests them).
export const BUTTONS = [
  { id: 'curl-left', label: '⟲ CURL', x: 596, y: 664, w: 92, h: 40 },
  { id: 'curl-right', label: 'CURL ⟳', x: 696, y: 664, w: 92, h: 40 },
  { id: 'sweep', label: 'SWEEP!', x: 800, y: 664, w: 118, h: 40 },
  { id: 'help', label: 'HELP', x: 1032, y: 664, w: 82, h: 40 },
  { id: 'sound', label: 'SOUND', x: 1122, y: 664, w: 92, h: 40 },
];

export function speedForPower(power) {
  return DELIVERY.minSpeed + (DELIVERY.maxSpeed - DELIVERY.minSpeed) * power;
}

export function powerForSpeed(speed) {
  return (speed - DELIVERY.minSpeed) / (DELIVERY.maxSpeed - DELIVERY.minSpeed);
}

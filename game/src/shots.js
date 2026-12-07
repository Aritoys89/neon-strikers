// NEON STRIKERS — deterministic screenshot staging.
// ?shot=cover|action|power|fulltime freezes one exact frame, so the four
// screenshots are a silent trailer: cover, hero action, the twist, the payoff.
// Every staged state is built from fixed numbers, never from live play.

import { BALL, GOAL, PITCH, PLAYER, TEAMS } from './config.js';

export const SHOT_NAMES = ['cover', 'action', 'power', 'fulltime'];

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot || !SHOT_NAMES.includes(shot)) return null;
  return shot;
}

// Place every player on the pitch for a shot: the caller hands in exact
// coordinates, and this lays them out by role and team.
function placePlayers(game, layout) {
  for (const player of game.players) {
    const spot = layout[player.team]?.[player.role];
    if (!spot) continue;
    player.x = spot.x;
    player.y = spot.y;
    player.vx = spot.vx ?? 0;
    player.vy = spot.vy ?? 0;
    player.facingX = spot.facingX ?? (TEAMS[player.team].attacksRight ? 1 : -1);
    player.facingY = spot.facingY ?? 0;
    player.stamina = spot.stamina ?? 100;
  }
}

function setBall(game, x, y, vx, vy, vz, superShot, trail) {
  const ball = game.ball;
  ball.owner = null;
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vx = vx;
  ball.vy = vy;
  ball.vz = vz;
  ball.superShot = superShot;
  ball.trail = trail ?? [];
}

function trailLine(x0, y0, x1, y1, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, z: 18 * t });
  }
  return pts;
}

export function stageShot(game, shot) {
  game.paused = false;
  game.showHelp = false;
  game.particles = [];
  game.crowdExcite = 0;
  game.banner = null;
  game.bannerSub = null;
  game.shakeTime = 0;

  if (shot === 'cover') {
    // The most exciting complete moment: NEON 1-0 up, a striker shaping to
    // shoot, the keeper set, both teams in frame, clock running.
    game.phase = 'play';
    game.clock = 47;
    game.score = { magenta: 1, cyan: 0 };
    game.charge = 72;
    placePlayers(game, {
      magenta: {
        goalie: { x: PITCH.left + 30, y: GOAL.centerY, facingX: 1 },
        defender: { x: 380, y: 560, facingX: 1, facingY: -0.4 },
        midfielder: { x: 560, y: 250, facingX: 1, facingY: 0.3, vx: 60, vy: 20 },
        forward: { x: 905, y: 388, facingX: 1, vx: 120, vy: 0 },
      },
      cyan: {
        goalie: { x: PITCH.right - 30, y: GOAL.centerY + 12, facingX: -1 },
        defender: { x: 1010, y: 300, facingX: -1, facingY: 0.4, vx: -70, vy: 30 },
        midfielder: { x: 780, y: 520, facingX: -1, facingY: -0.3, vx: -50, vy: -20 },
        forward: { x: 620, y: 430, facingX: -1, vx: -40, vy: 10 },
      },
    });
    const striker = game.players.find((p) => p.team === 'magenta' && p.role === 'forward');
    game.ball.owner = striker;
    game.ball.x = striker.x + 24;
    game.ball.y = striker.y;
    game.ball.superShot = false;
    game.controlled = striker;
    striker.controlled = true;
    game.titleOverlay = true;
    return;
  }

  if (shot === 'action') {
    // A pass frozen mid-flight: the ball travels between two magenta shirts
    // while a cyan presser closes in.
    game.phase = 'play';
    game.clock = 83;
    game.score = { magenta: 1, cyan: 1 };
    game.charge = 30;
    placePlayers(game, {
      magenta: {
        goalie: { x: PITCH.left + 30, y: GOAL.centerY, facingX: 1 },
        defender: { x: 330, y: 300, facingX: 1, facingY: 0.3 },
        midfielder: { x: 520, y: 470, facingX: 1, facingY: -0.5, vx: 90, vy: -40 },
        forward: { x: 900, y: 330, facingX: 1, vx: 110, vy: -20 },
      },
      cyan: {
        goalie: { x: PITCH.right - 30, y: GOAL.centerY - 8, facingX: -1 },
        defender: { x: 640, y: 380, facingX: -1, vx: -140, vy: 0 },
        midfielder: { x: 860, y: 480, facingX: -1, facingY: -0.3, vx: -60, vy: -20 },
        forward: { x: 760, y: 250, facingX: -1, facingY: 0.5 },
      },
    });
    setBall(game, 640, 420, 620, -160, 26, false, trailLine(520, 470, 640, 420, 6));
    const passer = game.players.find((p) => p.team === 'magenta' && p.role === 'midfielder');
    game.controlled = passer;
    passer.controlled = true;
    game.titleOverlay = false;
    return;
  }

  if (shot === 'power') {
    // The twist, visible: a fully charged super shot with its glowing light
    // trail, the screen mid-shake, the crowd on its feet.
    game.phase = 'play';
    game.clock = 31;
    game.score = { magenta: 2, cyan: 1 };
    game.charge = 100;
    game.crowdExcite = 0.85;
    game.shakeTime = 0.18;
    game.shakeDuration = 0.3;
    game.shakeMagnitude = 9;
    placePlayers(game, {
      magenta: {
        goalie: { x: PITCH.left + 30, y: GOAL.centerY, facingX: 1 },
        defender: { x: 420, y: 540, facingX: 1, facingY: -0.4 },
        midfielder: { x: 640, y: 260, facingX: 1, facingY: 0.4, vx: 80, vy: 30 },
        forward: { x: 880, y: 388, facingX: 1, facingY: 0, vx: 200, vy: 0, stamina: 58 },
      },
      cyan: {
        goalie: { x: PITCH.right - 30, y: GOAL.centerY + 20, facingX: -1, vx: -120, vy: 60 },
        defender: { x: 1010, y: 300, facingX: -1, facingY: 0.5, vx: -90, vy: 40 },
        midfielder: { x: 790, y: 510, facingX: -1, facingY: -0.4, vx: -70, vy: -30 },
        forward: { x: 700, y: 300, facingX: -1, facingY: 0.5 },
      },
    });
    setBall(game, 1005, 372, 980, -60, 60, true, trailLine(880, 388, 1005, 372, 12));
    const shooter = game.players.find((p) => p.team === 'magenta' && p.role === 'forward');
    game.controlled = shooter;
    shooter.controlled = true;
    game.titleOverlay = false;
    // A burst of grass and light where the shot left the boot.
    for (let i = 0; i < 26; i++) {
      game.particles.push({
        x: 880 + (Math.random() - 0.5) * 40,
        y: 388 + (Math.random() - 0.5) * 30,
        vx: 0,
        vy: 0,
        size: 3 + Math.random() * 5,
        color: i % 2 ? '#ffd166' : '#ff2e88',
        life: 0.9,
        maxLife: 1,
      });
    }
    return;
  }

  // fulltime: the payoff — the end screen with the result, confetti falling.
  game.phase = 'fulltime';
  game.clock = 0;
  game.score = { magenta: 3, cyan: 2 };
  game.charge = 0;
  game.crowdExcite = 1;
  placePlayers(game, {
    magenta: {
      goalie: { x: PITCH.left + 60, y: GOAL.centerY + 40, facingX: 1 },
      defender: { x: 480, y: 540, facingX: 1 },
      midfielder: { x: 620, y: 300, facingX: 1 },
      forward: { x: 760, y: 420, facingX: 1 },
    },
    cyan: {
      goalie: { x: PITCH.right - 60, y: GOAL.centerY - 40, facingX: -1 },
      defender: { x: 820, y: 300, facingX: -1 },
      midfielder: { x: 700, y: 520, facingX: -1 },
      forward: { x: 560, y: 440, facingX: -1 },
    },
  });
  game.ball.x = PITCH.centerX;
  game.ball.y = PITCH.centerY;
  game.ball.owner = null;
  game.ball.vx = 0;
  game.ball.vy = 0;
  game.ball.trail = [];
  const captain = game.players.find((p) => p.team === 'magenta' && p.role === 'forward');
  game.controlled = captain;
  captain.controlled = true;
  game.titleOverlay = false;
  const confettiColors = ['#ff2e88', '#ffd166', '#19d3ff', '#ffffff', '#95ff8a'];
  for (let i = 0; i < 90; i++) {
    game.particles.push({
      x: 80 + Math.random() * 1120,
      y: 120 + Math.random() * 420,
      vx: 0,
      vy: 0,
      size: 4 + Math.random() * 6,
      color: confettiColors[i % confettiColors.length],
      life: 1,
      maxLife: 1,
    });
  }
}

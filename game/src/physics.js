// NEON STRIKERS — ball and player physics: rolling, lift, bounces, goals.
// Pure functions over plain state objects; no drawing and no input here.

import { BALL, GOAL, PITCH, PLAYER, TEAMS } from './config.js';

export function createBall() {
  return {
    x: PITCH.centerX,
    y: PITCH.centerY,
    z: 0, // height above the grass; a shot lifts it, gravity brings it back
    vx: 0,
    vy: 0,
    vz: 0,
    owner: null, // the player currently dribbling it, or null while it travels
    lastTouch: null,
    trail: [], // recent positions, drawn as a glowing trail on super shots
    superShot: false,
  };
}

export function createPlayer(team, role, homeX, homeY, number) {
  return {
    team,
    role, // 'goalie' | 'defender' | 'midfielder' | 'forward'
    number,
    x: homeX,
    y: homeY,
    homeX,
    homeY,
    vx: 0,
    vy: 0,
    facingX: TEAMS[team].attacksRight ? 1 : -1,
    facingY: 0,
    stamina: PLAYER.staminaMax,
    tackleCooldown: 0,
    passCooldown: 0,
    controlled: false,
    sprinting: false,
  };
}

export function clampToPitch(player) {
  const r = PLAYER.radius;
  player.x = Math.max(PITCH.left + r, Math.min(PITCH.right - r, player.x));
  player.y = Math.max(PITCH.top + r, Math.min(PITCH.bottom - r, player.y));
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// A free ball rolls, slows, lifts and falls, and bounces off the pitch edges
// and the goal posts. Returns 'goal-magenta' | 'goal-cyan' | null.
export function stepBall(ball, dt) {
  if (ball.owner) return null;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= BALL.gravity * dt;
  if (ball.z <= 0) {
    if (ball.vz < -140) ball.vz = -ball.vz * 0.45; // a small bounce off the grass
    else {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  const damp = Math.pow(1 - BALL.frictionPerSecond, dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Trail for the glowing super-shot streak (and a faint one on any fast ball).
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  const r = BALL.radius;
  // Top and bottom touchlines: the ball bounces back, so play never stalls.
  if (ball.y < PITCH.top + r) {
    ball.y = PITCH.top + r;
    ball.vy = Math.abs(ball.vy) * 0.7;
  }
  if (ball.y > PITCH.bottom - r) {
    ball.y = PITCH.bottom - r;
    ball.vy = -Math.abs(ball.vy) * 0.7;
  }
  // Goal mouths: inside the mouth the ball crosses the line and scores.
  const inMouth = ball.y > GOAL.mouthTop && ball.y < GOAL.mouthBottom;
  if (ball.x < PITCH.left + r) {
    if (inMouth && ball.z < 60) return 'goal-cyan'; // the left goal is magenta's: cyan scored
    ball.x = PITCH.left + r;
    ball.vx = Math.abs(ball.vx) * 0.7;
  }
  if (ball.x > PITCH.right - r) {
    if (inMouth && ball.z < 60) return 'goal-magenta'; // the right goal is cyan's: magenta scored
    ball.x = PITCH.right - r;
    ball.vx = -Math.abs(ball.vx) * 0.7;
  }
  return null;
}

// Steer one player toward a target at a capped speed, with acceleration.
export function movePlayerToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx *= Math.pow(0.001, dt);
    player.vy *= Math.pow(0.001, dt);
    return;
  }
  const wantX = (dx / dist) * speed;
  const wantY = (dy / dist) * speed;
  player.vx += (wantX - player.vx) * Math.min(1, (PLAYER.accel / speed) * dt);
  player.vy += (wantY - player.vy) * Math.min(1, (PLAYER.accel / speed) * dt);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (Math.hypot(player.vx, player.vy) > 20) {
    player.facingX = player.vx / Math.hypot(player.vx, player.vy);
    player.facingY = player.vy / Math.hypot(player.vx, player.vy);
  }
  clampToPitch(player);
}

// Push two overlapping players apart so they cannot stand inside each other.
// The ball carrier holds his ground: a presser crowds him, he is not shoved.
export function separatePlayers(players, ballOwner) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      if (a === ballOwner || b === ballOwner) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 2;
      if (dist > 0.01 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// A loose ball near a player's feet is picked up and dribbled.
export function tryPickup(ball, player) {
  if (ball.owner || ball.z > 26) return false;
  if (distance(ball.x, ball.y, player.x, player.y) < PLAYER.radius + BALL.radius + 6) {
    ball.owner = player;
    ball.lastTouch = player;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.z = 0;
    ball.trail.length = 0;
    return true;
  }
  return false;
}

// Keep a dribbled ball glued just ahead of its carrier's feet.
export function carryBall(ball) {
  const carrier = ball.owner;
  if (!carrier) return;
  ball.x = carrier.x + carrier.facingX * BALL.dribbleOffset;
  ball.y = carrier.y + carrier.facingY * BALL.dribbleOffset;
  ball.z = 0;
}

// Aim a shot at the opponent's goal from the shooter's position, with a little
// spread so shots are not laser-perfect. Returns the velocity and lift.
export function aimShotAtGoal(shooter, power) {
  const goalX = TEAMS[shooter.team].attacksRight ? PITCH.right : PITCH.left;
  const spread = (GOAL.mouthHeight / 2 - 14) * (Math.random() * 2 - 1);
  const targetY = GOAL.centerY + spread;
  const dx = goalX - shooter.x;
  const dy = targetY - shooter.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = power >= 1 ? BALL.superShotSpeed : BALL.shotSpeed + power * 260;
  return {
    vx: (dx / dist) * speed,
    vy: (dy / dist) * speed,
    vz: power >= 1 ? BALL.superShotLift : BALL.shotLift * (0.5 + power * 0.5),
  };
}

// A pass leads the receiver: the ball is aimed where the teammate will be.
export function aimPassAt(teammate, fromX, fromY) {
  const leadX = teammate.x + teammate.vx * 0.35;
  const leadY = teammate.y + teammate.vy * 0.35;
  const dx = leadX - fromX;
  const dy = leadY - fromY;
  const dist = Math.hypot(dx, dy) || 1;
  return { vx: (dx / dist) * BALL.passSpeed, vy: (dy / dist) * BALL.passSpeed };
}

// NEON STRIKERS — the match itself: kickoff, play, goals, full time.
// Owns the state machine and the frame loop; rules live in physics.js and ai.js,
// drawing lives in render.js, staging lives in shots.js.

import { BALL, GOAL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { bestPassTarget, pickControlledPlayer, stepAI } from './ai.js';
import {
  aimPassAt,
  aimShotAtGoal,
  carryBall,
  createBall,
  createPlayer,
  movePlayerToward,
  separatePlayers,
  stepBall,
  tryPickup,
} from './physics.js';
import { createCrowd, drawGame } from './render.js';
import { shotFromUrl, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const crowd = createCrowd();

// Home spots: four a side, goalie plus three outfielders, mirrored per team.
function buildSquads() {
  const players = [];
  const home = {
    magenta: {
      goalie: { x: PITCH.left + 32, y: PITCH.centerY },
      defender: { x: 330, y: 540 },
      midfielder: { x: 520, y: 250 },
      forward: { x: 730, y: 450 },
    },
    cyan: {
      goalie: { x: PITCH.right - 32, y: PITCH.centerY },
      defender: { x: 950, y: 240 },
      midfielder: { x: 760, y: 530 },
      forward: { x: 550, y: 330 },
    },
  };
  const numbers = { magenta: { goalie: 1, defender: 4, midfielder: 8, forward: 9 }, cyan: { goalie: 1, defender: 3, midfielder: 7, forward: 10 } };
  for (const teamKey of ['magenta', 'cyan']) {
    for (const role of ['goalie', 'defender', 'midfielder', 'forward']) {
      const spot = home[teamKey][role];
      const player = createPlayer(teamKey, role, spot.x, spot.y, numbers[teamKey][role]);
      player.tackleContact = 0;
      players.push(player);
    }
  }
  return players;
}

const game = {
  phase: 'help', // help | kickoff | play | goal | fulltime
  clock: MATCH.durationSeconds,
  score: { magenta: 0, cyan: 0 },
  players: buildSquads(),
  ball: createBall(),
  particles: [],
  charge: 0,
  shakeTime: 0,
  shakeDuration: 0.3,
  shakeMagnitude: 0,
  crowdExcite: 0,
  banner: null,
  bannerSub: null,
  kickoffCountdown: 0,
  goalTimer: 0,
  tackleGrace: 0, // no tackles right after a kickoff, so the kicker gets a touch
  controlled: null,
  showHelp: true,
  paused: false,
  titleOverlay: false,
  frozen: false,
  kickoffTeam: 'magenta',
};

function setControlled(player) {
  for (const p of game.players) p.controlled = false;
  game.controlled = player;
  if (player) player.controlled = true;
}

function resetPositions(kickoffTeam) {
  for (const player of game.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.facingX = TEAMS[player.team].attacksRight ? 1 : -1;
    player.facingY = 0;
    player.stamina = PLAYER.staminaMax;
    player.tackleCooldown = 0;
    player.passCooldown = 0;
    player.tackleContact = 0;
  }
  const ball = game.ball;
  ball.owner = null;
  ball.x = PITCH.centerX;
  ball.y = PITCH.centerY;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.trail.length = 0;
  ball.superShot = false;
  // The kicking-off midfielder takes the ball at the centre spot.
  const kicker = game.players.find((p) => p.team === kickoffTeam && p.role === 'midfielder');
  kicker.x = PITCH.centerX - (TEAMS[kicker.team].attacksRight ? 30 : -30);
  kicker.y = PITCH.centerY;
  ball.owner = kicker;
  ball.lastTouch = kicker;
  carryBall(ball);
  setControlled(game.players.find((p) => p.team === 'magenta' && p.role === 'midfielder'));
  game.charge = 0;
}

function startKickoff(kickoffTeam) {
  game.kickoffTeam = kickoffTeam;
  resetPositions(kickoffTeam);
  game.phase = 'kickoff';
  game.kickoffCountdown = MATCH.kickoffPauseSeconds;
  game.tackleGrace = 1.5;
  game.banner = null;
  game.bannerSub = null;
}

function resetMatch() {
  game.score = { magenta: 0, cyan: 0 };
  game.clock = MATCH.durationSeconds;
  game.particles = [];
  game.crowdExcite = 0;
  startKickoff('magenta');
}

function burstConfetti(x, y, count, colors) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 260;
    game.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 120,
      size: 4 + Math.random() * 6,
      color: colors[i % colors.length],
      life: 1.4,
      maxLife: 1.4,
    });
  }
}

function onGoal(scoringTeam) {
  const other = scoringTeam === 'magenta' ? 'cyan' : 'magenta';
  game.score[scoringTeam] += 1;
  game.phase = 'goal';
  game.goalTimer = MATCH.goalCelebrationSeconds;
  game.banner = 'GOAL!';
  game.bannerSub = `${TEAMS[scoringTeam].name} score — ${game.score.magenta} : ${game.score.cyan}`;
  game.crowdExcite = 1;
  game.shakeTime = 0.35;
  game.shakeDuration = 0.35;
  game.shakeMagnitude = 7;
  const goalX = scoringTeam === 'magenta' ? PITCH.right : PITCH.left;
  burstConfetti(goalX, GOAL.centerY, 90, ['#ffd166', '#ff2e88', '#19d3ff', '#ffffff', '#95ff8a']);
  audio.goalCheer();
  game.ball.owner = null;
  game.ball.vx = 0;
  game.ball.vy = 0;
  game.ball.vz = 0;
  game.ball.superShot = false;
  // The conceding team kicks off next.
  game.nextKickoffTeam = other;
}

function doShoot(player, targetX, targetY) {
  const isSuper = game.charge >= MATCH.powerShotMinCharge;
  const power = isSuper ? 1 : game.charge / 100;
  const ball = game.ball;
  let velocity;
  if (targetX !== undefined) {
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = isSuper ? BALL.superShotSpeed : BALL.shotSpeed + power * 260;
    velocity = {
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      vz: isSuper ? BALL.superShotLift : BALL.shotLift * (0.5 + power * 0.5),
    };
  } else {
    velocity = aimShotAtGoal(player, power);
  }
  ball.owner = null;
  ball.vx = velocity.vx;
  ball.vy = velocity.vy;
  ball.vz = velocity.vz;
  ball.superShot = isSuper;
  ball.trail.length = 0;
  ball.lastTouch = player;
  player.passCooldown = PLAYER.passCooldownSeconds;
  if (isSuper) {
    game.shakeTime = 0.3;
    game.shakeDuration = 0.3;
    game.shakeMagnitude = 9;
    audio.superKick();
  } else {
    audio.kick(0.5 + power * 0.5);
  }
  game.charge = 0;
}

function doPass(player) {
  const mate = bestPassTarget(player, game.players);
  if (!mate) return;
  const velocity = aimPassAt(mate, player.x, player.y);
  const ball = game.ball;
  ball.owner = null;
  ball.vx = velocity.vx;
  ball.vy = velocity.vy;
  ball.vz = 0;
  ball.superShot = false;
  ball.lastTouch = player;
  player.passCooldown = PLAYER.passCooldownSeconds;
  audio.pass();
}

// The callbacks the AI brains call when they decide to shoot or pass.
const decide = {
  shoot(player, power) {
    if (game.ball.owner !== player) return;
    game.charge = Math.max(game.charge, power * 100);
    doShoot(player);
  },
  pass(player, mate) {
    if (game.ball.owner !== player) return;
    const velocity = aimPassAt(mate, player.x, player.y);
    game.ball.owner = null;
    game.ball.vx = velocity.vx;
    game.ball.vy = velocity.vy;
    game.ball.vz = 0;
    game.ball.superShot = false;
    game.ball.lastTouch = player;
    player.passCooldown = PLAYER.passCooldownSeconds;
    audio.pass();
  },
};

function stepControlledPlayer(dt) {
  const player = game.controlled;
  if (!player) return;
  const move = input.moveVector();
  const hasBall = game.ball.owner === player;
  // Sprinting is automatic off the ball: chasing costs stamina, dribbling does not.
  const wantsSprint = !hasBall && (move.x !== 0 || move.y !== 0) && player.stamina > 2;
  player.sprinting = wantsSprint;
  const speed = hasBall
    ? PLAYER.dribbleSpeed
    : wantsSprint
      ? PLAYER.sprintSpeed
      : PLAYER.walkSpeed;
  if (wantsSprint) player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrainPerSecond * dt);
  else player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegenPerSecond * dt);

  const targetX = player.x + move.x * 40;
  const targetY = player.y + move.y * 40;
  movePlayerToward(player, targetX, targetY, speed, dt);
  if (move.x !== 0 || move.y !== 0) {
    player.facingX = move.x;
    player.facingY = move.y;
    const len = Math.hypot(move.x, move.y);
    player.facingX /= len;
    player.facingY /= len;
  }

  if (hasBall) {
    // Dribbling charges the power shot; a full charge turns the next shot super.
    game.charge = Math.min(100, game.charge + (100 / MATCH.powerChargeToFullSeconds) * dt);
    if (input.wasPressed('shoot')) doShoot(player);
    else if (input.mouse.clicked) doShoot(player, input.mouse.clickX, input.mouse.clickY);
    else if (input.wasPressed('pass')) doPass(player);
  }
}

function stepTackles(dt) {
  const carrier = game.ball.owner;
  if (!carrier || game.tackleGrace > 0) return;
  for (const foe of game.players) {
    if (foe.team === carrier.team) continue;
    const dist = Math.hypot(foe.x - carrier.x, foe.y - carrier.y);
    if (dist < PLAYER.radius * 2 + 4 && foe.tackleCooldown <= 0) {
      foe.tackleContact += dt;
      // A presser must stay on the carrier's heels briefly: tackles are earned.
      if (foe.tackleContact > 0.45) {
        game.ball.owner = foe;
        game.ball.lastTouch = foe;
        foe.tackleCooldown = PLAYER.tackleCooldownSeconds;
        foe.tackleContact = 0;
        carryBall(game.ball);
        if (foe.team === 'magenta') setControlled(foe);
        audio.kick(0.3);
        return;
      }
    } else {
      foe.tackleContact = 0;
    }
  }
}

function stepPickups() {
  const ball = game.ball;
  if (ball.owner) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  const ordered = [...game.players].sort(
    (a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y),
  );
  for (const player of ordered) {
    // Only the goalie smothers a driven shot; outfielders trap a ball they can reach.
    if (speed > 500 && player.role !== 'goalie') continue;
    if (tryPickup(ball, player)) {
      if (player.team === 'magenta') setControlled(player);
      if (speed > 240) audio.bounce();
      return;
    }
  }
}

function stepParticles(dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.vx *= Math.pow(0.98, dt * 60);
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

function stepPlay(dt) {
  game.clock -= dt;
  game.crowdExcite = Math.max(0, game.crowdExcite - 0.25 * dt);
  game.shakeTime = Math.max(0, game.shakeTime - dt);
  game.tackleGrace = Math.max(0, game.tackleGrace - dt);

  // Control follows the ball when the player does not have it: the nearest
  // magenta outfielder becomes the controlled player, so chasing feels right.
  // But not while a pass or shot is still flying: the receiver keeps his AI
  // run and takes the ball, and only then does control change hands.
  const ball = game.ball;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  if ((!ball.owner && ballSpeed < 250) || (ball.owner && ball.owner.team !== 'magenta')) {
    const best = pickControlledPlayer(game.players, ball);
    if (best && best !== game.controlled) {
      const bestDist = Math.hypot(best.x - ball.x, best.y - ball.y);
      const curDist = game.controlled ? Math.hypot(game.controlled.x - ball.x, game.controlled.y - ball.y) : Infinity;
      if (bestDist < curDist - 60) setControlled(best);
    }
  }

  stepControlledPlayer(dt);
  for (const player of game.players) {
    if (player.controlled) continue;
    stepAI(player, game, dt, decide);
  }
  separatePlayers(game.players, game.ball.owner);
  stepTackles(dt);
  carryBall(game.ball);
  const goal = stepBall(game.ball, dt);
  stepPickups();
  stepParticles(dt);

  // The power meter drains when the controlled player loses the ball.
  if (!game.ball.owner || game.ball.owner !== game.controlled) {
    game.charge = Math.max(0, game.charge - 40 * dt);
  }

  if (goal) {
    onGoal(goal === 'goal-magenta' ? 'magenta' : 'cyan');
    return;
  }
  if (game.clock <= 0) {
    game.clock = 0;
    game.phase = 'fulltime';
    game.banner = null;
    audio.fullTime();
  }
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (input.wasPressed('mute')) audio.toggleMute();
  if (input.wasPressed('pause') && game.phase !== 'help' && game.phase !== 'fulltime') {
    game.paused = !game.paused;
  }

  if (game.phase === 'help') {
    if (input.wasPressed('shoot') || input.wasPressed('pass') || input.mouse.clicked || input.held.size > 0) {
      audio.unlock();
      game.showHelp = false;
      resetMatch();
    }
  } else if (!game.paused) {
    if (game.phase === 'kickoff') {
      game.kickoffCountdown -= dt;
      if (game.kickoffCountdown <= 0) {
        game.phase = 'play';
        audio.whistle(1);
      }
    } else if (game.phase === 'play') {
      stepPlay(dt);
    } else if (game.phase === 'goal') {
      game.goalTimer -= dt;
      game.crowdExcite = Math.max(0, game.crowdExcite - 0.2 * dt);
      game.shakeTime = Math.max(0, game.shakeTime - dt);
      stepParticles(dt);
      if (game.goalTimer <= 0) {
        if (game.clock <= 0) {
          game.clock = 0;
          game.phase = 'fulltime';
          audio.fullTime();
        } else {
          startKickoff(game.nextKickoffTeam ?? 'magenta');
        }
      }
    } else if (game.phase === 'fulltime') {
      stepParticles(dt);
      if (input.wasPressed('restart')) resetMatch();
    }
  }

  drawGame(ctx, game, crowd, now / 1000);
  input.endFrame();
  requestAnimationFrame(frame);
}

// A tiny debug handle for automated play-testing; the game never reads it.
window.__neon = {
  game,
  state() {
    return {
      phase: game.phase,
      clock: Math.round(game.clock * 10) / 10,
      score: { ...game.score },
      charge: Math.round(game.charge),
      ball: { x: Math.round(game.ball.x), y: Math.round(game.ball.y), owner: game.ball.owner ? `${game.ball.owner.team}:${game.ball.owner.role}` : null },
      controlled: game.controlled ? `${game.controlled.team}:${game.controlled.role}` : null,
    };
  },
};

const shot = shotFromUrl();
if (shot) {
  // Screenshot mode: stage one frozen frame and draw it once.
  game.frozen = true;
  stageShot(game, shot);
  drawGame(ctx, game, crowd, 1.7);
  document.title = `NEON STRIKERS — ${shot}`;
} else {
  setControlled(game.players.find((p) => p.team === 'magenta' && p.role === 'midfielder'));
  requestAnimationFrame(frame);
}

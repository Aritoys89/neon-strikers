// NEON STRIKERS — the brains: teammate support runs, opponent pressing,
// goalie dives, and the decisions to pass or shoot when the AI has the ball.
import { BALL, GOAL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { aimPassAt, aimShotAtGoal, movePlayerToward } from './physics.js';

function nearestTeammateTo(player, players, team) {
  let best = null;
  let bestDist = Infinity;
  for (const other of players) {
    if (other.team !== team || other === player) continue;
    const d = Math.hypot(other.x - player.x, other.y - player.y);
    if (d < bestDist) {
      bestDist = d;
      best = other;
    }
  }
  return best;
}

// Where a player should stand when the ball is elsewhere: their home spot,
// dragged toward the ball so the shape stays compact.
export function supportPosition(player, ball) {
  const pull = player.role === 'goalie' ? 0.08 : 0.38;
  const x = player.homeX + (ball.x - PITCH.centerX) * pull;
  const y = player.homeY + (ball.y - PITCH.centerY) * (player.role === 'goalie' ? 0.15 : 0.45);
  // Forwards push up when their team has the ball; defenders drop when they do not.
  const attackSign = TEAMS[player.team].attacksRight ? 1 : -1;
  const push = player.role === 'forward' ? 90 : player.role === 'midfielder' ? 40 : 0;
  return { x: x + attackSign * push * 0.4, y };
}

function goaliePosition(player, ball) {
  // The goalie guards the goal his team DEFENDS: the opposite end from the
  // one the team attacks. (Magenta attacks right, so its goalie stands left.)
  const goalX = TEAMS[player.team].attacksRight ? PITCH.left + 26 : PITCH.right - 26;
  const y = GOAL.centerY + (ball.y - GOAL.centerY) * 0.32;
  return { x: goalX, y: Math.max(GOAL.mouthTop + 10, Math.min(GOAL.mouthBottom - 10, y)) };
}

// One AI brain tick for a single player. `decide` carries the callbacks the
// match owns (shoot, pass) so this file never touches match state directly.
export function stepAI(player, game, dt, decide) {
  const { ball, players } = game;
  player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
  player.passCooldown = Math.max(0, player.passCooldown - dt);

  const myTeamHasBall = ball.owner && ball.owner.team === player.team;
  const iHaveBall = ball.owner === player;

  // A pass is in flight for my team: the nearest outfielder runs to meet it
  // at its predicted spot, instead of holding his support position.
  const passFlying =
    !ball.owner && ball.lastTouch && ball.lastTouch.team === player.team && Math.hypot(ball.vx, ball.vy) > 200;
  if (passFlying && player.role !== 'goalie') {
    let interceptor = null;
    let interceptDist = Infinity;
    for (const mate of players) {
      if (mate.team !== player.team || mate.role === 'goalie' || mate.controlled) continue;
      const d = Math.hypot(mate.x - ball.x, mate.y - ball.y);
      if (d < interceptDist) {
        interceptDist = d;
        interceptor = mate;
      }
    }
    if (interceptor === player) {
      const meetX = ball.x + ball.vx * 0.3;
      const meetY = ball.y + ball.vy * 0.3;
      movePlayerToward(player, meetX, meetY, PLAYER.sprintSpeed, dt);
      return;
    }
  }

  if (player.role === 'goalie' && !iHaveBall) {
    // The goalie shuffles along the line and rushes a slow ball nearby.
    const ballNear = Math.hypot(ball.x - player.x, ball.y - player.y) < 150 && !ball.owner;
    if (ballNear) movePlayerToward(player, ball.x, ball.y, PLAYER.walkSpeed * 1.15, dt);
    else {
      const spot = goaliePosition(player, ball);
      movePlayerToward(player, spot.x, spot.y, PLAYER.walkSpeed, dt);
    }
    return;
  }

  if (iHaveBall) {
    // The goalie never dribbles out: he distributes to a defender at once.
    if (player.role === 'goalie' && player.passCooldown <= 0) {
      const mate = bestPassTarget(player, players);
      if (mate) {
        decide.pass(player, mate);
        return;
      }
    }
    // Dribble upfield, pass when closed down, shoot when the goal is close.
    const goalX = TEAMS[player.team].attacksRight ? PITCH.right : PITCH.left;
    const goalDist = Math.hypot(goalX - player.x, GOAL.centerY - player.y);
    const nearestFoe = nearestTeammateTo(player, players, player.team === 'magenta' ? 'cyan' : 'magenta');
    const foeClose = nearestFoe && Math.hypot(nearestFoe.x - player.x, nearestFoe.y - player.y) < 70;
    if (goalDist < 300 && player.passCooldown <= 0) {
      decide.shoot(player, 0.75);
      return;
    }
    if (foeClose && player.passCooldown <= 0 && Math.random() < 0.6) {
      const mate = bestPassTarget(player, players);
      if (mate) {
        decide.pass(player, mate);
        return;
      }
    }
    const targetX = goalX - (TEAMS[player.team].attacksRight ? 60 : -60);
    const targetY = GOAL.centerY + (player.y - GOAL.centerY) * 0.4;
    movePlayerToward(player, targetX, targetY, PLAYER.dribbleSpeed, dt);
    return;
  }

  if (myTeamHasBall) {
    // Support run: get open ahead of the ball, on the far side of the nearest foe.
    const spot = supportPosition(player, ball);
    const foe = nearestTeammateTo(player, players, player.team === 'magenta' ? 'cyan' : 'magenta');
    let x = spot.x;
    let y = spot.y;
    if (foe) {
      const away = Math.atan2(player.y - foe.y, player.x - foe.x);
      x += Math.cos(away) * 26;
      y += Math.sin(away) * 26;
    }
    movePlayerToward(player, x, y, PLAYER.walkSpeed, dt);
    return;
  }

  // Defending: the closest outfielder presses the ball, the rest hold shape.
  const outfielders = players.filter((p) => p.team === player.team && p.role !== 'goalie' && !p.controlled);
  let presser = null;
  let pressDist = Infinity;
  for (const mate of outfielders) {
    const d = Math.hypot(mate.x - ball.x, mate.y - ball.y);
    if (d < pressDist) {
      pressDist = d;
      presser = mate;
    }
  }
  if (presser === player) {
    const speed = PLAYER.sprintSpeed * 0.92;
    movePlayerToward(player, ball.x, ball.y, speed, dt);
  } else {
    const spot = supportPosition(player, ball);
    movePlayerToward(player, spot.x, spot.y, PLAYER.walkSpeed, dt);
  }
}

// Pick the teammate in the most space, preferring one further upfield.
export function bestPassTarget(player, players) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of players) {
    if (mate.team !== player.team || mate === player || mate.role === 'goalie') continue;
    const upfield = TEAMS[player.team].attacksRight ? mate.x - player.x : player.x - mate.x;
    let nearestFoeDist = Infinity;
    for (const foe of players) {
      if (foe.team === player.team) continue;
      nearestFoeDist = Math.min(nearestFoeDist, Math.hypot(foe.x - mate.x, foe.y - mate.y));
    }
    // Attack first: a forward pass into space beats a safe ball backwards.
    let score = upfield * 1.2 + Math.min(nearestFoeDist, 220) * 0.8;
    if (upfield < -40) score -= 150;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// The human's controlled player: nearest magenta outfielder to the ball,
// switching only when the ball changes hands or a pass is received.
export function pickControlledPlayer(players, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (p.team !== 'magenta' || p.role === 'goalie') continue;
    const d = ball.owner === p ? 0 : Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export { aimPassAt, aimShotAtGoal, MATCH };

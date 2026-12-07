// NEON STRIKERS — everything the eye sees: floodlit night stands, the striped
// pitch, the players, the ball's glowing trail, the HUD and the end screen.
// Drawing only: no game rules live in this file.

import { BALL, COLORS, GOAL, MATCH, PITCH, PLAYER, TEAMS, VIEW, mulberry32 } from './config.js';

const STAND_TOP = { top: 64, bottom: PITCH.top };
const STAND_BOTTOM = { top: PITCH.bottom, bottom: VIEW.height };

function makeCrowd(seed, count, area) {
  const rand = mulberry32(seed);
  const dots = [];
  const palette = ['#ff5d8f', '#ffd166', '#7df9ff', '#ffffff', '#ff9f43', '#c77dff', '#95ff8a'];
  for (let i = 0; i < count; i++) {
    dots.push({
      x: area.left + rand() * (area.right - area.left),
      y: area.top + rand() * (area.bottom - area.top),
      r: 2 + rand() * 2.6,
      color: palette[Math.floor(rand() * palette.length)],
      phase: rand() * Math.PI * 2,
      speed: 2 + rand() * 5,
    });
  }
  return dots;
}

export function createCrowd() {
  return {
    top: makeCrowd(11, 420, { left: 0, right: VIEW.width, top: STAND_TOP.top + 6, bottom: STAND_TOP.bottom - 4 }),
    bottom: makeCrowd(23, 380, { left: 0, right: VIEW.width, top: STAND_BOTTOM.top + 20, bottom: STAND_BOTTOM.bottom - 4 }),
  };
}

function drawCrowd(ctx, dots, time, excite) {
  for (const dot of dots) {
    const bounce = excite > 0.05 ? Math.abs(Math.sin(time * dot.speed + dot.phase)) * 7 * excite : 0;
    ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(time * 0.7 + dot.phase));
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - bounce, dot.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStands(ctx, crowd, time, excite) {
  // Night sky above the top stand.
  const sky = ctx.createLinearGradient(0, 0, 0, STAND_TOP.bottom);
  sky.addColorStop(0, '#04061a');
  sky.addColorStop(1, COLORS.standDark);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, STAND_TOP.bottom);

  // Floodlight glows in the corners.
  for (const x of [70, VIEW.width - 70]) {
    const glow = ctx.createRadialGradient(x, 18, 4, x, 18, 120);
    glow.addColorStop(0, 'rgba(255,244,200,0.9)');
    glow.addColorStop(0.25, 'rgba(255,244,200,0.25)');
    glow.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 120, 0, 240, 140);
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(x, 16, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = COLORS.standDark;
  ctx.fillRect(0, STAND_TOP.top, VIEW.width, STAND_TOP.bottom - STAND_TOP.top);
  drawCrowd(ctx, crowd.top, time, excite);

  // Bottom stand and the ad boards along the touchline. The board is drawn
  // over the crowd, with the crowd kept below it so the board text stays clean.
  ctx.fillStyle = COLORS.standDark;
  ctx.fillRect(0, STAND_BOTTOM.top, VIEW.width, STAND_BOTTOM.bottom - STAND_BOTTOM.top);
  drawCrowd(ctx, crowd.bottom, time, excite);
  ctx.fillStyle = COLORS.adBoard;
  ctx.fillRect(0, PITCH.bottom, VIEW.width, 16);
  ctx.fillStyle = '#5b6cff';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('N E O N   S T R I K E R S', 132, PITCH.bottom + 8);
  ctx.fillStyle = COLORS.gold;
  ctx.textAlign = 'right';
  ctx.fillText('MAKE.FUN  •  NIGHT LEAGUE', VIEW.width - 132, PITCH.bottom + 8);
}

function drawPitch(ctx) {
  // Mown stripes, alternating down the length.
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.pitchGreen : COLORS.pitchStripe;
    ctx.fillRect(
      PITCH.left + (i * PITCH.width) / stripes,
      PITCH.top,
      PITCH.width / stripes + 1,
      PITCH.height,
    );
  }
  // Soft floodlight pool in the middle of the pitch.
  const pool = ctx.createRadialGradient(PITCH.centerX, PITCH.centerY, 60, PITCH.centerX, PITCH.centerY, 560);
  pool.addColorStop(0, 'rgba(255,255,220,0.10)');
  pool.addColorStop(1, 'rgba(255,255,220,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);

  ctx.strokeStyle = COLORS.pitchLine;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.centerX, PITCH.top);
  ctx.lineTo(PITCH.centerX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.pitchLine;
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes on both ends.
  for (const side of [1, -1]) {
    const x0 = side === 1 ? PITCH.left : PITCH.right;
    const w18 = 132;
    const w6 = 56;
    ctx.strokeRect(Math.min(x0, x0 + side * w18), PITCH.centerY - 150, w18, 300);
    ctx.strokeRect(Math.min(x0, x0 + side * w6), PITCH.centerY - 78, w6, 156);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(x0 + side * 92, PITCH.centerY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cy = side === 1 ? PITCH.top : PITCH.top;
    void cy;
  }
  for (const [cx, cy] of [
    [PITCH.left, PITCH.top],
    [PITCH.left, PITCH.bottom],
    [PITCH.right, PITCH.top],
    [PITCH.right, PITCH.bottom],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGoal(ctx, leftSide) {
  const x = leftSide ? PITCH.left : PITCH.right;
  const dir = leftSide ? -1 : 1;
  // Net box behind the line.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(Math.min(x, x + dir * GOAL.depth), GOAL.mouthTop, GOAL.depth, GOAL.mouthHeight);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + dir * ((GOAL.depth * i) / 4), GOAL.mouthTop);
    ctx.lineTo(x + dir * ((GOAL.depth * i) / 4), GOAL.mouthBottom);
    ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    const y = GOAL.mouthTop + (GOAL.mouthHeight * i) / 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * GOAL.depth, y);
    ctx.stroke();
  }
  // Posts and crossbar: bright white so the mouth reads at a glance.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, GOAL.mouthTop);
  ctx.lineTo(x, GOAL.mouthBottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, GOAL.mouthTop);
  ctx.lineTo(x + dir * GOAL.depth, GOAL.mouthTop);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, GOAL.mouthBottom);
  ctx.lineTo(x + dir * GOAL.depth, GOAL.mouthBottom);
  ctx.stroke();
}

function drawPlayer(ctx, player, time) {
  const team = TEAMS[player.team];
  const bob = Math.hypot(player.vx, player.vy) > 30 ? Math.sin(time * 14 + player.number) * 1.5 : 0;
  // Contact shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + PLAYER.radius - 2, PLAYER.radius * 0.95, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring, so the eye always finds its own striker.
  if (player.controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y + bob, PLAYER.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER.radius - 16 + bob);
    ctx.lineTo(player.x - 7, player.y - PLAYER.radius - 26 + bob);
    ctx.lineTo(player.x + 7, player.y - PLAYER.radius - 26 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Body: kit disc with a darker rim and a facing tick.
  ctx.fillStyle = team.kitDark;
  ctx.beginPath();
  ctx.arc(player.x, player.y + bob, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(player.x, player.y + bob, PLAYER.radius - 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.x + player.facingX * 6, player.y + player.facingY * 6 + bob);
  ctx.lineTo(player.x + player.facingX * (PLAYER.radius - 2), player.y + player.facingY * (PLAYER.radius - 2) + bob);
  ctx.stroke();
  // Shirt number, big enough to read at thumbnail size.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + bob + 0.5);
  // Stamina bar under the controlled player only.
  if (player.controlled) {
    const w = 44;
    const y = player.y + PLAYER.radius + 9;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(player.x - w / 2, y, w, 5);
    ctx.fillStyle = player.stamina > 30 ? '#7CFC9A' : '#ffcf3d';
    ctx.fillRect(player.x - w / 2 + 1, y + 1, (w - 2) * (player.stamina / 100), 3);
  }
}

function drawBall(ctx, ball) {
  // Glowing trail: the super shot's light streak, drawn first so it sits behind.
  if (ball.trail.length > 1 && (ball.superShot || Math.hypot(ball.vx, ball.vy) > 420)) {
    const color = ball.superShot
      ? COLORS.trailMagenta
      : 'rgba(255,255,255,0.35)';
    for (let i = 1; i < ball.trail.length; i++) {
      const p = ball.trail[i];
      const t = i / ball.trail.length;
      ctx.strokeStyle = color;
      ctx.globalAlpha = t * (ball.superShot ? 0.9 : 0.5);
      ctx.lineWidth = 2 + t * (ball.superShot ? 9 : 4);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ball.trail[i - 1].x, ball.trail[i - 1].y - ball.trail[i - 1].z * 0.55);
      ctx.lineTo(p.x, p.y - p.z * 0.55);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const lift = ball.z * 0.55;
  const scale = 1 + ball.z / 420;
  // Shadow stays on the grass and shrinks as the ball climbs.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL.radius, BALL.radius * (1.1 - Math.min(0.5, ball.z / 500)), 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball: white with dark panels, plus a magenta ring while it is a super shot.
  ctx.fillStyle = ball.superShot ? '#ffe9f4' : COLORS.ballWhite;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL.radius * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.ballPanel;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL.radius * scale * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,23,54,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL.radius * scale, 0, Math.PI * 2);
  ctx.stroke();
  if (ball.superShot) {
    ctx.strokeStyle = COLORS.trailMagenta;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - lift, BALL.radius * scale + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function drawHud(ctx, game) {
  const barH = 64;
  ctx.fillStyle = COLORS.hudBar;
  ctx.fillRect(0, 0, VIEW.width, barH);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, barH - 2, VIEW.width, 2);

  // Title, left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText('NEON STRIKERS', 22, 26);
  ctx.fillStyle = '#9aa7d8';
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillText('NIGHT LEAGUE  •  4 v 4', 24, 48);

  // Scoreboard, centre: two team chips, the score, and the clock.
  const cx = VIEW.width / 2;
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillStyle = TEAMS.magenta.kit;
  ctx.fillText('NEON', cx - 118, 26);
  ctx.fillStyle = TEAMS.cyan.kit;
  ctx.fillText('VOLT', cx + 118, 26);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px Verdana, sans-serif';
  ctx.fillText(`${game.score.magenta} — ${game.score.cyan}`, cx, 26);
  ctx.fillStyle = game.clock <= 10 && game.phase === 'play' ? '#ff5d5d' : COLORS.hudText;
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.fillText(formatClock(game.clock), cx, 50);

  // Power charge meter, right: fills while the controlled player dribbles.
  const meterX = VIEW.width - 250;
  const meterY = 18;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9aa7d8';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText('POWER SHOT', meterX, meterY - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(meterX, meterY + 4, 150, 12);
  const charge = game.charge / 100;
  const grad = ctx.createLinearGradient(meterX, 0, meterX + 150, 0);
  grad.addColorStop(0, '#ff2e88');
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  ctx.fillRect(meterX + 1, meterY + 5, 148 * charge, 10);
  if (game.charge >= MATCH.powerShotMinCharge) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText('SUPER SHOT READY', meterX, meterY + 30);
  }
  // Controls hint, to the left of the power meter so the two never collide.
  ctx.fillStyle = '#9aa7d8';
  ctx.font = '11px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move  •  SPACE shoot  •  SHIFT / X pass  •  click aims', meterX - 12, 50);
}

function drawCenterBanner(ctx, lines) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = VIEW.height / 2 - (lines.length - 1) * 34;
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, VIEW.width / 2, y);
    y += line.gap ?? 68;
  }
}

function outlinedText(ctx, text, x, y, font, fill, outlineWidth = 8) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = outlineWidth;
  ctx.strokeStyle = 'rgba(4,6,26,0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function drawGame(ctx, game, crowd, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  // Screen shake on super shots and goals. Frozen screenshot frames shake by a
  // fixed offset so the staged frame is identical on every capture.
  if (game.shakeTime > 0) {
    if (game.frozen) {
      ctx.translate(6, -4);
    } else {
      const mag = game.shakeMagnitude * (game.shakeTime / game.shakeDuration);
      ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
    }
  }
  drawStands(ctx, crowd, time, game.crowdExcite);
  drawPitch(ctx);
  drawGoal(ctx, true);
  drawGoal(ctx, false);
  // Players sorted by y so nearer ones draw on top.
  const sorted = [...game.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, player, time);
  drawBall(ctx, game.ball);
  drawParticles(ctx, game.particles);
  ctx.restore();

  // Goal flash: the whole arena lights up for a beat.
  if (game.crowdExcite > 0.4) {
    ctx.fillStyle = `rgba(255,209,102,${(game.crowdExcite - 0.4) * 0.22})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  drawHud(ctx, game);

  if (game.titleOverlay) {
    // Cover title treatment: a broadcast lower-third over the live scene.
    ctx.fillStyle = 'rgba(4,6,26,0.82)';
    ctx.fillRect(0, 592, VIEW.width, 68);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(0, 592, VIEW.width, 3);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px Verdana, sans-serif';
    ctx.fillText('NEON STRIKERS', VIEW.width / 2, 622);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillText('4 v 4 NIGHT SOCCER  •  DRIBBLE TO CHARGE THE POWER SHOT', VIEW.width / 2, 648);
  }

  if (game.phase === 'goal' && game.banner) {
    outlinedText(ctx, game.banner, VIEW.width / 2, 250, 'bold 84px Verdana, sans-serif', COLORS.gold, 12);
    if (game.bannerSub) {
      outlinedText(ctx, game.bannerSub, VIEW.width / 2, 320, 'bold 26px Verdana, sans-serif', '#ffffff', 8);
    }
  }

  if (game.phase === 'kickoff' && game.kickoffCountdown > 0) {
    outlinedText(
      ctx,
      game.kickoffCountdown > 0.5 ? 'KICK OFF' : 'GO!',
      VIEW.width / 2,
      250,
      'bold 64px Verdana, sans-serif',
      '#ffffff',
      10,
    );
  }

  if (game.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(4,6,26,0.82)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const m = game.score.magenta;
    const c = game.score.cyan;
    const result = m > c ? 'NEON WIN!' : c > m ? 'VOLT WIN!' : 'DRAW!';
    outlinedText(ctx, 'FULL TIME', VIEW.width / 2, 190, 'bold 72px Verdana, sans-serif', COLORS.gold, 12);
    outlinedText(ctx, result, VIEW.width / 2, 268, 'bold 44px Verdana, sans-serif', '#ffffff', 10);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 64px Verdana, sans-serif';
    ctx.fillText(`${m} — ${c}`, VIEW.width / 2, 350);
    ctx.font = '20px Verdana, sans-serif';
    ctx.fillStyle = '#9aa7d8';
    ctx.fillText('NEON  vs  VOLT  •  2-minute night match', VIEW.width / 2, 420);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Verdana, sans-serif';
    ctx.fillText('Press R to play again', VIEW.width / 2, 480);
    ctx.fillStyle = '#9aa7d8';
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillText('NEON STRIKERS — made for make.fun', VIEW.width / 2, 520);
  }

  if (game.paused) {
    ctx.fillStyle = 'rgba(4,6,26,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    outlinedText(ctx, 'PAUSED', VIEW.width / 2, 330, 'bold 56px Verdana, sans-serif', '#ffffff', 10);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9aa7d8';
    ctx.font = '18px Verdana, sans-serif';
    ctx.fillText('Press P to resume', VIEW.width / 2, 390);
  }

  if (game.showHelp) {
    ctx.fillStyle = 'rgba(4,6,26,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    drawCenterBanner(ctx, [
      { text: 'NEON STRIKERS', font: 'bold 56px Verdana, sans-serif', color: COLORS.gold, gap: 76 },
      { text: '4 v 4 night soccer under the floodlights', font: '22px Verdana, sans-serif', color: '#ffffff', gap: 52 },
      { text: 'WASD / arrows — move    SPACE — shoot    SHIFT or X — pass', font: '20px Verdana, sans-serif', color: '#ffffff', gap: 44 },
      { text: 'Click — shoot at the cursor    Dribble to charge the POWER SHOT', font: '20px Verdana, sans-serif', color: '#ffffff', gap: 44 },
      { text: 'First to the final whistle wins. Press any key to play.', font: '20px Verdana, sans-serif', color: '#ffd166', gap: 44 },
    ]);
  }
}

export { formatClock };

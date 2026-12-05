// Everything drawn: the starfield and nebulae, the sun and its worlds,
// the ship and its engine flame, the scan ring, and the HUD — fuel, hull,
// credits, survey data, the mission clock, the survey log and the minimap.
// The title and summary screens are drawn here too, over the live system.

import { VIEW_W, VIEW_H, MISSION_SECONDS, DATA_QUOTA, SUN_RADIUS, SCAN_RANGE, DOCK_RANGE, SHIP_NAME } from './config.js';
import { orbitPosition } from './system.js';
import { beaconHomePosition } from './scan.js';
import { timeLeft, missionScore } from './mission.js';
import { shipSpeed } from './ship.js';

const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

/** Camera: where the view is centred and how far it is zoomed. */
export function createCamera() {
  return { x: 0, y: 0, zoom: 0.15 };
}

function worldToScreen(camera, x, y) {
  return {
    x: (x - camera.x) * camera.zoom + VIEW_W / 2,
    y: (y - camera.y) * camera.zoom + VIEW_H / 2,
  };
}

function drawBackground(ctx, camera, system, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#050914');
  g.addColorStop(0.55, '#0a1024');
  g.addColorStop(1, '#04060d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Nebulae: three soft coloured clouds fixed in world space.
  const nebulae = [
    { x: -1800, y: -1200, r: 900, colour: 'rgba(64, 48, 140, 0.20)' },
    { x: 1600, y: 1400, r: 1000, colour: 'rgba(16, 90, 110, 0.18)' },
    { x: 900, y: -1900, r: 700, colour: 'rgba(140, 60, 90, 0.14)' },
  ];
  for (const n of nebulae) {
    const s = worldToScreen(camera, n.x, n.y);
    const r = n.r * camera.zoom;
    const rg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
    rg.addColorStop(0, n.colour);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
  }
  // Stars, twinkling gently.
  for (const star of system.stars) {
    const s = worldToScreen(camera, star.x, star.y);
    if (s.x < -4 || s.x > VIEW_W + 4 || s.y < -4 || s.y > VIEW_H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffe6c0' : '#cfe0ff';
    ctx.fillRect(s.x, s.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawSun(ctx, camera, time) {
  const s = worldToScreen(camera, 0, 0);
  const r = SUN_RADIUS * camera.zoom;
  const glow = ctx.createRadialGradient(s.x, s.y, r * 0.4, s.x, s.y, r * 3.2);
  glow.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 120, 40, 0.18)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(s.x - r * 3.2, s.y - r * 3.2, r * 6.4, r * 6.4);
  const body = ctx.createRadialGradient(s.x - r * 0.2, s.y - r * 0.2, r * 0.1, s.x, s.y, r);
  body.addColorStop(0, '#fff3c0');
  body.addColorStop(0.55, '#ffb347');
  body.addColorStop(1, '#ff7a2a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Heat warning ring, pulsing.
  ctx.strokeStyle = `rgba(255, 90, 40, ${0.25 + 0.15 * Math.sin(time * 2)})`;
  ctx.setLineDash([8, 10]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 260 * camera.zoom, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, s.x, s.y - r - 14, 'SOLARA', '#ffb347');
}

function label(ctx, x, y, text, colour = '#cfe0ff') {
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function drawOrbit(ctx, camera, radius) {
  const s = worldToScreen(camera, 0, 0);
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(s.x, s.y, radius * camera.zoom, 0, Math.PI * 2);
  ctx.stroke();
}

function drawWorldBody(ctx, camera, body, time, scan) {
  const p = orbitPosition(body, time);
  const s = worldToScreen(camera, p.x, p.y);
  const r = Math.max(3, body.radius * camera.zoom);
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(s.x, s.y, r * 0.7, s.x, s.y, r * 1.9);
  glow.addColorStop(0, body.atmosphere + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(s.x - r * 2, s.y - r * 2, r * 4, r * 4);
  // Body.
  const g = ctx.createRadialGradient(s.x - r * 0.35, s.y - r * 0.35, r * 0.1, s.x, s.y, r);
  g.addColorStop(0, body.colour);
  g.addColorStop(1, body.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks: a few darker patches, fixed per world.
  ctx.fillStyle = body.dark;
  ctx.globalAlpha = 0.5;
  const marks = [[-0.3, -0.1, 0.28], [0.25, 0.3, 0.2], [0.1, -0.4, 0.16]];
  for (const [mx, my, mr] of marks) {
    ctx.beginPath();
    ctx.arc(s.x + mx * r, s.y + my * r, mr * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (body.rings) {
    ctx.strokeStyle = 'rgba(242, 216, 154, 0.55)';
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, r * 1.9, r * 0.55, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Surveyed tick.
  if (body.scanned) {
    ctx.strokeStyle = '#7dff9a';
    ctx.lineWidth = 2;
    const tick = r + 8;
    ctx.beginPath();
    ctx.moveTo(s.x - tick * 0.4, s.y + tick * 0.1);
    ctx.lineTo(s.x - tick * 0.05, s.y + tick * 0.45);
    ctx.lineTo(s.x + tick * 0.5, s.y - tick * 0.35);
    ctx.stroke();
  }
  // Scan ring while surveying this world.
  if (scan.target === body && scan.progress > 0) {
    ctx.strokeStyle = 'rgba(126, 200, 255, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r + 14, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
    ctx.stroke();
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7ec8ff';
    ctx.fillText(`SCANNING ${Math.floor(scan.progress * 100)}%`, s.x, s.y - r - 26);
  }
  label(ctx, s.x, s.y + r + 16, body.name.toUpperCase(), body.scanned ? '#7dff9a' : '#cfe0ff');
  if (!body.scanned && camera.zoom > 0.5) {
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = 'rgba(207, 224, 255, 0.6)';
    ctx.fillText(body.resource, s.x, s.y + r + 30);
  }
  return { x: p.x, y: p.y, sx: s.x, sy: s.y, r };
}

function drawSite(ctx, camera, site, time, scan) {
  const p = orbitPosition(site, time);
  const s = worldToScreen(camera, p.x, p.y);
  const r = Math.max(4, site.radius * camera.zoom);
  if (site.kind === 'derelict') {
    ctx.strokeStyle = '#b8c4d8';
    ctx.lineWidth = 2;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(time * 0.05);
    ctx.strokeRect(-r, -r * 0.45, r * 2, r * 0.9);
    ctx.beginPath();
    ctx.moveTo(-r * 1.5, 0);
    ctx.lineTo(r * 1.5, 0);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // The Whisper: a pulsing violet anomaly.
    const pulse = 1 + 0.18 * Math.sin(time * 2.2);
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 2.4 * pulse);
    g.addColorStop(0, 'rgba(190, 120, 255, 0.8)');
    g.addColorStop(0.5, 'rgba(120, 60, 220, 0.35)');
    g.addColorStop(1, 'rgba(120, 60, 220, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * 2.4 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d8a0ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (site.scanned) {
    ctx.strokeStyle = '#7dff9a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x - r - 8, s.y + r + 4);
    ctx.lineTo(s.x - r - 2, s.y + r + 10);
    ctx.lineTo(s.x + r + 6, s.y - r - 4);
    ctx.stroke();
  }
  if (scan.target === site && scan.progress > 0) {
    ctx.strokeStyle = 'rgba(126, 200, 255, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r + 12, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
    ctx.stroke();
  }
  label(ctx, s.x, s.y + r + 16, site.name.toUpperCase(), site.scanned ? '#7dff9a' : '#e8c8ff');
}

function drawAsteroids(ctx, camera, system) {
  ctx.fillStyle = '#8a7a68';
  for (const rock of system.asteroids) {
    const s = worldToScreen(camera, rock.x, rock.y);
    if (s.x < -10 || s.x > VIEW_W + 10 || s.y < -10 || s.y > VIEW_H + 10) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    ctx.moveTo(-rock.radius, -rock.radius * 0.5);
    ctx.lineTo(0, -rock.radius);
    ctx.lineTo(rock.radius, -rock.radius * 0.4);
    ctx.lineTo(rock.radius * 0.7, rock.radius * 0.7);
    ctx.lineTo(-rock.radius * 0.6, rock.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawStorm(ctx, camera, system, time) {
  const s = worldToScreen(camera, system.storm.x, system.storm.y);
  const r = system.storm.radius * camera.zoom;
  const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
  g.addColorStop(0, 'rgba(150, 60, 220, 0.30)');
  g.addColorStop(0.7, 'rgba(100, 40, 180, 0.16)');
  g.addColorStop(1, 'rgba(100, 40, 180, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(216, 160, 255, ${0.4 + 0.3 * Math.sin(time * 3)})`;
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r * 0.9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, s.x, s.y, 'ION STORM', '#d8a0ff');
}

function drawBeaconHome(ctx, camera) {
  const home = beaconHomePosition();
  const s = worldToScreen(camera, home.x, home.y);
  ctx.strokeStyle = '#7dff9a';
  ctx.lineWidth = 2;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(0.4);
  ctx.strokeRect(-13, -6, 26, 12);
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(18, 0);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#7dff9a';
  ctx.beginPath();
  ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, s.x, s.y + 26, 'BEACON HOME · REFUEL', '#7dff9a');
  // Dock ring.
  ctx.strokeStyle = 'rgba(125, 255, 154, 0.35)';
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(s.x, s.y, DOCK_RANGE * camera.zoom, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawCaches(ctx, camera, system, time) {
  for (const cache of system.caches) {
    if (!cache.revealed || cache.used) continue;
    const p = orbitPosition(cache, time);
    const s = worldToScreen(camera, p.x, p.y);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
    label(ctx, s.x, s.y + 24, cache.name.toUpperCase(), '#ffd166');
  }
}

function drawShip(ctx, camera, ship, time) {
  const s = worldToScreen(camera, ship.x, ship.y);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(ship.angle);
  // Engine flame.
  if (ship.thrusting) {
    const flame = 14 + 6 * Math.sin(time * 40);
    const g = ctx.createLinearGradient(-10, 0, -10 - flame, 0);
    g.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    g.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-10 - flame, 0);
    ctx.lineTo(-10, 4);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a survey ship — long nose, swept wings, a dish on the back.
  ctx.fillStyle = '#dfe8f2';
  ctx.strokeStyle = '#5a6a80';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-6, -9);
  ctx.lineTo(-12, -4);
  ctx.lineTo(-12, 4);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7ec8ff';
  ctx.beginPath();
  ctx.arc(4, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  // Survey dish.
  ctx.strokeStyle = '#9fb4cc';
  ctx.beginPath();
  ctx.arc(-8, 0, 5, Math.PI * 0.6, Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();
  // Nav beacon marker.
  return s;
}

function drawParticles(ctx, camera, particles) {
  for (const p of particles) {
    const s = worldToScreen(camera, p.x, p.y);
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(s.x, s.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBeacon(ctx, camera, beacon) {
  if (!beacon) return;
  const s = worldToScreen(camera, beacon.x, beacon.y);
  ctx.strokeStyle = 'rgba(126, 200, 255, 0.8)';
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(s.x - 14, s.y);
  ctx.lineTo(s.x + 14, s.y);
  ctx.moveTo(s.x, s.y - 14);
  ctx.lineTo(s.x, s.y + 14);
  ctx.stroke();
}

// ---- HUD ----

function bar(ctx, x, y, w, h, frac, colour, bg = 'rgba(255,255,255,0.12)') {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

function drawHud(ctx, world) {
  const { ship, mission, scan } = world;
  const left = timeLeft(mission);
  // Top bar.
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, 46);
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 46.5);
  ctx.lineTo(VIEW_W, 46.5);
  ctx.stroke();
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8f0ff';
  ctx.fillText(SHIP_NAME, 16, 20);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = 'rgba(207, 224, 255, 0.65)';
  ctx.fillText(`SURVEY THE SYSTEM · ${DATA_QUOTA} DATA BEFORE THE CLOCK RUNS OUT`, 16, 37);

  const fuelColour = ship.fuel < 20 ? '#ff5a4a' : '#ffd166';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText('FUEL', 330, 19);
  bar(ctx, 375, 10, 130, 12, ship.fuel / 100, fuelColour);
  ctx.fillStyle = '#e8f0ff';
  ctx.fillText(`${Math.floor(ship.fuel)}`, 512, 20);
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText('HULL', 560, 19);
  bar(ctx, 605, 10, 110, 12, ship.hull / 100, ship.hull < 30 ? '#ff5a4a' : '#7dff9a');
  ctx.fillStyle = '#e8f0ff';
  ctx.fillText(`${Math.floor(ship.hull)}`, 722, 20);

  ctx.textAlign = 'right';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`${ship.credits} CR`, 900, 20);
  ctx.fillStyle = '#7ec8ff';
  ctx.fillText(`DATA ${ship.data}/${DATA_QUOTA}`, 1040, 20);
  const mm = Math.floor(left / 60);
  const ss = String(Math.floor(left % 60)).padStart(2, '0');
  ctx.fillStyle = left < 120 ? '#ff5a4a' : '#e8f0ff';
  ctx.fillText(`T-${mm}:${ss}`, 1240, 20);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = 'rgba(207, 224, 255, 0.65)';
  ctx.fillText(`SPEED ${Math.round(shipSpeed(ship))}`, 1240, 37);

  // Discovery banner.
  if (scan.banner && mission.time < scan.banner.until) {
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(scan.banner.text).width + 36;
    ctx.fillStyle = 'rgba(20, 40, 16, 0.85)';
    ctx.fillRect(VIEW_W / 2 - w / 2, 58, w, 30);
    ctx.strokeStyle = '#7dff9a';
    ctx.strokeRect(VIEW_W / 2 - w / 2, 58, w, 30);
    ctx.fillStyle = '#a8ffb8';
    ctx.fillText(scan.banner.text, VIEW_W / 2, 78);
  }

  // Survey log, bottom-left.
  const lines = scan.log.slice(-6);
  const logH = 24 + lines.length * 17;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(12, VIEW_H - 12 - logH, 470, logH);
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.25)';
  ctx.strokeRect(12, VIEW_H - 12 - logH, 470, logH);
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7ec8ff';
  ctx.fillText('SURVEY LOG', 22, VIEW_H - 12 - logH + 16);
  ctx.font = `11px ${FONT}`;
  lines.forEach((entry, i) => {
    ctx.fillStyle = entry.kind === 'find' ? '#a8ffb8' : entry.kind === 'warn' ? '#ffb0a0' : '#cfe0ff';
    ctx.fillText(entry.text, 22, VIEW_H - 12 - logH + 36 + i * 17);
  });

  drawMinimap(ctx, world);
}

function drawMinimap(ctx, world) {
  const size = 168;
  const x0 = VIEW_W - size - 12;
  const y0 = VIEW_H - size - 12;
  const scale = size / 8200;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(x0, y0, size, size);
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.35)';
  ctx.strokeRect(x0, y0, size, size);
  const cx = x0 + size / 2;
  const cy = y0 + size / 2;
  const toMap = (wx, wy) => ({ x: cx + wx * scale, y: cy + wy * scale });
  ctx.fillStyle = '#ffb347';
  const sun = toMap(0, 0);
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const body of [...world.system.worlds, ...world.system.sites]) {
    const p = orbitPosition(body, world.time);
    const m = toMap(p.x, p.y);
    ctx.fillStyle = body.scanned ? '#7dff9a' : body.colour;
    ctx.beginPath();
    ctx.arc(m.x, m.y, body.scanned ? 3 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const home = toMap(900, -90);
  ctx.fillStyle = '#7dff9a';
  ctx.fillRect(home.x - 2, home.y - 2, 4, 4);
  const ship = toMap(world.ship.x, world.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y - 5);
  ctx.lineTo(ship.x + 4, ship.y + 4);
  ctx.lineTo(ship.x - 4, ship.y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.font = `700 10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText('SYSTEM MAP', x0 + 6, y0 + 13);
}

// ---- Screens ----

function overlay(ctx) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function titleScreen(ctx, world) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '700 54px ui-monospace, Menlo, monospace';
  ctx.fillText('STARFALL SURVEY', VIEW_W / 2, 118);
  ctx.font = '15px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#7ec8ff';
  ctx.fillText('One ship. One star. Six worlds to map before the clock runs out.', VIEW_W / 2, 154);
  ctx.fillStyle = '#cfe0ff';
  ctx.font = '13px ui-monospace, Menlo, monospace';
  const lines = [
    'W / ↑  thrust      A D / ← →  steer      S / ↓  brake      E  hold to scan',
    'Click the map to drop a nav beacon. Dock at Beacon Home to refuel.',
    'Survey a world: slow down, hold close, and let the scan finish.',
    'The far worlds pay best — but the fuel to reach them is the decision.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 208 + i * 24));
  ctx.font = '700 18px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#ffd166';
  const pulse = 0.7 + 0.3 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_W / 2, 336);
  ctx.globalAlpha = 1;
  ctx.font = '12px ui-monospace, Menlo, monospace';
  ctx.fillStyle = 'rgba(207, 224, 255, 0.65)';
  ctx.fillText('M mute · P pause · R restart', VIEW_W / 2, 366);
}

function summaryScreen(ctx, world) {
  const { mission, ship, scan } = world;
  overlay(ctx);
  ctx.textAlign = 'center';
  const won = mission.phase === 'complete';
  ctx.fillStyle = won ? '#7dff9a' : '#ff8a7a';
  ctx.font = '700 44px ui-monospace, Menlo, monospace';
  ctx.fillText(won ? 'SURVEY COMPLETE' : 'MISSION LOST', VIEW_W / 2, 180);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '15px ui-monospace, Menlo, monospace';
  ctx.fillText(mission.failReason || 'The system is mapped. The Kestrel comes home.', VIEW_W / 2, 216);
  ctx.font = '700 16px ui-monospace, Menlo, monospace';
  ctx.fillText(`DATA ${ship.data}/${DATA_QUOTA}    ·    ${ship.credits} CR    ·    ${ship.scanned} WORLDS SURVEYED    ·    SCORE ${missionScore(ship)}`, VIEW_W / 2, 268);
  ctx.font = '13px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText('WHAT THE SURVEY FOUND:', VIEW_W / 2, 316);
  const finds = scan.log.filter((e) => e.kind === 'find');
  finds.slice(0, 8).forEach((entry, i) => {
    ctx.fillStyle = '#a8ffb8';
    ctx.fillText(entry.text, VIEW_W / 2, 342 + i * 22);
  });
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 16px ui-monospace, Menlo, monospace';
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(world.time * 3);
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW_W / 2, 342 + Math.max(finds.length, 1) * 22 + 30);
  ctx.globalAlpha = 1;
}

function pausedScreen(ctx) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '700 40px ui-monospace, Menlo, monospace';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '14px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText('P to resume · R to restart', VIEW_W / 2, VIEW_H / 2 + 24);
}

/**
 * Draw the whole frame. `screen` is title | playing | paused | complete |
 * failed; the camera follows the ship while playing and shows the whole
 * system on the title screen.
 */
export function render(ctx, world, camera, screen, beacon) {
  const { mission, system, ship, scan } = world;
  if (screen === 'title') {
    camera.x = 0;
    camera.y = 0;
    camera.zoom = 0.15;
  } else {
    // Ease the camera onto the ship.
    const targetZoom = 0.85;
    camera.zoom += (targetZoom - camera.zoom) * 0.08;
    camera.x += (ship.x - camera.x) * 0.12;
    camera.y += (ship.y - camera.y) * 0.12;
  }
  const time = world.time;
  drawBackground(ctx, camera, system, time);
  for (const body of system.worlds) drawOrbit(ctx, camera, body.orbit);
  drawSun(ctx, camera, time);
  drawAsteroids(ctx, camera, system);
  drawStorm(ctx, camera, system, time);
  drawBeaconHome(ctx, camera);
  drawCaches(ctx, camera, system, time);
  for (const body of system.worlds) drawWorldBody(ctx, camera, body, time, scan);
  for (const site of system.sites) drawSite(ctx, camera, site, time, scan);
  drawParticles(ctx, camera, world.particles);
  drawShip(ctx, camera, ship, time);
  drawBeacon(ctx, camera, beacon);
  if (screen === 'playing' || screen === 'paused') drawHud(ctx, world);
  if (screen === 'title') titleScreen(ctx, world);
  if (screen === 'complete' || screen === 'failed') summaryScreen(ctx, world);
  if (screen === 'paused') pausedScreen(ctx);
  // Scan hint: near an unscanned world but too fast.
  if (screen === 'playing' && scan.target && shipSpeed(ship) > 90) {
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb0a0';
    ctx.fillText('TOO FAST TO SCAN — BRAKE (S) AND HOLD CLOSE', VIEW_W / 2, 100);
  }
}

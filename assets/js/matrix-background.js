(function () {
  'use strict';

  var canvas = document.getElementById('matrix-bg');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  var animationTime = 0;
  var lastFrameTime = 0;

  var shards = [];
  var embers = [];
  var streamLines = [];
  var lightSweepY = 0;

  var W = 0;
  var H = 0;

  var STREAM_COUNT = 24;
  var SHARD_COUNT = 36;
  var EMBER_COUNT = 24;

  // --- Helpers ---

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function rotatePoint(px, py, cx, cy, angle) {
    var cos = Math.cos(angle);
    var sin = Math.sin(angle);
    var dx = px - cx;
    var dy = py - cy;
    return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
  }

  function spawnPosition() {
    var side = Math.floor(Math.random() * 5);
    var x, y, vx, vy;
    switch (side) {
      case 0: // top
        x = rand(0, W); y = -30; vx = rand(-12, 12); vy = rand(8, 28); break;
      case 1: // right
        x = W + 30; y = rand(0, H); vx = rand(-28, -8); vy = rand(-12, 12); break;
      case 2: // bottom
        x = rand(0, W); y = H + 30; vx = rand(-12, 12); vy = rand(-28, -8); break;
      case 3: // left
        x = -30; y = rand(0, H); vx = rand(8, 28); vy = rand(-12, 12); break;
      default: // center
        x = rand(W * 0.2, W * 0.8); y = rand(H * 0.2, H * 0.8);
        var angle = rand(0, Math.PI * 2);
        var speed = rand(10, 22);
        vx = Math.cos(angle) * speed; vy = Math.sin(angle) * speed; break;
    }
    return { x: x, y: y, vx: vx, vy: vy };
  }

  // --- Initialization ---

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
  }

  function initStreamLines(count) {
    streamLines = [];
    for (var i = 0; i < count; i++) {
      streamLines.push({
        x: rand(0, W),
        y: rand(0, H),
        length: rand(70, 200),
        speed: rand(8, 22),
        alpha: rand(0.08, 0.22)
      });
    }
  }

  function initShards(count) {
    shards = [];
    for (var i = 0; i < count; i++) {
      var sp = spawnPosition();
      var speed = rand(14, 32);
      var mag = Math.sqrt(sp.vx * sp.vx + sp.vy * sp.vy) || 1;
      shards.push({
        x: sp.x, y: sp.y,
        vx: (sp.vx / mag) * speed,
        vy: (sp.vy / mag) * speed,
        size: rand(14, 34),
        rotation: rand(0, Math.PI * 2),
        rotSpeed: rand(0.7, 2.0),
        phase: rand(0, Math.PI * 2)
      });
    }
  }

  function initEmbers(count) {
    embers = [];
    for (var i = 0; i < count; i++) {
      var sp = spawnPosition();
      var speed = rand(12, 28);
      var mag = Math.sqrt(sp.vx * sp.vx + sp.vy * sp.vy) || 1;
      embers.push({
        x: sp.x, y: sp.y,
        vx: (sp.vx / mag) * speed,
        vy: (sp.vy / mag) * speed,
        size: rand(5, 14),
        rotation: rand(0, Math.PI * 2),
        phase: rand(0, Math.PI * 2)
      });
    }
  }

  // --- Drawing ---

  function drawGradientBackground() {
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgb(3, 5, 3)');
    grad.addColorStop(0.45, 'rgb(5, 10, 6)');
    grad.addColorStop(1, 'rgb(7, 13, 8)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  function drawDataStreamLines(dt) {
    for (var i = 0; i < streamLines.length; i++) {
      var sl = streamLines[i];
      sl.y -= sl.speed * dt;
      if (sl.y + sl.length < 0) {
        sl.y = H + rand(10, 50);
        sl.x = rand(0, W);
        sl.alpha = rand(0.08, 0.22);
        sl.length = rand(70, 200);
        sl.speed = rand(8, 22);
      }

      // glow pass
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.lineTo(sl.x, sl.y + sl.length);
      ctx.strokeStyle = 'rgba(10, 110, 20, ' + (sl.alpha * 0.35) + ')';
      ctx.lineWidth = 3;
      ctx.stroke();

      // core line
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.lineTo(sl.x, sl.y + sl.length);
      ctx.strokeStyle = 'rgba(30, 200, 40, ' + sl.alpha + ')';
      ctx.lineWidth = 1.15;
      ctx.stroke();
    }
  }

  function drawCRTScanlines() {
    var opacity = 0.028 + Math.sin(animationTime * 0.45) * 0.008;
    ctx.strokeStyle = 'rgba(0, 48, 0, ' + opacity + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var y = 0; y < H; y += 11) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
  }

  function drawLightSweep(dt) {
    lightSweepY -= 95 * dt;
    if (lightSweepY < -140) {
      lightSweepY = H + 220;
    }

    var sweepHeight = 150;
    var opacity = 0.045 + Math.sin(animationTime * 0.75) * 0.012;
    var grad = ctx.createLinearGradient(0, lightSweepY, 0, lightSweepY + sweepHeight);
    grad.addColorStop(0, 'rgba(20, 200, 20, 0)');
    grad.addColorStop(0.5, 'rgba(30, 220, 40, ' + opacity + ')');
    grad.addColorStop(1, 'rgba(20, 200, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, lightSweepY, W, sweepHeight);
  }

  function wrapCoord(val, max, margin) {
    if (val < -margin) return max + margin;
    if (val > max + margin) return -margin;
    return val;
  }

  function updateAndDrawShards(dt) {
    for (var i = 0; i < shards.length; i++) {
      var s = shards[i];

      // perpendicular sinusoidal drift
      var driftAngle = Math.atan2(s.vy, s.vx) + Math.PI * 0.5;
      var drift = Math.sin(animationTime * 0.22 + s.phase) * 10 * dt;
      s.x += s.vx * dt + Math.cos(driftAngle) * drift;
      s.y += s.vy * dt + Math.sin(driftAngle) * drift;

      s.rotation += s.rotSpeed * dt;

      s.x = wrapCoord(s.x, W, 50);
      s.y = wrapCoord(s.y, H, 50);

      var alpha = 0.16 + Math.sin(animationTime * 1.6 + s.phase) * 0.07;
      var shimmer = 0.55 + 0.45 * Math.sin(animationTime * 2.6 + s.phase * 2 + s.rotation);

      var sz = s.size;
      var p0 = rotatePoint(s.x, s.y - sz, s.x, s.y, s.rotation);
      var p1 = rotatePoint(s.x - sz * 0.5, s.y + sz * 0.5, s.x, s.y, s.rotation);
      var p2 = rotatePoint(s.x + sz * 0.5, s.y + sz * 0.5, s.x, s.y, s.rotation);

      var fr = Math.round(6 + shimmer * 10);
      var fg = Math.round(12 + shimmer * 22);
      var fb = Math.round(10 + shimmer * 14);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.fillStyle = 'rgb(' + fr + ',' + fg + ',' + fb + ')';
      ctx.fill();

      var er = 0;
      var eg = Math.round(160 + shimmer * 95);
      var eb = Math.round(80 + shimmer * 70);
      ctx.strokeStyle = 'rgba(' + er + ',' + eg + ',' + eb + ',' + (alpha * (0.75 + shimmer * 0.25)) + ')';
      ctx.lineWidth = 2 + shimmer * 1.1;
      ctx.stroke();

      var highlightPhase = (s.rotation + animationTime * 1.4) % (Math.PI * 2);
      if (highlightPhase < Math.PI) {
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = 'rgba(0, 255, 128, ' + (alpha * shimmer * 0.85) + ')';
        ctx.lineWidth = 2.6 * shimmer;
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
    }
  }

  function updateAndDrawEmbers(dt) {
    for (var i = 0; i < embers.length; i++) {
      var e = embers[i];

      var driftAngle = Math.atan2(e.vy, e.vx) + Math.PI * 0.5;
      var drift = Math.sin(animationTime * 0.28 + e.phase) * 7 * dt;
      e.x += e.vx * dt + Math.cos(driftAngle) * drift;
      e.y += e.vy * dt + Math.sin(driftAngle) * drift;

      e.rotation += 1.15 * dt;

      e.x = wrapCoord(e.x, W, 30);
      e.y = wrapCoord(e.y, H, 30);

      var alpha = 0.18 + Math.sin(animationTime * 2.0 + e.phase) * 0.08;
      var shimmer = 0.55 + 0.45 * Math.sin(animationTime * 3.2 + e.phase * 3);
      var sz = e.size * (0.85 + shimmer * 0.35);

      var top = rotatePoint(e.x, e.y - sz, e.x, e.y, e.rotation);
      var right = rotatePoint(e.x + sz * 0.6, e.y, e.x, e.y, e.rotation);
      var bottom = rotatePoint(e.x, e.y + sz, e.x, e.y, e.rotation);
      var left = rotatePoint(e.x - sz * 0.6, e.y, e.x, e.y, e.rotation);

      var eg = Math.round(185 + shimmer * 70);
      var eb = Math.round(95 + shimmer * 85);
      ctx.globalAlpha = alpha * shimmer;

      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(bottom.x, bottom.y);
      ctx.lineTo(left.x, left.y);
      ctx.closePath();
      ctx.fillStyle = 'rgb(0,' + eg + ',' + eb + ')';
      ctx.fill();

      ctx.strokeStyle = 'rgba(0, 255, 150, ' + (alpha * shimmer * 0.95) + ')';
      ctx.lineWidth = 1.6 * shimmer;
      ctx.stroke();

      ctx.globalAlpha = 1;
    }
  }

  // --- Main loop ---

  function animate(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    var dt = (timestamp - lastFrameTime) / 1000;
    if (dt > 0.1) dt = 0.1;
    lastFrameTime = timestamp;
    animationTime += dt;

    drawGradientBackground();
    drawDataStreamLines(dt);
    drawCRTScanlines();
    drawLightSweep(dt);
    updateAndDrawShards(dt);
    updateAndDrawEmbers(dt);

    requestAnimationFrame(animate);
  }

  function init() {
    resize();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ctx.fillStyle = '#030503';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    initStreamLines(STREAM_COUNT);
    initShards(SHARD_COUNT);
    initEmbers(EMBER_COUNT);
    lightSweepY = H + 200;
    requestAnimationFrame(animate);
  }

  window.addEventListener('resize', function () {
    resize();
    initStreamLines(STREAM_COUNT);
  });

  init();
})();

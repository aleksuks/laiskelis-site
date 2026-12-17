/* "Kortelės" (258): the board's sea, one canvas.
   Sky, a harbour with a lighthouse on the right, rows of waves. A boat per
   phone (the student's own design, teacher/boat.js) sails from the left
   towards the harbour as its student learns the cards (x = known / all),
   fills with water when they stop answering and goes under; it docks when
   they know every card. Above each boat: how many cards they know.
   The camera now and then looks closer at a boat that is working (and at a
   new or redesigned boat in the lobby). Boats that dock close together are
   celebrated together: zoom on the harbour, the bell, confetti, their names.

   Skin "plane" (275): Sea.create(canvas, { skin: "plane" }) draws the same
   game in the sky: rows of planes at different heights over a field, cloud
   puffs drifting past instead of waves, an airfield with a control tower on
   the right. A quiet plane loses height (smoke when it is nearly down) and
   lands in the grass; one that knows every card lands on the runway.

   Sea.create(canvas, { cheer: fn, skin }) → { update(state), stop() }
   state: { live, sailing, idle, sink, boats: [{ id, name, design, known,
            total, done, sunk, gone, quietAt (Date ms of the last answer) }] } */
var Sea = (function () {
  var TAU = Math.PI * 2;
  var GATHER_MS = 1800;            // tuning knob: boats docking this close together share one party
  var PARTY_MS = 5600, PARTY_GAP_MS = 1000;
  var SPOT_EVERY_MS = [15000, 24000], SPOT_MS = 4200, SPOT_NEW_MS = 2800;
  var MAX_ROWS = 7;
  var CONFETTI = ["#c4313a", "#f2c014", "#1c844b", "#1f4fb5", "#b2367a", "#ff8a3d", "#ffffff"];

  var imgs = {};
  function boatImage(design, skin, gear) {
    var key = (skin || "") + (gear === false ? "-up" : "") + JSON.stringify(Boat.norm(design));
    if (!imgs[key]) {
      var svg = Boat.svg(design, skin, gear);
      svg.setAttribute("width", "240");
      svg.setAttribute("height", "200");
      var im = new Image();
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      imgs[key] = im;
    }
    return imgs[key];
  }

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(c1, c2, k) {
    var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    var r = Math.round(((a >> 16) & 255) * (1 - k) + ((b >> 16) & 255) * k);
    var g = Math.round(((a >> 8) & 255) * (1 - k) + ((b >> 8) & 255) * k);
    var bl = Math.round((a & 255) * (1 - k) + (b & 255) * k);
    return "rgb(" + r + "," + g + "," + bl + ")";
  }
  function easeOutBack(x) { var c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }

  function create(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d");
    var PLANE = opts.skin === "plane";
    var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var W = 0, H = 0, dpr = 1;
    var boats = {}, order = [], first = true, slots = 0;
    var st = { live: true, sailing: false, idle: 25, sink: 35 };
    var cam = null, camT = null;
    var pending = [], party = null, partyEnd = 0;
    var spot = null, spotQueue = [], nextSpot = performance.now() + 9000;
    var bits = [];
    var clouds = [0, 1, 2, 3, 4].map(function (i) {
      return { x: rnd(0, 1), y: rnd(0.04, 0.2), s: rnd(0.7, 1.3), v: rnd(0.004, 0.01) };
    });
    var gulls = [0, 1, 2].map(function () { return { x: rnd(0, 1), y: rnd(0.06, 0.2), v: rnd(0.02, 0.04), ph: rnd(0, TAU) }; });
    var raf = null, last = performance.now(), t = 0;

    function resize() {
      var r = canvas.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1;
      W = r.width;
      H = r.height;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
    }
    var ro = new ResizeObserver(resize);
    ro.observe(canvas);

    /* ---------- layout ---------- */

    function horizon() { return PLANE ? H * 0.8 : H * 0.3; }
    function rows() { return clamp(order.length, 1, MAX_ROWS); }
    function rowY(r, R) {
      var top = PLANE ? H * 0.2 : horizon() + H * 0.12, bot = PLANE ? H * 0.66 : H * 0.86;
      return R === 1 ? (PLANE ? H * 0.45 : H * 0.62) : top + (bot - top) * r / (R - 1);
    }
    function rowS(r, R) { return R === 1 ? 1 : 0.6 + 0.4 * r / (R - 1); }
    function baseBW() { return Math.min(W / 10.5, H / 5, 170); }
    // the quay's water edge, leaning out towards the front
    function quayX(y) { if (PLANE) return W * 0.97; var h = horizon(); return W * (0.9 - 0.065 * (y - h) / (H - h)); }
    // plane skin: where a row's planes touch the ground (the field, nearer rows lower)
    function groundY(r, R) { return H * 0.84 + H * 0.12 * (R === 1 ? 0.5 : r / (R - 1)); }

    function layout() {
      var R = rows(), docked = {};
      order.slice().sort(function (a, b) { return (a.dockedAt || 0) - (b.dockedAt || 0); }).forEach(function (b) {
        var row = b.slot % R;
        if (b.done) { b.dockK = docked[row] || 0; docked[row] = b.dockK + 1; }
      });
      order.forEach(function (b) {
        var row = b.slot % R, col = Math.floor(b.slot / R);
        var s = rowS(row, R), bw = baseBW() * s, y = rowY(row, R) + (col % 2) * 4 * s;
        var start = W * 0.06 + col * bw * 0.9 + (row % 2) * bw * 0.35;
        var end = Math.max(start, quayX(y) - bw * (1.6 + 0.25 * col));
        var p = b.total ? Math.min(1, b.known / b.total) : 0;
        b.row = row;
        b.s = s;
        b.bw = bw;
        b.y = PLANE && b.done ? groundY(row, R) : y;
        b.end = end;
        b.tx = b.done ? quayX(y) - bw * (0.6 + 0.92 * b.dockK) : start + (end - start) * p;
      });
      // boats of a row keep a little apart (no pile of sails and names)
      for (var r = 0; r < R; r++) {
        var row = order.filter(function (b) { return b.row === r && !b.done; }).sort(function (a, b) { return a.tx - b.tx; });
        for (var i = 1; i < row.length; i++) row[i].tx = Math.max(row[i].tx, row[i - 1].tx + row[i].bw * 0.85);
        for (var j = row.length - 1; j >= 0; j--) {
          var lim = j === row.length - 1 ? row[j].end : row[j + 1].tx - row[j].bw * 0.85;
          row[j].tx = Math.min(row[j].tx, lim);
        }
      }
      order.forEach(function (b) { if (b.sx === null) b.sx = b.enter ? -b.bw : b.tx; });
    }

    function level(b) {
      if (!st.live || !st.sailing || b.done) return 0;
      if (b.sunk) return 1 - 0.8 * (b.rescue || 0) / (b.rescueN || 5);   // pumping it back up (263)
      return Boat.level((Date.now() - b.quietAt) / 1000, st.idle, st.sink);
    }

    /* ---------- the director: parties first, then a closer look now and then ---------- */

    function wide() { return { x: W / 2, y: H / 2, z: 1 }; }

    function startParty(now) {
      var group = pending.map(function (p) { return boats[p.id]; }).filter(Boolean);
      pending = [];
      if (!group.length) return;
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      group.forEach(function (b) {
        x0 = Math.min(x0, b.tx - b.bw * 0.9);
        x1 = Math.max(x1, quayX(b.y) + b.bw * 0.4);
        y0 = Math.min(y0, b.y - b.bw * 1.25);
        y1 = Math.max(y1, b.y + b.bw * 0.45);
      });
      var z = reduced ? 1 : clamp(Math.min(W / (x1 - x0), H / (y1 - y0)) * 0.8, 1, 2.4);
      party = {
        ids: group.map(function (b) { return b.id; }),
        names: group.map(function (b) { return b.name; }),
        start: now, until: now + PARTY_MS,
        cam: reduced ? wide() : { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: z },
      };
      spot = null;
      if (opts.cheer) opts.cheer();
      burst(reduced ? 60 : 220);
      setTimeout(function () { if (party && raf) burst(reduced ? 0 : 120); }, 1300);
    }

    function direct(now) {
      if (party && now > party.until) { party = null; partyEnd = now; }
      if (!party && pending.length && now - pending[pending.length - 1].at > GATHER_MS && now - partyEnd > PARTY_GAP_MS) startParty(now);
      if (party) { camT = party.cam; return; }
      if (spot && (now > spot.until || !boats[spot.id] || level(boats[spot.id]) > 0)) spot = null;
      if (!spot && !reduced) {
        while (spotQueue.length && !boats[spotQueue[0]]) spotQueue.shift();
        if (spotQueue.length) spot = { id: spotQueue.shift(), until: now + SPOT_NEW_MS };
        else if (st.live && st.sailing && now > nextSpot) {
          // someone who is working right now, never a sinking boat
          var busy = order.filter(function (b) { return !b.done && !b.gone && level(b) === 0 && Date.now() - b.quietAt < 10000; });
          if (busy.length) spot = { id: busy[Math.floor(Math.random() * busy.length)].id, until: now + SPOT_MS };
          nextSpot = now + rnd(SPOT_EVERY_MS[0], SPOT_EVERY_MS[1]);
        }
      }
      if (spot) {
        var b = boats[spot.id];
        camT = { x: b.sx, y: b.y - b.bw * 0.45, z: clamp(W * 0.24 / b.bw, 1.5, 3) };
      } else camT = wide();
    }

    function burst(n) {
      for (var i = 0; i < n; i++) {
        var left = i % 2 === 0;
        bits.push({
          x: left ? -10 : W + 10, y: H * rnd(0.35, 0.75),
          vx: (left ? 1 : -1) * rnd(W * 0.25, W * 0.75), vy: -rnd(H * 0.7, H * 1.4),
          r: rnd(0, TAU), vr: rnd(-9, 9), w: rnd(7, 13), h: rnd(4, 8),
          c: CONFETTI[i % CONFETTI.length], wob: rnd(0, TAU),
        });
      }
    }

    /* ---------- drawing ---------- */

    function drawSky() {
      var h = horizon();
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#8ccbf2");
      g.addColorStop(1, "#e6f5fc");
      ctx.fillStyle = g;
      ctx.fillRect(-W, -H, W * 3, h + H);
      // sun
      var sx = W * 0.12, sy = H * 0.1, sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.16);
      sg.addColorStop(0, "rgba(255, 244, 196, 1)");
      sg.addColorStop(0.3, "rgba(255, 232, 150, 0.9)");
      sg.addColorStop(1, "rgba(255, 232, 150, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sx, sy, H * 0.16, 0, TAU); ctx.fill();
      // clouds
      clouds.forEach(function (c) {
        var x = ((c.x + t * c.v) % 1.3 - 0.15) * W, y = c.y * H, s = c.s * H * 0.035;
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.beginPath();
        ctx.arc(x, y, s, 0, TAU); ctx.arc(x + s * 1.1, y - s * 0.5, s * 1.25, 0, TAU);
        ctx.arc(x + s * 2.3, y, s * 0.95, 0, TAU); ctx.arc(x + s * 1.2, y + s * 0.25, s, 0, TAU);
        ctx.fill();
      });
      // gulls
      ctx.strokeStyle = "rgba(60, 70, 80, 0.7)";
      ctx.lineWidth = 2;
      gulls.forEach(function (gl) {
        var x = ((gl.x + t * gl.v) % 1.2 - 0.1) * W, y = gl.y * H + Math.sin(t + gl.ph) * 8, f = Math.sin(t * 6 + gl.ph) * 4, s = H * 0.012;
        ctx.beginPath();
        ctx.moveTo(x - s, y - f * 0.5); ctx.quadraticCurveTo(x - s * 0.5, y - s * 0.6 - f, x, y);
        ctx.quadraticCurveTo(x + s * 0.5, y - s * 0.6 - f, x + s, y - f * 0.5);
        ctx.stroke();
      });
      // islands on the horizon
      ctx.fillStyle = "#6f9c8b";
      ctx.beginPath();
      ctx.moveTo(W * 0.22, h);
      ctx.quadraticCurveTo(W * 0.3, h - H * 0.05, W * 0.38, h - H * 0.015);
      ctx.quadraticCurveTo(W * 0.42, h - H * 0.03, W * 0.47, h);
      ctx.moveTo(W * 0.58, h);
      ctx.quadraticCurveTo(W * 0.64, h - H * 0.03, W * 0.7, h);
      ctx.fill();
    }

    function drawFarSea() {
      var h = horizon(), g = ctx.createLinearGradient(0, h, 0, H);
      g.addColorStop(0, "#9ccbe9");
      g.addColorStop(1, "#3a7fb8");
      ctx.fillStyle = g;
      ctx.fillRect(-W, h, W * 3, H * 2);
      // glints
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.5;
      for (var i = 0; i < 14; i++) {
        var gx = ((i * 0.137 + t * 0.01 * (i % 3 + 1)) % 1) * W * 0.85, gy = h + H * 0.012 * (i % 7 + 1);
        var a = Math.max(0, Math.sin(t * 1.5 + i * 2.1));
        ctx.globalAlpha = a;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 14, gy); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    function wave(x, y0, s, r) {
      return y0 + (3 + 4 * s) * Math.sin(x * 0.012 + t * 1.4 + r * 1.7) + (1.5 + 2 * s) * Math.sin(x * 0.031 - t * 1.9 + r);
    }

    function drawBand(r, R) {
      var s = rowS(r, R), y0 = rowY(r, R) + 3 * s, k = R === 1 ? 1 : r / (R - 1);
      ctx.fillStyle = mix("#6eaad8", "#2c6eab", k);
      ctx.beginPath();
      ctx.moveTo(-W, H * 2);
      for (var x = -20; x <= W + 20; x += 14) ctx.lineTo(x, wave(x, y0, s, r));
      ctx.lineTo(W * 2, H * 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      for (var x2 = -20; x2 <= W + 20; x2 += 14) {
        var y = wave(x2, y0, s, r);
        if (x2 === -20) ctx.moveTo(x2, y); else ctx.lineTo(x2, y);
      }
      ctx.stroke();
    }

    function boatY(b) {
      var lv = b.shown, bh = b.bw * 100 / 120;
      if (PLANE) {
        if (b.done) return b.sy;
        var g = groundY(b.row, rows());
        return b.sy + Math.sin(t * 1.7 + b.ph) * 3 * b.s * (1 - lv) + lv * lv * (g - b.sy);
      }
      return b.sy + Math.sin(t * 1.7 + b.ph) * 2.4 * b.s * (1 - lv) + lv * lv * bh * 0.98;
    }

    function drawBoat(b) {
      // planes fold their wheels up in flight and lower them to land (losing height, or the runway)
      var im = PLANE && !b.done && b.shown < 0.35 ? b.imgUp : b.img;
      if (!im || !im.complete || !im.naturalWidth) return;
      var bw = b.bw, bh = bw * 100 / 120, lv = b.shown;
      var shake = b.lvl > 0 && b.lvl < 1 ? Math.sin(t * 15 + b.ph) * 0.035 * b.lvl : 0;
      var tilt = PLANE ? (b.done ? 0 : Math.sin(t * 1.3 + b.ph) * 0.03 * (1 - lv) + shake + lv * (1 - lv) * 1.1 + (lv > 0.97 ? 0.05 : 0))
        : Math.sin(t * 1.3 + b.ph) * 0.035 + shake + lv * lv * 0.45;
      ctx.save();
      ctx.globalAlpha = b.gone ? 0.5 : 1;
      ctx.translate(b.sx, boatY(b));
      ctx.rotate(tilt);
      ctx.drawImage(im, -bw / 2, -bh * 0.86, bw, bh);
      ctx.restore();
    }

    // what goes on top of a row's own water: the wake, bubbles
    function drawSpray(b) {
      if (PLANE) return drawTrail(b);
      var s = b.s, y = b.sy + 4 * s;
      if (b.tx - b.sx > 3 && b.shown < 0.3) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
        ctx.lineWidth = 2 * s;
        for (var i = 0; i < 3; i++) {
          var d = ((t * 1.6 + i / 3) % 1), x = b.sx - b.bw * (0.45 + d * 0.5);
          ctx.globalAlpha = 1 - d;
          ctx.beginPath(); ctx.moveTo(x, y + i * 2 * s); ctx.lineTo(x - 14 * s, y + i * 2 * s + 2 * s); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      if (b.lvl >= 1 || b.lvl > 0.6) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 1.5 * s;
        for (var j = 0; j < 4; j++) {
          var ph = (t * 0.7 + j / 4) % 1;
          ctx.globalAlpha = 1 - ph;
          ctx.beginPath();
          ctx.arc(b.sx + Math.sin(j * 2.3 + t) * 8 * s, y - ph * 34 * s, (2.5 + (j % 2) * 1.5) * s, 0, TAU);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }

    /* ---------- the plane skin ---------- */

    function drawAir() {
      var h = horizon(), g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#6fb8ea");
      g.addColorStop(1, "#e3f4fc");
      ctx.fillStyle = g;
      ctx.fillRect(-W, -H, W * 3, h + H);
      var sx = W * 0.1, sy = H * 0.1, sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.16);
      sg.addColorStop(0, "rgba(255, 244, 196, 1)");
      sg.addColorStop(0.3, "rgba(255, 232, 150, 0.9)");
      sg.addColorStop(1, "rgba(255, 232, 150, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sx, sy, H * 0.16, 0, TAU); ctx.fill();
      clouds.forEach(function (c, i) {        // far clouds, high and slow
        puff(((c.x + t * c.v * 0.6) % 1.3 - 0.15) * W, (c.y * 0.6 + 0.05 * (i % 2)) * H, c.s * H * 0.03, "rgba(255, 255, 255, 0.8)");
      });
      ctx.strokeStyle = "rgba(60, 70, 80, 0.6)";
      ctx.lineWidth = 2;
      gulls.forEach(function (gl) {
        var x = ((gl.x + t * gl.v) % 1.2 - 0.1) * W, y = (gl.y + 0.5) * H + Math.sin(t + gl.ph) * 8, f = Math.sin(t * 6 + gl.ph) * 4, s = H * 0.01;
        ctx.beginPath();
        ctx.moveTo(x - s, y - f * 0.5); ctx.quadraticCurveTo(x - s * 0.5, y - s * 0.6 - f, x, y);
        ctx.quadraticCurveTo(x + s * 0.5, y - s * 0.6 - f, x + s, y - f * 0.5);
        ctx.stroke();
      });
      // hills on the horizon
      ctx.fillStyle = "#8fb79a";
      ctx.beginPath();
      ctx.moveTo(-W, h);
      ctx.quadraticCurveTo(W * 0.12, h - H * 0.07, W * 0.3, h - H * 0.01);
      ctx.quadraticCurveTo(W * 0.45, h - H * 0.06, W * 0.62, h);
      ctx.lineTo(W * 2, h);
      ctx.fill();
    }

    function drawField() {
      var h = horizon(), g = ctx.createLinearGradient(0, h, 0, H);
      g.addColorStop(0, "#9fcf72");
      g.addColorStop(1, "#5c9a3f");
      ctx.fillStyle = g;
      ctx.fillRect(-W, h, W * 3, H * 2);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";       // mown stripes, leaning in perspective
      ctx.lineWidth = H * 0.012;
      for (var i = -6; i < 18; i++) {
        var x = W * i / 12;
        ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + (x - W * 0.4) * 0.6, H); ctx.stroke();
      }
      // trees along the far edge
      for (var k = 0; k < 9; k++) {
        var tx = W * (0.04 + k * 0.071), ty = h + H * 0.004, r = H * (0.018 + 0.006 * (k % 3));
        ctx.fillStyle = "#6b4a2b";
        ctx.fillRect(tx - r * 0.12, ty - r * 0.6, r * 0.24, r * 0.6);
        ctx.fillStyle = k % 2 ? "#3f7d3a" : "#4c8f45";
        ctx.beginPath(); ctx.arc(tx, ty - r * 1.2, r, 0, TAU); ctx.fill();
      }
    }

    function puff(x, y, s, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, s, 0, TAU); ctx.arc(x + s * 1.1, y - s * 0.5, s * 1.25, 0, TAU);
      ctx.arc(x + s * 2.3, y, s * 0.95, 0, TAU); ctx.arc(x + s * 1.2, y + s * 0.25, s, 0, TAU);
      ctx.fill();
    }

    // a row's cloud puffs drift past in front of its planes (the waves of the sea)
    function drawCloudRow(r, R) {
      var s = rowS(r, R), y0 = rowY(r, R) + 10 * s, size = baseBW() * s * 0.16;
      for (var i = 0; i < 2; i++) {
        var x = (((i * 0.55 + r * 0.23) + t * 0.012 * (1 + s)) % 1.25 - 0.15) * W;
        puff(x, y0 + Math.sin(i * 2 + r) * 6 * s, size * (1 + (i % 2) * 0.4), "rgba(255, 255, 255, 0.82)");
      }
    }

    // behind a plane: a thin trail while it flies, smoke when it is losing height
    function drawTrail(b) {
      var s = b.s, bh = b.bw * 100 / 120, y = boatY(b) - bh * 0.3;
      if (b.done || b.shown > 0.97) return;
      if (b.lvl > 0.4) {
        for (var j = 0; j < 5; j++) {
          var ph = (t * 0.9 + j / 5) % 1;
          ctx.globalAlpha = (1 - ph) * 0.7;
          ctx.fillStyle = "#7d868c";
          ctx.beginPath();
          ctx.arc(b.sx - b.bw * (0.45 + ph * 0.6), y - ph * 20 * s, (4 + ph * 9) * s, 0, TAU);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
        ctx.lineWidth = 2 * s;
        for (var i = 0; i < 2; i++) {
          var d = (t * 1.2 + i / 2) % 1, x = b.sx - b.bw * (0.5 + d * 0.5);
          ctx.globalAlpha = 1 - d;
          ctx.beginPath(); ctx.moveTo(x, y + i * 5 * s); ctx.lineTo(x - 22 * s, y + i * 5 * s); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    function drawAirfield(now) {
      var h = horizon(), x0 = W * 0.6;
      // the runway: a grey strip across the field towards the right
      ctx.fillStyle = "#8d9499";
      ctx.beginPath();
      ctx.moveTo(x0 + W * 0.06, h + H * 0.02); ctx.lineTo(W * 2, h + H * 0.02); ctx.lineTo(W * 2, H); ctx.lineTo(x0, H);
      ctx.fill();
      ctx.strokeStyle = "#f6f3ea";
      ctx.lineWidth = H * 0.006;
      ctx.setLineDash([W * 0.025, W * 0.02]);
      ctx.beginPath(); ctx.moveTo(x0 + W * 0.05, h + H * 0.09); ctx.lineTo(W, h + H * 0.09); ctx.stroke();
      ctx.setLineDash([]);
      // hangar
      var hx = W * 0.8, hy = h + H * 0.015, hw = W * 0.09, hh = H * 0.07;
      ctx.fillStyle = "#c9cdd0";
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy - hh * 0.6); ctx.quadraticCurveTo(hx + hw / 2, hy - hh * 1.25, hx + hw, hy - hh * 0.6); ctx.lineTo(hx + hw, hy); ctx.fill();
      ctx.fillStyle = "#5f686d";
      ctx.fillRect(hx + hw * 0.2, hy - hh * 0.5, hw * 0.6, hh * 0.5);
      // windsock
      var wx = W * 0.66, wy = h - H * 0.06;
      ctx.strokeStyle = "#3b4650"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(wx, h + H * 0.01); ctx.lineTo(wx, wy); ctx.stroke();
      var flap = Math.sin(t * 4) * H * 0.004;
      ctx.fillStyle = "#ff8a3d";
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + W * 0.03, wy + H * 0.006 + flap); ctx.lineTo(wx + W * 0.03, wy + H * 0.016 + flap); ctx.lineTo(wx, wy + H * 0.022); ctx.fill();
      // control tower, its beacon sweeping like the lighthouse (faster and golden at a party)
      var lx = W * 0.955, lb = h + H * 0.03, lh = H * 0.3, lw = W * 0.028;
      ctx.fillStyle = "#e9e4d8";
      ctx.fillRect(lx - lw / 2, lb - lh, lw, lh);
      ctx.fillStyle = "#c4313a";
      ctx.fillRect(lx - lw / 2, lb - lh * 0.55, lw, lh * 0.05);
      var cy = lb - lh, cw = lw * 2;
      ctx.fillStyle = "#3b4650";
      ctx.beginPath(); ctx.moveTo(lx - cw * 0.4, cy); ctx.lineTo(lx + cw * 0.4, cy); ctx.lineTo(lx + cw / 2, cy - lw * 0.9); ctx.lineTo(lx - cw / 2, cy - lw * 0.9); ctx.fill();
      var festive = !!party;
      ctx.fillStyle = festive && Math.sin(now / 90) > 0 ? "#ffd65a" : "#bfe3f5";
      ctx.fillRect(lx - cw * 0.42, cy - lw * 0.75, cw * 0.84, lw * 0.5);
      var ly = cy - lw * 1.1, a = Math.PI + Math.sin(t * (festive ? 3.2 : 0.8)) * 0.9, len = W * 0.5;
      var bg = ctx.createRadialGradient(lx, ly, 0, lx, ly, len);
      bg.addColorStop(0, festive ? "rgba(255, 214, 90, 0.55)" : "rgba(255, 246, 200, 0.35)");
      bg.addColorStop(1, "rgba(255, 246, 200, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.arc(lx, ly, len, a - 0.08, a + 0.08); ctx.closePath(); ctx.fill();
      ctx.fillStyle = festive && Math.sin(now / 90) > 0 ? "#ffd65a" : "#c4313a";
      ctx.beginPath(); ctx.arc(lx, ly, lw * 0.25, 0, TAU); ctx.fill();
    }

    function drawQuay(now) {
      var h = horizon(), top = quayX(h), bot = quayX(H);
      var g = ctx.createLinearGradient(top, 0, W, 0);
      g.addColorStop(0, "#a87b4a");
      g.addColorStop(1, "#7d5630");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(top, h - 2); ctx.lineTo(W * 2, h - 2); ctx.lineTo(W * 2, H * 2); ctx.lineTo(bot, H * 2); ctx.lineTo(bot, H); ctx.closePath();
      ctx.fill();
      // planks
      ctx.strokeStyle = "rgba(60, 35, 15, 0.35)";
      ctx.lineWidth = 1.5;
      for (var i = 1; i < 6; i++) {
        var k = i / 6;
        ctx.beginPath();
        ctx.moveTo(top + (W - top) * k, h); ctx.lineTo(bot + (W - bot) * k, H);
        ctx.stroke();
      }
      ctx.strokeStyle = "#4f3218";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(top, h); ctx.lineTo(bot, H); ctx.stroke();
      // bollards at every row
      var R = rows();
      for (var r = 0; r < R; r++) {
        var y = rowY(r, R), s = rowS(r, R), x = quayX(y) + 10 * s;
        ctx.fillStyle = "#3b2a1c";
        ctx.beginPath(); ctx.ellipse(x, y - 6 * s, 6 * s, 4 * s, 0, 0, TAU); ctx.fill();
        ctx.fillRect(x - 4 * s, y - 6 * s, 8 * s, 10 * s);
      }
      // lighthouse
      var lx = W * 0.955, lb = h + H * 0.05, lh = H * 0.24, lw = W * 0.032;
      for (var sgm = 0; sgm < 5; sgm++) {
        var y1 = lb - lh * sgm / 5, y2 = lb - lh * (sgm + 1) / 5;
        var w1 = lw * (1 - 0.3 * sgm / 5), w2 = lw * (1 - 0.3 * (sgm + 1) / 5);
        ctx.fillStyle = sgm % 2 ? "#fffdf6" : "#c4313a";
        ctx.beginPath();
        ctx.moveTo(lx - w1 / 2, y1); ctx.lineTo(lx + w1 / 2, y1); ctx.lineTo(lx + w2 / 2, y2); ctx.lineTo(lx - w2 / 2, y2);
        ctx.fill();
      }
      var ly = lb - lh - lw * 0.35, festive = !!party;
      // the beam sweeps; faster and golden at a party
      var a = t * (festive ? 3.2 : 0.8), len = W * 0.55;
      var bg = ctx.createRadialGradient(lx, ly, 0, lx, ly, len);
      bg.addColorStop(0, festive ? "rgba(255, 214, 90, 0.55)" : "rgba(255, 246, 200, 0.4)");
      bg.addColorStop(1, "rgba(255, 246, 200, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.arc(lx, ly, len, a - 0.09, a + 0.09);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#3b4650";
      ctx.fillRect(lx - lw * 0.42, ly - lw * 0.1, lw * 0.84, lw * 0.5);
      ctx.fillStyle = festive && Math.sin(now / 90) > 0 ? "#ffd65a" : "#fff3b0";
      ctx.fillRect(lx - lw * 0.3, ly - lw * 0.05, lw * 0.6, lw * 0.38);
      ctx.fillStyle = "#c4313a";
      ctx.beginPath(); ctx.moveTo(lx - lw * 0.5, ly - lw * 0.1); ctx.lineTo(lx, ly - lw * 0.55); ctx.lineTo(lx + lw * 0.5, ly - lw * 0.1); ctx.fill();
    }

    function pill(x, y, text, size, fg, bgc) {
      ctx.font = "700 " + size + "px 'Atkinson Hyperlegible Next', system-ui, sans-serif";
      var w = ctx.measureText(text).width + size * 0.9, hh = size * 1.45;
      ctx.fillStyle = bgc;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - w / 2, y, w, hh, hh / 2); else ctx.rect(x - w / 2, y, w, hh);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y + hh / 2 + size * 0.05);
    }

    // One label per boat above the mast: what they know (a green number; ⚓
    // in harbour) and the name. A boat under water: just the name, on the
    // water, greyed. Drawn back to front, so the nearer ones stay readable.
    function drawLabels(now) {
      var FONT = "'Atkinson Hyperlegible Next', system-ui, sans-serif";
      // Labels live in world space: undo the camera zoom so they keep their
      // wide-view size on screen and don't hide the zoomed-in boats.
      var k = cam && cam.z > 1 ? 1 / cam.z : 1;
      order.slice().sort(function (a, b) { return a.sy - b.sy; }).forEach(function (b) {
        var s = b.s, bh = b.bw * 100 / 120, y = boatY(b);
        var down = b.lvl >= 1 || b.sunk, inParty = party && party.ids.indexOf(b.id) >= 0;
        ctx.globalAlpha = b.gone ? 0.6 : 1;
        if (down) {
          var py = PLANE ? y - bh * 0.9 : b.sy - 30 * s;
          if (b.sunk && b.rescue) pill(b.sx, py, "🛟 " + b.name + " " + b.rescue + "/" + (b.rescueN || 5), Math.max(12, 17 * s) * k, "#fff", "rgba(240, 124, 30, 0.95)");
          else pill(b.sx, py, "💤 " + b.name, Math.max(12, 17 * s) * k, "#5f686d", "rgba(230, 234, 236, 0.92)");
          ctx.globalAlpha = 1;
          return;
        }
        var size = Math.max(13, 18 * s) * k, r = size * 0.95, grow = 1 + 0.45 * b.pop;
        ctx.font = "700 " + size + "px " + FONT;
        var nameW = ctx.measureText(b.name).width, hh = size * 1.5;
        var w = r * 2 + nameW + size * 0.9, x0 = b.sx - w / 2, cy = y - bh * 0.86 - hh / 2 - 6 * s * k;
        ctx.fillStyle = "rgba(255, 255, 255, 0.93)";
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x0 + r, cy - hh / 2, w - r, hh, hh / 2); else ctx.rect(x0 + r, cy - hh / 2, w - r, hh);
        ctx.fill();
        ctx.fillStyle = "#22272b";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(b.name, x0 + r * 2 + size * 0.35, cy + size * 0.05);
        var cx = x0 + r, rr = r * grow;
        if (inParty) {
          var ring = ((now - party.start) / 900) % 1;
          ctx.strokeStyle = "rgba(242, 192, 20, " + (1 - ring) + ")";
          ctx.lineWidth = 4 * s * k;
          ctx.beginPath(); ctx.arc(cx, cy, rr * (1 + ring * 1.6), 0, TAU); ctx.stroke();
        }
        ctx.fillStyle = b.done ? "#f2c014" : "#1c844b";
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.fill();
        ctx.fillStyle = b.done ? "#22272b" : "#ffffff";
        ctx.font = "700 " + Math.round(rr * (String(b.known).length > 1 ? 1.0 : 1.2)) + "px " + FONT;
        ctx.textAlign = "center";
        ctx.fillText(b.done ? (PLANE ? "✈" : "⚓") : String(b.known), cx, cy + rr * 0.06);
        ctx.globalAlpha = 1;
      });
    }

    function drawConfetti(dt) {
      bits = bits.filter(function (p) { return p.y < H + 40; });
      bits.forEach(function (p) {
        p.vy += H * 1.1 * dt;
        p.vx *= Math.pow(0.35, dt);
        p.vy = Math.min(p.vy, H * 0.35);
        p.x += (p.vx + Math.sin(t * 5 + p.wob) * 40) * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.scale(1, Math.cos(t * 7 + p.wob));
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
    }

    function drawBanner(now) {
      if (!party) return;
      var e = now - party.start, left = party.until - now;
      var k = easeOutBack(clamp(e / 550, 0, 1)), alpha = clamp(left / 600, 0, 1);
      var size = Math.min(W * 0.075, H * 0.14);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(W / 2, H * 0.17);
      ctx.scale(k, k);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "700 " + size + "px Caveat, 'Segoe Print', cursive";
      ctx.lineJoin = "round";
      ctx.lineWidth = size * 0.12;
      ctx.strokeStyle = "#1f4fb5";
      var title = PLANE ? "✈ Nusileido!" : "⚓ Uoste!";
      ctx.strokeText(title, 0, 0);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(title, 0, 0);
      var names = party.names.slice(0, 6).join(", ") + (party.names.length > 6 ? " ir dar " + (party.names.length - 6) : "");
      var ns = size * (party.names.length > 3 ? 0.42 : 0.55);
      ctx.font = "700 " + ns + "px 'Atkinson Hyperlegible Next', system-ui, sans-serif";
      ctx.lineWidth = ns * 0.22;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
      ctx.strokeText(names, 0, size * 0.85);
      ctx.fillStyle = "#1c844b";
      ctx.fillText(names, 0, size * 0.85);
      ctx.restore();
    }

    /* ---------- the loop ---------- */

    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      if (W < 10 || H < 10) { resize(); return; }
      layout();
      direct(now);
      if (!cam) cam = wide();
      var R = rows();
      order.forEach(function (b) {
        b.sx += (b.tx - b.sx) * (1 - Math.exp(-dt * (b.done ? 1.1 : 0.7)));
        b.sy = b.sy === null ? b.y : b.sy + (b.y - b.sy) * (1 - Math.exp(-dt * 2));
        b.lvl = level(b);
        b.shown += (b.lvl - b.shown) * (1 - Math.exp(-dt * 2.5));
        b.pop *= Math.exp(-dt * 4);
      });
      var ck = 1 - Math.exp(-dt * (party ? 2.2 : 1.6));
      cam.x += (camT.x - cam.x) * ck;
      cam.y += (camT.y - cam.y) * ck;
      cam.z += (camT.z - cam.z) * ck;
      var hw = W / (2 * cam.z), hh = H / (2 * cam.z);
      var cx = clamp(cam.x, hw, W - hw), cy = clamp(cam.y, hh, H - hh);

      ctx.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (W / 2 - cx * cam.z), dpr * (H / 2 - cy * cam.z));
      if (PLANE) { drawAir(); drawField(); drawAirfield(now); } else { drawSky(); drawFarSea(); }
      for (var r = 0; r < R; r++) {
        var inRow = order.filter(function (b) { return b.row === r; }).sort(function (a, b) { return a.sy - b.sy; });
        if (PLANE) inRow.forEach(drawSpray);
        inRow.forEach(drawBoat);
        if (PLANE) drawCloudRow(r, R); else { drawBand(r, R); inRow.forEach(drawSpray); }
      }
      if (!PLANE) drawQuay(now);
      drawLabels(now);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawConfetti(dt);
      drawBanner(now);
    }

    function update(s) {
      st.live = s.live;
      st.sailing = s.sailing;
      st.idle = s.idle;
      st.sink = s.sink;
      var now = performance.now(), seen = {};
      var incoming = s.boats.slice().sort(function (a, b) { return (a.name || "").localeCompare(b.name || "", "lt"); });
      incoming.forEach(function (x) {
        var b = boats[x.id];
        if (!b) {
          b = boats[x.id] = { id: x.id, slot: slots++, ph: rnd(0, TAU), sx: null, sy: null, shown: 0, lvl: 0, pop: 0,
                              known: x.known, done: x.done, dockedAt: 0, enter: !first };
          if (!first && !x.done && spotQueue.length < 4) spotQueue.push(x.id);   // a new boat in the water
        }
        var look = JSON.stringify(Boat.norm(x.design));
        if (b.look !== look) {
          if (b.look && spotQueue.indexOf(b.id) < 0 && spotQueue.length < 4) spotQueue.push(b.id);   // a new design: a closer look
          b.look = look;
          b.img = boatImage(x.design, opts.skin);
          b.imgUp = PLANE ? boatImage(x.design, opts.skin, false) : b.img;
        }
        if (x.known > b.known) b.pop = 1;
        if (x.done && !b.done) { b.dockedAt = now; if (!first) pending.push({ id: b.id, at: now }); }
        b.name = x.name;
        b.known = x.known;
        b.total = x.total;
        b.done = x.done;
        b.sunk = x.sunk;
        b.rescue = x.rescue || 0;
        b.rescueN = x.rescueN || 5;
        b.gone = x.gone;
        b.quietAt = x.quietAt;
        seen[x.id] = true;
      });
      order = Object.keys(seen).map(function (id) { return boats[id]; });
      first = false;
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      ro.disconnect();
    }

    resize();
    raf = requestAnimationFrame(frame);
    return { update: update, stop: stop };
  }

  return { create: create };
})();

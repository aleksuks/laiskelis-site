/* "Kortelės" (256, 257): a student's boat on a strip of sea, shared by the
   board and the phone. Boat.sea(design) makes the strip; Boat.set(node,
   level) puts the water at `level` (0 = dry and bobbing, 1 = gone under).
   A design is the student's own (teacher_students.boat): sail colour s,
   sail pattern p, hull h, pennant f; a plain number is just a sail colour. */
var Boat = (function () {
  var NS = "http://www.w3.org/2000/svg";
  var SAILS = ["#c4313a", "#6a43b5", "#117c87", "#b2367a", "#1f4fb5", "#a35612", "#1c844b", "#22272b"];
  var PATTERNS = ["Vienspalvė", "Juostos", "Taškai", "Žvaigždė"];
  // hull, its rim, the portholes
  var HULLS = [["#7a4a24", "#9b6334", "#f2e6cf"], ["#9e2b2b", "#c0453f", "#f6e3c8"],
               ["#1f3b6b", "#30558f", "#f2e6cf"], ["#e9e4d8", "#fffdf6", "#5f686d"]];
  var FLAGS = [null, "#c4313a", "#f2c014", "#1c844b", "#1f4fb5", "#22272b"];
  var seq = 0;

  function make(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }

  function norm(d) {
    if (typeof d === "number") return { s: d % SAILS.length, p: 0, h: 0, f: 0 };
    d = d || {};
    function pick(v, n) { v = +v; return v >= 0 && v < n ? Math.floor(v) : 0; }
    return { s: pick(d.s, SAILS.length), p: pick(d.p, PATTERNS.length), h: pick(d.h, HULLS.length), f: pick(d.f, FLAGS.length) };
  }

  function boat(design) {
    var d = norm(design), hull = HULLS[d.h], id = "boat-sail-" + (++seq);
    var s = make("svg", { viewBox: "0 0 120 100", class: "boat", "aria-hidden": "true" });
    make("line", { x1: 58, y1: 8, x2: 58, y2: 72, stroke: "#5b3a1e", "stroke-width": 4, "stroke-linecap": "round" }, s);
    if (FLAGS[d.f]) make("path", { d: "M59 5 L78 10 L59 15 Z", fill: FLAGS[d.f] }, s);
    var sail = "M62 12 L62 66 L104 66 Z";
    make("path", { d: sail, fill: SAILS[d.s] }, s);
    if (d.p) {
      var clip = make("clipPath", { id: id }, make("defs", {}, s));
      make("path", { d: sail }, clip);
      var g = make("g", { "clip-path": "url(#" + id + ")", fill: "rgba(255, 253, 246, 0.9)" }, s);
      if (d.p === 1) [22, 34, 46, 58].forEach(function (y) { make("rect", { x: 60, y: y, width: 46, height: 5 }, g); });
      if (d.p === 2) [[68, 30], [68, 48], [80, 44], [72, 60], [86, 59], [96, 62], [64, 20]].forEach(function (c) {
        make("circle", { cx: c[0], cy: c[1], r: 3 }, g);
      });
      if (d.p === 3) make("path", { d: "M74 38 L76.6 45.4 L84.5 45.6 L78.3 50.4 L80.5 58 L74 53.6 L67.5 58 L69.7 50.4 L63.5 45.6 L71.4 45.4 Z" }, g);
    }
    make("path", { d: "M54 20 L54 66 L22 66 Z", fill: "#fffdf6", stroke: "#d8d2c2", "stroke-width": 1.5 }, s);
    make("path", { d: "M6 72 L114 72 L100 94 L20 94 Z", fill: hull[0], stroke: d.h === 3 ? "#aab2b6" : "none", "stroke-width": 1.5 }, s);
    make("path", { d: "M10 72 L110 72 L107 77 L13 77 Z", fill: hull[1] }, s);
    [40, 60, 80].forEach(function (x) { make("circle", { cx: x, cy: 84, r: 3.2, fill: hull[2] }, s); });
    return s;
  }

  function waves() {
    var s = make("svg", { viewBox: "0 0 240 40", preserveAspectRatio: "none", class: "waves", "aria-hidden": "true" });
    make("path", { d: "M0 12 Q15 2 30 12 T60 12 T90 12 T120 12 T150 12 T180 12 T210 12 T240 12 V40 H0 Z", fill: "rgba(46, 128, 196, 0.82)" }, s);
    make("path", { d: "M0 18 Q15 10 30 18 T60 18 T90 18 T120 18 T150 18 T180 18 T210 18 T240 18 V40 H0 Z", fill: "rgba(28, 98, 160, 0.9)" }, s);
    return s;
  }

  function sea(design) {
    var d = document.createElement("div");
    d.className = "boat-sea";
    var b = document.createElement("div");
    b.className = "boat-ride";
    b.appendChild(boat(design));
    d.append(b, waves());
    return d;
  }

  // Seconds without an answer → water: dry for idle_s, then down in sink_s.
  function level(quiet, idle, sink) {
    if (quiet <= idle) return 0;
    return Math.min(1, (quiet - idle) / Math.max(1, sink));
  }

  function set(node, lvl) {
    node.style.setProperty("--sink", (lvl * lvl).toFixed(3));   // slow at first: the hull fills, then down it goes
    node.classList.toggle("wet", lvl > 0 && lvl < 1);
    node.classList.toggle("down", lvl >= 1);
  }

  return {
    sea: sea, set: set, level: level, norm: norm, svg: boat,
    SAILS: SAILS, PATTERNS: PATTERNS, HULLS: HULLS, FLAGS: FLAGS
  };
})();

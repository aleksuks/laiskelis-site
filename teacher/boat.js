/* "Kortelės" (256): a student's boat on a strip of sea, shared by the board
   and the phone. Boat.sea(colour) makes the strip; Boat.set(node, level)
   puts the water at `level` (0 = dry and bobbing, 1 = gone under). */
var Boat = (function () {
  var NS = "http://www.w3.org/2000/svg";
  var SAILS = ["#c4313a", "#6a43b5", "#117c87", "#b2367a", "#1f4fb5", "#a35612"];

  function make(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }

  function boat(colour) {
    var s = make("svg", { viewBox: "0 0 120 100", class: "boat", "aria-hidden": "true" });
    make("line", { x1: 58, y1: 8, x2: 58, y2: 72, stroke: "#5b3a1e", "stroke-width": 4, "stroke-linecap": "round" }, s);
    make("path", { d: "M62 12 L62 66 L104 66 Z", fill: SAILS[colour % SAILS.length] }, s);
    make("path", { d: "M54 20 L54 66 L22 66 Z", fill: "#fffdf6", stroke: "#d8d2c2", "stroke-width": 1.5 }, s);
    make("path", { d: "M6 72 L114 72 L100 94 L20 94 Z", fill: "#7a4a24" }, s);
    make("path", { d: "M10 72 L110 72 L107 77 L13 77 Z", fill: "#9b6334" }, s);
    make("circle", { cx: 40, cy: 84, r: 3.2, fill: "#f2e6cf" }, s);
    make("circle", { cx: 60, cy: 84, r: 3.2, fill: "#f2e6cf" }, s);
    make("circle", { cx: 80, cy: 84, r: 3.2, fill: "#f2e6cf" }, s);
    return s;
  }

  function waves() {
    var s = make("svg", { viewBox: "0 0 240 40", preserveAspectRatio: "none", class: "waves", "aria-hidden": "true" });
    make("path", { d: "M0 12 Q15 2 30 12 T60 12 T90 12 T120 12 T150 12 T180 12 T210 12 T240 12 V40 H0 Z", fill: "rgba(46, 128, 196, 0.82)" }, s);
    make("path", { d: "M0 18 Q15 10 30 18 T60 18 T90 18 T120 18 T150 18 T180 18 T210 18 T240 18 V40 H0 Z", fill: "rgba(28, 98, 160, 0.9)" }, s);
    return s;
  }

  function sea(colour) {
    var d = document.createElement("div");
    d.className = "boat-sea";
    var b = document.createElement("div");
    b.className = "boat-ride";
    b.appendChild(boat(colour));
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

  return { sea: sea, set: set, level: level };
})();

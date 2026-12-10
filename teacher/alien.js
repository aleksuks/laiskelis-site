// "Draugas ateivis" (265): the alien friend, shared by the board (teacher/)
// and the phone (mokinys/). An alien is { g: "m"|"f", name, <field>: option
// index }. FIELDS holds the options with their он / она forms and the
// question for each; the option counts must match teacher_alien_sizes() in
// school-db/265_alien_game.sql. Alien.svg draws one from whatever is
// filled in (unknown parts grey), Alien.lines says it in Russian.
var Alien = (function () {
  var INK = "#2b2b38";

  // o: the option as shown; an array = [он, она]. one: the form after "один глаз".
  var FIELDS = [
    { k: "from", t: "Откуда?", ask: ["Откуда он?", "Откуда она?"],
      o: ["с Марса", "с Венеры", "с Юпитера", "с Сатурна", "с Луны", "с Плутона", "из другой галактики"] },
    { k: "h", t: "Рост", lt: "ūgis", ask: ["Какого он роста?", "Какого она роста?"],
      o: ["30 см", "90 см", "150 см", "200 см", "260 см", "500 см"], cm: [30, 90, 150, 200, 260, 500] },
    { k: "col", t: "Цвет", ask: ["Какого он цвета?", "Какого она цвета?"],
      o: [["зелёный", "зелёная"], ["синий", "синяя"], ["фиолетовый", "фиолетовая"], ["розовый", "розовая"],
          ["оранжевый", "оранжевая"], ["жёлтый", "жёлтая"], ["прозрачный", "прозрачная"], "в полоску"],
      lto: { 6: "permatomas", 7: "dryžuotas" } },
    { k: "en", t: "Глаза: сколько?", ask: ["Сколько у него глаз?", "Сколько у неё глаз?"],
      o: ["один глаз", "два глаза", "три глаза", "пять глаз", "десять глаз"], n: [1, 2, 3, 5, 10] },
    { k: "ek", t: "Глаза: какие?", ask: ["Какие у него глаза?", "Какие у неё глаза?"],
      o: ["длинные", "круглые", "огромные", "маленькие", "на антеннах"],
      one: ["длинный", "круглый", "огромный", "маленький", "на антенне"], lto: { 2: "milžiniškos" } },
    { k: "ec", t: "Глаза: какого цвета?", ask: ["Какого цвета у него глаза?", "Какого цвета у неё глаза?"],
      o: ["фиолетовые", "красные", "жёлтые", "чёрные", "белые"],
      one: ["фиолетовый", "красный", "жёлтый", "чёрный", "белый"] },
    { k: "arms", t: "Руки", ask: ["Сколько у него рук?", "Сколько у неё рук?"],
      o: ["одна рука", "две руки", "четыре руки", "восемь щупалец"], n: [1, 2, 4, 8], lto: { 3: "čiuptuvai" } },
    { k: "legs", t: "Ноги", ask: ["Сколько у него ног?", "Сколько у неё ног?"],
      o: ["нет ног", "одна нога", "две ноги", "три ноги", "шесть ног"], n: [0, 1, 2, 3, 6] },
    { k: "hair", t: "На голове", ask: ["Что у него на голове?", "Что у неё на голове?"],
      o: [["лысый", "лысая"], "длинные волосы", "антенны", "иголки"], lto: { 0: "plikas", 3: "spygliai" } },
    { k: "age", t: "Возраст", lt: "amžius", ask: ["Сколько ему лет?", "Сколько ей лет?"],
      o: ["5 лет", "17 лет", "300 лет", "1000 лет"] },
    { k: "likes", t: "Любит", ask: ["Что он любит делать?", "Что она любит делать?"],
      o: ["танцевать", "петь", "есть камни", "играть в футбол", "спать", "смотреть TikTok", "готовить суп", "летать"],
      lto: { 2: "valgyti akmenis", 6: "virti sriubą" }, ic: ["💃", "🎤", "🪨", "⚽", "💤", "📱", "🍲", "🕊️"] },
    { k: "char", t: "Характер", ask: ["Какой у него характер?", "Какой у неё характер?"],
      o: [["добрый", "добрая"], ["весёлый", "весёлая"], ["ленивый", "ленивая"], ["умный", "умная"],
          ["странный", "странная"], ["сердитый", "сердитая"], ["романтичный", "романтичная"]],
      lto: { 2: "tingus", 4: "keistas", 5: "piktas" } }
  ];
  var BY = {};
  FIELDS.forEach(function (f) { BY[f.k] = f; });
  var SHORT = ["from", "h", "col", "en"];   // = teacher_alien_fields(true), besides g and name

  var PHRASES = {
    ask: ["Как зовут твоего друга / твою подругу?", "Откуда он / она?", "Какого он роста?", "Какого он цвета?",
          "Сколько у него глаз? Какие у него глаза?", "Сколько у него рук и ног?", "Сколько ему лет?",
          "Чем он увлекается? Что он любит делать?", "Какой у него характер?", "Правда? · Интересно! · А что ещё?"],
    tell: ["Моего друга зовут Шмидли. / Мою подругу зовут …", "Он с Марса. / Она с Венеры.", "Его рост – 260 сантиметров.",
           "Он зелёный. / Она зелёная.", "У него три глаза. Они длинные и фиолетовые.", "У него четыре руки и одна нога.",
           "Ему 300 лет.", "Он любит есть камни.", "Он добрый, но немного странный."],
    pair: ["Я думаю, что они подходят друг другу, потому что …", "Они оба любят … / Они оба с …",
           "Он высокий, а она маленькая.", "Нет, они не подходят, потому что …",
           "Согласен (согласна). · Не согласен (не согласна)."]
  };
  var CAN = "Я умею спросить о друге и рассказать о нём в коротком разговоре.";
  // the words that differ from "Mano draugas" (person.js, 271)
  var TXT = { title: "Draugas ateivis", pick: "Мой друг – инопланетянин", secret: "Slaptas ateivis",
              make: "Sukurk savo draugą ateivį. Niekam nerodyk.", match: "Ar jūsų ateiviai tinka vienas kitam?",
              namePh: "Шмидли, Блоп, Зорг…" };

  function fi(a) { return a && a.g === "f" ? 1 : 0; }
  function form(o, g) { return Array.isArray(o) ? o[g] : o; }
  function has(a, k) { return a && typeof a[k] === "number"; }

  // The fields played: all, or the short list.
  function fields(short) {
    return short ? FIELDS.filter(function (f) { return SHORT.indexOf(f.k) >= 0; }) : FIELDS;
  }

  function label(f, i, g) { return form(f.o[i], g === "f" ? 1 : 0); }
  function ask(f, g) { return f.ask[g === "f" ? 1 : 0]; }
  function nameAsk(g) { return g === "f" ? "Как зовут твою подругу?" : g === "m" ? "Как зовут твоего друга?" : "Как зовут твоего друга / твою подругу?"; }

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // The alien in Russian sentences, from what is filled in.
  function lines(a) {
    a = a || {};
    var g = fi(a), on = ["Он", "Она"][g], u = ["У него", "У неё"][g], out = [];
    if (a.name) out.push((g ? "Мою подругу" : "Моего друга") + " зовут " + a.name + ".");
    if (has(a, "from")) out.push(on + " " + BY.from.o[a.from] + ".");
    if (has(a, "h")) out.push(["Его", "Её"][g] + " рост – " + BY.h.cm[a.h] + " сантиметров.");
    if (has(a, "col")) out.push(on + " " + form(BY.col.o[a.col], g) + ".");
    var one = has(a, "en") && a.en === 0;
    var kinds = [];
    if (has(a, "ek") && a.ek !== 4) kinds.push((one ? BY.ek.one : BY.ek.o)[a.ek]);
    if (has(a, "ec")) kinds.push((one ? BY.ec.one : BY.ec.o)[a.ec]);
    var ant = has(a, "ek") && a.ek === 4 ? (one ? "на антенне" : "на антеннах") : "";
    var how = kinds.join(" и ") + (ant ? (kinds.length ? ", " : "") + ant : "");
    if (has(a, "en")) {
      out.push(u + " " + BY.en.o[a.en] + ".");
      if (how) out.push((one ? "Он " : "Они ") + how + ".");
    } else if (how) out.push("Глаза у " + ["него", "неё"][g] + " " + how + ".");
    var arms = has(a, "arms") ? BY.arms.o[a.arms] : "", legs = has(a, "legs") ? a.legs : -1;
    if (arms && legs > 0) out.push(u + " " + arms + " и " + BY.legs.o[legs] + ".");
    else if (arms && legs === 0) out.push(u + " " + arms + ", а ног нет.");
    else if (arms) out.push(u + " " + arms + ".");
    else if (legs === 0) out.push(u + " нет ног.");
    else if (legs > 0) out.push(u + " " + BY.legs.o[legs] + ".");
    if (has(a, "hair")) out.push(a.hair === 0 ? on + " " + form(BY.hair.o[0], g) + "." :
      u + (a.hair === 1 ? " " : " на голове ") + BY.hair.o[a.hair] + ".");
    if (has(a, "age")) out.push(["Ему", "Ей"][g] + " " + BY.age.o[a.age] + ".");
    if (has(a, "likes")) out.push(on + " любит " + BY.likes.o[a.likes] + ".");
    if (has(a, "char")) out.push(on + " " + form(BY.char.o[a.char], g) + ".");
    return out;
  }

  /* ---------- the drawing ---------- */

  var BODY = ["#6cc24a", "#3d7be0", "#8e5bd6", "#f28cc0", "#f59a3a", "#f2d43a", "#cfeeff", null];
  var IRIS = ["#7b3fc4", "#e0342f", "#e8b81b", "#222", "#fff"];
  var GREY = "#d5d9e0";
  var uid = 0;

  function shade(hex, k) {   // darker by k (0..1)
    var n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    var f = function (v) { return Math.round(v * (1 - k)); };
    return "#" + ((1 << 24) + (f(r) << 16) + (f(gg) << 8) + f(b)).toString(16).slice(1);
  }

  // opts.size: px height (width = 0.8 of it). Returns an <svg> element.
  function svg(a, opts) {
    a = a || {};
    opts = opts || {};
    var id = "al" + (++uid), W0 = 200, H0 = 250, ground = 240;
    var s = has(a, "h") ? [0.4, 0.52, 0.65, 0.77, 0.88, 1][a.h] : 0.7;
    var striped = a.col === 7, clear = a.col === 6;
    var base = has(a, "col") ? (striped ? "#6cc24a" : BODY[a.col]) : GREY;
    var line = has(a, "col") ? shade(clear ? "#7fb4d8" : base, 0.35) : "#a7adb8";
    var fill = striped ? "url(#" + id + "s)" : base;
    var nLegs = has(a, "legs") ? BY.legs.n[a.legs] : 2;
    var legL = nLegs ? 26 + 26 * s : 0;
    var bodyH = 70 + 105 * s, bodyW = 62 + 58 * s;
    var bottom = ground - legL - (nLegs ? 0 : 14), top = bottom - bodyH, cx = W0 / 2;
    var left = cx - bodyW / 2, right = cx + bodyW / 2;
    var p = [];
    p.push('<defs><pattern id="' + id + 's" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">' +
      '<rect width="18" height="18" fill="#6cc24a"/><rect width="9" height="18" fill="#f2d43a"/></pattern></defs>');
    // shadow
    p.push('<ellipse cx="' + cx + '" cy="' + (ground + 2) + '" rx="' + bodyW * 0.55 + '" ry="6" fill="#000" opacity="0.12"/>');
    var limb = 'stroke="' + line + '" stroke-width="' + (6 + 4 * s) + '" stroke-linecap="round" fill="none"';
    var limbIn = 'stroke="' + (striped ? "#9fd36b" : base) + '" stroke-width="' + (3 + 3 * s) + '" stroke-linecap="round" fill="none"';
    // legs
    for (var i = 0; i < nLegs; i++) {
      var lx = nLegs === 1 ? cx : left + bodyW * 0.2 + bodyW * 0.6 * i / (nLegs - 1);
      var d = "M" + lx + " " + (bottom - 8) + " L" + lx + " " + (ground - 4);
      p.push('<path d="' + d + '" ' + limb + '/><path d="' + d + '" ' + limbIn + '/>');
      p.push('<ellipse cx="' + (lx + 4) + '" cy="' + (ground - 3) + '" rx="' + (8 + 3 * s) + '" ry="4.5" fill="' + line + '"/>');
    }
    // arms (8 = tentacles), alternating sides, top to bottom
    var nArms = has(a, "arms") ? BY.arms.n[a.arms] : 2, tent = nArms === 8;
    for (var j = 0; j < nArms; j++) {
      var side = j % 2 ? 1 : -1, row = Math.floor(j / 2), rows = Math.ceil(nArms / 2);
      var ay = top + bodyH * (0.42 + 0.4 * (rows > 1 ? row / (rows - 1) : 0.3));
      var ax = side < 0 ? left + 4 : right - 4, len = 30 + 22 * s, ex = ax + side * len;
      var dA = tent
        ? "M" + ax + " " + ay + " q" + side * len * 0.35 + " -14 " + side * len * 0.6 + " 0 t" + side * len * 0.4 + " 6"
        : "M" + ax + " " + ay + " Q" + (ax + side * len * 0.6) + " " + (ay - 4) + " " + ex + " " + (ay - 18);
      p.push('<path d="' + dA + '" ' + limb + '/><path d="' + dA + '" ' + limbIn + '/>');
      if (!tent) p.push('<circle cx="' + ex + '" cy="' + (ay - 18) + '" r="' + (5 + 2 * s) + '" fill="' + line + '"/>');
    }
    // hair / antennae / spikes behind the head line
    var hair = has(a, "hair") ? a.hair : -1;
    if (hair === 1) {
      for (var hh = 0; hh < 7; hh++) {
        var hx = left + 6 + (bodyW - 12) * hh / 6;
        p.push('<path d="M' + hx + " " + (top + 10) + " q" + (hx < cx ? -14 : 14) + " " + bodyH * 0.25 + " " + (hx < cx ? -6 : 6) + " " + bodyH * 0.5 +
          '" stroke="#5a3a22" stroke-width="5" stroke-linecap="round" fill="none"/>');
      }
    }
    if (hair === 2) {
      [-1, 1].forEach(function (sd) {
        var bx = cx + sd * bodyW * 0.22, tx = cx + sd * bodyW * 0.42, ty = top - 34;
        p.push('<path d="M' + bx + " " + (top + 6) + " Q" + bx + " " + (ty + 10) + " " + tx + " " + ty + '" stroke="' + INK + '" stroke-width="3" fill="none"/>');
        p.push('<circle cx="' + tx + '" cy="' + ty + '" r="7" fill="#f2d43a" stroke="' + INK + '" stroke-width="2"/>');
      });
    }
    if (hair === 3) {
      var spikes = "";
      for (var k = 0; k < 7; k++) {
        var x0 = left + bodyW * (0.1 + 0.8 * k / 7), x1 = x0 + bodyW * 0.8 / 7;
        var yb = top + 12 + Math.abs(k - 3) * 4;
        spikes += "M" + x0 + " " + yb + " L" + (x0 + x1) / 2 + " " + (yb - 24) + " L" + x1 + " " + yb + " Z ";
      }
      p.push('<path d="' + spikes + '" fill="#4b4b5c" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>');
    }
    // eyes on stalks go behind the body too
    var nEyes = has(a, "en") ? BY.en.n[a.en] : 2, kind = has(a, "ek") ? a.ek : 1;
    var iris = has(a, "ec") ? IRIS[a.ec] : "#555";
    var perRow = nEyes > 5 ? 5 : nEyes, eRows = Math.ceil(nEyes / perRow);
    var span = bodyW * 0.78, step = span / perRow;
    var r = Math.min(step * 0.42, 9 + 9 * s);
    if (kind === 2) r = Math.min(step * 0.5, r * 1.45);
    if (kind === 3) r *= 0.55;
    var eyes = [];
    for (var e = 0; e < nEyes; e++) {
      var rowE = Math.floor(e / perRow), inRow = rowE < eRows - 1 ? perRow : nEyes - perRow * (eRows - 1);
      var col = e - rowE * perRow, rowStep = span / inRow;
      var ex2 = cx - span / 2 + rowStep * (col + 0.5);
      var ey = kind === 4 ? top - 26 - (col % 2) * 12 : top + bodyH * 0.24 + rowE * r * 2.3;
      eyes.push([ex2, ey]);
      if (kind === 4) p.push('<path d="M' + ex2 + " " + (top + 8) + " L" + ex2 + " " + ey + '" stroke="' + line + '" stroke-width="4" stroke-linecap="round"/>');
    }
    // body
    p.push('<rect x="' + left + '" y="' + top + '" width="' + bodyW + '" height="' + bodyH + '" rx="' + bodyW / 2 + '" fill="' + fill + '"' +
      (clear ? ' fill-opacity="0.55"' : "") + ' stroke="' + line + '" stroke-width="3"' + (clear ? ' stroke-dasharray="7 5"' : "") + '/>');
    p.push('<ellipse cx="' + (left + bodyW * 0.3) + '" cy="' + (top + bodyH * 0.16) + '" rx="' + bodyW * 0.1 + '" ry="' + bodyH * 0.06 + '" fill="#fff" opacity="0.45"/>');
    // eyes
    eyes.forEach(function (pt) {
      var rx = kind === 0 ? r * 0.7 : r, ry = kind === 0 ? r * 1.45 : r;
      p.push('<ellipse cx="' + pt[0] + '" cy="' + pt[1] + '" rx="' + rx + '" ry="' + ry + '" fill="#fff" stroke="' + INK + '" stroke-width="1.8"/>');
      p.push('<ellipse cx="' + pt[0] + '" cy="' + pt[1] + '" rx="' + rx * 0.6 + '" ry="' + ry * 0.6 + '" fill="' + iris + '"' +
        (a.ec === 4 ? ' stroke="#aaa" stroke-width="1"' : "") + '/>');
      p.push('<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="' + Math.min(rx, ry) * 0.27 + '" fill="#111"/>');
      p.push('<circle cx="' + (pt[0] + rx * 0.25) + '" cy="' + (pt[1] - ry * 0.3) + '" r="' + Math.min(rx, ry) * 0.14 + '" fill="#fff"/>');
    });
    // mouth by character
    var ch = has(a, "char") ? a.char : -1;
    var lowEye = eyes.length && kind !== 4 ? Math.max.apply(null, eyes.map(function (q) { return q[1]; })) + r * 1.5 : top + bodyH * 0.38;
    var my = Math.max(lowEye + 8, top + bodyH * 0.5), mw = bodyW * 0.22;
    var mouth = 'stroke="' + INK + '" stroke-width="3" stroke-linecap="round" fill="none"';
    if (ch === 1) p.push('<path d="M' + (cx - mw) + " " + my + " Q" + cx + " " + (my + mw * 1.3) + " " + (cx + mw) + " " + my + ' Z" fill="#7a1f2b" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>');
    else if (ch === 2) p.push('<path d="M' + (cx - mw * 0.7) + " " + my + " L" + (cx + mw * 0.7) + " " + my + '" ' + mouth + '/>' +
      '<text x="' + (right - 2) + '" y="' + (top + 6) + '" font-size="20" font-weight="700" fill="' + INK + '" font-family="sans-serif">z z</text>');
    else if (ch === 4) p.push('<path d="M' + (cx - mw) + " " + my + " q" + mw / 2 + " -8 " + mw + " 0 t" + mw + " 0" + '" ' + mouth + '/>');
    else if (ch === 5) {
      p.push('<path d="M' + (cx - mw) + " " + (my + 6) + " Q" + cx + " " + (my - 8) + " " + (cx + mw) + " " + (my + 6) + '" ' + mouth + '/>');
      if (kind !== 4 && eyes.length) {
        var by = Math.min.apply(null, eyes.map(function (q) { return q[1]; })) - r * (kind === 0 ? 1.6 : 1.15) - 4;
        p.push('<path d="M' + (cx - span / 2) + " " + (by - 6) + " L" + (cx - 4) + " " + by + " M" + (cx + span / 2) + " " + (by - 6) + " L" + (cx + 4) + " " + by + '" ' + mouth + '/>');
      }
    } else if (ch === -1) p.push('<path d="M' + (cx - mw * 0.5) + " " + my + " L" + (cx + mw * 0.5) + " " + my + '" ' + mouth + '/>');
    else p.push('<path d="M' + (cx - mw) + " " + my + " Q" + cx + " " + (my + mw) + " " + (cx + mw) + " " + my + '" ' + mouth + '/>');
    if (ch === 3) p.push('<path d="M' + (cx - 18) + " " + (top - 2) + " L" + cx + " " + (top - 12) + " L" + (cx + 18) + " " + (top - 2) + " L" + cx + " " + (top + 6) + ' Z" fill="' + INK + '"/>' +
      '<path d="M' + (cx + 14) + " " + (top - 2) + " l2 14" + '" stroke="#e8b81b" stroke-width="2"/>');
    if (ch === 6) p.push('<path d="M' + (right + 6) + " " + (top + 26) + ' c-6 -9 -18 -3 -9 7 l9 8 l9 -8 c9 -10 -3 -16 -9 -7z" fill="#e2457a"/>');
    // подруга: a bow
    if (a.g === "f") p.push('<path d="M' + (cx + bodyW * 0.18) + " " + (top + 6) + " l-14 -10 v20 z M" + (cx + bodyW * 0.18) + " " + (top + 6) + ' l14 -10 v20 z" fill="#e2457a" stroke="' + INK + '" stroke-width="1.5"/>' +
      '<circle cx="' + (cx + bodyW * 0.18) + '" cy="' + (top + 6) + '" r="4" fill="#c22d61"/>');
    // what it likes, in the corner
    if (has(a, "likes")) p.push('<text x="8" y="34" font-size="28">' + BY.likes.ic[a.likes] + '</text>');

    var node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    node.setAttribute("viewBox", "-25 -55 " + (W0 + 50) + " " + (H0 + 55));
    node.setAttribute("class", "alien");
    if (opts.size) { node.setAttribute("height", opts.size); node.setAttribute("width", Math.round(opts.size * 0.82)); }
    node.innerHTML = p.join("");
    return node;
  }

  return { FIELDS: FIELDS, BY: BY, PHRASES: PHRASES, CAN: CAN, TXT: TXT, REDRAW: [], fields: fields, label: label, ask: ask,
           nameAsk: nameAsk, lines: lines, svg: svg, cap: cap };
})();

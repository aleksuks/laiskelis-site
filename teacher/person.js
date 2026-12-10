// "Mano draugas" (271): a person with clothes and character, shared by the
// board (teacher/) and the phone (mokinys/). Same API as Alien (alien.js), so
// the pair game runs either: FIELDS, fields(short), label, ask, nameAsk,
// lines, svg, PHRASES, CAN, TXT. A person is { g: "m"|"f", name, <field>:
// option index }; the option counts must match teacher_alien_sizes('person')
// in school-db/271_person_game.sql.
//
// Person.svg also draws the pictures of the clothes cards in Kortelės (a
// quiz question's "pic"): the same keys, where the catalogues go past the
// game's options (пальто, платье), plus shoec (shoe colour), acc2 (a second
// accessory), accc (its colour) and only: "top"|"bot"|"shoe"|"acc" = that
// piece alone, no person.
var Person = (function () {
  var INK = "#2b2b38";
  var GREY = "#d5d9e0", GREYL = "#a7adb8";
  var SKIN = "#f5cba7", SKINL = "#d9a27c";

  // Colours: stem, soft (синий), the paint. Forms by the item's gender.
  var COLS = [
    { s: "красн", c: "#e04646" }, { s: "син", soft: true, c: "#2f62c9" }, { s: "зелён", c: "#3e9e4f" },
    { s: "жёлт", c: "#f2c72b" }, { s: "чёрн", c: "#2f2f36" }, { s: "бел", c: "#fbfbfb" },
    { s: "сер", c: "#9aa0a8" }, { s: "коричнев", c: "#8a5a35" }
  ];
  var END = { m: ["ый", "ий"], f: ["ая", "яя"], n: ["ое", "ее"], p: ["ые", "ие"], fa: ["ую", "юю"] };
  function col(i, gen) { var c = COLS[i]; return c.s + END[gen][c.soft ? 1 : 0]; }
  // accusative (носит + ką?): only the feminine changes (inanimate things)
  function colAcc(i, gen) { return col(i, gen === "f" ? "fa" : gen); }

  // Catalogues: nominative, accusative, gender. The game offers the first ones.
  var TOP = [["футболка", "футболку", "f"], ["рубашка", "рубашку", "f"], ["свитер", "свитер", "m"],
             ["куртка", "куртку", "f"], ["пиджак", "пиджак", "m"], ["пальто", "пальто", "n"], ["платье", "платье", "n"]];
  var BOT = [["джинсы", "джинсы", "p"], ["брюки", "брюки", "p"], ["шорты", "шорты", "p"], ["юбка", "юбку", "f"]];
  var SHOE = [["кроссовки", "кроссовки", "p"], ["туфли", "туфли", "p"], ["сапоги", "сапоги", "p"]];
  var ACC = [["очки", "очки", "p"], ["шапка", "шапку", "f"], ["кепка", "кепку", "f"], ["шарф", "шарф", "m"],
             ["галстук", "галстук", "m"], ["ничего", "", ""]];
  var CAT = { top: TOP, bot: BOT, shoe: SHOE, acc: ACC };

  function colOpts() { return COLS.map(function (c, i) { return i; }); }

  // o: as shown; an array = [он, она]. col: a colour field for the item in a[of].
  var FIELDS = [
    { k: "age", t: "Возраст", lt: "amžius", ask: ["Сколько ему лет?", "Сколько ей лет?"],
      o: ["13 лет", "14 лет", "15 лет", "16 лет", "17 лет"] },
    { k: "ph", t: "Рост", lt: "ūgis", ask: ["Какого он роста?", "Какого она роста?"],
      o: [["высокий", "высокая"], "среднего роста", ["невысокий", "невысокая"]] },
    { k: "hl", t: "Волосы", ask: ["Какие у него волосы?", "Какие у неё волосы?"],
      o: ["длинные", "короткие", "кудрявые"], lto: { 2: "garbanoti" } },
    { k: "hc", t: "Цвет волос", ask: ["Какого цвета у него волосы?", "Какого цвета у неё волосы?"],
      o: ["светлые", "тёмные", "рыжие", "чёрные"], lto: { 0: "šviesūs", 2: "rudi (raudoni)" } },
    { k: "ec", t: "Глаза", ask: ["Какие у него глаза?", "Какие у неё глаза?"],
      o: ["голубые", "зелёные", "карие", "серые"], lto: { 0: "žydros", 2: "rudos" } },
    { k: "top", t: "Одежда", lt: "viršus", ask: ["Что он носит сегодня?", "Что она носит сегодня?"],
      o: TOP.slice(0, 5).map(function (x) { return x[0]; }),
      lto: { 0: "marškinėliai", 1: "marškiniai", 2: "megztinis", 3: "striukė", 4: "švarkas" } },
    { k: "topc", t: "Цвет", col: "top", o: colOpts() },
    { k: "bot", t: "Одежда", lt: "apačia", ask: ["Он носит джинсы или брюки?", "Она носит джинсы или юбку?"],
      o: BOT.map(function (x) { return x[0]; }), lto: { 1: "kelnės", 3: "sijonas" } },
    { k: "botc", t: "Цвет", col: "bot", o: colOpts() },
    { k: "shoe", t: "Обувь", lt: "avalynė", ask: ["Какую обувь он носит?", "Какую обувь она носит?"],
      o: SHOE.map(function (x) { return x[0]; }), lto: { 0: "sportbačiai", 1: "bateliai", 2: "auliniai batai" } },
    { k: "acc", t: "Ещё", ask: ["Он носит очки? Шапку?", "Она носит очки? Шапку?"],
      o: ACC.map(function (x) { return x[0]; }),
      lto: { 0: "akiniai", 1: "kepurė", 2: "kepurė su snapeliu", 3: "šalikas", 4: "kaklaraištis" } },
    { k: "c1", t: "Характер", ask: ["Какой у него характер?", "Какой у неё характер?"],
      o: [["добрый", "добрая"], ["весёлый", "весёлая"], ["спокойный", "спокойная"], ["общительный", "общительная"],
          ["серьёзный", "серьёзная"], ["смешной", "смешная"]], lto: { 2: "ramus", 3: "bendraujantis" } },
    { k: "c2", t: "И ещё", ask: ["А ещё какой он?", "А ещё какая она?"],
      o: [["честный", "честная"], ["надёжный", "надёжная"], ["умный", "умная"], ["щедрый", "щедрая"],
          ["внимательный", "внимательная"], ["спортивный", "спортивная"]],
      lto: { 0: "sąžiningas", 1: "patikimas", 3: "dosnus", 4: "dėmesingas" } }
  ];
  var BY = {};
  FIELDS.forEach(function (f) { BY[f.k] = f; });
  var SHORT = ["ph", "top", "topc", "c1"];   // = teacher_alien_fields(true, 'person'), besides g and name
  var REDRAW = ["top", "bot"];               // the colour tiles follow the item's gender

  var PHRASES = {
    ask: ["Как зовут твоего друга / твою подругу?", "Сколько ему (ей) лет?", "Какого он роста?",
          "Какие у него волосы? Какие у него глаза?", "Что он носит сегодня?", "Какого цвета его рубашка?",
          "Какую обувь он носит?", "Какой у него характер?", "Правда? · Интересно! · А что ещё?"],
    tell: ["Моего друга зовут Том. / Мою подругу зовут Аня.", "Ему 15 лет.",
           "Он высокий. / Она невысокая. / Он среднего роста.", "У него короткие тёмные волосы и голубые глаза.",
           "Он носит синюю рубашку и чёрные брюки.", "Она носит красную юбку и белые кроссовки.",
           "Ещё он носит очки.", "Он весёлый и надёжный."],
    pair: ["Я думаю, что они будут друзьями, потому что …", "Они оба весёлые. / Они оба носят джинсы.",
           "Он высокий, а она невысокая.", "Нет, они разные: он серьёзный, а она весёлая.",
           "Согласен (согласна). · Не согласен (не согласна)."]
  };
  var CAN = "Я умею рассказать, как выглядит мой друг и что он носит.";
  var TXT = { title: "Mano draugas", pick: "Мой друг: внешность, одежда, характер", secret: "Slaptas draugas",
              make: "Sukurk savo draugą. Niekam nerodyk.", match: "Ar jūsų draugai susidraugautų?",
              namePh: "Том, Аня, Лукас…" };

  function fi(a) { return a && a.g === "f" ? 1 : 0; }
  function form(o, g) { return Array.isArray(o) ? o[g] : o; }
  function has(a, k) { return a && typeof a[k] === "number"; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function fields(short) {
    return short ? FIELDS.filter(function (f) { return SHORT.indexOf(f.k) >= 0; }) : FIELDS;
  }
  // a colour tile agrees with the item picked (none yet: он-form)
  function label(f, i, g, a) {
    if (f.col) {
      var it = has(a, f.col) ? CAT[f.col][a[f.col]] : null;
      return col(i, it ? it[2] : "m");
    }
    return form(f.o[i], g === "f" ? 1 : 0);
  }
  function ask(f, g, a) {
    var gi = g === "f" ? 1 : 0;
    if (f.col) {
      var it = has(a, f.col) ? CAT[f.col][a[f.col]] : null;
      return it ? "Какого цвета " + ["его", "её"][gi] + " " + it[0] + "?" : "Какого цвета?";
    }
    return f.ask[gi];
  }
  function nameAsk(g) { return g === "f" ? "Как зовут твою подругу?" : g === "m" ? "Как зовут твоего друга?" : "Как зовут твоего друга / твою подругу?"; }

  // "синюю рубашку", "чёрные брюки"; no colour yet: the word alone
  function thing(a, k, ck) {
    var it = CAT[k][a[k]];
    return (has(a, ck) ? colAcc(a[ck], it[2]) + " " : "") + it[1];
  }

  function lines(a) {
    a = a || {};
    var g = fi(a), on = ["Он", "Она"][g], u = ["У него", "У неё"][g], out = [];
    if (a.name) out.push((g ? "Мою подругу" : "Моего друга") + " зовут " + a.name + ".");
    if (has(a, "age")) out.push(["Ему", "Ей"][g] + " " + BY.age.o[a.age] + ".");
    if (has(a, "ph")) out.push(on + " " + form(BY.ph.o[a.ph], g) + ".");
    var hair = [];
    if (has(a, "hl")) hair.push(BY.hl.o[a.hl]);
    if (has(a, "hc")) hair.push(BY.hc.o[a.hc]);
    var look = [];
    if (hair.length) look.push(hair.join(" ") + " волосы");
    if (has(a, "ec")) look.push(BY.ec.o[a.ec] + " глаза");
    if (look.length) out.push(u + " " + look.join(" и ") + ".");
    var wear = [];
    if (has(a, "top")) wear.push(thing(a, "top", "topc"));
    if (has(a, "bot") && !(has(a, "top") && a.top === 6)) wear.push(thing(a, "bot", "botc"));
    if (has(a, "shoe")) wear.push(thing(a, "shoe", "shoec"));
    if (wear.length) out.push("Сегодня " + on.toLowerCase() + " носит " +
      (wear.length > 1 ? wear.slice(0, -1).join(", ") + " и " + wear[wear.length - 1] : wear[0]) + ".");
    if (has(a, "acc") && a.acc !== 5) out.push("Ещё " + on.toLowerCase() + " носит " + ACC[a.acc][1] + ".");
    var ch = [];
    if (has(a, "c1")) ch.push(form(BY.c1.o[a.c1], g));
    if (has(a, "c2")) ch.push(form(BY.c2.o[a.c2], g));
    if (ch.length) out.push(on + " " + ch.join(" и ") + ".");
    return out;
  }

  /* ---------- the drawing ---------- */

  var HAIR = ["#e8c66a", "#6b4a2f", "#d0662a", "#26262c"];
  var IRIS = ["#5aa9e6", "#4caf50", "#7b4a24", "#8a949e"];
  var uid = 0;

  function shade(hex, k) {   // darker by k (0..1)
    var n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    var f = function (v) { return Math.round(v * (1 - k)); };
    return "#" + ((1 << 24) + (f(r) << 16) + (f(gg) << 8) + f(b)).toString(16).slice(1);
  }
  function light(hex, k) {   // lighter by k (0..1)
    var n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    var f = function (v) { return Math.round(v + (255 - v) * k); };
    return "#" + ((1 << 24) + (f(r) << 16) + (f(gg) << 8) + f(b)).toString(16).slice(1);
  }
  // the paint of a colour field; unknown: grey
  function paint(a, k, dflt) {
    if (has(a, k)) return COLS[a[k]].c;
    return dflt || GREY;
  }
  function edge(c) { return c === GREY ? GREYL : c === "#fbfbfb" ? "#8d939c" : shade(c, 0.45); }
  function detail(c) { return c === "#2f2f36" ? "#5b5b66" : c === "#fbfbfb" ? "#c9cdd3" : shade(c, 0.22); }
  function P(d, fill, stroke, w, extra) {
    return '<path d="' + d + '" fill="' + (fill || "none") + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (w || 2.2) + '" stroke-linejoin="round" stroke-linecap="round"' : "") + (extra || "") + "/>";
  }
  var MIRROR = ' transform="translate(200 0) scale(-1 1)"';
  function both(svgLeft) { return svgLeft + "<g" + MIRROR + ">" + svgLeft + "</g>"; }

  // an outlined limb or sleeve: a thick line with an ink rim
  function tube(d, w, fill, rim, cap) {
    cap = cap || "round";
    return '<path d="' + d + '" fill="none" stroke="' + rim + '" stroke-width="' + (w + 4.4) + '" stroke-linecap="' + cap + '"/>' +
           '<path d="' + d + '" fill="none" stroke="' + fill + '" stroke-width="' + w + '" stroke-linecap="' + cap + '"/>';
  }

  var ARM = "M68 97 L56 168";            // shoulder → wrist (left arm; the right one mirrored)
  var ARM_SHORT = "M68 97 L63.5 122";

  /* tops: each returns the torso and sleeves (both arms) */
  function topSvg(k, c) {
    var e = edge(c), d = detail(c), s = "";
    var torso = "M64 98 Q64 88 76 87 L88 87 Q100 98 112 87 L124 87 Q136 88 136 98 L133 180 L67 180 Z";
    if (k === 0) {              // футболка
      s += both(tube(ARM_SHORT, 17, c, e, "butt"));
      s += P(torso, c, e);
      s += P("M88 87 Q100 98 112 87", "none", d, 3);
    } else if (k === 1) {       // рубашка
      s += both(tube(ARM, 15, c, e) + P("M56.3 160 L54.6 170", "none", d, 15.5));
      s += P("M64 98 Q64 88 76 87 L90 87 L100 104 L110 87 L124 87 Q136 88 136 98 L133 180 L67 180 Z", c, e);
      s += P("M100 104 L100 180", "none", d, 2);
      [116, 132, 148, 164].forEach(function (y) { s += '<circle cx="103.5" cy="' + y + '" r="2.1" fill="' + d + '"/>'; });
      s += both(P("M89 85 L100 103 L91 108 L83 92 Z", light(c, 0.25), e, 2));
      s += P("M84 120 L95 120 L95 132 L84 132 Z", "none", d, 1.6);
    } else if (k === 2) {       // свитер
      s += both(tube(ARM, 16, c, e) + P("M56.6 158 L55.2 167", "none", d, 16.5));
      s += P(torso, c, e);
      s += P("M68.5 170 L131.5 170", "none", d, 9);
      s += P("M86 88 Q100 102 114 88", "none", d, 5);
      var zz = "M70 124";
      for (var i = 0; i < 12; i++) zz += " L" + (75 + i * 5) + " " + (i % 2 ? 124 : 116);
      s += P(zz, "none", light(c, 0.6), 3);
      s += P("M70 130 L130 130", "none", light(c, 0.6), 2.5);
    } else if (k === 3) {       // куртка
      s += both(tube("M67 97 L55 168", 19, c, e) + P("M55.9 160 L54.6 168", "none", d, 19.5));
      s += P("M62 98 Q62 87 76 86 L88 86 Q100 96 112 86 L124 86 Q138 87 138 98 L136 186 L64 186 Z", c, e);
      s += P("M84 79 L116 79 L118 92 Q100 100 82 92 Z", c, e);
      s += P("M100 96 L100 186", "none", d, 3);
      s += '<rect x="97.5" y="104" width="5" height="9" rx="1.5" fill="' + d + '"/>';
      s += P("M72 150 L84 140 M128 150 L116 140", "none", d, 2.5);
      s += P("M64 178 L136 178", "none", d, 2);
    } else if (k === 4) {       // пиджак
      s += both(tube(ARM, 16, c, e) + '<circle cx="56.5" cy="163" r="1.6" fill="' + d + '"/>');
      s += P(torso, c, e);
      s += P("M88 87 L100 132 L112 87 Z", "#fbfbfb", "#8d939c", 1.6);
      s += both(P("M87 86 L100 132 L91 124 L82 100 L90 98 Z", detail(c), e, 2));
      s += '<circle cx="100" cy="144" r="2.6" fill="' + d + '"/><circle cx="100" cy="160" r="2.6" fill="' + d + '"/>';
      s += P("M72 152 L86 152 M114 152 L128 152", "none", d, 2.5);
    } else if (k === 5) {       // пальто
      s += both(tube("M67 97 L55 168", 18, c, e) + P("M55.9 160 L54.6 168", "none", d, 18.5));
      s += P("M63 98 Q63 87 76 86 L88 86 Q100 98 112 86 L124 86 Q137 87 137 98 L140 238 L60 238 Z", c, e);
      s += both(P("M87 85 L100 108 L90 112 L80 94 Z", d, e, 2));
      [126, 150, 174].forEach(function (y) { s += '<circle cx="92" cy="' + y + '" r="2.6" fill="' + d + '"/><circle cx="108" cy="' + y + '" r="2.6" fill="' + d + '"/>'; });
      s += P("M66 166 L80 166 M120 166 L134 166", "none", d, 2.5);
    } else if (k === 6) {       // платье
      s += both(tube("M70 98 L67.5 112", 15, c, e, "butt"));
      s += P("M69 98 Q69 88 80 87 L88 87 Q100 98 112 87 L120 87 Q131 88 131 98 L128 148 L148 236 Q100 244 52 236 L72 148 Z", c, e);
      s += P("M72 148 L128 148", "none", d, 4);
      s += P("M84 160 L76 232 M100 160 L100 238 M116 160 L124 232", "none", d, 1.6);
    }
    return s;
  }

  /* bottoms: trousers cover the legs from the waist down */
  function botSvg(k, c) {
    var e = edge(c), d = detail(c), s = "";
    if (k === 0 || k === 1) {   // джинсы, брюки
      s += P("M69 174 L131 174 L131 284 L103 284 L100 204 L97 284 L69 284 Z", c, e);
      if (k === 0) {
        var st = ' stroke-dasharray="3 3"';
        s += P("M74 182 Q80 194 92 192 M126 182 Q120 194 108 192", "none", "#e3a24a", 1.6, st);
        s += P("M84 200 L84 282 M116 200 L116 282", "none", d, 1.4, st);
        s += P("M100 176 L100 204", "none", d, 2);
      } else {
        s += P("M69 174 L131 174 L131 181 L69 181 Z", shade(c, 0.35), e, 1.5);
        s += P("M84 186 L84 282 M116 186 L116 282", "none", d, 1.6);
      }
    } else if (k === 2) {       // шорты
      s += P("M69 174 L131 174 L132 224 L103 224 L100 200 L97 224 L68 224 Z", c, e);
      s += P("M74 182 Q80 192 90 190 M126 182 Q120 192 110 190", "none", d, 1.6);
      s += P("M68 217 L97 217 M103 217 L132 217", "none", d, 2);
    } else if (k === 3) {       // юбка
      s += P("M71 174 L129 174 L144 230 Q100 236 56 230 Z", c, e);
      s += P("M82 182 L74 230 M100 182 L100 234 M118 182 L126 230", "none", d, 1.6);
      s += P("M71 174 L129 174 L130 181 L70 181 Z", d, e, 1.5);
    }
    return s;
  }

  /* shoes: a pair, toes out */
  function shoeSvg(k, c) {
    var e = edge(c), d = detail(c), one = "";
    if (k === 0) {              // кроссовки
      one += P("M70 280 L98 280 L99 293 L60 293 Q58 284 70 282 Z", c, e);
      one += P("M58 293 L100 293 L100 298 Q80 300 60 298 Q57 297 58 293 Z", "#fbfbfb", "#8d939c", 1.6);
      one += P("M78 283 L86 287 M82 281 L90 285", "none", c === "#fbfbfb" ? "#9aa0a8" : "#fbfbfb", 2);
      one += P("M64 289 L92 289", "none", d, 2.2);
    } else if (k === 1) {       // туфли
      one += P("M71 288 L98 288 L98 298 L60 298 Q58 290 71 288 Z", c, e);
      one += P("M66 292 Q70 290 76 291", "none", light(c, 0.55), 2);
    } else {                    // сапоги
      one += P("M71 244 L98 244 L98 298 L59 298 Q57 287 71 284 Z", c, e);
      one += P("M70 244 L99 244 L99 252 L70 252 Z", d, e, 1.6);
      one += P("M59 296 L98 296", "none", d, 3);
    }
    return both(one);
  }

  /* hats, glasses, scarf, tie */
  function accSvg(k, c) {
    var e = edge(c), d = detail(c);
    if (k === 0) return '<g fill="#fff" fill-opacity="0.35" stroke="' + INK + '" stroke-width="2.6">' +
      '<circle cx="89.5" cy="52" r="9"/><circle cx="110.5" cy="52" r="9"/></g>' +
      P("M98.5 51 Q100 48 101.5 51 M80.5 50 L74 47 M119.5 50 L126 47", "none", INK, 2.6);
    if (k === 1) return P("M70 44 Q70 12 100 12 Q130 12 130 44 Z", c, e) +
      P("M68 38 L132 38 L132 49 Q100 52 68 49 Z", d, e, 2) +
      P("M76 40 L76 48 M86 40 L86 50 M96 40 L96 50 M106 40 L106 50 M116 40 L116 50 M126 40 L126 48", "none", shade(c, 0.35), 1.4) +
      '<circle cx="100" cy="11" r="8" fill="' + light(c, 0.35) + '" stroke="' + e + '" stroke-width="2"/>';
    if (k === 2) return P("M72 42 Q72 16 100 16 Q128 16 128 42 Z", c, e) +
      P("M100 16 L100 42 M86 19 Q82 30 82 42 M114 19 Q118 30 118 42", "none", d, 1.6) +
      P("M66 44 Q100 58 134 44 L131 39 Q100 50 69 39 Z", d, e, 2) +
      '<circle cx="100" cy="16" r="3" fill="' + d + '"/>';
    if (k === 3) return P("M82 82 Q100 94 118 82 L120 94 Q100 106 80 94 Z", c, e) +
      P("M104 96 L116 96 L118 146 L104 146 Z", c, e) +
      P("M104 112 L117 112 M104 128 L117.5 128", "none", d, 4) +
      P("M106 146 L106 152 M110 146 L110 152 M114 146 L114 152 M117 146 L117 152", "none", e, 1.8);
    if (k === 4) return P("M95 89 L105 89 L103 97 L97 97 Z", c, e, 1.8) +
      P("M97 97 L103 97 L108 142 L100 152 L92 142 Z", c, e, 1.8) +
      P("M96 112 L104.5 106 M94.5 126 L106 118 M93.5 140 L107 131", "none", d, 2);
    return "";
  }

  function hairBack(hl, c) {
    if (hl === 0) return P("M72 50 Q70 20 100 20 Q130 20 128 50 L132 104 Q100 112 68 104 Z", c, shade(c, 0.35));
    return "";
  }
  function hairFront(hl, c) {
    var e = shade(c, 0.35);
    if (hl === 0) return P("M73 50 Q71 22 100 21 Q129 22 127 50 Q122 36 108 33 Q96 42 82 36 Q76 40 73 50 Z", c, e) +
      both(P("M73 44 Q68 76 70 110 L82 110 Q78 80 80 54 Z", c, e));
    if (hl === 1) return P("M73 52 Q71 22 100 22 Q129 22 127 52 Q123 38 112 36 Q100 43 86 36 Q77 40 73 52 Z", c, e);
    if (hl === 2) {
      var s = "";
      for (var i = 0; i <= 9; i++) {
        var t = Math.PI * (1.05 + 0.9 * i / 9), x = 100 + 27 * Math.cos(t), y = 50 + 26 * Math.sin(t);
        s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="9" fill="' + c + '" stroke="' + e + '" stroke-width="2"/>';
      }
      return s + '<circle cx="100" cy="26" r="11" fill="' + c + '" stroke="' + e + '" stroke-width="2"/>' +
        '<circle cx="88" cy="30" r="9" fill="' + c + '"/><circle cx="112" cy="30" r="9" fill="' + c + '"/>';
    }
    return "";
  }

  function face(a, g) {
    var s = "";
    var iris = has(a, "ec") ? IRIS[a.ec] : "#9aa0a8";
    var brow = has(a, "hc") ? shade(HAIR[a.hc], 0.2) : GREYL;
    [89.5, 110.5].forEach(function (x) {
      s += '<ellipse cx="' + x + '" cy="52" rx="5.2" ry="5.8" fill="#fff" stroke="' + INK + '" stroke-width="1.5"/>' +
        '<circle cx="' + x + '" cy="53" r="3.4" fill="' + iris + '"/><circle cx="' + x + '" cy="53" r="1.6" fill="#111"/>' +
        '<circle cx="' + (x + 1.3) + '" cy="51.5" r="1" fill="#fff"/>';
    });
    s += P("M83 43 Q89.5 40 95 43 M105 43 Q110.5 40 117 43", "none", brow, 2.6);
    if (g) s += P("M84 48 L82 46 M95 48 L97 46 M105 48 L103 46 M116 48 L118 46", "none", INK, 1.4);
    s += P("M100 56 Q103 62 99 63", "none", SKINL, 2);
    s += '<circle cx="82" cy="62" r="4" fill="#f29a9a" opacity="0.45"/><circle cx="118" cy="62" r="4" fill="#f29a9a" opacity="0.45"/>';
    var ch = has(a, "c1") ? a.c1 : -1, m = 'stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round" fill="none"';
    if (ch === 1 || ch === 3) s += '<path d="M91 67 Q100 77 109 67 Z" fill="#7a1f2b" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>';
    else if (ch === 4) s += '<path d="M93 69 L107 69" ' + m + "/>";
    else if (ch === 5) s += '<path d="M91 67 Q100 76 109 67" ' + m + '/><path d="M101 71 Q104 77 107 70" fill="#e46a7d" stroke="' + INK + '" stroke-width="1.5"/>';
    else if (ch === 2) s += '<path d="M94 68 Q100 71 106 68" ' + m + "/>";
    else s += '<path d="M92 67 Q100 74 108 67" ' + m + "/>";
    return s;
  }

  // the region of one piece shown alone (x, y, w, h)
  function box(only, a) {
    if (only === "top") return a.top >= 5 ? [36, 76, 128, 168] : [36, 76, 128, 114];
    if (only === "bot") return a.bot >= 2 ? [50, 168, 100, 70] : [56, 168, 88, 122];
    if (only === "shoe") return a.shoe === 2 ? [52, 238, 96, 68] : [52, 270, 96, 36];
    if (a.acc === 0) return [70, 38, 60, 28];
    if (a.acc === 1 || a.acc === 2) return [62, 0, 76, 62];
    if (a.acc === 3) return [74, 76, 52, 80];
    return [84, 84, 32, 72];
  }

  // opts.size: px height. Returns an <svg> element.
  function svg(a, opts) {
    a = a || {};
    opts = opts || {};
    var p = [], vb, g = fi(a);
    var topC = paint(a, "topc", has(a, "top") ? null : GREY);
    var botC = paint(a, "botc", has(a, "bot") ? null : GREY);
    var shoeC = has(a, "shoec") ? COLS[a.shoec].c : !has(a, "shoe") ? GREY :
      a.shoe === 0 ? "#fbfbfb" : a.shoe === 1 ? "#2f2f36" : "#8a5a35";
    var accC = has(a, "accc") ? COLS[a.accc].c : null;
    function accColour(k) {
      if (accC) return accC;
      return k === 1 ? "#e04646" : k === 2 ? "#2f62c9" : k === 3 ? "#3e9e4f" : k === 4 ? "#c0392b" : INK;
    }

    if (a.only) {
      var k = a[a.only];
      if (a.only === "top") p.push(topSvg(k, topC));
      if (a.only === "bot") p.push(botSvg(k, botC));
      if (a.only === "shoe") p.push(shoeSvg(k, shoeC));
      if (a.only === "acc") p.push(accSvg(k, accColour(k)));
      var bx = box(a.only, a), pad = 6;
      vb = [bx[0] - pad, bx[1] - pad, bx[2] + 2 * pad, bx[3] + 2 * pad];
    } else {
      var hl = has(a, "hl") ? a.hl : 1, hc = has(a, "hc") ? HAIR[a.hc] : GREY;
      var top = has(a, "top") ? a.top : 0, bot = has(a, "bot") ? a.bot : 1, shoe = has(a, "shoe") ? a.shoe : 0;
      var dress = top === 6, sc = has(a, "ph") ? [1, 0.93, 0.86][a.ph] : 0.95;
      var body = [];
      body.push('<ellipse cx="100" cy="300" rx="52" ry="5" fill="#000" opacity="0.12"/>');
      body.push(hairBack(hl, hc));
      // arms and legs (skin)
      body.push(both(tube(ARM, 13, SKIN, SKINL) + '<circle cx="55" cy="173" r="7.5" fill="' + SKIN + '" stroke="' + SKINL + '" stroke-width="2"/>'));
      body.push(both(tube("M86 180 L86 282", 20, SKIN, SKINL, "butt")));
      body.push('<rect x="93" y="70" width="14" height="24" fill="' + SKIN + '" stroke="' + SKINL + '" stroke-width="2"/>');
      if (!dress) body.push(botSvg(bot, botC));
      if (shoe === 2 && (dress || bot >= 2)) body.push(shoeSvg(shoe, shoeC));
      body.push(topSvg(top, topC));
      if (shoe !== 2 || !(dress || bot >= 2)) body.push(shoeSvg(shoe, shoeC));
      // head
      body.push('<circle cx="73" cy="55" r="5" fill="' + SKIN + '" stroke="' + SKINL + '" stroke-width="2"/><circle cx="127" cy="55" r="5" fill="' + SKIN + '" stroke="' + SKINL + '" stroke-width="2"/>');
      body.push('<ellipse cx="100" cy="52" rx="27" ry="28" fill="' + SKIN + '" stroke="' + SKINL + '" stroke-width="2"/>');
      body.push(face(a, g));
      var acc = [has(a, "acc") ? a.acc : -1, has(a, "acc2") ? a.acc2 : -1];
      var hat = acc.indexOf(1) >= 0 || acc.indexOf(2) >= 0;
      body.push(hat && hl !== 0 ? "" : hairFront(hl, hc));
      if (hat && hl === 0) body.push(both(P("M73 44 Q68 76 70 110 L82 110 Q78 80 80 54 Z", hc, shade(hc, 0.35))));
      [4, 3, 0, 1, 2].forEach(function (k2) { if (acc.indexOf(k2) >= 0) body.push(accSvg(k2, accColour(k2))); });
      p.push('<g transform="translate(100 300) scale(' + sc + ') translate(-100 -300)">' + body.join("") + "</g>");
      vb = [20, -2, 160, 310];
    }

    var node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    node.setAttribute("viewBox", vb.join(" "));
    node.setAttribute("class", "person");
    if (opts.size) {
      node.setAttribute("height", opts.size);
      node.setAttribute("width", Math.round(opts.size * vb[2] / vb[3]));
    }
    node.innerHTML = p.join("");
    uid++;
    return node;
  }

  return { FIELDS: FIELDS, BY: BY, PHRASES: PHRASES, CAN: CAN, TXT: TXT, REDRAW: REDRAW, COLS: COLS,
           TOP: TOP, BOT: BOT, SHOE: SHOE, ACC: ACC, col: col, colAcc: colAcc,
           fields: fields, label: label, ask: ask, nameAsk: nameAsk, lines: lines, svg: svg, cap: cap };
})();

// Checking the game's translations (docs/blockdash-lang-*.js).
//
//   node translate/words.js check              every language has every phrase, with its numbers and symbols
//   node translate/words.js review             writes translate/review.md, to give to another AI (or a person)
//   node translate/words.js long               short labels that come out a lot wider than the English
//   node translate/words.js apply fixes.json   puts its corrections into the language files
//
// fixes.json: [{ "lang": "ja", "n": 12, "text": "…", "why": "…" }, …], n as numbered in review.md.
// Japanese has the full list of phrases; the others are compared with it.
const fs = require("fs"), path = require("path");
const DOCS = path.join(__dirname, "..", "docs");
const LANGS = { ja: "Japanese", es: "Spanish (Latin American, tú)", zh: "Simplified Chinese", ko: "Korean", fr: "French (tu)" };
const file = (l) => path.join(DOCS, `blockdash-lang-${l}.js`);
const read = (l) => {
  let list = null;
  new Function("window", fs.readFileSync(file(l), "utf8"))({ BDLang: { add: (_, x) => { list = x; } } });
  return list;
};
const all = Object.fromEntries(Object.keys(LANGS).map((l) => [l, read(l)]));
const keys = ["page", "canvas"].flatMap((g) => Object.keys(all.ja[g]).map((en) => ({ g, en })));

// What's wrong with a translation, or "" if nothing is
const SYMBOLS = /[◀▶▲➜→🪄🔮👁🔑💎🪞🛒📅✓]/gu;
const wrong = (en, to) => {
  if (typeof to !== "string" || !to.trim()) return "missing";
  if (/[<>]/.test(to)) return "has < or >";
  const want = (en.match(/\{[nw]\}/g) || []).length, got = to.match(/\{([nw]|\d)\}/g) || [];
  const plain = got.filter((x) => /[nw]/.test(x)).length;
  const ok = plain ? plain === got.length && plain === want
    : [...got].sort().join() === Array.from({ length: want }, (_, i) => `{${i + 1}}`).join();
  if (!ok) return `numbers: ${want} in English, ${got.join(" ") || "none"} here`;
  const sym = (s) => (s.match(SYMBOLS) || []).sort().join("");
  if (sym(en) !== sym(to)) return `symbols: ${sym(en) || "none"} in English, ${sym(to) || "none"} here`;
  return "";
};

const check = () => {
  let bad = 0;
  for (const l of Object.keys(LANGS)) {
    for (const { g, en } of keys) {
      const why = wrong(en, all[l][g][en]);
      if (why) { bad++; console.log(`${l}  ${JSON.stringify(en)}: ${why}`); }
    }
    for (const g of ["page", "canvas"]) for (const en of Object.keys(all[l][g])) if (!(en in all.ja[g])) { bad++; console.log(`${l}  ${JSON.stringify(en)}: not in the Japanese list`); }
  }
  console.log(bad ? `${bad} to fix` : `All ${keys.length} phrases are there in ${Object.keys(LANGS).length} languages.`);
  return bad;
};

const review = () => {
  const out = [`# Please check these game translations

You are the second reviewer. Another AI translated the text of a free, blocky running-and-jumping browser game (in the style of Minecraft) from English. Many players are children. Please check every line in all ${Object.keys(LANGS).length} languages: ${Object.entries(LANGS).map(([k, v]) => `${k} = ${v}`).join(", ")}.

Look for: wrong meaning, unnatural or stiff wording, words a child wouldn't know, the same thing called by different names, and Minecraft words that differ from the official ones in that language. Take extra care with the seizure warning (lines ${keys.map((k, i) => (/seizure|flashing/i.test(k.en) ? i + 1 : 0)).filter(Boolean).join(", ")}).

Rules:
- {n} is a number. {1} {2} are the first and second number, for languages that say them in another order. Keep every one of them, and keep the emoji and arrows.
- Buttons and the "canvas" lines have little room: keep them short.
- On the "canvas" lines, "SPACE" is drawn as a key, with a line like "TO JUMP" right after it, so the two must read well together: [SPACE] TO JUMP. "TAP TO…" and "HOLD TO…" are whole lines, for touch screens.
- "Level" means a stage of the game. "Free move" is a part where you walk by yourself instead of running automatically.
- Keep the English in brackets at the end of the seizure line.

Answer with only a JSON list of the lines you would change, and nothing for lines that are fine:
[{ "lang": "ja", "n": 12, "text": "the better translation", "why": "short reason in English" }]
`];
  let last = "";
  keys.forEach(({ g, en }, i) => {
    if (g !== last) { out.push(`\n## ${g === "page" ? "Words on the page" : "canvas: words drawn in the game picture"}\n`); last = g; }
    out.push(`${i + 1}. ${en}\n${Object.keys(LANGS).map((l) => `   - ${l}: ${all[l][g][en]}`).join("\n")}`);
  });
  fs.writeFileSync(path.join(__dirname, "review.md"), out.join("\n") + "\n");
  console.log("Wrote translate/review.md");
};

const apply = (from) => {
  const fixes = JSON.parse(fs.readFileSync(from, "utf8").replace(/^[^[]*/, "").replace(/[^\]]*$/, ""));
  let done = 0;
  for (const { lang, n, text, why } of fixes) {
    const k = keys[n - 1];
    const bad = !Object.hasOwn(LANGS, lang) || !k ? "no such line" : wrong(k.en, text);
    if (bad) { console.log(`skipped ${lang} ${n}: ${bad}`); continue; }
    const was = all[lang][k.g][k.en];
    if (was === text) continue;
    // the same phrase can be in both lists, so look only in its own
    const src = fs.readFileSync(file(lang), "utf8"), cut = src.indexOf("\n  canvas: {");
    const parts = [src.slice(0, cut), src.slice(cut)], at = k.g === "page" ? 0 : 1;
    const key = JSON.stringify(k.en) + ":", i = parts[at].indexOf(key), j = parts[at].indexOf(JSON.stringify(was), i + key.length);
    if (i < 0 || j < 0) { console.log(`skipped ${lang} ${n}: couldn't find it in the file`); continue; }
    parts[at] = parts[at].slice(0, j) + JSON.stringify(text) + parts[at].slice(j + JSON.stringify(was).length);
    fs.writeFileSync(file(lang), parts.join(""));
    all[lang][k.g][k.en] = text;
    done++;
    console.log(`${lang} ${n}  ${was}  →  ${text}${why ? `   (${why})` : ""}`);
  }
  console.log(`${done} changed`);
};

// About how wide it's drawn: Japanese, Chinese and Korean letters count as two
const width = (s) => [...s.replace(/\{([nw]|\d)\}/g, "00")].reduce((w, c) => w + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff00-\uff60]/.test(c) ? 2 : 1), 0);
const long = () => {
  for (const l of Object.keys(LANGS)) keys.forEach(({ g, en }, i) => {
    const e = width(en), w = width(all[l][g][en]);
    if (e <= 28 && w > Math.max(e * 1.3, e + 4)) console.log(`${l} ${i + 1}  ${g}  ${e}→${w}  ${en}  |  ${all[l][g][en]}`);
  });
};

const [what, arg] = process.argv.slice(2);
if (what === "check") process.exit(check() ? 1 : 0);
else if (what === "review") { if (check()) process.exit(1); review(); }
else if (what === "apply" && arg) { apply(arg); process.exit(check() ? 1 : 0); }
else if (what === "long") long();
else console.log("check, long, review or apply fixes.json");

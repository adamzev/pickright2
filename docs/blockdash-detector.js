// The Theo or Daddy Detector (his idea): search "daddy mode" and it works out who's
// playing. First trick questions only the maker of the game knows, then a speed
// test, then it scans.
//   Daddy: Daddy mode turns on.
//   Theo: it turns on too, but he gets secret powers (see theoIn in blockdash.js):
//   he can skip the movie, wake the cats with one tap, and switch it off at the top.
// "the weird update" opens it with other questions (WEIRD) and turns on The Weird Update.
// It never says what you got wrong. "Never mind" closes it and changes nothing.
window.BDDetector = (() => {
  "use strict";
  // The speed test is a trap: it says to go as fast as you can, but too fast means
  // Daddy. (They tried it, 2026-12-26: Theo got 24 and 23, his dad 37 and 36.)
  const SECONDS = 5, JUMPS = [10, 30], SCAN = 2600; // how long the scan takes (ms)

  // The Weird Update's: type C, A, T again and again (his idea). How many whole cats
  // is Theo: a first guess, until they've both tried it.
  const CATS = [2, 9];

  // Quiz questions: [question, is this answer right?]. Everyone can read this
  // file, so no real secrets in here.
  const plain = (s) => String(s).toLowerCase().replace(/['’`]/g, "").replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
  const noName = (s) => {
    const a = plain(s);
    return /^(it |he |she |they )?(has |have )?(none|nothing|nameless|unnamed)$/.test(a) || // "none", "it has none"
      /\bno (na?me?|naem)\b/.test(a) || // "it has no name", "no nam"
      /\b(doe?snt|dosent|dont|hasnt|havent|does not|do not|has not)( have| hav| got)?( a| any)? (na?me?|naem)\b/.test(a); // "it doesn't have a name"
  };
  const doesNothing = (s) => {
    const a = plain(s);
    return /\b(nothing|nothin|nuthing|nuthin|nothig|nohting|nothign|noting|nuting)\b/.test(a) || // "nothing", "it does nothing"
      /\b(doe?snt|dosent|dosnt|dont|does not|dose not|do not) (do|doo) (any ?thing|a thing|enything)\b/.test(a); // "it doesn't do anything"
  };
  const bestBuild = (s) => { // a skyscraper or a cat statue, spelled any old way
    const a = plain(s);
    return /\bsk[yi]+ ?sc?r?[ae]+i?p+[eo]?r?s?\b/.test(a) || (/\b(cat|cats|kat|kitty)\b/.test(a) && /\bst[aeo]+(t|c|ch|tch)[a-z]*\b/.test(a));
  };
  const noRealName = (s) => noName(s) || /\b(doe?snt|dosent|dosnt|dont|hasnt|does not|do not|has not)( have| hav| got)? (one|1|any)\b/.test(String(s).toLowerCase().replace(/['’`]/g, "")); // "it doesn't have one"
  const crushes = (s) => /\b([ck]r[aou]+(s|sh|ch|tch)|s[qk][uw]+[aio]+s?h|sm[aou]+sh|flat+[eo]?n)/.test(plain(s)); // "crush you", "it crushes you", "squish"
  const calico = (s) => /\b[ck]+[aeiou]+l+[aeiou]*[ck]+[aeiouy]+s?\b/.test(plain(s)); // "calico", "caliko"

  // quiz: the questions; speed: [what it says, the pads, the fewest and most that are Theo];
  // theo, daddy: what the result says, [words, button]
  const DADDY = {
    quiz: [
      ["What is the character's name?", noName],
      ["What does the cute cat block do?", doesNothing],
      ["What is my favorite Minecraft build?", bestBuild],
    ],
    speed: ["Jump as many times as you can! Press SPACE, or tap the button.", ["JUMP!"], JUMPS],
    theo: ["Secret powers: skip the movie, wake the cats with one tap, and turn off Daddy mode at the top of the screen.", "😎 Use my powers"],
    daddy: ["Daddy Fun Edition is ON. Good luck beating a boss!", "😱 Uh oh"],
  };
  const WEIRD = {
    quiz: [
      ["What is the ultra cat's real name?", noRealName],
      ["What does the stamper do?", crushes],
      ["What is my favorite cat color?", calico],
    ],
    speed: ["How fast can you type C, A, T? Do it again and again!", ["C", "A", "T"], CATS],
    theo: ["The Weird Update is ON. You can turn it off at the top of the screen.", "😎 Get weird"],
    daddy: ["The Weird Update is ON. Something feels weird...", "😱 Uh oh"],
  };

  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const sound = (k) => window.BDMusic.sfx(k);

  // done("theo") or done("daddy"), once they've closed the result
  const run = (done, { quiz, speed: [task, pads, [fewest, most]], ...says } = DADDY) => {
    if (document.querySelector(".detector")) return;
    const shade = make("div", "reward-shade detector"), box = make("div", "reward-box");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Theo or Daddy Detector");
    shade.appendChild(box);
    document.body.appendChild(shade);
    let theo = true, tidy = () => {};
    const page = (...things) => { tidy(); tidy = () => {}; box.replaceChildren(make("div", "reward-big", "🚨 THEO OR DADDY DETECTOR 🚨"), ...things); };
    const never = () => {
      const b = make("button", "small detector-out", "Never mind");
      b.onclick = () => { tidy(); shade.remove(); };
      return b;
    };

    const ask = (i) => {
      if (i === quiz.length) { speed(); return; }
      const [question, right] = quiz[i];
      const form = make("form"), input = make("input"), go = make("button", "green", "Answer");
      input.type = "text";
      input.maxLength = 60;
      input.autocomplete = "off";
      input.placeholder = "Type it here";
      input.setAttribute("aria-label", question);
      form.append(input, go);
      form.onsubmit = (e) => {
        e.preventDefault();
        if (!input.value.trim()) return;
        if (!right(input.value)) theo = false;
        sound("glitch");
        ask(i + 1);
      };
      page(make("p", null, `Test ${i + 1}: ${question}`), form, never());
      input.focus();
    };

    const speed = () => {
      const count = make("div", "detector-count", "0"), left = make("p", "hint", `The ${SECONDS} seconds start with your first ${pads.length > 1 ? "letter" : "jump"}`), row = make("div", "detector-pads");
      let n = 0, next = 0, end = 0, timer = null;
      const press = (i) => { // only the next pad counts: one more each time you've done them all
        if (i !== next) return;
        if (!end) {
          end = performance.now() + SECONDS * 1000;
          timer = setInterval(() => {
            const s = (end - performance.now()) / 1000;
            left.textContent = s > 0 ? `${s.toFixed(1)} seconds left` : "Stop!";
            if (s <= 0) { if (n < fewest || n > most) theo = false; scan(); }
          }, 50);
        }
        next = (next + 1) % pads.length;
        if (!next) n++;
        count.textContent = n;
      };
      const key = (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const i = pads.length > 1 ? pads.indexOf(e.key.toUpperCase()) : e.key === " " || e.key === "ArrowUp" ? 0 : -1;
        if (i < 0) return;
        e.preventDefault();
        if (!e.repeat) press(i); // (holding it down is only one)
      };
      page(make("p", null, `Test ${quiz.length + 1}: ${task}`), count, row, left, never());
      pads.forEach((name, i) => {
        const pad = make("button", "green", name);
        pad.onpointerdown = () => press(i);
        row.appendChild(pad);
      });
      window.addEventListener("keydown", key);
      tidy = () => { clearInterval(timer); window.removeEventListener("keydown", key); };
    };

    const scan = () => {
      const bar = make("div", "detector-bar"), fill = make("div");
      bar.appendChild(fill);
      fill.style.animationDuration = SCAN + "ms";
      page(make("p", null, "Scanning... beep... boop... sniffing for coffee..."), bar);
      sound("glitch");
      const beep = setInterval(() => sound("glitch"), 600), end = setTimeout(result, SCAN);
      tidy = () => { clearInterval(beep); clearTimeout(end); };
    };

    const result = () => {
      const ok = make("button", "green", says[theo ? "theo" : "daddy"][1]);
      ok.onclick = () => { shade.remove(); done(theo ? "theo" : "daddy"); };
      const who = make("div", "detector-who " + (theo ? "is-theo" : "is-daddy"), theo ? "✅ THEO DETECTED!" : "🚨 DADDY DETECTED! 🚨");
      page(who, make("p", null, says[theo ? "theo" : "daddy"][0]), ok);
      sound(theo ? "cat" : "boom");
      ok.focus();
    };
    ask(0);
  };
  return { run, WEIRD, noName, doesNothing, bestBuild, noRealName, crushes, calico };
})();

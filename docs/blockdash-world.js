// Block Dash: the World map (his idea). Tap a land to go there: Main Island is the ordinary
// levels, and Happy Cat Land is a page of cat levels. You pick which of your own levels go in
// it; the picks are kept in this browser, and the levels themselves stay in My Levels.
//
// The map is his own pencil drawing, traced from a photo of it. The faint lands are the rest
// of his drawing: they get added one at a time, as he says what they are.
//
// blockdash.js calls this once with what it needs, and shows map() and land() as menu pages.
window.BDWorld = (BD) => {
  "use strict";
  const { el, levelCard, levelPic, loadLevels, playSeries, showTab, stack, spriteThumb, toMenu } = BD;
  const KEY = "blockdash_world_v1"; // {"cat": [level ids]}
  // each land: its shape, and [left, top, right, bottom] of the part you tap, on a map 1000 by 700
  const LANDS = {
    main: { name: "Main Island", color: "#9fd08a", box: [59, 412, 208, 541], go: () => showTab("play"),
      shape: "M58 479C48 462 61 431 74 421C86 411 125 409 143 412C161 414 189 427 198 440C207 453 216 488 208 502C200 517 164 544 143 541C121 537 68 496 58 479Z" },
    cat: { name: "Happy Cat Land", color: "#ffc27a", box: [265, 290, 563, 504], go: () => showTab("land-cat"), icon: "\u01b7",
      shape: "M265 434C258 427 262 403 268 391C274 378 293 358 305 346C317 334 341 308 353 307C364 307 373 341 385 341C398 342 423 319 442 312C460 304 498 291 514 290C531 289 550 296 557 308C564 319 563 351 562 371C561 390 558 428 552 444C546 460 532 476 518 484C503 492 473 496 451 499C429 502 380 507 364 504C348 501 345 489 338 480C331 471 326 448 316 441C305 435 271 442 265 434Z" },
  };
  const MAIN_TOO = [
    "M76 510C72 511 51 519 46 521",
    "M208 508C212 510 233 523 237 526",
    "M8 526C9 517 52 516 62 522C71 528 73 559 72 568C71 577 64 592 55 586C46 580 8 535 8 526Z",
    "M343 513C347 519 351 530 351 537C352 543 348 553 344 558C340 563 330 570 322 572C315 574 301 576 292 575C283 574 268 570 260 566C251 562 240 553 234 546C229 540 224 529 223 522C223 515 226 504 230 499C234 494 245 487 253 484C261 482 277 481 286 482C296 484 311 489 319 493C327 497 338 507 343 513Z",
  ]; // Main Island's two little islands
  const PATH = [
    "M316 621C318 620 330 612 332 610",
    "M344 615C345 613 354 603 355 601",
    "M373 598C377 597 396 588 400 587",
    "M418 554C422 553 443 548 447 548",
    "M484 518C490 518 519 514 525 514",
    "M572 489C577 489 599 485 604 484",
  ];
  const FAINT = [
    "M988 135C977 139 935 151 914 162C892 174 852 198 838 212C823 227 815 252 813 265C811 279 818 297 824 307C831 317 845 325 859 332C874 340 905 346 925 357C946 368 992 402 1003 410",
    "M853 325C842 329 784 343 770 350C756 358 754 369 753 377C753 385 771 389 765 404C760 419 724 467 715 483C705 499 699 507 699 517C699 527 707 540 716 552C724 564 753 594 759 602",
    "M713 546C724 556 772 596 791 614C810 632 834 661 845 673C855 686 862 696 865 700",
    "M1000 481C992 484 957 492 945 502C933 511 920 530 915 545C911 561 914 595 916 610C918 626 922 645 928 654C935 662 952 665 962 671C971 678 991 695 995 699",
    "M429 686C427 685 413 682 413 674C412 667 414 647 426 633C438 619 472 588 494 574C515 560 556 542 578 535C601 528 633 525 652 527C671 529 704 548 713 552",
    "M178 694C182 686 197 651 207 638C216 625 230 606 245 603C260 601 294 616 309 622C324 628 344 636 353 646C362 655 368 682 371 688",
    "M-42 474C-34 473 6 462 13 473C20 483 3 531 5 544C7 557 19 561 29 564C39 568 68 567 77 571C87 575 94 581 96 593C99 605 96 640 95 655C93 670 88 692 87 698",
    "M593 405C586 398 612 383 624 376C637 370 674 353 681 360C688 367 684 418 671 424C658 431 599 412 593 405Z",
    "M645 421C645 425 645 447 645 451",
    "M620 455C616 458 619 474 621 479C624 485 632 494 636 493C641 493 649 481 650 476C652 471 653 462 649 459C644 456 624 452 620 455Z",
    "M700 307C699 315 696 327 692 333C689 338 682 345 677 347C672 349 662 349 657 347C651 345 642 339 637 333C633 327 626 315 624 307C621 298 619 284 620 275C620 267 623 254 627 248C630 242 638 234 643 232C649 230 659 230 665 233C671 235 680 243 684 249C689 256 695 268 697 277C699 285 700 299 700 307Z",
    "M164 271C171 278 180 292 183 302C186 312 186 328 184 338C181 348 173 362 166 370C159 377 144 386 135 389C125 393 108 394 98 392C88 391 72 384 64 378C56 371 46 358 43 348C39 338 38 321 40 311C42 301 50 285 57 277C65 269 80 259 91 255C101 252 120 251 130 254C141 256 156 264 164 271Z",
    "M368 161C373 168 376 181 375 189C374 197 368 209 362 216C356 223 343 233 334 237C324 241 307 246 297 246C287 246 270 244 261 240C252 237 240 228 235 221C231 214 227 201 227 193C228 185 233 171 239 164C245 157 259 146 269 142C279 137 297 133 308 133C319 133 336 137 344 141C353 144 364 154 368 161Z",
    "M631 173C634 181 633 194 630 202C627 210 616 222 608 228C599 234 582 241 570 244C559 247 538 249 527 247C515 246 497 241 488 236C479 231 468 220 464 212C461 205 460 191 463 182C467 174 477 161 487 155C496 148 515 140 527 137C539 134 561 134 573 135C585 137 602 143 611 149C619 154 629 166 631 173Z",
    "M820 71C821 75 819 83 816 87C813 91 804 98 798 101C792 104 779 108 771 110C763 111 750 112 742 111C735 110 724 106 719 103C714 100 708 94 707 90C706 85 707 77 711 73C714 69 722 62 729 58C736 55 749 51 757 49C765 48 779 48 786 49C794 50 805 54 809 57C814 60 819 67 820 71Z",
    "M729 474C740 473 799 482 809 487C819 491 811 503 801 504C790 506 746 499 736 495C726 490 719 476 729 474Z",
    "M745 500C744 506 742 537 742 543",
    "M757 501C757 508 757 540 756 546",
    "M772 503C772 509 771 543 771 549",
    "M742 544C746 545 769 550 773 551",
    "M795 522C801 523 831 523 837 523",
    "M793 539C799 540 828 546 834 547",
    "M848 562C846 559 845 546 847 542C849 538 857 532 861 532C866 531 875 537 879 542C882 547 885 559 885 565C886 571 884 582 882 584C879 587 871 585 870 582C868 579 871 568 870 564C869 560 864 555 862 555C860 555 860 563 858 564C856 565 849 565 848 562Z",
    "M841 536C841 540 839 548 837 551C836 555 831 560 828 562C825 564 819 566 816 566C812 565 806 563 803 560C800 558 796 552 794 548C792 544 790 536 790 531C790 526 792 519 793 515C795 511 800 505 803 503C806 501 812 499 816 500C820 500 826 503 829 506C832 508 836 515 838 519C840 523 841 531 841 536Z",
  ];

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } };
  const picked = (land) => (Array.isArray(load()[land]) ? load()[land] : []);
  const toggle = (land, sid) => {
    const all = load(), now = picked(land);
    all[land] = now.includes(sid) ? now.filter((s) => s !== sid) : now.concat(sid);
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { BD.toast("Could not save (storage full?)"); }
  };
  const button = (cls, words, go) => { const b = el("button", cls, words); b.onclick = go; return b; };

  const map = (root) => {
    const panel = el("div", "panel world-panel"), top = el("div", "row world-top");
    top.append(button("small", "← Back", toMenu), el("h2", null, "World map"));
    const scroll = el("div", "world-scroll"), box = el("div", "world-map");
    const p = (x, cls = "") => `<path d="${x}" class="${cls}"/>`;
    box.innerHTML = `<svg viewBox="0 0 1000 700" aria-hidden="true"><defs><filter id="world-pencil" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="a"/><feDisplacementMap in="SourceGraphic" in2="a" scale="5" result="b"/><feTurbulence type="fractalNoise" baseFrequency="0.8" seed="9" result="c"/><feColorMatrix in="c" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -6 4.4" result="d"/><feComposite in="b" in2="d" operator="in"/></filter></defs>` +
      Object.entries(LANDS).map(([k, l]) => `<path d="${l.shape}" class="world-fill" data-land="${k}" fill="${l.color}"/>`).join("") +
      `<g filter="url(#world-pencil)">${FAINT.map((x) => p(x, "faint")).join("")}${MAIN_TOO.concat(PATH).map((x) => p(x)).join("")}${Object.values(LANDS).map((l) => p(l.shape)).join("")}</g></svg>`;
    for (const [k, l] of Object.entries(LANDS)) {
      const b = button("world-land", "", l.go), [x0, y0, x1, y1] = l.box;
      b.style.cssText = `left: ${x0 / 10}%; top: ${y0 / 7}%; width: ${(x1 - x0) / 10}%; height: ${(y1 - y0) / 7}%`;
      if (l.icon) b.append(spriteThumb(l.icon, 48, 48));
      b.append(el("span", null, l.name));
      const fill = box.querySelector(`[data-land="${k}"]`);
      for (const e of ["pointerenter", "focus"]) b.addEventListener(e, () => fill.classList.add("lit"));
      for (const e of ["pointerleave", "blur"]) b.addEventListener(e, () => fill.classList.remove("lit"));
      box.append(b);
    }
    scroll.append(box);
    panel.append(top, scroll);
    root.append(panel);
  };

  const land = (root, key, picking = false) => {
    const again = (yes) => { page.remove(); land(root, key, yes); };
    const page = el("div", "panel"), top = el("div", "row world-top");
    top.append(button("small", "← Back", () => showTab("world")), button("small", "Main Island", LANDS.main.go), el("h2", null, LANDS[key].name));
    page.append(top);
    const mine = loadLevels(), here = picked(key).map((sid) => mine.find((l) => l.sid === sid)).filter(Boolean);
    if (picking) {
      page.append(el("p", "hint", "Tap a level to put it in this land, or to take it out."));
      const list = el("div", "world-picks");
      for (const l of mine) {
        const on = picked(key).includes(l.sid), b = button("small" + (on ? " green" : ""), "", () => { toggle(key, l.sid); again(true); });
        b.textContent = (on ? "✓ " : "+ ") + l.name;
        b.setAttribute("aria-pressed", on);
        list.append(b);
      }
      if (!mine.length) list.append(el("p", "hint", "You don't have any levels yet. Make one in My Levels!"));
      page.append(list, button("green", "Done", () => again(false)));
    } else {
      const list = stack();
      here.forEach((l, i) => {
        const card = levelCard(l, [button("green small", i ? "▶ Play" : "▶ Start", () => playSeries(here, i, 0, () => showTab("land-" + key)))], i + 1);
        card.insertBefore(levelPic(l), card.querySelector(".name"));
        list.append(card);
      });
      page.append(here.length ? list : el("p", "empty-note", "No levels here yet."), Object.assign(button("small", "✏ Pick levels", () => again(true)), { style: "margin-top: 12px" }));
    }
    root.append(page);
  };
  return { land, map };
};

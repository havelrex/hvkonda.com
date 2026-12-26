// Overrides for the mockup. Loads between content.js and site.js.
content.slides = [
  { title: "Dev", text: "Apps, hackathon wins, research", link: "mockup/dev.html", clip: "home-dev" },
  { title: "Creative", text: "Promos, podcast, merch", link: "mockup/creative.html", clip: "home-creative" },
  { title: "About", text: "Who I am, BeaverHacks, contact", link: "mockup/about.html", clip: "home-about" },
];
// Each page gets its own title in the top right pill; Home keeps cycling.
const only = document.body.dataset.title;
if (only) content.titles = [only];

// Home is one long scroll: slideshow, Dev, Creative. The title in the corner follows along.
const flow = document.querySelector(".flow");
if (flow) {
  const all = content.titles;
  const parts = { dev: ["Developer"], creative: ["Filmmaker"] };
  const middle = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      content.titles = parts[target.id] || all;
    }
  }, { rootMargin: "-50% 0px -50% 0px" });
  document.querySelectorAll(".hero, #dev, #creative").forEach((node) => middle.observe(node));

  // A light weight on the scroll. Between two parts it always finishes on one of them:
  // the next part fills the screen, and leftover trackpad momentum doesn't carry past it.
  if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
    const WEIGHT = 95; // ms to cover about two thirds of the way. Higher feels heavier.
    const LAND = 170; // the same, while settling onto a part
    const HOLD = 550; // longest a landing holds back momentum
    const starts = [...document.querySelectorAll("#dev, #creative")];
    let at = scrollY, goal = at, pace = WEIGHT, running = false, before = 0;
    let way = 1, last = 0, size = 0, held = 0, idle, put = 0;
    // The gap around y where one part is handing over to the next, if there is one.
    const between = (y) => starts.map((part) => {
      const bottom = Math.round(part.getBoundingClientRect().top + scrollY);
      return [bottom - innerHeight, bottom];
    }).find(([top, bottom]) => y > top + 1 && y < bottom - 1);
    const step = (now) => {
      // Something else moved the page (a link, the scrollbar, a resize): let it.
      if (Math.abs(scrollY - put) > 2) { running = false; at = goal = scrollY; return; }
      const time = Math.min(now - before, 64);
      before = now;
      at += (goal - at) * (1 - Math.exp(-time / pace));
      running = Math.abs(goal - at) > 0.5;
      if (!running) at = goal;
      scrollTo(0, at);
      put = scrollY;
      if (running) requestAnimationFrame(step);
    };
    const go = () => {
      if (running) return;
      running = true;
      put = scrollY;
      before = performance.now();
      requestAnimationFrame(step);
    };
    const settle = () => {
      const gap = between(goal);
      if (!gap) return;
      const [top, bottom] = gap;
      const moved = (way > 0 ? goal - top : bottom - goal) / (bottom - top);
      goal = (moved > 0.08) === (way > 0) ? bottom : top;
      pace = LAND;
      go();
    };
    addEventListener("wheel", (event) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const delta = event.deltaY * [1, 40, innerHeight][event.deltaMode];
      if (!delta) return;
      const now = performance.now();
      const fresh = now - last > 140 || Math.sign(delta) !== way || Math.abs(delta) > size * 1.6 + 8;
      last = now;
      size = Math.abs(delta);
      way = Math.sign(delta);
      if (held && !fresh && now - held < HOLD) return;
      held = 0;
      if (!running) at = goal = scrollY;
      pace = WEIGHT;
      const gap = between(goal) || between(goal + way * 2);
      goal = Math.min(Math.max(goal + delta, 0), document.documentElement.scrollHeight - innerHeight);
      if (gap && (way > 0 ? goal >= gap[1] : goal <= gap[0])) {
        goal = gap[way > 0 ? 1 : 0];
        pace = LAND;
        held = now;
      }
      go();
      clearTimeout(idle);
      idle = setTimeout(settle, 110);
    }, { passive: false });
    // Resizing changes how tall each part is, so stay on the part that was showing.
    const parts = [document.querySelector(".hero"), ...starts];
    const measure = () => parts.map((part) => Math.round(part.getBoundingClientRect().top + scrollY));
    let tops = measure();
    addEventListener("resize", () => {
      const here = running ? goal : scrollY;
      const on = tops.findIndex((top) => Math.abs(top - here) < 40);
      tops = measure();
      clearTimeout(idle);
      if (on >= 0) scrollTo(0, tops[on]);
      at = goal = put = scrollY;
    });
    // Keys, the scrollbar and links move the page on their own; let them win.
    for (const type of ["keydown", "pointerdown"]) addEventListener(type, () => { clearTimeout(idle); goal = at = scrollY; });
  }
}

// Background videos play only while they are on screen, and stay still with reduced motion on.
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const playInView = (video) => {
  if (!video || calm) return;
  new IntersectionObserver((entries) => {
    if (entries.at(-1).isIntersecting) video.play().catch(() => {}); else video.pause();
  }).observe(video);
};
const reel = document.querySelector(".reel video");
playInView(reel);
if (!navigator.connection?.saveData) playInView(document.querySelector(".podcast-bg video"));

// Numbers and dates from the resume, which differ from assets/content.js.
content.roles[0].text = "Rebuilt a dormant, online-only club and grew its hackathon from 280 to 481 participants in one year. Lead an 18-person team and secured sponsors including NVIDIA and Google.";
content.roles[2].from = "Mar 2026";

// Promo cards play a short silent preview while you point at them (or tab to them).
// Touch screens have no hover, so there the card in the middle of the screen plays.
// Nothing downloads until then, and nothing plays with reduced motion or data saver on.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && !navigator.connection?.saveData) {
  const cards = [...document.querySelectorAll(".film:has([data-preview])")];
  const start = (card) => {
    const shot = card.querySelector(".shot");
    let video = shot.querySelector("video");
    if (!video) {
      video = Object.assign(document.createElement("video"), { src: shot.dataset.preview, muted: true, loop: true, playsInline: true });
      video.setAttribute("aria-hidden", "true");
      video.tabIndex = -1;
      video.addEventListener("playing", () => { if (shot.wanted) shot.classList.add("playing"); });
      shot.append(video);
    }
    clearTimeout(shot.rewind);
    shot.wanted = true;
    if (!video.paused && video.readyState > 2) shot.classList.add("playing");
    video.play().catch(() => {});
  };
  const stop = (card) => {
    const shot = card.querySelector(".shot");
    const video = shot.querySelector("video");
    if (!video) return;
    shot.wanted = false;
    shot.classList.remove("playing");
    // Rewind once it has faded, so the next hover starts from the top.
    shot.rewind = setTimeout(() => { video.pause(); video.currentTime = 0; }, 300);
  };
  if (matchMedia("(hover: hover)").matches) {
    for (const card of cards) {
      card.addEventListener("pointerenter", () => start(card));
      card.addEventListener("pointerleave", () => stop(card));
      card.addEventListener("focus", () => { if (card.matches(":focus-visible")) start(card); });
      card.addEventListener("blur", () => stop(card));
    }
  } else {
    const middle = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) (isIntersecting ? start : stop)(target);
    }, { rootMargin: "-50% 0px -50% 0px" });
    cards.forEach((card) => middle.observe(card));
  }
}

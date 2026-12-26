// Overrides for the mockup. Loads between content.js and site.js.
content.slides = [
  { title: "Dev", text: "Apps, hackathon wins, research", link: "mockup/dev.html", clip: "dev" },
  { title: "Creative", text: "Promos, podcast, merch", link: "mockup/creative.html", clip: "media" },
  { title: "About", text: "BeaverHacks, roles, contact", link: "mockup/about.html", clip: "about" },
];
// Each page gets its own title in the top right pill; Home keeps cycling.
const only = document.body.dataset.title;
if (only) content.titles = [only];

const reel = document.querySelector(".reel video");
if (reel) {
  const button = document.querySelector(".reel button");
  const sync = () => { button.textContent = reel.paused ? "Play" : "Pause"; };
  reel.addEventListener("play", sync);
  reel.addEventListener("pause", sync);
  button.addEventListener("click", () => (reel.paused ? reel.play() : reel.pause()));
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) reel.play().catch(() => {});
  sync();
}

// The podcast background plays only while it is on screen, and stays paused once you pause it.
const studio = document.querySelector(".podcast-bg video");
if (studio) {
  const button = document.querySelector(".podcast-toggle");
  let wanted = !matchMedia("(prefers-reduced-motion: reduce)").matches && !navigator.connection?.saveData;
  let seen = false;
  const update = () => {
    button.textContent = wanted ? "Pause video" : "Play video";
    if (wanted && seen) studio.play().catch(() => {}); else studio.pause();
  };
  button.addEventListener("click", () => { wanted = !wanted; update(); });
  new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; update(); }).observe(studio);
  update();
}

// Numbers and dates from the resume, which differ from assets/content.js.
content.roles[0].text = "Rebuilt a dormant, online-only club and grew its hackathon from 280 to 481 participants in one year. Lead an 18-person team and secured sponsors including NVIDIA and Google.";
content.roles[2].from = "Mar 2026";
content.contact = { linkedin: "https://linkedin.com/in/havelkonda", email: "kondah@oregonstate.edu" };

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

// Promo cards with their own page: remember where the card was when it's clicked,
// so the video at the top of that page can open up from the same spot.
document.querySelectorAll('.film[href^="mockup/"]').forEach((card) => card.addEventListener("click", (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  const { top, right, bottom, left } = card.querySelector(".shot").getBoundingClientRect();
  sessionStorage.setItem("opened", JSON.stringify({ page: card.getAttribute("href"), top, right, bottom, left }));
}));
const opened = JSON.parse(sessionStorage.getItem("opened"));
if (opened && location.pathname.endsWith(opened.page)) {
  sessionStorage.removeItem("opened");
  if (reel && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const header = reel.parentElement;
    const box = header.getBoundingClientRect();
    const edges = [opened.top - box.top, box.right - opened.right, box.bottom - opened.bottom, opened.left - box.left];
    const timing = { duration: 750, easing: "cubic-bezier(.22, .8, .24, 1)", fill: "backwards" };
    header.animate([{ clipPath: `inset(${edges.map((edge) => `${Math.max(0, edge)}px`).join(" ")} round 5px)` }, { clipPath: "inset(0 round 0)" }], timing);
    document.querySelector("main").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 450, fill: "backwards" });
  }
}

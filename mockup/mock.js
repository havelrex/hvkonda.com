// Overrides for the mockup. Loads between content.js and site.js.
content.slides = [
  { title: "Dev", text: "Apps, hackathon wins, research", link: "mockup/dev.html", clip: "dev" },
  { title: "Creative", text: "Promos, podcast, photography", link: "mockup/creative.html", clip: "media" },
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

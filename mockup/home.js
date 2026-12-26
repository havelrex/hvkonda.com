// The one-screen Dev and Creative on Home: point at a name to preview it, click to open it.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const picker = (panel, changed = () => {}) => {
    const picks = [...panel.querySelectorAll("[data-pick]")];
    const slides = [...panel.querySelectorAll("[data-slide]")];
    let at = 0, wait, touch = false;
    const show = (next) => {
      if (next === at) return;
      at = next;
      slides.forEach((slide, i) => { slide.hidden = i !== at; });
      picks.forEach((pick, i) => { if (i === at) pick.setAttribute("aria-current", "true"); else pick.removeAttribute("aria-current"); });
      if (!calm) slides[at].animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      changed(at);
    };
    picks.forEach((pick, i) => {
      // A short wait, so sweeping across the list doesn't flash through all of it.
      pick.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch") return;
        clearTimeout(wait);
        wait = setTimeout(show, 90, i);
      });
      pick.addEventListener("pointerleave", () => clearTimeout(wait));
      pick.addEventListener("focus", () => { if (pick.matches(":focus-visible")) show(i); });
      // Fingers can't point, so the first tap previews and the next one opens.
      pick.addEventListener("pointerdown", (event) => { touch = event.pointerType === "touch"; });
      pick.addEventListener("click", (event) => {
        if (touch && i !== at) event.preventDefault();
        touch = false;
        show(i);
      });
    });
  };
  picker(document.querySelector("#dev"));

  // Creative: the picked video fades in over the last one, which keeps moving until it is covered.
  const creative = document.querySelector("#creative");
  const videos = [...creative.querySelectorAll("video")];
  const picks = [...creative.querySelectorAll("[data-pick]")];
  const upright = matchMedia("(max-width: 700px)");
  const moving = !calm && !navigator.connection?.saveData;
  let current = 0, near = false, fade;
  const load = (video) => {
    if (!moving || video.src) return;
    video.preload = "auto";
    video.src = upright.matches ? video.dataset.tall : video.dataset.wide;
  };
  const next = () => load(videos[(current + 1) % videos.length]);
  // Wait for the video to be ready, but not for long: its first frame is already showing.
  const ready = (video) => video.readyState > 2 || !moving ? Promise.resolve() : new Promise((done) => {
    video.addEventListener("canplay", done, { once: true });
    setTimeout(done, 350);
  });
  const settle = () => videos.forEach((video, i) => {
    video.classList.remove("under");
    if (i !== current) video.pause();
  });
  picker(creative, async (at) => {
    const to = videos[at];
    current = at;
    load(to);
    if (!to.matches(".on, .under") && to.currentTime) to.currentTime = 0;
    await ready(to);
    if (current !== at || to.classList.contains("on")) return; // Something else was picked meanwhile.
    if (moving && near) to.play().catch(() => {});
    videos.forEach((video) => {
      if (video.classList.contains("on")) video.classList.replace("on", "under");
    });
    to.classList.remove("under");
    to.classList.add("on");
    fade?.cancel();
    if (calm) return settle();
    fade = to.animate({ opacity: [0, 1] }, { duration: 700, easing: "ease-in-out" });
    fade.onfinish = () => { settle(); if (near) next(); };
  });
  // Pointing at a name gets its video ready.
  picks.forEach((pick, i) => ["pointerenter", "focus"].forEach((type) => pick.addEventListener(type, () => load(videos[i]))));
  // Starts just before Creative scrolls in, so it is already moving when it arrives.
  new IntersectionObserver((entries) => {
    near = entries.at(-1).isIntersecting;
    if (!moving) return;
    if (!near) return videos.forEach((video) => video.pause());
    load(videos[current]);
    videos[current].play().then(next, () => {});
  }, { rootMargin: "15% 0px" }).observe(creative);
})();

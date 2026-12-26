// The editor behind the alternate Dev page: numbered lines, the typed-in grid,
// words that wipe in line by line, the hover preview, and projects opening as files.
(() => {
  const LINE = 20;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.querySelector("#lines");
  // On Home this page is one part of a longer scroll, so lines count from where it starts.
  const part = document.querySelector("#dev");
  const scrolled = () => Math.round(canvas.getBoundingClientRect().top - (part || document.body).getBoundingClientRect().top);
  const c = canvas.getContext("2d");
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  // ---- The grid. Each line and column always gets the same pattern.
  const random = (a, b) => {
    let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const glyph = (n) => (n < 0.5 ? "" : n < 0.72 ? "-" : n < 0.82 ? "=" : n < 0.91 ? "/" : n < 0.96 ? "+" : "*");
  let seen = new Map();
  let wide, high, gutter, columns, letter, seed = 0, queued = false;

  const draw = (now) => {
    queued = false;
    c.clearRect(0, 0, wide, high);
    const from = scrolled();
    const first = Math.floor(from / LINE), last = Math.ceil((from + high) / LINE);
    const span = (wide - gutter) / columns;
    const fit = Math.floor(span / letter);
    let busy = false;
    for (let line = first; line <= last; line += 1) {
      if (!seen.has(line)) seen.set(line, now + random(line, 99) * 350);
      const done = calm ? 1 : Math.min(Math.max((now - seen.get(line)) / 800, 0), 1);
      if (done < 1) busy = true;
      const y = line * LINE - from + 14;
      c.fillStyle = "#74756e";
      c.textAlign = "right";
      c.fillText(line + 1, gutter - 14, y);
      c.textAlign = "left";
      c.fillStyle = "#43443d";
      const edge = gutter + (wide - gutter) * done;
      for (let col = 0; col < columns; col += 1) {
        const x = gutter + col * span;
        if (x > edge) break;
        const mark = glyph(random(line + seed, col));
        const short = random(line + seed, col + 50) < 0.25 ? 0.5 : 1;
        const count = Math.min(Math.floor((edge - x) / letter), Math.floor(fit * short) - 1);
        c.fillText("/" + mark.repeat(Math.max(count, 0)), x, y);
      }
    }
    if (busy) ask();
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const size = () => {
    const scale = Math.min(devicePixelRatio, 2);
    wide = document.documentElement.clientWidth;
    high = part ? part.offsetHeight : innerHeight;
    canvas.width = wide * scale;
    canvas.height = high * scale;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.font = '12px "Geist Mono", ui-monospace, Menlo, monospace';
    letter = c.measureText("-").width;
    gutter = parseFloat(css("--gutter"));
    columns = Number(css("--n"));
    // Round the cards up to a whole line so the lists below sit on the numbers.
    const cards = document.querySelector(".cards");
    if (cards) {
      cards.style.paddingBottom = "0px";
      cards.style.paddingBottom = `${(LINE - (cards.getBoundingClientRect().height % LINE)) % LINE}px`;
    }
    ask();
  };

  // ---- Words wipe in: every 20px strip runs left to right at its own pace.
  const wipe = (node) => {
    const strips = Math.ceil(node.offsetHeight / LINE) + 1;
    const lag = Array.from({ length: strips }, () => Math.random() * 0.45);
    const start = performance.now();
    const step = (now) => {
      const time = (now - start) / 1100;
      if (time >= 1.45) { node.style.clipPath = ""; return; }
      const points = ["-5% -20px"];
      lag.forEach((wait, i) => {
        const x = Math.min(Math.max(time - wait, 0), 1) * 110 - 5;
        points.push(`${x}% ${i * LINE - (i ? 0 : 20)}px`, `${x}% ${(i + 1) * LINE}px`);
      });
      points.push(`-5% ${strips * LINE}px`);
      node.style.clipPath = `polygon(${points.join(",")})`;
      requestAnimationFrame(step);
    };
    step(start);
  };
  const watch = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      watch.unobserve(target);
      wipe(target);
    }
  }, { rootMargin: "0px 0px -10% 0px" });
  // ---- Windows pop open: a small crop in the middle zooms and widens to full size.
  const pop = (win, wait) => {
    const pane = win.querySelector(".pane");
    const caption = win.querySelector("figcaption");
    win.style.visibility = "";
    pane.animate([
      { transform: "scale(.22)", clipPath: "inset(16% 14% round 6px)", opacity: 0 },
      { opacity: 1, offset: 0.18 },
      { transform: "none", clipPath: "inset(0 round 6px)", opacity: 1 },
    ], { duration: 650, delay: wait, easing: "cubic-bezier(.22, .8, .24, 1)", fill: "backwards" });
    caption.animate({ opacity: [0, 1] }, { duration: 250, delay: wait + 500, fill: "backwards" });
  };
  const watchWindows = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      watchWindows.unobserve(target);
      // The first window lets the title get going.
      pop(target, scrollY < 40 ? 180 : 0);
    }
  }, { threshold: 0.35 });
  const arm = (view) => {
    if (calm) return;
    for (const win of view.querySelectorAll(".win")) {
      win.style.visibility = "hidden";
      watchWindows.unobserve(win);
      watchWindows.observe(win);
    }
    for (const node of view.querySelectorAll(".wipe")) {
      node.style.clipPath = "inset(0 100% 0 0)";
      watch.observe(node);
    }
  };

  // ---- Projects open as files: dev.html#minty shows the view with data-file="minty".
  const views = [...document.querySelectorAll("[data-file]")];
  const tabs = document.querySelector(".tabs");
  const home = tabs.querySelector("a");
  let spot = 0, open = null;
  const route = () => {
    if (part) return;
    const name = location.hash.slice(1);
    const view = views.find((v) => v.dataset.file === name) || views[0];
    if (view === open) return;
    const back = view === views[0] && open;
    if (open === views[0]) spot = lastY;
    open = view;
    for (const v of views) v.hidden = v !== view;
    // Closing a file stops its video.
    document.querySelectorAll(".film iframe").forEach((frame) => frame.replaceWith(frame.poster));
    tabs.querySelector(".opened")?.remove();
    home.toggleAttribute("aria-current", view === views[0]);
    if (view !== views[0]) {
      const tab = Object.assign(document.createElement("a"), { className: "opened", href: location.href, textContent: `${name}.tsx` });
      tab.setAttribute("aria-current", "page");
      home.after(tab);
    } else home.setAttribute("aria-current", "page");
    peek.classList.remove("on");
    seen = new Map();
    seed = views.indexOf(view) * 1000;
    scrollTo(0, back ? spot : 0);
    if (!back) arm(view);
    ask();
  };

  // ---- Preview that follows the pointer over a project
  const peek = document.querySelector("#peek");
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    for (const row of document.querySelectorAll(".cells[data-peek]")) {
      row.addEventListener("pointerenter", () => { peek.firstChild.src = row.dataset.peek; peek.classList.add("on"); });
      row.addEventListener("pointerleave", () => peek.classList.remove("on"));
      row.addEventListener("pointermove", ({ clientX, clientY }) => {
        const x = Math.min(clientX + 28, innerWidth - 324);
        const y = Math.min(Math.max(clientY - 190, 90), innerHeight - 220);
        peek.style.transform = `translate(${x}px, ${y}px)`;
      });
    }
  }

  // ---- Demos load from YouTube only when played. Without JS the link opens YouTube.
  for (const link of document.querySelectorAll(".play")) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      const frame = Object.assign(document.createElement("iframe"), {
        src: `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1&rel=0`,
        title: link.dataset.title, allow: "autoplay; fullscreen; picture-in-picture", poster: link,
        referrerPolicy: "strict-origin-when-cross-origin",
      });
      link.replaceWith(frame);
      frame.focus();
    });
  }

  const at = tabs.querySelector("p");
  let lastY = 0;
  addEventListener("scroll", () => {
    if (open === views[0]) lastY = scrollY;
    at.textContent = `Line ${Math.floor(scrolled() / LINE) + 1}`;
    if (!part) ask(); // On Home the grid moves with its part, so there is nothing to redraw.
  }, { passive: true });
  addEventListener("resize", size);
  addEventListener("hashchange", route);
  size();
  document.fonts.ready.then(() => { size(); if (part) arm(part); else route(); });
})();

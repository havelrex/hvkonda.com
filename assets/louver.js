// The home page slideshow: full-screen slides that turn like the slats of a blind.
// Slide 0 is the drawn name cover, the rest are the clips listed in content.js.
(() => {
  const hero = document.querySelector(".hero");
  const canvas = hero.querySelector("canvas");
  const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
  if (!gl) return hero.classList.add("no-gl");

  const SLATS = 19;
  const TURN = 1350; // ms for a whole turn
  const HOLD = 1250; // ms at rest between turns
  const SPREAD = 1.25; // how far the last slat lags the first, in slat turns
  const RED = "#ee2318", INK = "#0d0e0a";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 700px)").matches;
  const clamp = (n) => Math.min(Math.max(n, 0), 1);
  const ease = (n) => (n < 0.5 ? 4 * n ** 3 : 1 - (2 - 2 * n) ** 3 / 2);

  // ---- WebGL: each slat is a two-sided strip rotating about its own centre line
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, `
    attribute vec2 corner;            // x: -0.5 to 0.5 across the slat, y: 0 to 1 down
    uniform float centre, width, angle, back;
    uniform vec2 fit;
    varying vec2 uv;
    void main() {
      float x = corner.x * width;
      float seen = centre + x * mix(1.0, -1.0, back);
      uv = (vec2(seen, corner.y) - 0.5) * fit + 0.5;
      float w = 1.0 - x * sin(angle) / 1.4;
      gl_Position = vec4((centre + x * cos(angle)) * 2.0 - 1.0, 1.0 - corner.y * 2.0, (w - 1.0) * 0.9, 1.0);
      gl_Position.w = w;
    }`));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec2 uv;
    uniform sampler2D picture;
    uniform float light;
    void main() { gl_FragColor = vec4(texture2D(picture, uv).rgb * light, 1.0); }`));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(13 / 255, 14 / 255, 10 / 255, 1);
  const at = {};
  for (const name of ["centre", "width", "angle", "back", "fit", "light"]) at[name] = gl.getUniformLocation(program, name);

  // ---- Slides
  const upload = (slide, source, w, h) => {
    gl.bindTexture(gl.TEXTURE_2D, slide.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    slide.ratio = w / h;
  };
  const makeSlide = (data) => {
    const slide = { ...data, texture: gl.createTexture(), ratio: 16 / 9, frame: -1 };
    gl.bindTexture(gl.TEXTURE_2D, slide.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([13, 14, 10]));
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    if (slide.clip) {
      const image = new Image();
      image.onload = () => { if (slide.frame < 0) { upload(slide, image, image.naturalWidth, image.naturalHeight); dirty = true; } };
      image.src = `assets/video/${slide.clip}.jpg`;
    }
    return slide;
  };
  let dirty = true;
  const cover = { title: "Havel KONDA", text: "Drag or swipe to turn" };
  const slides = [cover, ...content.slides].map(makeSlide);
  const count = slides.length;
  const slideAt = (n) => slides[((n % count) + count) % count];

  const load = (slide) => {
    if (!slide.clip || slide.video || still) return;
    slide.video = Object.assign(document.createElement("video"), { muted: true, playsInline: true, preload: "auto" });
    slide.video.src = `assets/video/${slide.clip}${small ? "-mobile" : ""}.mp4`;
    slide.video.setAttribute("aria-hidden", "true");
    hero.append(slide.video);
  };
  const refresh = (slide) => {
    const { video } = slide;
    if (!video || video.readyState < 2 || video.currentTime === slide.frame) return;
    slide.frame = video.currentTime;
    upload(slide, video, video.videoWidth, video.videoHeight);
    dirty = true;
  };

  // ---- The cover, drawn to its own canvas so the slats can cut through the type
  const paper = document.createElement("canvas");
  const drawCover = () => {
    const c = paper.getContext("2d");
    const { width: W, height: H } = Object.assign(paper, { width: canvas.width, height: canvas.height });
    const px = W / hero.clientWidth;
    const margin = Math.max(20 * px, W * 0.019);
    const tall = W < H;
    c.fillStyle = RED;
    c.fillRect(0, 0, W, H);
    c.fillStyle = INK;

    c.font = `900 1000px "Big Shoulders", Impact, sans-serif`;
    const box = c.measureText("KONDA");
    const wide = (box.actualBoundingBoxLeft + box.actualBoundingBoxRight) / 1000;
    const caps = c.measureText("K").actualBoundingBoxAscent / 1000;
    const size = Math.min((W - margin * 2) / wide, (H * (tall ? 0.6 : 0.56)) / caps);
    const base = H - (tall ? 130 : 38) * px;
    const top = base - size * caps;
    c.font = `900 ${size}px "Big Shoulders", Impact, sans-serif`;
    c.fillText("KONDA", margin + (box.actualBoundingBoxLeft / 1000) * size, base);

    const first = W * (tall ? 0.2 : 0.1);
    c.font = `italic ${first}px "Instrument Serif", Georgia, serif`;
    c.fillText("Havel", margin, top - first * 0.06);

    c.font = `500 ${(tall ? 11 : 13) * px}px "Geist Mono", monospace`;
    if ("letterSpacing" in c) c.letterSpacing = `${0.6 * px}px`;
    const line = 20 * px;
    const y = tall ? top - first * 1.05 - line : top - 90 * px;
    const columns = [["BUILDER, FOUNDER", "DEVELOPER, FILMMAKER"], ["CORVALLIS, OREGON", `↓ 0${count - 1} CHAPTERS`]];
    columns.forEach((lines, i) => {
      const x = tall ? (i ? W * 0.56 : margin) : W * (i ? 0.784 : 0.52);
      lines.forEach((text, n) => c.fillText(text, x, y + n * line));
    });
    upload(slides[0], paper, W, H);
    dirty = true;
  };
  const resize = () => {
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = hero.clientWidth * scale;
    canvas.height = hero.clientHeight * scale;
    gl.viewport(0, 0, canvas.width, canvas.height);
    drawCover();
  };

  const strip = (slide, centre, width, angle, back) => {
    const screen = canvas.width / canvas.height;
    gl.bindTexture(gl.TEXTURE_2D, slide.texture);
    gl.uniform2f(at.fit, Math.min(screen / slide.ratio, 1), Math.min(slide.ratio / screen, 1));
    gl.uniform1f(at.centre, centre);
    gl.uniform1f(at.width, width);
    gl.uniform1f(at.angle, angle);
    gl.uniform1f(at.back, back ? 1 : 0);
    gl.uniform1f(at.light, 0.4 + 0.6 * Math.abs(Math.cos(angle)));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const draw = () => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const from = Math.floor(pos);
    const turn = pos - from;
    if (turn === 0) return strip(slideAt(from), 0.5, 1, 0, false);
    for (let i = 0; i < SLATS; i += 1) {
      const angle = Math.PI * ease(clamp(turn * (1 + SPREAD) - (SPREAD * i) / (SLATS - 1)));
      const back = Math.cos(angle) < 0;
      strip(slideAt(back ? from + 1 : from), (i + 0.5) / SLATS, 1 / SLATS, angle, back);
    }
  };

  // ---- Caption and progress lines
  const caption = hero.querySelector(".caption");
  const bars = hero.querySelector(".bars");
  bars.append(...content.slides.map(({ title }, i) => {
    const bar = el("button", { type: "button", onclick: () => go(i + 1 - (((goal % count) + count) % count) + goal) });
    bar.setAttribute("aria-label", `Show ${title}`);
    return bar;
  }));
  let shown;
  const label = (n) => {
    const index = ((n % count) + count) % count;
    if (index === shown) return;
    shown = index;
    const { title, text, link } = slides[index];
    caption.replaceChildren(
      el("span", { textContent: `0${index} / 0${count - 1}` }),
      el(link ? "a" : "strong", { textContent: title, ...(link && { href: link }) }),
      el("span", { textContent: text }));
    [...bars.children].forEach((bar, i) => bar.setAttribute("aria-current", i + 1 === index));
  };

  // ---- Motion: pos is where we are (2.4 = 40% of the way from slide 2 to 3)
  let pos = 0, goal = 0, move = null, drag = null, rested = performance.now(), auto = !still, onScreen = true;
  const go = (n) => {
    goal = n;
    label(n);
    if (still) pos = n;
    // Far jumps skip the slides in between.
    else if (Math.abs(n - pos) > 1) pos = n > pos ? n - 1 : n + 1;
    move = still ? null : { from: pos, start: performance.now(), time: TURN * Math.max(Math.abs(n - pos), 0.25) };
    dirty = true;
  };
  const visible = () => {
    const from = Math.floor(pos);
    return pos === from ? [slideAt(from)] : [slideAt(from), slideAt(from + 1)];
  };
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (!onScreen) { rested = now; return; }
    if (move) {
      const done = clamp((now - move.start) / move.time);
      pos = done === 1 ? goal : move.from + (goal - move.from) * done;
      if (done === 1) { move = null; rested = now; }
      dirty = true;
    } else if (auto && !drag && now - rested > HOLD) go(goal + 1);

    const showing = visible();
    for (const slide of [slideAt(goal - 1), slideAt(goal), slideAt(goal + 1)]) load(slide);
    for (const slide of slides) {
      if (!slide.video) continue;
      if (showing.includes(slide)) {
        if (!slide.live) { slide.live = true; slide.video.play().catch(() => {}); }
        refresh(slide);
      } else if (slide.live) {
        slide.live = false;
        slide.video.pause();
        slide.video.currentTime = 0;
      } else refresh(slide);
    }
    if (dirty) { dirty = false; draw(); }
  };

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button) return;
    drag = { x: event.clientX, pos };
    move = null;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const moved = (drag.x - event.clientX) / (hero.clientWidth * (small ? 0.9 : 0.6));
    if (still) return;
    pos = drag.pos + Math.min(Math.max(moved, -1), 1);
    label(Math.round(pos));
    dirty = true;
  });
  const release = (event) => {
    if (!drag) return;
    const moved = drag.x - event.clientX;
    const { pos: began } = drag;
    drag = null;
    const next = Math.abs(moved) < 40 ? Math.round(began) : moved > 0 ? Math.floor(began) + 1 : Math.ceil(began) - 1;
    go(next);
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  addEventListener("keydown", (event) => {
    if (!onScreen || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "ArrowRight") go(Math.round(goal) + 1);
    if (event.key === "ArrowLeft") go(Math.round(goal) - 1);
  });
  const pause = hero.querySelector(".pause");
  const setAuto = (on) => { auto = on; pause.textContent = on ? "Pause" : "Play"; rested = performance.now(); };
  pause.addEventListener("click", () => setAuto(!auto));
  setAuto(auto);

  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(hero);
  new ResizeObserver(resize).observe(hero);
  label(0);
  const fonts = ['900 100px "Big Shoulders"', 'italic 100px "Instrument Serif"', '500 13px "Geist Mono"'];
  Promise.all(fonts.map((font) => document.fonts.load(font))).then(drawCover, () => {});
  requestAnimationFrame(tick);
})();

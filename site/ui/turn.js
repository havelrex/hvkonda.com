// The slideshow's slat turn, used between pages. Runs in <head>, before the new page is first drawn.
(() => {
  const SLATS = 19;
  const TIME = 950; // ms for the whole turn
  const SPREAD = 1.25; // how far the last slat lags the first, as in /ui/site-louver.js
  const STEPS = 48;
  const order = ["index", "dev", "creative", "beaverhacks-2027", "hoodies", "about"];
  const place = (url) => order.indexOf(new URL(url).pathname.split("/").pop().replace(".html", "") || "index");
  const clamp = (n) => Math.min(Math.max(n, 0), 1);
  const ease = (n) => (n < 0.5 ? 4 * n ** 3 : 1 - (2 - 2 * n) ** 3 / 2);

  // Each slat narrows to its edge showing the old page, then widens showing the new one.
  const frames = (side, way) => Array.from({ length: STEPS + 1 }, (_, step) => {
    const points = [];
    let light = 0;
    for (let i = 0; i < SLATS; i += 1) {
      const lag = (way > 0 ? i : SLATS - 1 - i) / (SLATS - 1);
      const face = Math.cos(Math.PI * ease(clamp((step / STEPS) * (1 + SPREAD) - SPREAD * lag)));
      const open = Math.max(side === "old" ? face : -face, 0);
      light += open / SLATS;
      const middle = ((i + 0.5) / SLATS) * 100;
      const half = (open * 50.5) / SLATS; // A touch over, so flat slats leave no seams.
      const [left, right] = [middle - half, middle + half].map((x) => `${x.toFixed(3)}%`);
      points.push(`${left} 100%`, `${left} 0%`, `${right} 0%`, `${right} 100%`);
    }
    return { clipPath: `polygon(${points.join(",")})`, opacity: 0.45 + 0.55 * light };
  });

  addEventListener("pagereveal", async ({ viewTransition }) => {
    if (!viewTransition) return;
    viewTransition.ready.catch(() => {}); // Skipping one isn't an error.
    const from = window.navigation?.activation?.from?.url;
    const a = from ? place(from) : -1, b = place(location.href);
    // Only between the pages listed above; later ones turn forward, earlier ones back.
    if (a < 0 || b < 0 || a === b) return viewTransition.skipTransition();
    try { await viewTransition.ready; } catch { return; }
    for (const side of ["old", "new"]) {
      const turn = document.documentElement.animate(frames(side, Math.sign(b - a)), { duration: TIME, fill: "both", pseudoElement: `::view-transition-${side}(root)` });
      viewTransition.finished.then(() => turn.cancel());
    }
  });
})();

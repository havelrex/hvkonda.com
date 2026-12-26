// Fills any element marked data-list="..." from content.js, adds the scroll line under
// card strips, and runs the glitching title and light-up text. The slideshow is louver.js.
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const empty = (label) => el("div", { className: "shot", textContent: label });

const card = (media, { title, year, text, link }) => {
  const meta = el("div", { className: "meta" }, el("span", { textContent: year }));
  if (link) meta.append(el("span", { textContent: link.includes("github.com") ? "GitHub ↗" : "Website ↗" }));
  return el(link ? "a" : "article", { className: "card", ...(link && { href: link }) }, media,
    el("div", {}, meta, el("h3", { textContent: title }), el("p", { className: "soft", textContent: text })));
};
const film = (item) => card(item.video
  ? el("iframe", { className: "shot", src: item.video, title: item.title, allowFullscreen: true, loading: "lazy" })
  : empty("Video goes here"), item);

// "Jan 2024" to "Present" becomes "3 yrs", counting both end months like LinkedIn does.
const length = (from, to) => {
  const month = (text) => {
    const now = new Date();
    if (text === "Present") return now.getFullYear() * 12 + now.getMonth();
    const [name, year] = text.split(" ");
    return year * 12 + "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(name) / 3;
  };
  const total = month(to) - month(from) + 1;
  const part = (n, unit) => (n ? `${n} ${unit}${n > 1 ? "s" : ""}` : "");
  return [part(Math.floor(total / 12), "yr"), part(total % 12, "mo")].filter(Boolean).join(" ");
};
const role = ({ title, company, logo, from, to, place, text, skills }) => el("article", { className: "row role" },
  el("img", { src: logo, alt: "", width: 48, height: 48 }),
  el("div", {},
    el("h2", { textContent: title }),
    el("p", { className: "company", textContent: company }),
    el("p", { textContent: `${from} - ${to} · ${length(from, to)}` }),
    el("p", { textContent: place }),
    el("p", { className: "did", textContent: text }),
    el("p", { textContent: skills })));

const render = {
  dev: (item) => card(item.image
    ? el("img", { className: "shot", src: item.image, alt: "", loading: "lazy" })
    : empty("Image goes here"), item),
  projects: film,
  promos: film,
  photography: ({ image, alt }, inStrip) => image
    ? el("img", { src: image, alt, loading: "lazy", className: inStrip ? "shot" : "" })
    : empty("Photo goes here"),
  roles: role,
};

for (const list of document.querySelectorAll("[data-list]")) {
  const key = list.dataset.list;
  const inStrip = list.classList.contains("strip");
  list.append(...content[key].map((item) => render[key](item, inStrip)));
  if (!inStrip) continue;

  list.tabIndex = 0;
  const thumb = el("div");
  const track = el("div", { className: "track" }, thumb);
  list.after(track, el("p", { className: "count", textContent: `${content[key].length} total` }));
  const update = () => {
    thumb.style.width = `${(list.clientWidth / list.scrollWidth) * 100}%`;
    thumb.style.marginLeft = `${(list.scrollLeft / list.scrollWidth) * 100}%`;
    track.hidden = list.scrollWidth <= list.clientWidth;
  };
  list.addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(list);
}

const contact = document.querySelector("#contact");
if (contact) {
  const { linkedin, email } = content.contact;
  const links = [["LinkedIn", linkedin, linkedin], ["Email", email && `mailto:${email}`, email]];
  contact.append(...links.map(([name, href, text]) =>
    el("a", { className: "row", ...(href && { href }) },
      el("h3", { textContent: name }), el("p", { textContent: text || "Add your link" }))));
}

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Cycle through the titles in the header, scrambling the letters into place each time.
const title = document.querySelector(".title");
const show = (text) => { title.textContent = title.dataset.text = text; };
const noise = "#/\\<>_*+=%&";
let current = 0;
setInterval(() => {
  if (document.hidden) return;
  current = (current + 1) % content.titles.length;
  const next = content.titles[current];
  if (still) return show(next);
  title.classList.add("glitch");
  const frames = 14;
  let frame = 0;
  const scramble = setInterval(() => {
    frame += 1;
    const settled = (frame / frames) * next.length;
    show([...next].map((letter, i) => (i < settled ? letter : noise[Math.floor(Math.random() * noise.length)])).join(""));
    if (frame < frames) return;
    clearInterval(scramble);
    setTimeout(() => title.classList.remove("glitch"), 160);
  }, 45);
}, 2600);

// .light-up text brightens word by word as it scrolls into view.
const blocks = still ? [] : [...document.querySelectorAll(".light-up")].map((block) => {
  const words = block.textContent.trim().split(/\s+/).map((word) => el("span", { textContent: word }));
  block.replaceChildren(...words.flatMap((word) => [word, " "]));
  return { block, words };
});
const lightUp = () => {
  for (const { block, words } of blocks) {
    const read = (innerHeight * 0.85 - block.getBoundingClientRect().top) / (innerHeight * 0.4);
    words.forEach((word, i) => { word.style.opacity = 0.15 + 0.85 * Math.min(Math.max((read * (words.length + 3) - i) / 3, 0), 1); });
  }
};
if (blocks.length) {
  addEventListener("scroll", lightUp, { passive: true });
  addEventListener("resize", lightUp);
  lightUp();
}

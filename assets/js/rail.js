/* Section rail: one navigation pattern for the home page and every case study.
   Home: lists <section data-rail="Label"> blocks that are not hidden.
   Case study: "All work" link, then the map (if any) and each chapter.
   Wide screens: a slim rail of section numbers is always visible; hovering a number shows its title,
   and the current section's title runs vertically at the foot of the rail. The "Sections" button opens
   the full list (all screen sizes). */
(function () {
  const rail = document.getElementById("rail"); if (!rail) return;
  const btn = document.querySelector(".sec-btn");
  const isCase = !!document.getElementById("chapters");
  // back link follows the page's breadcrumb (Work or Lab)
  const back = () => { const a = document.querySelector(".crumb a"); return a && /lab/i.test(a.textContent) ? { href: a.getAttribute("href"), t: "Lab" } : { href: "../index.html#work", t: "All work" }; };
  let io;

  function items() {
    if (!isCase) {
      return [...document.querySelectorAll("main section[data-rail]")].filter((s) => !s.hidden).map((s) => ({ id: s.id, label: s.dataset.rail }));
    }
    const out = [{ id: "top", label: "Overview", n: "·" }];
    if (document.getElementById("explore")) out.push({ id: "explore", label: document.getElementById("explore").dataset.rail || "Interactive map", n: "◆" });
    document.querySelectorAll("#chapters .chapter").forEach((c) => {
      const l = c.querySelector(".lbl"); if (!c.id || !l) return;
      out.push({ id: c.id, label: l.childNodes[l.childNodes.length - 1].textContent.trim(), n: (l.querySelector("b") || {}).textContent });
    });
    return out;
  }

  function build() {
    const list = items(); if (!list.length) return;
    // keep the section numbers on the home page in step with what is actually shown
    if (!isCase) list.forEach((it, i) => { const b = document.querySelector(`#${it.id} .sec-head .no b`); if (b) b.textContent = String(i + 1).padStart(2, "0"); });
    const head = isCase
      ? `<a class="rail-back" href="${back().href}" title="${back().t}"><span class="arr">←</span><span class="t">${back().t}</span></a><div class="rail-t">${(document.querySelector(".crumb") || {}).lastChild ? document.querySelector(".crumb").lastChild.textContent.replace(/^\s*\/\s*/, "") : "Case study"}</div>`
      : `<div class="rail-t">On this page</div>`;
    rail.innerHTML = head + `<ol>${list.map((it, i) => `<li><a href="#${it.id}" data-id="${it.id}" aria-label="${it.label}"><span class="n">${it.n || String(i + 1).padStart(2, "0")}</span><span class="t">${it.label}</span></a></li>`).join("")}</ol><div class="rail-now" aria-hidden="true"></div>`;
    document.body.classList.add("has-rail");
    requestAnimationFrame(() => dispatchEvent(new Event("resize")));   // canvases re-measure after the layout shift
    spy(list);
  }

  function spy(list) {
    if (io) io.disconnect();
    const links = [...rail.querySelectorAll("a[data-id]")];
    const now = rail.querySelector(".rail-now");
    const set = (id) => {
      links.forEach((a) => a.classList.toggle("on", a.dataset.id === id));
      const it = list.find((x) => x.id === id); if (now && it) now.textContent = it.label;
    };
    io = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) set(en.target.id); }), { rootMargin: "-35% 0px -60% 0px" });
    list.forEach((it) => { const el = document.getElementById(it.id); if (el) io.observe(el); });
    set(list[0].id);
  }

  function close() { rail.classList.remove("open"); document.body.classList.remove("rail-open"); if (btn) btn.setAttribute("aria-expanded", "false"); }
  if (btn) btn.addEventListener("click", () => {
    const open = !rail.classList.contains("open");
    rail.classList.toggle("open", open); document.body.classList.toggle("rail-open", open); btn.setAttribute("aria-expanded", String(open));
  });
  rail.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  document.addEventListener("click", (e) => { if (rail.classList.contains("open") && !rail.contains(e.target) && e.target !== btn) close(); });

  document.addEventListener("content:ready", build);
  if (document.readyState !== "loading") build(); else document.addEventListener("DOMContentLoaded", build);
})();

/* Section numbers sized to their headings (POLISH v6 in main.css).
   Home: each section number runs from the cap top of the section title to the last baseline of its intro
   (title only on narrow screens, where the intro runs full width under it).
   Case studies and Lab pages: each chapter number runs from the cap top to the last baseline of the
   chapter title. Recomputed when fonts load, when content arrives and on resize. */
(function () {
  const ASC = .878, DESC = .21, CAP = .686;   // Archivo vertical metrics, in em
  let dA = 0;                                   // height of the digits above the baseline, in em
  function digits() {
    if (dA) return dA;
    try { const c = document.createElement("canvas").getContext("2d"); c.font = "800 1000px Archivo"; dA = c.measureText("0123456789").actualBoundingBoxAscent / 1000; } catch (e) { dA = 0; }
    if (!(dA > .6 && dA < .8)) dA = .7;
    return dA;
  }
  const box = (el) => { const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), lh = cs.lineHeight === "normal" ? fs * 1.2 : parseFloat(cs.lineHeight); return { fs, gap: (lh - (ASC + DESC) * fs) / 2 }; };
  const capTop = (el) => { const b = box(el); return el.getBoundingClientRect().top + b.gap + (ASC - CAP) * b.fs; };
  const lastBase = (el) => { const b = box(el); return el.getBoundingClientRect().bottom - b.gap - DESC * b.fs; };
  const lift = (fs) => fs * (.5 - (ASC + DESC) / 2 + ASC - digits());   // digit top below the top of a line-height:1 box

  function home(h, short) {
    const b = h.querySelector(".no b"), t = h.querySelector("h2"), p = h.querySelector("p");
    if (!b || !t) return;
    h.classList.toggle("no-short", !!short);   // number spans the title only, intro runs full width
    for (let k = 0; k < 4; k++) {
      const under = !p || !p.textContent.trim() || getComputedStyle(p).gridColumnStart === "1";
      const top = capTop(t), bot = under ? lastBase(t) : lastBase(p);
      const fs = Math.max(24, (bot - top) / digits());
      h.style.setProperty("--no-fs", fs.toFixed(1) + "px");
      h.style.setProperty("--no-y", (top - t.getBoundingClientRect().top - lift(fs)).toFixed(1) + "px");
      const w = Math.ceil(b.getBoundingClientRect().width), was = parseFloat(h.style.getPropertyValue("--no-w")) || 0;
      h.style.setProperty("--no-w", w + "px");
      if (Math.abs(w - was) < 2) break;
    }
    // a long intro in a narrow column would make the number too wide: fall back to the title only
    if (!short && parseFloat(h.style.getPropertyValue("--no-w")) > h.clientWidth * .3) home(h, true);
  }
  function chapter(ch) {
    const b = ch.querySelector(":scope > .lbl b"), body = ch.querySelector(".ch-body"), t = body && body.querySelector(":scope > h3");
    if (!b || !t) return;
    const side = getComputedStyle(ch).gridTemplateColumns.trim().split(/\s+/).length > 1;
    // beside the title: as tall as the whole title; stacked above it (phones): as tall as one title line
    const top = capTop(t), fs = Math.max(20, ((side ? lastBase(t) : top + CAP * box(t).fs) - top) / digits());
    ch.style.setProperty("--cn-fs", fs.toFixed(1) + "px");
    ch.style.setProperty("--cn-y", ((side ? top - body.getBoundingClientRect().top : 0) - lift(fs)).toFixed(1) + "px");
    ch.style.setProperty("--cn-b", (8 - fs * (1 - .5 + (ASC + DESC) / 2 - ASC)).toFixed(1) + "px");   // label sits 8px under the digits
  }
  function run() {
    const heads = [...document.querySelectorAll(".sec-head")];
    heads.forEach((h) => home(h, false));
    if (heads.some((h) => h.classList.contains("no-short"))) heads.forEach((h) => home(h, true));   // one style per page
    document.querySelectorAll(".chapter").forEach(chapter);
  }
  let t;
  const later = () => { clearTimeout(t); t = setTimeout(run, 60); };
  document.addEventListener("content:ready", later);
  addEventListener("resize", later);
  addEventListener("load", later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  later();
})();

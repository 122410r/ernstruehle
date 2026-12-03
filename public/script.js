/* ── Title sizing ── */
const heroTitle = document.querySelector("#hero-title");

function fitTitle() {
  if (!heroTitle) return;

  const lines = [];
  let cur = "";
  for (const node of heroTitle.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      cur += node.textContent;
    } else if (node.nodeName === "BR") {
      if (cur.trim()) lines.push(cur.trim());
      cur = "";
    }
  }
  if (cur.trim()) lines.push(cur.trim());
  if (!lines.length) return;

  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:absolute;top:-9999px;left:0;visibility:hidden;white-space:nowrap;" +
    "font:400 16px/1 Inter,Arial,Helvetica,sans-serif;letter-spacing:0.015em;text-transform:uppercase;";
  document.body.appendChild(probe);

  let maxW = 0;
  for (const line of lines) {
    probe.textContent = line;
    const w = probe.getBoundingClientRect().width;
    if (w > maxW) maxW = w;
  }
  document.body.removeChild(probe);

  if (!maxW) return;
  const heroEl = heroTitle.closest(".hero");
  const pad = heroEl ? parseFloat(getComputedStyle(heroEl).paddingLeft) : 14;
  const availW = window.innerWidth - 2 * pad;
  // Desktop: 15% kleiner (0.81 * 0.85); Mobil: bildfüllend über die volle Breite
  const fillRatio = window.innerWidth <= 560 ? 0.985 : 0.6885;
  heroTitle.style.fontSize = `${(availW / maxW) * 16 * fillRatio}px`;
}

/* ── CSS offset tracking ── */
const siteHeader = document.querySelector(".site-header");
const nav        = document.querySelector(".nav");

function setOffsets() {
  // immer die Höhe der großen Kopfzeile, damit der Claim beim Schrumpfen nicht wandert
  const hh = siteHeader ? headerHeight(false) : 0;
  const nh = nav        ? nav.getBoundingClientRect().height        : 0;
  document.documentElement.style.setProperty("--header-h", `${hh}px`);
  document.documentElement.style.setProperty("--nav-h",    `${nh}px`);
}

/* ── Accordion panels ──
   Jeder Button öffnet seine Liste direkt unter sich selbst. Die Buttons
   davor und danach bleiben an ihrem festen Platz stehen (nur ein Panel
   ist gleichzeitig offen; die Liste bekommt so viel Höhe, dass alle drei
   Buttons weiterhin auf dem Bildschirm sichtbar bleiben). */
const panelMap = {}; // panelId → { btn, panel }

/* Höhe der verkleinerten Kopfzeile vorab messen (unsichtbare Kopie ohne Animation),
   damit die Liste direkt in ihrer Endhöhe aufgeht – ohne Zwischenstopp */
function compactHeaderHeight() { return headerHeight(true); }

function headerHeight(compact) {
  if (!siteHeader) return 0;
  const clone = siteHeader.cloneNode(true);
  clone.classList.toggle("is-compact", compact);
  clone.classList.add("no-anim");
  clone.setAttribute("aria-hidden", "true");
  clone.style.cssText = "position:absolute;left:0;right:0;top:0;visibility:hidden;pointer-events:none;";
  document.body.appendChild(clone);
  const h = clone.getBoundingClientRect().height;
  clone.remove();
  return h;
}

const PLINTH = 2.2; // Impressum-Sockel ist 2,2-mal so hoch wie ein Button (siehe CSS)

function availableAccHeight(openBtn) {
  const headerH = siteHeader ? compactHeaderHeight() : 0;
  const btns    = [...document.querySelectorAll(".nav-btn")];
  const btnH    = btns.length ? btns[0].getBoundingClientRect().height : 0;
  // Zielhöhen rechnen (nicht messen), weil der Sockel gerade animieren kann
  const totalBtnH = btns.reduce((sum, b) =>
    sum + (b.id === "nav-impressum" && b !== openBtn ? btnH * PLINTH : btnH), 0);
  // Linie oben am Menü mitrechnen,
  // damit die Trennlinie zum Logo sichtbar bleibt
  const lw = nav ? parseFloat(getComputedStyle(nav).borderTopWidth) || 0 : 0;
  return Math.max(80, window.innerHeight - headerH - totalBtnH - lw);
}

function setupAccordion(btnId, panelId) {
  const btn   = document.getElementById(btnId);
  const panel = document.getElementById(panelId);
  if (!btn || !panel) return;

  panelMap[panelId] = { btn, panel };

  function open() {
    // Andere offene Panels zuerst schließen (immer nur eines offen)
    for (const id in panelMap) {
      if (id !== panelId) {
        panelMap[id].panel.classList.remove("is-open");
        panelMap[id].panel.style.maxHeight = "";
        panelMap[id].btn.setAttribute("aria-expanded", "false");
      }
    }
    siteHeader && siteHeader.classList.add("is-compact");
    panel.style.maxHeight = `${availableAccHeight(btn)}px`;
    panel.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
  }

  function close() {
    panel.classList.remove("is-open");
    panel.style.maxHeight = "";
    btn.setAttribute("aria-expanded", "false");
    siteHeader && siteHeader.classList.remove("is-compact");
  }

  btn.addEventListener("click", () =>
    panel.classList.contains("is-open") ? close() : open()
  );
}

/* ── Init ── */
setOffsets();
fitTitle();

window.addEventListener("load", () => { setOffsets(); fitTitle(); });
window.addEventListener("resize", () => {
  setOffsets();
  fitTitle();
  // Offenes Panel bei Größenänderung neu vermessen, damit alle Buttons sichtbar bleiben
  for (const id in panelMap) {
    const { panel, btn } = panelMap[id];
    if (panel.classList.contains("is-open")) {
      panel.style.maxHeight = `${availableAccHeight(btn)}px`;
    }
  }
});

if ("ResizeObserver" in window) {
  if (siteHeader) new ResizeObserver(setOffsets).observe(siteHeader);
  if (nav)        new ResizeObserver(setOffsets).observe(nav);
  if (heroTitle)  new ResizeObserver(fitTitle).observe(heroTitle);
}

setupAccordion("nav-leistungen", "panel-leistungen");
setupAccordion("nav-ueber-uns",  "panel-ueber-uns");
setupAccordion("nav-impressum",  "panel-impressum");

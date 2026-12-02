/* Pin sylvestre 06 — interactions du site */
(function () {
  "use strict";

  const BOUNDS = [[43.440556944919734, 6.603523534865322], [44.37984735527141, 7.753425608799349]];
  const CENTER = [43.93, 7.14];
  const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
  const ESRI_ATTR = "Fond : Esri, Maxar, Earthstar Geographics";
  const C = { pine: "#0F8060", needle: "#C27A12", bark: "#9A2E1A", ink: "#17241D", ink2: "#4A5A51", line: "#CBD3CB" };
  const fmt = (n, d = 0) => n == null || isNaN(n) ? "–" : Number(n).toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: d });
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  function baseMap(id, opts = {}) {
    const m = L.map(id, Object.assign({ zoomControl: true, scrollWheelZoom: false, minZoom: 8, maxZoom: 15, zoomSnap: 0.25, attributionControl: true }, opts));
    L.tileLayer(ESRI, { attribution: ESRI_ATTR, maxZoom: 18 }).addTo(m);
    m.fitBounds(BOUNDS, { padding: [10, 10] });
    return m;
  }
  function limite(m, color = "#ffffff") {
    if (window.LIMITE) L.geoJSON(window.LIMITE, { style: { color, weight: 2, fill: false, opacity: .8 }, interactive: false }).addTo(m);
  }
  function overlay(m, file, opacity = 1, pane) {
    return L.imageOverlay("data/" + file, BOUNDS, { opacity, className: "ovl", pane: pane || "overlayPane", interactive: false }).addTo(m);
  }

  /* ---------------- navigation active ---------------- */
  const sections = $$("section[id]");
  const navLinks = $$("#nav a");
  const prog = $("#progress");
  function onScroll() {
    const y = window.scrollY + 120;
    let cur = sections[0].id;
    sections.forEach(s => { if (s.offsetTop <= y) cur = s.id; });
    navLinks.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + cur));
    const h = document.documentElement.scrollHeight - innerHeight;
    prog.style.width = (h > 0 ? window.scrollY / h * 100 : 0) + "%";
    const i = sections.findIndex(s => s.id === cur);
    $("#presentPos").textContent = (i + 1) + " / " + sections.length;
  }
  addEventListener("scroll", onScroll, { passive: true });

  /* ---------------- mode présentation ---------------- */
  function curIndex() {
    const y = window.scrollY + 140;
    let i = 0; sections.forEach((s, k) => { if (s.offsetTop <= y) i = k; });
    return i;
  }
  function go(d) {
    const i = Math.max(0, Math.min(sections.length - 1, curIndex() + d));
    window.scrollTo({ top: sections[i].offsetTop - (i === 0 ? 0 : 58), behavior: "smooth" });
  }
  function setPresent(on) {
    document.body.classList.toggle("present", on);
    document.documentElement.classList.toggle("present", on);
    $("#btnPresent").textContent = on ? "Quitter la présentation" : "Mode présentation";
    if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setTimeout(() => maps.forEach(m => m.invalidateSize()), 300);
  }
  $("#btnPresent").addEventListener("click", () => setPresent(!document.body.classList.contains("present")));
  $("#pPrev").addEventListener("click", () => go(-1));
  $("#pNext").addEventListener("click", () => go(1));
  $("#pExit").addEventListener("click", () => setPresent(false));
  addEventListener("keydown", e => {
    if (!document.body.classList.contains("present")) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (["ArrowRight", "PageDown", "ArrowDown", " "].includes(e.key)) { e.preventDefault(); go(1); }
    if (["ArrowLeft", "PageUp", "ArrowUp"].includes(e.key)) { e.preventDefault(); go(-1); }
    if (e.key === "Escape") setPresent(false);
  });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && document.body.classList.contains("present")) { /* reste en mode présentation sans plein écran */ } });

  const maps = [];

  /* ---------------- héros : fondu aujourd'hui → 2050 ---------------- */
  (function hero() {
    const m = baseMap("heroMap", { zoomControl: false, dragging: true, attributionControl: true });
    maps.push(m);
    limite(m);
    const a = overlay(m, "p_actuel.png", 1), b = overlay(m, "p_ssp245.png", 0), c = overlay(m, "p_ssp585.png", 0);
    const lab = $("#heroLabel");
    function upd(v) {
      const t = v / 100;
      let oa, ob, oc;
      if (t <= .5) { oa = 1 - 2 * t; ob = 2 * t; oc = 0; } else { oa = 0; ob = 2 - 2 * t; oc = 2 * t - 1; }
      a.setOpacity(oa); b.setOpacity(ob); c.setOpacity(oc);
      lab.textContent = t < .2 ? "Aujourd'hui" : t < .4 ? "Vers 2050…" : t < .62 ? "2050, scénario modéré" : t < .8 ? "Vers le scénario pessimiste…" : "2050, scénario pessimiste";
    }
    const r = $("#heroRange");
    r.addEventListener("input", () => upd(+r.value));
    upd(0);
    // petite animation d'accueil, une seule fois, si l'utilisateur ne l'a pas touché
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      let v = 0, touched = false;
      r.addEventListener("pointerdown", () => touched = true);
      setTimeout(function step() {
        if (touched) return;
        v += 1.2; r.value = Math.min(v, 100); upd(+r.value);
        if (v < 100) requestAnimationFrame(step);
      }, 1600);
    }
  })();

  /* ---------------- étapes de la méthode ---------------- */
  (function steps() {
    const btns = $$("#stepList button"), panes = $$("#stepBody .step-pane");
    let cur = 0;
    function show(i) {
      cur = Math.max(0, Math.min(panes.length - 1, i));
      btns.forEach((b, k) => { b.classList.toggle("on", k === cur); b.classList.toggle("done", k < cur); });
      panes.forEach((p, k) => p.classList.toggle("on", k === cur));
      $("#stepPrev").disabled = cur === 0;
      $("#stepNext").textContent = cur === panes.length - 1 ? "Voir les résultats" : "Étape suivante";
      if (cur === 5) aucChart();
    }
    btns.forEach((b, k) => b.addEventListener("click", () => show(k)));
    $("#stepPrev").addEventListener("click", () => show(cur - 1));
    $("#stepNext").addEventListener("click", () => {
      if (cur === panes.length - 1) { location.hash = "#comment"; return; }
      show(cur + 1);
      const top = $("#methode").offsetTop + 100;
      if (window.scrollY > top + 200) window.scrollTo({ top, behavior: "smooth" });
    });
    show(0);
  })();

  /* ---------------- simulateur de maille ---------------- */
  (function cellsim() {
    const g = $("#cellGrid");
    let brush = 1;
    const cells = [];
    for (let i = 0; i < 81; i++) {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.v = "0"; b.setAttribute("aria-label", "Carré " + (i + 1));
      b.addEventListener("pointerdown", e => { e.preventDefault(); paint(b); painting = true; });
      b.addEventListener("pointerenter", () => { if (painting) paint(b); });
      b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); paint(b); } });
      g.appendChild(b); cells.push(b);
    }
    let painting = false;
    addEventListener("pointerup", () => painting = false);
    function paint(b) { b.dataset.v = b.dataset.v == brush ? "0" : String(brush); calc(); }
    $$("#pickV button").forEach(p => p.addEventListener("click", () => {
      brush = +p.dataset.v; $$("#pickV button").forEach(x => x.classList.toggle("on", x === p));
    }));
    function calc() {
      const n = [0, 0, 0, 0]; cells.forEach(c => n[+c.dataset.v]++);
      const pin = n[1] + n[2] + n[3];
      const pPin = pin / 81 * 100;
      const pBr = pin ? n[3] / pin * 100 : 0;
      const pDep = (n[1] + n[2]) ? n[2] / (n[1] + n[2]) * 100 : 0;
      $("#gPin").style.width = pPin + "%"; $("#tPin").textContent = Math.round(pPin) + " %";
      $("#gDep").style.width = pDep + "%"; $("#tDep").textContent = Math.round(pDep) + " %";
      $("#gBr").style.width = pBr + "%"; $("#tBr").textContent = Math.round(pBr) + " %";
      const v = $("#verdict"), w = $("#verdictWhy");
      if (pPin < 50) { v.textContent = "Pas étudiée"; v.style.color = C.ink2; w.textContent = "Moins de 50 % de pin : ce n'est pas une pinède."; }
      else if (pBr >= 50) { v.textContent = "Brûlée, retirée"; v.style.color = "#5d5d5d"; w.textContent = "Au moins 50 % des pins sont dans un incendie EFFIS : ce n'est pas du dépérissement."; }
      else if (pDep >= 30) { v.textContent = "Touchée"; v.style.color = C.bark; w.textContent = "Au moins 30 % des pins dépérissent."; }
      else { v.textContent = "Saine"; v.style.color = C.pine; w.textContent = "Moins de 30 % des pins dépérissent."; }
    }
    function preset(k) {
      const rnd = mulberry(k.length * 7 + 3);
      cells.forEach((c, i) => {
        const x = i % 9, y = Math.floor(i / 9), r = rnd();
        let v = 1;
        if (k === "sain") v = r < .08 ? 2 : (x + y < 2 ? 0 : 1);
        if (k === "touche") v = (x > 4 && y < 6 && r < .85) ? 2 : (r < .12 ? 0 : 1);
        if (k === "brule") v = (y > 2 && r < .9) ? 3 : (r < .3 ? 2 : 1);
        if (k === "peu") v = (x < 4 && r < .9) ? 1 : (x < 5 && r < .4 ? 2 : 0);
        c.dataset.v = String(v);
      });
      calc();
    }
    function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    $$("[data-preset]").forEach(b => b.addEventListener("click", () => preset(b.dataset.preset)));
    preset("touche");
  })();

  /* ---------------- Chart.js : réglages communs ---------------- */
  Chart.defaults.font.family = "Plex, system-ui, sans-serif";
  Chart.defaults.font.size = 13;
  Chart.defaults.color = C.ink2;
  Chart.defaults.plugins.tooltip.backgroundColor = "#17241D";
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.plugins.legend.labels.boxWidth = 12;
  Chart.defaults.plugins.legend.labels.boxHeight = 12;
  Chart.defaults.plugins.legend.labels.useBorderRadius = true;
  Chart.defaults.plugins.legend.labels.borderRadius = 3;
  const grid = { color: "rgba(23,36,29,.08)" };

  function lazyChart(id, make) {
    const el = document.getElementById(id); if (!el) return; let done = false;
    const io = new IntersectionObserver(es => { if (!done && es[0].isIntersecting) { done = true; make(el); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(el);
  }

  // AUC
  let aucDone = false;
  function aucChart() {
    if (aucDone) return; aucDone = true;
    new Chart($("#chAuc"), {
      type: "bar",
      data: { labels: ["Test 1", "Test 2", "Test 3", "Test 4", "Test 5", "Moyenne"],
        datasets: [
          { label: "Forêt aléatoire", data: [0.747, 0.689, 0.721, 0.718, 0.698, 0.715], backgroundColor: C.pine, borderRadius: 4, borderSkipped: "start" },
          { label: "Régression logistique", data: [0.698, 0.547, 0.486, 0.686, 0.716, 0.627], backgroundColor: "#A9B6AC", borderRadius: 4, borderSkipped: "start" }] },
      options: { maintainAspectRatio: false, scales: { y: { min: 0.4, max: 0.8, grid, ticks: { callback: v => v.toFixed(1).replace(".", ",") } }, x: { grid: { display: false } } },
        plugins: { tooltip: { callbacks: { label: c => c.dataset.label + " : " + c.raw.toFixed(2).replace(".", ",") } },
          legend: { position: "top", align: "start" } } },
      plugins: [hline(0.5, "hasard")]
    });
  }
  function hline(v, txt) {
    return { id: "h" + v, afterDraw(ch) {
      const y = ch.scales.y.getPixelForValue(v); if (y < ch.chartArea.top || y > ch.chartArea.bottom) return;
      const x = ch.ctx; x.save(); x.strokeStyle = C.bark; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(ch.chartArea.left, y); x.lineTo(ch.chartArea.right, y); x.stroke();
      x.fillStyle = C.bark; x.font = "12px Plex, sans-serif"; x.fillText(txt, ch.chartArea.right - 44, y - 5); x.restore(); } };
  }

  // Importance
  const IMP = [
    ["Contraste des pluies", 0.1809, "c"], ["Argile du sol", 0.0606, "s"], ["Pluie de l'été", 0.0525, "c"], ["Chaleur de l'été", 0.0431, "c"],
    ["Pluie de l'année", 0.0429, "c"], ["Limon du sol", 0.0373, "s"], ["Versant nord ou sud", 0.0334, "r"], ["Pente", 0.0219, "r"],
    ["Cailloux du sol", 0.0117, "s"], ["Réserve en eau du sol", 0.0078, "s"], ["Zones où l'eau s'accumule", 0.0063, "r"]];
  const FAMC = { c: C.needle, s: C.bark, r: C.pine };
  const FAMN = { c: "Climat", s: "Sol", r: "Relief" };
  lazyChart("chImp", el => {
    const tot = IMP.reduce((a, b) => a + b[1], 0);
    const fam = ["c", "s", "r"].map(f => IMP.filter(x => x[2] === f).reduce((a, b) => a + b[1], 0) / tot * 100);
    const ch = new Chart(el, {
      type: "bar",
      data: { labels: ["Climat", "Sol", "Relief"], datasets: [{ data: fam, backgroundColor: [C.needle, C.bark, C.pine], borderRadius: 4, borderSkipped: "start", barThickness: 34 }] },
      options: { indexAxis: "y", maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => fmt(c.raw) + " % de l'importance totale" } } },
        scales: { x: { grid, ticks: { callback: v => v + " %" } }, y: { grid: { display: false }, ticks: { font: { size: 14, weight: 600 }, color: C.ink } } } },
      plugins: [valueLabels(v => fmt(v) + " %")]
    });
    $$("#impSeg button").forEach(b => b.addEventListener("click", () => {
      $$("#impSeg button").forEach(x => x.classList.toggle("on", x === b));
      if (b.dataset.m === "fam") {
        ch.data.labels = ["Climat", "Sol", "Relief"]; ch.data.datasets[0].data = fam; ch.data.datasets[0].backgroundColor = [C.needle, C.bark, C.pine]; ch.data.datasets[0].barThickness = 34;
        ch.options.plugins.tooltip.callbacks.label = c => fmt(c.raw) + " % de l'importance totale";
      } else {
        ch.data.labels = IMP.map(x => x[0] + " (" + FAMN[x[2]].toLowerCase() + ")"); ch.data.datasets[0].data = IMP.map(x => x[1] / tot * 100);
        ch.data.datasets[0].backgroundColor = IMP.map(x => FAMC[x[2]]); ch.data.datasets[0].barThickness = 16;
        ch.options.plugins.tooltip.callbacks.label = c => fmt(c.raw, 1) + " % de l'importance totale";
      }
      ch.update();
    }));
  });
  function valueLabels(f) {
    return { id: "vl", afterDatasetsDraw(ch) {
      const x = ch.ctx; x.save(); x.font = "600 13px Plex, sans-serif"; x.fillStyle = C.ink; x.textBaseline = "middle";
      ch.getDatasetMeta(0).data.forEach((bar, i) => { if (ch.data.datasets[0].barThickness > 20) x.fillText(f(ch.data.datasets[0].data[i]), bar.x + 8, bar.y); });
      x.restore(); } };
  }

  // Exemple SHAP (illustratif)
  (function bill() {
    const base = 0.23, parts = [["Été chaud (18,5 °C)", 0.14], ["Sol argileux (31 %)", 0.07], ["Pente forte (35°)", 0.03], ["Pluies très saisonnières", -0.05], ["Autres facteurs", 0.01]];
    const total = base + parts.reduce((a, b) => a + b[1], 0);
    let h = `<div class="line"><span>Risque moyen de toutes les mailles</span><span class="v">${fmt(base, 2)}</span><span></span></div>`;
    parts.forEach(([n, v]) => {
      h += `<div class="line"><span>${n}</span><span class="v" style="color:${v > 0 ? C.bark : C.pine}">${v > 0 ? "+" : "−"} ${fmt(Math.abs(v), 2)}</span><span><i class="b" style="display:block;width:${Math.abs(v) * 600}px;max-width:100%;background:${v > 0 ? C.bark : C.pine};${v < 0 ? "margin-left:auto" : ""}"></i></span></div>`;
    });
    h += `<div class="line total"><span>Risque de cette maille</span><span class="v">${fmt(total, 2)}</span><span></span></div>`;
    $("#bill").innerHTML = h;
  })();

  // SHAP 2050
  lazyChart("chShap50", el => {
    const d = [["Chaleur de l'été", 0.1662], ["Pluie de l'année", 0.0280], ["Pluie de l'été", 0.0254], ["Limon du sol", 0.0121], ["Argile du sol", 0.0080], ["Versant nord ou sud", 0.0067], ["Pente", 0.0059], ["Cailloux du sol", 0.0030], ["Zones où l'eau s'accumule", 0.0020], ["Réserve en eau du sol", 0.0004], ["Contraste des pluies", -0.0079]];
    new Chart(el, {
      type: "bar",
      data: { labels: d.map(x => x[0]), datasets: [{ data: d.map(x => x[1]), backgroundColor: d.map(x => x[1] >= 0 ? C.bark : C.pine), borderRadius: 4, borderSkipped: "start", barThickness: 16 }] },
      options: { indexAxis: "y", maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => (c.raw >= 0 ? "fait monter le risque de +" : "fait baisser le risque de ") + fmt(c.raw, 3) } } },
        scales: { x: { grid, title: { display: true, text: "Part de la hausse du risque entre aujourd'hui et 2050" }, ticks: { callback: v => fmt(v, 2) } }, y: { grid: { display: false }, ticks: { color: C.ink } } } }
    });
  });

  // Surfaces par niveau de risque
  lazyChart("chRisk", el => {
    const lbl = ["Aujourd'hui", "2050 modéré", "2050 pessimiste"];
    const ds = [["Faible", [32997, 9489, 4284], "#FFF3B0"], ["Modéré", [9002, 27502, 26689], "#F6B04A"], ["Fort", [4463, 11683, 18529], "#D8452B"], ["Très fort", [3710, 1498, 669], "#7A0F1E"]];
    new Chart(el, {
      type: "bar",
      data: { labels: lbl, datasets: ds.map(([n, v, c]) => ({ label: n, data: v, backgroundColor: c, borderColor: "#17241D", borderWidth: { top: 2 }, borderSkipped: false })) },
      options: { maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false }, ticks: { color: "#E9EEE8" } }, y: { stacked: true, grid: { color: "rgba(255,255,255,.1)" }, ticks: { color: "#B9C7BD", callback: v => fmt(v / 1000) + " 000 ha" } } },
        plugins: { legend: { position: "top", align: "start", labels: { color: "#E9EEE8" } }, tooltip: { callbacks: { label: c => c.dataset.label + " : " + fmt(c.raw) + " ha" } } } }
    });
  });

  // Volumes par commune
  const COM = (window.COMMUNES ? window.COMMUNES.features.map(f => f.properties) : []);
  lazyChart("chVol", el => {
    let sc = "585";
    function data() {
      const k = "vm_" + sc;
      const top = COM.filter(p => p[k] != null).sort((a, b) => b[k] - a[k]).slice(0, 12);
      return { labels: top.map(p => p.nom), dep: top.map(p => (p.vol_dep || 0) / 1000), men: top.map(p => p[k] / 1000) };
    }
    let d = data();
    const ch = new Chart(el, {
      type: "bar",
      data: { labels: d.labels, datasets: [
        { label: "Déjà touché", data: d.dep, backgroundColor: C.bark, borderRadius: 3, borderSkipped: false },
        { label: "Sain, mais menacé en 2050", data: d.men, backgroundColor: C.needle, borderRadius: 3, borderSkipped: false }] },
      options: { indexAxis: "y", maintainAspectRatio: false, datasets: { bar: { barThickness: 14 } },
        scales: { x: { stacked: true, grid, title: { display: true, text: "milliers de m³" }, ticks: { callback: v => fmt(v) } }, y: { stacked: true, grid: { display: false }, ticks: { color: C.ink } } },
        plugins: { legend: { position: "top", align: "start" }, tooltip: { callbacks: { label: c => c.dataset.label + " : " + fmt(c.raw * 1000) + " m³" } } } }
    });
    $$("#volSeg button").forEach(b => b.addEventListener("click", () => {
      $$("#volSeg button").forEach(x => x.classList.toggle("on", x === b)); sc = b.dataset.s; d = data();
      ch.data.labels = d.labels; ch.data.datasets[0].data = d.dep; ch.data.datasets[1].data = d.men; ch.update();
    }));
  });

  /* ---------------- courbes (onglets) ---------------- */
  (function curves() {
    const tabs = $$("#curveTabs button"), panes = $$(".curve-pane");
    tabs.forEach((t, k) => t.addEventListener("click", () => {
      tabs.forEach(x => x.classList.toggle("on", x === t)); panes.forEach((p, j) => p.classList.toggle("on", j === k));
    }));
  })();

  /* ---------------- carte observée ---------------- */
  function lazyMap(id, make) {
    const el = document.getElementById(id); if (!el) return; let done = false;
    const io = new IntersectionObserver(es => { if (!done && es[0].isIntersecting) { done = true; make(); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(el);
  }
  lazyMap("mapObs", () => {
    const m = baseMap("mapObs"); maps.push(m);
    overlay(m, "observe.png", 1);
    limite(m);
    if (window.COMMUNES) L.geoJSON(window.COMMUNES, {
      style: { color: "#ffffff", weight: .6, opacity: .45, fillOpacity: 0 },
      onEachFeature: (f, l) => {
        const p = f.properties;
        l.bindTooltip(`<b>${p.nom}</b>` + (p.pin ? `<br>Pinède : ${fmt(p.pin)} ha<br>Dépérissant : ${fmt(p.dep)} ha (${fmt(p.dep / p.pin * 100)} %)` : "<br>Pas de pinède étudiée"), { sticky: true, className: "ctt" });
        l.on("mouseover", () => l.setStyle({ weight: 2.5, opacity: 1 })); l.on("mouseout", () => l.setStyle({ weight: .6, opacity: .45 }));
      }
    }).addTo(m);
  });

  /* ---------------- carte à rideau (swipe) ---------------- */
  lazyMap("mapSwipe", () => {
    const m = baseMap("mapSwipe"); maps.push(m);
    m.createPane("left"); m.createPane("right");
    m.getPane("left").style.zIndex = 410; m.getPane("right").style.zIndex = 400;
    let sc = "585", view = "p";
    let left = overlay(m, "p_actuel.png", 1, "left");
    let right = overlay(m, "p_ssp585.png", 1, "right");
    limite(m);
    const el = $("#mapSwipe");
    const handle = document.createElement("div"); handle.className = "swipe-handle"; handle.innerHTML = "<span aria-hidden=\"true\">⇆</span>";
    const ll = document.createElement("div"); ll.className = "swipe-lbl l";
    const lr = document.createElement("div"); lr.className = "swipe-lbl r";
    el.append(handle, ll, lr);
    let ratio = .5, drag = false;
    function clip() {
      const w = el.clientWidth, x = w * ratio;
      handle.style.left = x + "px";
      const nw = m.containerPointToLayerPoint([0, 0]), se = m.containerPointToLayerPoint(m.getSize());
      const cx = nw.x + x;
      m.getPane("left").style.clip = `rect(${nw.y}px, ${cx}px, ${se.y}px, ${nw.x}px)`;
      m.getPane("right").style.clip = view === "d" ? "" : `rect(${nw.y}px, ${se.x}px, ${se.y}px, ${cx}px)`;
    }
    function labels() {
      const s = sc === "585" ? "pessimiste" : "modéré";
      if (view === "p") { ll.textContent = "Aujourd'hui"; lr.textContent = "2050 " + s; ll.style.display = ""; }
      else { lr.textContent = "Évolution du risque d'ici 2050 (" + s + ")"; ll.style.display = "none"; }
      handle.style.display = view === "p" ? "" : "none";
      const lg = $("#swipeLegend");
      lg.innerHTML = view === "p"
        ? `<span>Probabilité de dépérir : faible</span><span class="ramp" style="background:linear-gradient(90deg,#ffffcc,#fed976,#fd8d3c,#e31a1c,#800026)"></span><span>forte</span><span style="margin-left:14px">Déplacez la souris sur la carte (ou tirez la poignée) pour comparer.</span>`
        : `<span>Le risque baisse</span><span class="ramp" style="background:linear-gradient(90deg,#2166ac,#92c5de,#f7f7f7,#f4a582,#b2182b,#67001f)"></span><span>le risque augmente</span>`;
    }
    function setLayers() {
      m.removeLayer(left); m.removeLayer(right);
      if (view === "p") { left = overlay(m, "p_actuel.png", 1, "left"); right = overlay(m, "p_ssp" + sc + ".png", 1, "right"); }
      else { left = overlay(m, "p_actuel.png", 0, "left"); right = overlay(m, "delta_ssp" + sc + ".png", 1, "right"); }
      labels(); clip();
    }
    function pos(e) { const r = el.getBoundingClientRect(); ratio = Math.max(0.02, Math.min(0.98, ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width)); clip(); }
    const knob = handle.querySelector("span");
    knob.addEventListener("pointerdown", e => { drag = true; m.dragging.disable(); knob.setPointerCapture(e.pointerId); e.stopPropagation(); });
    knob.addEventListener("pointermove", e => { if (drag) pos(e); });
    knob.addEventListener("pointerup", () => { drag = false; m.dragging.enable(); });
    // à la souris : la ligne suit le curseur (sauf pendant un déplacement de la carte)
    const fine = matchMedia("(pointer:fine)").matches;
    el.addEventListener("mousemove", e => { if (fine && view === "p" && e.buttons === 0) pos(e); });
    m.on("move zoom resize viewreset zoomend moveend", clip);
    $$("#scSeg button").forEach(b => b.addEventListener("click", () => { $$("#scSeg button").forEach(x => x.classList.toggle("on", x === b)); sc = b.dataset.s; setLayers(); }));
    $$("#viewSeg button").forEach(b => b.addEventListener("click", () => { $$("#viewSeg button").forEach(x => x.classList.toggle("on", x === b)); view = b.dataset.v; setLayers(); }));
    labels(); setTimeout(clip, 50);
    // première fois : la poignée fait un petit aller-retour pour montrer qu'elle bouge
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      let t0 = null;
      (function anim(t) { if (!t0) t0 = t; const k = (t - t0) / 1600; if (k > 1 || drag) { ratio = .5; clip(); return; } ratio = .5 + .22 * Math.sin(k * Math.PI * 2); clip(); requestAnimationFrame(anim); })(performance.now());
    }
  });

  /* ---------------- carte de décision ---------------- */
  const PRIO = { r: ["#B4261A", "Anticiper le renouvellement"], o: ["#E08A12", "Adapter la gestion"], g: ["#3F8F3A", "Surveiller"] };
  const SEQ = ["#FFF1C1", "#F9C46B", "#EB8B3A", "#C8452A", "#7E1D16"];
  const IND = {
    prio: { lab: "Priorité" },
    part: { lab: "Part de la pinède en risque fort en 2050 (%)", k: "part", br: [20, 40, 60, 80], u: " %" },
    vm: { lab: "Bois sain menacé en 2050 (m³)", k: "vm_585", br: [5000, 15000, 30000, 50000], u: " m³" },
    dep: { lab: "Pins dépérissants observés (ha)", k: "dep", br: [10, 30, 80, 200], u: " ha" }
  };
  function seqColor(v, br) { let i = 0; while (i < br.length && v >= br[i]) i++; return SEQ[i]; }
  let decMap, decLayer, decSel = null;
  lazyMap("mapDec", () => {
    const m = baseMap("mapDec"); decMap = m; maps.push(m);
    limite(m);
    const info = L.control({ position: "bottomright" });
    info.onAdd = () => { const d = L.DomUtil.create("div", "map-info"); d.id = "decInfo"; d.innerHTML = '<div class="empty">Survolez une commune pour voir sa fiche.</div>'; L.DomEvent.disableClickPropagation(d); return d; };
    info.addTo(m);
    let ind = "prio";
    function style(f) {
      const p = f.properties;
      if (!p.prio) return { color: "#fff", weight: .5, opacity: .35, fillOpacity: 0 };
      let c;
      if (ind === "prio") c = PRIO[p.prio][0];
      else { const I = IND[ind]; c = seqColor(p[I.k] || 0, I.br); }
      return { color: "#fff", weight: .8, opacity: .8, fillColor: c, fillOpacity: .72 };
    }
    decLayer = L.geoJSON(window.COMMUNES, {
      style,
      onEachFeature: (f, l) => {
        l.on("mouseover", () => { l.setStyle({ weight: 3, color: "#17241D" }); l.bringToFront(); showInfo(f.properties); });
        l.on("mouseout", () => { decLayer.resetStyle(l); if (decSel) showInfo(decSel); });
        l.on("click", () => { decSel = f.properties; showInfo(decSel); highlightRow(f.properties.code); });
      }
    }).addTo(m);
    let sect = null;
    $("#chkSect").addEventListener("change", e => {
      if (e.target.checked) {
        sect = L.geoJSON(window.SECTEURS, { style: f => ({ color: "#17241D", weight: .6, fillColor: PRIO[{ "🔴": "r", "🟠": "o", "🟢": "g" }[f.properties.prio[0]] || "g"][0], fillOpacity: .55 }),
          onEachFeature: (f, l) => l.bindTooltip(`<b>Carré de 5 km</b><br>Pinède : ${fmt(f.properties.pin)} ha<br>Risque fort 2050 : ${fmt(f.properties.part)} %<br>Facteurs : ${f.properties.fact}`, { sticky: true, className: "ctt" }) }).addTo(m);
      } else if (sect) { m.removeLayer(sect); sect = null; }
    });
    function legend() {
      const lg = $("#decLegend");
      if (ind === "prio") lg.innerHTML = Object.values(PRIO).map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join("") + `<span><i style="background:transparent;border:1px solid #999"></i>Pas de pinède étudiée</span>`;
      else { const I = IND[ind]; const b = I.br; lg.innerHTML = `<span>${I.lab} :</span>` + SEQ.map((c, i) => `<span><i style="background:${c}"></i>${i === 0 ? "moins de " + fmt(b[0]) : i === SEQ.length - 1 ? fmt(b[b.length - 1]) + " et plus" : fmt(b[i - 1]) + " à " + fmt(b[i])}</span>`).join(""); }
    }
    $$("#indSeg button").forEach(b => b.addEventListener("click", () => { $$("#indSeg button").forEach(x => x.classList.toggle("on", x === b)); ind = b.dataset.i; decLayer.setStyle(style); legend(); }));
    legend();
  });
  function showInfo(p) {
    const d = document.getElementById("decInfo"); if (!d) return;
    if (!p.prio) { d.innerHTML = `<h4>${p.nom}</h4><div class="empty">Pas de pinède de pin sylvestre étudiée dans cette commune.</div>`; return; }
    const note = p.pin < 50 ? `<div class="small" style="margin:4px 0 6px">Petite pinède (moins de 50 ha)${p.dep >= 0.9 * p.pin ? ", déjà presque entièrement touchée" : ""} : à confirmer sur le terrain.</div>` : "";
    d.innerHTML = `<h4>${p.nom}</h4><div class="prio ${p.prio}" style="margin-bottom:6px"><i></i>${PRIO[p.prio][1]}</div>${note}
      <div class="row"><span>Pinède</span><b>${fmt(p.pin)} ha</b></div>
      <div class="row"><span>Dépérissant observé</span><b>${fmt(p.dep)} ha</b></div>
      <div class="row"><span>Risque fort aujourd'hui</span><b>${fmt(p.fort_now)} ha</b></div>
      <div class="row"><span>Risque fort 2050 (modéré / pessimiste)</span><b>${fmt(p.fort_245)} / ${fmt(p.fort_585)} ha</b></div>
      <div class="row"><span>Part en risque fort 2050</span><b>${fmt(p.part)} %</b></div>
      <div class="row"><span>Bois sur pied</span><b>${fmt(p.vol)} m³</b></div>
      <div class="row"><span>Bois déjà touché</span><b>${fmt(p.vol_dep)} m³</b></div>
      <div class="row"><span>Bois sain menacé 2050</span><b>${fmt(p.vm_245)} / ${fmt(p.vm_585)} m³</b></div>`;
  }

  /* ---------------- tableau des communes ---------------- */
  (function table() {
    const rows = COM.filter(p => p.prio);
    const tb = $("#tblComm tbody");
    let key = "sm_585", asc = false, q = "";
    const order = { r: 0, o: 1, g: 2 };
    function render() {
      const list = rows.filter(p => p.nom.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q))
        .sort((a, b) => { let x = a[key], y = b[key]; if (key === "prio") { x = order[x]; y = order[y]; } if (key === "nom") return asc ? x.localeCompare(y, "fr") : y.localeCompare(x, "fr"); x = x ?? -1; y = y ?? -1; return asc ? x - y : y - x; });
      tb.innerHTML = list.map(p => `<tr data-code="${p.code}"><td>${p.nom}${p.pin < 50 ? ' <span class="tiny" title="Moins de 50 ha de pinède : résultat à confirmer sur le terrain">petite pinède</span>' : ""}</td><td><span class="prio ${p.prio}"><i></i>${PRIO[p.prio][1]}</span></td><td>${fmt(p.pin)}</td><td>${fmt(p.dep)}</td><td>${fmt(p.part)}</td><td>${fmt(p.sm_585)}</td><td>${fmt(p.vm_585)}</td></tr>`).join("");
      $$("#tblComm th").forEach(th => { th.textContent = th.textContent.replace(/ [▲▼]$/, ""); if (th.dataset.k === key) th.textContent += asc ? " ▲" : " ▼"; });
    }
    $$("#tblComm th").forEach(th => th.addEventListener("click", () => { if (key === th.dataset.k) asc = !asc; else { key = th.dataset.k; asc = key === "nom" || key === "prio"; } render(); }));
    $("#search").addEventListener("input", e => { q = e.target.value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim(); render(); });
    tb.addEventListener("click", e => {
      const tr = e.target.closest("tr"); if (!tr || !decLayer) return;
      decLayer.eachLayer(l => { if (l.feature.properties.code === tr.dataset.code) { decMap.fitBounds(l.getBounds(), { maxZoom: 12, padding: [40, 40] }); decSel = l.feature.properties; showInfo(decSel); l.setStyle({ weight: 4, color: "#17241D" }); setTimeout(() => decLayer.resetStyle(l), 1800); } });
      highlightRow(tr.dataset.code);
      document.getElementById("mapDec").scrollIntoView({ behavior: "smooth", block: "center" });
    });
    render();
  })();
  function highlightRow(code) { $$("#tblComm tr").forEach(r => r.classList.toggle("sel", r.dataset.code === code)); }

  onScroll();
})();

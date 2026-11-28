// Site search for the static pages: a button in the header and a palette that
// opens with Ctrl+K, Cmd+K or "/". It reads assets/search-index.json (built by
// scripts/build-pages.mjs) and only ever navigates to pages built from that
// index: an id is used in a URL only if it matches the id pattern and exists
// in the index, so nothing typed in the box can become a link, markup or code.
// Results are drawn with textContent; nothing goes through innerHTML.
//
// "CISM vs CISSP" opens the comparison article when one exists, and otherwise
// both certifications side by side in the interactive roadmap.

(() => {
  const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
  const MAX_Q = 80;
  const base = new URL("../../", document.currentScript?.src || location.href);
  let index = null, loading = null, dialog, input, list, results = [], active = 0;

  const norm = s => String(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9+#.]+/g, " ").trim();

  function load() {
    if (index) return Promise.resolve(index);
    if (!loading) loading = fetch(new URL("assets/search-index.json", base), { credentials: "omit" })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(raw => {
        const certs = (Array.isArray(raw.certs) ? raw.certs : [])
          .filter(c => c && ID.test(c.id))
          .map(c => ({ id: c.id, acronym: String(c.a || ""), name: String(c.n || ""), vendor: String(c.v || ""), key: norm(`${c.a} ${c.n} ${c.v} ${c.id}`), ak: norm(c.a), idk: norm(c.id) }));
        const ids = new Set(certs.map(c => c.id));
        const pairs = new Set((Array.isArray(raw.pairs) ? raw.pairs : []).filter(p => Array.isArray(p) && ids.has(p[0]) && ids.has(p[1])).map(p => p[0] + "|" + p[1]));
        const vendors = (Array.isArray(raw.vendors) ? raw.vendors : []).filter(v => v && ID.test(v.s)).map(v => ({ slug: v.s, name: String(v.n || ""), key: norm(v.n) }));
        return (index = { certs, byId: new Map(certs.map(c => [c.id, c])), pairs, vendors });
      })
      .catch(() => { loading = null; return null; });
    return loading;
  }

  // Best certification for a free-text term: exact acronym or id first.
  function score(c, q) {
    if (!q) return 0;
    if (c.ak === q || c.idk === q) return 100;
    if (c.ak.startsWith(q)) return 80 - c.ak.length / 10;
    const words = q.split(" ");
    if (!words.every(w => c.key.includes(w))) return 0;
    return 40 + (c.key.startsWith(q) ? 10 : 0) - c.key.length / 100;
  }
  const best = q => { let top = null, s = 0; for (const c of index.certs) { const v = score(c, q); if (v > s) { s = v; top = c; } } return top; };

  const href = path => new URL(path, base).href;
  const certItem = c => [
    { label: c.acronym, sub: `${c.name} · ${c.vendor}`, url: href(`certs/${c.id}.html`), tag: "Certification" },
  ];

  function search(raw) {
    const q = norm(raw.slice(0, MAX_Q));
    if (!q || !index) return [];
    const parts = q.split(/\s+(?:vs|versus|v)\.?\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const picks = parts.slice(0, 4).map(best).filter(Boolean);
      const uniq = [...new Map(picks.map(c => [c.id, c])).values()];
      const out = [];
      if (uniq.length === 2) {
        const [a, b] = uniq;
        const file = index.pairs.has(a.id + "|" + b.id) ? `compare-${a.id}-vs-${b.id}.html` : index.pairs.has(b.id + "|" + a.id) ? `compare-${b.id}-vs-${a.id}.html` : "";
        if (file) out.push({ label: `${a.acronym} vs ${b.acronym}`, sub: "Side-by-side comparison article", url: href(`certs/${file}`), tag: "Compare" });
      }
      if (uniq.length >= 2) out.push({ label: uniq.map(c => c.acronym).join(" → "), sub: "Open together in the interactive roadmap", url: href(`map/#/roadmap/${uniq.map(c => c.id).join(",")}`), tag: "Roadmap" });
      for (const c of uniq) out.push(...certItem(c));
      return out;
    }
    const ranked = index.certs.map(c => [score(c, q), c]).filter(([s]) => s > 0).sort((x, y) => y[0] - x[0]).slice(0, 7).map(([, c]) => c);
    const out = [];
    if (ranked[0]) out.push(...certItem(ranked[0]), { label: ranked[0].acronym, sub: "Open in the interactive roadmap", url: href(`map/#/cert/${ranked[0].id}`), tag: "Roadmap" });
    for (const c of ranked.slice(1)) out.push(...certItem(c));
    for (const v of index.vendors.filter(v => v.key.includes(q)).slice(0, 3)) out.push({ label: v.name, sub: "All certifications from this vendor", url: href(`certs/vendor-${v.slug}.html`), tag: "Vendor" });
    return out.slice(0, 10);
  }

  function paint() {
    list.replaceChildren(...results.map((r, i) => {
      const li = document.createElement("li");
      li.className = "sx-item" + (i === active ? " active" : "");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === active));
      li.id = "sx-opt-" + i;
      const tag = document.createElement("span"); tag.className = "sx-tag"; tag.textContent = r.tag;
      const main = document.createElement("span"); main.className = "sx-main";
      const t = document.createElement("strong"); t.textContent = r.label;
      const s = document.createElement("span"); s.textContent = r.sub;
      main.append(t, s); li.append(main, tag);
      li.addEventListener("pointermove", () => { if (active !== i) { active = i; paint(); } });
      li.addEventListener("click", () => go(r));
      return li;
    }));
    if (!results.length && input.value.trim()) {
      const li = document.createElement("li"); li.className = "sx-empty";
      li.textContent = index ? "No match. Try an acronym such as CISSP, or “CISM vs CISSP”." : loading ? "Loading…" : "Search is not available right now.";
      list.append(li);
    }
    input.setAttribute("aria-activedescendant", results.length ? "sx-opt-" + active : "");
  }

  function go(r) {
    // Only same-site URLs built above; anything else is refused.
    const u = new URL(r.url);
    if (u.origin !== base.origin) return;
    close();
    location.assign(u.href);
  }

  function build() {
    dialog = document.createElement("div");
    dialog.className = "sx"; dialog.hidden = true;
    dialog.setAttribute("role", "dialog"); dialog.setAttribute("aria-modal", "true"); dialog.setAttribute("aria-label", "Search certifications");
    const box = document.createElement("div"); box.className = "sx-box";
    input = document.createElement("input");
    Object.assign(input, { type: "search", className: "sx-input", placeholder: "Search certifications, or try “CISM vs CISSP”", maxLength: MAX_Q, autocomplete: "off", spellcheck: false });
    input.setAttribute("role", "combobox"); input.setAttribute("aria-controls", "sx-list"); input.setAttribute("aria-expanded", "true");
    list = document.createElement("ul"); list.className = "sx-list"; list.id = "sx-list"; list.setAttribute("role", "listbox");
    const hint = document.createElement("p"); hint.className = "sx-hint"; hint.textContent = "↑ ↓ to move · Enter to open · Esc to close";
    box.append(input, list, hint); dialog.append(box); document.body.append(dialog);
    dialog.addEventListener("pointerdown", e => { if (e.target === dialog) close(); });
    const run = () => { results = search(input.value); active = 0; paint(); };
    input.addEventListener("input", () => { run(); if (!index) load().then(run); });
    input.addEventListener("keydown", e => {
      if (e.key === "ArrowDown") { e.preventDefault(); active = Math.min(active + 1, results.length - 1); paint(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(active - 1, 0); paint(); }
      else if (e.key === "Enter") { e.preventDefault(); if (results[active]) go(results[active]); }
      else if (e.key === "Escape") { e.preventDefault(); close(); }
    });
  }

  let opener = null;
  function open() {
    if (!dialog) build();
    opener = document.activeElement;
    dialog.hidden = false; input.value = ""; results = []; paint(); input.focus();
    load().then(() => { if (input.value) { results = search(input.value); paint(); } });
  }
  function close() { if (!dialog || dialog.hidden) return; dialog.hidden = true; opener?.focus?.(); }

  document.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    const typing = /^(input|textarea|select)$/i.test(e.target.tagName) || e.target.isContentEditable;
    if ((k === "k" && (e.ctrlKey || e.metaKey) && !e.altKey) || (k === "/" && !typing && !e.ctrlKey && !e.metaKey)) {
      e.preventDefault();
      dialog && !dialog.hidden ? close() : open();
    }
  });

  const btn = document.getElementById("sx-open");
  if (btn) {
    btn.hidden = false;
    const kbd = btn.querySelector("kbd");
    if (kbd && !/Mac|iPhone|iPad/.test(navigator.platform)) kbd.textContent = "Ctrl K";
    btn.addEventListener("click", open);
    btn.addEventListener("pointerenter", load, { once: true });
  }
})();

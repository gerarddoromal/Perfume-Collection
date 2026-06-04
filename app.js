/* =========================================================================
   Perfume Layering — UI, offline expert engine, and Claude client.
   Reads everything from window.DATA (data.js).
   ========================================================================= */
(function () {
  "use strict";
  const D = window.DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---- lookups ----------------------------------------------------------
  const bottleById = id => D.collection.find(b => b.id === id);
  const comboById = id => D.combos.find(c => c.id === id);
  const bottleName = id => (bottleById(id) || { name: id }).name;
  const comboBottleNames = c => c.bottles.map(bottleName).join(" + ");

  // ---- settings (localStorage) -----------------------------------------
  const LS = {
    get key() { return localStorage.getItem("pl_apikey") || ""; },
    set key(v) { v ? localStorage.setItem("pl_apikey", v) : localStorage.removeItem("pl_apikey"); },
    get model() { return localStorage.getItem("pl_model") || "claude-haiku-4-5-20251001"; },
    set model(v) { localStorage.setItem("pl_model", v); }
  };
  const hasKey = () => !!LS.key;

  /* =======================================================================
     RENDER: TODAY
     ===================================================================== */
  let scenario = "auto"; // auto | office | gym | night
  let mode = "layered";  // layered | solo  (only applies off-schedule)
  let selectedDayIdx = todayIdx();

  function todayIdx() {
    const js = new Date().getDay(); // 0 Sun .. 6 Sat
    const map = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4 }; // Mon..Fri -> schedule index
    return map[js] != null ? map[js] : 0; // weekends default to Monday
  }

  // Combos for an off-schedule scenario.
  function combosFor(sc) { return D.combos.filter(c => sc === "gym" ? c.gymSafe : c.section === sc); }
  // Bottles for a scenario's curated solo picks (defensive gym-ban filter).
  function soloFor(sc) {
    const ids = (D.soloPicks && D.soloPicks[sc]) || [];
    return ids.map(bottleById).filter(Boolean).filter(b => sc !== "gym" || !D.gymBanned.includes(b.id));
  }
  const allNotes = b => [...b.notes.top, ...b.notes.heart, ...b.notes.base];
  const noteList = (b, n) => allNotes(b).slice(0, n || 6).join(", ");

  // A single-fragrance ("solo") card.
  function soloCard(b, hero) {
    const card = el("div", "card" + (hero ? " hero" : ""));
    const head = el("div", "row"); head.style.justifyContent = "space-between";
    head.appendChild(el("span", "pill", "🫙 Solo · single scent"));
    const banned = D.gymBanned.includes(b.id);
    head.appendChild(el("span", banned ? "pill ban" : "pill safe", banned ? "Not for gym" : "Gym OK"));
    card.appendChild(head);
    card.appendChild(el(hero ? "h2" : "h3", null, esc(b.name)));
    card.appendChild(el("div", "vibe", esc(b.profile)));
    card.appendChild(el("div", "appbox", "<b>Wear solo:</b> " + esc(b.solo.spray) + " — " + esc(b.solo.note)));
    card.appendChild(el("div", "bottles", "🔸 " + esc(noteList(b))));
    return card;
  }

  function comboCard(c, hero) {
    const sec = D.sections[c.section];
    const card = el("div", "card" + (hero ? " hero" : ""));
    const head = el("div", "row");
    head.style.justifyContent = "space-between";
    head.appendChild(el("span", "pill " + c.section, sec.emoji + " " + sec.label));
    head.appendChild(el("span", c.gymSafe ? "pill safe" : "pill", c.gymSafe ? "Gym safe" : "Not for gym"));
    card.appendChild(head);
    card.appendChild(el(hero ? "h2" : "h3", null, esc(c.name)));
    card.appendChild(el("div", "vibe", esc(c.vibe)));
    card.appendChild(el("div", "appbox", "<b>How to apply:</b> " + esc(c.application)));
    card.appendChild(el("div", "bottles", "🫙 " + esc(comboBottleNames(c))));
    return card;
  }

  function renderToday() {
    const v = $("#todayview"); v.innerHTML = "";
    const sched = D.weeklySchedule[selectedDayIdx];
    const isSolo = scenario !== "auto" && mode === "solo";
    const list = scenario === "auto" ? [] : (isSolo ? soloFor(scenario) : combosFor(scenario));

    // ---- Hero ----
    let hero;
    if (scenario === "auto") {
      // Schedule day — a layering combo OR a single fragrance (solo day).
      if (sched.bottleId) {
        hero = soloCard(bottleById(sched.bottleId), true);
        hero.insertBefore(el("div", "daylabel", sched.day + " · solo pick"), hero.firstChild);
      } else {
        hero = comboCard(comboById(sched.comboId), true);
        hero.insertBefore(el("div", "daylabel", sched.day + " · today's pick"), hero.firstChild);
      }
    } else {
      hero = el("div", "card hero");
      hero.appendChild(el("div", "daylabel", scenario + (isSolo ? " · solo" : " · layered")));
      hero.appendChild(el("h2", null, scenario[0].toUpperCase() + scenario.slice(1) + (isSolo ? " — single scents" : " options")));
      hero.appendChild(el("div", "vibe", list.length + (isSolo ? " single fragrance" : " combo") + (list.length === 1 ? "" : "s") + " for this scenario."));
    }

    // ---- Scenario toggle ----
    const sc = el("div", "scenario");
    [["auto", "Schedule"], ["office", "Office"], ["gym", "Bouldering"], ["night", "Night out"]].forEach(([k, lbl]) => {
      const b = el("button", scenario === k ? "on" : null, lbl);
      b.onclick = () => { scenario = k; renderToday(); };
      sc.appendChild(b);
    });
    hero.appendChild(sc);

    // ---- Layered / Solo segmented (only off-schedule) ----
    if (scenario !== "auto") {
      const seg = el("div", "segmented");
      [["layered", "Layered"], ["solo", "Solo"]].forEach(([k, lbl]) => {
        const b = el("button", mode === k ? "on" : null, lbl);
        b.onclick = () => { mode = k; renderToday(); };
        seg.appendChild(b);
      });
      hero.appendChild(seg);
    }

    // ---- Week strip (schedule only) ----
    if (scenario === "auto") {
      const strip = el("div", "weekstrip");
      D.weeklySchedule.forEach((s, i) => {
        const b = el("button", i === selectedDayIdx ? "on" : null);
        b.appendChild(el("div", "d", s.day.slice(0, 3)));
        b.appendChild(el("div", "t " + s.type, s.type === "gym" ? "Gym" : "Office"));
        b.onclick = () => { selectedDayIdx = i; renderToday(); };
        strip.appendChild(b);
      });
      hero.appendChild(strip);
    }
    v.appendChild(hero);

    // ---- Options list (off-schedule) ----
    if (scenario !== "auto") list.forEach(x => v.appendChild(isSolo ? soloCard(x) : comboCard(x)));

    // ---- Gym reminder (schedule gym day) ----
    if (scenario === "auto" && sched.type === "gym") {
      const note = el("div", "card");
      note.innerHTML = '<div class="row"><span class="pill ban">Gym ban</span></div>' +
        '<p style="margin:9px 0 0;color:var(--muted);font-size:.88rem;">Heads-up: keep <b style="color:var(--rose)">Sauvage Elixir, Eros, Afnan 9pm & Stronger With You</b> off as dominant scents today — they don\'t transform cleanly under heavy sweat.</p>';
      v.appendChild(note);
    }
  }

  /* =======================================================================
     RENDER: COLLECTION
     ===================================================================== */
  const ICONS = { "fresh-woody": "🌲", "heavy-sweet": "🍯", "cozy": "🍵", "fresh-clean": "🌊", "beast": "🔥", "loud-sweet": "🍬", "secondary": "🧪" };
  function meterRow(lbl, val) {
    const m = el("div", "meter");
    m.appendChild(el("span", "mlbl", lbl));
    const track = el("div", "track");
    const fill = el("div", "fill"); fill.style.width = (val / 5 * 100) + "%";
    track.appendChild(fill); m.appendChild(track);
    m.appendChild(el("span", "mval", val + "/5"));
    return m;
  }
  function fragDetail(b) {
    const d = el("div", "frag-detail");
    const pyr = el("div", "pyramid");
    [["Top", b.notes.top], ["Heart", b.notes.heart], ["Base", b.notes.base]].forEach(([lbl, arr]) => {
      const lvl = el("div", "lvl");
      lvl.appendChild(el("span", "lbl", lbl));
      const chips = el("div", "notechips");
      arr.forEach(n => chips.appendChild(el("span", "notechip", esc(n))));
      lvl.appendChild(chips); pyr.appendChild(lvl);
    });
    d.appendChild(pyr);
    const mt = el("div", "meters");
    mt.appendChild(meterRow("Longevity", b.longevity));
    mt.appendChild(meterRow("Sillage", b.sillage));
    d.appendChild(mt);
    const tags = el("div", "tags");
    b.seasons.forEach(s => tags.appendChild(el("span", "tag-pill season", esc(s))));
    b.occasions.forEach(o => tags.appendChild(el("span", "tag-pill", esc(o))));
    d.appendChild(tags);
    const sb = el("div", "solobox");
    sb.appendChild(el("div", "sh", "🫙 <b>Wear solo</b>" + (D.gymBanned.includes(b.id) ? ' &nbsp;<span class="pill ban" style="font-size:.6rem">gym ban</span>' : "")));
    sb.appendChild(el("div", "spray", esc(b.solo.spray)));
    sb.appendChild(el("div", "snote", esc(b.solo.note)));
    d.appendChild(sb);
    const pairs = D.combos.filter(c => c.bottles.includes(b.id));
    if (pairs.length) d.appendChild(el("div", "pairsin", "<b>Pairs in " + pairs.length + " combo" + (pairs.length === 1 ? "" : "s") + ":</b> " + pairs.map(c => esc(c.name)).join(" · ")));
    return d;
  }
  function renderCollection() {
    const v = $("#collectionview"); v.innerHTML = "";
    v.appendChild(el("div", "section-h", '<span class="em">🫙</span><h2>Your bottles</h2><span class="tag">tap to expand · ' + D.collection.length + " scents</span>"));
    D.collection.forEach(b => {
      const card = el("div", "card");
      const wrap = el("div", "bottle");
      wrap.style.cursor = "pointer";
      wrap.appendChild(el("div", "dot", ICONS[b.role] || "🫙"));
      const t = el("div"); t.style.flex = "1";
      t.appendChild(el("h3", null, esc(b.name)));
      if (b.aka) t.appendChild(el("div", "aka", esc(b.aka)));
      t.appendChild(el("p", null, esc(b.profile)));
      wrap.appendChild(t);
      wrap.appendChild(el("div", "chev", "▾"));
      card.appendChild(wrap);
      const detail = fragDetail(b);
      card.appendChild(detail);
      wrap.onclick = () => { wrap.classList.toggle("open"); detail.classList.toggle("open"); };
      v.appendChild(card);
    });
  }

  /* =======================================================================
     RENDER: LAYERING
     ===================================================================== */
  let comboFilter = null; // bottle id to filter combos by, or null for all
  function renderLayering() {
    const v = $("#layeringview"); v.innerHTML = "";

    // Filter chip row — All + every bottle that appears in ≥1 combo.
    const usedIds = D.collection.map(b => b.id).filter(id => D.combos.some(c => c.bottles.includes(id)));
    const bar = el("div", "filterbar");
    const chips = el("div", "chips");
    const allBtn = el("button", comboFilter === null ? "on" : null, "All (" + D.combos.length + ")");
    allBtn.onclick = () => { comboFilter = null; renderLayering(); };
    chips.appendChild(allBtn);
    usedIds.forEach(id => {
      const b = bottleById(id);
      const btn = el("button", comboFilter === id ? "on" : null, esc(b.name.replace(/^(Lattafa|Emir|Giorgio Armani|Dolce & Gabbana|Valentino) /, "").replace(" (dupe)", "")));
      btn.onclick = () => { comboFilter = (comboFilter === id ? null : id); renderLayering(); };
      chips.appendChild(btn);
    });
    bar.appendChild(chips);
    v.appendChild(bar);

    const visible = c => comboFilter === null || c.bottles.includes(comboFilter);
    if (comboFilter) v.appendChild(el("div", "vibe", '<span style="color:var(--gold)">' + esc(bottleById(comboFilter).name) + "</span> appears in " + D.combos.filter(visible).length + " combos:"));

    let shown = 0;
    Object.keys(D.sections).forEach(secKey => {
      const sec = D.sections[secKey];
      const list = D.combos.filter(c => c.section === secKey && visible(c));
      if (!list.length) return;
      v.appendChild(el("div", "section-h", '<span class="em">' + sec.emoji + '</span><h2>' + esc(sec.label) + '</h2><span class="tag">' + list.length + " · " + esc(sec.tagline) + "</span>"));
      list.forEach(c => { v.appendChild(comboCard(c)); shown++; });
    });
    if (!shown) v.appendChild(el("div", "card", '<p style="color:var(--muted);margin:0;">No combos for that bottle yet.</p>'));
  }

  /* =======================================================================
     RENDER: SETTINGS
     ===================================================================== */
  function renderSettings() {
    const v = $("#settingsview"); v.innerHTML = "";

    const c1 = el("div", "card");
    c1.appendChild(el("h3", null, "AI chat (optional)"));
    c1.appendChild(el("p", "note", "The app works fully offline using the built-in expert engine. Paste your own Anthropic API key to unlock free-form Claude conversation for anything the offline engine can't answer. Your key is stored only on this device and is never sent anywhere except Anthropic."));
    const lab = el("label", "field", "Anthropic API key"); c1.appendChild(lab);
    const inp = el("input"); inp.type = "password"; inp.id = "apikeyInput"; inp.placeholder = "sk-ant-…"; inp.value = LS.key; c1.appendChild(inp);

    const lab2 = el("label", "field", "Model"); c1.appendChild(lab2);
    const sel = el("select"); sel.id = "modelSelect";
    [["claude-haiku-4-5-20251001", "Haiku 4.5 — fast & cheap"], ["claude-sonnet-4-6", "Sonnet 4.6 — smarter"]].forEach(([val, lbl]) => {
      const o = el("option", null, lbl); o.value = val; if (LS.model === val) o.selected = true; sel.appendChild(o);
    });
    c1.appendChild(sel);

    const save = el("button", "btn", "Save");
    save.onclick = () => { LS.key = $("#apikeyInput").value.trim(); LS.model = $("#modelSelect").value; refreshStatus(); flash(save, "Saved ✓"); };
    c1.appendChild(save);
    const clr = el("button", "btn ghost", "Remove key");
    clr.onclick = () => { LS.key = ""; $("#apikeyInput").value = ""; refreshStatus(); flash(clr, "Removed"); };
    c1.appendChild(clr);
    v.appendChild(c1);

    const c2 = el("div", "card");
    c2.appendChild(el("h3", null, "Status"));
    const st = el("div", "status");
    st.innerHTML = '<span class="led ' + (hasKey() ? "" : "off") + '"></span>' + (hasKey() ? "AI chat enabled (" + (LS.model.includes("sonnet") ? "Sonnet" : "Haiku") + ")" : "Offline expert engine only");
    c2.appendChild(st);
    const st2 = el("div", "status"); st2.style.marginTop = "10px";
    st2.innerHTML = '<span class="led ' + (navigator.onLine ? "" : "off") + '"></span>' + (navigator.onLine ? "Online" : "Offline — engine still works");
    c2.appendChild(st2);
    v.appendChild(c2);

    const c3 = el("div", "card");
    c3.appendChild(el("h3", null, "Add to iPhone home screen"));
    c3.appendChild(el("p", "note", "In Safari: tap the Share button → “Add to Home Screen”. It will open fullscreen like a native app, with the offline engine ready even with no signal."));
    v.appendChild(c3);

    const c4 = el("div", "card");
    c4.appendChild(el("h3", null, "Guardrail"));
    c4.appendChild(el("p", "note", D.guardrail));
    v.appendChild(c4);
  }
  function flash(btn, txt) { const o = btn.textContent; btn.textContent = txt; setTimeout(() => btn.textContent = o, 1200); }
  function refreshStatus() { $("#whoami").textContent = "Alfons' collection · " + (hasKey() ? "AI chat on" : "offline ready"); }

  /* =======================================================================
     OFFLINE EXPERT ENGINE
     Returns {text} if confident, or null to fall through to Claude.
     ===================================================================== */
  const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  function fmtCombo(c) {
    const sec = D.sections[c.section];
    return `${c.name}  (${sec.emoji} ${sec.label})\n“${c.vibe}”\n→ ${c.application}\nBottles: ${comboBottleNames(c)}`;
  }
  function fmtBottle(b) {
    const meter = v => "●".repeat(v) + "○".repeat(5 - v);
    let t = `${b.name}${b.aka ? " — " + b.aka : ""}\n“${b.profile}”\n\n` +
      `Top: ${b.notes.top.join(", ")}\nHeart: ${b.notes.heart.join(", ")}\nBase: ${b.notes.base.join(", ")}\n\n` +
      `Longevity ${meter(b.longevity)}\nSillage   ${meter(b.sillage)}\n` +
      `Best: ${b.seasons.join(", ")} · ${b.occasions.join(", ")}\n\n` +
      `Solo: ${b.solo.spray} — ${b.solo.note}`;
    if (D.gymBanned.includes(b.id)) t += "\n\n⚠️ Gym-banned as a dominant scent on bouldering days.";
    return t;
  }
  function matchBottle(q) {
    q = q.toLowerCase();
    // try id, name, and a few aliases
    const alias = { "santal": "rich-santal", "santal 33": "rich-santal", "le labo": "rich-santal",
      "stronger with you": "swy", "swy": "swy", "armani you": "swy",
      "born in roma intense": "bir-intense", "bir intense": "bir-intense",
      "born in roma": "bir", "valentino": "bir", "roma": "bir",
      "liam": "liam-grey", "gris charnel": "liam-grey", "bdk": "liam-grey",
      "fakhar": "fakhar-black", "ysl y": "fakhar-black", "fakhar black": "fakhar-black",
      "acqua di gio": "adg", "adg": "adg", "aqua di gio": "adg", "gio": "adg",
      "light blue": "lbi", "lbi": "lbi", "d&g": "lbi", "dolce": "lbi",
      "sauvage elixir": "elixir", "elixir": "elixir", "sauvage": "elixir", "dior": "elixir",
      "eros": "eros", "versace": "eros",
      "9pm": "9pm", "afnan": "9pm", "nine pm": "9pm",
      "layton": "layton", "jazz club": "jazz-club", "724": "724", "drakkar": "drakkar" };
    // longest alias match first
    const keys = Object.keys(alias).sort((a, b) => b.length - a.length);
    for (const k of keys) if (q.includes(k)) return bottleById(alias[k]);
    return null;
  }

  function engine(raw) {
    const q = raw.toLowerCase().trim();
    const has = (...w) => w.some(x => q.includes(x));

    // greeting / help
    if (/^(hi|hey|hello|yo|sup|help|what can you do)\b/.test(q) || q === "?") {
      return { src: "engine", text: "I'm your layering assistant — grounded only in your collection. Try:\n• “What do I wear Thursday?”\n• “Single perfume for the office” (solo days)\n• “Can I wear 9pm alone?”\n• “Is Sauvage Elixir gym-safe?”\n• “My 9pm is too sweet”\n• “Tell me about Liam Grey” (full profile)\n• “What's my strongest scent?” / “something for summer”\n• “Office combos” / “night out” / “gym combos”\n• “What are the rules?”" };
    }

    // rules
    if (has("rule", "guideline", "ban", "principle")) {
      let t = "Your core application rules:\n";
      D.rules.forEach(r => t += `\n• ${r.title}: ${r.text}`);
      return { src: "engine", text: t };
    }

    // gym safety check on a specific bottle
    if (has("gym safe", "gym-safe", "safe for the gym", "wear to the gym", "ok for the gym", "boulder", "climb", "sweat")) {
      const b = matchBottle(q);
      if (b) {
        const banned = D.gymBanned.includes(b.id);
        if (banned) return { src: "engine", text: `❌ ${b.name} is on your gym ban list — keep it off as a dominant scent on bouldering days. It won't transform cleanly under heavy sweat.\n\nGym-safe combos instead:\n\n${D.combos.filter(c => c.gymSafe).map(fmtCombo).join("\n\n")}` };
        return { src: "engine", text: `✅ ${b.name} is fine for a bouldering day (it's a fresh/clean or mineral scent). Pair it as in:\n\n${D.combos.filter(c => c.gymSafe && c.bottles.includes(b.id)).map(fmtCombo).join("\n\n") || D.combos.filter(c => c.gymSafe).map(fmtCombo).join("\n\n")}` };
      }
      // generic gym question
      return { src: "engine", text: `Your gym-safe combos (Section 2 — they thrive on body heat & sweat):\n\n${D.combos.filter(c => c.gymSafe).map(fmtCombo).join("\n\n")}\n\nBan list as dominant scents: ${D.gymBanned.map(bottleName).join(", ")}.` };
    }

    // taming a loud / too-sweet scent
    if (has("too sweet", "too strong", "too loud", "tone down", "tame", "calm down", "cloying", "overpowering", "synthetic")) {
      const b = matchBottle(q);
      if (b && b.id === "9pm") return { src: "engine", text: fmtCombo(comboById("clean-clubbing")) + "\n\nThis is your move — Rich Santal's iris/powder tames 9pm's bubblegum into a high-end niche profile." };
      if (b && b.id === "swy") return { src: "engine", text: fmtCombo(comboById("smoky-sweet-campfire")) + "\n\nRich Santal's iris tempers SWY's heavy sweetness into a woody gourmand." };
      return { src: "engine", text: "To tame a sweet bomb, layer Emir Rich Santal over it — its iris/powder smooths the edges. Your ready-made examples:\n\n" + fmtCombo(comboById("clean-clubbing")) + "\n\n" + fmtCombo(comboById("smoky-sweet-campfire")) };
    }

    // what pairs / layers with a bottle
    if (has("pair", "layer with", "layers with", "combos with", "combo with", "goes with", "go with", "what can i layer", "mix with", "wear with", "what to layer")) {
      const b = matchBottle(q);
      if (b) {
        const list = D.combos.filter(c => c.bottles.includes(b.id));
        if (list.length) return { src: "engine", text: `${b.name} pairs in ${list.length} combo${list.length === 1 ? "" : "s"}:\n\n` + list.map(fmtCombo).join("\n\n") };
        return { src: "engine", text: `${b.name} isn't in any saved combo yet — wear it solo: ${b.solo.spray}.` };
      }
    }

    // single-perfume / solo
    if (has("solo", "single perfume", "single scent", "one perfume", "one scent", "just one", "only one", "alone", "by itself", "on its own", "wear just")) {
      const b = matchBottle(q);
      if (b) {
        if (has("gym", "boulder", "climb") && D.gymBanned.includes(b.id))
          return { src: "engine", text: `❌ Don't wear ${b.name} solo on a bouldering day — it's gym-banned (won't transform cleanly under sweat).\n\nSolo gym picks instead:\n\n` + soloFor("gym").map(x => `• ${x.name} — ${x.solo.spray}`).join("\n") };
        return { src: "engine", text: `Wearing ${b.name} solo:\n→ ${b.solo.spray}\n${b.solo.note}\nBest as a single scent for: ${b.solo.scenario}.` };
      }
      const scn = has("gym", "boulder", "climb", "workout") ? "gym"
        : (has("night", "club", "date", "evening", "out") ? "night"
          : (has("office", "work", "coworker") ? "office"
            : (has("today") ? (D.weeklySchedule[todayIdx()].type === "gym" ? "gym" : "office") : null)));
      if (scn) return { src: "engine", text: `Best single fragrances for ${scn === "gym" ? "a bouldering day" : scn}:\n\n` + soloFor(scn).map((x, i) => `${i + 1}. ${x.name} — ${x.solo.spray}\n   ${x.solo.note}`).join("\n\n") };
      return { src: "engine", text: "Your best single scents by scenario:\n\n" + ["office", "gym", "night"].map(s => `${D.sections[s].emoji} ${D.sections[s].label}:\n` + soloFor(s).map(x => "• " + x.name).join("\n")).join("\n\n") };
    }

    // season / weather
    const seasonMap = { summer: "summer", hot: "summer", "warm weather": "summer", spring: "spring", autumn: "fall", fall: "fall", winter: "winter", "cold weather": "winter", snow: "winter", chilly: "winter" };
    const seaKey = Object.keys(seasonMap).find(k => q.includes(k));
    if (seaKey) {
      const sea = seasonMap[seaKey];
      const list = D.collection.filter(b => b.seasons.includes(sea));
      return { src: "engine", text: `Best picks for ${sea} from your collection:\n\n` + list.map(b => `• ${b.name} — ${b.profile}`).join("\n") };
    }

    // strongest / longest lasting
    if (has("strongest", "longest", "long lasting", "long-lasting", "most projection", "beast mode", "powerful", "loudest", "best performance", "performs best", "heaviest")) {
      const top = [...D.collection].sort((a, b) => (b.longevity + b.sillage) - (a.longevity + a.sillage)).slice(0, 4);
      return { src: "engine", text: "Your biggest performers (longevity + sillage):\n\n" + top.map(b => `• ${b.name} — longevity ${b.longevity}/5, sillage ${b.sillage}/5`).join("\n") };
    }

    // day-of-week recommendation
    const day = DAYS.find(d => q.includes(d)) || (has("today") ? DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1] : null) || (has("tomorrow") ? DAYS[(new Date().getDay()) % 7] : null);
    if (day && (has("wear", "today", "tomorrow", "should i", "pick", "recommend", "what", day))) {
      const idx = DAYS.indexOf(day);
      if (idx <= 4) {
        const s = D.weeklySchedule[idx];
        const pick = s.bottleId
          ? `${bottleById(s.bottleId).name} (solo)\n→ ${bottleById(s.bottleId).solo.spray}\n${bottleById(s.bottleId).solo.note}`
          : fmtCombo(comboById(s.comboId));
        return { src: "engine", text: `${s.day} is a ${s.type === "gym" ? "bouldering" : "cold-office"} day. Wear:\n\n${pick}` };
      }
      return { src: "engine", text: `${day[0].toUpperCase() + day.slice(1)} isn't in your Mon–Fri rotation. If you're heading out, here are your night-out combos:\n\n${D.combos.filter(c => c.section === "night").map(fmtCombo).join("\n\n")}` };
    }

    // scenario lists
    if (has("office", "work", "professional", "coworker")) return { src: "engine", text: "Cold-office combos (polite & professional):\n\n" + D.combos.filter(c => c.section === "office").map(fmtCombo).join("\n\n") };
    if (has("night", "club", "date", "evening", "going out", "party")) return { src: "engine", text: "Night-out combos (high projection):\n\n" + D.combos.filter(c => c.section === "night").map(fmtCombo).join("\n\n") };
    if (has("gym", "workout", "exercise")) return { src: "engine", text: "Gym-safe combos:\n\n" + D.combos.filter(c => c.gymSafe).map(fmtCombo).join("\n\n") };

    // weekly schedule
    if (has("week", "schedule", "rotation", "monday to friday", "mon-fri")) {
      let t = "Your default Mon–Fri rotation:\n";
      D.weeklySchedule.forEach(s => {
        if (s.bottleId) { const b = bottleById(s.bottleId); t += `\n${s.day} (${s.type === "gym" ? "Bouldering" : "Office"}) — ${b.name} (solo)\n   → ${b.solo.spray}`; }
        else { const c = comboById(s.comboId); t += `\n${s.day} (${s.type === "gym" ? "Bouldering" : "Office"}) — ${c.name}\n   → ${c.application}`; }
      });
      return { src: "engine", text: t };
    }

    // a specific combo by name
    const combo = D.combos.find(c => q.includes(c.name.toLowerCase().replace(/^the /, "")) || q.includes(c.name.toLowerCase()));
    if (combo) return { src: "engine", text: fmtCombo(combo) };

    // a specific bottle lookup → full fragrance card
    const b = matchBottle(q);
    if (b) {
      let t = fmtBottle(b);
      const inCombos = D.combos.filter(c => c.bottles.includes(b.id));
      if (inCombos.length) t += "\n\nLayered in: " + inCombos.map(c => c.name).join(", ");
      return { src: "engine", text: t };
    }

    return null; // fall through to Claude (or canned message)
  }

  /* =======================================================================
     CLAUDE CLIENT (optional)
     ===================================================================== */
  function systemPrompt() {
    const bottles = D.collection.map(b =>
      `- ${b.name}${b.aka ? " (" + b.aka + ")" : ""}: ${b.profile} | Notes — top: ${b.notes.top.join(", ")}; heart: ${b.notes.heart.join(", ")}; base: ${b.notes.base.join(", ")} | longevity ${b.longevity}/5, sillage ${b.sillage}/5 | seasons: ${b.seasons.join(", ")} | occasions: ${b.occasions.join(", ")} | SOLO: ${b.solo.spray} (${b.solo.note})`
    ).join("\n");
    const combos = D.combos.map(c => `- [${D.sections[c.section].label}${c.gymSafe ? ", GYM-SAFE" : ""}] ${c.name}: ${c.vibe} APPLY: ${c.application}`).join("\n");
    const solo = Object.keys(D.soloPicks).map(s => `- ${s}: ${D.soloPicks[s].map(bottleName).join(", ")}`).join("\n");
    const rules = D.rules.map(r => `- ${r.title}: ${r.text}`).join("\n");
    const sched = D.weeklySchedule.map(s => `${s.day} (${s.type}): ${s.bottleId ? bottleName(s.bottleId) + " (solo)" : comboById(s.comboId).name}`).join("; ");
    return `You are ${D.owner}'s personal fragrance consultant and master mixologist. Answer ONLY from his data below. Be concise, warm, and practical. Use spray counts and placement.

HARD RULE: ${D.guardrail}

ENVIRONMENTS:
- Office: ${D.environments.office.desc}
- Bouldering: ${D.environments.bouldering.desc}

OWNED BOTTLES:
${bottles}

LAYERING COMBOS:
${combos}

BEST SOLO (SINGLE-SCENT) PICKS by scenario:
${solo}

CORE RULES:
${rules}

GYM BAN (never dominant on bouldering days): ${D.gymBanned.map(bottleName).join(", ")}.

DEFAULT WEEKLY ROTATION: ${sched}.`;
  }

  const history = []; // {role, content}
  async function askClaude(userText) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": LS.key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: LS.model,
        max_tokens: 700,
        system: systemPrompt(),
        messages: history.concat([{ role: "user", content: userText }])
      })
    });
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      throw new Error("Anthropic " + res.status + (t ? ": " + t.slice(0, 200) : ""));
    }
    const j = await res.json();
    const text = (j.content || []).filter(p => p.type === "text").map(p => p.text).join("").trim();
    history.push({ role: "user", content: userText }, { role: "assistant", content: text });
    if (history.length > 12) history.splice(0, history.length - 12);
    return text;
  }

  /* =======================================================================
     CHAT UI
     ===================================================================== */
  const SUGGESTIONS = ["What do I wear today?", "Single perfume for the office", "Is Sauvage Elixir gym-safe?", "Tell me about Liam Grey", "What's my strongest scent?", "My 9pm is too sweet", "Show my week"];
  function addMsg(text, who, src) {
    const log = $("#chatlog");
    const m = el("div", "msg " + who);
    if (src && who === "bot") m.appendChild(el("span", "src", src === "engine" ? "Expert engine" : "Claude AI"));
    m.appendChild(document.createTextNode(text));
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }
  function addTyping() {
    const log = $("#chatlog");
    const m = el("div", "msg bot");
    m.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
  }

  async function handleSend() {
    const inp = $("#chatinput");
    const text = inp.value.trim();
    if (!text) return;
    addMsg(text, "me");
    inp.value = ""; inp.style.height = "auto";
    $("#chatsend").disabled = true;

    const local = engine(text);
    if (local) {
      const t = addTyping();
      setTimeout(() => { t.remove(); addMsg(local.text, "bot", local.src); $("#chatsend").disabled = false; }, 250);
      return;
    }
    // fall through
    if (!hasKey()) {
      addMsg("I can answer that best with AI chat — add your Anthropic API key in Settings to unlock free-form questions. For now, try asking about a specific day, bottle, scenario (office/gym/night), or rule.", "bot", "engine");
      $("#chatsend").disabled = false;
      return;
    }
    const t = addTyping();
    try {
      const reply = await askClaude(text);
      t.remove(); addMsg(reply, "bot", "claude");
    } catch (e) {
      t.remove(); addMsg("⚠️ Couldn't reach Claude: " + e.message + "\n\nCheck your API key in Settings. The offline engine still works for day/bottle/scenario questions.", "bot", "engine");
    }
    $("#chatsend").disabled = false;
  }

  function initChat() {
    const chips = $("#chatchips");
    SUGGESTIONS.forEach(s => { const b = el("button", null, s); b.onclick = () => { $("#chatinput").value = s; handleSend(); }; chips.appendChild(b); });
    if (!$("#chatlog").childNodes.length)
      addMsg("Hey " + D.owner + " 👋 — I'm your layering assistant. Ask me what to wear today, whether something's gym-safe, how to tame a loud scent, or anything about your combos.", "bot", "engine");
    const inp = $("#chatinput");
    inp.addEventListener("input", () => { inp.style.height = "auto"; inp.style.height = Math.min(inp.scrollHeight, 120) + "px"; });
    inp.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } });
    $("#chatsend").onclick = handleSend;
  }

  /* =======================================================================
     ROUTER
     ===================================================================== */
  const renderers = { todayview: renderToday, collectionview: renderCollection, layeringview: renderLayering, settingsview: renderSettings };
  function show(viewId) {
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === viewId));
    document.querySelectorAll("#tabbar button").forEach(b => b.classList.toggle("on", b.dataset.view === viewId));
    if (renderers[viewId]) renderers[viewId]();
  }
  document.querySelectorAll("#tabbar button").forEach(b => b.onclick = () => show(b.dataset.view));
  window.addEventListener("online", () => { if ($("#settingsview").classList.contains("active")) renderSettings(); });
  window.addEventListener("offline", () => { if ($("#settingsview").classList.contains("active")) renderSettings(); });

  // ---- boot -------------------------------------------------------------
  refreshStatus();
  renderToday();
  initChat();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();

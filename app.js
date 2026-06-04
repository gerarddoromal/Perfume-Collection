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
  let selectedDayIdx = todayIdx();

  function todayIdx() {
    const js = new Date().getDay(); // 0 Sun .. 6 Sat
    const map = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4 }; // Mon..Fri -> schedule index
    return map[js] != null ? map[js] : 0; // weekends default to Monday
  }

  function pickCombo() {
    if (scenario === "office") return D.combos.filter(c => c.section === "office");
    if (scenario === "gym") return D.combos.filter(c => c.gymSafe);
    if (scenario === "night") return D.combos.filter(c => c.section === "night");
    // auto: follow the weekly schedule for the selected day
    const sched = D.weeklySchedule[selectedDayIdx];
    return [comboById(sched.comboId)];
  }

  function comboCard(c, hero) {
    const sec = D.sections[c.section];
    const card = el("div", "card" + (hero ? " hero" : ""));
    const head = el("div", "row");
    head.style.justifyContent = "space-between";
    head.appendChild(el("span", "pill " + c.section, sec.emoji + " " + sec.label));
    head.appendChild(el("span", c.gymSafe ? "pill safe" : "pill", c.gymSafe ? "Gym safe" : "Not for gym"));
    card.appendChild(head);
    card.appendChild(el("h3", null, esc(c.name)));
    card.appendChild(el("div", "vibe", esc(c.vibe)));
    card.appendChild(el("div", "appbox", "<b>How to apply:</b> " + esc(c.application)));
    card.appendChild(el("div", "bottles", "🫙 " + esc(comboBottleNames(c))));
    return card;
  }

  function renderToday() {
    const v = $("#todayview"); v.innerHTML = "";
    const sched = D.weeklySchedule[selectedDayIdx];

    // Hero
    const hero = el("div", "card hero");
    hero.appendChild(el("div", "daylabel", scenario === "auto" ? (sched.day + " · today's pick") : (scenario + " mode")));
    const picks = pickCombo();
    if (scenario === "auto") {
      hero.appendChild(el("h2", null, esc(picks[0].name)));
      hero.appendChild(el("div", "vibe", esc(picks[0].vibe)));
      hero.appendChild(el("div", "appbox", "<b>How to apply:</b> " + esc(picks[0].application)));
      hero.appendChild(el("div", "bottles", "🫙 " + esc(comboBottleNames(picks[0]))));
    } else {
      hero.appendChild(el("h2", null, scenario[0].toUpperCase() + scenario.slice(1) + " options"));
      hero.appendChild(el("div", "vibe", picks.length + " combo" + (picks.length === 1 ? "" : "s") + " for this scenario."));
    }

    // Scenario toggle
    const sc = el("div", "scenario");
    [["auto", "Schedule"], ["office", "Office"], ["gym", "Bouldering"], ["night", "Night out"]].forEach(([k, lbl]) => {
      const b = el("button", scenario === k ? "on" : null, lbl);
      b.onclick = () => { scenario = k; renderToday(); };
      sc.appendChild(b);
    });
    hero.appendChild(sc);

    // Week strip (only in auto mode)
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

    // Extra options when not auto
    if (scenario !== "auto") picks.forEach(c => v.appendChild(comboCard(c)));

    // Gym reminder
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
  function renderCollection() {
    const v = $("#collectionview"); v.innerHTML = "";
    v.appendChild(el("div", "section-h", '<span class="em">🫙</span><h2>Your bottles</h2><span class="tag">' + D.collection.length + " fragrances</span>"));
    D.collection.forEach(b => {
      const card = el("div", "card");
      const wrap = el("div", "bottle");
      wrap.appendChild(el("div", "dot", ICONS[b.role] || "🫙"));
      const t = el("div");
      t.appendChild(el("h3", null, esc(b.name)));
      if (b.aka) t.appendChild(el("div", "aka", esc(b.aka)));
      t.appendChild(el("p", null, esc(b.profile)));
      wrap.appendChild(t);
      card.appendChild(wrap);
      v.appendChild(card);
    });
  }

  /* =======================================================================
     RENDER: LAYERING
     ===================================================================== */
  function renderLayering() {
    const v = $("#layeringview"); v.innerHTML = "";
    Object.keys(D.sections).forEach(secKey => {
      const sec = D.sections[secKey];
      v.appendChild(el("div", "section-h", '<span class="em">' + sec.emoji + '</span><h2>' + esc(sec.label) + '</h2><span class="tag">' + esc(sec.tagline) + "</span>"));
      D.combos.filter(c => c.section === secKey).forEach(c => v.appendChild(comboCard(c)));
    });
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
      return { src: "engine", text: "I'm your layering assistant — grounded only in your collection. Try:\n• “What do I wear Thursday?”\n• “Is Sauvage Elixir gym-safe?”\n• “My 9pm is too sweet”\n• “Office combos” / “night out” / “gym combos”\n• “Tell me about Liam Grey”\n• “What are the rules?”" };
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

    // day-of-week recommendation
    const day = DAYS.find(d => q.includes(d)) || (has("today") ? DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1] : null) || (has("tomorrow") ? DAYS[(new Date().getDay()) % 7] : null);
    if (day && (has("wear", "today", "tomorrow", "should i", "pick", "recommend", "what", day))) {
      const idx = DAYS.indexOf(day);
      if (idx <= 4) {
        const s = D.weeklySchedule[idx];
        return { src: "engine", text: `${s.day} is a ${s.type === "gym" ? "bouldering" : "cold-office"} day. Wear:\n\n${fmtCombo(comboById(s.comboId))}` };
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
      D.weeklySchedule.forEach(s => { const c = comboById(s.comboId); t += `\n${s.day} (${s.type === "gym" ? "Bouldering" : "Office"}) — ${c.name}\n   → ${c.application}`; });
      return { src: "engine", text: t };
    }

    // a specific combo by name
    const combo = D.combos.find(c => q.includes(c.name.toLowerCase().replace(/^the /, "")) || q.includes(c.name.toLowerCase()));
    if (combo) return { src: "engine", text: fmtCombo(combo) };

    // a specific bottle lookup
    const b = matchBottle(q);
    if (b) {
      const inCombos = D.combos.filter(c => c.bottles.includes(b.id));
      let t = `${b.name}${b.aka ? " (" + b.aka + ")" : ""}\n${b.profile}`;
      if (inCombos.length) t += "\n\nYou layer it in:\n" + inCombos.map(c => "• " + c.name).join("\n");
      if (D.gymBanned.includes(b.id)) t += "\n\n⚠️ On your gym ban list as a dominant scent.";
      return { src: "engine", text: t };
    }

    return null; // fall through to Claude (or canned message)
  }

  /* =======================================================================
     CLAUDE CLIENT (optional)
     ===================================================================== */
  function systemPrompt() {
    const bottles = D.collection.map(b => `- ${b.name}${b.aka ? " (" + b.aka + ")" : ""}: ${b.profile}`).join("\n");
    const combos = D.combos.map(c => `- [${D.sections[c.section].label}${c.gymSafe ? ", GYM-SAFE" : ""}] ${c.name}: ${c.vibe} APPLY: ${c.application}`).join("\n");
    const rules = D.rules.map(r => `- ${r.title}: ${r.text}`).join("\n");
    const sched = D.weeklySchedule.map(s => `${s.day} (${s.type}): ${comboById(s.comboId).name}`).join("; ");
    return `You are ${D.owner}'s personal fragrance consultant and master mixologist. Answer ONLY from his data below. Be concise, warm, and practical. Use spray counts and placement.

HARD RULE: ${D.guardrail}

ENVIRONMENTS:
- Office: ${D.environments.office.desc}
- Bouldering: ${D.environments.bouldering.desc}

OWNED BOTTLES:
${bottles}

LAYERING COMBOS:
${combos}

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
  const SUGGESTIONS = ["What do I wear today?", "Is Sauvage Elixir gym-safe?", "My 9pm is too sweet", "Office combos", "Show my week"];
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

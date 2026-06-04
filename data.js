/* =========================================================================
   Perfume Layering — single source of truth
   Edit this file to update your collection, combos, environment, or rules.
   Everything in the app (the offline expert engine AND the Claude system
   prompt) reads from this object, so you never have to update data twice.
   ========================================================================= */

const DATA = {
  owner: "Alfons",

  // --- Owned bottles -----------------------------------------------------
  collection: [
    { id: "rich-santal", name: "Emir Rich Santal", aka: "Le Labo Santal 33 dupe (Paris Corner, Factory Edition)",
      role: "fresh-woody", profile: "Smoother Santal 33 — iris/powdery focus, slightly softer projection than the original." },
    { id: "swy", name: "Stronger With You", aka: "Emporio Armani",
      role: "heavy-sweet", profile: "Heavy, nutty, chestnut/vanilla gourmand." },
    { id: "bir", name: "Born in Roma", aka: "Valentino (Original)",
      role: "fresh-woody", profile: "Sharp, metallic mineral salt, woody, violet leaf." },
    { id: "bir-intense", name: "Born in Roma Intense", aka: "Valentino",
      role: "heavy-sweet", profile: "Deeply aromatic — lavender, rich vanilla base." },
    { id: "liam-grey", name: "Lattafa Liam Grey", aka: "Clone of BDK Gris Charnel",
      role: "cozy", profile: "Cozy black tea, fig, cardamom, sandalwood." },
    { id: "fakhar-black", name: "Lattafa Fakhar Black", aka: "Clone of YSL Y EDP",
      role: "fresh-clean", profile: "Clean, sweet apple, sage, ginger, soapy blue." },
    { id: "adg", name: "Acqua di Gio", aka: "Giorgio Armani",
      role: "fresh-clean", profile: "Classic crisp, ozonic marine breeze, citrus." },
    { id: "lbi", name: "Light Blue Intense", aka: "Dolce & Gabbana",
      role: "fresh-clean", profile: "Ultra-salty, heavy marine, sharp grapefruit/citrus." },
    { id: "elixir", name: "Sauvage Elixir", aka: "Dior",
      role: "beast", profile: "Beast-mode, ultra-dense, licorice, hot spice, lavender." },
    { id: "eros", name: "Versace Eros", aka: "Versace",
      role: "loud-sweet", profile: "Playful, loud mint, green apple, ambient vanilla sweetness." },
    { id: "9pm", name: "Afnan 9pm", aka: "Afnan",
      role: "loud-sweet", profile: "Loud, ultra-sweet bubblegum, cinnamon, vanilla." },
    // Secondary / dupes
    { id: "layton", name: "Layton (dupe)", aka: "Scent Therapy", role: "secondary",
      profile: "Layton-style — sweet, spicy, apple/lavender crowd-pleaser." },
    { id: "jazz-club", name: "Jazz Club (dupe)", aka: "Scent Therapy", role: "secondary",
      profile: "Jazz Club-style — rum, tobacco, vanilla, warm/boozy." },
    { id: "724", name: "724 (dupe)", aka: "Scent Therapy", role: "secondary",
      profile: "724-style — clean white musk, aldehydic fresh laundry." },
    { id: "drakkar", name: "Drakkar Noir", aka: "Guy Laroche", role: "secondary",
      profile: "Classic 80s fougère — sharp, aromatic, woody-spicy." }
  ],

  // --- Environments ------------------------------------------------------
  environments: {
    office: {
      label: "Cold, enclosed office",
      desc: "Tight indoor space, consistently cold from heavy AC. Need polite projection so you don't choke out coworkers, but enough backbone to survive the cold air."
    },
    bouldering: {
      label: "Bouldering / climbing gym",
      desc: "Right after work. High exertion, sweaty, high body heat. Needs scents that transform cleanly without turning cloying, sour, or heavy."
    }
  },

  // --- Layering index ----------------------------------------------------
  // gymSafe = appropriate to wear on a bouldering day.
  combos: [
    // SECTION 1 — Cold, enclosed office (polite & professional)
    { id: "ultimate-professional", section: "office", name: "The Ultimate Professional",
      bottles: ["liam-grey", "rich-santal"], gymSafe: false,
      vibe: "Creamy, spicy black tea & smooth wood.",
      application: "2 sprays Liam Grey on skin + 1 spray Rich Santal on shirt collar." },
    { id: "soapy-blue-king", section: "office", name: "The Soapy Blue King",
      bottles: ["fakhar-black", "adg"], gymSafe: false,
      vibe: "Freshly-showered, crisp, clean, and reliable.",
      application: "1 spray Fakhar Black on lower chest (under shirt) + 2 sprays ADG on shoulders/clothes." },
    { id: "cozy-aromatic", section: "office", name: "The Cozy Aromatic",
      bottles: ["bir-intense", "adg"], gymSafe: false,
      vibe: "Comforting lavender, vanilla & sea breeze.",
      application: "1 light spray BIR Intense on back of neck + 2 sprays ADG on front of chest." },
    { id: "night-to-day", section: "office", name: "The Night-to-Day Safe Hack",
      bottles: ["swy", "adg"], gymSafe: false,
      vibe: "Breezy, airy, salted-gourmand skin scent.",
      application: "1 spray SWY on bare chest (under shirt) + 2 sprays ADG over the shirt." },
    { id: "ceo-scent", section: "office", name: "The CEO Scent",
      bottles: ["rich-santal", "bir"], gymSafe: false,
      vibe: "Crisp, paper-clean, upscale, and tailored.",
      application: "1 spray Valentino (Born in Roma) on chest + 2 sprays Rich Santal on shirt." },

    // SECTION 2 — Office-to-bouldering transitions (gym safe & heat reactive)
    { id: "gym-king", section: "gym", name: "The Gym King",
      bottles: ["lbi", "adg"], gymSafe: true,
      vibe: "Ultra-clean, oceanic, and highly athletic. Thrives on heavy sweat.",
      application: "2 sprays Light Blue Intense on skin (chest) + 2 sprays ADG on shirt shoulders in the morning. Let body heat reactivate them at the gym." },
    { id: "mineral-sport", section: "gym", name: "The Mineral Sport",
      bottles: ["bir", "adg"], gymSafe: true,
      vibe: "Modern, airy, upscale fresh-mineral trail.",
      application: "2 sprays Valentino (Born in Roma) on skin (neck) + 2 sprays ADG on shirt." },
    { id: "fresh-professional", section: "gym", name: "The Fresh Professional",
      bottles: ["fakhar-black", "lbi"], gymSafe: true,
      vibe: "Clean, soapy apple & heavy sea salt.",
      application: "1 light spray Fakhar Black on lower chest + 3 sprays Light Blue Intense on clothes." },

    // SECTION 3 — Casual & night-out (high projection / non-office)
    { id: "smoky-sweet-campfire", section: "night", name: "The Smoky-Sweet Campfire",
      bottles: ["swy", "rich-santal"], gymSafe: false,
      vibe: "Woody gourmand. Rich Santal's iris tempers SWY's heavy sweetness.",
      application: "1 spray SWY + 2 sprays Rich Santal directly over it." },
    { id: "clean-clubbing", section: "night", name: "The Clean Clubbing Upgrade",
      bottles: ["9pm", "rich-santal"], gymSafe: false,
      vibe: "Tones down synthetic bubblegum into a luxury, high-end niche profile.",
      application: "1 heavy spray Afnan 9pm + 2 sprays Rich Santal over it." },
    { id: "dark-spicy-fresh", section: "night", name: "The Dark & Spicy Fresh",
      bottles: ["lbi", "elixir"], gymSafe: false,
      vibe: "Mysterious, ultra-masculine summer evening trail.",
      application: "1 spray Dior Elixir on skin. Let dry for 3 minutes, then 2-3 sprays Light Blue Intense over it." },
    { id: "fresh-spicy-blue", section: "night", name: "The Fresh-Spicy Blue",
      bottles: ["elixir", "eros"], gymSafe: false,
      vibe: "High contrast cold mint and hot heavy spices.",
      application: "1 spray Dior Elixir + 2 sprays Versace Eros right on top." },
    { id: "cozy-spicy-amber", section: "night", name: "The Cozy Spicy Amber",
      bottles: ["swy", "elixir"], gymSafe: false,
      vibe: "Ultimate beast-mode cold winter night scent.",
      application: "1 spray Elixir + 1 spray SWY (max 2 total sprays)." }
  ],

  sections: {
    office: { label: "Cold Office", emoji: "❄️", tagline: "Polite & professional" },
    gym:    { label: "Office → Bouldering", emoji: "🧗", tagline: "Gym safe & heat reactive" },
    night:  { label: "Casual & Night-Out", emoji: "🌙", tagline: "High projection / non-office" }
  },

  // --- Core rules --------------------------------------------------------
  rules: [
    { title: "Trap the heavy juice",
      text: "Always spray heavy/sweet scents (SWY, Fakhar Black, BIR Intense, Elixir) on bare skin UNDER clothes." },
    { title: "Project the freshness",
      text: "Always spray fresh/woody elements (ADG, Born in Roma, Rich Santal, Light Blue Intense) on top of outer clothing so they trail cleanly in cold office air or gym environments." },
    { title: "Gym bans",
      text: "Never wear Dior Sauvage Elixir, Versace Eros, Afnan 9pm, or Stronger With You as dominant scents on bouldering days." }
  ],

  // Bottles banned as the DOMINANT scent on bouldering days.
  gymBanned: ["elixir", "eros", "9pm", "swy"],

  // --- Default Mon–Fri rotation (Tue + Thu = bouldering) -----------------
  weeklySchedule: [
    { day: "Monday",    type: "office", comboId: "ultimate-professional" },
    { day: "Tuesday",   type: "gym",    comboId: "gym-king" },
    { day: "Wednesday", type: "office", comboId: "ceo-scent" },
    { day: "Thursday",  type: "gym",    comboId: "mineral-sport" },
    { day: "Friday",    type: "office", comboId: "soapy-blue-king" }
  ],

  // Hard guardrail surfaced to the AI and the UI.
  guardrail: "Only ever recommend bottles Alfons already owns (listed in collection) and the predefined combos. Never suggest a fragrance he does not own unless he explicitly asks for shopping/buying recommendations."
};

// Make available to both classic scripts and any module context.
if (typeof window !== "undefined") window.DATA = DATA;

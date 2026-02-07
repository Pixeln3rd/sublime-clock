(() => {
  const $wrap = document.getElementById("wrap");
  const $time = document.getElementById("time");
  const $date = document.getElementById("date");

  const $help = document.getElementById("help");
  const $helpBtn = document.getElementById("helpBtn");
  const $closeHelp = document.getElementById("closeHelp");

  const $settings = document.getElementById("settings");
  const $settingsBtn = document.getElementById("settingsBtn");
  const $closeSettings = document.getElementById("closeSettings");

  const $toggleSeconds = document.getElementById("toggleSeconds");
  const $toggle24h = document.getElementById("toggle24h");
  const $toggleDate = document.getElementById("toggleDate");
  const $themeSelect = document.getElementById("themeSelect");
  const $posSelect = document.getElementById("posSelect");
  const $resetBtn = document.getElementById("resetBtn");

  const STORAGE_KEY = "sublimeClock:v2";

  const THEMES = {
    midnight: {
      name: "Midnight",
      vars: {
        "--bg": "#000000",
        "--bg2": "#0b1020",
        "--fg": "#ffffff",
        "--muted": "rgba(255,255,255,.72)",
        "--shadow": "rgba(0,0,0,.65)",
        "--panel": "rgba(20,20,20,.92)",
        "--panelBorder": "rgba(255,255,255,.14)",
        "--btn": "rgba(255,255,255,.08)",
        "--btnHover": "rgba(255,255,255,.14)",
        "--accent": "rgba(255,255,255,.18)"
      }
    },
    paper: {
      name: "Paper",
      vars: {
        "--bg": "#f6f6f6",
        "--bg2": "#ffffff",
        "--fg": "#121212",
        "--muted": "rgba(0,0,0,.62)",
        "--shadow": "rgba(0,0,0,.12)",
        "--panel": "rgba(255,255,255,.92)",
        "--panelBorder": "rgba(0,0,0,.10)",
        "--btn": "rgba(0,0,0,.06)",
        "--btnHover": "rgba(0,0,0,.10)",
        "--accent": "rgba(0,0,0,.14)"
      }
    },
    neon: {
      name: "Neon",
      vars: {
        "--bg": "#02010a",
        "--bg2": "#12002b",
        "--fg": "#eaffff",
        "--muted": "rgba(234,255,255,.72)",
        "--shadow": "rgba(0,0,0,.75)",
        "--panel": "rgba(10,6,24,.92)",
        "--panelBorder": "rgba(170,255,255,.16)",
        "--btn": "rgba(170,255,255,.08)",
        "--btnHover": "rgba(170,255,255,.14)",
        "--accent": "rgba(170,255,255,.18)"
      }
    },
    sunset: {
      name: "Sunset",
      vars: {
        "--bg": "#120014",
        "--bg2": "#2b0a30",
        "--fg": "#fff0fb",
        "--muted": "rgba(255,240,251,.72)",
        "--shadow": "rgba(0,0,0,.7)",
        "--panel": "rgba(22,8,24,.92)",
        "--panelBorder": "rgba(255,180,220,.16)",
        "--btn": "rgba(255,180,220,.08)",
        "--btnHover": "rgba(255,180,220,.14)",
        "--accent": "rgba(255,180,220,.18)"
      }
    }
  };

  const defaultState = {
    showSeconds: true,
    hour24: false,
    showDate: true,
    theme: "midnight",
    position: "center" // center, tl, tr, bl, br
  };

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      const parsed = JSON.parse(raw);
      return { ...defaultState, ...parsed };
    } catch {
      return { ...defaultState };
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function applyTheme(themeKey) {
    const theme = THEMES[themeKey] ? themeKey : defaultState.theme;
    state.theme = theme;

    const vars = THEMES[theme].vars;
    Object.keys(vars).forEach((k) => {
      document.documentElement.style.setProperty(k, vars[k]);
    });

    // keep browser theme-color roughly in sync (simple approach)
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", vars["--bg"]);
  }

  function applyPosition(posKey) {
    const pos = ["center", "tl", "tr", "bl", "br"].includes(posKey) ? posKey : "center";
    state.position = pos;

    $wrap.classList.remove("pos-center", "pos-tl", "pos-tr", "pos-bl", "pos-br");
    $wrap.classList.add(`pos-${pos}`);
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatTime(d) {
    const h = d.getHours();
    const m = d.getMinutes();
    const s = d.getSeconds();

    if (state.hour24) {
      return state.showSeconds
        ? `${pad2(h)}:${pad2(m)}:${pad2(s)}`
        : `${pad2(h)}:${pad2(m)}`;
    }

    const hour12 = ((h + 11) % 12) + 1;
    const ampm = h >= 12 ? "PM" : "AM";
    return state.showSeconds
      ? `${hour12}:${pad2(m)}:${pad2(s)} ${ampm}`
      : `${hour12}:${pad2(m)} ${ampm}`;
  }

  function formatDate(d) {
    return d.toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function render() {
    const now = new Date();
    const t = formatTime(now);

    $time.textContent = t;

    if (state.showDate) {
      $date.textContent = formatDate(now);
      $date.style.display = "";
    } else {
      $date.style.display = "none";
    }

    document.title = `Sublime Clock — ${t}`;
  }

  // precise tick (no drift)
  function scheduleTick() {
    render();
    const now = new Date();
    const msUntilNextSecond = 1000 - now.getMilliseconds();
    window.setTimeout(scheduleTick, msUntilNextSecond);
  }

  function setPanel(panelEl, show) {
    panelEl.classList.toggle("hidden", !show);
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  }

  function syncUIFromState() {
    $toggleSeconds.checked = !!state.showSeconds;
    $toggle24h.checked = !!state.hour24;
    $toggleDate.checked = !!state.showDate;
    $themeSelect.value = state.theme;
    $posSelect.value = state.position;
  }

  function applyState() {
    applyTheme(state.theme);
    applyPosition(state.position);
    syncUIFromState();
    saveState();
    render();
  }

  // Wire UI events
  $helpBtn.addEventListener("click", () => setPanel($help, true));
  $closeHelp.addEventListener("click", () => setPanel($help, false));
  $help.addEventListener("click", (e) => { if (e.target === $help) setPanel($help, false); });

  $settingsBtn.addEventListener("click", () => setPanel($settings, true));
  $closeSettings.addEventListener("click", () => setPanel($settings, false));
  $settings.addEventListener("click", (e) => { if (e.target === $settings) setPanel($settings, false); });

  $toggleSeconds.addEventListener("change", () => {
    state.showSeconds = $toggleSeconds.checked;
    saveState(); render();
  });
  $toggle24h.addEventListener("change", () => {
    state.hour24 = $toggle24h.checked;
    saveState(); render();
  });
  $toggleDate.addEventListener("change", () => {
    state.showDate = $toggleDate.checked;
    saveState(); render();
  });

  $themeSelect.addEventListener("change", () => {
    applyTheme($themeSelect.value);
    saveState(); render();
  });

  $posSelect.addEventListener("change", () => {
    applyPosition($posSelect.value);
    saveState();
  });

  $resetBtn.addEventListener("click", () => {
    state = { ...defaultState };
    applyState();
  });

  // Keyboard shortcuts (ignore if a select is focused)
  window.addEventListener("keydown", (e) => {
    const tag = (document.activeElement && document.activeElement.tagName || "").toLowerCase();
    if (tag === "select" || tag === "input" || tag === "textarea") return;

    if (e.key === "Escape") {
      setPanel($help, false);
      setPanel($settings, false);
      return;
    }

    const k = e.key.toLowerCase();
    if (k === "f") toggleFullscreen();
    if (k === "s") { state.showSeconds = !state.showSeconds; applyState(); }
    if (k === "t") { state.hour24 = !state.hour24; applyState(); }
    if (k === "d") { state.showDate = !state.showDate; applyState(); }
    if (k === "?") setPanel($help, true);
  });

  // Start
  applyState();
  scheduleTick();
})();

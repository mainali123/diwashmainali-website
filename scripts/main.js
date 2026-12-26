document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const find = (selector) => document.querySelector(selector);
  find("#theme").onclick = () => {
    const dark = root.classList.toggle("dark");
    try {
      localStorage.theme = dark ? "dark" : "light";
    } catch {}
    window.dispatchEvent(new Event("themechange"));
  };
  const menu = find("#menu");
  function toggleMenu(open) {
    find("nav").classList.toggle("open", open);
    menu.setAttribute("aria-expanded", open);
    menu.textContent = open ? "×" : "☰";
  }
  menu.onclick = () =>
    toggleMenu(menu.getAttribute("aria-expanded") === "false");
  find("nav").onclick = () => toggleMenu(false);
  const intro = find(".intro");
  let timers = [];
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    intro.hidden = true;
    intro.querySelectorAll("canvas").forEach((el) => el.remove());
  }
  function snapshot() {
    if (intro.hidden) return;
    const scene = find("header canvas");
    for (const panel of intro.querySelectorAll("i")) {
      const still = document.createElement("canvas");
      still.width = Math.min(900, scene.width);
      still.height = (still.width * scene.height) / scene.width;
      const context = still.getContext("2d");
      context.drawImage(scene, 0, 0, still.width, still.height);
      const margin = (40 * still.width) / scene.clientWidth;
      for (const layer of document.querySelectorAll(".ridge")) {
        context.drawImage(
          layer,
          -margin,
          still.height * 0.42,
          still.width + margin * 2,
          still.height * 0.58,
        );
      }
      panel.replaceChildren(still);
    }
  }
  addEventListener("terrainready", snapshot);
  function play() {
    stop();
    intro.hidden = false;
    snapshot();
    find(".intro strong").animate(
      [
        { transform: "scale(1.14)", opacity: 0 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 850, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
    timers.push(setTimeout(stop, 1590));
  }
  intro.querySelector("button").onclick = stop;
  find("#replay").onclick = play;
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      stop();
      toggleMenu(false);
    }
    if (e.key === "Tab" && !intro.hidden) stop();
  });
  try {
    if (
      !location.hash &&
      !sessionStorage.seen &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      play();
    sessionStorage.seen = "1";
  } catch {}
  // Interactive project tech-stack filtering
  const cards = Array.from(document.querySelectorAll(".project-card"));
  const statusEl = document.getElementById("stack-status");
  const allChips = Array.from(
    document.querySelectorAll("#products .stack-chip"),
  );
  let activeStack = "all";

  function applyStackFilter(stack) {
    activeStack = stack === activeStack && stack !== "all" ? "all" : stack;
    const shown = [];

    cards.forEach((card) => {
      const stacks = (card.dataset.stacks || "").split(",");
      const match = activeStack === "all" || stacks.includes(activeStack);
      card.classList.toggle("is-hidden", !match);
      if (match) shown.push(card);
    });

    allChips.forEach((chip) => {
      const isMatch = chip.dataset.stack === activeStack;
      chip.classList.toggle("is-active", isMatch);
      chip.setAttribute("aria-pressed", String(isMatch));
    });

    if (statusEl) {
      statusEl.textContent =
        activeStack === "all"
          ? `${shown.length} projects`
          : `${shown.length} matching ${activeStack}`;
    }
  }

  allChips.forEach((chip) => {
    chip.setAttribute("aria-pressed", String(chip.dataset.stack === "all"));
    chip.addEventListener("click", () => {
      applyStackFilter(chip.dataset.stack || "all");
    });
  });

  // GitHub contribution heatmap
  const contribData = window.GH_CONTRIBUTIONS;
  const gridEl = document.getElementById("contrib-grid");
  const readoutEl = document.getElementById("contrib-readout");
  if (contribData && gridEl) {
    const totalEl = document.getElementById("contrib-total");
    const reposEl = document.getElementById("contrib-repos");
    if (totalEl) totalEl.textContent = contribData.total.toLocaleString();
    if (reposEl) reposEl.textContent = String(contribData.repos);

    const frag = document.createDocumentFragment();
    const months = document.querySelector(".contrib-months");
    const monthName = new Intl.DateTimeFormat("en", {
      month: "short",
      timeZone: "UTC",
    });
    for (const [index, week] of contribData.weeks.entries()) {
      const first = week.find(([date]) => date.endsWith("-01"));
      if (first && months) {
        const label = document.createElement("span");
        label.textContent = monthName.format(new Date(first[0]));
        label.style.gridColumn = String(index + 1);
        months.append(label);
      }
      for (const [date, count, level] of week) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.tabIndex = -1;
        cell.className = `contrib-cell c-l${level}`;
        cell.dataset.date = date;
        cell.dataset.count = String(count);
        cell.title = `${count} contribution${count === 1 ? "" : "s"} on ${date}`;
        frag.appendChild(cell);
      }
    }
    gridEl.appendChild(frag);

    const cells = gridEl.children;
    let current = cells.length - 1;
    cells[current].tabIndex = 0;
    gridEl.parentElement.scrollLeft = gridEl.scrollWidth;
    const inspect = (event) => {
      const cell = event.target.closest(".contrib-cell");
      if (cell && readoutEl) readoutEl.textContent = cell.title;
    };
    for (const name of ["mouseover", "focusin", "click"]) {
      gridEl.addEventListener(name, inspect);
    }
    gridEl.addEventListener("focusin", ({ target }) => {
      cells[current].tabIndex = -1;
      current = Array.prototype.indexOf.call(cells, target);
      target.tabIndex = 0;
    });
    gridEl.addEventListener("keydown", (event) => {
      const delta = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
      if (!Object.hasOwn(delta, event.key)) return;
      event.preventDefault();
      cells[current + delta[event.key]]?.focus();
    });
  }

  // Dynamic live logs
  const logStream = document.getElementById("log-stream");
  const logToggle = document.getElementById("log-toggle");
  const logLiveBadge = document.getElementById("log-live-badge");
  const logFilterBtns = Array.from(
    document.querySelectorAll("[data-log-filter]"),
  );

  if (logStream) {
    const sampleEvents = [
      ["EDGE", "enigma-edge", "verified challenge token · 200 OK (11ms)"],
      ["API", "pustakalaya", "GET /api/v1/library/sync · 200 OK (18ms)"],
      [
        "PIPE",
        "misinfonepal",
        "prefect flow indexed 14 articles -> meilisearch",
      ],
      ["API", "mobile-gateway", "GET /v2/feed/top · 200 OK (9ms)"],
      ["EDGE", "anubis-guard", "bot heuristic passed · ip allowed"],
      ["PIPE", "ekantipur-nlp", "tokenization batch complete · 0 errors"],
      ["API", "pustakalaya", "POST /api/v1/cards/review · 204 No Content"],
      ["EDGE", "enigma-edge", "rate-limit window clean · 0.02% blocked"],
    ];
    let logPaused = false;
    let logFilter = "all";
    let eventIdx = 0;
    const logClock = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kathmandu",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    function appendLog(entry, time = new Date()) {
      const [lvl, svc, msg] = entry;
      const line = document.createElement("div");
      line.className = "log-line";
      line.dataset.lvl = lvl;
      if (logFilter !== "all" && lvl !== logFilter) {
        line.style.display = "none";
      }
      line.innerHTML = `<span class="log-time">${logClock.format(time)}</span><span class="log-lvl lvl-${lvl}">${lvl}</span><span class="log-svc">${svc}</span><span class="log-msg">${msg}</span>`;
      logStream.appendChild(line);
      while (logStream.children.length > 28) {
        logStream.removeChild(logStream.firstChild);
      }
      logStream.scrollTop = logStream.scrollHeight;
    }

    // Seed initial lines
    for (let i = 4; i >= 0; i--) {
      appendLog(
        sampleEvents[eventIdx++ % sampleEvents.length],
        new Date(Date.now() - i * 2600),
      );
    }

    setInterval(() => {
      if (logPaused || document.hidden || !find("#logs").open) return;
      appendLog(sampleEvents[eventIdx++ % sampleEvents.length]);
    }, 2600);

    if (logToggle) {
      logToggle.addEventListener("click", () => {
        logPaused = !logPaused;
        logToggle.textContent = logPaused ? "Resume" : "Pause";
        logToggle.setAttribute("aria-pressed", String(logPaused));
        if (logLiveBadge) {
          logLiveBadge.textContent = logPaused ? "PAUSED" : "LIVE";
          logLiveBadge.classList.toggle("is-paused", logPaused);
        }
      });
    }

    logFilterBtns.forEach((btn) => {
      btn.setAttribute(
        "aria-pressed",
        String(btn.dataset.logFilter === logFilter),
      );
      btn.addEventListener("click", () => {
        logFilter = btn.dataset.logFilter || "all";
        logFilterBtns.forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", String(b === btn));
        });
        Array.from(logStream.children).forEach((line) => {
          line.style.display =
            logFilter === "all" || line.dataset.lvl === logFilter ? "" : "none";
        });
        logStream.scrollTop = logStream.scrollHeight;
      });
    });
  }
});

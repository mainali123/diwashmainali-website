document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  let dark = root.classList.contains("dark");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const { gsap, ScrollTrigger } = window;
  const canAnimate = () => motion.matches && gsap;
  const interactions = new Set();
  function track(animation, cleanup) {
    interactions.add(animation);
    const forget = () => {
      interactions.delete(animation);
      cleanup?.();
    };
    return animation.eventCallback("onComplete", forget).eventCallback("onInterrupt", forget);
  }
  motion.addEventListener("change", () => {
    if (!motion.matches) interactions.forEach((animation) => animation.progress(1));
  });

  // Theme toggle with Sharingan spin & iris ripple animation
  const themeBtn = document.getElementById("theme-toggle");
  const themeLabel = themeBtn ? themeBtn.querySelector(".theme-label") : null;
  const eyePattern = themeBtn ? themeBtn.querySelector(".eye-pattern") : null;
  const sharinganIcon = themeBtn ? themeBtn.querySelector(".sharingan-icon") : null;
  let sharinganAngle = 0;

  function syncThemeUI() {
    if (!themeBtn) return;
    themeBtn.setAttribute("aria-pressed", String(dark));
    if (themeLabel) themeLabel.textContent = dark ? "Light" : "Dark";
  }
  syncThemeUI();
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      dark = root.classList.toggle("dark");
      syncThemeUI();
      try {
        localStorage.setItem("theme", dark ? "dark" : "light");
      } catch {}

      if (canAnimate()) {
        sharinganAngle += dark ? 360 : -360;
        if (eyePattern) {
          track(
            gsap.to(eyePattern, {
              rotation: sharinganAngle,
              svgOrigin: "12 12",
              duration: 0.62,
              ease: "power3.out",
              overwrite: "auto",
            })
          );
        }
        if (sharinganIcon) {
          track(
            gsap.fromTo(
              sharinganIcon,
              { scale: 1 },
              {
                scale: 1.24,
                duration: 0.16,
                yoyo: true,
                repeat: 1,
                ease: "power2.out",
                overwrite: "auto",
              }
            )
          );
        }

        // Crimson iris pulse radiating from the toggle button
        const rect = (sharinganIcon || themeBtn).getBoundingClientRect();
        const ripple = document.createElement("span");
        ripple.className = "sharingan-ripple";
        ripple.style.left = `${rect.left + rect.width / 2}px`;
        ripple.style.top = `${rect.top + rect.height / 2}px`;
        document.body.appendChild(ripple);
        track(
          gsap.fromTo(
            ripple,
            { scale: 0.5, opacity: 0.9 },
            {
              scale: 14,
              opacity: 0,
              duration: 0.52,
              ease: "power2.out",
            }
          ),
          () => ripple.remove()
        );
      }
    });
  }

  // Kathmandu live clock
  const timeEl = document.getElementById("ktm-clock");
  if (timeEl) {
    const clock = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kathmandu",
      hour: "2-digit",
      minute: "2-digit",
    });
    const updateClock = () => (timeEl.textContent = clock.format(new Date()));
    updateClock();
    setInterval(updateClock, 10000);
  }

  // Interactive project tech-stack filtering
  const cards = Array.from(document.querySelectorAll(".project-card"));
  const statusEl = document.getElementById("stack-status");
  const allChips = Array.from(
    document.querySelectorAll("#products .stack-chip")
  );
  let activeStack = "all";

  function applyStackFilter(stack) {
    activeStack = stack === activeStack && stack !== "all" ? "all" : stack;
    const shown = [];
    const before = new Map();
    if (canAnimate()) {
      for (const card of cards) {
        if (card.offsetWidth) before.set(card, card.getBoundingClientRect());
      }
      gsap.killTweensOf(cards);
      gsap.set(cards, { clearProps: "transform,opacity" });
    }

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

    if (canAnimate()) {
      const after = shown.map((card) => card.getBoundingClientRect());
      shown.forEach((card, i) => {
        const prev = before.get(card);
        track(gsap.fromTo(card, {
          x: prev ? prev.left - after[i].left : 0,
          y: prev ? prev.top - after[i].top : 10,
          opacity: prev ? 1 : 0,
        }, {
          x: 0, y: 0, opacity: 1, duration: 0.34,
          delay: prev ? 0 : i * 0.035, ease: "power3.out",
          clearProps: "opacity,transform",
        }));
      });
      ScrollTrigger?.refresh();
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
    const monthName = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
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
    let highlighted;
    function highlight(cell) {
      if (highlighted === cell || !canAnimate()) return;
      if (highlighted) {
        track(gsap.to(highlighted, { scale: 1, duration: 0.16, overwrite: true, clearProps: "transform" }));
      }
      highlighted = cell;
      if (cell) track(gsap.to(cell, { scale: 1.22, duration: 0.18, overwrite: true, ease: "back.out(1.4)" }));
    }
    gridEl.addEventListener("pointerleave", () => highlight(null));
    gridEl.addEventListener("focusout", () => highlight(null));
    motion.addEventListener("change", () => {
      if (highlighted) gsap.set(highlighted, { clearProps: "transform" });
      highlighted = null;
    });
    const inspect = (event) => {
      const cell = event.target.closest(".contrib-cell");
      if (cell) highlight(cell);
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

  // Interactive mascot quack
  const mascotBtn = document.getElementById("mascot-btn");
  const mascotBubble = document.getElementById("mascot-bubble");
  const quacks = [
    "quack.sh",
    "go build ./...",
    "enigma: 0 bots",
    "pg18: healthy",
    "ktm: online",
  ];
  let quack;
  let qIdx = 0;
  if (mascotBtn) {
    mascotBtn.addEventListener("click", () => {
      qIdx = (qIdx + 1) % quacks.length;
      if (mascotBubble) mascotBubble.textContent = quacks[qIdx];
      if (!canAnimate()) return;
      const duck = mascotBtn.querySelector(".mascot-svg");
      quack?.kill();
      quack = track(gsap.timeline()
        .to(duck, { scaleY: 0.88, y: 2, rotation: 3, duration: 0.08 })
        .to(duck, { scaleY: 1.06, y: -7, rotation: -9, duration: 0.16, ease: "power2.out" })
        .fromTo(mascotBubble, { opacity: 0.4, x: -4 },
          { opacity: 1, x: 0, duration: 0.22, clearProps: "transform,opacity" }, "<")
        .to(duck, { scaleY: 1, y: 0, rotation: 0, duration: 0.32, ease: "back.out(2)", clearProps: "transform" }));
    });
  }

  function animatePortrait(frame) {
    const [left, right] = frame.querySelectorAll(".hair");
    const eyes = frame.querySelector(".avatar-blink");
    let elapsed = 0;
    let blink;
    let visible = false;
    function scheduleBlink() {
      blink = gsap.timeline({ delay: gsap.utils.random(2.4, 5.8), onComplete: scheduleBlink });
      function closeEyes(delay) {
        blink.to(eyes, { opacity: 1, duration: 0.065, delay, ease: "power2.in" })
          .to(eyes, { opacity: 0, duration: 0.115, delay: 0.065, ease: "power2.out" });
      }
      closeEyes(0);
      if (Math.random() < 0.16) closeEyes(0.13);
    }
    // Displacement grows with distance from each diagonal hairline.
    // The roots stay pinned while the two ends catch the same gust a beat apart.
    function wind(_, delta) {
      elapsed += Math.min(delta, 50) / 1000;
      const gust = (t) => 0.028 * Math.sin(t * 1.55) + 0.009 * Math.sin(t * 2.7);
      const a = -gust(elapsed);
      const b = gust(elapsed - 0.38);
      left.style.transform = `matrix(${1+a},0,${-0.306*a},1,0,0)`;
      right.style.transform = `matrix(${1+b},0,${-0.466*b},1,0,0)`;
    }
    function sync() {
      const active = visible && !document.hidden;
      if (active && !blink) scheduleBlink();
      blink?.paused(!active);
      if (active) gsap.ticker.add(wind);
      else gsap.ticker.remove(wind);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(frame);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      gsap.ticker.remove(wind);
      blink?.kill();
      eyes.style.opacity = "";
      left.style.transform = right.style.transform = "";
    };
  }

  if (gsap) {
    if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
    let entered = false;
    gsap.matchMedia().add(motion.media, () => {
      if (!entered && window.scrollY === 0) {
        gsap.timeline({ defaults: { ease: "power3.out", clearProps: "transform,opacity" } })
          .from(".location-pill, .hero h1, .hero-lead, .hero-actions", {
            opacity: 0, y: 14, duration: 0.54, stagger: 0.065,
          })
          .from(".hero-visual", { opacity: 0, scale: 0.97, y: 8, duration: 0.68 }, 0.06);
      }
      entered = true;
      if (ScrollTrigger) {
        document.querySelectorAll(".section-head, .md-card").forEach((element) => {
          if (element.getBoundingClientRect().top < innerHeight) return;
          gsap.from(element, {
            y: 14, opacity: 0, duration: 0.48, ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: element, start: "top 96%", once: true },
          });
        });
      }
      return animatePortrait(document.querySelector(".avatar-frame"));
    });
  }

  // Dynamic live logs
  const logStream = document.getElementById("log-stream");
  const logToggle = document.getElementById("log-toggle");
  const logLiveBadge = document.getElementById("log-live-badge");
  const logFilterBtns = Array.from(
    document.querySelectorAll("[data-log-filter]")
  );

  if (logStream) {
    const sampleEvents = [
      ["EDGE", "enigma-edge", "verified challenge token · 200 OK (11ms)"],
      ["API", "pustakalaya", "GET /api/v1/library/sync · 200 OK (18ms)"],
      ["PIPE", "misinfonepal", "prefect flow indexed 14 articles -> meilisearch"],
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

    function appendLog(entry, time = new Date(), live = true) {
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
      if (canAnimate() && live && line.style.display !== "none" && logStream.getBoundingClientRect().top < innerHeight && logStream.getBoundingClientRect().bottom > 0) {
        track(gsap.from(line, { opacity: 0, y: 5, duration: 0.3, ease: "power2.out", clearProps: "transform,opacity" }));
      }
    }

    // Seed initial lines
    for (let i = 4; i >= 0; i--) {
      appendLog(sampleEvents[eventIdx++ % sampleEvents.length], new Date(Date.now() - i * 2600), false);
    }

    setInterval(() => {
      if (logPaused || document.hidden) return;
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
      btn.setAttribute("aria-pressed", String(btn.dataset.logFilter === logFilter));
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

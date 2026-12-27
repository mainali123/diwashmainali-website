(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement,
    page = document.body.dataset.page,
    data = window.GH_CONTRIBUTIONS;
  const ne = localStorage.language === "ne",
    t = (a, b) => (ne ? b : a);
  root.lang = ne ? "ne" : "en";
  root.classList.toggle("light", localStorage.theme === "light");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let sound = false,
    audio;
  function ping() {
    if (!sound || !window.AudioContext) return;
    audio ??= new AudioContext();
    const o = audio.createOscillator(),
      g = audio.createGain(),
      now = audio.currentTime;
    o.frequency.setValueAtTime(620, now);
    o.frequency.exponentialRampToValueAtTime(270, now + 0.07);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(now + 0.09);
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("a,button")) ping();
  });
  const panel = document.createElement("dialog");
  document.body.append(panel);
  function show(title, html) {
    panel.innerHTML = '<button id="close" aria-label="Close">×</button>' + html;
    panel.setAttribute("aria-label", title);
    if (!panel.open) panel.showModal();
    $("#close").onclick = () => panel.close();
    panel.scrollTop = 0;
  }
  panel.onclick = (e) => {
    if (e.target === panel && !panel.matches(":hover")) panel.close();
  };
  const names = ["Enigma", "Pustakalaya", "MisinfoNepal"];
  const stories = [
    [
      t(
        "A signup form and a checkout have different costs when a bot gets through. Enigma lets you decide where to ask for verification.",
        "खाता खोल्दा र भुक्तानी गर्दा जोखिम फरक हुन्छ। Enigma मा प्रत्येक बाटोका लागि छुट्टै जाँच राख्न सकिन्छ।",
      ),
      t(
        "A widget collects a verification token. Your server checks it before accepting the request. The traffic log shows which rules fired.",
        "विजेटले दिएको टोकन सर्भरले जाँच्छ। ट्राफिक लगमा कुन नियम लागू भयो हेर्न सकिन्छ।",
      ),
      "Go · Docker",
    ],
    [
      t(
        "A passage you marked in a paper should be as easy to find as a line in a book. I built one library for both, and for comics.",
        "पुस्तक, शोधपत्र र कमिक्स एउटै ठाउँमा पढ्न र मन परेका हरफ फेरि भेट्न पुस्तकालय बनाएँ।",
      ),
      t(
        "Open a document, highlight a passage and return to it from your library. A Next.js reader talks to a Go service backed by PostgreSQL.",
        "पढ्दा हरफ छान्नुहोस् र पछि आफ्नै सङ्ग्रहबाट त्यही ठाउँमा फर्कनुहोस्।",
      ),
      "Next.js · Go · PostgreSQL · Docker",
    ],
    [
      t(
        "When several outlets report the same event, the differences are easy to miss in a chronological feed.",
        "धेरै पत्रिकाले एउटै घटनाबारे लेख्दा समयक्रममा राखिएका समाचारबीचको फरक छुट्न सक्छ।",
      ),
      t(
        "MisinfoNepal groups related reports from 36+ sources so readers can compare headlines side by side. Nepal News brings the same project to Android.",
        "३६ भन्दा बढी स्रोतका समाचार घटनाअनुसार समूहमा राखिन्छन्। यही सेवा एन्ड्रोइडमा Nepal News नामले उपलब्ध छ।",
      ),
      "Python · Go · Next.js · Android",
    ],
  ];
  function story(i) {
    const tile = all("a.tile")[i],
      src = tile.querySelector("canvas");
    const r = src.getBoundingClientRect();
    show(
      names[i],
      '<img class="art" alt=""><h2>' +
        names[i] +
        "</h2><p>" +
        stories[i][0] +
        "</p><p>" +
        stories[i][1] +
        "</p><figcaption>" +
        stories[i][2] +
        '</figcaption><br><a href="' +
        tile.href +
        '">' +
        t("Visit site", "वेबसाइट") +
        " ↗</a>" +
        (i === 2 ? $(".android").outerHTML : ""),
    );
    const art = $(".art");
    art.src = root.classList.contains("has-3d")
      ? src.toDataURL()
      : "images/projects/icon-" + i + ".webp";
    if (!reduced.matches && r.bottom > 0 && r.top < innerHeight) {
      const a = art.getBoundingClientRect();
      art.animate(
        [
          {
            transform:
              "translate(" +
              (r.x - a.x + (r.width - a.width) / 2) +
              "px," +
              (r.y - a.y + (r.height - a.height) / 2) +
              "px) scale(" +
              r.width / a.width +
              ")",
          },
          { transform: "none" },
        ],
        { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
    }
  }
  function linkTo(url, title, container) {
    const a = document.createElement("a");
    a.href = url;
    a.textContent = title + " ↗";
    a.className = "row";
    container.append(a);
  }
  const pages = {
    now: t("Now", "अहिले"),
    uses: t("Uses", "औजार"),
    lab: t("Lab", "प्रयोग"),
    writing: t("Writing", "लेख"),
  };
  function repos(el) {
    data.projects.forEach((p) => linkTo(p.url, p.name, el));
  }
  if (page) {
    const out = $("#content");
    $("h1").textContent = pages[page] || "404";
    if (page === "now") {
      out.innerHTML =
        "<p>" +
        t(
          "I build Enigma, Pustakalaya and MisinfoNepal. My research looks at where people build in Nepal and how Nepali news changes over time.",
          "म Enigma, Pustakalaya र MisinfoNepal बनाउँछु। मेरो अनुसन्धान नेपालका बस्ती र समाचारको भाषामा केन्द्रित छ।",
        ) +
        "</p><h2>" +
        t("Recently updated on GitHub", "हालै अद्यावधिक गरिएका काम") +
        "</h2>";
      repos(out);
    }
    if (page === "writing")
      data.posts.forEach(([name, url]) => linkTo(url, name, out));
    if (page === "uses")
      out.innerHTML = [
        "Go · Docker",
        "TypeScript · Next.js",
        "Python · DuckDB · Parquet",
        "Three.js · WebGL",
      ]
        .map(
          (v, i) =>
            '<div class="row">' +
            v +
            "</div><p>" +
            t(
              [
                "Services and deployment",
                "Web applications",
                "Research and geospatial analysis",
                "Sculptures on this site",
              ][i],
              [
                "सर्भर र डिप्लोयमेन्ट",
                "वेब एप",
                "अनुसन्धान र भौगोलिक विश्लेषण",
                "यस साइटका त्रिआयामिक आकृति",
              ][i],
            ) +
            "</p>",
        )
        .join("");
    if (page === "lab" || page === "404") {
      if (page === "404") $("h1").hidden = true;
      out.innerHTML =
        '<div class="play"></div><p>' +
        (page === "404"
          ? t(
              "Page missing. Pull the numbers apart or click to break them.",
              "पृष्ठ भेटिएन। अङ्क तान्नुहोस् वा फुटाउन थिच्नुहोस्।",
            )
          : t(
              "Drag to throw. Click the empty space to drop another sculpture.",
              "तान्नुहोस् र छोड्नुहोस्। अर्को आकृति थप्न खाली ठाउँमा थिच्नुहोस्।",
            )) +
        '</p><button onclick="location.reload()">' +
        t("Reset", "फेरि सुरु") +
        " ↻</button>";
    }
  } else {
    if (ne) {
      const translate = (s, values) =>
        all(s).forEach((el, i) => (el.textContent = values[i]));
      translate("nav a", [
        "परियोजना",
        "अनुसन्धान",
        "तथ्याङ्क",
        "गतिविधि",
        "पुस्तकालय",
      ]);
      $(".intro p").innerHTML =
        "नेपालमा कार्यरत सफ्टवेयर इन्जिनियर र स्वतन्त्र अनुसन्धानकर्ता। म <strong>वेब सुरक्षा, पठन र समाचार विश्लेषण</strong>का लागि काम गर्छु।";
      $(".actions a").textContent = "परियोजना हेर्नुहोस् ↓";
      $("#products").innerHTML = "छानिएका<br>कामहरू।";
      translate("#links p", [
        "खाता खोल्दा, लगइन गर्दा र भुक्तानी गर्दा बोटबाट सुरक्षा।",
        "पुस्तक, शोधपत्र र कमिक्स पढ्न र टिप्पणी लेख्न निजी सङ्ग्रह।",
        "एउटै घटनामा नेपाली सञ्चारमाध्यमको रिपोर्टिङ तुलना गर्नुहोस्।",
      ]);
      translate(".section-head h2", [
        "अनुसन्धान",
        "खुला तथ्याङ्क",
        "GitHub गतिविधि",
      ]);
      $(".bridge").textContent =
        "नेपालका सहरको विकास र अखबारको भाषामा आएको परिवर्तनबारे अध्ययन गर्छु।";
      translate(".research-body p", [
        "नेपालका ७५३ स्थानीय तहका १ करोड २१ लाखभन्दा बढी भवन र प्रशासनिक सीमाको तुलना।",
        "१५ वर्षका १,०९,७०४ नेपाली समाचारमा भाषाको परिवर्तनको अध्ययन।",
        "सन् २०१२ देखि २०२५ सम्म नेपाली पत्रिकाले राजतन्त्र र गणतन्त्रबारे कसरी लेखे?",
      ]);
      translate("#datasets article p", [
        "१० किमिका १,४०५ क्षेत्रका भवन सङ्ख्या र दक्षिणपश्चिम कुनाको निर्देशाङ्क।",
        "सर्वोच्च अदालतका फैसलाबाट छानिएका ८,००० कानुनी सिद्धान्त।",
        "कान्तिपुरका समाचारको प्रकाशन मिति, शीर्षक र स्रोत।",
      ]);
      translate(".more a", Object.values(pages));
    }
    all("#links article").forEach((el, i) => {
      const b = document.createElement("button");
      b.className = "detail";
      b.textContent = t("How it works", "कसरी काम गर्छ") + " +";
      b.onclick = () => story(i);
      el.append(b);
    });
    repos($("#repos"));
    const previews = [
      "12,162,781 " +
        t(
          "buildings · 1 km grid → 10 km cells",
          "भवन · १ किमिबाट १० किमि ग्रिड",
        ),
      t(
        "CSV tables · Judgments, headnotes, citations and paragraph text. Includes a codebook.",
        "प्रत्येक एकाइ अदालतको पूरा फैसला नभई सम्पादकले छानेको सिद्धान्त हो।",
      ),
      "news_id · news_title · published_at · news_url · writer",
    ];
    all("#datasets article").forEach((el, i) => {
      const doi = el.querySelector(".doi-link");
      if (i)
        doi.href = "https://doi.org/" + doi.textContent.trim().split(" ")[1];
      el.insertAdjacentHTML(
        "beforeend",
        "<details><summary>" +
          t("Preview", "झलक") +
          "</summary>" +
          previews[i] +
          "</details>",
      );
    });
    research();
  }
  function commands() {
    const go = (id) => (location.href = page ? "./#" + id : "#" + id);
    return Object.entries({
      [t("Projects", "परियोजना")]: () => go("products"),
      [t("Research", "अनुसन्धान")]: () => go("research"),
      [t("Datasets", "तथ्याङ्क")]: () => go("datasets"),
      GitHub: () => go("activity"),
      ...Object.fromEntries(
        Object.entries(pages).map(([path, label]) => [
          label,
          () => (location.href = path + "/"),
        ]),
      ),
      [t("Library", "पुस्तकालय")]: () => (location.href = "library.html"),
      [ne ? "English" : "नेपाली"]: () => {
        localStorage.language = ne ? "en" : "ne";
        location.reload();
      },
      [root.classList.contains("light")
        ? t("Dark mode", "गाढा रङ")
        : t("Light mode", "उज्यालो रङ")]: () => {
        localStorage.theme = root.classList.toggle("light") ? "light" : "dark";
      },
      [sound ? t("Mute", "आवाज बन्द") : t("Sound on", "आवाज खोल्नुहोस्")]: () => {
        sound = !sound;
        ping();
      },
      ...(!page
        ? {
            "Zero gravity · G": () =>
              window.dispatchEvent(new Event("gravity")),
            ...Object.fromEntries(
              names.map((name, i) => [name, () => story(i)]),
            ),
          }
        : {}),
    });
  }
  function palette(terminal = false) {
    show(
      "Commands",
      '<input aria-label="Commands" autocomplete="off" type="' +
        (terminal ? "text" : "search") +
        '" placeholder="' +
        (terminal ? "$ help" : t("Find a page or action", "खोज्नुहोस्")) +
        '"><div id="choices"></div>',
    );
    const input = $("dialog input"),
      choices = $("#choices");
    function filter() {
      const query = input.value.trim().toLowerCase();
      choices.replaceChildren();
      for (const [label, fn] of commands()) {
        if (!label.toLowerCase().includes(query) && query !== "help") continue;
        const b = document.createElement("button");
        b.textContent = label;
        b.onclick = () => {
          panel.close();
          fn();
        };
        choices.append(b);
      }
      if (!choices.children.length)
        choices.textContent = t("No matches", "भेटिएन");
      if (terminal && !query)
        choices.textContent = "help · whoami · projects · lab · exit";
    }
    input.oninput = filter;
    panel.onkeydown = (e) => {
      if (!panel.contains(input)) return;
      if (e.key === "Enter" && e.target === input) {
        e.preventDefault();
        if (terminal && input.value === "exit") panel.close();
        else if (terminal && input.value === "whoami")
          choices.textContent =
            "Diwash Mainali / Software engineer & researcher";
        else if (input.value !== "help")
          choices.querySelector("button")?.click();
      } else if (["ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        const items = [input, ...choices.children];
        items[
          (items.indexOf(e.target) +
            (e.key === "ArrowDown" ? 1 : -1) +
            items.length) %
            items.length
        ].focus();
      }
    };
    filter();
    input.focus();
  }
  $("#menu").onclick = () => palette();
  addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      palette();
      return;
    }
    if (panel.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key.toLowerCase() === "g") dispatchEvent(new Event("gravity"));
    if (e.key === "\x60") {
      e.preventDefault();
      palette(true);
    }
  });
  function research() {
    const { grid, years } = window.studies;
    const [urban, news] = all(".research-body");
    urban.insertAdjacentHTML(
      "beforeend",
      '<figure><canvas width="1080" height="460" aria-label="Nepal building distribution"></canvas><input type="range" min="-40" max="40" value="0" aria-label="Rotate building grid"><figcaption>' +
        t(
          "12,162,781 buildings · 10 km grid. Height uses a square-root scale. Drag to rotate.",
          "१,२१,६२,७८१ भवन · १० किमि ग्रिड। उचाइ वर्गमूलअनुसार। घुमाउन तान्नुहोस्।",
        ) +
        "</figcaption><output></output></figure>",
    );
    const canvas = $("figure canvas"),
      ctx = canvas.getContext("2d"),
      slider = $("figure input");
    if (ctx) {
      let points = [];
      function draw() {
        const a = slider.value * 0.012;
        points = grid
          .map(([x, y, n]) => {
            const u = x - 9,
              v = 311 - y;
            return [
              u * Math.cos(a) - v * Math.sin(a),
              v * Math.cos(a) + u * Math.sin(a),
              n,
            ];
          })
          .sort((a, b) => a[1] - b[1]);
        const xs = points.map((p) => p[0]),
          ys = points.map((p) => p[1]);
        const left = Math.min(...xs),
          top = Math.min(...ys),
          scale = Math.min(
            1020 / (Math.max(...xs) - left),
            370 / (Math.max(...ys) - top) / 0.64,
          );
        const ox = 540 - ((Math.max(...xs) + left) * scale) / 2,
          oy = 260 - (Math.max(...ys) + top) * scale * 0.32;
        ctx.clearRect(0, 0, 1080, 460);
        for (const p of points) {
          const n = p[2],
            h = Math.sqrt(n) * 0.29,
            w = scale * 0.47,
            x = (p[0] = ox + p[0] * scale),
            y = (p[1] = oy + p[1] * scale * 0.64);
          ctx.fillStyle = "#2547ac";
          ctx.fillRect(x - w, y - h, w * 2, h + 2);
          ctx.fillStyle = "hsl(220 95% " + (54 + Math.min(36, h * 0.6)) + "%)";
          ctx.fillRect(x - w, y - h - 3, w * 2, 6);
          ctx.fillStyle = "#ffffff33";
          ctx.fillRect(x - w, y - h, w, h);
        }
      }
      slider.oninput = draw;
      let drag;
      canvas.onpointerdown = (e) => {
        canvas.setPointerCapture(e.pointerId);
        drag = [e.clientX, +slider.value];
      };
      canvas.onlostpointercapture = () => (drag = null);
      canvas.onpointermove = (e) => {
        if (drag) {
          slider.value = drag[1] + (e.clientX - drag[0]) * 0.24;
          draw();
          return;
        }
        const r = canvas.getBoundingClientRect(),
          x = ((e.clientX - r.left) * 1080) / r.width,
          y = ((e.clientY - r.top) * 460) / r.height;
        const p = points.findLast(
          ([u, v, n]) =>
            Math.abs(u - x) < 7 &&
            v - y >= -4 &&
            v - y < Math.sqrt(n) * 0.29 + 5,
        );
        $("figure output").textContent = p
          ? p[2].toLocaleString() +
            t(" buildings in this cell", " भवन यस क्षेत्रमा")
          : "";
      };
      draw();
    } else {
      canvas.hidden = true;
      slider.hidden = true;
    }
    news.insertAdjacentHTML(
      "beforeend",
      '<figure><output></output><div class="bars"></div><figcaption>' +
        t(
          "2010–2025 · 109,830 metadata records by publication year. The paper analyses 109,704 articles.",
          "२०१०–२०२५ · प्रकाशन वर्षअनुसार १,०९,८३० अभिलेख। शोधपत्रमा १,०९,७०४ लेख छन्।",
        ) +
        "</figcaption></figure>",
    );
    const bars = $(".bars");
    for (const [year, n] of Object.entries(years)) {
      const b = document.createElement("button");
      b.style.height = (n / Math.max(...Object.values(years))) * 100 + "%";
      b.title = year + " / " + n.toLocaleString() + t(" records", " अभिलेख");
      b.onfocus =
        b.onmouseenter =
        b.onclick =
          () => {
            bars.querySelector(".active")?.classList.remove("active");
            b.classList.add("active");
            bars.previousElementSibling.textContent = b.title;
          };
      bars.append(b);
    }
    bars.lastChild.onclick();
  }
  const arena = $(".play");
  if (!arena) return;
  const balls = [];
  let frame = 0,
    visible = false,
    last = 0;
  function wake() {
    if (!frame && visible && !reduced.matches)
      frame = requestAnimationFrame(step);
  }
  function add(x, i, digit) {
    if (balls.length >= 24) return;
    const el = document.createElement("button"),
      s = Math.min(arena.clientWidth * 0.28, digit ? 174 : page ? 94 : 72);
    el.style.width = el.style.height = s + "px";
    el.style.fontSize = s * 0.93 + "px";
    el.style.lineHeight = 1;
    if (digit) el.textContent = digit;
    else
      el.innerHTML =
        '<img draggable="false" alt="" src="images/projects/icon-' +
        (i % 3) +
        '.webp">';
    el.setAttribute("aria-label", digit ? "Break " + digit : "Toss sculpture");
    const b = {
      el,
      x: x - s / 2,
      y: reduced.matches ? arena.clientHeight - s : -s - i * 10,
      vx: 0,
      vy: 0,
      s,
    };
    balls.push(b);
    arena.append(el);
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      b.hold = true;
      b.moved = false;
    };
    el.onpointermove = (e) => {
      if (!b.hold) return;
      if (!e.movementX && !e.movementY) return;
      b.moved = true;
      b.vx = e.movementX * 30;
      b.vy = e.movementY * 30;
      b.x += e.movementX;
      b.y += e.movementY;
      paint(b);
      wake();
    };
    el.onlostpointercapture = () => {
      b.hold = false;
      wake();
    };
    el.onclick = (e) => {
      e.stopPropagation();
      if (b.moved && e.detail) return;
      if (digit) {
        el.remove();
        balls.splice(balls.indexOf(b), 1);
        for (let j = 0; j < 3; j++) add(b.x + (s * (j + 1)) / 4, j);
      } else {
        b.vy = -440;
        b.vx = (Math.random() - 0.5) * 420;
        wake();
      }
    };
    paint(b);
    wake();
  }
  function paint(b) {
    b.el.style.transform =
      "translate(" +
      b.x +
      "px," +
      b.y +
      "px) rotate(" +
      (page === "404" ? 0 : b.x * 0.25) +
      "deg)";
  }
  function step(now) {
    frame = 0;
    const dt = Math.min(0.032, (now - last) / 1000),
      w = arena.clientWidth,
      h = arena.clientHeight;
    last = now;
    let moving = false;
    balls.forEach((b, i) => {
      if (b.hold) return;
      b.vy += 1100 * dt;
      b.y += b.vy * dt;
      b.x += b.vx * dt;
      for (const a of balls.slice(0, i)) {
        const dx = b.x - a.x + (b.s - a.s) / 2,
          dy = b.y - a.y + (b.s - a.s) / 2,
          d = Math.hypot(dx, dy) || 1,
          k = (a.s + b.s) * 0.47 - d;
        if (k > 0) {
          b.x += (dx / d) * k;
          b.y += (dy / d) * k;
          if (dy < 0 && b.vy > 0) b.vy *= -0.34;
          b.vx += (dx / d) * k * 1.5;
        }
      }
      if (b.y >= h - b.s) {
        b.y = h - b.s;
        b.vy = Math.abs(b.vy) < 34 ? 0 : -Math.abs(b.vy) * 0.54;
        b.vx *= 0.87;
      }
      if (b.x < 0 || b.x > w - b.s) {
        b.x = Math.max(0, Math.min(w - b.s, b.x));
        b.vx *= -0.65;
      }
      paint(b);
      moving ||= Math.abs(b.vx) + Math.abs(b.vy) > 2 || b.y < h - b.s - 1;
    });
    if (moving && now - active < 6500) wake();
  }
  let active = 0;
  function activate() {
    active = performance.now();
    wake();
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    activate();
  }).observe(arena);
  arena.addEventListener("pointerdown", activate);
  arena.onclick = (e) => {
    if (page === "lab") add(e.offsetX, balls.length);
  };
  addEventListener("resize", activate);
  const count =
    page === "404" ? 3 : Math.min(9, Math.floor(arena.clientWidth / 80));
  for (let i = 0; i < count; i++)
    add(
      (arena.clientWidth * (i + 0.5)) / count,
      i,
      page === "404" ? "404"[i] : null,
    );
})();

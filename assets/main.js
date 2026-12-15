(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  const EMAIL = "shalmal.sheth@gmail.com";

  document.documentElement.classList.add("js");
  $$(".mod-key").forEach((k) => (k.textContent = isMac ? "⌘" : "Ctrl"));
  $("#year").textContent = new Date().getFullYear();

  /* ---------- role start date: flips "starts Jan 2027" to "current" on the day ---------- */
  $$("[data-starts]").forEach((row) => {
    const started = new Date() >= new Date(row.dataset.starts + "T00:00:00");
    const text = $("[data-badge-text]", row);
    if (started) {
      text.textContent = "current";
      $$("[data-pv-badge]").forEach((b) => b.remove());
      $$("[data-pv-end]").forEach((d) => (d.textContent = "Jul 2020 – Jan 2027"));
    } else {
      $("[data-badge]", row).classList.add("upcoming");
      $(".row-meta", row).firstChild.textContent = "Jan 2027 ";
    }
  });

  /* ---------- toast + copy ---------- */
  const toast = $(".toast");
  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast("✓ Copied " + text);
    } catch {
      showToast(text);
    }
  }
  $$("[data-copy]").forEach((el) => el.addEventListener("click", () => copy(el.dataset.copy)));

  /* ---------- theme ---------- */
  function toggleTheme() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      document.documentElement.dataset.theme = next;
      localStorage.setItem("theme", next);
      $('meta[name="theme-color"]').content = next === "dark" ? "#0a0a0a" : "#fafafa";
    };
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
    else apply();
  }
  $("#theme-toggle").addEventListener("click", toggleTheme);

  /* ---------- greeting + local clock (Seattle) ---------- */
  const tz = "America/Los_Angeles";
  function tick() {
    const now = new Date();
    const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz }).format(now);
    $("#local-time").textContent = time + " PT";
    const visitorHour = now.getHours();
    $("#greeting").textContent =
      visitorHour < 5 ? "Up late?" : visitorHour < 12 ? "Good morning" : visitorHour < 18 ? "Good afternoon" : "Good evening";
  }
  tick();
  setInterval(tick, 30_000);

  /* ---------- typed role line ---------- */
  const typed = $(".typed");
  if (typed && !reduceMotion) {
    const words = typed.dataset.words.split("|");
    let w = 0, i = words[0].length, deleting = true;
    const step = () => {
      const word = words[w];
      typed.textContent = word.slice(0, i);
      if (deleting) {
        if (i > 0) { i--; return setTimeout(step, 28); }
        deleting = false; w = (w + 1) % words.length;
        return setTimeout(step, 250);
      }
      if (i < words[w].length) { i++; return setTimeout(step, 55); }
      deleting = true;
      setTimeout(step, 2200);
    };
    setTimeout(step, 2600);
  }

  /* ---------- scroll progress + scrollspy ---------- */
  const bar = $(".progress span");
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--p", max > 0 ? scrollY / max : 0);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const navLinks = $$("[data-spy]");
  const spyTargets = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  spyTargets.forEach((t) => spy.observe(t));
  // "About" lives under Home in the nav
  const about = $("#about");
  if (about) {
    new IntersectionObserver(
      ([e]) => e.isIntersecting && navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#top")),
      { rootMargin: "-45% 0px -50% 0px" }
    ).observe(about);
  }

  /* ---------- reveal on scroll ---------- */
  const revealer = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); revealer.unobserve(e.target); }
    }),
    { threshold: 0.12 }
  );
  $$(".reveal").forEach((el, n) => {
    el.style.transitionDelay = Math.min(n % 4, 3) * 60 + "ms";
    revealer.observe(el);
  });

  /* ---------- portrait tilt ---------- */
  if (!reduceMotion && matchMedia("(hover: hover)").matches) {
    $$(".tilt").forEach((el) => {
      el.addEventListener("pointermove", (ev) => {
        const r = el.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width - 0.5;
        const y = (ev.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(600px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  /* ---------- rows: deep links + permalink copy ---------- */
  function openTarget(hash) {
    const el = hash && document.getElementById(hash.slice(1));
    if (el && el.tagName === "DETAILS") el.open = true;
  }
  openTarget(location.hash);
  addEventListener("hashchange", () => openTarget(location.hash));
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", () => openTarget(a.getAttribute("href"))));
  $$("[data-permalink]").forEach((a) =>
    a.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const url = location.origin + location.pathname + a.getAttribute("href");
      history.replaceState(null, "", a.getAttribute("href"));
      copy(url);
    })
  );

  /* ---------- terminal playback ---------- */
  $$("[data-terminal]").forEach((term) => {
    const code = $("code", term);
    const lines = JSON.parse(code.dataset.lines);
    const cls = (l) => (l.startsWith("$") ? "cmd" : l.startsWith("✓") ? "ok" : l.includes("escalat") ? "warn" : "");
    const render = (n, partial = "") => {
      code.innerHTML = "";
      lines.slice(0, n).forEach((l) => {
        const s = document.createElement("span");
        s.className = cls(l);
        s.textContent = l + "\n";
        code.append(s);
      });
      if (partial) code.append(document.createTextNode(partial));
    };
    if (reduceMotion) return render(lines.length);

    let started = false;
    const play = async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      for (;;) {
        for (let n = 0; n < lines.length; n++) {
          const l = lines[n];
          if (l.startsWith("$")) {
            for (let c = 1; c <= l.length; c++) { render(n, l.slice(0, c)); await sleep(32); }
          }
          render(n + 1);
          await sleep(l.startsWith("$") ? 350 : 650);
        }
        await sleep(4000);
      }
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) { started = true; play(); }
    }).observe(term);
  });

  /* ---------- count-up stats ---------- */
  $$(".count").forEach((el) => {
    const to = +el.dataset.to;
    if (reduceMotion) return;
    el.textContent = "0";
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      setTimeout(() => (el.textContent = to), 1000);
      const t0 = performance.now();
      const frame = (t) => {
        const k = Math.min((t - t0) / 900, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }).observe(el);
  });

  /* ---------- watch party sync demo ---------- */
  $$("[data-sync]").forEach((box) => {
    const clocks = $$(".t", box);
    const devices = $$(".device", box);
    const head = $(".head", box);
    const state = $(".sync-state", box);
    const fmt = (sec) =>
      [sec / 3600, (sec / 60) % 60, sec % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");
    let pos = 42 * 60 + 17;
    let lagging = -1;
    let lagTicks = 0;
    let n = 0;
    const tickSync = () => {
      pos += 1;
      n += 1;
      if (lagging < 0 && n % 7 === 0) {
        lagging = 2;
        lagTicks = 2;
      }
      clocks.forEach((c, i) => (c.textContent = fmt(i === lagging ? pos - 1 : pos)));
      devices.forEach((d, i) => d.classList.toggle("lag", i === lagging));
      if (lagging >= 0) {
        state.textContent = lagTicks > 1 ? "mobile buffering · drift 840 ms" : "re-syncing mobile …";
        state.classList.add("warn");
        lagTicks -= 1;
        if (lagTicks < 0) lagging = -1;
      } else {
        state.textContent = "in sync · drift 0 ms";
        state.classList.remove("warn");
      }
      head.style.left = ((pos % 120) / 120) * 100 + "%";
    };
    if (reduceMotion) return;
    let timer;
    new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting) timer = setInterval(tickSync, 1000);
    }).observe(box);
  });

  /* ---------- command palette ---------- */
  const dlg = $("#palette");
  const input = $("#palette-input");
  const list = $("#palette-list");
  const go = (hash) => () => {
    openTarget(hash);
    document.querySelector(hash)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    history.replaceState(null, "", hash);
  };
  const ext = (url) => () => window.open(url, "_blank", "noopener");
  const commands = [
    { group: "Navigate", icon: "🏠", label: "Home", run: go("#top"), keys: "home top start" },
    { group: "Navigate", icon: "👋", label: "About me", run: go("#about"), keys: "about bio who" },
    { group: "Navigate", icon: "💼", label: "Experience", run: go("#experience"), keys: "experience work jobs career resume" },
    { group: "Navigate", icon: "🧠", label: "Amazon · Core AI (ML)", hint: "Jan 2027", run: go("#exp-ml"), keys: "ml machine learning core ai new role next evaluation" },
    { group: "Navigate", icon: "🟧", label: "Amazon · Prime Video", hint: "experience", run: go("#exp-amazon"), keys: "amazon prime video aws sde" },
    { group: "Navigate", icon: "🏦", label: "JPMorgan Chase", hint: "experience", run: go("#exp-jpmc"), keys: "jpmorgan chase bank vp" },
    { group: "Navigate", icon: "🌱", label: "Internships", hint: "experience", run: go("#exp-early"), keys: "early career intern indianapolis iupui guilford" },
    { group: "Navigate", icon: "🧩", label: "Projects", run: go("#projects"), keys: "projects portfolio built" },
    { group: "Navigate", icon: "✉", label: "Messaging platform", hint: "project", run: go("#proj-messaging"), keys: "messaging push email whatsapp notifications scale" },
    { group: "Navigate", icon: "▶️", label: "Watch Parties", hint: "project", run: go("#proj-watchparty"), keys: "watch party parties twitch sync coviewing" },
    { group: "Navigate", icon: "⚡", label: "Alarm auto-triage", hint: "project", run: go("#proj-triage"), keys: "ai llm bedrock alarm triage oncall" },
    { group: "Navigate", icon: "💬", label: "Analytics Q&A bot", hint: "project", run: go("#proj-slackbot"), keys: "slack bot sql analytics ai" },
    { group: "Navigate", icon: "🧱", label: "Stack & education", run: go("#stack"), keys: "skills stack tech languages education degree purdue" },
    { group: "Navigate", icon: "✉️", label: "Contact", run: go("#contact"), keys: "contact hire reach" },
    { group: "Actions", icon: "📋", label: "Copy email address", hint: EMAIL, run: () => copy(EMAIL), keys: "email copy mail" },
    { group: "Actions", icon: "📨", label: "Send an email", run: () => (location.href = "mailto:" + EMAIL), keys: "email mail send" },
    { group: "Actions", icon: "🌓", label: "Toggle theme", hint: "light / dark", run: toggleTheme, keys: "theme dark light mode" },
    { group: "Links", icon: "in", label: "LinkedIn", hint: "↗", run: ext("https://www.linkedin.com/in/shalmalsheth/"), keys: "linkedin social" },
    { group: "Links", icon: "⌥", label: "GitHub", hint: "↗", run: ext("https://github.com/shalmal90"), keys: "github code source" },
  ];
  const STOP = new Set(["what", "whats", "your", "you", "the", "how", "can", "where", "who", "are", "and", "show", "tell", "about", "with", "for", "have", "did"]);
  let filtered = commands;
  let active = 0;

  function score(cmd, q) {
    if (!q) return 1;
    const hay = (cmd.label + " " + cmd.keys).toLowerCase();
    const terms = q.replace(/[^\w\s&]/g, " ").split(/\s+/).filter((t) => t.length > 2 && !STOP.has(t));
    if (!terms.length) return hay.includes(q) ? 1 : 0;
    const hits = terms.filter((t) => hay.includes(t)).length;
    return hits ? hits + (cmd.label.toLowerCase().startsWith(q) ? 1 : 0) : 0;
  }
  function renderList() {
    const q = input.value.trim().toLowerCase();
    filtered = commands.map((c) => [c, score(c, q)]).filter(([, s]) => s).sort((a, b) => b[1] - a[1]).map(([c]) => c);
    if (!q) filtered = commands;
    active = Math.min(active, Math.max(filtered.length - 1, 0));
    list.innerHTML = "";
    if (!filtered.length) {
      list.innerHTML = '<li class="empty">No results. Try “email” or “projects”.</li>';
      return;
    }
    let group = "";
    filtered.forEach((c, idx) => {
      if (!q && c.group !== group) {
        group = c.group;
        const g = document.createElement("li");
        g.className = "group";
        g.setAttribute("role", "presentation");
        g.textContent = group;
        list.append(g);
      }
      const li = document.createElement("li");
      li.id = "cmd-" + idx;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", idx === active);
      li.innerHTML = `<span class="ico" aria-hidden="true"></span><span class="label"></span><span class="hint"></span>`;
      li.querySelector(".ico").textContent = c.icon;
      li.querySelector(".label").textContent = c.label;
      li.querySelector(".hint").textContent = c.hint || "";
      li.addEventListener("pointermove", () => setActive(idx));
      li.addEventListener("click", () => runCmd(idx));
      list.append(li);
    });
    input.setAttribute("aria-activedescendant", "cmd-" + active);
  }
  function setActive(idx) {
    if (idx === active) return;
    active = idx;
    $$('[role="option"]', list).forEach((li) => li.setAttribute("aria-selected", li.id === "cmd-" + idx));
    $("#cmd-" + idx)?.scrollIntoView({ block: "nearest" });
    input.setAttribute("aria-activedescendant", "cmd-" + idx);
  }
  function runCmd(idx) {
    const c = filtered[idx];
    if (!c) return;
    dlg.close();
    c.run();
  }
  function openPalette(query = "") {
    if (dlg.open) return;
    input.value = query;
    active = 0;
    renderList();
    dlg.showModal();
    input.focus();
  }
  input.addEventListener("input", () => { active = 0; renderList(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((active + 1) % filtered.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((active - 1 + filtered.length) % filtered.length); }
    else if (e.key === "Enter") { e.preventDefault(); runCmd(active); }
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  $$("[data-open-palette]").forEach((b) => b.addEventListener("click", () => openPalette()));
  addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dlg.open ? dlg.close() : openPalette(); }
    else if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openPalette(); }
  });

  /* "Ask me anything" hands the question to the palette */
  $("#ask-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("#ask-input").value.trim();
    $("#ask-input").value = "";
    openPalette(q);
  });
})();

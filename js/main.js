(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const prefersReduce = () =>
    reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const trapEase = (t, a) => {
    const k = clamp(t, 0, 1);
    const peak = 1 / (1 - a);
    if (k < a) return (k * k * peak) / (2 * a);
    if (k > 1 - a) {
      const d = 1 - k;
      return 1 - (d * d * peak) / (2 * a);
    }
    return peak * (a / 2 + (k - a));
  };

  const nameEl = document.querySelector(".name");
  const nameLines = Array.from(document.querySelectorAll(".name__inner"));
  const fitName = () => {
    if (!nameEl || nameLines.length === 0) return;
    const prev = nameEl.style.fontSize;
    nameEl.style.fontSize = "100px";
    const avail = nameEl.clientWidth;
    let max = 0;
    nameLines.forEach((el) => {
      max = Math.max(max, el.offsetWidth);
    });
    if (!max || !avail) {
      nameEl.style.fontSize = prev;
      return;
    }
    const size = (avail / max) * 100 * 0.985;
    nameEl.style.fontSize = clamp(size, 34, 420) + "px";

    const home = nameEl.closest(".home");
    if (home) {
      const over = home.clientHeight - window.innerHeight;
      if (over > 0) {
        const nameH = nameEl.getBoundingClientRect().height;
        const next = nameH - over;
        if (nameH > 0 && next > 60) {
          const base = parseFloat(nameEl.style.fontSize) || size;
          nameEl.style.fontSize = Math.max(34, base * (next / nameH) * 0.995) + "px";
        }
      }
    }
  };

  fitName();
  window.addEventListener("resize", fitName);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitName);

  const lines = Array.from(document.querySelectorAll(".name__line")).map((el) => ({
    el,
    inner: el.querySelector(".name__inner"),
    depth: parseFloat(el.dataset.depth || "0.4"),
    dir: el.classList.contains("name__line--second") ? -1 : 1,
  }));

  const circuit = document.querySelector(".circuit__g");
  const circuitDepth = circuit ? parseFloat(circuit.dataset.depth || "0.15") : 0;
  let entranceDone = false;
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let scrollY = window.scrollY;
  let smoothScroll = scrollY;
  let running = false;
  const apply = () => {
    curX = lerp(curX, targetX, 0.075);
    curY = lerp(curY, targetY, 0.075);
    smoothScroll = lerp(smoothScroll, scrollY, 0.1);

    lines.forEach(({ el, inner, depth, dir }) => {
      const tx = curX * depth * 26 * dir;
      const ty = curY * depth * 14 + smoothScroll * -0.08 * depth * 10;
      el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      if (inner && entranceDone) {
        inner.style.transform = `skewY(${(curX * depth * dir * 0.5).toFixed(2)}deg)`;
      }
    });

    if (circuit) {
      circuit.style.transform = `translate3d(${(curX * circuitDepth * 40).toFixed(
        2
      )}px, ${(curY * circuitDepth * 30 + smoothScroll * -circuitDepth * 0.5).toFixed(2)}px, 0)`;
    }

    const settled =
      Math.abs(targetX - curX) < 0.001 &&
      Math.abs(targetY - curY) < 0.001 &&
      Math.abs(scrollY - smoothScroll) < 0.05;
    if (settled) running = false;
    else requestAnimationFrame(apply);
  };

  const kick = () => {
    if (!running) {
      running = true;
      requestAnimationFrame(apply);
    }
  };

  if (finePointer && !reduceMotion) {
    window.addEventListener(
      "pointermove",
      (e) => {
        targetX = (e.clientX / window.innerWidth - 0.5) * 2;
        targetY = (e.clientY / window.innerHeight - 0.5) * 2;
        kick();
      },
      { passive: true }
    );
  }

  window.addEventListener(
    "scroll",
    () => {
      scrollY = window.scrollY;
      kick();
    },
    { passive: true }
  );

  const cursor = document.getElementById("cursor");
  if (cursor && finePointer && !reduceMotion) {
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let cx = mx;
    let cy = my;
    let rafId = null;
    const loop = () => {
      cx = lerp(cx, mx, 0.55);
      cy = lerp(cy, my, 0.55);
      cursor.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
      if (Math.abs(mx - cx) > 0.2 || Math.abs(my - cy) > 0.2) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (!rafId) rafId = requestAnimationFrame(loop);
      },
      { passive: true }
    );

    const TARGETS = [
      "a",
      "button",
      "input",
      "textarea",
      "select",
      "summary",
      "[role='button']",
      ".pcard__frame",
      ".pcard__arrow",
      ".slist__item",
      ".scard",
      ".ocard",
      ".about__frame",
      ".ritem",
      ".pill",
      ".clink__a",
    ].join(",");

    const TEXTY = "p, li, h1, h2, h3, h4, span.lede, .about__text, .ritem__title";
    const setState = (on, cls) => document.body.classList.toggle(cls, on);
    const sync = (target) => {
      const bare =
        !target ||
        target === document.body ||
        target === document.documentElement ||
        (target.nodeType === 1 && (target.tagName === "BODY" || target.tagName === "HTML"));
      const el = !bare && target.closest ? target.closest(TARGETS) : null;
      setState(!!el, "is-hover");

      const inText = !el && target && target.closest ? !!target.closest(TEXTY) : false;
      setState(inText, "is-text");
    };

    document.addEventListener("pointerover", (e) => sync(e.target), { passive: true });

    let lastTarget = null;
    document.addEventListener(
      "pointermove",
      (e) => {
        const t = e.target;
        if (t === lastTarget) return;
        lastTarget = t;
        sync(t);
      },
      { passive: true }
    );
    document.addEventListener(
      "pointerout",
      (e) => {
        if (e.relatedTarget && e.target.contains && e.target.contains(e.relatedTarget)) return;
        lastTarget = e.relatedTarget;
        sync(e.relatedTarget);
      },
      { passive: true }
    );

    window.addEventListener("pointerdown", () => setState(true, "is-press"), { passive: true });
    window.addEventListener("pointerup", () => setState(false, "is-press"), { passive: true });
    window.addEventListener("blur", () => {
      setState(false, "is-press");
      setState(false, "is-hover");
    });
    document.addEventListener("pointerleave", () => {
      setState(false, "is-hover");
      setState(false, "is-text");
    });

    kick();
  }

  const afterEntrance = () => {
    let pending = nameLines.length;
    if (pending === 0) {
      entranceDone = true;
      kick();
      return;
    }
    nameLines.forEach((el) => {
      el.addEventListener(
        "animationend",
        () => {
          pending -= 1;
          if (pending <= 0) {
            entranceDone = true;
            kick();
          }
        },
        { once: true }
      );
    });

    setTimeout(() => {
      entranceDone = true;
      kick();
    }, 1800);
  };

  afterEntrance();

  const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));

  if (revealEls.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-in"));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              io.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -4% 0px", threshold: 0 }
      );
      revealEls.forEach((el) => io.observe(el));
    }
  }

  const aboutSec = document.getElementById("about");
  if (aboutSec) {
    let aboutRaf = null;
    const updateAbout = () => {
      aboutRaf = null;
      if (reduceMotion) return;
      const rect = aboutSec.getBoundingClientRect();
      const vh = window.innerHeight;
      const out = clamp((vh * 0.86 - rect.bottom) / (vh * 0.62), 0, 1);
      aboutSec.style.setProperty("--out", out.toFixed(3));
    };
    const requestAbout = () => {
      if (aboutRaf === null) aboutRaf = requestAnimationFrame(updateAbout);
    };

    updateAbout();
    window.addEventListener("scroll", requestAbout, { passive: true });
    window.addEventListener("resize", requestAbout);

    if (reduceMotion || !("IntersectionObserver" in window)) {
      aboutSec.classList.add("is-in");
    } else {
      const aboutIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              aboutSec.classList.add("is-in");
              aboutIO.unobserve(aboutSec);
            }
          });
        },
        { threshold: 0.12 }
      );
      aboutIO.observe(aboutSec);
    }
  }

  const orgSec = document.getElementById("organisasi");
  if (orgSec) {
    const orgCards = Array.from(orgSec.querySelectorAll(".ocard"));
    let orgRaf = null;
    const updateOrg = () => {
      orgRaf = null;
      if (reduceMotion) return;
      const vh = window.innerHeight;
      orgCards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        const out = clamp((vh * 0.94 - rect.bottom) / (vh * 0.5), 0, 1);
        card.style.setProperty("--out", out.toFixed(3));
      });
    };
    const requestOrg = () => {
      if (orgRaf === null) orgRaf = requestAnimationFrame(updateOrg);
    };

    updateOrg();
    window.addEventListener("scroll", requestOrg, { passive: true });
    window.addEventListener("resize", requestOrg);
  }

  const skillSec = document.getElementById("skill");
  const deck = document.getElementById("deck");
  if (skillSec) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      skillSec.classList.add("is-in");
    } else {
      const introIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              skillSec.classList.add("is-in");
              introIO.disconnect();
            }
          });
        },
        { threshold: 0.16 }
      );
      introIO.observe(skillSec);
    }
  }

  if (deck) {
    const cards = Array.from(deck.querySelectorAll(".scard"));
    const rows = Array.from(document.querySelectorAll(".slist__item"));
    const grid = deck.closest(".skill__grid") || deck.parentElement;
    const box = deck.closest(".deckbox") || deck;
    const mqWide = window.matchMedia("(min-width: 901px)");
    let pinTop = 0;
    let travel = 1;
    const N = cards.length || 1;
    const cellX = [];
    const cellY = [];
    const baseAng = [];
    let orbitR = 160;
    let orbitKY = 0.4;
    let orbitK = 1;
    const SPIN_END = 0.54;
    const GATHER_END = 0.66;
    const SPREAD_FIRST = 0.66;
    const SPREAD_STEP = 0.02;
    const SPREAD_WIN = 0.18;
    const spreadStart = [];
    for (let i = 0; i < N; i++) spreadStart.push(SPREAD_FIRST + i * SPREAD_STEP);

    const measureSkill = () => {
      const deckW = deck.clientWidth;
      const deckH = deck.offsetHeight;
      const cw = cards[0] ? cards[0].offsetWidth : deckW / 3;

      deck.style.setProperty("--cw", Math.round(cw) + "px");
      cards.forEach((card, i) => {
        cellX[i] = card.offsetLeft + card.offsetWidth / 2 - deckW / 2;
        cellY[i] = card.offsetTop + card.offsetHeight / 2 - deckH / 2;
        baseAng[i] = (i / N) * Math.PI * 2 - Math.PI / 2;
      });

      const br = deck.getBoundingClientRect();
      const centerX = br.left + br.width / 2;
      const room = Math.min(centerX, window.innerWidth - centerX) - 12;
      const halfFit = (cw * 0.5) * 0.92;
      orbitR = clamp(
        Math.min(cw * 2.6, room - halfFit),
        cw * 0.9,
        cw * 3.2
      );

      orbitKY = clamp(0.74 + (1.7 - orbitR / cw) * 0.48, 0.74, 1.06);

      orbitK = clamp((orbitR / cw - 0.55) / 1.15, 0.5, 1);

      const boxH = box.offsetHeight;
      pinTop = Math.max(84, Math.round((window.innerHeight - boxH) / 2));

      if (mqWide.matches) {
        box.style.setProperty("--pin-top", pinTop + "px");

        if (skillSec) {
          skillSec.style.setProperty("--pin-pad", pinTop + 40 + "px");
        }
        travel = Math.max(1, grid.offsetHeight - boxH);
      } else {
        box.style.removeProperty("--pin-top");
        if (skillSec) skillSec.style.removeProperty("--pin-pad");
      }
    };

    let idleAng = 0;
    let idleRaf = null;
    let idleLast = 0;
    const idleTick = (t) => {
      const dt = idleLast ? Math.min(48, t - idleLast) : 16;
      idleLast = t;
      idleAng += dt * 0.00028;
      updateSkill();
      idleRaf = requestAnimationFrame(idleTick);
    };

    let skillRaf = null;
    const updateSkill = () => {
      skillRaf = null;
      if (reduceMotion) {
        cards.forEach((card) => {
          card.style.setProperty("--tx", "0px");
          card.style.setProperty("--ty", "0px");
          card.style.setProperty("--tz", "0px");
          card.style.setProperty("--sc", "1");
          card.style.setProperty("--veil", "0");
          card.style.setProperty("--lift", "0px");
          card.style.setProperty("--rot", "0deg");
          card.style.setProperty("--ax", "0deg");
          card.style.setProperty("--ay", "0deg");
          card.style.removeProperty("z-index");
        });
        return;
      }
      const vh = window.innerHeight;
      let p;
      if (mqWide.matches) {
        box.style.setProperty("--pin-top", pinTop + "px");

        const top = grid.getBoundingClientRect().top;
        p = clamp((pinTop - top) / travel, 0, 1);
      } else {
        box.style.removeProperty("--pin-top");

        const r = box.getBoundingClientRect();
        const center = r.top + r.height / 2;
        p = clamp((vh * 0.72 - center) / (vh * 0.3), 0, 1);
      }

      const st = clamp(p / SPIN_END, 0, 1);
      const spinEase = trapEase(st, 0.24);
      const spinScroll = spinEase * Math.PI * 2;
      const spin = spinScroll + idleAng * (1 - clamp(p / 0.35, 0, 1));
      const gather = clamp((p - SPIN_END) / (GATHER_END - SPIN_END), 0, 1);
      const gatherE = Math.pow(gather, 0.45);
      const liveR = orbitR * Math.pow(1 - gather, 2.6);
      const liveSc = 1 - 0.14 * gatherE;
      const mid = (N - 1) / 2;
      const tiltK = 1 - Math.pow(gather, 0.35);

      cards.forEach((card, i) => {
        const ts = clamp((p - spreadStart[i]) / SPREAD_WIN, 0, 1);
        const e = 1 - Math.pow(1 - ts, 3);
        const ang = baseAng[i] + spin;
        const sin = Math.sin(ang);
        const cos = Math.cos(ang);
        const ox = liveR * sin;
        const oy = liveR * orbitKY * cos;
        const fan = (i - mid) * gatherE;
        const fanK = fan * clamp(orbitK, 0.6, 1);
        const oxf = ox + fanK * 5.2;
        const oyf = oy - fanK * 3.4;
        const depth = (cos + 1) / 2;
        const scOrbit = (0.76 + 0.22 * depth) * orbitK;
        const scPile = (0.9 + 0.06 * depth) * liveSc;
        const orbitSc = scOrbit + (scPile - scOrbit) * gatherE;
        const orbitTz = -70 + 120 * depth - 40 * (1 - gatherE);

        card.style.setProperty("--tx", ((oxf - cellX[i]) * (1 - e)).toFixed(1) + "px");
        card.style.setProperty("--ty", ((oyf - cellY[i]) * (1 - e)).toFixed(1) + "px");
        card.style.setProperty("--tz", (orbitTz * (1 - e)).toFixed(1) + "px");
        card.style.setProperty("--sc", (1 + (orbitSc - 1) * (1 - e)).toFixed(3));
        card.style.setProperty("--veil", ((0.02 + 0.2 * (1 - depth)) * (1 - e)).toFixed(3));
        card.style.setProperty("--rot", ((sin * 6 * tiltK + fan * 2.2) * (1 - e)).toFixed(2) + "deg");
        card.style.setProperty("--ay", ((sin * 22 * tiltK + fan * 3.5) * (1 - e)).toFixed(2) + "deg");
        card.style.setProperty("--ax", (-5 * cos * tiltK * (1 - e)).toFixed(2) + "deg");

        card.style.setProperty("--lift", (Math.sin(Math.PI * ts) * 20).toFixed(1) + "px");

        if (e > 0.985) {
          card.style.removeProperty("z-index");
        } else if (e > 0) {
          card.style.zIndex = "34";
        } else {
          card.style.zIndex = String(6 + Math.round(depth * 8));
        }
      });
    };
    const requestSkill = () => {
      if (skillRaf === null) skillRaf = requestAnimationFrame(updateSkill);
    };
    const remeasureSkill = () => {
      measureSkill();
      requestSkill();
    };
    remeasureSkill();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(remeasureSkill);
    }
    window.addEventListener("scroll", requestSkill, { passive: true });
    window.addEventListener("resize", remeasureSkill);

    if (!reduceMotion && "IntersectionObserver" in window) {
      const idleIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              if (idleRaf === null) {
                idleLast = 0;
                idleRaf = requestAnimationFrame(idleTick);
              }
            } else if (idleRaf !== null) {
              cancelAnimationFrame(idleRaf);
              idleRaf = null;
            }
          });
        },
        { threshold: 0.05 }
      );
      idleIO.observe(box);
    }

    const mark = (i, on) => {
      if (i == null || Number.isNaN(i)) return;
      if (cards[i]) cards[i].classList.toggle("is-focus", on);
      if (rows[i]) rows[i].classList.toggle("is-focus", on);
    };

    cards.forEach((card, i) => {
      card.addEventListener("pointerenter", () => mark(i, true));
      card.addEventListener("pointerleave", () => {
        mark(i, false);
        card.style.removeProperty("--hrx");
        card.style.removeProperty("--hry");
      });
      card.addEventListener("focus", () => mark(i, true));
      card.addEventListener("blur", () => {
        mark(i, false);
        card.style.removeProperty("--hrx");
        card.style.removeProperty("--hry");
      });
      card.addEventListener("pointermove", (e) => {
        if (reduceMotion || !finePointer) return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--hry", (px * 10).toFixed(2) + "deg");
        card.style.setProperty("--hrx", (-py * 10).toFixed(2) + "deg");
      });
    });

    rows.forEach((row, i) => {
      row.addEventListener("pointerenter", () => mark(i, true));
      row.addEventListener("pointerleave", () => mark(i, false));
      row.addEventListener("click", () => {
        const card = cards[i];
        if (!card) return;
        const wasFocused = card.classList.contains("is-focus");
        mark(i, true);
        if (!wasFocused) {
          setTimeout(() => mark(i, false), 1400);
        }
      });
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  });

  if (location.hash && history.replaceState) {
    const cleanHash = () => {
      try {
        history.replaceState(null, "", location.pathname + location.search);
      } catch (err) {}
    };
    if (document.readyState === "complete") cleanHash();
    else window.addEventListener("load", cleanHash, { once: true });
  }

  const head = document.querySelector(".head");
  const navLinks = Array.from(document.querySelectorAll(".head__nav a"));
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  const onScroll = () => {
    if (head) head.classList.toggle("is-stuck", window.scrollY > 24);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (sections.length && "IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = "#" + entry.target.id;
          navLinks.forEach((a) =>
            a.classList.toggle("is-active", a.getAttribute("href") === id)
          );
        });
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );
    sections.forEach((s) => spy.observe(s));
  }

  const pad2 = (n) => String(n).padStart(2, "0");
  const galleryRoots = Array.from(document.querySelectorAll("[data-gallery]"));
  const buildGallery = (root) => {
    const shots = Array.from(root.querySelectorAll(".pcard__shot"));
    if (!shots.length) return null;

    const total = shots.length;
    const countEl = root.querySelector(".pcard__count");
    const pipWrap = root.querySelector(".pcard__pips");
    const items = shots.map((img) => ({ src: img.getAttribute("src"), alt: img.getAttribute("alt") }));
    const label = root.dataset.label || "";
    let index = 0;

    if (countEl) countEl.innerHTML = `<b>${pad2(1)}</b> / ${pad2(total)}`;

    const pips = [];
    if (pipWrap) {
      pipWrap.innerHTML = "";
      items.forEach((_, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pcard__pip";
        b.setAttribute("aria-label", `Gambar ${i + 1} dari ${total}`);
        b.addEventListener("click", () => go(i - index));
        pipWrap.appendChild(b);
        pips.push(b);
      });
    }

    const paint = () => {
      shots.forEach((s, i) => s.classList.toggle("is-active", i === index));
      pips.forEach((p, i) => {
        p.classList.toggle("is-on", i === index);
        p.setAttribute("aria-current", i === index ? "true" : "false");
      });
      if (countEl) {
        const b = countEl.querySelector("b");
        if (b) b.textContent = pad2(index + 1);
      }
    };

    const go = (d) => {
      index = (index + d + total) % total;
      paint();
    };

    const onPrev = root.querySelector("[data-prev]");
    const onNext = root.querySelector("[data-next]");
    if (onPrev) onPrev.addEventListener("click", () => go(-1));
    if (onNext) onNext.addEventListener("click", () => go(1));

    const frame = root.querySelector(".pcard__frame");
    if (frame) {
      let x0 = null;
      let y0 = null;
      frame.addEventListener(
        "pointerdown",
        (e) => {
          x0 = e.clientX;
          y0 = e.clientY;
        },
        { passive: true }
      );
      frame.addEventListener(
        "pointerup",
        (e) => {
          if (x0 === null) return;
          const dx = e.clientX - x0;
          const dy = e.clientY - y0;
          x0 = null;
          y0 = null;
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
        },
        { passive: true }
      );
      frame.addEventListener("pointercancel", () => {
        x0 = null;
        y0 = null;
      });
    }

    paint();
    return {
      items,
      label,
      get index() {
        return index;
      },
      go,
    };
  };

  const galleries = new Map();
  galleryRoots.forEach((root) => {
    const g = buildGallery(root);
    if (g) {
      galleries.set(root.dataset.gallery, g);
      root.dataset.galleryApi = "1";

      const frame = root.querySelector(".pcard__frame");
      if (frame) {
        frame.addEventListener("click", (e) => {
          if (e.target.closest("button")) return;
          openLightbox(root.dataset.gallery);
        });
      }
    }
  });

  const lb = document.getElementById("lightbox");
  let lbList = [];
  let lbIndex = 0;
  let lbOrigin = null;
  let lbTitle = "";
  let lbCloseTimer = null;
  const lbImg = lb ? lb.querySelector(".lightbox__img") : null;
  const lbLabel = lb ? lb.querySelector(".lightbox__label") : null;
  const lbCount = lb ? lb.querySelector(".lightbox__count") : null;
  const lbPaint = () => {
    if (!lbImg || !lbList.length) return;
    lbImg.src = lbList[lbIndex].src;
    lbImg.alt = lbList[lbIndex].alt || "";
    if (lbCount) lbCount.innerHTML = `<b>${pad2(lbIndex + 1)}</b> / ${pad2(lbList.length)}`;
  };

  const lbStep = (d) => {
    if (!lbList.length) return;
    lbIndex = (lbIndex + d + lbList.length) % lbList.length;
    lbPaint();
  };

  function openLightbox(slug) {
    if (!lb) return;
    const g = galleries.get(slug);
    if (!g) return;

    clearTimeout(lbCloseTimer);
    lbList = g.items;
    lbIndex = g.index;
    lbTitle = g.label;
    lbOrigin = document.activeElement;

    if (lbLabel) lbLabel.textContent = lbTitle;
    lbPaint();

    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add("is-open"));
    document.documentElement.classList.add("lb-open");

    const closeBtn = lb.querySelector("[data-close]");
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.classList.remove("is-open");
    document.documentElement.classList.remove("lb-open");
    lbCloseTimer = setTimeout(() => {
      lb.hidden = true;
    }, 350);
    if (lbOrigin && typeof lbOrigin.focus === "function") {
      lbOrigin.focus({ preventScroll: true });
    }
  }

  if (lb) {
    lb.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeLightbox));
    const p = lb.querySelector("[data-lb-prev]");
    const n = lb.querySelector("[data-lb-next]");
    if (p) p.addEventListener("click", () => lbStep(-1));
    if (n) n.addEventListener("click", () => lbStep(1));

    lb.addEventListener("click", (e) => {
      if (e.target === lb || e.target.classList.contains("lightbox__stage")) closeLightbox();
    });

    const stage = lb.querySelector(".lightbox__stage");
    if (stage) {
      let x0 = null;
      stage.addEventListener(
        "pointerdown",
        (e) => {
          x0 = e.clientX;
        },
        { passive: true }
      );
      stage.addEventListener(
        "pointerup",
        (e) => {
          if (x0 === null) return;
          const dx = e.clientX - x0;
          x0 = null;
          if (Math.abs(dx) > 46) lbStep(dx < 0 ? 1 : -1);
        },
        { passive: true }
      );
    }
  }

  document.querySelectorAll("[data-open]").forEach((b) => {
    b.addEventListener("click", () => openLightbox(b.dataset.open));
  });

  window.addEventListener("keydown", (e) => {
    if (!lb || lb.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeLightbox();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      lbStep(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      lbStep(1);
    }
  });

  const pcards = Array.from(document.querySelectorAll(".pcard"));
  if (pcards.length) {
    let cardTops = [];
    let rafId = null;
    const measureTops = () => {
      cardTops = pcards.map((c) => parseFloat(getComputedStyle(c).top) || 0);
    };

    const check = () => {
      rafId = null;
      const vh = window.innerHeight;
      let topStuck = -1;
      const rects = pcards.map((card) => card.getBoundingClientRect());
      pcards.forEach((card, i) => {
        const rect = rects[i];

        if (rect.top < vh * 0.92) card.classList.add("is-live");
        const stuck = rect.top <= (cardTops[i] || 0) + 2;
        card.classList.toggle("is-stuck", stuck);
        if (stuck) topStuck = i;
      });

      pcards.forEach((card, i) => card.classList.toggle("is-covered", i < topStuck));

      const prog = rects.map((rect, i) => {
        const target = cardTops[i] || 0;
        return clamp((vh - rect.top) / Math.max(1, vh - target), 0, 1);
      });
      let depth = 0;
      for (let i = pcards.length - 1; i >= 0; i--) {
        const shrink = reduceMotion ? 1 : 1 - Math.min(depth, 5) * 0.055;
        pcards[i].style.setProperty("--shrink", shrink.toFixed(3));
        depth += prog[i];
      }
    };

    let settleId = null;
    const requestCheck = () => {
      if (rafId === null) rafId = requestAnimationFrame(check);

      clearTimeout(settleId);
      settleId = setTimeout(check, 160);
    };

    measureTops();
    check();
    window.addEventListener("scroll", requestCheck, { passive: true });
    window.addEventListener("resize", () => {
      measureTops();
      requestCheck();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        measureTops();
        requestCheck();
      });
    }

    const projectSection = document.getElementById("project");
    let tickId = null;
    if (projectSection && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && tickId === null) {
              tickId = setInterval(check, 350);
            } else if (!entry.isIntersecting && tickId !== null) {
              clearInterval(tickId);
              tickId = null;
            }
          });
          requestCheck();
        },
        { rootMargin: "20% 0px" }
      );
      io.observe(projectSection);
    }
  }

  const roadmap = document.querySelector(".roadmap");
  if (roadmap) {
    const REVERSE = false;
    const stage = roadmap.querySelector(".roadmap__stage");
    const svg = roadmap.querySelector(".roadmap__svg");
    const pathSoft = roadmap.querySelector(".roadmap__path--soft");
    const pathMain = roadmap.querySelector(".roadmap__path--main");
    const headGroup = roadmap.querySelector(".roadmap__head");
    const listEl = roadmap.querySelector(".roadmap__list");
    const wideMq = window.matchMedia("(min-width: 901px)");
    const steps = [
      { title: "Elektronika", meta: "Semester 1" },
      { title: "Rangkaian Logika & Teknik Digital", meta: "Semester 2" },
      { title: "Sinyal dan Sistem Kontrol Elektronik", meta: "Semester 3" },
      { title: "Teknologi Sensor dan Aktuator", meta: "Semester 3" },
      { title: "Sistem PLC", meta: "Semester 4" },
      { title: "Teknologi Bengkel dan Elektromekanik", meta: "Semester 4" },
      { title: "Perancangan Sistem Digital", meta: "Semester 4" },
      { title: "Proyek Sistem IoT", meta: "Semester 5" },
      { title: "Teknologi Robotik", meta: "Semester 5" },
      { title: "Machine Learning", meta: "Semester 5" },
      { title: "Embedded System", meta: "Semester 5" },
    ];

    let items = [];
    let totalLen = 0;
    let basePoints = [];
    let rowList = [];
    let lengthMap = null;
    let pathGeo = null;
    let node = 44;
    let cur = 0;
    let raf = null;
    const pad2 = (n) => String(n).padStart(2, "0");
    const measureLabelH = (labelW) => {
      let maxH = 0;
      items.forEach((li) => {
        li.style.setProperty("--label-w", Math.round(labelW) + "px");
        const body = li.querySelector(".ritem__body");
        if (!body) return;
        const h = body.getBoundingClientRect().height;
        if (h > maxH) maxH = h;
      });
      return Math.ceil(maxH);
    };

    const buildList = () => {
      listEl.innerHTML = "";
      const frag = document.createDocumentFragment();
      steps.forEach((s, i) => {
        const li = document.createElement("li");
        li.className = "ritem ritem--right";
        li.innerHTML =
          `<span class="ritem__icon" aria-hidden="true">` +
          `<span class="ritem__num">${pad2(i + 1)}</span></span>` +
          `<div class="ritem__body">` +
          `<h3 class="ritem__title">${s.title}</h3>` +
          `<span class="ritem__meta">${s.meta}</span>` +
          `</div>`;
        frag.appendChild(li);
      });
      listEl.appendChild(frag);
      items = Array.from(listEl.children);
    };

    const layout = () => {
      const W = stage.clientWidth;
      if (!W) return;

      const wide = wideMq.matches;
      const vh = window.innerHeight;
      const edge = wide ? 40 : 22;
      const rope =
        parseFloat(
          getComputedStyle(roadmap).getPropertyValue("--roadmap-rope")
        ) || 1;

      const nodeW =
        parseFloat(
          getComputedStyle(roadmap).getPropertyValue("--roadmap-node")
        ) || 44;
      node = nodeW;

      const swPx = parseFloat(
        getComputedStyle(roadmap).getPropertyValue("--roadmap-stroke")
      ) || 12;

      const labelFloor = 140;
      const segMin = labelFloor + 20;
      const solve = (perRowTry) => {
        const rowsTry = Math.ceil(steps.length / perRowTry);
        let lw = 200;
        let lh = 60;
        let gap = 0;
        let rad = 0;
        let right = 0;
        let left = 0;
        let segW = 0;

        for (let iter = 0; iter < 3; iter++) {
          const labelRoom = lh * 2 + 28;
          const rowGapMinPx = labelRoom + nodeW + 24;
          gap = wide
            ? Math.max(rowGapMinPx, Math.min(vh * 0.42, (W - 2 * edge) / 2))
            : rowGapMinPx;

          const rMax = Math.max(20, Math.min(gap / 2, (W - 2 * edge) / 4));
          rad = rowsTry > 1 ? Math.min(gap / 2, rMax) : 0;

          const pad = rad > 0 ? rad + edge : edge;
          right = W - pad;
          left = Math.max(pad + nodeW / 2, W - pad - rope * (W - 2 * pad));

          segW = Math.abs(right - left) / Math.max(1, perRowTry);
          const nextW = clamp(segW - 20, labelFloor, Math.max(labelFloor, W * 0.5));
          const nextH = measureLabelH(nextW) || 60;
          const stabil = Math.abs(nextW - lw) < 1 && Math.abs(nextH - lh) < 1;
          lw = nextW;
          lh = nextH;
          if (stabil) break;
        }
        return { perRow: perRowTry, rows: rowsTry, labelW: lw, labelH: lh,
                 rowGap: gap, R: rad, xR: right, xL: left, segW: segW };
      };

      const perRowCap = wide ? (W >= 1280 ? 3 : 2) : 2;
      let geo = null;
      for (let p = perRowCap; p >= 1; p--) {
        geo = solve(p);
        if (geo.segW >= segMin) break;
      }
      if (!geo) geo = solve(1);

      const perRow = geo.perRow;
      const rows = geo.rows;
      const labelW = geo.labelW;
      const labelH = geo.labelH;
      const rowGap = geo.rowGap;
      const R = geo.R;
      const xR = geo.xR;
      const xL = geo.xL;
      const labelRoom = labelH * 2 + 28;
      const capPad = Math.ceil(labelH + nodeW / 2 + 28);
      const stageH = rows > 1 ? capPad * 2 + rowGap * (rows - 1) : capPad * 2 + labelRoom;

      roadmap.style.setProperty("--roadmap-n", rows);
      roadmap.style.setProperty("--roadmap-row-h", rowGap + "px");
      roadmap.style.setProperty("--roadmap-stage-h", stageH + "px");
      const H = stage.clientHeight;
      if (!H) return;

      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

      let y0 = capPad;
      const rowPoints = [];
      const rowInfoLocal = [];
      for (let r = 0; r < rows; r++) {
        const y = y0 + rowGap * r;
        const toRight = r % 2 === 0;
        const xs = toRight ? xL : xR;
        const xe = toRight ? xR : xL;
        const from = r * perRow;
        const list = steps.slice(from, from + perRow);
        const n = list.length;
        const seg = (xe - xs) / Math.max(1, n);
        const margin = labelW / 2 + 8;
        const pts = [];
        list.forEach((s, k) => {
          const x = clamp(xs + seg * (k + 0.5), margin, W - margin);
          const pt = {
            i: from + k,
            x: x,
            y: y,
            above: toRight,
            labelW: labelW,
            labelH: labelH,
          };
          rowPoints.push(pt);
          pts.push(pt);
        });
        rowInfoLocal.push({ y: y, xs: xs, xe: xe, points: pts });
      }

      const f = (n) => Math.round(n * 100) / 100;
      const yOf = (r) => y0 + rowGap * r;
      let dBase = `M ${f(xL)} ${f(yOf(0))}`;
      for (let r = 0; r < rows; r++) {
        const y = yOf(r);
        const toRight = r % 2 === 0;
        const xe = toRight ? xR : xL;

        dBase += ` L ${f(xe)} ${f(y)}`;
        if (r >= rows - 1) break;

        const ny = yOf(r + 1);
        const dy = Math.abs(ny - y);
        dBase +=
          ` A ${f(R)} ${f(dy / 2)} 0 0 ${toRight ? 1 : 0} ` +
          `${f(xe)} ${f(ny)}`;
      }

      const d = dBase;
      pathSoft.setAttribute("d", d);
      pathMain.setAttribute("d", d);

      basePoints = rowPoints;
      rowList = rowInfoLocal;

      const halfEllipseLen = (a, b) => {
        const N = 64;
        const hStep = Math.PI / N;
        const fArc = (t) => {
          const s = Math.sin(t);
          const c = Math.cos(t);
          return Math.sqrt(a * a * c * c + b * b * s * s);
        };
        let sum = fArc(0) + fArc(Math.PI);
        for (let k = 1; k < N; k++) {
          sum += fArc(k * hStep) * (k % 2 ? 4 : 2);
        }
        return (sum * hStep) / 3;
      };

      const rowLen = Math.abs(xR - xL);
      const cumAt = [];
      let acc = 0;
      let arcLen = 0;
      for (let r = 0; r < rows; r++) {
        cumAt[r] = acc;
        acc += rowLen;
        if (r < rows - 1) {
          const dyArc = Math.abs(yOf(r + 1) - yOf(r));
          arcLen = halfEllipseLen(R, dyArc / 2);
          acc += arcLen;
        }
      }
      const pathLen = acc || 1;

      pathGeo = { y0, rowGap, rows, xL, xR, R, rowLen, cumAt, pathLen, arcLen };

      rowList.forEach((row) => {
        row.points.forEach((p) => {
          p.row = row;
        });
      });

      basePoints.forEach((p) => {
        const row = p.row;
        if (!row) { p.at = 0; return; }
        const idx = rowList.indexOf(row);
        p.at = clamp((cumAt[idx] + Math.abs(p.x - row.xs)) / pathLen, 0, 1);
      });

      rowList.forEach((row, idx) => {
        row.atStart = clamp(cumAt[idx] / pathLen, 0, 1);
        row.atEnd = clamp((cumAt[idx] + rowLen) / pathLen, 0, 1);
      });

      buildLengthMap();

      pathSoft.style.strokeWidth = swPx + "px";
      pathMain.style.strokeWidth = swPx + "px";

      const headCore = headGroup && headGroup.querySelector(".roadmap__head-core");
      const headGlow = headGroup && headGroup.querySelector(".roadmap__head-glow");
      if (headCore) {
        headCore.setAttribute("width", "34");
        headCore.setAttribute("height", "10");
        headCore.setAttribute("x", "-17");
        headCore.setAttribute("y", "-5");
        headCore.setAttribute("rx", "5");
      }
      if (headGlow) {
        headGlow.setAttribute("rx", "26");
        headGlow.setAttribute("ry", "22");
      }

      totalLen = pathMain.getTotalLength ? pathMain.getTotalLength() : pathLen;
      if (!totalLen) return;
      pathMain.style.strokeDasharray = String(totalLen);

      placeItems();

      render();
    };

    const px = (n) => String(Math.round(n * 100) / 100);
    const placeItems = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H || !totalLen || !basePoints.length) return;

      const icons = zlayer ? zlayer.children : [];

      items.forEach((li, i) => {
        const p = basePoints[i];
        if (!p) return;

        li.classList.toggle("ritem--above", p.above);
        li.classList.toggle("ritem--below", !p.above);
        li.style.transform = `translate(${px(p.x)}px, ${px(p.y)}px)`;
        li.style.setProperty("--label-w", Math.round(p.labelW) + "px");
        li.style.setProperty("--label-h", Math.round(p.labelH || 200) + "px");
        const ic = icons[i];
        if (ic) {
          ic.style.left = px(p.x) + "px";
          ic.style.top = px(p.y) + "px";
        }
      });
    };

    const READ_LINE = 1.0;
    const buildLengthMap = () => {
      if (!rowList.length) { lengthMap = null; return; }
      const n = rowList.length;
      const yStart = rowList[0].y;
      const yEnd = rowList[n - 1].y;
      const span = Math.max(1e-6, yEnd - yStart);
      const pairs = [];
      rowList.forEach((row) => {
        if (typeof row.atStart !== "number") return;

        const lo = Math.min(row.atStart, row.atEnd);
        const hi = Math.max(row.atStart, row.atEnd);
        const tRow = clamp((row.y - yStart) / span, 0, 1);
        const dT = n > 1 ? 0.08 / (n - 1) : 0;
        pairs.push({ t: clamp(tRow - dT, 0, 1), at: lo });
        pairs.push({ t: clamp(tRow, 0, 1), at: hi });
      });
      if (!pairs.length) { lengthMap = null; return; }
      lengthMap = pairs;
    };

    const mapLength = (t) => {
      if (!lengthMap || lengthMap.length < 2) return t;
      const p = lengthMap;
      if (t <= p[0].t) return p[0].at;
      for (let i = 1; i < p.length; i++) {
        if (t <= p[i].t) {
          const a = p[i - 1];
          const b = p[i];
          const f = (t - a.t) / Math.max(1e-6, b.t - a.t);
          return clamp(a.at + (b.at - a.at) * f, 0, 1);
        }
      }
      return p[p.length - 1].at;
    };

    const progressRaw = () => {
      if (!rowList.length) return 0;
      const box = stage.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const n = rowList.length;
      const readY = vh * READ_LINE - box.top;
      const yStart = rowList[0].y;
      const yEnd = rowList[n - 1].y;
      if (readY <= yStart) return 0;
      const raw = (readY - yStart) / Math.max(1e-6, yEnd - yStart);
      return clamp(raw, 0, 1);
    };

    const progressTarget = () => {
      if (prefersReduce()) return 1;
      return mapLength(progressRaw());
    };

    const arcLenTo = (a, b, th) => {
      if (th <= 0) return 0;
      const N = 32;
      const hStep = th / N;
      const fArc = (t) => {
        const s = Math.sin(t);
        const c = Math.cos(t);
        return Math.sqrt(a * a * c * c + b * b * s * s);
      };
      let sum = fArc(0) + fArc(th);
      for (let k = 1; k < N; k++) sum += fArc(k * hStep) * (k % 2 ? 4 : 2);
      return (sum * hStep) / 3;
    };

    const thForArcLen = (a, b, len, full) => {
      if (full <= 0 || len <= 0) return 0;
      if (len >= full) return Math.PI;
      let lo = 0;
      let hi = Math.PI;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (arcLenTo(a, b, mid) < len) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    };

    const tipAt = (frac) => {
      const g = pathGeo;
      if (!g) return null;
      const target = clamp(frac, 0, 1) * g.pathLen;
      const dyArc = g.rows > 1 ? Math.abs(g.rowGap) : 0;
      const arcLen = dyArc > 0 ? g.arcLen : 0;
      let acc2 = 0;
      for (let r = 0; r < g.rows; r++) {
        const y = g.y0 + g.rowGap * r;
        const toRight = r % 2 === 0;
        const xs = toRight ? g.xL : g.xR;
        const xe = toRight ? g.xR : g.xL;

        if (target <= acc2 + g.rowLen) {
          const t = g.rowLen ? (target - acc2) / g.rowLen : 0;
          return { x: xs + (xe - xs) * t, y: y, ang: toRight ? 0 : 180 };
        }
        acc2 += g.rowLen;
        if (r >= g.rows - 1) break;

        if (arcLen > 0 && target <= acc2 + arcLen) {
          const a = g.R;
          const b = dyArc / 2;
          const th = thForArcLen(a, b, target - acc2, arcLen);
          const ny = y + (g.rowGap >= 0 ? dyArc : -dyArc);
          const cy = (y + ny) / 2;
          const x = xe + a * Math.sin(th) * (toRight ? 1 : -1);
          const yy = cy - b * Math.cos(th);
          const dx = Math.cos(th) * a * (toRight ? 1 : -1);
          const dyy = b * Math.sin(th);
          return { x: x, y: yy, ang: (Math.atan2(dyy, dx) * 180) / Math.PI };
        }
        acc2 += arcLen;
      }

      const lastRight = (g.rows - 1) % 2 === 0;
      return {
        x: lastRight ? g.xR : g.xL,
        y: g.y0 + g.rowGap * (g.rows - 1),
        ang: lastRight ? 0 : 180,
      };
    };

    const render = () => {
      if (!totalLen) return;
      pathMain.style.strokeDashoffset = String(totalLen * (1 - cur));

      if (headGroup && pathGeo) {
        const tip = tipAt(cur);
        if (tip) {
          headGroup.setAttribute(
            "transform",
            `translate(${tip.x.toFixed(2)} ${tip.y.toFixed(2)}) rotate(${tip.ang.toFixed(1)})`
          );
          headGroup.style.opacity = cur > 0.004 && cur < 0.998 ? "1" : "0";
        }
      }

      const icons = zlayer ? zlayer.children : [];
      items.forEach((it, i) => {
        const p = basePoints[i];
        const on = p ? cur >= (p.at || 0) - 0.0015 : false;
        if (on) it.classList.add("is-in");
        else if (REVERSE) it.classList.remove("is-in");

        it.classList.toggle("is-ahead", !on);

        const ic = icons[i];
        if (ic) ic.classList.toggle("is-in", on);
      });
    };

    const step = () => {
      raf = null;
      const target = progressTarget();

      cur = Math.abs(target - cur) < 0.0006 ? target : cur + (target - cur) * 0.16;
      render();
      if (Math.abs(target - cur) > 0.0006) raf = requestAnimationFrame(step);
    };
    const kick = () => {
      if (raf === null) raf = requestAnimationFrame(step);
    };

    buildList();

    const zlayer = document.createElement("div");
    zlayer.className = "roadmap__z";
    zlayer.setAttribute("aria-hidden", "true");
    items.forEach((li) => {
      const ic = li.querySelector(".ritem__icon");
      if (ic) zlayer.appendChild(ic);
    });
    stage.appendChild(zlayer);
    cur = prefersReduce() ? 1 : 0;

    let lastKey = "";
    const layoutOnce = () => {
      const key =
        stage.clientWidth + "x" + stage.clientHeight + "|" +
        Math.round(window.innerHeight) + "|" + (wideMq.matches ? 1 : 0);
      if (key === lastKey) return false;
      lastKey = key;
      layout();
      return true;
    };

    layoutOnce();
    if (!prefersReduce()) cur = progressTarget();
    render();

    window.addEventListener("scroll", kick, { passive: true });

    let rz = null;
    const onResize = () => {
      if (rz) clearTimeout(rz);
      rz = setTimeout(() => {
        rz = null;
        layoutOnce();
        kick();
      }, 150);
    };
    window.addEventListener("resize", onResize);
    if (wideMq.addEventListener) wideMq.addEventListener("change", onResize);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        lastKey = "";
        layoutOnce();
        kick();
      });
    }

    if ("ResizeObserver" in window) {
      let roRaf = null;
      const ro = new ResizeObserver(() => {
        if (roRaf === null) {
          roRaf = requestAnimationFrame(() => {
            roRaf = null;

            if (layoutOnce()) kick();
          });
        }
      });
      ro.observe(stage);
    }
  }

  apply();
})();

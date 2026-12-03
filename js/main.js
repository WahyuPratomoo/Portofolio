/* ============================================================
   WAHYU PRATOMO — TAHAP 1: BERANDA
   Tidak ada layar loading. Halaman langsung tampil, lalu Beranda
   beranimasi masuk sendiri (lihat `js-entrance` di <head> + `afterEntrance()`).
   ============================================================ */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* dibaca ulang saat dibutuhkan: di beberapa browser/perangkat, preferensi
     ini baru terbaca setelah skrip mulai berjalan */
  const prefersReduce = () =>
    reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* Kurva kecepatan trapesium: naik pelan (a), konstan, turun pelan (a),
     dinormalkan ke 0..1. Dipakai untuk putaran agar akselerasi dan
     deselerasinya tidak terasa sebagai hentakan. */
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

  /* ==========================================================
     1. AUTO-FIT NAMA: baris terpanjang mengisi lebar layar
     ========================================================== */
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

    /* kalau nama terlalu besar sampai Beranda melebihi satu layar
       (jendela lebar tapi pendek), perkecil seperlunya agar tombol
       dan deskripsi tetap terlihat di layar pertama */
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

  /* ==========================================================
     2. PARALLAX NAMA (aktif setelah animasi masuk selesai)
     ========================================================== */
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

  /* ==========================================================
     3. KURSOR KUSTOM
     Menyimpan kelas state di <body>:
       is-hover -> pointer di atas elemen interaktif (cincin membesar)
       is-press -> sedang menekan
       is-text  -> pointer di atas teks
     ========================================================== */
  const cursor = document.getElementById("cursor");
  if (cursor && finePointer && !reduceMotion) {
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let cx = mx;
    let cy = my;
    let rafId = null;

    /* Kursor mengikuti pointer hampir seketika. Nilai 0.2 sebelumnya membuat
       kursor tertinggal ~5–8 frame (80–130 ms) di belakang pointer asli —
       itu sumber utama rasa "delay" saat hover. 0.55 hampir menempel tanpa
       kehilangan kehalusan gerak. */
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

    /* target yang dianggap "bisa diapa-apakan" */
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
      /* target kosong / body / html = tidak ada apa pun di bawah pointer */
      const bare =
        !target ||
        target === document.body ||
        target === document.documentElement ||
        (target.nodeType === 1 && (target.tagName === "BODY" || target.tagName === "HTML"));
      const el = !bare && target.closest ? target.closest(TARGETS) : null;
      setState(!!el, "is-hover");

      /* di atas teks saja (bukan di dalam target interaktif) */
      const inText = !el && target && target.closest ? !!target.closest(TEXTY) : false;
      setState(inText, "is-text");
    };

    document.addEventListener("pointerover", (e) => sync(e.target), { passive: true });
    /* Jaring pengaman: `pointerout` tidak selalu datang (elemen dihapus,
       dipindah animasi, atau pointer keluar jendela) sehingga hover bisa
       "menempel". Dulu `sync()` dipanggil di SETIAP `pointermove`, dan tiap
       panggilan menjalankan beberapa `closest()` yang memicu pembacaan layout
       — hasilnya hover terasa tertinggal. Sekarang hanya diproses kalau
       elemen di bawah pointer benar-benar BERUBAH. */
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
        /* hanya perbarui kalau benar-benar keluar dari elemen (bukan pindah
           ke anaknya), supaya state tidak berkedip saat melintasi teks */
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

  /* ==========================================================
     4. ANIMASI MASUK BERANDA (tanpa layar loading)
     Halaman langsung tampil. Yang menjaga animasi masuk SELALU
     terlihat ada dua hal:
       a. <head>/awal <body> memasang `js-entrance` SEBELUM pelukisan
          pertama, jadi nama sudah beranimasi dari keadaan tersembunyi
          (tidak sempat tergambar diam lebih dulu seperti saat dulu
          menunggu font/gambar/event load — itulah sebabnya animasi
          kadang tidak terlihat pada kunjungan pertama).
       b. `afterEntrance()` dijalankan segera di sini — tanpa menunggu
          aset — supaya parallax baru aktif setelah nama selesai naik.
     ========================================================== */

  /* parallax baru hidup setelah animasi masuk nama selesai */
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
    // jaring pengaman: kalau `animationend` tidak datang (mis. tab
    // disembunyikan, atau animasi dimatikan sistem), tetap lanjut
    setTimeout(() => {
      entranceDone = true;
      kick();
    }, 1800);
  };

  afterEntrance();

  /* ==========================================================
     5. ANIMASI MASUK ANTAR BAGIAN
     elemen .reveal muncul saat bagiannya masuk viewport
     ========================================================== */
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

  /* ==========================================================
     6b. ABOUT: animasi masuk + keluar menuju bagian berikutnya
     ========================================================== */
  const aboutSec = document.getElementById("about");
  if (aboutSec) {
    let aboutRaf = null;
    const updateAbout = () => {
      aboutRaf = null;
      if (reduceMotion) return;
      const rect = aboutSec.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 saat About masih nyaman di layar, 1 saat hampir keluar ke atas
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

  /* ==========================================================
     6c. ORGANISASI: animasi keluar saat menuju Contact
     Tiap kartu dinilai dari posisinya sendiri, jadi kartu atas pudar
     lebih dulu daripada kartu bawah — bukan seluruh bagian sekaligus.
     ========================================================== */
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
        // 0 saat kartu masih utuh di layar, 1 saat tepi bawahnya
        // melewati bagian atas layar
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

  /* ==========================================================
     6d. SKILL: kartu menyebar dari tumpukan + sorot daftar
     ========================================================== */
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

    /* 9 kartu duduk di satu lingkaran (orbit). --cellX/--cellY adalah
       selisih pusat kartu terhadap pusat dek, dipakai untuk menghitung
       geseran supaya kartu bisa berada di orbit sekaligus mendarat pas
       di sel grid-nya. */
    const N = cards.length || 1;
    const cellX = [];
    const cellY = [];
    const baseAng = [];
    let orbitR = 160;
    let orbitKY = 0.4;
    let orbitK = 1;

    /* fase: 0.00–0.54 memutar orbit penuh (dengan easing halus),
       0.54–0.66 mengerut jadi tumpukan di tengah, lalu 0.66–1.00 kartu
       dibagikan satu per satu ke sel grid-nya. Rentang putaran sengaja
       panjang supaya tidak terasa cepat saat digulir. */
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
      /* lebar kartu dipublikasikan supaya ukuran huruf nama di kartu bisa
         menyesuaikan dan tidak terpotong saat dek mengecil */
      deck.style.setProperty("--cw", Math.round(cw) + "px");
      cards.forEach((card, i) => {
        cellX[i] = card.offsetLeft + card.offsetWidth / 2 - deckW / 2;
        cellY[i] = card.offsetTop + card.offsetHeight / 2 - deckH / 2;
        baseAng[i] = (i / N) * Math.PI * 2 - Math.PI / 2;
      });

      /* Jari-jari orbit mengikuti lebar kartu (dek sekarang berdiri sendiri
         di tengah panggung), lalu dibatasi jarak nyata pusat dek ke tepi
         viewport supaya kartu di titik terjauh tidak pernah terpotong. */
      const br = deck.getBoundingClientRect();
      const centerX = br.left + br.width / 2;
      const room = Math.min(centerX, window.innerWidth - centerX) - 12;
      const halfFit = (cw * 0.5) * 0.92;
      orbitR = clamp(
        Math.min(cw * 2.6, room - halfFit),
        cw * 0.9,
        cw * 3.2
      );
      /* Bentuk lingkaran: di dek lebar cukup elips gepeng, tapi di dek
         sempit (mobile) elips gepeng membuat kartu atas/bawah berdesakan.
         Karena itu lingkaran makin bulat saat orbitR mendekati lebar kartu. */
      orbitKY = clamp(0.74 + (1.7 - orbitR / cw) * 0.48, 0.74, 1.06);
      /* Skala kartu saat orbit: cincin di dek sempit terlalu rapat untuk
         ukuran kartu penuh, jadi kartu dikecilkan sebanding kerapatan
         lingkaran (orbitR relatif terhadap lebar kartu). */
      orbitK = clamp((orbitR / cw - 0.55) / 1.15, 0.5, 1);

      const boxH = box.offsetHeight;
      pinTop = Math.max(84, Math.round((window.innerHeight - boxH) / 2));

      if (mqWide.matches) {
        box.style.setProperty("--pin-top", pinTop + "px");
        // ruang gulir tambahan supaya semua kartu selesai mendarat
        if (skillSec) {
          skillSec.style.setProperty("--pin-pad", pinTop + 40 + "px");
        }
        travel = Math.max(1, grid.offsetHeight - boxH);
      } else {
        box.style.removeProperty("--pin-top");
        if (skillSec) skillSec.style.removeProperty("--pin-pad");
      }
    };

    /* gerak idle: dek berputar pelan sendiri walau belum digulir,
       lalu memudar begitu kartu mulai menyebar */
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

    /* putaran orbit + penyebaran ke grid, keduanya digerakkan gulir */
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
        // pastikan offset sticky selalu sinkron walau measure sempat terlewat
        box.style.setProperty("--pin-top", pinTop + "px");
        // selama dek "dipin", progres dibaca dari gulir panggung
        const top = grid.getBoundingClientRect().top;
        p = clamp((pinTop - top) / travel, 0, 1);
      } else {
        box.style.removeProperty("--pin-top");
        // di layar sempit dek ikut mengalir: progres dari titik tengah dek,
        // supaya lingkaran berputar saat dek benar-benar terlihat penuh
        const r = box.getBoundingClientRect();
        const center = r.top + r.height / 2;
        p = clamp((vh * 0.72 - center) / (vh * 0.3), 0, 1);
      }

      // lingkaran berputar satu putaran penuh lebih dulu. Profil
      // kecepatannya trapesium halus: naik pelan dari diam, konstan di
      // tengah, lalu turun pelan sampai berhenti tepat sebelum kartu
      // menyebar. Tidak ada hentakan di awal maupun akhir.
      const st = clamp(p / SPIN_END, 0, 1);
      const spinEase = trapEase(st, 0.24);
      const spinScroll = spinEase * Math.PI * 2;
      // ditambah gerak idle yang memudar sebelum kartu mulai menyebar
      const spin = spinScroll + idleAng * (1 - clamp(p / 0.35, 0, 1));

      /* Setelah berputar, lingkaran MENGERUT ke tengah dek menjadi tumpukan
         kecil (belum ada kartu yang mendarat), baru kemudian kartu dibagikan
         satu per satu dari tumpukan itu ke sel grid-nya. Urutan ini yang
         membuat tidak ada kartu yang melayang menembus kartu lain. */
      const gather = clamp((p - SPIN_END) / (GATHER_END - SPIN_END), 0, 1);
      // easing "cepat di awal": lingkaran langsung mengerut jadi tumpukan
      // begitu putaran selesai, jadi fase setengah jadi tidak berlama-lama
      const gatherE = Math.pow(gather, 0.45);
      // radius & kemiringan orbit diluruhkan hampir habis saat mengumpul,
      // supaya hasilnya tumpukan rapi (bukan kipas kartu yang menyebar)
      const liveR = orbitR * Math.pow(1 - gather, 2.6);
      const liveSc = 1 - 0.14 * gatherE;
      const mid = (N - 1) / 2;
      // kemiringan orbit 3D diluruhkan lebih cepat daripada radius, jadi
      // begitu mengumpul kartu sudah tegak dan menumpuk rata
      const tiltK = 1 - Math.pow(gather, 0.35);

      cards.forEach((card, i) => {
        const ts = clamp((p - spreadStart[i]) / SPREAD_WIN, 0, 1);
        const e = 1 - Math.pow(1 - ts, 3);

        const ang = baseAng[i] + spin;
        const sin = Math.sin(ang);
        const cos = Math.cos(ang);

        // titik di lingkaran (elips karena miring), mengecil ke tengah
        const ox = liveR * sin;
        const oy = liveR * orbitKY * cos;

        // saat mengerut jadi tumpukan, tiap kartu diberi sedikit geseran
        // (fan) supaya terlihat seperti dek yang ditumpuk, bukan bertumpuk
        // tepat di satu titik
        const fan = (i - mid) * gatherE;
        const fanK = fan * clamp(orbitK, 0.6, 1);
        const oxf = ox + fanK * 5.2;
        const oyf = oy - fanK * 3.4;

        // kartu di depan lebih besar & lebih dekat kamera. Kartu belakang
        // TIDAK dibuat transparan (supaya tidak terlihat "menembus"), cukup
        // digelapkan lewat --veil seperti kartu yang tertutup bayangan.
        const depth = (cos + 1) / 2;
        // saat masih mengorbit kartu diskalakan agar cincin tidak berdesakan;
        // begitu mengerut jadi tumpukan, skalanya dikembalikan mendekati
        // ukuran penuh supaya tumpukan tetap terbaca (terutama di mobile)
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
        // kartu yang sedang terbang naik sedikit di puncak jalurnya, jadi
        // terlihat "diambil" dari tumpukan — bukan menembus kartu di bawahnya
        card.style.setProperty("--lift", (Math.sin(Math.PI * ts) * 20).toFixed(1) + "px");

        if (e > 0.985) {
          card.style.removeProperty("z-index");
        } else if (e > 0) {
          // sedang dibagikan ke sel grid → di atas kartu yang sudah mendarat
          card.style.zIndex = "34";
        } else {
          // masih di orbit / tumpukan → urut kedalaman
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

    /* putaran idle hanya berjalan selama dek masih di orbit (belum menyebar)
       dan tidak aktif saat pengguna meminta gerak dikurangi */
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

  /* navigasi internal: gulir halus, hormati reduced motion */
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
      if (history.replaceState) history.replaceState(null, "", id);
    });
  });

  /* ==========================================================
     6. HEADER: latar saat digulir + penanda bagian aktif
     ========================================================== */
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

  /* ==========================================================
     7. PROYEK: galeri gambar + lightbox
     ========================================================== */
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

    /* geser / swipe di area gambar */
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

      /* klik gambar → buka lightbox */
      const frame = root.querySelector(".pcard__frame");
      if (frame) {
        frame.addEventListener("click", (e) => {
          if (e.target.closest("button")) return;
          openLightbox(root.dataset.gallery);
        });
      }
    }
  });

  /* --- lightbox --- */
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

    /* swipe di lightbox */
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

  /* tombol "Buka galeri" di tiap kartu */
  document.querySelectorAll("[data-open]").forEach((b) => {
    b.addEventListener("click", () => openLightbox(b.dataset.open));
  });

  /* keyboard: panah & escape saat lightbox terbuka */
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

  /* ==========================================================
     8. Tumpukan kartu: tandai kartu yang sudah "mendarat"
     ========================================================== */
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
        // isi kartu mulai tampil sedikit sebelum kartu benar-benar menempel
        if (rect.top < vh * 0.92) card.classList.add("is-live");
        const stuck = rect.top <= (cardTops[i] || 0) + 2;
        card.classList.toggle("is-stuck", stuck);
        if (stuck) topStuck = i;
      });
      // kartu yang sudah tertutup kartu lain: sembunyikan bar jendelanya
      pcards.forEach((card, i) => card.classList.toggle("is-covered", i < topStuck));

      /* kartu yang sedang tampil paling besar; kartu yang sudah dilewati
         mengecil bertahap mengikuti posisi kartu berikutnya */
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
      // jaring pengaman: evaluasi ulang setelah scroll benar-benar berhenti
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

    /* selama bagian Project terlihat, segarkan status kartu secara berkala
       agar strip tetap rapi walau ada pergeseran layout (font/gambar) */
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

  /* ==========================================================
     8b. MATA KULIAH — ROADMAP
     Satu garis tebal digambar bertahap mengikuti gulir; tiap
     langkah muncul saat ujung garis melewati posisinya.

     MENAMBAH / MENGGANTI LANGKAH: cukup ubah array `steps`.
       title  : judul besar
       desc   : isi kartu deskripsi
       meta   : teks kecil di atas judul (mis. "Semester 4")
       icon   : markup SVG (opsional; kosong = lingkaran bernomor)
       side   : "right" / "left" — di layar kecil selalu "right"
       at     : posisi 0–1 sepanjang garis

     Cukup ubah array itu: tinggi panggung, titik, dan garis
     dihitung ulang otomatis.
     ========================================================== */
  const roadmap = document.querySelector(".roadmap");
  if (roadmap) {
    /* true: langkah yang sudah lewat hilang lagi saat digulir ke atas */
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

    /* Pengaturan bentuk jalur zig-zag (semua dihitung ulang di layout()):
       - segmen mendatar bolak-balik kiri ↔ kanan,
       - tiap ujung disambung belokan U (setengah lingkaran),
       - tiap langkah duduk di TENGAH segmen mendatar, jadi tidak pernah
         berada di tikungan dan garisnya selalu tampak rapi.

       MENAMBAH / MENGGANTI MATA KULIAH: cukup ubah array `steps`
       (title = nama mata kuliah, meta = semester). Jumlah belokan dan
       tinggi panggung menyesuaikan sendiri. */

    let items = [];
    let totalLen = 0;
    /* posisi tiap mata kuliah di panggung: {i, x, y, above, at, labelW, labelH} */
    let basePoints = [];
    /* data tiap baris zig-zag: {y, xs, xe, atStart, atEnd, points} */
    let rowList = [];
    /* tabel kecepatan gulir: posisi baca (px) → fraksi panjang jalur */
    let lengthMap = null;
    /* geometri jalur untuk kepala garis: {y0, rowGap, rows, xL, xR, R, segLen}
       dipakai menghitung posisi ujung garis tanpa `getPointAtLength()` */
    let pathGeo = null;
    /* diameter penanda (px), disimpan dari layout() */
    let node = 44;
    let cur = 0;
    let raf = null;

    const pad2 = (n) => String(n).padStart(2, "0");

    /* Tinggi label NYATA. Lebar label menentukan berapa baris judul yang
       terpakai, jadi tinggi label tidak bisa ditebak dari ukuran font saja
       (dugaan lama: "3 baris judul" → 94px, padahal di ponsel paling tinggi
       hanya 58px). Lebar label disetel sementara lalu diukur hasilnya. */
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

    /* --- daftar mata kuliah dibuat dari array, urut sesuai data ---
       Hanya nama mata kuliah + semester (tanpa penjelasan). */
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

    /* ---------------------------------------------------------------
       Jalur zig-zag: segmen mendatar bolak-balik, tiap ujung disambung
       belokan U (setengah lingkaran). Radius belokan = setengah jarak
       baris, jadi tidak pernah ada sisa garis lurus vertikal di ujung —
       semua sambungan singgung (tangent), tanpa sudut patah.
       --------------------------------------------------------------- */

    const layout = () => {
      const W = stage.clientWidth;
      if (!W) return;

      const wide = wideMq.matches;
      const vh = window.innerHeight;

      /* ---------------------------------------------------------------
         Geometri zig-zag.
         Baris mendatar: bergantian kanan → kiri → kanan …, tiap baris
         menampung `perRow` mata kuliah. Label selalu diletakkan di sisi
         LUAR belokan baris itu (baris ke kanan → label di atas garis,
         baris ke kiri → label di bawah garis) supaya tidak menabrak
         baris berikutnya.

         `perRow` TIDAK boleh dipatok dari lebar layar saja: dua label
         berdampingan butuh lebar minimum supaya judulnya tidak saling
         menimpa. Di 600px, dua kolom menyisakan segmen 127px padahal
         label butuh ≥140px — hasilnya bertumpuk. Jadi `perRow` dipilih
         dari lebar segmen yang benar-benar tersedia.
         --------------------------------------------------------------- */
      /* Margin ke tepi panggung: ruang ini menjadi tempat busur U menonjol,
         jadi jangan terlalu tipis. */
      const edge = wide ? 40 : 22;
      /* lebar zig-zag diatur CSS (--roadmap-rope): 1 = selebar panggung */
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

      /* lebar minimum satu kolom supaya judul + semester tetap terbaca
         tanpa saling menimpa tetangganya. Nilai ini juga lantai `labelW`,
         jadi segmen harus ≥ labelFloor + napas. */
      const labelFloor = 140;
      const segMin = labelFloor + 20;

      /* ---------------------------------------------------------------
         LEBAR LABEL per kolom.

         PENTING: lebarnya harus dihitung dari panjang SEGMEN MENDATAR
         yang sebenarnya (jarak antar titik), bukan dari lebar panggung.
         Dulu rumusnya `(W - 2*edge) / perRow`, padahal jalur menyusut
         lagi oleh padding busur U (pad = R + edge) dan tepi label. Di
         lebar 768–1024 hasilnya terlalu lebar, sehingga dua label di
         baris yang sama saling menimpa.

         Karena R (radius busur) bergantung pada rowGap, dan rowGap
         bergantung pada labelH, dan labelH bergantung pada labelW —
         ketiganya dihitung berulang sampai nilainya stabil.

         Jumlah kolom (`perRow`) dipilih dengan MENCOBA dari yang
         terbanyak: kalau hasilnya segmen terlalu sempit untuk label,
         turunkan satu kolom. Ini yang membuat 390–600px memakai satu
         kolom (dua kolom di lebar itu membuat label 140px meluber ke
         kolom sebelahnya), sementara 768px ke atas tetap dua/tiga kolom.
         --------------------------------------------------------------- */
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
          /* 1. jarak baris dari tinggi label yang sedang dipakai */
          const labelRoom = lh * 2 + 28;
          const rowGapMinPx = labelRoom + nodeW + 24;
          gap = wide
            ? Math.max(rowGapMinPx, Math.min(vh * 0.42, (W - 2 * edge) / 2))
            : rowGapMinPx;

          /* 2. radius busur U: maksimum setengah jarak baris, dibatasi
             seperempat lebar supaya baris mendatar tidak habis */
          const rMax = Math.max(20, Math.min(gap / 2, (W - 2 * edge) / 4));
          rad = rowsTry > 1 ? Math.min(gap / 2, rMax) : 0;

          /* 3. tepi jalur: busur U menonjol ke luar, jadi butuh ruang
             R + edge di tiap sisi agar tidak menyentuh tepi panggung */
          const pad = rad > 0 ? rad + edge : edge;
          right = W - pad;
          left = Math.max(pad + nodeW / 2, W - pad - rope * (W - 2 * pad));

          /* 4. panjang satu segmen mendatar = jarak antar titik */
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

      /* kandidat terbanyak dulu; ambil yang segmennya cukup untuk label */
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

      /* ---------------------------------------------------------------
         TINGGI PANGGUNG dihitung dari KEBUTUHAN ISI, bukan dari tebakan
         `vh × jumlah baris`.

         Dulu tingginya `--roadmap-n × --roadmap-row-h` (di ponsel
         46vh × 11 = 4271px) padahal jalurnya hanya butuh ±2800px. Sisa
         1471px lalu dibagi rata oleh `y0 = (H - span) / 2`, sehingga
         muncul 725px ruang kosong di atas baris pertama dan 746px di
         bawah baris terakhir — itulah jarak menganga yang terlihat di
         layar ponsel.
         --------------------------------------------------------------- */
      /* ruang atas/bawah panggung: tinggi label terluar + setengah
         penanda + napas. Baris pertama & terakhir jadi benar-benar
         menempel ke tepi panggung, tidak melayang di tengah. */
      const labelRoom = labelH * 2 + 28;
      const capPad = Math.ceil(labelH + nodeW / 2 + 28);

      const stageH = rows > 1 ? capPad * 2 + rowGap * (rows - 1) : capPad * 2 + labelRoom;
      /* tinggi panggung diserahkan ke CSS lewat variabel, jadi tidak ada
         angka `vh` yang perlu ditebak di dua tempat */
      roadmap.style.setProperty("--roadmap-n", rows);
      roadmap.style.setProperty("--roadmap-row-h", rowGap + "px");
      roadmap.style.setProperty("--roadmap-stage-h", stageH + "px");
      const H = stage.clientHeight;
      if (!H) return;

      /* SVG memakai viewBox seukuran panggung dalam piksel, jadi tidak ada
         pelar skala: tebal garis dan ukuran kepala tetap seperti ditulis. */
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

      /* ---------------------------------------------------------------
         Baris mendatar bolak-balik kiri ↔ kanan; tiap baris memuat
         `perRow` mata kuliah (dihitung di atas sebelum mengukur H).
         --------------------------------------------------------------- */
      let y0 = capPad;

      /* titik tengah tiap segmen mendatar = posisi mata kuliah */
      const rowPoints = [];
      /* data tiap baris: dipakai untuk memetakan gulir → panjang jalur.
         `xStart`/`xEnd` = ujung baris (batas di mana baris itu benar-benar
         mulai & selesai digambar); `points` = titik mata kuliah di baris itu. */
      const rowInfoLocal = [];
      for (let r = 0; r < rows; r++) {
        const y = y0 + rowGap * r;
        const toRight = r % 2 === 0;
        const xs = toRight ? xL : xR;
        const xe = toRight ? xR : xL;
        /* mata kuliah pada baris ini */
        const from = r * perRow;
        const list = steps.slice(from, from + perRow);
        const n = list.length;
        /* Titik ditaruh merata di tengah segmen kolom. Lebar label dibatasi
           oleh jarak antar titik tetangga (itu satu-satunya syarat supaya
           label tidak bertumpuk), dan tidak boleh melebihi panggung.
           Judul panjang dibiarkan membungkus ke baris berikutnya — lebih
           baik 2–3 baris rapi daripada satu baris terpotong. */
        /* `seg` bertanda: negatif untuk baris yang digambar ke KIRI (xs di
           kanan, xe di kiri). Itu memang dipakai untuk menaruh titik (urutan
           terbalik), tetapi LEBAR label harus dari jarak mutlaknya — kalau
           tidak, baris ke kiri mendapat seg negatif dan lebar label jatuh ke
           lantai minimum. */
        const seg = (xe - xs) / Math.max(1, n);
        /* setengah lebar label: titik di ujung baris tidak boleh lebih dekat
           dari ini ke tepi panggung, kalau tidak labelnya terpotong */
        const margin = labelW / 2 + 8;
        const pts = [];
        list.forEach((s, k) => {
          /* digeser ke dalam seperlunya (hanya titik ujung yang kena) */
          const x = clamp(xs + seg * (k + 0.5), margin, W - margin);
          const pt = {
            i: from + k,
            x: x,
            y: y,
            /* label di atas untuk baris ke kanan, di bawah untuk baris ke kiri */
            above: toRight,
            labelW: labelW,
            labelH: labelH,
          };
          rowPoints.push(pt);
          pts.push(pt);
        });
        rowInfoLocal.push({ y: y, xs: xs, xe: xe, points: pts });
      }

      /* --- jalur SVG: baris mendatar + belokan U setengah elips ---
         Tiap baris bergerak ke satu arah; di ujungnya garis berbelok 180°
         lalu lanjut ke baris berikutnya dengan arah berlawanan. Semua
         sambungan singgung, jadi tidak ada sudut patah, dan garis tidak
         pernah keluar dari tepi panggung. */
      const f = (n) => Math.round(n * 100) / 100;
      const yOf = (r) => y0 + rowGap * r;

      let dBase = `M ${f(xL)} ${f(yOf(0))}`;
      for (let r = 0; r < rows; r++) {
        const y = yOf(r);
        const toRight = r % 2 === 0;
        const xe = toRight ? xR : xL;
        /* baris mendatar */
        dBase += ` L ${f(xe)} ${f(y)}`;
        if (r >= rows - 1) break;

        /* Belokan U: setengah ELIPS dari (xe, y) ke (xe, ny).
           rx = R (seberapa jauh tonjolan ke luar), ry = dy/2 (setengah
           jarak baris) sehingga busur selalu membentang TEPAT satu jarak
           baris.

           Kenapa elips, bukan lingkaran? Versi sebelumnya memakai
           lingkaran ber-radius R lalu — ketika R lebih kecil dari dy/2 —
           menyambungnya dengan garis lurus vertikal (`L`). Busur
           lingkaran berakhir dengan arah MENDATAR, sedangkan garis
           sambungnya TEGAK, jadi muncul sudut 90° yang terlihat sebagai
           garis "patah" di layar ponsel (R kecil karena dibatasi lebar
           panggung). Dengan elips yang tingginya pas satu jarak baris,
           titik awal & akhir busur berada di puncak dan dasar elips —
           arah garis di keduanya mendatar, sama dengan baris mendatar
           yang menyambungnya. Tidak ada patahan, tidak perlu garis
           sambung. */
        const ny = yOf(r + 1);
        const dy = Math.abs(ny - y);
        dBase +=
          ` A ${f(R)} ${f(dy / 2)} 0 0 ${toRight ? 1 : 0} ` +
          `${f(xe)} ${f(ny)}`;
      }

      const d = dBase;
      pathSoft.setAttribute("d", d);
      pathMain.setAttribute("d", d);

      /* posisi tiap mata kuliah langsung dari koordinat baris (bukan dari
         panjang busur), jadi tidak pernah jatuh di dalam belokan */
      basePoints = rowPoints;
      rowList = rowInfoLocal;

      /* ---------------------------------------------------------------
         FRAKSI PANJANG BUSUR — DIHITUNG ANALITIS, TANPA SAMPLING SVG.

         Dulu bagian ini memanggil `getPointAtLength()` 2001 kali untuk
         mencari fraksi terdekat tiap titik, lalu mencarinya dengan
         pemindaian linear 2001 langkah per titik. Satu panggilan
         `getPointAtLength` butuh ±0,5 ms (di ponsel bisa 3-5x lebih
         lambat), jadi satu `layout()` memakan 6-16 DETIK dan membekukan
         main thread: browser tidak sempat melukis apa pun sehingga yang
         terlihat hanya nama di Beranda. Karena `layout()` dipanggil tiga
         kali (awal, `fonts.ready`, dan ResizeObserver), totalnya bisa
         puluhan detik di HP.

         Jalurnya sendiri sangat sederhana — tiap baris berupa SEGMEN
         MENDATAR dengan panjang sama, dan antar baris disambung busur
         setengah ELIPS (rx = R, ry = dy/2). Jadi panjang kumulatifnya
         bisa dihitung langsung: O(jumlah baris), tanpa menyentuh DOM.
         Hasilnya identik dengan sampling, tetapi selesai dalam mikrodetik.
         --------------------------------------------------------------- */
      /* panjang busur setengah ELIPS — integrasi Simpson.
         Aproksimasi Ramanujan (galat ±0,1%) tidak cukup di sini: pada
         jalur 4200px galatnya menjadi ±4px, sehingga kepala garis meleset
         dari ujung garis. Simpson dengan 64 pias akurat sampai <0,01px
         dan tetap murah (hanya matematika, tanpa DOM).

         Elemen panjang busur untuk x = a·sin t, y = b·cos t adalah
         sqrt(a²cos²t + b²sin²t) dt — perhatikan cos pada suku `a` dan sin
         pada suku `b` (kebalikan dari bentuk parameternya). */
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
      /* panjang kumulatif di AWAL segmen mendatar tiap baris */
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

      /* simpan geometri supaya `render()` bisa menghitung posisi ujung
         garis sendiri — tanpa `getPointAtLength()` tiap frame (itu 2
         panggilan native per frame saat menggulir). */
      pathGeo = { y0, rowGap, rows, xL, xR, R, rowLen, cumAt, pathLen, arcLen };

      /* kaitkan dulu tiap titik ke barisnya, baru hitung fraksinya */
      rowList.forEach((row) => {
        row.points.forEach((p) => {
          p.row = row;
        });
      });
      /* titik mata kuliah: jaraknya dari awal baris = |x - xs| karena
         segmen mendatar digambar urut dari xs ke xe */
      basePoints.forEach((p) => {
        const row = p.row;
        if (!row) { p.at = 0; return; }
        const idx = rowList.indexOf(row);
        p.at = clamp((cumAt[idx] + Math.abs(p.x - row.xs)) / pathLen, 0, 1);
      });
      /* awal & akhir tiap baris: di situlah segmen mendatar dimulai/selesai */
      rowList.forEach((row, idx) => {
        row.atStart = clamp(cumAt[idx] / pathLen, 0, 1);
        row.atEnd = clamp((cumAt[idx] + rowLen) / pathLen, 0, 1);
      });

      /* tabel kecepatan gulir dibangun setelah `at` tiap titik diketahui */
      buildLengthMap();

      pathSoft.style.strokeWidth = swPx + "px";
      pathMain.style.strokeWidth = swPx + "px";

      /* kepala garis: pil 34×10 px, menempel di ujung garis */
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

      /* Fraksi `at` tiap titik dihitung analitis (lihat di atas), jadi di
         sini cukup SATU panggilan `getTotalLength()` — bukan 2001. Nilai
         ini dipakai untuk dash: harus panjang AKTUAL dari browser supaya
         ujung garis tidak menyisakan celah. Fraksi `at` tetap sah karena
         rasionya seragam terhadap geometri yang sama. */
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

      /* penanda sudah dipindah ke lapisan sendiri, jadi dicari lewat indeks */
      const icons = zlayer ? zlayer.children : [];

      items.forEach((li, i) => {
        const p = basePoints[i];
        if (!p) return;
        /* label "above" = di atas garis (baris ke kanan),
           label di bawah garis (baris ke kiri) */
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

    /* --- kecepatan gulir ---
       Satu sumbu `t` (0..1) dipakai bersama oleh `progressRaw()` dan
       `buildLengthMap()`, jadi garis, label, dan gulir benar-benar satu paket:

         t = 0 → panggung baru muncul: belum ada yang tergambar
                 (bar tidak "mendahului" Elektronika)
         t = 1 → baris terakhir lewat garis baca: garis PENUH sampai ujung
                 baris terakhir (bukan berhenti di mata kuliah terakhir)

       Skala `t` lurus dari tepi atas panggung sampai baris terakhir —
       tanpa cabang, jadi progres tidak pernah melonjak atau mundur. */
    /* Garis baca = DASAR layar. Baris dianggap "dibaca" tepat saat ia muncul
       di bagian bawah layar, jadi garis mulai bergerak begitu baris pertama
       terlihat — tidak ada jeda menunggu baris naik ke tengah layar. */
    const READ_LINE = 1.0;
    const buildLengthMap = () => {
      if (!rowList.length) { lengthMap = null; return; }
      const n = rowList.length;
      /* Skala `t` HARUS sama dengan progressRaw (lihat progressRaw):
         0 di TEPI ATAS panggung, 1 di baris terakhir. Kalau beda, garis
         tidak akan sejajar dengan baris yang sedang dibaca. */
      /* Rentang jalur: dari BARIS PERTAMA sampai baris terakhir. Garis mulai
         bergerak tepat ketika baris pertama mulai dibaca — tidak ada ruang
         kosong di muka. */
      const yStart = rowList[0].y;
      const yEnd = rowList[n - 1].y;
      const span = Math.max(1e-6, yEnd - yStart);
      const pairs = [];
      rowList.forEach((row) => {
        if (typeof row.atStart !== "number") return;
        /* Baris ke kanan digambar dari x kecil ke x besar, baris ke kiri
           sebaliknya. `at` harus mengikuti URUTAN GAMBAR (naik terus 0 → 1),
           bukan urutan x — kalau tidak, baris ke kiri memberi `at` menurun
           sehingga ujung jalur (at=1) tidak pernah tercapai. */
        const lo = Math.min(row.atStart, row.atEnd);
        const hi = Math.max(row.atStart, row.atEnd);
        /* Ujung masuk & ujung keluar baris diberi `t` berbeda (8% jarak baris)
           supaya belokan U di antara dua baris juga memakan gulir — garis
           tidak melompat dari ujung satu baris ke ujung baris berikutnya. */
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

    /* `t` (0..1): 0 saat panggung baru muncul, 1 saat baris terakhir lewat
       garis baca (dasar layar). Skala lurus — lihat catatan di
       buildLengthMap. */
    const progressRaw = () => {
      if (!rowList.length) return 0;
      const box = stage.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const n = rowList.length;
      /* posisi garis baca (dasar layar) dalam koordinat panggung */
      const readY = vh * READ_LINE - box.top;
      /* Rentang jalur: dari BARIS PERTAMA sampai baris terakhir — SAMA
         dengan buildLengthMap. Jadi garis mulai bergerak begitu baris
         pertama menyentuh dasar layar, dan penuh saat baris terakhir
         menyentuh dasar layar. */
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

    /* ---------------------------------------------------------------
       POSISI UJUNG GARIS TANPA SVG.
       Dulu `render()` memanggil `getPointAtLength()` dua kali SETIAP
       FRAME saat menggulir (±1 ms/frame di ponsel, dan bisa memicu
       reflow). Jalurnya cuma baris mendatar + busur setengah elips, jadi
       posisinya bisa dihitung langsung dari geometri yang sudah
       tersimpan. Hasilnya sama, tanpa biaya native.

       Untuk busur dipakai parameter sudut `th`, dan panjang busur dari 0
       ke `th` diintegrasikan dengan Simpson — sama seperti `layout()`,
       jadi fraksi yang dipakai di sini konsisten dengan `at` tiap titik.
       --------------------------------------------------------------- */
    const arcLenTo = (a, b, th) => {
      if (th <= 0) return 0;
      const N = 32;
      const hStep = th / N;
      /* x = a·sin t, y = b·cos t  →  |d/dt| = sqrt(a²cos²t + b²sin²t) */
      const fArc = (t) => {
        const s = Math.sin(t);
        const c = Math.cos(t);
        return Math.sqrt(a * a * c * c + b * b * s * s);
      };
      let sum = fArc(0) + fArc(th);
      for (let k = 1; k < N; k++) sum += fArc(k * hStep) * (k % 2 ? 4 : 2);
      return (sum * hStep) / 3;
    };
    /* cari sudut `th` yang panjang busurnya = `len` (bagi dua, 24 iterasi) */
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
        /* segmen mendatar baris ini */
        if (target <= acc2 + g.rowLen) {
          const t = g.rowLen ? (target - acc2) / g.rowLen : 0;
          return { x: xs + (xe - xs) * t, y: y, ang: toRight ? 0 : 180 };
        }
        acc2 += g.rowLen;
        if (r >= g.rows - 1) break;
        /* busur U ke baris berikutnya */
        if (arcLen > 0 && target <= acc2 + arcLen) {
          const a = g.R;
          const b = dyArc / 2;
          const th = thForArcLen(a, b, target - acc2, arcLen);
          const ny = y + (g.rowGap >= 0 ? dyArc : -dyArc);
          const cy = (y + ny) / 2;
          const x = xe + a * Math.sin(th) * (toRight ? 1 : -1);
          const yy = cy - b * Math.cos(th);
          /* arah singgung busur (derajat) */
          const dx = Math.cos(th) * a * (toRight ? 1 : -1);
          const dyy = b * Math.sin(th);
          return { x: x, y: yy, ang: (Math.atan2(dyy, dx) * 180) / Math.PI };
        }
        acc2 += arcLen;
      }
      /* lewat ujung: pakai titik terakhir */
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
        /* label yang belum tercapai disembunyikan: ikut muncul bersama
           ujung garis, bukan menggantung di tempat kosong */
        it.classList.toggle("is-ahead", !on);
        /* ikon ada di lapisan lain, jadi keadaannya ditandai sendiri */
        const ic = icons[i];
        if (ic) ic.classList.toggle("is-in", on);
      });
    };

    /* satu rAF per perubahan: progress dikejar halus, bukan melompat */
    const step = () => {
      raf = null;
      const target = progressTarget();
      /* scrub dengan smoothing ringan */
      cur = Math.abs(target - cur) < 0.0006 ? target : cur + (target - cur) * 0.16;
      render();
      if (Math.abs(target - cur) > 0.0006) raf = requestAnimationFrame(step);
    };
    const kick = () => {
      if (raf === null) raf = requestAnimationFrame(step);
    };

    buildList();

    /* penanda langkah dipindah ke lapisan tersendiri: di atas garis,
       di bawah judul & kartu (harus setelah daftar dibuat) */
    const zlayer = document.createElement("div");
    zlayer.className = "roadmap__z";
    zlayer.setAttribute("aria-hidden", "true");
    items.forEach((li) => {
      const ic = li.querySelector(".ritem__icon");
      if (ic) zlayer.appendChild(ic);
    });
    stage.appendChild(zlayer);
    cur = prefersReduce() ? 1 : 0;

    /* ---------------------------------------------------------------
       GUARD: `layout()` hanya dijalankan ulang kalau ukuran panggung
       BENAR-BENAR berubah.

       Tanpa guard ini `layout()` jalan tiga kali berturut-turut saat
       halaman dibuka: sekali di sini, sekali dari `fonts.ready`, dan
       sekali lagi dari ResizeObserver (yang terpicu oleh perubahan
       `--roadmap-stage-h` hasil layout pertama itu sendiri). Dulu tiap
       panggilan memakan 6-16 detik di ponsel, jadi tiga kali lipat
       beban yang sama tanpa manfaat — hasil layout-nya identik.
       --------------------------------------------------------------- */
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
        /* font selesai dimuat = ukuran teks bisa berubah, jadi guard
           di-reset supaya layout benar-benar dihitung ulang sekali */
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
            /* `layoutOnce()` mengabaikan panggilan yang ukurannya sama,
               jadi perubahan `--roadmap-stage-h` hasil layout kita
               sendiri tidak memicu layout tanpa akhir. */
            if (layoutOnce()) kick();
          });
        }
      });
      ro.observe(stage);
    }
  }
  // mulai render parallax
  apply();
})();

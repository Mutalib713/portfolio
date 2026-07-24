/* Mutalib Osman — portfolio interactions
   GSAP + ScrollTrigger + Lenis. Everything degrades: no JS or no
   libs still leaves a fully readable page. */

(function () {
  "use strict";

  var doc = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var hasGsap = typeof window.gsap !== "undefined";
  var preloader = document.querySelector(".preloader");

  /* ---------- always-on basics (no lib needed) ---------- */

  /* Accra clock */
  var clockEl = document.getElementById("clock");
  function tick() {
    if (!clockEl) return;
    try {
      var t = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Accra",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date());
      clockEl.textContent = t + " GMT";
    } catch (e) {
      clockEl.textContent = "";
    }
  }
  tick();
  setInterval(tick, 30000);

  /* copy email */
  var copyBtn = document.getElementById("copy-email");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var mail = copyBtn.getAttribute("data-email");
      function done(label) {
        var span = copyBtn.querySelector("span");
        var old = span.textContent;
        span.textContent = label;
        copyBtn.disabled = true;
        setTimeout(function () {
          span.textContent = old;
          copyBtn.disabled = false;
        }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(mail).then(
          function () { done("Copied"); },
          function () { done(mail); }
        );
      } else {
        done(mail);
      }
    });
  }

  document.getElementById("year") &&
    (document.getElementById("year").textContent = new Date().getFullYear());

  /* ---------- no-lib fallback: reveal everything, drop loader ---------- */
  if (!hasGsap) {
    if (preloader) preloader.style.display = "none";
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- lenis smooth scroll ---------- */
  var lenis = null;
  if (typeof window.Lenis !== "undefined" && !reduced) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  /* anchor scrolling */
  document.querySelectorAll('a[href^="#"], [data-scroll-to]').forEach(function (el) {
    el.addEventListener("click", function (e) {
      var id = el.getAttribute("href") || el.getAttribute("data-scroll-to");
      if (!id || id.charAt(0) !== "#") return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -70, duration: 1.4 });
      else target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    });
  });

  /* ---------- preloader + hero intro ---------- */
  var nameLines = gsap.utils.toArray(".hero-name .line");
  var heroBits = gsap.utils.toArray(".hero-kicker, .hero-tag, .hero-scroll");
  var navEl = document.querySelector(".nav");

  function heroIntro(instant) {
    var tl = gsap.timeline({
      defaults: { ease: "expo.out" },
      onComplete: function () {
        if (lenis) lenis.start();
        doc.classList.add("is-ready");
      },
    });
    if (instant) {
      gsap.set([nameLines, heroBits, navEl, "#gl"], { clearProps: "all" });
      gsap.set("#gl", { opacity: 1 });
      if (lenis) lenis.start();
      doc.classList.add("is-ready");
      return;
    }
    tl.fromTo(nameLines, { yPercent: 112 }, { yPercent: 0, duration: 1.15, stagger: 0.09 })
      .fromTo(heroBits, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.07 }, "-=0.7")
      .fromTo(navEl, { y: -28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, "-=0.75")
      .to("#gl", { opacity: 1, duration: 1.4, ease: "power2.out" }, "-=0.9");
  }

  if (preloader && !reduced) {
    if (lenis) lenis.stop();
    gsap.set(nameLines, { yPercent: 112 });
    gsap.set(heroBits, { opacity: 0 });
    gsap.set(navEl, { opacity: 0 });

    var words = ["Hello", "Bonjour", "Hola", "Ciao", "Habari", "Akwaaba"];
    var wordEl = preloader.querySelector(".pre-word");
    var countEl = preloader.querySelector(".pre-count");
    var wi = 0;
    wordEl.textContent = words[0];
    var wordTimer = setInterval(function () {
      wi++;
      if (wi >= words.length) {
        clearInterval(wordTimer);
        return;
      }
      wordEl.textContent = words[wi];
    }, 210);

    var counter = { v: 0 };
    gsap.to(counter, {
      v: 100,
      duration: 1.7,
      ease: "power2.inOut",
      onUpdate: function () {
        countEl.textContent = String(Math.round(counter.v)).padStart(3, "0");
      },
      onComplete: function () {
        gsap.timeline()
          .to([wordEl, countEl], { opacity: 0, duration: 0.3, ease: "power1.out" })
          .to(preloader, {
            clipPath: "inset(0 0 100% 0)",
            duration: 0.95,
            ease: "expo.inOut",
            onStart: heroIntro,
            onComplete: function () {
              preloader.remove();
            },
          }, "-=0.05");
      },
    });
  } else {
    if (preloader) preloader.remove();
    heroIntro(true);
  }

  /* hero canvas parallax + fade on scroll */
  if (!reduced) {
    gsap.to(".hero-bg", {
      yPercent: 22,
      opacity: 0.25,
      ease: "none",
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
    });
  }

  /* ---------- scroll reveals ---------- */
  if (!reduced) {
    gsap.utils.toArray("[data-reveal]").forEach(function (el, i) {
      gsap.fromTo(el,
        { y: 46, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.05,
          ease: "power4.out",
          delay: (el.dataset.reveal ? parseFloat(el.dataset.reveal) : 0) || 0,
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        }
      );
    });

    /* lede paragraph: words brighten as you scroll (scrub) */
    document.querySelectorAll("[data-words]").forEach(function (p) {
      var words = p.textContent.trim().split(/\s+/);
      p.setAttribute("aria-label", p.textContent.trim());
      p.textContent = "";
      words.forEach(function (w, i) {
        var s = document.createElement("span");
        s.className = "w";
        s.setAttribute("aria-hidden", "true");
        s.textContent = w;
        p.appendChild(s);
        if (i < words.length - 1) p.appendChild(document.createTextNode(" "));
      });
      gsap.to(p.querySelectorAll(".w"), {
        color: "#f2f1ed",
        stagger: 0.35,
        ease: "none",
        scrollTrigger: {
          trigger: p,
          start: "top 78%",
          end: "bottom 46%",
          scrub: 0.6,
        },
      });
    });

    /* stat count-up */
    gsap.utils.toArray("[data-count]").forEach(function (el) {
      var target = parseInt(el.getAttribute("data-count"), 10);
      var obj = { v: 0 };
      gsap.to(obj, {
        v: target,
        duration: 1.6,
        ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
        onUpdate: function () {
          el.textContent = Math.round(obj.v);
        },
      });
    });
  }

  /* ---------- nav hide/show ---------- */
  var lastY = 0;
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    if (navEl) {
      navEl.classList.toggle("nav--solid", y > 60);
      if (!reduced) {
        navEl.classList.toggle("nav--hidden", y > 260 && y > lastY);
      }
    }
    lastY = y;
  }, { passive: true });

  /* ---------- floating work preview (desktop) ---------- */
  var floatBox = document.querySelector(".work-float");
  var workList = document.querySelector(".works");
  if (floatBox && workList && finePointer && !reduced && window.innerWidth >= 1024) {
    var floatImg = floatBox.querySelector("img");
    var xTo = gsap.quickTo(floatBox, "x", { duration: 0.55, ease: "power3.out" });
    var yTo = gsap.quickTo(floatBox, "y", { duration: 0.55, ease: "power3.out" });
    var current = "";

    /* preload covers */
    document.querySelectorAll(".work-item[data-img]").forEach(function (item) {
      var im = new Image();
      im.src = item.getAttribute("data-img");
    });

    window.addEventListener("pointermove", function (e) {
      xTo(e.clientX + 26);
      yTo(e.clientY - 150);
    }, { passive: true });

    document.querySelectorAll(".work-item").forEach(function (item) {
      item.addEventListener("pointerenter", function () {
        var src = item.getAttribute("data-img");
        if (!src) return;
        if (src !== current) {
          floatImg.src = src;
          current = src;
        }
        gsap.to(floatBox, {
          clipPath: "inset(0% 0 0 0)",
          duration: 0.55,
          ease: "expo.out",
          overwrite: true,
        });
        gsap.fromTo(floatImg, { scale: 1.18 }, { scale: 1, duration: 0.8, ease: "expo.out" });
      });
    });

    workList.addEventListener("pointerleave", function () {
      gsap.to(floatBox, {
        clipPath: "inset(100% 0 0 0)",
        duration: 0.4,
        ease: "expo.in",
        overwrite: true,
      });
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (finePointer && !reduced) {
    document.querySelectorAll("[data-magnetic]").forEach(function (el) {
      var sx = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
      var sy = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        sx((e.clientX - r.left - r.width / 2) * 0.32);
        sy((e.clientY - r.top - r.height / 2) * 0.32);
      });
      el.addEventListener("pointerleave", function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.45)" });
      });
    });
  }

  /* ---------- custom cursor ---------- */
  var cursor = document.querySelector(".cursor");
  if (cursor && finePointer && !reduced) {
    var label = cursor.querySelector(".cursor-label");
    var cx = gsap.quickTo(cursor, "x", { duration: 0.16, ease: "power2.out" });
    var cy = gsap.quickTo(cursor, "y", { duration: 0.16, ease: "power2.out" });

    window.addEventListener("pointermove", function (e) {
      cx(e.clientX);
      cy(e.clientY);
    }, { passive: true });

    document.querySelectorAll("a, button, [data-cursor]").forEach(function (el) {
      el.addEventListener("pointerenter", function () {
        var text = el.closest("[data-cursor-label]");
        if (text) {
          label.textContent = text.getAttribute("data-cursor-label");
          cursor.classList.add("is-label");
        } else {
          cursor.classList.add("is-hover");
        }
      });
      el.addEventListener("pointerleave", function () {
        cursor.classList.remove("is-hover", "is-label");
      });
    });
  }
})();

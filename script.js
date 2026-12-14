// Team 21 site behaviour: nav state, scroll progress, reveal, GIF play/pause, chart bars.
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Header border + reading progress
  var bar = document.querySelector(".topbar");
  var progress = document.querySelector(".progress");
  function onScroll() {
    var y = window.scrollY;
    if (bar) bar.classList.toggle("scrolled", y > 8);
    if (progress) {
      var max = doc.scrollHeight - window.innerHeight;
      progress.style.transform = "scaleX(" + (max > 0 ? Math.min(y / max, 1) : 0) + ")";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Highlight the nav link for the section in view
  var nav = document.querySelector(".topbar nav");
  var links = Array.prototype.slice.call(document.querySelectorAll(".topbar nav a[href^='#']"));
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
  // Keep the active link visible in the nav strip on narrow screens. This scrolls only the
  // nav sideways; it never touches the page's own scroll position.
  function revealInNav(link) {
    if (!nav || nav.scrollWidth <= nav.clientWidth) return;
    var left = link.offsetLeft - nav.offsetLeft;
    if (left < nav.scrollLeft || left + link.offsetWidth > nav.scrollLeft + nav.clientWidth) {
      nav.scrollLeft = left - (nav.clientWidth - link.offsetWidth) / 2;
    }
  }
  if ("IntersectionObserver" in window) {
    var current = null;
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && byId[e.target.id] && byId[e.target.id] !== current) {
          if (current) current.classList.remove("active");
          current = byId[e.target.id];
          current.classList.add("active");
          revealInNav(current);
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) navObserver.observe(el);
    });

    // Reveal on scroll
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          revealObserver.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { revealObserver.observe(el); });

    // Grow chart bars when the chart scrolls into view
    var chartObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.querySelectorAll(".fill[data-w]").forEach(function (f) { f.style.width = f.dataset.w; });
        chartObserver.unobserve(e.target);
      });
    }, { threshold: 0.3 });
    document.querySelectorAll(".chart").forEach(function (c) { chartObserver.observe(c); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
    document.querySelectorAll(".fill[data-w]").forEach(function (f) { f.style.width = f.dataset.w; });
  }

  // In-page links: show the target's fade-in block at once (so its slide-up offset doesn't
  // throw off the landing spot), then scroll so the target sits just under the header.
  var HEADER_GAP = 72;
  function revealNow(target) {
    var blocks = [];
    for (var el = target; el && el !== document.body; el = el.parentElement) {
      if (el.classList && el.classList.contains("reveal")) blocks.push(el);
    }
    blocks.forEach(function (el) { el.style.transition = "none"; el.classList.add("in"); });
    void target.offsetHeight; // apply the final position before measuring
    blocks.forEach(function (el) { el.style.transition = ""; });
  }
  function goTo(id, smooth) {
    var target = id && document.getElementById(id);
    if (!target) return false;
    revealNow(target);
    var top = target.getBoundingClientRect().top + window.scrollY - HEADER_GAP;
    window.scrollTo({ top: Math.max(top, 0), behavior: smooth && !reduceMotion ? "smooth" : "auto" });
    return true;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href^='#']");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var id = a.getAttribute("href").slice(1);
    if (id === "top" || id === "") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      history.pushState(null, "", "#top");
      return;
    }
    if (goTo(id, true)) {
      e.preventDefault();
      history.pushState(null, "", "#" + id);
    }
  });
  if (location.hash.length > 1) {
    window.addEventListener("load", function () { goTo(decodeURIComponent(location.hash.slice(1)), false); });
  }

  // GIFs: pause/play by swapping to a still frame. Respect reduced-motion.
  document.querySelectorAll(".gif").forEach(function (fig) {
    var img = fig.querySelector("img");
    var btn = fig.querySelector(".gif-toggle");
    if (!img || !btn) return;
    var gif = img.getAttribute("src");
    var still = fig.dataset.still;
    function set(paused) {
      fig.classList.toggle("paused", paused);
      img.src = paused ? still : gif;
      btn.textContent = paused ? "▶ Play" : "❚❚ Pause";
      btn.setAttribute("aria-label", (paused ? "Play " : "Pause ") + "animation: " + img.alt);
    }
    btn.addEventListener("click", function () { set(!fig.classList.contains("paused")); });
    set(reduceMotion);
  });

  // Rendered equations (KaTeX loads deferred from a CDN; raw TeX stays readable if it fails)
  function renderMath() {
    if (window.renderMathInElement) {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false }
        ],
        throwOnError: false
      });
    }
  }
  if (document.readyState === "complete") renderMath();
  else window.addEventListener("load", renderMath);
})();

/* The Coffin Rattlers — интерактив сайта */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  /* ---------- Год в футере ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Шапка при скролле ---------- */
  var header = document.querySelector(".site-header");
  var onScroll = function () {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Появление блоков ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!("IntersectionObserver" in window) || reduceMotion) {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    revealEls.forEach(function (el) {
      var parent = el.parentElement;
      var siblings = parent ? Array.prototype.filter.call(parent.children, function (c) {
        return c.classList && c.classList.contains("reveal");
      }) : [];
      var index = siblings.indexOf(el);
      if (index > 0) el.style.setProperty("--reveal-delay", Math.min(index, 4) * 90 + "ms");
      io.observe(el);
    });
  }

  /* ---------- Плеер 30-секундных фрагментов ---------- */
  var tracks = Array.prototype.slice.call(document.querySelectorAll(".track"));
  if (!tracks.length) return;

  var audio = new Audio();
  audio.preload = "none";
  var currentTrack = null;
  var currentUrl = "";

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function setStatus(track, text) {
    var el = track.querySelector(".track-status");
    if (el) el.textContent = text;
  }

  function setProgress(track, ratio) {
    var fill = track.querySelector(".track-progress-fill");
    if (fill) fill.style.width = Math.max(0, Math.min(1, ratio)) * 100 + "%";
  }

  function setPressed(track, pressed) {
    var btn = track.querySelector(".track-play");
    if (btn) btn.setAttribute("aria-pressed", pressed ? "true" : "false");
  }

  function resetTrack(track) {
    if (!track) return;
    track.classList.remove("is-playing", "is-paused", "is-error");
    setPressed(track, false);
    setProgress(track, 0);
    setStatus(track, "");
  }

  function updateTimeText() {
    if (!currentTrack) return;
    var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
    var cur = Math.min(audio.currentTime, dur);
    var label = currentTrack.classList.contains("is-playing") ? "Играет фрагмент" : "Пауза";
    setStatus(currentTrack, label + " · " + fmt(cur) + " / " + fmt(dur));
    setProgress(currentTrack, cur / dur);
  }

  function startTrack(track) {
    var btn = track.querySelector(".track-play");
    var url = btn ? btn.getAttribute("data-preview") : "";
    if (!url) return;

    if (currentTrack && currentTrack !== track) {
      audio.pause();
      resetTrack(currentTrack);
    }

    currentTrack = track;

    if (currentUrl !== url) {
      currentUrl = url;
      audio.src = url;
      audio.currentTime = 0;
    }

    track.classList.add("is-playing");
    track.classList.remove("is-paused", "is-error");
    setPressed(track, true);
    setStatus(track, "Загружаем фрагмент…");

    var promise = audio.play();
    if (promise && typeof promise.catch === "function") {
      promise.catch(function () {
        if (currentTrack !== track) return;
        track.classList.remove("is-playing");
        track.classList.add("is-error");
        setPressed(track, false);
        setStatus(track, "Фрагмент не загрузился. Полная версия доступна на площадках.");
      });
    }
  }

  function pauseTrack(track) {
    audio.pause();
    track.classList.remove("is-playing");
    track.classList.add("is-paused");
    setPressed(track, false);
    updateTimeText();
  }

  tracks.forEach(function (track) {
    var btn = track.querySelector(".track-play");
    if (!btn) return;

    btn.addEventListener("click", function () {
      var playingThis = currentTrack === track && track.classList.contains("is-playing");
      var pausedThis = currentTrack === track && track.classList.contains("is-paused");

      if (playingThis) {
        pauseTrack(track);
      } else if (pausedThis) {
        track.classList.remove("is-paused");
        track.classList.add("is-playing");
        setPressed(track, true);
        var p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(function () { startTrack(track); });
        }
      } else {
        startTrack(track);
      }
    });
  });

  audio.addEventListener("timeupdate", function () {
    if (currentTrack) updateTimeText();
  });

  audio.addEventListener("loadedmetadata", function () {
    if (currentTrack) updateTimeText();
  });

  audio.addEventListener("ended", function () {
    if (currentTrack) {
      resetTrack(currentTrack);
      audio.currentTime = 0;
    }
  });

  audio.addEventListener("error", function () {
    if (!currentTrack) return;
    currentTrack.classList.remove("is-playing", "is-paused");
    currentTrack.classList.add("is-error");
    setPressed(currentTrack, false);
    setStatus(currentTrack, "Фрагмент не загрузился. Полная версия доступна на площадках.");
  });
})();

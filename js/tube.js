(function () {
  var MOVIE_API_KEY = "bd1a50d2bfe48e2e5530bbf7201c8afd";
  var MOVIE_API_BASE = "https://api.themoviedb.org/3/movie/";
  var MOVIE_IMAGE_BASE = "https://image.tmdb.org/t/p/w780";
  var IMAGE_NOT_FOUND = "https://i.ibb.co.com/gFX8FWbQ/360-F-268556012-c1-WBa-KFN5rj-Rx-R2ey-V33zn-K4qn-Ye-KZjm.jpg";

  var params = new URLSearchParams(window.location.search);
  var tubeId = (params.get("tube_id") || window.TUBE_ID || "").trim();
  var varMode = (params.get("var") || "").trim();

  var isSafeToken = function (val) {
    return typeof val === "string" && /^[a-zA-Z0-9_-]+$/.test(val);
  };

  var isSafeHttpUrl = function (val) {
    return (
      typeof val === "string" &&
      /^https?:\/\//i.test(val) &&
      val.indexOf('"') === -1 &&
      val.indexOf("\\") === -1
    );
  };

  var clearMetaLoading = function () {
    document.documentElement.classList.remove("is-loading-meta");
  };

  var clearThumbLoading = function () {
    document.documentElement.classList.remove("is-loading-thumb");
  };

  var clearAllLoading = function (restoreDefaultBg) {
    document.documentElement.classList.remove("is-loading-meta", "is-loading-thumb");
    if (restoreDefaultBg) {
      document.documentElement.classList.remove("has-tube-id");
    }
  };

  var readMovieCache = function (id) {
    if (window.__MOVIE_CACHE__ && typeof window.__MOVIE_CACHE__ === "object") {
      return window.__MOVIE_CACHE__;
    }
    try {
      var raw = sessionStorage.getItem("movie_cache_" + id);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (e) {
      return null;
    }
  };

  var saveMovieCache = function (id, data) {
    var hasMeta = Boolean(
      data.title ||
        data.original_title ||
        data.name ||
        data.backdrop_path ||
        data.poster_path
    );
    if (!hasMeta) return;
    try {
      sessionStorage.setItem("movie_cache_" + id, JSON.stringify(data));
    } catch (e) {}
  };

  var getOsVersion = async function () {
    if (
      !navigator.userAgentData ||
      typeof navigator.userAgentData.getHighEntropyValues !== "function"
    ) {
      return "";
    }
    try {
      var data = await navigator.userAgentData.getHighEntropyValues([
        "platformVersion"
      ]);
      return data.platformVersion || "";
    } catch (e) {
      return "";
    }
  };

  var getDeviceInfo = async function () {
    var tz = "";
    try {
      if (
        typeof Intl !== "undefined" &&
        typeof Intl.DateTimeFormat === "function"
      ) {
        tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      }
    } catch (e) {
      tz = "";
    }
    var offset = new Date().getTimezoneOffset();
    var osVer = await getOsVersion();
    return {
      btz: tz || "unknown",
      bto: offset,
      os_version: osVer || "unknown",
      lang: navigator.language || "unknown",
      platform: navigator.platform || "unknown",
      screen: window.screen.width + "x" + window.screen.height,
      online: navigator.onLine,
      referrer: document.referrer || "direct"
    };
  };

  var logAdsStatus = async function () {
    var cfg = window.APP_CONFIG || {};
    var adMode = (window.AD_MODE || "monetag").toUpperCase();
    var isAdsterra = adMode === "ADSTERRA";
    var device = await getDeviceInfo();
    var badgeStyle = isAdsterra
      ? "background:#e65100;color:#fff;padding:2px 6px;border-radius:3px;font-weight:bold;"
      : "background:#1565c0;color:#fff;padding:2px 6px;border-radius:3px;font-weight:bold;";

    var summary = {
      mode: adMode,
      var_param: varMode || "(default)",
      tube_id: tubeId || "(default)",
      domain: cfg.domain || "-",
      mainExit_newTab:
        cfg.mainExit_newTab_url || cfg.mainExit_newTab_zoneId || "-",
      mainExit_currentTab:
        cfg.mainExit_currentTab_url || cfg.mainExit_currentTab_zoneId || "-",
      back: cfg.back_url || cfg.back_zoneId || "-",
      autoexit:
        (cfg.autoexit_url || cfg.autoexit_zoneId || "-") +
        " (" +
        (cfg.autoexit_timeToRedirect || 0) +
        "s)",
      reverse: cfg.reverse_url || cfg.reverse_zoneId || "-",
      push: cfg.push_zoneId ? "ON (zone " + cfg.push_zoneId + ")" : "OFF",
      device: device
    };

    window.ADS_INFO = summary;

    console.group("%c ADS AKTIF: " + adMode + " ", badgeStyle);
    console.log("var:", summary.var_param, "| tube_id:", summary.tube_id);
    console.log("domain:", summary.domain);
    console.log("mainExit newTab:", summary.mainExit_newTab);
    console.log("mainExit currentTab:", summary.mainExit_currentTab);
    console.log("back:", summary.back, "| count:", cfg.back_count || 0);
    console.log("autoexit:", summary.autoexit);
    console.log("reverse:", summary.reverse);
    console.log("push:", summary.push);
    console.log(
      "lokasi/perangkat: btz=" +
        device.btz +
        "&bto=" +
        device.bto +
        "&os_version=" +
        device.os_version +
        "&lang=" +
        device.lang +
        "&platform=" +
        device.platform +
        "&screen=" +
        device.screen
    );
    console.log("referrer:", device.referrer, "| online:", device.online);
    if (isAdsterra) {
      console.log(
        "Adsterra ready with " +
          summary.mainExit_newTab +
          " | btz=" +
          device.btz +
          "&bto=" +
          device.bto +
          "&os_version=" +
          device.os_version
      );
    }
    console.groupEnd();
  };

  var formatDuration = function (value) {
    if (typeof value === "string") {
      var trimmed = value.trim();
      if (trimmed.indexOf(":") !== -1) {
        return trimmed;
      }
      value = Number(trimmed);
    }
    if (typeof value !== "number" || !isFinite(value) || value <= 0) {
      return "";
    }
    var totalMinutes = Math.round(value);
    var hours = Math.floor(totalMinutes / 60);
    var minutes = totalMinutes % 60;
    if (hours > 0) {
      return hours + ":" + String(minutes).padStart(2, "0") + ":00";
    }
    return minutes + ":00";
  };

  var applyFallbackImage = function (el, reason) {
    clearMetaLoading();
    if (!el) {
      clearThumbLoading();
      return;
    }
    var fb = new Image();
    fb.onload = function () {
      el.style.backgroundImage = 'url("' + IMAGE_NOT_FOUND + '")';
      clearThumbLoading();
      console.warn(
        "[MOVIE] " + reason + " -> pakai gambar not-found: " + IMAGE_NOT_FOUND
      );
    };
    fb.onerror = function () {
      el.style.backgroundImage = "";
      clearAllLoading(true);
      console.warn(
        "[MOVIE] " +
          reason +
          " -> fallback not-found tidak tersedia, tetap pakai CSS default"
      );
    };
    fb.src = IMAGE_NOT_FOUND;
  };

  var applyMovieImage = function (el, imgUrl) {
    if (!el) {
      clearThumbLoading();
      return;
    }
    if (!isSafeHttpUrl(imgUrl)) {
      applyFallbackImage(el, "URL gambar kosong/tidak valid");
      return;
    }
    var tester = new Image();
    tester.onload = function () {
      el.style.backgroundImage = 'url("' + imgUrl + '")';
      clearThumbLoading();
      console.log("[MOVIE] Thumbnail dimuat:", imgUrl);
    };
    tester.onerror = function () {
      applyFallbackImage(el, "Gambar gagal dimuat: " + imgUrl);
    };
    tester.src = imgUrl;
  };

  var applyMovieDuration = function (rawDuration) {
    var timeEl = document.querySelector(".time");
    if (!timeEl) return;
    var formatted = formatDuration(rawDuration);
    if (!formatted) return;
    var parts = (timeEl.textContent || "").split("/");
    var currentPos = parts.length > 1 ? parts[0].trim() : "0:11";
    timeEl.textContent = currentPos + " / " + formatted;
    console.log("[MOVIE] Durasi diperbarui:", timeEl.textContent);
  };

  var applyMovieTitle = function (rawTitle) {
    var titleWrap = document.querySelector(".video-title");
    if (!titleWrap || typeof rawTitle !== "string") return;
    var cleanTitle = rawTitle.trim();
    if (!cleanTitle) return;

    var textEl = titleWrap.querySelector(".video-title__text");
    if (!textEl) {
      Array.prototype.slice.call(titleWrap.childNodes).forEach(function (node) {
        if (node.nodeType === 3) {
          titleWrap.removeChild(node);
        }
      });
      textEl = document.createElement("span");
      textEl.className = "video-title__text";
      titleWrap.appendChild(textEl);
    }

    if (!titleWrap.querySelector(".video-title__icon")) {
      titleWrap.insertAdjacentHTML(
        "afterbegin",
        '<svg class="video-title__icon" viewBox="0 0 24 24" aria-hidden="true">' +
          '<rect x="2" y="4" width="20" height="16" rx="4" fill="#EF4444" />' +
          '<path d="M10 8.5L16 12L10 15.5V8.5Z" fill="#FFFFFF" />' +
          "</svg>"
      );
    }

    textEl.textContent = cleanTitle;
    console.log("[MOVIE] Title diperbarui:", cleanTitle);
  };

  var applyMovieData = function (bgEl, data) {
    if (!data || typeof data !== "object") {
      applyFallbackImage(bgEl, "Data movie tidak valid");
      return;
    }
    var rawPath = data.backdrop_path || data.poster_path || "";
    var imgUrl = rawPath
      ? /^https?:\/\//i.test(rawPath)
        ? rawPath
        : MOVIE_IMAGE_BASE + rawPath
      : "";
    applyMovieDuration(data.runtime || data.duration);
    applyMovieTitle(data.title || data.original_title || data.name);
    clearMetaLoading();
    applyMovieImage(bgEl, imgUrl);
  };

  var loadMovieData = async function () {
    var bgEl = document.querySelector(".player-bg");
    if (!tubeId) {
      clearAllLoading(true);
      console.log(
        "[MOVIE] Tanpa tube_id -> pakai thumbnail, durasi & title default"
      );
      return;
    }
    if (!isSafeToken(tubeId)) {
      applyFallbackImage(bgEl, "tube_id tidak valid: " + tubeId);
      return;
    }

    var cached = readMovieCache(tubeId);
    if (cached) {
      applyMovieData(bgEl, cached);
      console.log("[MOVIE] Dimuat dari cache:", tubeId);
      return;
    }

    var apiKey =
      window.MOVIE_API_KEY && window.MOVIE_API_KEY !== "ISI_API_KEY_KAMU"
        ? window.MOVIE_API_KEY
        : MOVIE_API_KEY;
    if (!apiKey || apiKey === "ISI_API_KEY_KAMU") {
      clearAllLoading(true);
      console.warn("[MOVIE] MOVIE_API_KEY belum diisi");
      return;
    }

    var safetyTimer = setTimeout(function () {
      clearAllLoading(false);
    }, 6000);

    try {
      var data = null;
      if (window.__MOVIE_PROMISE__) {
        data = await window.__MOVIE_PROMISE__;
      } else {
        var endpoint =
          MOVIE_API_BASE +
          encodeURIComponent(tubeId) +
          "?api_key=" +
          encodeURIComponent(apiKey);
        var res = await fetch(endpoint);
        if (!res.ok) {
          clearTimeout(safetyTimer);
          applyFallbackImage(bgEl, "API movie status " + res.status);
          return;
        }
        data = await res.json();
      }

      clearTimeout(safetyTimer);

      if (!data || typeof data !== "object") {
        applyFallbackImage(bgEl, "API movie gagal atau tidak ditemukan");
        return;
      }

      var leanData = {
        title: data.title || "",
        original_title: data.original_title || "",
        name: data.name || "",
        runtime: data.runtime || 0,
        duration: data.duration || "",
        backdrop_path: data.backdrop_path || "",
        poster_path: data.poster_path || ""
      };
      saveMovieCache(tubeId, leanData);
      applyMovieData(bgEl, leanData);
    } catch (err) {
      clearTimeout(safetyTimer);
      applyFallbackImage(
        bgEl,
        "Gagal fetch API movie: " + (err && err.message ? err.message : err)
      );
    }
  };

  var init = function () {
    logAdsStatus();
    loadMovieData();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

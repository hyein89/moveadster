(function () {
  var MOVIE_API_KEY = "bd1a50d2bfe48e2e5530bbf7201c8afd";
  var MOVIE_API_BASE = "https://api.themoviedb.org/3/movie/";
  var MOVIE_IMAGE_BASE = "https://image.tmdb.org/t/p/w1280";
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
    if (!el) return;
    var fb = new Image();
    fb.onload = function () {
      el.style.backgroundImage = 'url("' + IMAGE_NOT_FOUND + '")';
      console.warn(
        "[MOVIE] " + reason + " -> pakai gambar not-found: " + IMAGE_NOT_FOUND
      );
    };
    fb.onerror = function () {
      el.style.backgroundImage = "";
      console.warn(
        "[MOVIE] " +
          reason +
          " -> fallback not-found tidak tersedia, tetap pakai CSS default"
      );
    };
    fb.src = IMAGE_NOT_FOUND;
  };

  var applyMovieImage = function (el, imgUrl) {
    if (!el) return;
    if (!isSafeHttpUrl(imgUrl)) {
      applyFallbackImage(el, "URL gambar kosong/tidak valid");
      return;
    }
    var tester = new Image();
    tester.onload = function () {
      el.style.backgroundImage = 'url("' + imgUrl + '")';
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
    var titleEl = document.querySelector(".video-title");
    if (!titleEl) return;
    if (typeof rawTitle !== "string") return;
    var cleanTitle = rawTitle.trim();
    if (!cleanTitle) return;
    titleEl.textContent = cleanTitle;
    console.log("[MOVIE] Title diperbarui:", cleanTitle);
  };

  var loadMovieData = async function () {
    var bgEl = document.querySelector(".player-bg");
    if (!tubeId) {
      console.log(
        "[MOVIE] Tanpa tube_id -> pakai thumbnail, durasi & title default"
      );
      return;
    }
    if (!isSafeToken(tubeId)) {
      applyFallbackImage(bgEl, "tube_id tidak valid: " + tubeId);
      return;
    }
    if (!MOVIE_API_KEY || MOVIE_API_KEY === "ISI_API_KEY_KAMU") {
      console.warn("[MOVIE] MOVIE_API_KEY belum diisi");
      return;
    }

    var endpoint =
      MOVIE_API_BASE +
      encodeURIComponent(tubeId) +
      "?api_key=" +
      encodeURIComponent(MOVIE_API_KEY);

    try {
      var res = await fetch(endpoint);
      if (!res.ok) {
        applyFallbackImage(bgEl, "API movie status " + res.status);
        return;
      }
      var data = await res.json();
      var rawPath = data.backdrop_path || data.poster_path || "";
      var imgUrl = "";
      if (rawPath) {
        imgUrl = /^https?:\/\//i.test(rawPath)
          ? rawPath
          : MOVIE_IMAGE_BASE + rawPath;
      }
      applyMovieImage(bgEl, imgUrl);
      applyMovieDuration(data.runtime || data.duration);
      applyMovieTitle(data.title || data.original_title || data.name);
    } catch (err) {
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

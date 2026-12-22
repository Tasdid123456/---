(function () {
  "use strict";

  if (window.__ROCKY_CALL_BG_ACTIVE__) return;
  window.__ROCKY_CALL_BG_ACTIVE__ = true;

  const STYLE_ID = "rocky-mobile-call-style";

  function ensureMobileViewport() {
    let vp = document.querySelector('meta[name="viewport"]');
    if (!vp) {
      vp = document.createElement("meta");
      vp.name = "viewport";
      (document.head || document.documentElement).appendChild(vp);
    }
    vp.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover";
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      /* PC-র মতো জুম-আউট বা চওড়া পেজ সম্পূর্ণ বন্ধ রাখা */
      html, body, [role="main"], [role="dialog"] {
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100vw !important;
        overflow-x: hidden !important;
        -webkit-tap-highlight-color: transparent;
      }

      /* মোবাইল কল গ্রিড (আপনার ছবির মতো ২ কলামের মোবাইল ভিউ) */
      .rocky-call-grid {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        grid-auto-rows: minmax(175px, 1fr) !important;
        gap: 8px !important;
        padding: 8px !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100vw !important;
        height: auto !important;
        max-height: calc(100vh - 95px) !important;
        overflow-y: auto !important;
        box-sizing: border-box !important;
        align-content: start !important;
        justify-items: stretch !important;
        position: relative !important;
        transform: none !important;
      }

      /* ১ জন হলে ফুল-স্ক্রিন কার্ড */
      .rocky-call-grid[data-rocky-count="1"] {
        grid-template-columns: 1fr !important;
        grid-auto-rows: minmax(72vh, 1fr) !important;
      }

      /* ২ জন হলে উপর-নিচ বড় মোবাইল কার্ড */
      .rocky-call-grid[data-rocky-count="2"] {
        grid-template-columns: 1fr !important;
        grid-auto-rows: minmax(36vh, 1fr) !important;
      }

      /* প্রতিটি কলার কার্ড (PC-র absolute/translate পজিশন সম্পূর্ণ রিসেট) */
      .rocky-call-tile {
        position: relative !important;
        top: auto !important;
        left: auto !important;
        right: auto !important;
        bottom: auto !important;
        transform: none !important;
        margin: 0 !important;
        width: 100% !important;
        min-width: 0 !important;
        height: 100% !important;
        min-height: 170px !important;
        aspect-ratio: 1 / 1.15 !important;
        border-radius: 14px !important;
        overflow: hidden !important;
        background-color: #111111 !important;
        box-sizing: border-box !important;
      }

      /* একদম পরিষ্কার HD প্রোফাইল ব্যাকগ্রাউন্ড */
      .rocky-tile-bg {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        background-size: cover !important;
        background-position: center center !important;
        background-repeat: no-repeat !important;
        filter: none !important;
        -webkit-filter: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        transform: none !important;
        opacity: 1 !important;
        z-index: 0 !important;
        pointer-events: none !important;
      }

      /* Messenger-এর নিজস্ব ঝাপসা (blur) ইফেক্ট সরিয়ে দেওয়া */
      .rocky-call-tile *:not(.rocky-tile-bg) {
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }

      .rocky-unblur-bg {
        filter: none !important;
        -webkit-filter: none !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      /* মাঝখানের গোল প্রোফাইল ছবি ও সবুজ বর্ডার রিং */
      .rocky-center-avatar {
        border-radius: 50% !important;
        border: 3px solid #1fd678 !important;
        box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.45), 0 4px 12px rgba(0, 0, 0, 0.6) !important;
        object-fit: cover !important;
        z-index: 2 !important;
        position: relative !important;
        filter: none !important;
      }

      /* ক্যামেরা অন থাকলে লাইভ ভিডিও ব্যাকগ্রাউন্ডের উপরে দেখাবে */
      .rocky-call-tile video.rocky-live-video {
        position: relative !important;
        z-index: 3 !important;
        width: 100% !important;
        height: 100% !important;
        object-fit: cover !important;
        border-radius: 14px !important;
      }

      .rocky-call-tile > *:not(.rocky-tile-bg) {
        position: relative;
        z-index: 2;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function isCallPageOrActive() {
    const url = window.location.href.toLowerCase();
    if (url.includes("groupcall") || url.includes("/call") || url.includes("rtc")) {
      return true;
    }
    const callButtons = document.querySelectorAll(
      '[aria-label*="Leave" i], [aria-label*="End" i], [aria-label*="Mute" i], [aria-label*="microphone" i], [aria-label*="Camera" i], [data-testid*="call" i]'
    );
    return callButtons.length > 0;
  }

  function extractAvatarUrl(tile) {
    const imgs = Array.from(tile.querySelectorAll("img"));
    let bestUrl = "";
    let bestScore = -1;

    for (const img of imgs) {
      const src = img.currentSrc || img.src || "";
      if (!src || src.startsWith("data:image/svg") || src.includes("emoji")) continue;

      const rect = img.getBoundingClientRect();
      const computed = window.getComputedStyle(img);
      const isBlurred = computed.filter && computed.filter.includes("blur");
      if (isBlurred) {
        img.classList.add("rocky-unblur-bg");
      }

      let score = 0;
      if (src.includes("fbcdn") || src.includes("fbsbx")) score += 50;
      if (!isBlurred) score += 30;
      if (rect.width >= 32 && rect.width <= 260) score += 20;
      if (img.naturalWidth >= 100) score += 25;

      if (score > bestScore) {
        bestScore = score;
        bestUrl = src;
      }
    }

    if (!bestUrl) {
      const svgImages = Array.from(tile.querySelectorAll("svg image"));
      for (const svgImg of svgImages) {
        const href = svgImg.getAttribute("xlink:href") || svgImg.getAttribute("href") || "";
        if (href && !href.startsWith("data:image/svg")) {
          bestUrl = href;
          break;
        }
      }
    }
    return bestUrl;
  }

  function markCenterAvatar(tile) {
    const imgs = Array.from(tile.querySelectorAll("img"));
    for (const img of imgs) {
      if (img.classList.contains("rocky-unblur-bg")) continue;
      const rect = img.getBoundingClientRect();
      if (rect.width >= 28 && rect.width <= 140 && Math.abs(rect.width - rect.height) < 12) {
        img.classList.add("rocky-center-avatar");
      }
    }

    const svgCircles = Array.from(tile.querySelectorAll("svg"));
    for (const svg of svgCircles) {
      if (svg.querySelector("image")) {
        const rect = svg.getBoundingClientRect();
        if (rect.width >= 28 && rect.width <= 140) {
          svg.style.borderRadius = "50%";
          svg.style.border = "3px solid #1fd678";
          svg.style.boxShadow = "0 0 0 2px rgba(0,0,0,0.45)";
          svg.style.zIndex = "2";
          svg.style.position = "relative";
        }
      }
    }
  }

  function findParticipantTiles() {
    const candidates = new Set();
    const mediaNodes = document.querySelectorAll("img, svg image, video");

    for (const node of mediaNodes) {
      const src =
        node.tagName.toLowerCase() === "image"
          ? node.getAttribute("xlink:href") || node.getAttribute("href") || ""
          : node.currentSrc || node.src || "";

      if (node.tagName.toLowerCase() !== "video") {
        if (!src || (!src.includes("fbcdn") && !src.includes("fbsbx") && !src.startsWith("blob:"))) {
          continue;
        }
      }

      let el = node.parentElement;
      for (let depth = 0; depth < 8 && el && el !== document.body; depth++) {
        const rect = el.getBoundingClientRect();
        if (
          rect.width >= 90 &&
          rect.height >= 90 &&
          rect.width <= window.innerWidth * 0.98 &&
          rect.height <= window.innerHeight * 0.92
        ) {
          const siblingCount = el.parentElement ? el.parentElement.children.length : 0;
          const hasMedia = el.querySelector("img, svg image, video");
          if (hasMedia && siblingCount >= 1) {
            const innerVideos = el.querySelectorAll("video").length;
            if (innerVideos <= 1) {
              candidates.add(el);
              break;
            }
          }
        }
        el = el.parentElement;
      }
    }

    return Array.from(candidates).filter((el) => {
      return !Array.from(candidates).some((other) => other !== el && el.contains(other));
    });
  }

  function applyCallBackgroundAndGrid() {
    ensureMobileViewport();
    injectStyles();

    if (!isCallPageOrActive()) return;

    const tiles = findParticipantTiles();
    if (tiles.length === 0) return;

    const parentCounts = new Map();
    for (const tile of tiles) {
      const p = tile.parentElement;
      if (!p) continue;
      parentCounts.set(p, (parentCounts.get(p) || 0) + 1);
    }

    parentCounts.forEach((count, parent) => {
      if (count >= 1) {
        parent.classList.add("rocky-call-grid");
        parent.setAttribute("data-rocky-count", String(count));
      }
    });

    for (const tile of tiles) {
      tile.classList.add("rocky-call-tile");

      const innerDivs = tile.querySelectorAll("div");
      for (const d of innerDivs) {
        const cs = window.getComputedStyle(d);
        if (cs.filter && cs.filter.includes("blur")) {
          d.classList.add("rocky-unblur-bg");
        }
      }

      const video = tile.querySelector("video");
      if (video) {
        const hasVideoStream = video.readyState >= 2 && video.videoWidth > 0 && !video.paused;
        if (hasVideoStream) {
          video.classList.add("rocky-live-video");
        } else {
          video.classList.remove("rocky-live-video");
        }
      }

      const avatarUrl = extractAvatarUrl(tile);
      if (avatarUrl) {
        let bgDiv = tile.querySelector(":scope > .rocky-tile-bg");
        if (!bgDiv) {
          bgDiv = document.createElement("div");
          bgDiv.className = "rocky-tile-bg";
          tile.insertBefore(bgDiv, tile.firstChild);
        }
        const targetBg = `url("${avatarUrl}")`;
        if (bgDiv.style.backgroundImage !== targetBg) {
          bgDiv.style.backgroundImage = targetBg;
        }
      }

      markCenterAvatar(tile);
    }
  }

  const observer = new MutationObserver(() => {
    applyCallBackgroundAndGrid();
  });

  function start() {
    applyCallBackgroundAndGrid();
    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["src", "href", "style"]
      });
    }
    setInterval(applyCallBackgroundAndGrid, 600);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

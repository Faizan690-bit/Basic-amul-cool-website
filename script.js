(() => {
  const FRAME_COUNT = 168;
  const FRAME_PATH = (index) =>
    `frames/ezgif-frame-${String(index).padStart(3, "0")}.jpg`;

  const canvas = document.getElementById("hero-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const scrollStage = document.getElementById("scroll-stage");
  const scrollProgressEl = document.getElementById("scroll-progress");
  const frameLabelEl = document.getElementById("frame-label");

  const loaderEl = document.getElementById("loader");
  const loaderBarEl = document.getElementById("loader-bar");
  const loaderPercentEl = document.getElementById("loader-percent");

  const beats = Array.from(document.querySelectorAll(".story-beat"));
  const btnReplay = document.getElementById("btn-replay");

  const images = new Array(FRAME_COUNT);
  let loadedCount = 0;
  let currentFrame = 0; // smoothed float frame index [0 .. FRAME_COUNT - 1]
  let targetFrame = 0;
  let lastDrawnFrame = -1;

  // Resize canvas to crisp devicePixelRatio dimensions
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    lastDrawnFrame = -1;
    drawFrame(Math.round(currentFrame));
  }

  // Draw an image using "object-fit: cover" math centered on the bottle
  function drawImageCover(img) {
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    const scale = Math.max(vw / iw, vh / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const dx = (vw - drawW) * 0.5;
    const dy = (vh - drawH) * 0.5;

    ctx.drawImage(img, dx, dy, drawW, drawH);
  }

  function drawFrame(index) {
    const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, index));
    if (clamped === lastDrawnFrame) return;

    // Fallback to nearest loaded frame if user scrubs before full preload
    let img = images[clamped];
    if (!img || !img.complete || img.naturalWidth === 0) {
      for (let offset = 1; offset < FRAME_COUNT; offset++) {
        const prev = images[clamped - offset];
        if (prev && prev.complete && prev.naturalWidth > 0) {
          img = prev;
          break;
        }
        const next = images[clamped + offset];
        if (next && next.complete && next.naturalWidth > 0) {
          img = next;
          break;
        }
      }
    }

    if (img && img.complete && img.naturalWidth > 0) {
      drawImageCover(img);
      lastDrawnFrame = clamped;
      frameLabelEl.textContent = String(clamped + 1).padStart(3, "0");
    }
  }

  // Compute normalized scroll progress [0..1] across the sticky scroll stage
  function getScrollProgress() {
    const rect = scrollStage.getBoundingClientRect();
    const scrollable = scrollStage.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    const raw = -rect.top / scrollable;
    return Math.max(0, Math.min(1, raw));
  }

  // Update floating story beats based on current normalized progress
  function updateBeats(progress) {
    const isMobile = window.innerWidth <= 768;

    beats.forEach((beat) => {
      const start = parseFloat(beat.dataset.start);
      const end = parseFloat(beat.dataset.end);
      const fadeMargin = 0.05;

      let opacity = 0;
      if (progress >= start && progress <= end) {
        if (progress < start + fadeMargin && start > 0) {
          opacity = (progress - start) / fadeMargin;
        } else if (progress > end - fadeMargin && end < 1) {
          opacity = (end - progress) / fadeMargin;
        } else {
          opacity = 1;
        }
      }

      opacity = Math.max(0, Math.min(1, opacity));
      beat.style.opacity = opacity.toFixed(3);

      const shift = (1 - opacity) * 18;
      if (beat.classList.contains("beat-1") || beat.classList.contains("beat-bottom")) {
        beat.style.transform = `translate(-50%, ${shift}px)`;
      } else if (isMobile) {
        beat.style.transform = `translate(-50%, ${shift}px)`;
      } else {
        beat.style.transform = `translateY(calc(-50% + ${shift}px))`;
      }
    });
  }

  // Smooth animation loop with gentle lerp so wheel ticks feel fluid
  function tick() {
    const diff = targetFrame - currentFrame;
    if (Math.abs(diff) > 0.05) {
      currentFrame += diff * 0.18;
    } else {
      currentFrame = targetFrame;
    }

    drawFrame(Math.round(currentFrame));
    updateBeats(currentFrame / (FRAME_COUNT - 1));
    requestAnimationFrame(tick);
  }

  function onScroll() {
    const progress = getScrollProgress();
    targetFrame = progress * (FRAME_COUNT - 1);
    scrollProgressEl.style.width = `${(progress * 100).toFixed(2)}%`;
  }

  // Preload all 168 frames
  function preloadFrames() {
    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.decoding = "async";
      img.src = FRAME_PATH(i + 1);

      const handleDone = () => {
        loadedCount++;
        const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
        loaderBarEl.style.width = `${pct}%`;
        loaderPercentEl.textContent = `${pct}%`;

        if (i === 0) {
          drawFrame(0);
        }

        if (loadedCount === FRAME_COUNT) {
          setTimeout(() => {
            loaderEl.classList.add("is-hidden");
          }, 220);
        }
      };

      img.addEventListener("load", handleDone, { once: true });
      img.addEventListener("error", handleDone, { once: true });
      images[i] = img;
    }
  }

  // Controls
  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  btnReplay.addEventListener("click", scrollToTop);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", resizeCanvas);

  // Init
  resizeCanvas();
  preloadFrames();
  onScroll();
  requestAnimationFrame(tick);
})();

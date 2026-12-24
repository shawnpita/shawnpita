(() => {
  "use strict";

  const ROOT_SELECTOR = ".nova-block";
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (start, end, amount) => start + (end - start) * amount;

  const boot = () => {
    document.querySelectorAll(ROOT_SELECTOR).forEach((block) => {
      const stage = block.querySelector(".nova-sticker-stage");
      if (!stage || stage.dataset.motionInitialized === "true") return;

      const stickers = Array.from(stage.querySelectorAll(".nova-sticker"));
      if (!stickers.length) return;

      stage.dataset.motionInitialized = "true";
      stage.classList.add("is-scroll-driven");

      const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      const mobileQuery = window.matchMedia("(max-width: 900px)");
      let reducedMotion = reducedMotionQuery.matches;
      let settled = false;
      let frame = 0;
      let stageWidth = 1;
      let stageHeight = 1;

      const measure = () => {
        const rect = stage.getBoundingClientRect();
        stageWidth = rect.width || stage.clientWidth || 1;
        stageHeight = rect.height || stage.clientHeight || 1;
      };

      const paint = () => {
        frame = 0;
        measure();

        const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 1;
        const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 1;
        const blockRect = block.getBoundingClientRect();

        // Start just as NOVA enters the viewport; complete while its lower half is still visible.
        const startLine = viewportHeight * 0.9;
        const settleDistance = startLine + blockRect.height * 0.34;
        const progress = clamp((startLine - blockRect.top) / Math.max(1, settleDistance), 0, 1);

        // Latch the final coordinates once reached, so reverse scrolling never replays the entrance.
        if (progress >= 0.995) settled = true;

        const mobile = mobileQuery.matches;

        stickers.forEach((sticker, index) => {
          const size = sticker.getBoundingClientRect().width || 1;
          const desktopX = Number(sticker.dataset.desktopX);
          const desktopY = Number(sticker.dataset.desktopY);
          const mobileX = Number(sticker.dataset.mobileX);
          const mobileY = Number(sticker.dataset.mobileY);
          const anchorXRatio = mobile && Number.isFinite(mobileX) ? mobileX : desktopX;
          const anchorYRatio = mobile && Number.isFinite(mobileY) ? mobileY : desktopY;
          const anchorX = stageWidth * clamp(anchorXRatio, 0.04, 0.96) - size / 2;
          const anchorY = stageHeight * clamp(anchorYRatio, 0.04, 0.97) - size / 2;

          if (reducedMotion) {
            sticker.style.setProperty("--sticker-x", anchorX.toFixed(2) + "px");
            sticker.style.setProperty("--sticker-y", anchorY.toFixed(2) + "px");
            sticker.style.setProperty("--sticker-rotation", "0deg");
            sticker.style.setProperty("--sticker-scale", "1");
            sticker.style.setProperty("--sticker-opacity", "1");
            return;
          }

          const delay = clamp(Number(sticker.dataset.delay) || 0, 0, 0.35);
          const rawProgress = settled
            ? 1
            : clamp((progress - delay) / (1 - delay * 0.72), 0, 1);
          const eased = rawProgress * rawProgress * (3 - 2 * rawProgress);
          const orbitFade = Math.pow(1 - eased, 1.15);
          const phase = Number(sticker.dataset.phase) || index * 1.35;
          const direction = index % 2 === 0 ? 1 : -1;
          const angle = eased * Math.PI * 3.25 * direction + phase;

          const startX = stageWidth + Math.max(110, viewportWidth * 0.16) + index * 18;
          const startY = -viewportHeight * 0.16 - index * 20;
          const radiusX = Math.min(stageWidth * 0.28, mobile ? 92 : 176);
          const radiusY = Math.min(viewportHeight * (mobile ? 0.09 : 0.14), mobile ? 74 : 128);
          const descent = mobile ? 84 : 42;

          const x = lerp(startX, anchorX, eased) + Math.cos(angle) * radiusX * orbitFade;
          const y = lerp(startY, anchorY, eased) +
            Math.sin(angle) * radiusY * orbitFade +
            Math.sin(eased * Math.PI) * descent * orbitFade;
          const rotation = lerp(24 + index * 8, 0, eased) + Math.sin(angle) * 13 * orbitFade;
          const scale = lerp(0.72, 1, eased) + Math.sin(angle + phase) * 0.045 * orbitFade;
          const opacity = clamp(rawProgress * 5.5, 0, 1);

          sticker.style.setProperty("--sticker-x", x.toFixed(2) + "px");
          sticker.style.setProperty("--sticker-y", y.toFixed(2) + "px");
          sticker.style.setProperty("--sticker-rotation", rotation.toFixed(2) + "deg");
          sticker.style.setProperty("--sticker-scale", scale.toFixed(3));
          sticker.style.setProperty("--sticker-opacity", opacity.toFixed(3));
        });
      };

      const schedule = () => {
        if (frame || document.visibilityState === "hidden") return;
        frame = window.requestAnimationFrame(paint);
      };

      const onVisibilityChange = () => {
        if (document.visibilityState === "hidden") {
          if (frame) window.cancelAnimationFrame(frame);
          frame = 0;
          return;
        }
        schedule();
      };

      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule, { passive: true });
      window.addEventListener("orientationchange", schedule, { passive: true });
      document.addEventListener("visibilitychange", onVisibilityChange);

      if ("ResizeObserver" in window) {
        const observer = new ResizeObserver(schedule);
        observer.observe(block);
        observer.observe(stage);
      }

      stickers.forEach((sticker) => {
        const image = sticker.querySelector("img");
        if (image && !image.complete) image.addEventListener("load", schedule, { once: true });
      });

      const onMotionPreferenceChange = (event) => {
        reducedMotion = event.matches;
        schedule();
      };
      if (reducedMotionQuery.addEventListener) {
        reducedMotionQuery.addEventListener("change", onMotionPreferenceChange);
      } else if (reducedMotionQuery.addListener) {
        reducedMotionQuery.addListener(onMotionPreferenceChange);
      }

      schedule();
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  document.addEventListener("sp:after-page-swap", boot);
})();
(() => {
  "use strict";

  const ROOT_SELECTOR = ".nova-block";
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (start, end, amount) => start + (end - start) * amount;

  const cubicBezier = (a, b, c, d, t) => {
    const inverse = 1 - t;
    return {
      x: inverse * inverse * inverse * a.x +
        3 * inverse * inverse * t * b.x +
        3 * inverse * t * t * c.x +
        t * t * t * d.x,
      y: inverse * inverse * inverse * a.y +
        3 * inverse * inverse * t * b.y +
        3 * inverse * t * t * c.y +
        t * t * t * d.y
    };
  };

  const MOTION = {
    visualStudio: {
      startY: -0.13, controlOneX: -0.12, controlOneY: -0.08,
      controlTwoX: 0.72, controlTwoY: -0.28,
      loops: 1.35, orbitX: 0.17, orbitY: 0.105, direction: 1,
      startRotation: 36, phase: 0.35
    },
    gemini: {
      startY: 0.08, controlOneX: -0.72, controlOneY: 0.30,
      controlTwoX: -0.58, controlTwoY: -0.32,
      loops: 2.55, orbitX: 0.29, orbitY: 0.18, direction: -1,
      startRotation: -30, phase: 1.65
    },
    vscode: {
      startY: 0.47, controlOneX: -0.16, controlOneY: -0.40,
      controlTwoX: 0.82, controlTwoY: 0.42,
      loops: 1.85, orbitX: 0.22, orbitY: 0.135, direction: 1,
      startRotation: 42, phase: 3.2
    },
    terminal: {
      startY: 0.86, controlOneX: -0.54, controlOneY: -0.27,
      controlTwoX: 0.75, controlTwoY: -0.45,
      loops: 1.7, orbitX: 0.2, orbitY: 0.15, direction: -1,
      startRotation: -42, phase: 4.75
    }
  };

  const getPosition = (target, sticker, viewportWidth) => {
    const size = sticker.offsetWidth || sticker.getBoundingClientRect().width || 1;
    const rect = target.getBoundingClientRect();
    const name = sticker.dataset.anchor;
    let worldX;
    let worldY;

    if (name === "wife") {
      worldX = rect.right + size * 0.5;
      worldY = rect.top + rect.height * 0.56;
      if (worldX + size * 0.5 > viewportWidth - 12) {
        const leftSideCenter = rect.left - size * 0.5;
        if (leftSideCenter - size * 0.5 > 12) {
          worldX = leftSideCenter;
        } else {
          worldX = clamp(
            rect.right - size * 0.18,
            size * 0.5 + 10,
            viewportWidth - size * 0.5 - 10
          );
          worldY = rect.bottom + size * 0.52;
        }
      }
    } else if (name === "web-card") {
      worldX = rect.right + size * 0.38;
      worldY = rect.top + Math.min(rect.height * 0.25, size * 0.56);
      if (worldX + size * 0.5 > viewportWidth - 12) {
        worldX = rect.right - size * 0.22;
        worldY = rect.top - size * 0.18;
      }
    } else if (name === "explore") {
      worldX = rect.right + size * 0.38;
      worldY = rect.top + rect.height * 0.5;
      if (worldX + size * 0.5 > viewportWidth - 12) {
        worldX = rect.left - size * 0.38;
      }
    } else {
      return null;
    }

    worldX = clamp(worldX, size * 0.5 + 10, viewportWidth - size * 0.5 - 10);
    // Positions are viewport-space because the sticker layer is fixed to the viewport.
    return {
      x: worldX,
      y: worldY,
      size
    };
  };

  const boot = () => {
    document.querySelectorAll(ROOT_SELECTOR).forEach((block) => {
      const stage = block.querySelector(".nova-sticker-stage");
      if (!stage || stage.dataset.motionInitialized === "true") return;

      const stickers = Array.from(stage.querySelectorAll(".nova-sticker"));
      if (!stickers.length) return;

      const wifeWord = block.querySelector(".nova-wife-word");
      const webCard = block.querySelector(".nova-grid .nova-card:not(.nova-card--featured)") ||
        block.querySelector(".nova-grid .nova-card");
      const exploreButton = block.querySelector(".nova-cta");
      if (!wifeWord || !webCard || !exploreButton) return;

      // Detach the visual layer from the narrow NOVA panel. A viewport overlay
      // keeps target measurements and rendered coordinates in the same space.
      if (stage.parentElement !== document.body) {
        document.body.appendChild(stage);
      }
      stage.dataset.globalOverlay = "true";
      stage._novaOwner = block;
      stage.dataset.motionInitialized = "true";
      stage.classList.add("is-scroll-driven");

      const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      const mobileQuery = window.matchMedia("(max-width: 900px)");
      let reducedMotion = reducedMotionQuery.matches;
      let settled = false;
      let frame = 0;
      let lastScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      let stageWidth = window.innerWidth || 1;
      let stageHeight = window.innerHeight || 1;

      const measure = () => {
        stageWidth = window.innerWidth || document.documentElement.clientWidth || 1;
        stageHeight = window.innerHeight || document.documentElement.clientHeight || 1;
      };

      const getAnchor = (sticker) => {
        if (sticker.dataset.anchor === "gemini") {
          const mobile = mobileQuery.matches;
          const xRatio = mobile
            ? Number(sticker.dataset.mobileX ?? 0.90)
            : Number(sticker.dataset.desktopX ?? 0.37);
          const yRatio = mobile
            ? Number(sticker.dataset.mobileY ?? 0.46)
            : Number(sticker.dataset.desktopY ?? 0.48);
          const size = sticker.offsetWidth || 1;
          const sectionRect = block.getBoundingClientRect();
          return {
            x: sectionRect.left + sectionRect.width * xRatio,
            y: sectionRect.top + sectionRect.height * yRatio,
            size
          };
        }

        const target = sticker.dataset.anchor === "wife" ? wifeWord
          : sticker.dataset.anchor === "web-card" ? webCard
          : sticker.dataset.anchor === "explore" ? exploreButton
          : null;

        return target ? getPosition(target, sticker, window.innerWidth || 1) : null;
      };

      const triggerScrollWiggle = (sticker) => {
        if (sticker.classList.contains("is-scroll-wiggling")) return;
        sticker.classList.add("is-scroll-wiggling");
      };

      stickers.forEach((sticker) => {
        sticker.addEventListener("animationend", (event) => {
          if (event.animationName === "novaScrollWiggle") {
            sticker.classList.remove("is-scroll-wiggling");
          }
        });

        sticker.addEventListener("pointerdown", () => {
          sticker.classList.add("is-interacting");
          if (sticker._novaPressTimer) window.clearTimeout(sticker._novaPressTimer);
        }, { passive: true });

        const release = () => {
          if (sticker._novaPressTimer) window.clearTimeout(sticker._novaPressTimer);
          sticker._novaPressTimer = window.setTimeout(() => {
            sticker.classList.remove("is-interacting");
            sticker._novaPressTimer = null;
          }, 820);
        };
        sticker.addEventListener("pointerup", release, { passive: true });
        sticker.addEventListener("pointercancel", release, { passive: true });
        sticker.addEventListener("pointerleave", release, { passive: true });
      });

      const paint = () => {
        frame = 0;
        measure();

        const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 1;
        const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 1;
        const blockRect = block.getBoundingClientRect();

        const startLine = viewportHeight * 0.9;
        const settleDistance = startLine + blockRect.height * 0.34;
        const progress = clamp(
          (startLine - blockRect.top) / Math.max(1, settleDistance),
          0,
          1
        );

        if (progress >= 0.995) settled = true;

        const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;
        const scrollDelta = currentScrollY - lastScrollY;
        lastScrollY = currentScrollY;

        stickers.forEach((sticker, index) => {
          const anchor = getAnchor(sticker);
          if (!anchor) return;

          const profile = sticker.dataset.anchor === "wife" ? MOTION.visualStudio
            : sticker.dataset.anchor === "gemini" ? MOTION.gemini
            : sticker.dataset.anchor === "web-card" ? MOTION.vscode
            : MOTION.terminal;

          const size = anchor.size;
          if (reducedMotion) {
            sticker.style.setProperty("--sticker-x", anchor.x.toFixed(2) + "px");
            sticker.style.setProperty("--sticker-y", anchor.y.toFixed(2) + "px");
            sticker.style.setProperty("--sticker-rotation", "0deg");
            sticker.style.setProperty("--sticker-scale", "1");
            sticker.style.setProperty("--sticker-opacity", "1");
            sticker.classList.remove("is-scroll-wiggling");
            return;
          }

          const delay = clamp(Number(sticker.dataset.delay) || 0, 0, 0.35);
          const rawProgress = settled
            ? 1
            : clamp((progress - delay) / (1 - delay * 0.72), 0, 1);
          const eased = rawProgress * rawProgress * (3 - 2 * rawProgress);

          const start = {
            x: stageWidth + Math.max(110, viewportWidth * 0.13) + index * 22,
            y: viewportHeight * profile.startY
          };
          const controlOne = {
            x: start.x + stageWidth * profile.controlOneX,
            y: start.y + viewportHeight * profile.controlOneY
          };
          const controlTwo = {
            x: anchor.x + stageWidth * profile.controlTwoX,
            y: anchor.y + viewportHeight * profile.controlTwoY
          };
          const path = cubicBezier(start, controlOne, controlTwo, anchor, eased);
          const orbitFade = Math.pow(1 - eased, 1.22);
          const angle = eased * Math.PI * 2 * profile.loops * profile.direction + profile.phase;

          const x = path.x + Math.cos(angle) * stageWidth * profile.orbitX * orbitFade;
          const y = path.y + Math.sin(angle) * viewportHeight * profile.orbitY * orbitFade;
          const rotation = lerp(profile.startRotation, 0, eased) +
            Math.sin(angle) * 15 * orbitFade;
          const scale = lerp(0.68, 1, eased) +
            Math.sin(angle + profile.phase) * 0.055 * orbitFade;
          const opacity = clamp(rawProgress * 4.8, 0, 1);

          sticker.style.setProperty("--sticker-x", x.toFixed(2) + "px");
          sticker.style.setProperty("--sticker-y", y.toFixed(2) + "px");
          sticker.style.setProperty("--sticker-rotation", rotation.toFixed(2) + "deg");
          sticker.style.setProperty("--sticker-scale", scale.toFixed(3));
          sticker.style.setProperty("--sticker-opacity", opacity.toFixed(3));

          const screenY = y + size * 0.5;
          const inSectionSector = screenY > -size && screenY < viewportHeight + size;
          if (settled && Math.abs(scrollDelta) > 1 && inSectionSector) {
            triggerScrollWiggle(sticker);
          }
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
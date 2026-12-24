(() => {
  "use strict";

  const ROOT_SELECTOR = ".nova-block";
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (start, end, amount) => start + (end - start) * amount;
  const easeInOutCubic = (value) => value < .5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Each sticker has an independent curved approach and orbit around its destination.
  // Offsets are expressed in sticker widths so the motion scales cleanly on phones.
  const MOTION = {
    wife: {
      startX: 1.75, startY: -1.75, controlOneX: 2.15, controlOneY: -1.25,
      controlTwoX: -1.35, controlTwoY: -1.75, loops: 1.32,
      orbitX: 1.02, orbitY: .72, direction: 1, rotation: 42, phase: .55
    },
    gemini: {
      startX: 1.85, startY: -1.9, controlOneX: 2.35, controlOneY: -.85,
      controlTwoX: -1.65, controlTwoY: -1.15, loops: 1.55,
      orbitX: 1.12, orbitY: .82, direction: -1, rotation: -48, phase: 2.15
    },
    "bottom-right": {
      startX: 2.1, startY: -1.65, controlOneX: 2.35, controlOneY: -.25,
      controlTwoX: -1.5, controlTwoY: -1.95, loops: 1.42,
      orbitX: 1.08, orbitY: .76, direction: 1, rotation: 46, phase: 3.8
    },
    explore: {
      startX: -1.95, startY: -1.65, controlOneX: -2.35, controlOneY: -2.1,
      controlTwoX: 1.35, controlTwoY: -1.35, loops: 1.28,
      orbitX: 1.0, orbitY: .74, direction: -1, rotation: -42, phase: 5.1
    }
  };

  const cubicBezier = (a, b, c, d, t) => {
    const u = 1 - t;
    return {
      x: u*u*u*a.x + 3*u*u*t*b.x + 3*u*t*t*c.x + t*t*t*d.x,
      y: u*u*u*a.y + 3*u*u*t*b.y + 3*u*t*t*c.y + t*t*t*d.y
    };
  };

  const getLocalRect = (element, stageRect) => {
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left - stageRect.left,
      top: rect.top - stageRect.top,
      right: rect.right - stageRect.left,
      bottom: rect.bottom - stageRect.top,
      width: rect.width,
      height: rect.height
    };
  };

  const getAnchor = (stage, sticker, targets, mobile) => {
    const stageRect = stage.getBoundingClientRect();
    const size = sticker.offsetWidth || 1;
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 1;
    const minX = size * .5 + 10 - stageRect.left;
    const maxX = viewportWidth - stageRect.left - size * .5 - 10;
    const safeMinX = Math.min(minX, maxX);
    const safeMaxX = Math.max(minX, maxX);
    const elementRightSafeX = Math.max(
      safeMinX,
      Math.min(safeMaxX, stageRect.width - size * .56 - 12)
    );
    const key = sticker.dataset.anchor;
    let x = 0;
    let y = 0;

    if (key === "bottom-right") {
      const xRatio = Number(mobile ? sticker.dataset.mobileX : sticker.dataset.desktopX) ||
        (mobile ? .98 : .96);
      const yRatio = Number(mobile ? sticker.dataset.mobileY : sticker.dataset.desktopY) ||
        (mobile ? .94 : .92);
      // Keep the sticker in the empty lower-right area without clipping the screen.
      x = Math.min(stageRect.width * xRatio, safeMaxX);
      y = stageRect.height * yRatio;
    } else {
      const target = targets[key];
      if (!target) return null;
      const rect = getLocalRect(target, stageRect);

      if (key === "wife") {
        // Nudge the larger purple VS sticker further right, but keep its full body
        // inside the Nova element's right boundary.
        x = Math.min(rect.right + size * .72, elementRightSafeX);
        y = rect.top + rect.height * .56 - size * (mobile ? .20 : .16);
      } else if (key === "gemini") {
        // Always choose the card's right side. If there is little room, clamp to
        // the screen's right safe edge instead of flipping the icon to the left.
        x = Math.min(Math.max(rect.right + size * .48, safeMinX), safeMaxX);
        y = rect.top + rect.height * .43;
      } else {
        x = rect.right + size * .38;
        y = rect.top + rect.height * .5;
        if (x + size * .5 > safeMaxX + stageRect.left) {
          x = rect.left - size * .42;
        }
      }
    }

    const maxY = Math.max(size * .5 + 8, stageRect.height - size * .5 - 8);
    return {
      x: clamp(x, safeMinX, safeMaxX),
      y: clamp(y, size * .5 + 8, maxY),
      size
    };
  };

  const initBlock = (block) => {
    const stage = block.querySelector(".nova-sticker-stage");
    if (!stage || stage.dataset.motionInitialized === "true") return;

    const stickers = Array.from(stage.querySelectorAll(".nova-sticker"));
    const targets = {
      wife: block.querySelector(".nova-wife-word"),
      gemini: block.querySelector(".nova-grid .nova-card:last-child"),
      explore: block.querySelector(".nova-cta")
    };
    if (!stickers.length || !targets.wife || !targets.gemini || !targets.explore) return;

    stage.dataset.motionInitialized = "true";
    stage.classList.add("is-scroll-driven");
    stage.removeAttribute("data-global-overlay");

    const settled = new WeakSet();
    let frame = 0;
    let destroyed = false;
    let resizeObserver = null;
    const mobileQuery = window.matchMedia("(max-width: 900px)");
    let mobile = mobileQuery.matches;

    const paint = () => {
      frame = 0;
      if (destroyed || document.visibilityState === "hidden") return;

      const stageRect = stage.getBoundingClientRect();
      const blockRect = block.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 1;
      const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 1;

      stickers.forEach((sticker, index) => {
        const key = sticker.dataset.anchor;
        const profile = MOTION[key];
        const anchor = getAnchor(stage, sticker, targets, mobile);
        if (!anchor || !profile) return;

        // Scrub each logo against its own target's position in the viewport:
        // it starts as that target enters from the bottom and lands around mid-screen.
        const targetScreenY = stageRect.top + anchor.y;
        const activationLine = viewportHeight * 1.12;
        const landingLine = viewportHeight * .18;
        const scrollProgress = clamp(
          (activationLine - targetScreenY) / Math.max(1, activationLine - landingLine),
          0, 1
        );

        const delay = clamp(Number(sticker.dataset.delay) || index * .055, 0, .28);
        let progress = reducedMotion.matches
          ? 1
          : clamp((scrollProgress - delay) / (1 - delay), 0, 1);

        // Once a sticker lands, it stays attached to its Nova anchor while the
        // entire section continues moving naturally with the document.
        if (settled.has(sticker)) progress = 1;
        else if (progress >= 1) {
          progress = 1;
          settled.add(sticker);
        }

        const eased = easeInOutCubic(progress);
        const phase = Number(sticker.dataset.phase ?? profile.phase);
        const start = {
          x: anchor.x + profile.startX * anchor.size,
          y: anchor.y + profile.startY * anchor.size
        };
        const controlOne = {
          x: anchor.x + profile.controlOneX * anchor.size,
          y: anchor.y + profile.controlOneY * anchor.size
        };
        const controlTwo = {
          x: anchor.x + profile.controlTwoX * anchor.size,
          y: anchor.y + profile.controlTwoY * anchor.size
        };

        const path = cubicBezier(start, controlOne, controlTwo, anchor, eased);
        const orbitFade = Math.pow(1 - eased, 1.18);
        const angle = eased * Math.PI * 2 * profile.loops * profile.direction + phase;
        const orbitX = Math.cos(angle) * anchor.size * profile.orbitX * orbitFade;
        const orbitY = Math.sin(angle) * anchor.size * profile.orbitY * orbitFade;
        const x = lerp(path.x + orbitX, anchor.x, eased);
        const y = lerp(path.y + orbitY, anchor.y, eased);
        const rotation = lerp(profile.rotation + Math.sin(angle) * 14 * orbitFade, 0, eased);
        const scale = lerp(.68 + Math.sin(angle + phase) * .06 * orbitFade, 1, eased);
        const opacity = reducedMotion.matches ? 1 : clamp(progress * 4.8, 0, 1);

        sticker.style.setProperty("--sticker-x", x.toFixed(2) + "px");
        sticker.style.setProperty("--sticker-y", y.toFixed(2) + "px");
        sticker.style.setProperty("--sticker-rotation", rotation.toFixed(2) + "deg");
        sticker.style.setProperty("--sticker-scale", scale.toFixed(3));
        sticker.style.setProperty("--sticker-opacity", opacity.toFixed(3));
      });
    };

    const schedule = () => {
      if (frame || destroyed || document.visibilityState === "hidden") return;
      frame = requestAnimationFrame(paint);
    };

    const onResize = () => {
      mobile = mobileQuery.matches;
      schedule();
    };

    const onPageSwap = () => destroy();

    const destroy = () => {
      if (destroyed) return;
      destroyed = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      window.removeEventListener("sp:before-page-swap", onPageSwap);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stage.classList.remove("is-scroll-driven");
      stage.removeAttribute("data-motion-initialized");
      stickers.forEach((sticker) => {
        ["--sticker-x","--sticker-y","--sticker-rotation","--sticker-scale","--sticker-opacity"]
          .forEach(property => sticker.style.removeProperty(property));
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden" && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        schedule();
      }
    };

    stickers.forEach((sticker) => {
      sticker.addEventListener("pointerdown", () => sticker.classList.add("is-interacting"), { passive: true });
      const release = () => sticker.classList.remove("is-interacting");
      sticker.addEventListener("pointerup", release, { passive: true });
      sticker.addEventListener("pointercancel", release, { passive: true });
      sticker.addEventListener("pointerleave", release, { passive: true });
    });

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });
    window.addEventListener("sp:before-page-swap", onPageSwap);
    document.addEventListener("visibilitychange", onVisibilityChange);

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(schedule);
      resizeObserver.observe(block);
      resizeObserver.observe(stage);
      Object.values(targets).forEach(target => target && resizeObserver.observe(target));
    }

    stickers.forEach((sticker) => {
      const image = sticker.querySelector("img");
      if (image && !image.complete) image.addEventListener("load", schedule, { once: true });
    });

    schedule();
  };

  const boot = () => {
    document.querySelectorAll(ROOT_SELECTOR).forEach(initBlock);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  window.addEventListener("sp:after-page-swap", boot);
})();

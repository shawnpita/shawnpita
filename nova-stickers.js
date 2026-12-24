(() => {
  "use strict";

  const ROOT_SELECTOR = ".nova-block";
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (start, end, amount) => start + (end - start) * amount;
  const easeInOutCubic = (value) => value < .5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Each sticker gets a distinct route, but all routes terminate at a live DOM anchor.
  const MOTION = {
    wife:     { startX: 1.14, startY: -.18, c1x: .92, c1y: -.08, c2x: .64, c2y: -.24, loops: 1.28, orbitX: .13, orbitY: .085, direction: 1, rotation: 34, phase: .35 },
    gemini:   { startX: -.16, startY: .34, c1x: .18, c1y: .10, c2x: -.34,c2y: -.22, loops: 1.58, orbitX: .17, orbitY: .11, direction: -1,rotation: -32,phase: 1.65 },
    "web-card": { startX: 1.18,startY: .74, c1x: .86, c1y: .38, c2x: .68, c2y: .30, loops: 1.34, orbitX: .14, orbitY: .09, direction: 1, rotation: 32, phase: 3.2 },
    explore:  { startX: -.12, startY: 1.08, c1x: .24, c1y: 1.16, c2x: .42, c2y: .72, loops: 1.22, orbitX: .11, orbitY: .08, direction: -1,rotation: -30,phase: 4.75 }
  };

  const cubicBezier = (a, b, c, d, t) => {
    const u = 1 - t;
    return {
      x: u*u*u*a.x + 3*u*u*t*b.x + 3*u*t*t*c.x + t*t*t*d.x,
      y: u*u*u*a.y + 3*u*u*t*b.y + 3*u*t*t*c.y + t*t*t*d.y
    };
  };

  const directChild = (root, selector) => root.querySelector(selector);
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

  const getAnchor = (block, stage, sticker, targets, mobile) => {
    const stageRect = stage.getBoundingClientRect();
    const size = sticker.offsetWidth || 1;
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 1;
    const viewportRight = viewportWidth - stageRect.left;
    const viewportLeft = 8 - stageRect.left;
    const key = sticker.dataset.anchor;

    if (key === "gemini") {
      const section = getLocalRect(block, stageRect);
      const xRatio = Number(sticker.dataset.mobileX ?? .90);
      const yRatio = Number(sticker.dataset.mobileY ?? .46);
      const desktopX = Number(sticker.dataset.desktopX ?? .37);
      const desktopY = Number(sticker.dataset.desktopY ?? .48);
      return {
        x: section.left + section.width * (mobile ? xRatio : desktopX),
        y: section.top + section.height * (mobile ? yRatio : desktopY),
        size
      };
    }

    const target = targets[key];
    if (!target) return null;
    const rect = getLocalRect(target, stageRect);
    let x;
    let y;

    if (key === "wife") {
      x = rect.right + size * .50;
      y = rect.top + rect.height * .56;
      if (x + size * .5 > viewportRight - 10) {
        x = rect.left - size * .46;
        if (x - size * .5 < viewportLeft) {
          x = rect.right - size * .12;
          y = rect.bottom + size * .52;
        }
      }
    } else if (key === "web-card") {
      x = rect.right + size * .38;
      y = rect.top + Math.min(rect.height * .25, size * .56);
      if (x + size * .5 > viewportRight - 10) {
        x = rect.left - size * .52;
        y = rect.top - size * .18;
      }
    } else {
      x = rect.right + size * .38;
      y = rect.top + rect.height * .5;
      if (x + size * .5 > viewportRight - 10) x = rect.left - size * .38;
    }

    // The card grid intentionally extends beyond the Nova panel on desktop.
    // Clamp against the viewport, not the narrower stage, so stickers can sit beside
    // their real targets without being shoved back toward the centre of the panel.
    const minX = size * .5 + 8 - stageRect.left;
    const maxX = viewportWidth - stageRect.left - size * .5 - 8;
    const safeMinX = Math.min(minX, maxX);
    const safeMaxX = Math.max(minX, maxX);
    const maxY = Math.max(size * .5 + 8, stageRect.height - size * .5 - 8);

    return {
      x: clamp(x, safeMinX, safeMaxX),
      y: clamp(y, size * .5 + 8, maxY),
      size
    };
  };

  const initBlock = (block) => {
    const stage = directChild(block, ".nova-sticker-stage") || block.querySelector(".nova-sticker-stage");
    if (!stage || stage.dataset.motionInitialized === "true") return;

    const stickers = Array.from(stage.querySelectorAll(".nova-sticker"));
    const targets = {
      wife: block.querySelector(".nova-wife-word"),
      "web-card": block.querySelector(".nova-grid .nova-card:not(.nova-card--featured)") || block.querySelector(".nova-grid .nova-card"),
      explore: block.querySelector(".nova-cta")
    };
    if (!stickers.length || !targets.wife || !targets["web-card"] || !targets.explore) return;

    // Keep stage inside its own section: navigation can never leave a viewport overlay behind.
    stage.dataset.motionInitialized = "true";
    stage.classList.add("is-scroll-driven");
    stage.removeAttribute("data-global-overlay");
    stage._novaOwner = block;

    let frame = 0;
    let visible = false;
    let hasEntered = false;
    let entranceStartedAt = 0;
    let entranceElapsed = 0;
    let destroyed = false;
    let lastScrollY = window.scrollY || 0;
    let resizeObserver = null;
    const mobileQuery = window.matchMedia("(max-width: 900px)");
    let mobile = mobileQuery.matches;
    const entranceDuration = () => mobile ? 1550 : 1800;

    const paint = (now = performance.now()) => {
      frame = 0;
      if (destroyed || !visible || document.visibilityState === "hidden") return;

      const stageRect = stage.getBoundingClientRect();
      const blockRect = block.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;
      const viewportWidth = window.innerWidth || 1;

      // Reveal only while the section is in/near view. Once entered, stickers settle
      // at their own anchors and remain constrained to this section's coordinate system.
      const visibleHeight = Math.max(
        0,
        Math.min(blockRect.bottom, viewportHeight) - Math.max(blockRect.top, 0)
      );
      const intersection = clamp(
        visibleHeight / Math.max(1, Math.min(blockRect.height, viewportHeight)),
        0, 1
      );
      const elapsed = entranceElapsed + (entranceStartedAt ? now - entranceStartedAt : 0);
      const entranceRaw = hasEntered
        ? clamp(elapsed / entranceDuration(), 0, 1)
        : 0;
      const entrance = entranceRaw;

      const currentScrollY = window.scrollY || 0;
      const scrollDelta = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;

      stickers.forEach((sticker, index) => {
        const key = sticker.dataset.anchor;
        const anchor = getAnchor(block, stage, sticker, targets, mobile);
        const profile = MOTION[key];
        if (!anchor || !profile) return;

        const delay = clamp(Number(sticker.dataset.delay) || index * .065, 0, .38);
        const localProgress = clamp((entrance - delay) / (1 - delay * .45), 0, 1);
        const progress = prefersReducedMotion.matches ? 1 : localProgress;
        const eased = easeInOutCubic(progress);

        const width = stageRect.width || viewportWidth;
        const height = stageRect.height || Math.max(block.scrollHeight, 1);
        const start = {
          x: width * profile.startX,
          y: height * profile.startY
        };
        const controlOne = {
          x: width * profile.c1x,
          y: height * profile.c1y
        };
        const controlTwo = {
          x: anchor.x + width * profile.c2x * (1 - eased),
          y: anchor.y + height * profile.c2y * (1 - eased)
        };
        const path = cubicBezier(start, controlOne, controlTwo, anchor, eased);
        const fade = Math.pow(1 - eased, 1.28);
        const phase = Number(sticker.dataset.phase ?? profile.phase);
        const angle = eased * Math.PI * 2 * profile.loops * profile.direction + phase;
        const x = lerp(path.x + Math.cos(angle) * width * profile.orbitX * fade, anchor.x, eased);
        const y = lerp(path.y + Math.sin(angle) * height * profile.orbitY * fade, anchor.y, eased);
        const rotation = lerp(profile.rotation + Math.sin(angle) * 13 * fade, 0, eased);
        const scale = lerp(.72 + Math.sin(angle + phase) * .045 * fade, 1, eased);
        const opacity = prefersReducedMotion.matches ? 1 : clamp(progress * 4.2, 0, 1);

        sticker.style.setProperty("--sticker-x", x.toFixed(2) + "px");
        sticker.style.setProperty("--sticker-y", y.toFixed(2) + "px");
        sticker.style.setProperty("--sticker-rotation", rotation.toFixed(2) + "deg");
        sticker.style.setProperty("--sticker-scale", scale.toFixed(3));
        sticker.style.setProperty("--sticker-opacity", opacity.toFixed(3));

        if (hasEntered && entranceRaw >= 1 && Math.abs(scrollDelta) > 3 && intersection > .05) {
          sticker.classList.add("is-scroll-wiggling");
        }
      });

      // Keep painting only for the short entrance sequence. Once each sticker
      // has landed, scrolling and resizing are the only things that trigger updates.
      if (!prefersReducedMotion.matches && visible && entranceRaw < 1 &&
          document.visibilityState !== "hidden" && !destroyed) {
        frame = requestAnimationFrame(paint);
      }
    };

    const schedule = () => {
      if (frame || destroyed || !visible || document.visibilityState === "hidden") return;
      frame = requestAnimationFrame(paint);
    };

    const onVisibility = (entries) => {
      const entry = entries[0];
      const nextVisible = !!entry && entry.isIntersecting;

      if (nextVisible && !visible) {
        if (!hasEntered) {
          hasEntered = true;
          entranceStartedAt = performance.now();
        } else if (entranceElapsed < entranceDuration()) {
          entranceStartedAt = performance.now();
        }
      } else if (!nextVisible && visible) {
        if (entranceStartedAt) {
          entranceElapsed += performance.now() - entranceStartedAt;
          entranceStartedAt = 0;
        }
      }

      visible = nextVisible;
      if (visible) {
        schedule();
      } else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver(onVisibility, { root: null, rootMargin: "12% 0px 12% 0px", threshold: 0 })
      : null;
    if (observer) {
      observer.observe(block);
    } else {
      visible = true;
      hasEntered = true;
      entranceStartedAt = performance.now();
    }

    const onResize = () => {
      mobile = mobileQuery.matches;
      schedule();
    };
    const onScroll = () => {
      // Avoid keeping any animation loop alive outside the Nova section.
      if (visible) schedule();
    };
    const onPageSwap = () => destroy();

    const destroy = () => {
      if (destroyed) return;
      destroyed = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      observer?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      document.removeEventListener("visibilitychange", onDocumentVisibility);
      window.removeEventListener("sp:before-page-swap", onPageSwap);
      
      if (stage.parentElement !== block) block.appendChild(stage);
      stage.classList.remove("is-scroll-driven");
      stage.removeAttribute("data-motion-initialized");
      stickers.forEach((sticker) => {
        sticker.style.removeProperty("--sticker-x");
        sticker.style.removeProperty("--sticker-y");
        sticker.style.removeProperty("--sticker-rotation");
        sticker.style.removeProperty("--sticker-scale");
        sticker.style.removeProperty("--sticker-opacity");
        sticker.classList.remove("is-scroll-wiggling", "is-interacting");
      });
    };

    const onDocumentVisibility = () => {
      if (document.visibilityState === "hidden" && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        schedule();
      }
    };

    stickers.forEach((sticker) => {
      sticker.addEventListener("animationend", (event) => {
        if (event.animationName === "novaScrollWiggle") sticker.classList.remove("is-scroll-wiggling");
      });
      sticker.addEventListener("pointerdown", () => {
        sticker.classList.add("is-interacting");
      }, { passive: true });
      const release = () => sticker.classList.remove("is-interacting");
      sticker.addEventListener("pointerup", release, { passive: true });
      sticker.addEventListener("pointercancel", release, { passive: true });
      sticker.addEventListener("pointerleave", release, { passive: true });
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });
    document.addEventListener("visibilitychange", onDocumentVisibility);
    window.addEventListener("sp:before-page-swap", onPageSwap);

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(schedule);
      resizeObserver.observe(block);
      resizeObserver.observe(stage);
      Object.values(targets).forEach((target) => target && resizeObserver.observe(target));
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
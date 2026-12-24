(() => {
  "use strict";

  const ROOT_SELECTOR = ".nova-block";
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (start, end, amount) => start + (end - start) * amount;
  const easeOutQuint = (value) => 1 - Math.pow(1 - value, 5);
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Each sticker gets a distinct route, but all routes terminate at a live DOM anchor.
  const MOTION = {
    wife:     { startX: 1.18, startY: -.22, c1x: .98, c1y: -.08, c2x: .72, c2y: -.30, loops: 1.12, orbitX: .12, orbitY: .075, direction: 1, rotation: 28, phase: .35 },
    gemini:   { startX: 1.22, startY: .25,  c1x: .88, c1y: .52,  c2x: -.45,c2y: -.25, loops: 1.55, orbitX: .17, orbitY: .11, direction: -1,rotation: -26,phase: 1.65 },
    "web-card": { startX: 1.16,startY: .72,  c1x: .82, c1y: .30,  c2x: .72, c2y: .38,  loops: 1.25, orbitX: .13, orbitY: .08, direction: 1, rotation: 30, phase: 3.2 },
    explore:  { startX: 1.20, startY: 1.08, c1x: .88, c1y: 1.18, c2x: .46, c2y: .70,  loops: 1.15, orbitX: .10, orbitY: .07, direction: -1,rotation: -30,phase: 4.75 }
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
      if (x + size * .5 > stageRect.width - 10) {
        x = rect.left - size * .46;
        if (x - size * .5 < 10) {
          x = rect.right - size * .12;
          y = rect.bottom + size * .52;
        }
      }
    } else if (key === "web-card") {
      x = rect.right + size * .38;
      y = rect.top + Math.min(rect.height * .25, size * .56);
      if (x + size * .5 > stageRect.width - 10) {
        x = rect.right - size * .22;
        y = rect.top - size * .18;
      }
    } else {
      x = rect.right + size * .38;
      y = rect.top + rect.height * .5;
      if (x + size * .5 > stageRect.width - 10) x = rect.left - size * .38;
    }

    return {
      x: clamp(x, size * .5 + 8, stageRect.width - size * .5 - 8),
      y: clamp(y, size * .5 + 8, stageRect.height - size * .5 - 8),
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
    let destroyed = false;
    let lastScrollY = window.scrollY || 0;
    let resizeObserver = null;
    const mobileQuery = window.matchMedia("(max-width: 900px)");
    let mobile = mobileQuery.matches;
    const startTime = performance.now();
    const entranceDuration = mobile ? 1550 : 1750;

    const paint = (now = performance.now()) => {
      frame = 0;
      if (destroyed || !visible || document.visibilityState === "hidden") return;

      const stageRect = stage.getBoundingClientRect();
      const blockRect = block.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;
      const viewportWidth = window.innerWidth || 1;

      // Reveal only while the section is in/near view. Once entered, stickers settle
      // at their own anchors and remain constrained to this section's coordinate system.
      const intersection = clamp(
        (viewportHeight * .94 - blockRect.top) /
        Math.max(1, viewportHeight * .94 + blockRect.height * .22),
        0, 1
      );
      const entrance = hasEntered ? 1 : easeOutQuint(clamp((now - startTime) / entranceDuration, 0, 1));
      if (intersection > .015) hasEntered = true;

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
        const eased = easeOutQuint(progress);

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
        const angle = eased * Math.PI * 2 * profile.loops * profile.direction + profile.phase;
        const x = lerp(path.x + Math.cos(angle) * width * profile.orbitX * fade, anchor.x, eased);
        const y = lerp(path.y + Math.sin(angle) * height * profile.orbitY * fade, anchor.y, eased);
        const rotation = lerp(profile.rotation + Math.sin(angle) * 13 * fade, 0, eased);
        const scale = lerp(.72 + Math.sin(angle + profile.phase) * .045 * fade, 1, eased);
        const opacity = prefersReducedMotion.matches ? 1 : clamp(progress * 4.2, 0, 1);

        sticker.style.setProperty("--sticker-x", x.toFixed(2) + "px");
        sticker.style.setProperty("--sticker-y", y.toFixed(2) + "px");
        sticker.style.setProperty("--sticker-rotation", rotation.toFixed(2) + "deg");
        sticker.style.setProperty("--sticker-scale", scale.toFixed(3));
        sticker.style.setProperty("--sticker-opacity", opacity.toFixed(3));

        if (hasEntered && Math.abs(scrollDelta) > 3 && intersection > .05) {
          sticker.classList.add("is-scroll-wiggling");
        }
      });
    };

    const schedule = () => {
      if (frame || destroyed || !visible || document.visibilityState === "hidden") return;
      frame = requestAnimationFrame(paint);
    };

    const onVisibility = (entries) => {
      const entry = entries[0];
      visible = !!entry && entry.isIntersecting;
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
    if (observer) observer.observe(block);
    else visible = true;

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
      document.removeEventListener("sp:before-page-swap", onPageSwap);
      document.removeEventListener("sp:after-page-swap", boot);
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
    document.addEventListener("sp:before-page-swap", onPageSwap);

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
    // A fresh initial paint handles direct loads that start with the section already visible.
    requestAnimationFrame(() => {
      if (!observer) schedule();
      else if (block.getBoundingClientRect().top < window.innerHeight) {
        visible = true;
        schedule();
      }
    });
  };

  const boot = () => {
    document.querySelectorAll(ROOT_SELECTOR).forEach(initBlock);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  document.addEventListener("sp:after-page-swap", boot);
  document.addEventListener("sp:before-page-swap", () => {
    document.querySelectorAll(".nova-sticker-stage").forEach((stage) => {
      const owner = stage._novaOwner;
      if (owner && owner.isConnected) {
        // Per-block teardown is handled by its own swap listener.
        return;
      }
      stage.remove();
    });
  });
})();
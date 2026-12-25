/*
 * SHAWNPITA — floating liquid-glass bubbles
 *
 * These are transparent decorative drawings only. The canvas never samples
 * or modifies the hero image, so the underlying photo and its crop remain
 * exactly as authored in the page styles.
 */
(() => {
  "use strict";

  const hero = document.querySelector(".hero");
  if (!hero) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const waveBodyColor = getComputedStyle(document.body).backgroundColor || "#fff";
  const spill = 112; // Maximum visible bubble canvas extension below the hero.
  const bubbles = [
    { x: 0.575, y: 0.555, radius: 43, dx: 40, dy: 34, phase: 0.3, speed: 0.34, spill: 0 },
    { x: 0.485, y: 0.905, radius: 32, dx: 45, dy: 28, phase: 2.2, speed: 0.27, spill: 78 },
    { x: 0.615, y: 0.405, radius: 29, dx: 34, dy: 31, phase: 4.1, speed: 0.31, spill: 0 },
    { x: 0.105, y: 0.765, radius: 48, dx: 28, dy: 43, phase: 1.4, speed: 0.24, spill: 0 },
    { x: 0.675, y: 0.825, radius: 66, dx: 48, dy: 31, phase: 3.1, speed: 0.22, spill: 58 },
    { x: 0.255, y: 0.925, radius: 35, dx: 42, dy: 28, phase: 5.2, speed: 0.29, spill: 82 },
    { x: 0.855, y: 0.305, radius: 26, dx: 27, dy: 25, phase: 2.8, speed: 0.36, spill: 0 },
    { x: 0.905, y: 0.685, radius: 38, dx: 33, dy: 36, phase: 0.9, speed: 0.26, spill: 0 }
  ];

  // Keep the wave and overflow bubbles on separate layers. The wave stays
  // behind the next section; only glass bubbles are allowed to float over it.
  const waveCanvas = document.createElement("canvas");
  waveCanvas.className = "hero-wave-canvas";
  waveCanvas.setAttribute("aria-hidden", "true");
  waveCanvas.setAttribute("role", "presentation");

  const bubbleCanvas = document.createElement("canvas");
  bubbleCanvas.className = "hero-bubble-canvas";
  bubbleCanvas.setAttribute("aria-hidden", "true");
  bubbleCanvas.setAttribute("role", "presentation");

  const heroContent = hero.querySelector(".hero-content");
  hero.insertBefore(waveCanvas, heroContent || null);
  hero.insertBefore(bubbleCanvas, heroContent || null);

  const waveCtx = waveCanvas.getContext("2d", { alpha: true, desynchronized: true });
  const bubbleCtx = bubbleCanvas.getContext("2d", { alpha: true, desynchronized: true });
  let ctx = waveCtx;
  if (!waveCtx || !bubbleCtx) {
    hero.classList.add("hero-bubble-fallback");
    waveCanvas.remove();
    bubbleCanvas.remove();
    return;
  }

  // Reuse the hero's layered canvas wave at the top of the signature photo.
  // The fill stays inside the signature zone; it never covers footer content.
  const signature = document.querySelector("body#top[data-page='home'] .sp-footer-signature");
  let signatureWaveCanvas = null;
  let signatureWaveCtx = null;
  let signatureWaveWidth = 0;
  let signatureWaveHeight = 0;

  if (signature) {
    signatureWaveCanvas = document.createElement("canvas");
    signatureWaveCanvas.className = "sp-footer-wave-canvas";
    signatureWaveCanvas.setAttribute("aria-hidden", "true");
    signatureWaveCanvas.setAttribute("role", "presentation");
    signature.insertBefore(signatureWaveCanvas, signature.firstChild);
    signatureWaveCtx = signatureWaveCanvas.getContext("2d", { alpha: true, desynchronized: true });
    if (!signatureWaveCtx) {
      signatureWaveCanvas.remove();
      signatureWaveCanvas = null;
    }
  }

  // Three quiet SVG ribbons move right while the primary canvas wave moves left.
  const flowSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  flowSvg.classList.add("hero-flow-waves");
  flowSvg.setAttribute("viewBox", "0 0 2880 128");
  flowSvg.setAttribute("preserveAspectRatio", "none");
  flowSvg.setAttribute("aria-hidden", "true");
  flowSvg.setAttribute("focusable", "false");
  flowSvg.innerHTML = `
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-1440 30 C-1260 30 -1260 8 -1080 8 C-900 8 -900 48 -720 48 C-540 48 -540 20 -360 20 C-180 20 -180 30 0 30 C180 30 180 8 360 8 C540 8 540 48 720 48 C900 48 900 20 1080 20 C1260 20 1260 30 1440 30 C1620 30 1620 8 1800 8 C1980 8 1980 48 2160 48 C2340 48 2340 20 2520 20 C2700 20 2700 30 2880 30 C3060 30 3060 8 3240 8 C3420 8 3420 48 3600 48 C3780 48 3780 20 3960 20 C4140 20 4140 30 4320 30"
        stroke="#a3b98d" stroke-width="1.5" opacity="0.28"/>
      <path d="M-1440 60 C-1260 60 -1260 43 -1080 43 C-900 43 -900 77 -720 77 C-540 77 -540 52 -360 52 C-180 52 -180 60 0 60 C180 60 180 43 360 43 C540 43 540 77 720 77 C900 77 900 52 1080 52 C1260 52 1260 60 1440 60 C1620 60 1620 43 1800 43 C1980 43 1980 77 2160 77 C2340 77 2340 52 2520 52 C2700 52 2700 60 2880 60 C3060 60 3060 43 3240 43 C3420 43 3420 77 3600 77 C3780 77 3780 52 3960 52 C4140 52 4140 60 4320 60"
        stroke="#bac7aa" stroke-width="1.15" opacity="0.21"/>
      <path d="M-1440 91 C-1260 91 -1260 76 -1080 76 C-900 76 -900 105 -720 105 C-540 105 -540 84 -360 84 C-180 84 -180 91 0 91 C180 91 180 76 360 76 C540 76 540 105 720 105 C900 105 900 84 1080 84 C1260 84 1260 91 1440 91 C1620 91 1620 76 1800 76 C1980 76 1980 105 2160 105 C2340 105 2340 84 2520 84 C2700 84 2700 91 2880 91 C3060 91 3060 76 3240 76 C3420 76 3420 105 3600 105 C3780 105 3780 84 3960 84 C4140 84 4140 91 4320 91"
        stroke="#90a37f" stroke-width="0.9" opacity="0.14"/>
    </g>
  `;
  hero.insertBefore(flowSvg, bubbleCanvas);

  let width = 0;
  let height = 0;
  let dpr = 1;
  let frameId = 0;
  let lastFrame = 0;
  let lastPulse = -10000;
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let isVisible = true;
  let heroIsVisible = true;
  let signatureIsVisible = false;
  const startedAt = performance.now();

  function resizeCanvas() {
    const rect = hero.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, hero.offsetHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 1.6);

    [waveCanvas, bubbleCanvas].forEach((layer) => {
      layer.style.width = "100%";
      layer.style.height = (height + spill) + "px";
      layer.width = Math.round(width * dpr);
      layer.height = Math.round((height + spill) * dpr);
    });
    waveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bubbleCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (signatureWaveCanvas && signatureWaveCtx && signature) {
      const signatureRect = signature.getBoundingClientRect();
      signatureWaveWidth = Math.max(1, signatureRect.width);
      // Use the untransformed canvas height; CSS compresses the full wave band
      // into the seam while retaining the reference's original path amplitudes.
      signatureWaveHeight = Math.max(1, signatureWaveCanvas.offsetHeight || 280);
      const signatureDpr = Math.min(window.devicePixelRatio || 1, 1.6);
      signatureWaveCanvas.width = Math.round(signatureWaveWidth * signatureDpr);
      signatureWaveCanvas.height = Math.round(signatureWaveHeight * signatureDpr);
      signatureWaveCtx.setTransform(signatureDpr, 0, 0, signatureDpr, 0, 0);
    }

    draw(performance.now(), true);
  }

  function strokeArc(x, y, radius, start, end, gradient, lineWidth) {
    ctx.beginPath();
    ctx.arc(x, y, radius, start, end);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  function drawGlassBubble(bubble, x, y, radius, time, pulse) {
    const r = radius * (1 + pulse * 0.035);
    const alpha = 0.82 + Math.sin(time * 0.55 + bubble.phase) * 0.045;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Very soft ambient halo, with no blur applied to the background image.
    ctx.shadowColor = "rgba(112, 237, 174, 0.18)";
    ctx.shadowBlur = r * 0.34;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.985, 0, Math.PI * 2);
    const body = ctx.createRadialGradient(
      x - r * 0.36, y - r * 0.42, r * 0.035,
      x + r * 0.05, y + r * 0.04, r * 1.02
    );
    body.addColorStop(0, "rgba(255,255,255,0.145)");
    body.addColorStop(0.23, "rgba(211,255,232,0.070)");
    body.addColorStop(0.56, "rgba(116,221,170,0.035)");
    body.addColorStop(0.83, "rgba(71,157,124,0.028)");
    body.addColorStop(1, "rgba(6,38,29,0.105)");
    ctx.fillStyle = body;
    ctx.fill();

    // Fine pearlescent perimeter.
    ctx.shadowBlur = 0;
    const rim = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    rim.addColorStop(0, "rgba(255,255,255,0.76)");
    rim.addColorStop(0.18, "rgba(170,245,224,0.62)");
    rim.addColorStop(0.38, "rgba(141,199,255,0.36)");
    rim.addColorStop(0.58, "rgba(224,190,255,0.28)");
    rim.addColorStop(0.78, "rgba(136,249,190,0.47)");
    rim.addColorStop(1, "rgba(255,255,255,0.61)");
    ctx.beginPath();
    ctx.arc(x, y, r * 0.965, 0, Math.PI * 2);
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(1, r * 0.026);
    ctx.stroke();

    // Inner glass edge creates the spherical lens impression.
    ctx.beginPath();
    ctx.arc(x, y, r * 0.91, 0.08, Math.PI * 1.94);
    ctx.strokeStyle = "rgba(234,255,244,0.22)";
    ctx.lineWidth = Math.max(0.7, r * 0.012);
    ctx.stroke();

    // Upper-left softbox reflection.
    ctx.save();
    ctx.translate(x - r * 0.29, y - r * 0.49);
    ctx.rotate(-0.53);
    const shine = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.53);
    shine.addColorStop(0, "rgba(255,255,255,0.74)");
    shine.addColorStop(0.24, "rgba(255,255,255,0.30)");
    shine.addColorStop(0.68, "rgba(227,255,242,0.045)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.39, r * 0.145, 0, 0, Math.PI * 2);
    ctx.fillStyle = shine;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(-r * 0.04, -r * 0.015, r * 0.20, r * 0.042, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.fill();
    ctx.restore();

    // Subtle lower-right reflected crescent with a cool-to-green tint.
    const lower = ctx.createLinearGradient(x + r * 0.15, y + r * 0.18, x + r, y + r);
    lower.addColorStop(0, "rgba(124,232,203,0)");
    lower.addColorStop(0.52, "rgba(127,220,195,0.22)");
    lower.addColorStop(1, "rgba(222,255,241,0.60)");
    strokeArc(x, y, r * 0.84, 0.28, 1.20, lower, Math.max(1.1, r * 0.035));

    // A second fine spectral arc keeps the highlights glassy rather than neon.
    const spectral = ctx.createLinearGradient(x - r, y + r * 0.6, x + r, y - r * 0.6);
    spectral.addColorStop(0, "rgba(126,220,255,0)");
    spectral.addColorStop(0.34, "rgba(157,230,255,0.28)");
    spectral.addColorStop(0.62, "rgba(227,188,255,0.24)");
    spectral.addColorStop(1, "rgba(255,255,255,0)");
    strokeArc(x, y, r * 0.965, 3.48, 4.82, spectral, Math.max(0.8, r * 0.016));

    // Small caustic glint, offset so each orb catches light differently.
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.translate(x + r * 0.40, y - r * 0.23);
    ctx.rotate(0.52);
    const glint = ctx.createLinearGradient(-r * 0.15, 0, r * 0.15, 0);
    glint.addColorStop(0, "rgba(255,255,255,0)");
    glint.addColorStop(0.5, "rgba(255,255,255,0.38)");
    glint.addColorStop(1, "rgba(255,255,255,0)");
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.16, Math.max(1, r * 0.025), 0, 0, Math.PI * 2);
    ctx.fillStyle = glint;
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // Draw the hero-to-page transition on the existing canvas. Only this
  // wave uses the slower .24 speed; the glass bubbles keep their own timing.
  function drawHeroWave(time) {
    const lineCount = 13;
    const waveSpeed = 0.24;
    // Anchor the transition to the hero itself, never to the next section.
    const topY = height - 56;
    const sampleStep = Math.max(8, Math.min(16, width / 90));

    const waveY = (x, index) => {
      const progress = width > 0 ? x / width : 0;
      const phase = index * 0.24;
      const drift = time * waveSpeed;
      const amplitude = 11 + index * 0.12;

      return topY + index * 4.55
        + Math.sin(progress * Math.PI * 3.6 + drift + phase) * amplitude
        + Math.sin(progress * Math.PI * 7.2 - drift * 0.62 + phase * 1.35) * 3.1;
    };

    ctx.save();

    // Restore the original wave fill depth; the separate wave canvas sits
    // below the following section, so this cannot cover its content.
    ctx.beginPath();
    ctx.moveTo(0, waveY(0, 0));
    for (let x = sampleStep; x < width; x += sampleStep) {
      ctx.lineTo(x, waveY(x, 0));
    }
    ctx.lineTo(width, waveY(width, 0));
    ctx.lineTo(width, height + spill);
    ctx.lineTo(0, height + spill);
    ctx.closePath();
    ctx.fillStyle = waveBodyColor;
    ctx.fill();

    // Fine, layered contours echo the reference without making the edge busy.
    for (let index = 0; index < lineCount; index += 1) {
      ctx.beginPath();
      ctx.moveTo(0, waveY(0, index));
      for (let x = sampleStep; x < width; x += sampleStep) {
        ctx.lineTo(x, waveY(x, index));
      }
      ctx.lineTo(width, waveY(width, index));
      ctx.strokeStyle = index === 0
        ? "rgba(240, 239, 232, 0.34)"
        : (index % 3 === 0
          ? "rgba(197, 223, 139, 0.13)"
          : "rgba(240, 239, 232, 0.085)");
      ctx.lineWidth = index === 0 ? 1.35 : 0.8;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawSignatureWave(time) {
    if (!signatureWaveCtx || !signatureWaveWidth || !signatureWaveHeight) return;

    const signatureCtx = signatureWaveCtx;
    const waveWidth = signatureWaveWidth;
    const waveHeight = signatureWaveHeight;
    const pathCounts = 13;
    const pathPoints = 15;
    const strokeWidth = 2;
    const strokeColor = "#7aa4c3";
    const speed = 1.6;
    const offset = 7;
    const delay = 0.9;
    const frequency = [0, -30, 50, -50, -35, 35, 0, -30, 50, -50, -35, 35, -30, 50, -50];
    const horizon = waveHeight / 2;
    const samplePoints = [];

    // Match the reference's staggered point motion: every point has its own
    // phase, while each of the 13 paths receives the same 7px layer offset.
    for (let pathIndex = 0; pathIndex < pathCounts; pathIndex += 1) {
      const points = [];
      for (let pointIndex = 0; pointIndex < pathPoints; pointIndex += 1) {
        const value = (pointIndex % 2) ? -1 : 1;
        const x = -10 + ((waveWidth + 20) / (pathPoints - 1)) * pointIndex;
        const y = horizon + Math.sin((time + pointIndex * delay) * speed)
          * (frequency[pointIndex] * value + pathIndex * offset * value);
        points.push({ x, y });
      }
      samplePoints.push(points);
    }

    // Paper.js smooth paths translated to cubic canvas curves.
    const traceSmoothPath = (points, startNewPath = true) => {
      if (!points.length) return;
      if (startNewPath) signatureCtx.moveTo(points[0].x, points[0].y);
      for (let index = 0; index < points.length - 1; index += 1) {
        const previous = points[Math.max(0, index - 1)];
        const current = points[index];
        const next = points[index + 1];
        const following = points[Math.min(points.length - 1, index + 2)];
        const controlOneX = current.x + (next.x - previous.x) / 6;
        const controlOneY = current.y + (next.y - previous.y) / 6;
        const controlTwoX = next.x - (following.x - current.x) / 6;
        const controlTwoY = next.y - (following.y - current.y) / 6;
        signatureCtx.bezierCurveTo(
          controlOneX, controlOneY,
          controlTwoX, controlTwoY,
          next.x, next.y
        );
      }
    };

    signatureCtx.clearRect(0, 0, waveWidth, waveHeight);
    signatureCtx.save();
    signatureCtx.lineCap = "round";
    signatureCtx.lineJoin = "round";

    // Footer green follows the first smooth contour; the signature photo
    // remains visible immediately below its moving edge.
    signatureCtx.beginPath();
    signatureCtx.moveTo(0, 0);
    signatureCtx.lineTo(waveWidth, 0);
    const firstContour = samplePoints[0].slice().reverse();
    signatureCtx.lineTo(firstContour[0].x, firstContour[0].y);
    traceSmoothPath(firstContour, false);
    signatureCtx.closePath();
    signatureCtx.fillStyle = "#121a13";
    signatureCtx.fill();

    // Thirteen individually moving contours reproduce the supplied motion.
    for (let index = 0; index < pathCounts; index += 1) {
      signatureCtx.beginPath();
      traceSmoothPath(samplePoints[index]);
      signatureCtx.strokeStyle = index === 0
        ? "rgba(240, 239, 232, 0.34)"
        : (index % 3 === 0
          ? "rgba(197, 223, 139, 0.22)"
          : "rgba(240, 239, 232, 0.13)");
      signatureCtx.lineWidth = index === 0 ? strokeWidth : 0.85;
      signatureCtx.stroke();
    }

    signatureCtx.restore();
  }

  function draw(now, immediate = false) {
    if (!width || !height) return;
    const time = (now - startedAt) / 1000;
    const pulse = Math.max(0, 1 - (now - lastPulse) / 680);

    // Each visual gets its own transparent layer and stacking order.
    waveCtx.clearRect(0, 0, width, height + spill);
    bubbleCtx.clearRect(0, 0, width, height + spill);
    ctx = waveCtx;
    drawHeroWave(time);
    drawSignatureWave(time);

    pointerX += (pointerTargetX - pointerX) * 0.045;
    pointerY += (pointerTargetY - pointerY) * 0.045;

    ctx = bubbleCtx;
    bubbles.forEach((bubble) => {
      const phaseTime = time * bubble.speed + bubble.phase;
      const floatX = Math.sin(phaseTime) * bubble.dx +
                     Math.cos(phaseTime * 0.58 + bubble.phase) * bubble.dx * 0.24;
      const floatY = Math.sin(phaseTime * 0.83) * bubble.dy +
                     Math.cos(phaseTime * 0.43 + bubble.phase) * bubble.dy * 0.22;
      const lowerDrift = bubble.spill
        ? Math.max(0, Math.sin(time * 0.16 + bubble.phase)) * bubble.spill
        : 0;

      const x = bubble.x * width + floatX + pointerX * 13;
      const y = bubble.y * height + floatY + lowerDrift + pointerY * 10;
      drawGlassBubble(bubble, x, y, bubble.radius, time, pulse);
    });
    ctx = waveCtx;

    if (!immediate && !reducedMotion && !document.hidden && isVisible) {
      frameId = window.requestAnimationFrame(draw);
    }
  }

  function start() {
    if (frameId || reducedMotion || document.hidden || !isVisible) return;
    frameId = window.requestAnimationFrame((now) => {
      frameId = 0;
      draw(now);
    });
  }

  function stop() {
    if (frameId) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    }
  }

  hero.addEventListener("pointermove", (event) => {
    const rect = hero.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerTargetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerTargetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  }, { passive: true });

  hero.addEventListener("pointerleave", () => {
    pointerTargetX = 0;
    pointerTargetY = 0;
  }, { passive: true });

  hero.addEventListener("pointerdown", () => {
    lastPulse = performance.now();
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === hero) heroIsVisible = entry.isIntersecting;
        if (signature && entry.target === signature) signatureIsVisible = entry.isIntersecting;
      });
      isVisible = heroIsVisible || signatureIsVisible;
      if (isVisible) start();
      else stop();
    }, { rootMargin: "140px 0px" });
    observer.observe(hero);
    if (signature) observer.observe(signature);
  }

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(hero);
  } else {
    window.addEventListener("resize", resizeCanvas, { passive: true });
  }

  try {
    resizeCanvas();
    hero.classList.remove("hero-bubble-fallback");
    hero.classList.add("hero-bubble-canvas-ready");
    if (!reducedMotion) start();
  } catch (error) {
    stop();
    waveCanvas.remove();
    bubbleCanvas.remove();
    flowSvg.remove();
    hero.classList.add("hero-bubble-fallback");
    console.warn("[shawnpita] Floating glass bubbles fell back to CSS:", error);
  }
})();

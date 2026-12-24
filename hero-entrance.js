/*
 * SHAWNPITA — polished hero-image entrance
 *
 * The native image remains the source of truth. This temporary WebGL layer
 * samples its current rendered bounds every frame, so the blur resolves into
 * the exact crop and parallax position of the image underneath it.
 */
(() => {
  "use strict";

  const hero = document.querySelector('body#top[data-page="home"] .hero');
  const media = hero?.querySelector(".hero-media-clip");
  const image = media?.querySelector(".hero-image");

  if (!hero || !media || !(image instanceof HTMLImageElement)) return;
  if (media.dataset.heroEntranceInitialized === "true") return;
  media.dataset.heroEntranceInitialized = "true";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;

  const DURATION = 2350;
  const HANDOFF_DURATION = 820;
  const SAMPLE_COUNT = 9;

  let canvas = null;
  let gl = null;
  let program = null;
  let texture = null;
  let buffer = null;
  let frameId = 0;
  let handoffTimer = 0;
  let started = false;
  let completed = false;
  let disposed = false;
  let resizeObserver = null;
  let fallbackResizeHandler = null;

  function waitForIntro() {
    const overlay = document.getElementById("intro-overlay");
    if (!overlay) return Promise.resolve();

    return new Promise((resolve) => {
      let settled = false;
      let fallbackTimer = 0;
      const finish = () => {
        if (settled) return;
        settled = true;
        observer.disconnect();
        window.clearTimeout(fallbackTimer);
        resolve();
      };

      const observer = new MutationObserver(() => {
        if (!document.getElementById("intro-overlay")) finish();
      });
      observer.observe(document.body, { childList: true, subtree: true });
      fallbackTimer = window.setTimeout(finish, 6500);

      if (!document.getElementById("intro-overlay")) finish();
    });
  }

  function waitForImage() {
    if (image.complete && image.naturalWidth > 0) return Promise.resolve(true);

    return new Promise((resolve) => {
      let settled = false;
      let timer = 0;
      const finish = (ready) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        image.removeEventListener("load", onLoad);
        image.removeEventListener("error", onError);
        resolve(ready);
      };
      const onLoad = () => finish(image.naturalWidth > 0);
      const onError = () => finish(false);

      timer = window.setTimeout(() => finish(false), 8000);
      image.addEventListener("load", onLoad, { once: true });
      image.addEventListener("error", onError, { once: true });
    });
  }

  function compileShader(context, type, source) {
    const shader = context.createShader(type);
    if (!shader) throw new Error("WebGL could not allocate a shader.");

    context.shaderSource(shader, source);
    context.compileShader(shader);

    if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
      const message = context.getShaderInfoLog(shader) || "Shader compilation failed.";
      context.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  }

  function createProgram(context) {
    const vertexSource = `
      attribute vec2 aPosition;
      varying vec2 vUv;

      void main() {
        vUv = aPosition * 0.5 + 0.5;
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `;

    const fragmentSource = `
      precision mediump float;

      uniform sampler2D uImage;
      uniform vec4 uImageRect;
      uniform vec2 uCenter;
      uniform vec2 uCoverScale;
      uniform float uPull;
      varying vec2 vUv;

      void main() {
        // Derive texture coordinates from the live DOM image rectangle.
        // This includes its 110% crop, CSS scale and current parallax offset.
        vec2 localUv = (vUv - uImageRect.xy) / max(uImageRect.zw, vec2(0.0001));
        vec2 sourceUv = (localUv - 0.5) * uCoverScale + 0.5;

        vec2 fromFocus = sourceUv - uCenter;
        vec2 zoomUv = uCenter + fromFocus * (1.0 + 0.055 * uPull);

        vec4 accumulated = vec4(0.0);
        float weightTotal = 0.0;

        // Nine weighted samples create a radial zoom blur that contracts
        // smoothly into the exact unfiltered photograph as uPull reaches zero.
        for (int i = 0; i < ${SAMPLE_COUNT}; i++) {
          float position = float(i) / float(${SAMPLE_COUNT - 1});
          float centered = position - 0.5;
          float weight = 1.0 - abs(centered) * 0.78;
          vec2 sampleUv = mix(zoomUv, uCenter, position * uPull * 0.34);
          accumulated += texture2D(uImage, sampleUv) * weight;
          weightTotal += weight;
        }

        vec3 color = accumulated.rgb / max(weightTotal, 0.0001);

        float radius = length(vUv - uCenter);
        float focus = 1.0 - smoothstep(0.12, 0.82, radius);
        float vignette = mix(0.86, 1.0, focus);
        color *= mix(1.0, vignette, uPull * 0.34);

        gl_FragColor = vec4(color, 1.0);
      }
    `;

    const vertex = compileShader(context, context.VERTEX_SHADER, vertexSource);
    const fragment = compileShader(context, context.FRAGMENT_SHADER, fragmentSource);
    const linkedProgram = context.createProgram();
    if (!linkedProgram) {
      context.deleteShader(vertex);
      context.deleteShader(fragment);
      throw new Error("WebGL could not allocate a program.");
    }

    context.attachShader(linkedProgram, vertex);
    context.attachShader(linkedProgram, fragment);
    context.linkProgram(linkedProgram);
    context.deleteShader(vertex);
    context.deleteShader(fragment);

    if (!context.getProgramParameter(linkedProgram, context.LINK_STATUS)) {
      const message = context.getProgramInfoLog(linkedProgram) || "Shader linking failed.";
      context.deleteProgram(linkedProgram);
      throw new Error(message);
    }
    return linkedProgram;
  }

  function updateImageMapping(uniforms) {
    const mediaRect = media.getBoundingClientRect();
    const imageRect = image.getBoundingClientRect();
    const mediaWidth = Math.max(1, mediaRect.width);
    const mediaHeight = Math.max(1, mediaRect.height);
    const imageWidth = Math.max(1, imageRect.width);
    const imageHeight = Math.max(1, imageRect.height);

    // WebGL UV origin is bottom-left; DOM rectangles use top-left.
    const left = (imageRect.left - mediaRect.left) / mediaWidth;
    const bottom = (mediaRect.bottom - imageRect.bottom) / mediaHeight;
    const width = imageWidth / mediaWidth;
    const height = imageHeight / mediaHeight;

    gl.uniform4f(uniforms.imageRect, left, bottom, width, height);

    const imageAspect = image.naturalWidth / Math.max(1, image.naturalHeight);
    const boxAspect = imageWidth / imageHeight;
    let coverX = 1;
    let coverY = 1;

    if (imageAspect > boxAspect) coverX = boxAspect / imageAspect;
    else coverY = imageAspect / boxAspect;

    gl.uniform2f(uniforms.coverScale, coverX, coverY);
  }

  function resize(uniforms) {
    const bounds = media.getBoundingClientRect();
    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      window.innerWidth <= 720 ? 1.0 : 1.25
    );
    const width = Math.max(1, Math.round(bounds.width * pixelRatio));
    const height = Math.max(1, Math.round(bounds.height * pixelRatio));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniforms.resolution, width, height);
    }
    updateImageMapping(uniforms);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;

    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    if (handoffTimer) window.clearTimeout(handoffTimer);
    resizeObserver?.disconnect();
    if (fallbackResizeHandler) window.removeEventListener("resize", fallbackResizeHandler);

    if (gl && !gl.isContextLost()) {
      if (texture) gl.deleteTexture(texture);
      if (buffer) gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
    }
    canvas?.remove();
    hero.classList.remove("hero-entrance-running", "hero-entrance-handoff");
  }

  async function prepareAndPlay() {
    if (started || completed || !hero.isConnected || document.visibilityState !== "visible") return;
    started = true;

    const imageReady = await waitForImage();
    if (!imageReady || !hero.isConnected) return;

    canvas = document.createElement("canvas");
    canvas.className = "hero-entrance-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.setAttribute("role", "presentation");

    gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      premultipliedAlpha: false
    }) || canvas.getContext("experimental-webgl");

    // Keep the normal image untouched when WebGL is unavailable.
    if (!gl) {
      canvas = null;
      completed = true;
      return;
    }

    try {
      program = createProgram(gl);
      texture = gl.createTexture();
      buffer = gl.createBuffer();
      if (!texture || !buffer) throw new Error("WebGL could not allocate image resources.");

      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW
      );

      const position = gl.getAttribLocation(program, "aPosition");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      const uniforms = {
        imageRect: gl.getUniformLocation(program, "uImageRect"),
        center: gl.getUniformLocation(program, "uCenter"),
        coverScale: gl.getUniformLocation(program, "uCoverScale"),
        pull: gl.getUniformLocation(program, "uPull"),
        image: gl.getUniformLocation(program, "uImage")
      };

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uniforms.image, 0);
      gl.uniform2f(uniforms.center, 0.5, 0.5);

      const play = async () => {
        if (!hero.isConnected || disposed || document.visibilityState !== "visible") {
          dispose();
          return;
        }

        // Prepare the first fully rendered frame before hiding the native image.
        resize(uniforms);
        gl.uniform1f(uniforms.pull, 1.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        if (gl.getError() !== gl.NO_ERROR) {
          throw new Error("WebGL could not render the first hero frame.");
        }

        media.appendChild(canvas);
        hero.classList.add("hero-entrance-running");

        if ("ResizeObserver" in window) {
          resizeObserver = new ResizeObserver(() => resize(uniforms));
          resizeObserver.observe(media);
        } else {
          fallbackResizeHandler = () => resize(uniforms);
          window.addEventListener("resize", fallbackResizeHandler, { passive: true });
        }

        const beganAt = performance.now();

        const render = (now) => {
          if (!hero.isConnected || gl.isContextLost() || document.visibilityState === "hidden") {
            dispose();
            completed = true;
            return;
          }

          resize(uniforms);

          const elapsed = Math.min(1, (now - beganAt) / DURATION);
          // Smoothstep gives a deliberate opening and a gentle, controlled finish.
          const eased = elapsed * elapsed * (3 - 2 * elapsed);
          const pull = 1 - eased;

          gl.uniform1f(uniforms.pull, pull);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

          if (elapsed >= 1) {
            // One extra exact frame ensures the shader and DOM image are aligned
            // before the native image is revealed underneath the canvas.
            gl.uniform1f(uniforms.pull, 0);
            resize(uniforms);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

            completed = true;
            hero.classList.add("hero-entrance-handoff");
            hero.classList.remove("hero-entrance-running");

            canvas.style.opacity = "0";
            handoffTimer = window.setTimeout(dispose, HANDOFF_DURATION + 80);
            return;
          }

          frameId = requestAnimationFrame(render);
        };

        frameId = requestAnimationFrame(render);
      };

      // Build and compile while the existing first-visit logo intro is showing.
      // This removes shader compilation from the visible handoff moment.
      await waitForIntro();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (!hero.isConnected || disposed) {
        dispose();
        return;
      }
      await play();
    } catch (error) {
      hero.classList.remove("hero-entrance-running", "hero-entrance-handoff");
      if (canvas?.isConnected) canvas.remove();
      if (gl && !gl.isContextLost()) {
        if (texture) gl.deleteTexture(texture);
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
      }
      completed = true;
      console.warn("[shawnpita] Hero image entrance fell back to the native image:", error);
    }
  }

  // Start preparation as soon as this early, deferred script executes.
  // The shader is ready before the logo intro clears; reloads have no wait.
  const beginWhenVisible = () => {
    if (document.visibilityState === "visible") {
      prepareAndPlay().catch((error) => {
        completed = true;
        console.warn("[shawnpita] Hero image entrance could not start:", error);
      });
      return;
    }

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      prepareAndPlay().catch((error) => {
        completed = true;
        console.warn("[shawnpita] Hero image entrance could not start:", error);
      });
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
  };

  beginWhenVisible();
})();

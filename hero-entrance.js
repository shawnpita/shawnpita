/*
 * SHAWNPITA — one-shot hero image entrance
 *
 * Uses the exact existing hero image as a WebGL texture. The image itself is
 * never changed: a short radial zoom-blur resolves over it, then the canvas
 * fades away and hands the view back to the normal responsive image/parallax.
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

  const DURATION = 1850;
  const IMAGE_OVERSCAN = 1.1385; // Existing 110% image sizing × 1.035 image scale.
  const SAMPLE_COUNT = 9;
  let activeCanvas = null;
  let activeGl = null;
  let activeFrame = 0;
  let finished = false;

  function waitForIntro() {
    const overlay = document.getElementById("intro-overlay");
    if (!overlay) return Promise.resolve();

    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        observer.disconnect();
        clearTimeout(fallbackTimer);
        resolve();
      };

      const observer = new MutationObserver(() => {
        if (!document.getElementById("intro-overlay")) finish();
      });
      observer.observe(document.body, { childList: true, subtree: true });

      // Safety release if a third-party intro animation fails to remove itself.
      const fallbackTimer = window.setTimeout(finish, 9000);
      if (!document.getElementById("intro-overlay")) finish();
    });
  }

  function waitForImage() {
    if (image.complete && image.naturalWidth > 0) {
      return typeof image.decode === "function"
        ? image.decode().catch(() => undefined).then(() => true)
        : Promise.resolve(true);
    }

    return new Promise((resolve) => {
      let settled = false;
      const finish = (ready) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        image.removeEventListener("load", onLoad);
        image.removeEventListener("error", onError);
        resolve(ready);
      };
      const onLoad = () => finish(image.naturalWidth > 0);
      const onError = () => finish(false);
      const timer = window.setTimeout(() => finish(false), 8000);
      image.addEventListener("load", onLoad, { once: true });
      image.addEventListener("error", onError, { once: true });
    });
  }

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("WebGL could not allocate a shader.");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader) || "Unknown shader compilation error.";
      gl.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  }

  function createProgram(gl) {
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
      uniform vec2 uResolution;
      uniform vec2 uImageSize;
      uniform vec2 uCenter;
      uniform float uPull;
      varying vec2 vUv;

      void main() {
        float viewportAspect = uResolution.x / max(uResolution.y, 1.0);
        float imageAspect = uImageSize.x / max(uImageSize.y, 1.0);

        // Match object-fit: cover, then preserve the original 110% hero crop.
        vec2 coverScale = vec2(1.0);
        if (imageAspect > viewportAspect) {
          coverScale.x = viewportAspect / imageAspect;
        } else {
          coverScale.y = imageAspect / viewportAspect;
        }

        vec2 uv = (vUv - 0.5) * coverScale + 0.5;
        uv = (uv - 0.5) * ${IMAGE_OVERSCAN.toFixed(4)} + 0.5;

        vec2 towardFocus = uCenter - uv;
        vec2 zoomUv = uCenter + (uv - uCenter) * (1.0 - 0.045 * uPull);

        // Nine weighted samples create the inward-moving optical pull.
        vec4 accumulated = vec4(0.0);
        float weightTotal = 0.0;

        for (int i = 0; i < ${SAMPLE_COUNT}; i++) {
          float samplePosition = float(i) / float(${SAMPLE_COUNT - 1});
          float centered = samplePosition - 0.5;
          float weight = 1.0 - abs(centered) * 0.72;
          vec2 sampleUv = zoomUv + towardFocus * samplePosition * uPull * 0.235;
          accumulated += texture2D(uImage, sampleUv) * weight;
          weightTotal += weight;
        }

        vec3 color = accumulated.rgb / max(weightTotal, 0.0001);

        // A restrained edge vignette gives the first instant a little depth.
        float distanceFromFocus = length(vUv - uCenter);
        float focus = 1.0 - smoothstep(0.12, 0.78, distanceFromFocus);
        float edgeShade = mix(0.78, 1.0, focus);
        color *= mix(1.0, edgeShade, uPull * 0.46);

        gl_FragColor = vec4(color, 1.0);
      }
    `;

    const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (!program) throw new Error("WebGL could not allocate a program.");

    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const message = gl.getProgramInfoLog(program) || "Unknown shader link error.";
      gl.deleteProgram(program);
      throw new Error(message);
    }
    return program;
  }

  function release(canvas, gl, program, texture, buffer) {
    if (gl && !gl.isContextLost()) {
      if (texture) gl.deleteTexture(texture);
      if (buffer) gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
    }
    if (canvas?.isConnected) canvas.remove();
    if (activeCanvas === canvas) activeCanvas = null;
    if (activeGl === gl) activeGl = null;
  }

  async function startEntrance() {
    if (!hero.isConnected || finished || document.visibilityState === "hidden") return;
    const imageReady = await waitForImage();
    if (!imageReady || !hero.isConnected || finished) return;

    await waitForIntro();
    if (!hero.isConnected || finished || document.visibilityState === "hidden") return;

    const canvas = document.createElement("canvas");
    canvas.className = "hero-entrance-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.setAttribute("role", "presentation");

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      premultipliedAlpha: false
    }) || canvas.getContext("experimental-webgl");

    // No WebGL? Leave the original image untouched rather than risk a blank hero.
    if (!gl) return;

    let program;
    let texture;
    let buffer;

    try {
      program = createProgram(gl);
      texture = gl.createTexture();
      buffer = gl.createBuffer();
      if (!texture || !buffer) throw new Error("WebGL could not allocate the hero texture.");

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

      const resolutionLocation = gl.getUniformLocation(program, "uResolution");
      const imageSizeLocation = gl.getUniformLocation(program, "uImageSize");
      const centerLocation = gl.getUniformLocation(program, "uCenter");
      const pullLocation = gl.getUniformLocation(program, "uPull");
      const imageLocation = gl.getUniformLocation(program, "uImage");

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(imageLocation, 0);
      gl.uniform2f(centerLocation, 0.51, 0.48);
      gl.uniform2f(imageSizeLocation, image.naturalWidth, image.naturalHeight);

      const resize = () => {
        const bounds = media.getBoundingClientRect();
        const pixelRatio = Math.min(
          window.devicePixelRatio || 1,
          window.innerWidth <= 720 ? 1.0 : 1.15
        );
        const width = Math.max(1, Math.round(bounds.width * pixelRatio));
        const height = Math.max(1, Math.round(bounds.height * pixelRatio));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
          gl.viewport(0, 0, width, height);
          gl.uniform2f(resolutionLocation, width, height);
        }
      };

      resize();
      media.appendChild(canvas);
      activeCanvas = canvas;
      activeGl = gl;

      // Draw the first blurred frame before hiding the native image.
      gl.uniform1f(pullLocation, 1.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      hero.classList.add("hero-entrance-running");

      let resizeObserver = null;
      if ("ResizeObserver" in window) {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(media);
      } else {
        window.addEventListener("resize", resize, { passive: true });
      }

      const finish = () => {
        if (finished) return;
        finished = true;
        if (activeFrame) cancelAnimationFrame(activeFrame);
        activeFrame = 0;
        resizeObserver?.disconnect();
        window.removeEventListener("resize", resize);

        canvas.style.opacity = "0";
        hero.classList.remove("hero-entrance-running");
        window.setTimeout(() => release(canvas, gl, program, texture, buffer), 380);
      };

      const beganAt = performance.now();
      const render = (now) => {
        if (!hero.isConnected || gl.isContextLost()) {
          finish();
          return;
        }

        resize();
        const elapsed = Math.min(1, (now - beganAt) / DURATION);
        const eased = 1.0 - Math.pow(1.0 - elapsed, 3.2);
        const pull = 1.0 - eased;

        gl.uniform1f(pullLocation, pull);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        if (elapsed >= 1) {
          finish();
          return;
        }
        activeFrame = requestAnimationFrame(render);
      };

      activeFrame = requestAnimationFrame(render);
    } catch (error) {
      hero.classList.remove("hero-entrance-running");
      release(canvas, gl, program, texture, buffer);
      console.warn("[shawnpita] Hero image entrance fell back to the native image:", error);
    }
  }

  const beginWhenVisible = () => {
    if (document.visibilityState === "visible") {
      startEntrance().catch((error) => {
        console.warn("[shawnpita] Hero entrance could not start:", error);
      });
      return;
    }

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onVisible);
      startEntrance().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisible);
  };

  beginWhenVisible();
})();

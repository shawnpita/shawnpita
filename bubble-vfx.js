/*
 * SHAWNPITA — hero-local liquid-glass bubbles
 *
 * The shader is attached directly to the hero image. VFX-JS therefore tracks
 * the image's transformed box through scrolling and pointer parallax. The
 * shader clips the expanded image to the visible hero bounds.
 */
const HERO = document.querySelector(".hero");
const HERO_IMAGE = HERO?.querySelector(".hero-image");

const BUBBLE_COUNT = 8;
const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (HERO && HERO_IMAGE) {
  if (REDUCED_MOTION) {
    HERO.classList.add("hero-vfx-fallback");
  } else {
    const STARTED_AT = performance.now() / 1000;
    let lastClickAt = STARTED_AT - 10;
    let pointerActive = false;
    const pointer = { x: 0, y: 0 };
    const easedPointer = { x: 0, y: 0 };
    const bubbles = new Float32Array(BUBBLE_COUNT * 4);

    // Bubble centers are measured in the hero, not in the full-page canvas.
    // The first six retain the existing visual arrangement; two subtle
    // smaller accents add depth without crowding the wordmark.
    const anchors = [
      { x: 0.605, y: 0.585, radius: 0.025, z:  0.006 },
      { x: 0.445, y: 0.955, radius: 0.024, z: -0.012 },
      { x: 0.630, y: 0.430, radius: 0.021, z:  0.014 },
      { x: 0.050, y: 0.780, radius: 0.029, z: -0.006 },
      { x: 0.595, y: 0.880, radius: 0.055, z:  0.010 },
      { x: 0.215, y: 0.915, radius: 0.025, z: -0.016 },
      { x: 0.875, y: 0.300, radius: 0.019, z:  0.018 },
      { x: 0.920, y: 0.700, radius: 0.022, z: -0.010 }
    ];

    const HERO_SHADER = String.raw`
      precision highp float;

      uniform sampler2D src;
      uniform vec2 resolution;
      uniform vec2 offset;
      uniform float time;
      uniform float clickTime;
      uniform vec4 heroClip;
      uniform float bubbleData[${BUBBLE_COUNT * 4}];

      out vec4 outColor;

      const int N_BUBBLES = ${BUBBLE_COUNT};
      const int RAY_STEPS = 30;
      const int DISP_STEPS = 5;
      const float DISP = 0.019;
      const float SCATTER = 0.012;

      mat2 rot(float angle) {
        float c = cos(angle);
        float s = sin(angle);
        return mat2(c, -s, s, c);
      }

      float mapBubble(vec3 point, vec3 center, float radius, float phase) {
        vec3 q = point - center;
        q.xz *= rot(sin(time * 0.22 + phase) * 0.028);
        q.y += sin(q.z * 25.0 + time * 0.72 + phase) * 0.0014;
        q.z += cos(q.x * 21.0 + time * 0.60 + phase) * 0.0012;
        return length(q) - radius;
      }

      vec3 calcNormal(vec3 point, vec3 center, float radius, float phase) {
        vec2 e = vec2(0.0012, 0.0);
        return normalize(vec3(
          mapBubble(point + e.xyy, center, radius, phase) -
          mapBubble(point - e.xyy, center, radius, phase),
          mapBubble(point + e.yxy, center, radius, phase) -
          mapBubble(point - e.yxy, center, radius, phase),
          mapBubble(point + e.yyx, center, radius, phase) -
          mapBubble(point - e.yyx, center, radius, phase)
        ));
      }

      vec2 hash22(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
      }

      vec3 spectrum(float x) {
        return clamp(vec3(
          1.5 - abs(4.0 * x - 1.0),
          1.5 - abs(4.0 * x - 2.0),
          1.5 - abs(4.0 * x - 3.0)
        ), 0.0, 1.0);
      }

      vec4 sampleSource(vec2 uv) {
        return texture(src, clamp(uv, vec2(0.001), vec2(0.999)));
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - offset) / resolution;
        vec4 original = sampleSource(uv);

        // The source image is deliberately larger than the hero for its
        // existing parallax movement. Clip the VFX output to the hero frame.
        if (uv.x < heroClip.x || uv.y < heroClip.y ||
            uv.x > heroClip.z || uv.y > heroClip.w) {
          outColor = vec4(0.0);
          return;
        }

        float aspect = resolution.y / resolution.x;
        vec2 p = (uv - 0.5) * vec2(1.0, aspect);

        // Select only the closest bubble. This avoids evaluating all eight
        // SDFs inside every ray-march iteration.
        float closestDistance = 100.0;
        vec3 activeCenter = vec3(0.0);
        float activeRadius = 0.0;
        float activePhase = 0.0;

        for (int i = 0; i < N_BUBBLES; i++) {
          int j = i * 4;
          vec3 center = vec3(bubbleData[j], bubbleData[j + 1], bubbleData[j + 2]);
          float radius = max(bubbleData[j + 3], 0.001);
          float distanceToBubble = length(p - center.xy);

          if (distanceToBubble < closestDistance) {
            closestDistance = distanceToBubble;
            activeCenter = center;
            activeRadius = radius;
            activePhase = float(i) * 1.47;
          }
        }

        if (closestDistance > activeRadius * 1.75) {
          outColor = original;
          return;
        }

        float pulse = exp(-max(clickTime, 0.0) * 2.8);
        activeRadius *= 1.0 + pulse * 0.025;

        vec3 ro = vec3(p, -2.0);
        vec3 rd = normalize(vec3(0.0, 0.0, 2.0));
        float t = 0.0;
        float entry = 0.0;
        float thickness = 0.0;
        bool inside = false;
        bool completeHit = false;
        vec3 firstNormal = vec3(0.0);
        vec3 lastNormal = vec3(0.0);

        for (int i = 0; i < RAY_STEPS; i++) {
          if (t > 4.5) break;

          vec3 position = ro + rd * t;
          float distanceToSurface = mapBubble(
            position, activeCenter, activeRadius, activePhase
          );
          float advance = inside ? -distanceToSurface : distanceToSurface;

          if (advance < 0.0004) {
            vec3 normal = calcNormal(
              position, activeCenter, activeRadius, activePhase
            );

            if (!inside) {
              firstNormal = normal;
              entry = t;
              inside = true;
            } else {
              lastNormal = normal;
              thickness = max(t - entry, 0.001);
              completeHit = true;
              break;
            }

            t += 0.004;
          } else {
            t += max(advance, 0.0006);
          }
        }

        if (!completeHit) {
          outColor = original;
          return;
        }

        float nDotR = max(dot(firstNormal, -rd), 0.0);
        vec2 baseDisp = -(firstNormal.xy + lastNormal.xy) * 0.5 * DISP;
        vec2 displacement = vec2(baseDisp.x, baseDisp.y / max(aspect, 0.001));
        float scatter = pow(1.0 - nDotR, 2.0) * SCATTER;

        vec3 accumulated = vec3(0.0);
        vec3 weightSum = vec3(0.0);

        for (int i = 0; i < DISP_STEPS; i++) {
          float wavelength = float(i) / float(DISP_STEPS - 1);
          vec2 jitter = hash22(uv * 840.0 + float(i) * 7.13 + time) * scatter;
          vec3 weights = spectrum(wavelength);
          accumulated += sampleSource(uv + displacement * wavelength + jitter).rgb * weights;
          weightSum += weights;
        }

        vec3 colour = accumulated / max(weightSum, vec3(0.001));
        float fresnel = pow(1.0 - nDotR, 4.0);
        float rim = 1.0 - pow(nDotR, 2.4);

        colour *= 1.0 + fresnel * 0.34;
        colour *= mix(vec3(1.0), exp(-vec3(0.78, 1.08, 0.88) * thickness), rim);
        colour += vec3(0.025, 0.085, 0.050) * fresnel;

        vec3 keyLight = normalize(vec3(0.50, 0.88, -0.32));
        float specular = pow(max(dot(reflect(-keyLight, firstNormal), -rd), 0.0), 165.0);
        colour += specular * (5.5 + pulse * 1.2);

        vec3 fillLight = normalize(vec3(-0.88, 0.38, -0.30));
        float softSpecular = pow(max(dot(reflect(-fillLight, firstNormal), -rd), 0.0), 220.0);
        colour += softSpecular * 1.45;

        vec3 lowerLight = normalize(vec3(-0.12, -0.90, -0.18));
        float broadSpecular = pow(max(dot(reflect(-lowerLight, firstNormal), -rd), 0.0), 34.0);
        colour += broadSpecular * 0.20;

        outColor = vec4(clamp(colour, 0.0, 1.0), original.a);
      }
    `;

    function nowSeconds() {
      return performance.now() / 1000;
    }

    function getHeroClip() {
      const heroRect = HERO.getBoundingClientRect();
      const imageRect = HERO_IMAGE.getBoundingClientRect();
      const width = Math.max(imageRect.width, 1);
      const height = Math.max(imageRect.height, 1);

      const left = (heroRect.left - imageRect.left) / width;
      const right = (heroRect.right - imageRect.left) / width;
      const bottom = (imageRect.bottom - heroRect.bottom) / height;
      const top = (imageRect.bottom - heroRect.top) / height;

      return [
        Math.max(0, Math.min(1, left)),
        Math.max(0, Math.min(1, bottom)),
        Math.max(0, Math.min(1, right)),
        Math.max(0, Math.min(1, top))
      ];
    }

    function getBubblePositions() {
      const heroRect = HERO.getBoundingClientRect();
      const imageRect = HERO_IMAGE.getBoundingClientRect();
      const width = Math.max(heroRect.width, 1);
      const height = Math.max(heroRect.height, 1);
      const imageWidth = Math.max(imageRect.width, 1);
      const imageHeight = Math.max(imageRect.height, 1);
      const aspect = imageHeight / imageWidth;
      const centerX = heroRect.left + width * 0.5;
      const centerY = heroRect.top + height * 0.5;
      const targetX = pointerActive ? pointer.x : centerX;
      const targetY = pointerActive ? pointer.y : centerY;

      easedPointer.x += (targetX - easedPointer.x) * 0.085;
      easedPointer.y += (targetY - easedPointer.y) * 0.085;

      const pointerX = pointerActive ? (easedPointer.x - centerX) / width : 0;
      const pointerY = pointerActive ? (easedPointer.y - centerY) / height : 0;
      const elapsed = nowSeconds() - STARTED_AT;

      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const anchor = anchors[i];
        const phase = i * 1.47;
        const driftX = Math.sin(elapsed * 0.31 + phase) * 0.0045;
        const driftY = Math.sin(elapsed * 0.27 + phase * 0.82) * 0.0065 +
                       Math.cos(elapsed * 0.15 + phase) * 0.0025;
        const screenX = heroRect.left + (anchor.x + driftX + pointerX * 0.018) * width;
        const screenY = heroRect.top + (anchor.y + driftY + pointerY * 0.014) * height;
        const imageU = (screenX - imageRect.left) / imageWidth;
        const imageV = (imageRect.bottom - screenY) / imageHeight;
        const j = i * 4;

        bubbles[j] = imageU - 0.5;
        bubbles[j + 1] = (imageV - 0.5) * aspect;
        bubbles[j + 2] = anchor.z + Math.sin(elapsed * 0.22 + phase) * 0.004;
        bubbles[j + 3] = anchor.radius * (0.985 + Math.sin(elapsed * 0.42 + phase) * 0.015);
      }

      return bubbles;
    }

    async function initHeroBubbles() {
      if (!HERO.isConnected || !HERO_IMAGE.isConnected || HERO.dataset.vfxBubbles === "ready") return;

      const originalInlineOpacity = HERO_IMAGE.style.opacity;
      let vfx = null;

      try {
        if (HERO_IMAGE.decode) await HERO_IMAGE.decode();

        const { VFX } = await import("https://esm.sh/@vfx-js/core@1.7.0");
        const isSmallScreen = window.matchMedia("(max-width: 700px)").matches;
        const qualityCap = isSmallScreen ? 0.58 : 0.76;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, qualityCap);

        vfx = new VFX({
          autoplay: false,
          pixelRatio,
          // Keep the canvas in VFX-JS's scroll-aware mode. The old false
          // value forced a fixed viewport canvas and made scrolling visibly lag.
          scrollPadding: 0.12,
          zIndex: 1
        });

        await vfx.add(HERO_IMAGE, {
          shader: HERO_SHADER,
          wrap: "clamp",
          uniforms: {
            heroClip: getHeroClip,
            clickTime: () => Math.max(0, nowSeconds() - lastClickAt),
            bubbleData: getBubblePositions
          }
        });

        // Render a complete hero frame before swapping away the CSS fallback.
        vfx.render();
        HERO.classList.remove("hero-vfx-fallback");
        HERO.classList.add("hero-vfx-active");
        HERO.dataset.vfxBubbles = "ready";
        vfx.play();

        HERO.addEventListener("pointermove", event => {
          pointer.x = event.clientX;
          pointer.y = event.clientY;
          pointerActive = true;
        }, { passive: true });

        HERO.addEventListener("pointerleave", () => {
          pointerActive = false;
        }, { passive: true });

        HERO.addEventListener("pointerdown", () => {
          lastClickAt = nowSeconds();
        }, { passive: true });

        vfx.canvas?.addEventListener("webglcontextlost", () => {
          vfx?.destroy();
          HERO.classList.remove("hero-vfx-active");
          HERO.classList.add("hero-vfx-fallback");
          delete HERO.dataset.vfxBubbles;
          HERO_IMAGE.style.opacity = originalInlineOpacity;
        }, { once: true });

        window.addEventListener("pagehide", () => {
          vfx?.destroy();
        }, { once: true });
      } catch (error) {
        vfx?.destroy();
        HERO_IMAGE.style.opacity = originalInlineOpacity;
        delete HERO.dataset.vfxBubbles;
        HERO.classList.remove("hero-vfx-active");
        HERO.classList.add("hero-vfx-fallback");
        console.warn("[shawnpita] Liquid-glass bubbles fell back to CSS:", error);
      }
    }

    // Start immediately after parsing rather than waiting for an idle window.
    // The CSS fallback remains hidden until VFX has produced its first frame.
    const start = () => {
      requestAnimationFrame(() => {
        initHeroBubbles().catch(error => {
          HERO.classList.add("hero-vfx-fallback");
          console.warn("[shawnpita] Liquid-glass initialization failed:", error);
        });
      });
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
      start();
    }
  }
}

/*
 * SHAWNPITA — liquid-glass hero bubbles
 * Uses VFX-JS only on the hero background image. All page copy and controls
 * remain live HTML above the effect. CSS bubbles remain as the fallback.
 */
const HERO = document.querySelector(".hero");
const HERO_IMAGE = HERO?.querySelector(".hero-image");

if (HERO && HERO_IMAGE && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const BUBBLE_COUNT = 8;
  const STARTED_AT = performance.now() / 1000;
  let lastClickAt = STARTED_AT - 20;
  let pointerActive = false;
  const pointer = { x: 0, y: 0 };
  const easedPointer = { x: 0, y: 0 };
  const bubbles = new Float32Array(BUBBLE_COUNT * 4);

  // Keep the existing hero composition: the bubbles occupy the same loose
  // regions as the original six shapes, with two smaller accents added.
  const anchors = [
    { x: 0.57, y: 0.55, radius: 0.046, z:  0.008 },
    { x: 0.48, y: 0.97, radius: 0.035, z: -0.018 },
    { x: 0.60, y: 0.40, radius: 0.030, z:  0.020 },
    { x: 0.025,y: 0.81, radius: 0.054, z: -0.006 },
    { x: 0.65, y: 0.80, radius: 0.068, z:  0.012 },
    { x: 0.25, y: 0.94, radius: 0.034, z: -0.020 },
    { x: 0.86, y: 0.29, radius: 0.030, z:  0.018 },
    { x: 0.91, y: 0.69, radius: 0.040, z: -0.010 }
  ];

  const POST_SHADER = String.raw`
    precision highp float;

    uniform sampler2D src;
    uniform vec2 resolution;
    uniform float time;
    uniform float clickTime;
    uniform vec4 heroRect;
    uniform float bubbleData[${BUBBLE_COUNT * 4}];

    out vec4 outColor;

    const int N_BUBBLES = ${BUBBLE_COUNT};
    const int DISP_STEPS = 7;
    const float DISP = 0.020;
    const float SCATTER = 0.014;
    const vec3 ABSORB = vec3(0.78, 1.08, 0.88) * 1.18;

    mat2 rot(float angle) {
      float c = cos(angle);
      float s = sin(angle);
      return mat2(c, -s, s, c);
    }

    float sdSphere(vec3 p, float radius) {
      return length(p) - radius;
    }

    float mapScene(vec3 p) {
      float distanceToScene = 100.0;
      float clickBloom = exp(-max(clickTime, 0.0) * 2.8) * 0.045;

      for (int i = 0; i < N_BUBBLES; i++) {
        int j = i * 4;
        vec3 center = vec3(bubbleData[j], bubbleData[j + 1], bubbleData[j + 2]);
        float radius = max(bubbleData[j + 3], 0.001) * (1.0 + clickBloom);

        vec3 q = p - center;
        q.xz *= rot(sin(time * 0.24 + float(i) * 1.17) * 0.035);
        q.y += sin(q.x * 23.0 + time * 0.82 + float(i)) * 0.0018;
        q.z += cos(q.y * 19.0 + time * 0.69 + float(i)) * 0.0014;

        distanceToScene = min(distanceToScene, sdSphere(q, radius));
      }

      return distanceToScene;
    }

    vec3 calcNormal(vec3 p) {
      vec2 e = vec2(0.0012, 0.0);
      return normalize(vec3(
        mapScene(p + e.xyy) - mapScene(p - e.xyy),
        mapScene(p + e.yxy) - mapScene(p - e.yxy),
        mapScene(p + e.yyx) - mapScene(p - e.yyx)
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

    vec4 getSrc(vec2 uv) {
      return texture(src, clamp(uv, vec2(0.001), vec2(0.999)));
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / resolution;
      vec4 original = texture(src, uv);

      // The effect is deliberately restricted to the hero image rectangle.
      vec2 heroPixel = gl_FragCoord.xy - heroRect.xy;
      if (heroRect.z <= 1.0 || heroRect.w <= 1.0 ||
          heroPixel.x < 0.0 || heroPixel.y < 0.0 ||
          heroPixel.x > heroRect.z || heroPixel.y > heroRect.w) {
        outColor = original;
        return;
      }

      vec2 heroUv = heroPixel / heroRect.zw;
      float aspect = heroRect.w / heroRect.z;
      vec2 p = (heroUv - 0.5) * vec2(1.0, aspect);

      // Avoid ray marching most pixels: only pixels near a bubble enter the
      // more expensive refraction path.
      bool nearBubble = false;
      for (int i = 0; i < N_BUBBLES; i++) {
        int j = i * 4;
        vec2 center = vec2(bubbleData[j], bubbleData[j + 1]);
        float radius = max(bubbleData[j + 3], 0.001);
        vec2 delta = p - center;
        if (dot(delta, delta) < radius * radius * 2.8) {
          nearBubble = true;
          break;
        }
      }

      if (!nearBubble) {
        outColor = original;
        return;
      }

      vec3 ro = vec3(0.0, 0.0, -2.0);
      vec3 rd = normalize(vec3(p, 2.0));
      float thickness = 0.0;
      float entry = 0.0;
      float t = 0.0;
      bool inside = false;
      int hitCount = 0;
      vec3 firstNormal = vec3(0.0);
      vec3 lastNormal = vec3(0.0);

      for (int i = 0; i < 44; i++) {
        if (t > 5.0) break;

        vec3 position = ro + rd * t;
        float distanceToSurface = mapScene(position);
        float advance = inside ? -distanceToSurface : distanceToSurface;

        if (advance < 0.00035) {
          vec3 normal = calcNormal(position);
          if (hitCount == 0) {
            firstNormal = normal;
            entry = t;
          } else {
            lastNormal = normal;
            thickness += t - entry;
          }

          hitCount++;
          if (hitCount >= 2) break;
          inside = !inside;
          t += 0.006;
        } else {
          t += max(advance, 0.0005);
        }
      }

      if (hitCount < 2) {
        outColor = original;
        return;
      }

      float nDotR = max(dot(firstNormal, -rd), 0.0);
      vec2 baseDisp = -(firstNormal.xy + lastNormal.xy) * 0.5 * DISP;
      vec2 pixelScale = vec2(heroRect.z / resolution.x, heroRect.z / resolution.y);
      vec2 displacement = baseDisp * pixelScale;
      float scatter = pow(1.0 - nDotR, 2.0) * SCATTER;

      vec3 accumulated = vec3(0.0);
      vec3 weightSum = vec3(0.0);

      for (int i = 0; i < DISP_STEPS; i++) {
        float wavelength = float(i) / float(DISP_STEPS - 1);
        float strength = mix(0.18, 1.0, wavelength);
        vec2 jitter = hash22(heroUv * 840.0 + float(i) * 7.13 + time) * scatter * pixelScale;
        vec3 weights = spectrum(wavelength);
        accumulated += getSrc(uv + displacement * strength + jitter).rgb * weights;
        weightSum += weights;
      }

      vec3 colour = accumulated / max(weightSum, vec3(0.001));
      float fresnel = pow(1.0 - nDotR, 4.0);
      float edgeLight = 1.0 - pow(nDotR, 2.4);

      colour *= 1.0 + fresnel * 0.32;
      colour *= mix(vec3(1.0), exp(-ABSORB * thickness), edgeLight);
      colour += vec3(0.035, 0.105, 0.064) * fresnel;

      vec3 keyLight = normalize(vec3(0.50, 0.88, -0.32));
      float highlight = pow(max(dot(reflect(-keyLight, firstNormal), -rd), 0.0), 170.0);
      colour += highlight * 5.8;

      vec3 fillLight = normalize(vec3(-0.88, 0.38, -0.30));
      float softHighlight = pow(max(dot(reflect(-fillLight, firstNormal), -rd), 0.0), 230.0);
      colour += softHighlight * 1.6;

      vec3 rimLight = normalize(vec3(-0.12, -0.90, -0.18));
      float broadHighlight = pow(max(dot(reflect(-rimLight, firstNormal), -rd), 0.0), 34.0);
      colour += broadHighlight * 0.22;

      colour = clamp(colour, 0.0, 1.0);
      outColor = vec4(colour, original.a);
    }
  `;

  function nowSeconds() {
    return performance.now() / 1000;
  }

  async function initHeroBubbles() {
    if (!HERO.isConnected || !HERO_IMAGE.isConnected || HERO.dataset.vfxBubbles === "ready") return;

    const originalInlineOpacity = HERO_IMAGE.style.opacity;
    let vfx = null;

    try {
      if (HERO_IMAGE.decode) {
        await HERO_IMAGE.decode();
      }

      const { VFX } = await import("https://esm.sh/@vfx-js/core@1.7.0");
      const isSmallScreen = window.matchMedia("(max-width: 700px)").matches;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, isSmallScreen ? 0.78 : 0.92);

      vfx = new VFX({
        postEffect: {
          shader: POST_SHADER,
          uniforms: {
            heroRect: () => {
              const rect = HERO.getBoundingClientRect();
              return [
                rect.left * pixelRatio,
                (window.innerHeight - rect.bottom) * pixelRatio,
                rect.width * pixelRatio,
                rect.height * pixelRatio
              ];
            },
            clickTime: () => Math.max(0, nowSeconds() - lastClickAt),
            bubbleData: () => {
              const rect = HERO.getBoundingClientRect();
              const width = Math.max(rect.width, 1);
              const height = Math.max(rect.height, 1);
              const aspect = height / width;
              const centerX = rect.left + width * 0.5;
              const centerY = rect.top + height * 0.5;
              const targetX = pointerActive ? pointer.x : centerX;
              const targetY = pointerActive ? pointer.y : centerY;

              easedPointer.x += (targetX - easedPointer.x) * 0.075;
              easedPointer.y += (targetY - easedPointer.y) * 0.075;

              const pointerX = pointerActive ? (easedPointer.x - centerX) / width : 0;
              const pointerY = pointerActive ? (easedPointer.y - centerY) / height : 0;
              const time = nowSeconds() - STARTED_AT;
              const clickBloom = Math.exp(-Math.max(0, nowSeconds() - lastClickAt) * 2.4) * 0.055;

              for (let i = 0; i < BUBBLE_COUNT; i++) {
                const anchor = anchors[i];
                const phase = i * 1.47;
                const driftX = Math.sin(time * 0.31 + phase) * 0.012;
                const driftY = Math.sin(time * 0.27 + phase * 0.82) * 0.017 +
                               Math.cos(time * 0.15 + phase) * 0.006;
                const j = i * 4;

                bubbles[j] = anchor.x - 0.5 + driftX + pointerX * (0.012 + (i % 3) * 0.003);
                bubbles[j + 1] = (0.5 - anchor.y) * aspect + driftY * aspect -
                                 pointerY * aspect * (0.010 + (i % 2) * 0.003);
                bubbles[j + 2] = anchor.z + Math.sin(time * 0.22 + phase) * 0.007;
                bubbles[j + 3] = anchor.radius *
                  (0.975 + Math.sin(time * 0.42 + phase) * 0.025) *
                  (1.0 + clickBloom);
              }

              return bubbles;
            }
          }
        },
        pixelRatio,
        scrollPadding: false,
        zIndex: 1
      });

      // The background image is the only captured source. The VFX canvas sits
      // above the image but below the live hero copy and interactive controls.
      await vfx.add(HERO_IMAGE, { shader: "none" });
      vfx.play();

      HERO.classList.add("hero-vfx-active");
      HERO.dataset.vfxBubbles = "ready";

      HERO.addEventListener("pointermove", (event) => {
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

      window.addEventListener("pagehide", () => {
        vfx?.destroy();
        HERO.classList.remove("hero-vfx-active");
        delete HERO.dataset.vfxBubbles;
        HERO_IMAGE.style.opacity = originalInlineOpacity;
      }, { once: true });
    } catch (error) {
      vfx?.destroy();
      HERO_IMAGE.style.opacity = originalInlineOpacity;
      delete HERO.dataset.vfxBubbles;
      console.warn("[shawnpita] Liquid-glass bubbles fell back to CSS:", error);
    }
  }

  const schedule = () => {
    requestAnimationFrame(() => {
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(() => initHeroBubbles(), { timeout: 1800 });
      } else {
        window.setTimeout(initHeroBubbles, 420);
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", schedule, { once: true });
  } else {
    schedule();
  }
}

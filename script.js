/*------------------------------------------------
  CINEMATIC SHAWNPITA INTRO
------------------------------------------------*/
document.addEventListener("DOMContentLoaded", () => {
    const overlay = document.getElementById("intro-overlay");
    const wipe = document.getElementById("wipe-effect");
    const introKey = "shawnpita-home-intro-seen-v2";
    let hasSeenIntro = false;

    try {
        hasSeenIntro = localStorage.getItem(introKey) === "1";
        if (!hasSeenIntro) localStorage.setItem(introKey, "1");
    } catch (_) {
        // Avoid showing the full-screen intro repeatedly when storage is blocked.
        hasSeenIntro = true;
    }

    if (!overlay || !wipe) return;

    const removeIntro = () => {
        overlay.remove();
        wipe.remove();
    };

    if (hasSeenIntro || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        removeIntro();
        return;
    }

    const playIntro = () => {
        if (!window.gsap) {
            removeIntro();
            return;
        }

        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        const icon = document.querySelector(".intro-icon");
        const letters = document.querySelectorAll(".intro-title span");

        tl.to(icon, {
            opacity: 1,
            scale: 1,
            duration: 1.2,
            ease: "back.out(1.7)"
        })
        .to(letters, {
            opacity: 1,
            y: 0,
            stagger: 0.08,
            duration: 0.8
        }, "-=0.6")
        .to(icon, {
            scale: 1.08,
            duration: 0.8,
            yoyo: true,
            repeat: 0
        }, "-=0.5")
        .to(letters, {
            opacity: 1,
            duration: 1
        }, "-=0.4")
        .to(wipe, {
            opacity: 0,
            scale: 25,
            duration: 1.4,
            ease: "power4.inOut"
        }, "-=0.2")
        .to(overlay, {
            opacity: 0,
            duration: 1,
            ease: "power2.out"
        }, "-=1")
        .add(removeIntro);
    };

    if (window.gsap) {
        playIntro();
        return;
    }

    // GSAP is only fetched for the first-visit intro, not on repeat visits.
    const gsapScript = document.createElement("script");
    gsapScript.src = "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js";
    gsapScript.async = true;
    gsapScript.onload = playIntro;
    gsapScript.onerror = removeIntro;
    document.head.appendChild(gsapScript);
});

/*-----------------------------------------
 SCROLL REVEAL
------------------------------------------*/
const fadeSections = document.querySelectorAll(".fade-section");

if ("IntersectionObserver" in window) {
    const fadeSectionObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.01, rootMargin: "0px 0px -10% 0px" });

    fadeSections.forEach(section => fadeSectionObserver.observe(section));
} else {
    const revealOnScroll = () => {
        fadeSections.forEach(sec => {
            if (sec.getBoundingClientRect().top < window.innerHeight * 0.8) {
                sec.classList.add("visible");
            }
        });
    };
    window.addEventListener("scroll", revealOnScroll, { passive: true });
    revealOnScroll();
}


/*-----------------------------------------
 PARALLAX HERO
------------------------------------------*/
const hero = document.querySelector(".hero");
const heroImg = hero?.querySelector(".hero-image");

// The hero is the first visual priority. Eager-load and prime its decoded
// bitmap so scrolling back to it does not wait for a background repaint.
if (heroImg instanceof HTMLImageElement) {
    heroImg.loading = "eager";
    heroImg.fetchPriority = "high";
    const primeHeroImage = () => {
        if (heroImg.naturalWidth && typeof heroImg.decode === "function") {
            heroImg.decode().catch(() => {});
        }
    };
    if (heroImg.complete) primeHeroImage();
    else heroImg.addEventListener("load", primeHeroImage, { once: true });
}

const heroReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const heroFinePointer = window.matchMedia("(pointer: fine)").matches;

if (hero && heroImg && !heroReduceMotion && heroFinePointer) {
    let heroPointerFrame = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const renderHeroParallax = () => {
        heroPointerFrame = 0;
        currentX += (targetX - currentX) * 0.11;
        currentY += (targetY - currentY) * 0.11;

        heroImg.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) scale(1.035)`;

        if (Math.abs(targetX - currentX) > 0.025 || Math.abs(targetY - currentY) > 0.025) {
            heroPointerFrame = requestAnimationFrame(renderHeroParallax);
        } else {
            currentX = targetX;
            currentY = targetY;
            heroImg.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) scale(1.035)`;
        }
    };

    const requestHeroParallax = () => {
        if (!heroPointerFrame) heroPointerFrame = requestAnimationFrame(renderHeroParallax);
    };

    hero.addEventListener("pointermove", event => {
        const bounds = hero.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;

        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        targetX = Math.max(-3, Math.min(3, x * 6));
        targetY = Math.max(-2, Math.min(2, y * 4));
        requestHeroParallax();
    }, { passive: true });

    hero.addEventListener("pointerleave", () => {
        targetX = 0;
        targetY = 0;
        requestHeroParallax();
    }, { passive: true });
}

/*-----------------------------------------
 CUSTOM CURSOR
------------------------------------------*/


 (function() {
      "use strict";

      // ------------------------------------------------------------
      // 1. TYPEWRITER (fills main h1 + copies simultaneously)
      // ------------------------------------------------------------
      const typeElement = document.getElementById('typewriterTarget');
      const copy1 = document.getElementById('copy1');
      const copy2 = document.getElementById('copy2');
      const copy3 = document.getElementById('copy3');
      const copy4 = document.getElementById('copy4');

      const text = "SHAWNPITA";
      let i = 0;
      const typeSpeed = 60;

      function typeWriter() {
        if (i < text.length) {
          const char = text.charAt(i);
          // update main h1
          typeElement.innerHTML += char;
          // update all copy spans simultaneously
          copy1.innerHTML += char;
          copy2.innerHTML += char;
          copy3.innerHTML += char;
          copy4.innerHTML += char;
          i++;
          setTimeout(typeWriter, typeSpeed);
        } else {
          // once typewriter finishes, apply initial transforms (so layers are set)
          applyInitialTransforms();
        }
      }

      // start typewriter
      typeWriter();

      // ------------------------------------------------------------
      // 2. WAVE / MOUSE TRACKING (slower, smoother version)
      // ------------------------------------------------------------
      function newV2(x, y) {
        return { x: x || 0, y: y || 0 };
      }

      const mouse = newV2();
      const center = newV2();
      const distanceFromCenter = newV2();
      const distanceLerped = newV2();
      let simulateMouseMovement = true;

      // REDUCED VALUES for slower, more subtle movement
      const perspective = 500;
      const translateZ = -12;
      const rotate = 0.8;      // was 3
      const skew = 0.8;        // was 3

      const container = document.getElementById('waveContainer');
      const copies = document.getElementsByClassName('copy');

      function updateCenter() {
        const rect = container.getBoundingClientRect();
        center.x = rect.left + rect.width / 2;
        center.y = rect.top + rect.height / 2;
      }

      function trackMousePosition(event) {
        simulateMouseMovement = false;
        mouse.x = event.clientX;
        mouse.y = event.clientY;
        distanceFromCenter.x = center.x - mouse.x;
        distanceFromCenter.y = center.y - mouse.y;
      }

      function fakeMousePosition(t) {
        // SLOWER auto-animation (larger divisor = slower)
        distanceFromCenter.x = Math.sin(t / 800) * window.innerWidth * 0.35;
        distanceFromCenter.y = Math.cos(t / 800) * window.innerWidth * 0.15;
      }

      function lerpV2(position, targetPosition) {
        // LOWER lerp factor = slower follow
        position.x += (targetPosition.x - position.x) * 0.06;  // was 0.2
        position.y += (targetPosition.y - position.y) * 0.06;  // was 0.2
      }

      function makeTransformString(y, z, rotateVal, skewVal) {
        return `perspective(${perspective}px) translate3d(0px, ${y}px, ${z}px) rotate(${rotateVal}deg) skew(${skewVal}deg)`;
      }

      function applyInitialTransforms() {
        for (let idx = 1; idx <= copies.length; idx++) {
          const copy = copies[idx - 1];
          const y = idx * distanceLerped.y * 0.03;
          const z = idx * translateZ;
          const rot = idx * rotate * (distanceLerped.x * 0.003);
          const sk = idx * skew * (distanceLerped.x * 0.003);
          copy.style.transform = makeTransformString(y, z, rot, sk);
        }
      }

      const waveHero = document.querySelector(".hero");
      const waveReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const waveFrameInterval = window.matchMedia("(max-width: 768px)").matches ? 1000 / 24 : 1000 / 30;
      let waveVisible = !("IntersectionObserver" in window) || !waveHero;
      let waveFrameId = 0;
      let waveLastFrame = 0;

      function startWaveLoop() {
        if (waveReducedMotion || !waveVisible || document.hidden || waveFrameId) return;
        waveFrameId = requestAnimationFrame(updateTextPosition);
      }

      function stopWaveLoop() {
        if (waveFrameId) cancelAnimationFrame(waveFrameId);
        waveFrameId = 0;
      }

      function updateTextPosition(t) {
        waveFrameId = 0;
        if (waveReducedMotion || !waveVisible || document.hidden) return;

        if (t - waveLastFrame < waveFrameInterval) {
          waveFrameId = requestAnimationFrame(updateTextPosition);
          return;
        }
        waveLastFrame = t;

        if (simulateMouseMovement) fakeMousePosition(t);
        lerpV2(distanceLerped, distanceFromCenter);

        for (let idx = 1; idx <= copies.length; idx++) {
          const copy = copies[idx - 1];
          const y = idx * distanceLerped.y * 0.03;
          const z = idx * translateZ;
          const rot = idx * rotate * (distanceLerped.x * 0.003);
          const sk = idx * skew * (distanceLerped.x * 0.003);
          copy.style.transform = makeTransformString(y, z, rot, sk);
        }

        waveFrameId = requestAnimationFrame(updateTextPosition);
      }

      // init center
      updateCenter();

      // Keep the layered heading lively without running a full-speed loop offscreen.
      if (!waveReducedMotion) {
        document.addEventListener('mousemove', trackMousePosition, { passive: true });
        window.addEventListener('resize', updateCenter, { passive: true });

        if (waveHero && "IntersectionObserver" in window) {
          const waveVisibilityObserver = new IntersectionObserver(entries => {
            waveVisible = entries.some(entry => entry.isIntersecting);
            if (waveVisible) startWaveLoop();
            else stopWaveLoop();
          }, { threshold: 0.01 });
          waveVisibilityObserver.observe(waveHero);
        }

        document.addEventListener("visibilitychange", () => {
          if (document.hidden) stopWaveLoop();
          else startWaveLoop();
        });
        startWaveLoop();
      } else {
        applyInitialTransforms();
      }

      // fallback: apply transforms after typewriter finishes
      setTimeout(function() {
        applyInitialTransforms();
      }, text.length * typeSpeed + 100);

      // make sure containers don't clip transforms
      document.querySelector('.wave-container').style.overflow = 'visible';
      document.querySelector('.wave-header').style.overflow = 'visible';

      console.log('SHAWNPITA wave effect ready (slower version)');
    })();

    






/* =========================================
   AMBIENT MUSIC EXPERIENCE
========================================= */

const ambientMusic = document.getElementById("ambientMusic");
const ambientToggle = document.getElementById("ambientToggle");
const ambientAudio = document.getElementById("ambientAudio");
const ambientStatus = document.getElementById("ambientStatus");
const ambientIcon = document.getElementById("ambientIcon");

let isPlaying = false;
let fadeTimer;
let userHasInteracted = false;
let cassetteAudioPriority = false;


/* =========================================
   INITIAL SETTINGS
========================================= */

ambientAudio.volume = 0;


/* =========================================
   FADE IN
========================================= */

function fadeInMusic() {

    clearInterval(fadeTimer);

    ambientAudio.volume = 0;

    fadeTimer = setInterval(() => {

        if (ambientAudio.volume < 0.18) {

            ambientAudio.volume += 0.008;

        } else {

            ambientAudio.volume = 0.18;
            clearInterval(fadeTimer);

        }

    }, 80);
}


/* =========================================
   FADE OUT
========================================= */

function fadeOutMusic() {

    clearInterval(fadeTimer);

    fadeTimer = setInterval(() => {

        if (ambientAudio.volume > 0.01) {

            ambientAudio.volume -= 0.01;

        } else {

            ambientAudio.volume = 0;
            ambientAudio.pause();

            clearInterval(fadeTimer);

        }

    }, 60);
}


/* =========================================
   START MUSIC
========================================= */

async function startAmbientMusic() {

    // Never layer the background MP3 over an actively playing cassette.
    if (cassetteAudioPriority) return false;

    try {

        await ambientAudio.play();

        isPlaying = true;

        ambientMusic.classList.add("playing");

        ambientStatus.textContent = "Sound On";

        ambientToggle.setAttribute(
            "aria-pressed",
            "true"
        );

        ambientToggle.setAttribute(
            "aria-label",
            "Turn background music off"
        );

        fadeInMusic();

        return true;

    } catch (error) {

        console.log(
            "Autoplay blocked. Waiting for user interaction."
        );

        return false;

    }
}


/* =========================================
   STOP MUSIC
========================================= */

function stopAmbientMusic() {

    isPlaying = false;

    ambientMusic.classList.remove("playing");

    ambientStatus.textContent = "Sound Off";

    ambientToggle.setAttribute(
        "aria-pressed",
        "false"
    );

    ambientToggle.setAttribute(
        "aria-label",
        "Turn background music on"
    );

    fadeOutMusic();
}


/* =========================================
   STOP AUDIO WHEN THE SITE DOCUMENT IS LEFT
   SPA page swaps do not fire pagehide, so music
   continues across Home / About / Explore / SP-Flow.
========================================= */
function stopAmbientMusicImmediately() {
    if (window.__spAmbientAutoplayTimer) {
        clearTimeout(window.__spAmbientAutoplayTimer);
        window.__spAmbientAutoplayTimer = null;
    }
    clearInterval(fadeTimer);

    if (ambientAudio) {
        ambientAudio.pause();
        ambientAudio.volume = 0;
        try { ambientAudio.currentTime = 0; } catch (_) {}
    }

    isPlaying = false;
    if (ambientMusic) ambientMusic.classList.remove("playing");
    if (ambientStatus) ambientStatus.textContent = "Sound Off";
    if (ambientToggle) {
        ambientToggle.setAttribute("aria-pressed", "false");
        ambientToggle.setAttribute("aria-label", "Turn background music on");
    }
}

window.addEventListener("pagehide", stopAmbientMusicImmediately);
window.addEventListener("beforeunload", stopAmbientMusicImmediately);

/* =========================================
   CASSETTE AUDIO PRIORITY
========================================= */

function stopAmbientMusicForCassette() {
    clearInterval(fadeTimer);
    ambientAudio.pause();
    ambientAudio.volume = 0;
    isPlaying = false;

    ambientMusic.classList.remove("playing");
    ambientStatus.textContent = "Sound Off";
    ambientToggle.setAttribute("aria-pressed", "false");
    ambientToggle.setAttribute("aria-label", "Turn background music on");
}

window.addEventListener("ca:audio-priority", event => {
    cassetteAudioPriority = event.detail?.active === true;
    if (cassetteAudioPriority) stopAmbientMusicForCassette();
});


/* =========================================
   BUTTON TOGGLE
========================================= */

ambientToggle.addEventListener("click", async () => {

    userHasInteracted = true;

    if (!isPlaying) {

        await startAmbientMusic();

    } else {

        stopAmbientMusic();

    }

});


/* =========================================
   TRY AUTOPLAY IMMEDIATELY
========================================= */

window.addEventListener("load", async () => {

    /*
       Give the browser a moment to load
       the audio resource.
    */

    window.__spAmbientAutoplayTimer = setTimeout(async () => {
        await startAmbientMusic();
        window.__spAmbientAutoplayTimer = null;
    }, 100);

});


/* =========================================
   FALLBACK FOR BROWSER AUTOPLAY BLOCK
========================================= */

const firstInteractionEvents = [
    "pointerdown",
    "touchstart",
    "keydown",
    "wheel"
];

async function firstInteraction(event) {

    if (userHasInteracted || isPlaying) {
        return;
    }

    // A cassette interaction should start the cassette, not the background MP3.
    if (event && event.target && typeof event.target.closest === "function" &&
        event.target.closest("[data-ca-archive]")) {
        userHasInteracted = true;
        firstInteractionEvents.forEach(eventName => {
            window.removeEventListener(eventName, firstInteraction, { passive: true });
        });
        return;
    }

    userHasInteracted = true;

    await startAmbientMusic();

    firstInteractionEvents.forEach(event => {

        window.removeEventListener(
            event,
            firstInteraction,
            { passive: true }
        );

    });

}


/* =========================================
   LISTEN FOR FIRST USER INTERACTION
========================================= */

firstInteractionEvents.forEach(event => {

    window.addEventListener(
        event,
        firstInteraction,
        { passive: true }
    );

});


/* =========================================
   SCROLL TRANSPARENCY
========================================= */

let scrollTimer;

window.addEventListener(
    "scroll",
    () => {

        ambientMusic.classList.add("scrolling");

        clearTimeout(scrollTimer);

        scrollTimer = setTimeout(() => {

            ambientMusic.classList.remove("scrolling");

        }, 300);

    },
    { passive: true }
);







/* ===================================================
   PERFECT VIEWPORT TRIGGER
=================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const sections = document.querySelectorAll(".reveal-section");

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        obs.unobserve(entry.target); // animate once only
      }
    });
  }, {
    threshold: 0.22,
    rootMargin: "0px 0px -60px 0px"
  });

  sections.forEach(section => observer.observe(section));
});

   (function() {
      const items = document.querySelectorAll(".reveal");
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const attachBookInteraction = book => {
        if (!book || book.dataset.interactionReady === "true") return;
        book.dataset.interactionReady = "true";

        let previewOpenTimer = 0;
        let previewCloseTimer = 0;

        const cancelPreview = () => {
          window.clearTimeout(previewOpenTimer);
          window.clearTimeout(previewCloseTimer);
          previewOpenTimer = 0;
          previewCloseTimer = 0;
        };

        const setOpen = isOpen => {
          book.classList.toggle("book-is-open", isOpen);
          book.classList.remove("book-auto-open");
          book.setAttribute("aria-expanded", String(isOpen));
        };

        const toggleOpen = () => {
          cancelPreview();
          const isOpen = book.classList.contains("book-is-open") || book.classList.contains("book-auto-open");
          setOpen(!isOpen);
        };

        book.addEventListener("click", event => {
          if (event.target.closest("a, button")) return;
          toggleOpen();
        });

        book.addEventListener("keydown", event => {
          if (event.target !== book || !["Enter", " "].includes(event.key)) return;
          event.preventDefault();
          toggleOpen();
        });

        book.startPreview = () => {
          if (reduceMotion || book.dataset.previewPlayed === "true") return;
          book.dataset.previewPlayed = "true";
          previewOpenTimer = window.setTimeout(() => {
            if (book.classList.contains("book-is-open")) return;
            book.classList.add("book-auto-open");
            book.setAttribute("aria-expanded", "true");
            previewCloseTimer = window.setTimeout(() => {
              book.classList.remove("book-auto-open");
              book.setAttribute("aria-expanded", "false");
            }, 2050);
          }, 720);
        };
      };

      items.forEach(item => {
        if (item.classList.contains("reveal--booklet")) {
          attachBookInteraction(item.querySelector(".book"));
        }
      });

      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;

          const item = entry.target;
          const isPhone = item.classList.contains("reveal--phone");
          const isBooklet = item.classList.contains("reveal--booklet");
          item.classList.add("show");

          const object = item.querySelector(".book-float, .phone-float");
          const floatDelay = isPhone ? 2260 : 1900;
          if (object) {
            window.setTimeout(() => object.classList.add("start"), floatDelay);
          }

          // The message cards are armed only by the phone's own intersection,
          // not by the booklet reveal. This matters in the stacked mobile layout.
          if (isPhone) {
            const messageDelay = window.matchMedia("(max-width: 600px)").matches ? 2950 : 2820;
            window.setTimeout(() => item.classList.add("phone-messages-ready"), messageDelay);
          }

          // Wait for the booklet's entrance and settling motion before its
          // one-time self-opening preview. It then rests closed for the visitor.
          if (isBooklet) {
            const book = item.querySelector(".book");
            // Desktop: let the phone's staggered message cards finish first.
            // Stacked layouts keep the booklet preview attached to its own reveal.
            const bookPreviewDelay = window.matchMedia("(max-width: 900px)").matches ? 2520 : 4100;
            window.setTimeout(() => book?.startPreview?.(), bookPreviewDelay);
          }

          observer.unobserve(item);
        });
      }, { threshold: 0.22, rootMargin: "0px 0px -8% 0px" });

      items.forEach(item => observer.observe(item));
    })();


    /* =====================================================
   MDDR CAROUSEL: navigation, autoplay, entrance
===================================================== */

/* ── Settings ── */
const AUTOPLAY_START_DELAY_MDDR = 2400; // allow the section to settle before the first move
const AUTOPLAY_INTERVAL_MDDR = 7200;    // give people time to read each service
const SLIDE_DURATION_MDDR = 700;        // ms the slide animation lasts (also sent to the CSS)

const wrapperMDDR = document.getElementById("carouselWrapper-MDDR");
const slidesMDDR = wrapperMDDR.querySelectorAll("main > article");
const reduceMotionMDDR = window.matchMedia("(prefers-reduced-motion: reduce)");

wrapperMDDR.style.setProperty("--slide-duration-MDDR", `${SLIDE_DURATION_MDDR}ms`);

let activeIndexMDDR = 0;
let isAnimatingMDDR = false;
let isInViewMDDR = false;
let autoplayTimerMDDR = null;

const loadSlideImageMDDR = slide => {
    const image = slide?.querySelector(".service-image-MDDR");
    if (!image || !image.dataset.src || image.hasAttribute("src")) return;
    image.loading = "eager";
    image.fetchPriority = "low";
    image.src = image.dataset.src;
    image.removeAttribute("data-src");
};

const warmSlideImagesMDDR = index => {
    if (!isInViewMDDR) return;
    loadSlideImageMDDR(slidesMDDR[index]);
    const nextIndex = (index + 1) % slidesMDDR.length;
    const warmNext = () => {
        if (isInViewMDDR) loadSlideImageMDDR(slidesMDDR[nextIndex]);
    };
    if ("requestIdleCallback" in window) requestIdleCallback(warmNext, { timeout: 1600 });
    else setTimeout(warmNext, 450);
};

/* ── Carousel Navigation ── */
const syncSlidePositionsMDDR = (activeIndex, direction) => {
    slidesMDDR.forEach((slide, index) => {
        const offset = (index - activeIndex + slidesMDDR.length) % slidesMDDR.length;
        const status = offset === 0 ? "active"
            : offset === 1 ? "after"
            : offset === slidesMDDR.length - 1 ? "before"
            : "inactive";

        slide.dataset.status = status;
        if (direction) slide.dataset.direction = direction;
        slide.setAttribute("aria-hidden", status === "inactive" ? "true" : "false");

        slide.querySelectorAll(".article-nav-button-MDDR").forEach(button => {
            button.tabIndex = status === "active" ? 0 : -1;
        });
    });
};

syncSlidePositionsMDDR(activeIndexMDDR);

slidesMDDR.forEach(slide => {
    slide.addEventListener("click", event => {
        if (event.target.closest("button")) return;
        if (slide.dataset.status === "before") handleLeftClickMDDR();
        if (slide.dataset.status === "after") handleRightClickMDDR();
    });
});

const goToSlideMDDR = (nextIndex, direction) => {
    if (isAnimatingMDDR || nextIndex === activeIndexMDDR) return;

    isAnimatingMDDR = true;
    clearTimeout(autoplayTimerMDDR);
    loadSlideImageMDDR(slidesMDDR[nextIndex]);

    activeIndexMDDR = nextIndex;
    syncSlidePositionsMDDR(activeIndexMDDR, direction);

    setTimeout(() => {
        isAnimatingMDDR = false;
        warmSlideImagesMDDR(activeIndexMDDR);
        scheduleAutoplayMDDR(AUTOPLAY_INTERVAL_MDDR);
    }, SLIDE_DURATION_MDDR);
};

const handleLeftClickMDDR = () =>
    goToSlideMDDR((activeIndexMDDR - 1 + slidesMDDR.length) % slidesMDDR.length, "left");

const handleRightClickMDDR = () =>
    goToSlideMDDR((activeIndexMDDR + 1) % slidesMDDR.length, "right");

/* ── Autoplay ── */
const scheduleAutoplayMDDR = (delay) => {
    clearTimeout(autoplayTimerMDDR);
    if (!isInViewMDDR || document.hidden || reduceMotionMDDR.matches) return;
    autoplayTimerMDDR = setTimeout(handleRightClickMDDR, delay);
};

// first move happens 2s after the carousel appears on screen; pauses while it's out of view
new IntersectionObserver(
    (entries) => {
        isInViewMDDR = entries[entries.length - 1].isIntersecting;
        if (isInViewMDDR) {
            warmSlideImagesMDDR(activeIndexMDDR);
            scheduleAutoplayMDDR(AUTOPLAY_START_DELAY_MDDR);
        }
        else clearTimeout(autoplayTimerMDDR);
    }, {
        threshold: 0.15,
        rootMargin: "0px 0px -40px 0px"
    }
).observe(wrapperMDDR);

// pause while the browser tab is in the background
document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearTimeout(autoplayTimerMDDR);
    else scheduleAutoplayMDDR(AUTOPLAY_INTERVAL_MDDR);
});

/* ── Mobile Nav Toggle ── */

const navMDDR = document.querySelector("nav");

const handleNavToggleMDDR = () => {
    navMDDR.dataset.transitionable = "true";
    navMDDR.dataset.toggled = navMDDR.dataset.toggled === "true" ? "false" : "true";
};

window.matchMedia("(max-width: 800px)").onchange = (e) => {
    navMDDR.dataset.transitionable = "false";
    navMDDR.dataset.toggled = "false";
};

/* ── Intersection Observer: smooth entrance ── */

const observerMDDR = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                wrapperMDDR.classList.add("visible-MDDR");
                observerMDDR.unobserve(wrapperMDDR);
            }
        });
    }, {
        threshold: 0.15,
        rootMargin: "0px 0px -40px 0px"
    }
);

if (wrapperMDDR.getBoundingClientRect().top < window.innerHeight * 0.85) {
    wrapperMDDR.classList.add("visible-MDDR");
} else {
    observerMDDR.observe(wrapperMDDR);
}

let resizeTimerMDDR;
window.addEventListener("resize", () => {
    clearTimeout(resizeTimerMDDR);
    resizeTimerMDDR = setTimeout(() => {
        if (!wrapperMDDR.classList.contains("visible-MDDR")) {
            const rect = wrapperMDDR.getBoundingClientRect();
            if (rect.top < window.innerHeight * 0.85) {
                wrapperMDDR.classList.add("visible-MDDR");
                observerMDDR.unobserve(wrapperMDDR);
            }
        }
    }, 200);
});

/* ── Keyboard navigation ── */
document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") handleLeftClickMDDR();
    if (e.key === "ArrowRight") handleRightClickMDDR();
});










(function () {
  function setCassetteArchiveError(container, message) {
    if (!container) return;
    container.classList.add("ca-archive-error");
    container.classList.remove("ca-archive-ready");
    const title = container.querySelector(".ca-archive-loading-title");
    const detail = container.querySelector(".ca-archive-loading-detail");
    const hud = container.querySelector(".ca-archive-hud");
    if (title) title.textContent = "The archive could not start";
    if (detail) detail.textContent = message;
    if (hud) hud.textContent = message;
  }

  async function initCassetteArchive(container) {
    if (!container || container.dataset.caInitialized) return;
    container.dataset.caInitialized = '1';

    /* ─────────────────────────────────────────────────────────────────────
       HOW TO CUSTOMIZE
       1) SONGS — last two values of each row in D
       2) BACKGROUND PHOTO — --ca-bg-image in cassette-archive.css
       3) STICKERS — STICKER_SRC below
       4) BACK GIFS — BACK_GIF_SRC below, one per tape.
            ⚠ Animated .gif files WILL animate.
            ⚠ .jpeg / .png are single-frame — they CANNOT animate.
       5) SHELL — SMOKE (lower = more transparent)
       6) STICKER_SHADOW
       7) SOUND — set FLIP_SOUND_SRC to your own local flip/insert sound.
          If empty or missing, a synthesized click plays instead.
          TAPE_SOUNDS=false disables all synthesized sounds.
       ───────────────────────────────────────────────────────────────────── */
    const SMOKE = .35, STICKER_SHADOW = .26, TAPE_SOUNDS = true;

    // ▼▼ FLIP SOUND — drop your own file here (e.g. 'sound/cassette-insert.mp3')
    const FLIP_SOUND_SRC = '';

    // title, artist, year, genre, minutes, plastic, paper, ink, accent, publication, quote, stars, tracks, audio, accent2
    const D = [
      ['Moonlight', 'Castlebeat', 2024, 'Bedroom pop', 4, '#23243a', '#f3e9d8', '#2a2b45', '#e8a97e', 'Tapes of Love', 'A moonlight fell way under the stars.', 5, 12, 'sound/CASTLEBEAT - Moonlight (Official Video) (1).mp3', '#9a8bd8'],
      ['A Vision of You', 'April June', 2021, 'Dream pop', 3, '#3b4a7a', '#f4efe4', '#2b3560', '#e8c987', 'Dial Magazine', 'Floating somewhere between sleep and a dream.', 4.5, 10, 'sound/a vision of you.mp3', '#b8a8e0'],
      ['What Would I Do', 'Mrs Magic', 2014, 'Indie pop', 4, '#4a3d2a', '#ece0c8', '#3a2f1f', '#c9a45c', 'Rewind Quarterly', 'A question that hangs in the air like clouds.', 4, 14, 'sound/What Would I Do.mp3', '#9bbf7a'],
      ['Prism', 'Sonia & Castlebeat', 2025, 'Dream pop', 4, '#1f4a45', '#e8f0e6', '#173834', '#9fd8a8', 'Tapes of silence', 'Light bending through a fractured heart.', 4.5, 9, 'sound/music.mp3', '#7ed6c0'],
      ['Second Chance', 'Aestheticvibes', 2021, 'Indie', 3, '#4b2e5e', '#f0e2ee', '#3a2148', '#d68fd6', 'it wont last', 'No second chances, or so they said.', 4, 11, 'sound/Aestheticvibeys - Second Chance ♪.mp3', '#ff8fa3'],
      ['Dreams Tonite', 'Alvvays', 2017, 'Dream pop', 3, '#5a3a4e', '#f2e6e2', '#432a3a', '#e8998a', 'Are not real.', 'Visions you wish were real, but are not.', 5, 10, 'sound/Alvvays - Dreams Tonite [Official Video].mp3', '#e8b8c8'],
      ['Dream Ivory', 'Dream, Ivory', 2019, 'Dream pop', 3, '#16283d', '#e4ecf2', '#10202f', '#7fc4e8', 'Slice of silence', 'Recorded at 3 a.m., kept forever.', 4.5, 8, 'sound/Dream, Ivory - Dream, Ivory.mp3', '#a8d8e8'],
      ['The Less I Know the Better', 'Tame Impala', 2015, 'Psychedelic pop', 4, '#6e1f4a', '#f7e3d4', '#4a1230', '#ff7a3d', 'Los Santos Tapes', 'Sometimes the truth is better left unsaid.', 5, 12, 'sound/Tame Impala - The Less I Know The Better (Audio).mp3', '#e8467c'],
      ['Can I Call You Tonight?', 'Dayglow', 2018, 'Indie pop', 5, '#2e4a52', '#f2e8d8', '#1f343a', '#e8b06a', 'Tapes of Love', 'A phone call that could change everything.', 4.5, 10, 'sound/Dayglow - Can I Call You Tonight (Lyrics).mp3', '#7ec8c8']
    ];

    // ▼▼ BACK IMAGES — one per tape. Animated .gif works; .jpeg/.png are static.
    const BACK_GIF_SRC = [
      'assets/download (7).jpeg', 'assets/download (10).jpeg', 'assets/download.gif', 'assets/✨.jpeg', 'assets/_.jpeg',
      'assets/download (13).jpeg', 'assets/download (9).jpeg', 'assets/download (1).gif', 'assets/download (14).jpeg'
    ];

    const qEl = s => container.querySelector(s);
    const canvas = qEl('.ca-archive-canvas');
    const hudEl = qEl('.ca-archive-hud');
    const idx = qEl('.ca-archive-index');
    const loadingDetailEl = qEl('.ca-archive-loading-detail');
    if (loadingDetailEl) loadingDetailEl.textContent = "Loading the 3D engine and preparing the tapes.";
    const n = D.length, cl = (v, a, b) => Math.min(b, Math.max(a, v));

    if (!window.THREE) {
      setCassetteArchiveError(container, "The 3D engine could not be loaded. Check your connection and try again.");
      return;
    }
    let R;
    try {
      R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      setCassetteArchiveError(container, "WebGL is unavailable in this browser.");
      return;
    }

    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    R.outputEncoding = THREE.sRGBEncoding;
    R.toneMapping = THREE.ACESFilmicToneMapping;
    R.toneMappingExposure = 1.08;
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;

    const bg = () => {
      const c = getComputedStyle(container).backgroundColor;
      const valid = c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent' ? c : '#dcdad3';
      return new THREE.Color(valid).convertSRGBToLinear();
    };
    const col = h => new THREE.Color(h).convertSRGBToLinear();
    const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 1, 60), root = new THREE.Group();
    S.fog = new THREE.Fog(bg(), 19, 28);
    S.add(root);

    /* ═══════════════════════════════════════════════════════════════════
       STUDIO LIGHTING & PHYSICAL SHADOW RIG
       ═══════════════════════════════════════════════════════════════════ */
    S.add(new THREE.HemisphereLight(0xf6f7fb, 0x403b36, .52));

    const key = new THREE.DirectionalLight(0xfff1de, 1.35);
    key.position.set(-5.5, 8.5, 12.0);
    key.target = root;
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -7.5;
    key.shadow.camera.right = 7.5;
    key.shadow.camera.top = 7.5;
    key.shadow.camera.bottom = -7.5;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 32;
    key.shadow.bias = -0.00045;
    key.shadow.normalBias = 0.016;
    key.shadow.radius = 2.4;
    S.add(key);

    const rim = new THREE.DirectionalLight(0x9ec9ff, .82);
    rim.position.set(7.5, 4.2, -7.5);
    rim.target = root;
    S.add(rim);

    const bounce = new THREE.DirectionalLight(0xffd7b0, .40);
    bounce.position.set(4.5, -6.0, 7.5);
    bounce.target = root;
    S.add(bounce);

    const sheenLight = new THREE.PointLight(0xfff7ea, .55, 18, 1.5);
    sheenLight.position.set(0, 1.2, 4.5);
    S.add(sheenLight);

    try {
      const ec = document.createElement('canvas'); ec.width = 1024; ec.height = 512; const x = ec.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 0, 512);
      gr.addColorStop(0, '#e8ecf2');
      gr.addColorStop(.32, '#8d929c');
      gr.addColorStop(.50, '#3e3c3a');
      gr.addColorStop(.52, '#262422');
      gr.addColorStop(.82, '#191817');
      gr.addColorStop(1, '#0f0e0e');
      x.fillStyle = gr; x.fillRect(0, 0, 1024, 512);
      x.save();
      x.shadowColor = '#fff8ee'; x.shadowBlur = 48; x.fillStyle = '#fffaf0';
      x.fillRect(90, 72, 210, 74);
      x.fillStyle = '#dcebff'; x.shadowColor = '#cde4ff'; x.shadowBlur = 38;
      x.fillRect(650, 58, 270, 48);
      x.fillStyle = '#ffffff'; x.shadowColor = '#ffffff'; x.shadowBlur = 18;
      x.fillRect(42, 190, 940, 9);
      x.fillRect(420, 118, 140, 34);
      x.fillStyle = 'rgba(255,214,170,.75)'; x.shadowBlur = 28;
      x.fillRect(140, 330, 220, 26);
      x.restore();
      const et = new THREE.CanvasTexture(ec); et.mapping = THREE.EquirectangularReflectionMapping; et.encoding = THREE.sRGBEncoding;
      const pg = new THREE.PMREMGenerator(R); pg.compileEquirectangularShader();
      S.environment = pg.fromEquirectangular(et).texture; et.dispose(); pg.dispose();
    } catch (_) {}

    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => S.fog.color.copy(bg()));
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    await Promise.race([
      Promise.all([document.fonts.load('italic 80px "Instrument Serif"'), document.fonts.load('600 24px "Inter Tight"')]),
      new Promise(r => setTimeout(r, 1500))
    ]).catch(() => 0);

    /* ═══════════════════════════════════════════════════════════════════
       TAPE SOUNDS
       ═══════════════════════════════════════════════════════════════════ */
    let AC = null;
    function audioCtx() {
      if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
      if (AC && AC.state === 'suspended') AC.resume().catch(() => {});
      return AC;
    }
    function playTapeSound(kind) {
      if (!TAPE_SOUNDS) return;
      const ctx = audioCtx(); if (!ctx) return;
      const t0 = ctx.currentTime;
      const master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);

      const click = (tAt, freq, gAmt) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(freq, tAt);
        o.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.35), tAt + 0.02);
        g.gain.setValueAtTime(gAmt, tAt);
        g.gain.exponentialRampToValueAtTime(0.0008, tAt + 0.035);
        o.connect(g).connect(master);
        o.start(tAt); o.stop(tAt + 0.05);
      };

      if (kind === 'play') {
        click(t0, 1400, 0.14);
        const whine = ctx.createOscillator(), wg = ctx.createGain();
        whine.type = 'sawtooth';
        whine.frequency.setValueAtTime(2400, t0 + 0.02);
        whine.frequency.exponentialRampToValueAtTime(500, t0 + 0.42);
        wg.gain.setValueAtTime(0, t0 + 0.02);
        wg.gain.linearRampToValueAtTime(0.065, t0 + 0.06);
        wg.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.5);
        whine.connect(wg).connect(master);
        whine.start(t0 + 0.02); whine.stop(t0 + 0.55);
        const nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
        const nd = nb.getChannelData(0);
        for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
        const ns = ctx.createBufferSource(); ns.buffer = nb;
        const nf = ctx.createBiquadFilter();
        nf.type = 'bandpass'; nf.Q.value = 1.6;
        nf.frequency.setValueAtTime(2200, t0);
        nf.frequency.exponentialRampToValueAtTime(700, t0 + 0.5);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0, t0);
        ng.gain.linearRampToValueAtTime(0.055, t0 + 0.06);
        ng.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.5);
        ns.connect(nf).connect(ng).connect(master);
        ns.start(t0); ns.stop(t0 + 0.55);
      } else if (kind === 'flip') {
        click(t0, 900, 0.10);
        click(t0 + 0.09, 1100, 0.08);
      } else if (kind === 'stop') {
        click(t0, 700, 0.09);
      }
    }

    let flipAudio = null;
    if (FLIP_SOUND_SRC) {
      flipAudio = new Audio(FLIP_SOUND_SRC);
      flipAudio.preload = 'auto';
      flipAudio.volume = 0.55;
    }
    function playFlipSound() {
      if (flipAudio) {
        try { flipAudio.currentTime = 0; } catch (_) {}
        flipAudio.play().catch(() => { playTapeSound('flip'); });
      } else {
        playTapeSound('flip');
      }
    }

    /* ═══════════════════════════════════════════════════════════════════
       STICKER IMAGES
       ═══════════════════════════════════════════════════════════════════ */
    const STICKER_SRC = {
      moon: 'assets/Firefly_RemoveBackground.png',
      star: 'assets/Firefly_RemoveBackground.png',
      eye: 'assets/64ceb6fa-610a-4e6d-992d-21ea0182d3f3_removalai_preview.png',
      cloud: 'assets/b931e7b0-ec69-467d-b421-973276d87ba1_removalai_preview.png',
      prism: 'assets/f99906e1-fa7a-4609-8d14-f17ca0ec85c9_removalai_preview.png',
      heart: 'assets/580f2ba7-87a4-4b84-ad35-87c5bab8f9d6_removalai_preview.png',
      flower: 'assets/3bb10e44-90fd-41cc-b802-bb5f629ed7d7_removalai_preview.png',
      guitar: 'assets/7e1ba4d5-21e5-4a5a-9faf-bca08e0ca3cb_removalai_preview.png',
      palm: 'assets/11264496-2cb2-4310-b1a7-ca6f87471eaf_removalai_preview.png',
      phone: 'assets/160b3ff1-8c09-4aed-a8e7-738a5c5f716d_removalai_preview.png',
      gta: 'assets/c52ca584-0055-4657-b1b5-5da19adb2c8a_removalai_preview.png',
      barcode: 'assets/b931e7b0-ec69-467d-b421-973276d87ba1_removalai_preview.png',
      circle: 'assets/9f697c7e-88aa-44b6-b0bc-7030fcc3431c_removalai_preview.png',
    };
    function cleanSticker(img) {
      try {
        const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        const id = x.getImageData(0, 0, w, h), p = id.data;
        for (let k = 3; k < p.length; k += 4) { const a = p[k]; p[k] = a < 28 ? 0 : a > 200 ? 255 : ((a - 28) * 255 / 172) | 0; }
        x.putImageData(id, 0, 0); return c;
      } catch (e) { return img; }
    }
    const STICKER_IMG = {};
    await Promise.all(Object.entries(STICKER_SRC).map(([k, src]) => new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { STICKER_IMG[k] = cleanSticker(img); resolve(); };
      img.onerror = () => { console.warn('[sticker] could not load:', k); resolve(); };
      img.src = src;
    })));

    /* ═══════════════════════════════════════════════════════════════════
       BACK IMAGES (scoped inside the widget container, never document.body)
       ═══════════════════════════════════════════════════════════════════ */
    const BACK_HOST = document.createElement('div');
    BACK_HOST.className = 'ca-archive-gif-host';
    BACK_HOST.setAttribute('aria-hidden', 'true');
    BACK_HOST.style.cssText = 'position:absolute;top:0;left:0;width:2px;height:2px;overflow:visible;pointer-events:none;z-index:0;';
    container.appendChild(BACK_HOST);

    const BACK_IMG = [];
    await Promise.all(BACK_GIF_SRC.map((src, idx_) => new Promise(res => {
      if (!src) { BACK_IMG[idx_] = null; return res(); }
      const img = new Image();
      img.onload = () => {
        BACK_IMG[idx_] = img;
        img.style.cssText = 'position:absolute;top:0;left:0;width:2px;height:2px;opacity:0.01;pointer-events:none;transform:translateZ(0);will-change:transform;';
        BACK_HOST.appendChild(img);
        res();
      };
      img.onerror = () => {
        console.warn('[back] failed to load:', src);
        BACK_IMG[idx_] = null; res();
      };
      img.src = src;
    })));

    // ---------- label artwork helpers ----------
    const Q = (container.clientWidth || window.innerWidth) > 700 ? 1.5 : 1.25;
    const U = 102.4, X = x => 512 + x * U, Y = y => 328 - y * U, SF = '"Inter Tight",Arial,sans-serif', TP = Math.PI * 2, LX = 2.62, LY = 1.5, LY_BACK = 2.14;
    const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
    const hexA = (h, a) => { const v = parseInt(h.slice(1), 16); return 'rgba(' + ((v >> 16) & 255) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + a + ')'; };
    function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

    function frontTopCurvePath(c) {
      c.beginPath();
      c.moveTo(X(-4.38), Y(1.80));
      c.quadraticCurveTo(X(-4.38), Y(1.94), X(-4.26), Y(2.04));
      c.bezierCurveTo(X(-3.55), Y(2.64), X(-2.35), Y(2.93), X(-.95), Y(2.94));
      c.lineTo(X(.95), Y(2.94));
      c.bezierCurveTo(X(2.35), Y(2.93), X(3.55), Y(2.64), X(4.26), Y(2.04));
      c.quadraticCurveTo(X(4.38), Y(1.94), X(4.38), Y(1.80));
    }
    function frontLabelPath(c) {
      c.beginPath();
      c.moveTo(X(0), Y(2.94));
      c.lineTo(X(.95), Y(2.94));
      c.bezierCurveTo(X(2.35), Y(2.93), X(3.55), Y(2.64), X(4.26), Y(2.04));
      c.quadraticCurveTo(X(4.38), Y(1.94), X(4.38), Y(1.80));
      c.lineTo(X(4.38), Y(-.24));
      c.quadraticCurveTo(X(4.38), Y(-.44), X(4.18), Y(-.44));
      c.lineTo(X(3.44), Y(-.44));
      c.bezierCurveTo(X(3.08), Y(-.44), X(3.02), Y(-.10), X(2.76), Y(.01));
      c.bezierCurveTo(X(2.42), Y(.14), X(1.96), Y(.17), X(1.48), Y(.165));
      c.bezierCurveTo(X(.92), Y(.16), X(.46), Y(.102), X(0), Y(.102));
      c.bezierCurveTo(X(-.46), Y(.102), X(-.92), Y(.16), X(-1.48), Y(.165));
      c.bezierCurveTo(X(-1.96), Y(.17), X(-2.42), Y(.14), X(-2.76), Y(.01));
      c.bezierCurveTo(X(-3.02), Y(-.10), X(-3.08), Y(-.44), X(-3.44), Y(-.44));
      c.lineTo(X(-4.18), Y(-.44));
      c.quadraticCurveTo(X(-4.38), Y(-.44), X(-4.38), Y(-.24));
      c.lineTo(X(-4.38), Y(1.80));
      c.quadraticCurveTo(X(-4.38), Y(1.94), X(-4.26), Y(2.04));
      c.bezierCurveTo(X(-3.55), Y(2.64), X(-2.35), Y(2.93), X(-.95), Y(2.94));
      c.closePath();
    }

    // ---------- animated "gif" canvas per tape (front) ----------
    function makeBg(i) { const c = document.createElement('canvas'); c.width = 300; c.height = 100; return { c, x: c.getContext('2d'), w: 300, h: 100, style: i % 9 }; }
    function paintBg(bgObj, t, d) {
      const c = bgObj.x, w = bgObj.w, h = bgObj.h, s = bgObj.style, ac = d[8], ac2 = d[14] || d[8], pa = d[6];
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
      c.fillStyle = pa; c.fillRect(0, 0, w, h);
      let g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, hexA(ac, .20)); g.addColorStop(1, hexA(ac2, .20));
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      if (s === 0) {
        const mx = w * .72, my = h * .32, r = 14;
        const rg = c.createRadialGradient(mx, my, 2, mx, my, r * 3.2);
        rg.addColorStop(0, 'rgba(255,242,212,.85)'); rg.addColorStop(1, 'rgba(255,242,212,0)');
        c.fillStyle = rg; c.beginPath(); c.arc(mx, my, r * 3.2, 0, TP); c.fill();
        c.fillStyle = 'rgba(255,250,235,.9)'; c.beginPath(); c.arc(mx, my, r, 0, TP); c.fill();
        for (let j = 0; j < 34; j++) {
          const x = (j * 97.3) % w, y = (j * 53.7) % h, tw = .35 + .65 * Math.abs(Math.sin(t * 1.3 + j));
          c.fillStyle = 'rgba(255,255,255,' + (tw * .55) + ')'; c.fillRect(x, y, 1.4, 1.4);
        }
      } else if (s === 1) {
        for (let j = 0; j < 5; j++) {
          const x = w * (.5 + .44 * Math.sin(t * .24 + j * 1.7)), y = h * (.5 + .4 * Math.cos(t * .19 + j * 1.3)), r = 18 + 11 * Math.sin(t * .4 + j);
          const rg = c.createRadialGradient(x, y, 0, x, y, r);
          rg.addColorStop(0, j % 2 ? 'rgba(255,228,190,.55)' : 'rgba(204,194,255,.55)');
          rg.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = rg; c.beginPath(); c.arc(x, y, r, 0, TP); c.fill();
        }
      } else if (s === 2) {
        for (let j = 0; j < 26; j++) {
          const x = (j * 41.7 + Math.sin(t * .5 + j) * 12) % w, y = (h - ((t * 11 + j * 7) % (h + 10))), a = .12 + .32 * Math.abs(Math.sin(t * .8 + j));
          c.fillStyle = 'rgba(255,232,194,' + a + ')'; c.fillRect(x, y, 1.7, 1.7);
        }
        const g2 = c.createLinearGradient(0, h * .55, 0, h); g2.addColorStop(0, 'rgba(255,206,148,0)'); g2.addColorStop(1, 'rgba(255,198,140,.22)');
        c.fillStyle = g2; c.fillRect(0, h * .55, w, h * .45);
      } else if (s === 3) {
        c.save(); c.globalCompositeOperation = 'screen';
        for (let j = 0; j < 4; j++) {
          const off = ((t * 16 + j * 72) % (w + 140)) - 70;
          const gg = c.createLinearGradient(off, 0, off + 54, h);
          gg.addColorStop(0, 'rgba(255,255,255,0)');
          gg.addColorStop(.5, j % 2 ? 'rgba(202,255,222,.30)' : 'rgba(255,240,204,.30)');
          gg.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = gg; c.beginPath(); c.moveTo(off, 0); c.lineTo(off + 54, 0); c.lineTo(off + 96, h); c.lineTo(off + 42, h); c.closePath(); c.fill();
        }
        c.restore();
      } else if (s === 4) {
        for (let j = 0; j < 7; j++) {
          const x = w * (.5 + .42 * Math.sin(t * .34 + j * 2.1)), y = h * (.5 + .34 * Math.cos(t * .29 + j * 1.6)), r = 10 + 6 * Math.sin(t * .6 + j);
          const rg = c.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
          rg.addColorStop(0, 'rgba(255,228,255,.6)');
          rg.addColorStop(.72, 'rgba(212,144,222,.34)');
          rg.addColorStop(1, 'rgba(212,144,222,0)');
          c.fillStyle = rg; c.beginPath(); c.arc(x, y, r, 0, TP); c.fill();
        }
      } else if (s === 5) {
        for (let k = 0; k < 3; k++) {
          c.beginPath();
          for (let x = 0; x <= w; x += 4) {
            const y = h * (.34 + k * .18) + Math.sin(x * .04 + t * 1.1 + k) * 6 * Math.sin(t * .3 + k);
            x ? c.lineTo(x, y) : c.moveTo(x, y);
          }
          c.strokeStyle = k % 2 ? 'rgba(255,222,202,.34)' : 'rgba(222,202,255,.34)'; c.lineWidth = 1.7; c.stroke();
        }
      } else if (s === 6) {
        for (let j = 0; j < 6; j++) {
          const x = w * (j / 5) + Math.sin(t * .4 + j) * 10;
          const gg = c.createLinearGradient(x, 0, x, h);
          gg.addColorStop(0, 'rgba(184,232,255,0)');
          gg.addColorStop(.5, 'rgba(184,232,255,.22)');
          gg.addColorStop(1, 'rgba(144,184,255,0)');
          c.fillStyle = gg; c.fillRect(x - 6, 0, 12, h);
        }
      } else if (s === 7) {
        const g2 = c.createLinearGradient(0, 0, 0, h);
        g2.addColorStop(0, 'rgba(60,10,70,0)');
        g2.addColorStop(.55, 'rgba(232,62,120,.30)');
        g2.addColorStop(1, 'rgba(255,142,60,.42)');
        c.fillStyle = g2; c.fillRect(0, 0, w, h);
        const sx = w * .62, sy = h * .6, sr = 22;
        const sg = c.createRadialGradient(sx, sy, 2, sx, sy, sr * 2.2);
        sg.addColorStop(0, 'rgba(255,222,142,.8)'); sg.addColorStop(1, 'rgba(255,122,80,0)');
        c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, sr * 2.2, 0, TP); c.fill();
        c.save(); c.beginPath(); c.arc(sx, sy, sr, 0, TP); c.clip();
        c.fillStyle = 'rgba(255,182,112,.9)'; c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
        c.fillStyle = 'rgba(82,20,72,.5)';
        for (let k = 0; k < 5; k++) c.fillRect(sx - sr, sy - sr + k * 8 + ((t * 6) % 8), sr * 2, 3);
        c.restore();
        c.strokeStyle = 'rgba(255,142,202,.35)'; c.lineWidth = 1;
        for (let k = 0; k < 5; k++) { const y = h * .76 + k * k * 2.3; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
        for (let k = 0; k < 9; k++) { const x = (k - 4) * 22 + Math.sin(t * .3) * 2; c.beginPath(); c.moveTo(w / 2 + x * .4, h * .76); c.lineTo(w / 2 + x * 1.8, h); c.stroke(); }
      } else {
        for (let k = 0; k < 4; k++) {
          const p = ((t * .4 + k * .25) % 1), r = p * w * .5;
          c.beginPath(); c.arc(w * .35, h * .5, r, 0, TP);
          c.strokeStyle = 'rgba(255,222,172,' + (0.34 * (1 - p)) + ')'; c.lineWidth = 2; c.stroke();
        }
        for (let j = 0; j < 14; j++) {
          const x = (j * 61.7) % w, y = h * (.5 + .44 * Math.sin(t * .6 + j));
          c.fillStyle = 'rgba(255,232,182,.4)'; c.beginPath(); c.arc(x, y, 1.7, 0, TP); c.fill();
        }
      }
    }

    // =====================================================================
    // PROCEDURAL TEXTURES
    // =====================================================================
    const paperTile = (() => {
      const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s;
      const c = cv.getContext('2d'), r = rnd(8123);
      const img = c.createImageData(s, s);
      for (let i = 0; i < img.data.length; i += 4) {
        const light = Math.random() > .55;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = light ? 255 : 0;
        img.data[i + 3] = light ? 14 : 22;
      }
      c.putImageData(img, 0, 0);
      for (let j = 0; j < 220; j++) {
        const x = r() * s, y = r() * s, len = 6 + r() * 26, ang = r() * Math.PI * 2;
        c.strokeStyle = r() > .5 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.09)';
        c.lineWidth = .5 + r() * .7;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); c.stroke();
      }
      return cv;
    })();

    const plasticPebbleTile = (() => {
      const s = 192, cv = document.createElement('canvas'); cv.width = cv.height = s;
      const c = cv.getContext('2d'), r = rnd(9931);
      for (let j = 0; j < 820; j++) {
        const x = r() * s, y = r() * s, rad = .7 + r() * 2.4;
        c.fillStyle = 'rgba(255,255,255,' + (.05 + r() * .10) + ')';
        c.beginPath(); c.arc(x, y, rad, 0, TP); c.fill();
        c.fillStyle = 'rgba(0,0,0,' + (.06 + r() * .10) + ')';
        c.beginPath(); c.arc(x + rad * .65, y + rad * .65, rad * .85, 0, TP); c.fill();
      }
      return cv;
    })();

    const meshTile = (() => {
      const k = document.createElement('canvas'); k.width = k.height = 16;
      const c = k.getContext('2d');
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1;
      c.beginPath();
      for (let i = -16; i < 32; i += 4) { c.moveTo(i, 0); c.lineTo(i + 16, 16); c.moveTo(i + 16, 0); c.lineTo(i, 16); }
      c.stroke();
      return k;
    })();

    const brushedMetalTex = (() => {
      const k = document.createElement('canvas'); k.width = 256; k.height = 256;
      const c = k.getContext('2d'), r = rnd(4421);
      c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y++) {
        const v = 110 + Math.floor(r() * 46);
        c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, 256, 1);
      }
      for (let i = 0; i < 280; i++) {
        const v = r() > .5 ? 175 : 85, x = r() * 256, y = r() * 256, w = 20 + r() * 120;
        c.fillStyle = `rgba(${v},${v},${v},.35)`; c.fillRect(x, y, w, .8);
      }
      const t = new THREE.CanvasTexture(k);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
      return t;
    })();

    const latheTurnedTex = (() => {
      const k = document.createElement('canvas'); k.width = 256; k.height = 256;
      const c = k.getContext('2d'), r = rnd(7183);
      c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256);
      for (let rad = 4; rad < 180; rad += 1.8) {
        const v = 105 + Math.floor(r() * 52);
        c.strokeStyle = `rgba(${v},${v},${v},.45)`; c.lineWidth = 1;
        c.beginPath(); c.arc(128, 128, rad, 0, TP); c.stroke();
      }
      const t = new THREE.CanvasTexture(k);
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      return t;
    })();

    function normalFromCanvas(src, strength) {
      const w = src.width, h = src.height;
      const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
      const out = document.createElement('canvas'); out.width = w; out.height = h;
      const oc = out.getContext('2d'); const od = oc.createImageData(w, h);
      const L = (x, y) => { x = (x + w) % w; y = (y + h) % h; const i = (y * w + x) * 4; return (sd[i] * .3 + sd[i + 1] * .59 + sd[i + 2] * .11) / 255; };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dx = (L(x + 1, y) - L(x - 1, y)) * strength;
        const dy = (L(x, y + 1) - L(x, y - 1)) * strength;
        const nx = -dx, ny = dy, nz = 1;
        const len = Math.hypot(nx, ny, nz);
        const i = (y * w + x) * 4;
        od.data[i] = ((nx / len) * .5 + .5) * 255;
        od.data[i + 1] = ((ny / len) * .5 + .5) * 255;
        od.data[i + 2] = ((nz / len) * .5 + .5) * 255;
        od.data[i + 3] = 255;
      }
      oc.putImageData(od, 0, 0);
      return out;
    }

    const WAFFLE = (() => {
      const k = document.createElement('canvas'); k.width = k.height = 12; const c = k.getContext('2d');
      c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(0, 0, 12, 1.5); c.fillRect(0, 0, 1.5, 12);
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, 1.5, 12, 1.5); c.fillRect(1.5, 0, 1.5, 12); return k;
    })();

    const WN = (() => {
      const k = document.createElement('canvas'); k.width = k.height = 48; const c = k.getContext('2d');
      c.fillStyle = '#707070'; c.fillRect(0, 0, 48, 48); c.fillStyle = '#909090';
      for (let y = 0; y < 48; y += 12) for (let x = 0; x < 48; x += 12) c.fillRect(x + 2, y + 2, 10, 10);
      const t = new THREE.CanvasTexture(normalFromCanvas(k, 3)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.1, 2.1); t.anisotropy = 4; return t;
    })();

    const makeFaceNormal = (back) => {
      const k = document.createElement('canvas'); k.width = 1024; k.height = 656; const c = k.getContext('2d');
      c.fillStyle = '#7c7c7c'; c.fillRect(0, 0, 1024, 656); c.fillStyle = '#909090';
      for (let y = 0; y < 656; y += 12) for (let x = 0; x < 1024; x += 12) c.fillRect(x + 2, y + 2, 10, 10);
      if (back) {
        c.fillStyle = '#949494'; rr(c, X(-4.05) - 9, Y(2.64) - 5, 5.05 * U + 18, 2.16 * U + 15, 22); c.fill();
        c.fillStyle = '#868686'; rr(c, X(-4.05), Y(2.64), 5.05 * U, 2.16 * U, 16); c.fill();
        c.save(); c.translate(X(3.92), Y(-0.98)); c.rotate(-Math.PI / 2);
        c.font = '600 12.5px ' + SF; c.textAlign = 'center'; c.textBaseline = 'middle';
        const l1 = "This music collection is part of", l2 = "Shawn's best at heart jams";
        c.fillStyle = '#505050'; c.fillText(l1, -0.8, -8.8); c.fillText(l2, -0.8, 8.2);
        c.fillStyle = '#b0b0b0'; c.fillText(l1, 0.8, -7.2); c.fillText(l2, 0.8, 9.8);
        c.fillStyle = '#6b6b6b'; c.fillText(l1, 0, -8); c.fillText(l2, 0, 9);
        c.restore();
      } else {
        c.fillStyle = '#8c8c8c'; frontLabelPath(c); c.fill();
      }
      c.fillStyle = '#5c5c5c'; c.beginPath(); c.moveTo(X(-3.2), Y(-1.75)); c.lineTo(X(3.2), Y(-1.75)); c.lineTo(X(3.55), Y(-3.02)); c.lineTo(X(-3.55), Y(-3.02)); c.closePath(); c.fill();
      c.strokeStyle = '#484848'; c.lineWidth = 4;
      [-1, 1].forEach(s => { c.beginPath(); c.moveTo(X(s * 3.26), Y(-2.05)); c.lineTo(X(s * 3.38), Y(-2.72)); c.stroke(); });
      c.fillStyle = '#4a4a4a'; rr(c, X(-3.1), Y(-2.93), 6.2 * U, .05 * U, 3); c.fill();
      c.strokeStyle = '#929292'; c.lineWidth = 4; c.beginPath(); c.moveTo(X(-3.55), Y(-3.095)); c.lineTo(X(3.55), Y(-3.095)); c.stroke();
      c.strokeStyle = '#9c9c9c'; c.lineWidth = 9; rr(c, X(-2.9), Y(.1), 5.8 * U, 1.5 * U, .6 * U); c.stroke();
      c.lineWidth = 7; [-1, 1].forEach(s => {
        rr(c, X(s * 1.4) - 18.4, Y(-2.55) - 23.5, 36.8, 47, 9); c.stroke(); c.beginPath(); c.arc(X(s * 2.4), Y(-2.78), .2 * U + 3, 0, TP); c.stroke();
        c.lineWidth = 4; [.3, .15].forEach(r => { c.beginPath(); c.arc(X(s * 3.95), Y(-2.55), r * U, 0, TP); c.stroke(); }); c.lineWidth = 7;
      });
      c.fillStyle = '#505050'; c.beginPath(); c.arc(X(0), Y(-2.1), .26 * U, 0, TP); c.fill();
      [[-4.55, 2.72], [4.55, 2.72], [-4.55, -2.72], [4.55, -2.72]].forEach(([x, y]) => {
        const a = X(x), b = Y(y), g = c.createRadialGradient(a, b, 0, a, b, 20);
        g.addColorStop(0, '#d0d0d0'); g.addColorStop(1, '#808080'); c.strokeStyle = '#a8a8a8'; c.lineWidth = 5; c.beginPath(); c.arc(a, b, 20, 0, TP); c.stroke();
        c.fillStyle = g; c.beginPath(); c.arc(a, b, 14, 0, TP); c.fill();
      });
      const t = new THREE.CanvasTexture(normalFromCanvas(k, 2.4)); t.anisotropy = 4; return t;
    };
    const FN = makeFaceNormal(false), FN_back = makeFaceNormal(true);

    // ---------- themed sticker sets per tape ----------
    const TAPE_STICKERS = [
      ['moon', 'star'], ['eye', 'cloud'], ['circle', 'guitar'], ['prism', 'star'], ['flower', 'flower'],
      ['heart', 'moon'], ['cloud', 'prism'], ['gta', 'palm'], ['phone', 'star'],
    ];

    const zones = [
      { x: 122, y: 404, s: 122 }, { x: 902, y: 404, s: 122 },
      { x: 205, y: 112, s: 76 }, { x: 750, y: 102, s: 76 },
      { x: 98, y: 528, s: 88 }, { x: 926, y: 528, s: 88 },
    ];
    const backZones = [{ x: 718, y: 246, s: 98 }, { x: 862, y: 246, s: 98 }];
    const backSingleZone = { x: 790, y: 246, s: 112 };
    const sizeMult = side => (side === 1 ? 1.18 : 1.15);

    function drawStickerWithAdhesion(ctx, img, size) {
      const pad = Math.ceil(size * 0.1);
      const T = Math.ceil(size + pad * 2);
      const tmp = document.createElement('canvas');
      tmp.width = tmp.height = T;
      const tc = tmp.getContext('2d');
      const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, sc = size / Math.max(iw, ih), w = iw * sc, h = ih * sc;
      tc.drawImage(img, pad + (size - w) / 2, pad + (size - h) / 2, w, h);
      tc.globalCompositeOperation = 'source-atop';
      tc.globalAlpha = 0.5; tc.fillStyle = tc.createPattern(plasticPebbleTile, 'repeat'); tc.fillRect(0, 0, T, T);
      tc.globalAlpha = 0.3; tc.fillStyle = tc.createPattern(paperTile, 'repeat'); tc.fillRect(0, 0, T, T);
      const hi = tc.createLinearGradient(0, 0, 0, T);
      hi.addColorStop(0, 'rgba(255,255,255,.2)'); hi.addColorStop(.4, 'rgba(255,255,255,0)');
      tc.globalAlpha = 1; tc.fillStyle = hi; tc.fillRect(0, 0, T, T);
      ctx.save();
      if (STICKER_SHADOW) { ctx.shadowColor = 'rgba(0,0,0,' + STICKER_SHADOW + ')'; ctx.shadowBlur = Math.max(1.5, size * .02); ctx.shadowOffsetY = size * .01; }
      ctx.drawImage(tmp, -pad, -pad);
      ctx.restore();
    }

    function drawStickersLayer(ctx, d, i, side) {
      const r = rnd(i * 137 + side * 71 + 5);
      const themed = TAPE_STICKERS[i] || ['star', 'circle'];
      const count = 1 + (r() > .4 ? 1 : 0);
      const used = new Set();
      for (let k = 0; k < count; k++) {
        let z;
        if (side === 1) {
          z = (count === 1) ? backSingleZone : backZones[k % backZones.length];
        } else {
          let zi, tries = 0;
          do { zi = Math.floor(r() * zones.length); tries++; } while (used.has(zi) && tries < 12);
          used.add(zi);
          z = zones[zi];
        }
        const type = themed[k] || themed[0];
        const img = STICKER_IMG[type];
        if (!img) continue;
        const size = z.s * (0.95 + r() * 0.12) * sizeMult(side);
        const rot = (r() - 0.5) * (side === 1 ? 0.28 : 0.45);
        const dx = (r() - 0.5) * (side === 1 ? 6 : 10);
        const dy = (r() - 0.5) * (side === 1 ? 6 : 10);
        ctx.save();
        ctx.translate(z.x + dx, z.y + dy);
        ctx.rotate(rot);
        ctx.translate(-size / 2, -size / 2);
        drawStickerWithAdhesion(ctx, img, size);
        ctx.restore();
      }
    }

    function drawScratches(ctx, seed, region, count, style) {
      const r = rnd(seed);
      for (let j = 0; j < count; j++) {
        const x = region.x + r() * region.w;
        const y = region.y + r() * region.h;
        const len = 4 + r() * 34;
        const ang = (r() - .5) * .8 + (r() > .5 ? 0 : Math.PI);
        ctx.strokeStyle = r() > .5 ? 'rgba(255,255,255,' + (style.light) + ')' : 'rgba(0,0,0,' + (style.dark) + ')';
        ctx.lineWidth = .3 + r() * .9;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }
    }

    function drawEvenScratches(ctx, seed, style) {
      const r = rnd(seed);
      const cols = 16, rows = 10;
      const cw = 1024 / cols, ch = 656 / rows;
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          if (r() > 0.62) continue;
          const x = gx * cw + r() * cw;
          const y = gy * ch + r() * ch;
          const len = 5 + r() * 28;
          const ang = (r() - .5) * .9 + (r() > .5 ? 0 : Math.PI);
          ctx.strokeStyle = r() > .5 ? 'rgba(255,255,255,' + style.light + ')' : 'rgba(0,0,0,' + style.dark + ')';
          ctx.lineWidth = .3 + r() * .85;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
          ctx.stroke();
        }
      }
    }

    function c_arc(c, x, y, r) { c.arc(x, y, r, 0, TP); c.stroke(); }

    function makeFace(d, i, side, bgObj) {
      const W = (1024 * Q) | 0, H = (656 * Q) | 0;
      const base = document.createElement('canvas'); base.width = W; base.height = H;
      const overlay = document.createElement('canvas'); overlay.width = W; overlay.height = H;
      const comp = document.createElement('canvas'); comp.width = W; comp.height = H;
      const bc = base.getContext('2d'); bc.scale(Q, Q);
      const oc = overlay.getContext('2d'); oc.scale(Q, Q);
      const cc = comp.getContext('2d');
      const [ti, ar, , , mn, pl, pa, ink, ac, pub, q] = d, ac2 = d[14] || ac;
      const lx = side ? X(-4.05) : X(-4.38), ly = side ? Y(2.64) : Y(2.94), pW = side ? 5.05 * U : 8.76 * U, pH = side ? 2.16 * U : 3.38 * U;
      const clipLabel = c => { if (side) rr(c, lx, ly, pW, pH, 16); else frontLabelPath(c); c.clip(); };

      bc.fillStyle = pl; bc.fillRect(0, 0, 1024, 656);
      bc.fillStyle = 'rgba(10,11,14,' + SMOKE + ')'; bc.fillRect(0, 0, 1024, 656);
      let g = bc.createLinearGradient(0, 0, 0, 656);
      g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.26)');
      bc.fillStyle = g; bc.fillRect(0, 0, 1024, 656);
      g = bc.createRadialGradient(512, 328, 170, 512, 328, 620);
      g.addColorStop(0, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(214,222,236,.16)');
      bc.fillStyle = g; bc.fillRect(0, 0, 1024, 656);
      g = bc.createLinearGradient(0, 0, 1024, 656);
      g.addColorStop(0, hexA(ac, .07)); g.addColorStop(1, hexA(ac2, .07));
      bc.fillStyle = g; bc.fillRect(0, 0, 1024, 656);
      bc.fillStyle = bc.createPattern(WAFFLE, 'repeat'); bc.fillRect(0, 0, 1024, 656);

      drawScratches(bc, i * 211 + side * 13 + 7, { x: 0, y: 0, w: 1024, h: 656 }, 70, { light: .16, dark: .12 });
      drawEvenScratches(bc, i * 317 + side * 41 + 11, { light: .14, dark: .10 });

      bc.fillStyle = 'rgba(214,222,236,.14)'; rr(bc, X(-3.6), Y(3.13), 7.2 * U, .2 * U, 5); bc.fill();
      [-1, 1].forEach(s => { rr(bc, X(s * 4.03) - 30, Y(3.13), 60, .2 * U, 3); bc.fillStyle = 'rgba(0,0,0,.35)'; bc.fill(); bc.strokeStyle = 'rgba(235,240,250,.3)'; bc.lineWidth = 2; bc.stroke(); });
      bc.save();
      bc.font = 'bold 11px "Inter Tight",Arial,sans-serif';
      bc.textAlign = 'center';
      bc.fillStyle = 'rgba(0,0,0,.36)';
      bc.fillText(side ? 'SIDE B · NR · TYPE II' : 'SIDE A · NR · TYPE II', 512, 23);
      bc.fillStyle = 'rgba(235,240,250,.30)';
      bc.fillText(side ? 'SIDE B · NR · TYPE II' : 'SIDE A · NR · TYPE II', 512, 22);
      bc.restore();

      if (side) {
        bc.save(); bc.translate(X(3.92), Y(-0.98)); bc.rotate(-Math.PI / 2);
        bc.font = '600 12.5px ' + SF; bc.textAlign = 'center'; bc.textBaseline = 'middle';
        const l1 = "This music collection is part of", l2 = "Shawn's best at heart jams";
        bc.fillStyle = 'rgba(0,0,0,.38)'; bc.fillText(l1, -0.7, -8.7); bc.fillText(l2, -0.7, 8.3);
        bc.fillStyle = 'rgba(255,255,255,.16)'; bc.fillText(l1, 0.7, -7.3); bc.fillText(l2, 0.7, 9.7);
        bc.fillStyle = 'rgba(255,255,255,.05)'; bc.fillText(l1, 0, -8); bc.fillText(l2, 0, 9);
        bc.restore();
      }

      bc.save();
      bc.beginPath();
      bc.moveTo(X(-3.2), Y(-1.75)); bc.lineTo(X(3.2), Y(-1.75));
      bc.lineTo(X(3.55), Y(-3.02)); bc.lineTo(X(-3.55), Y(-3.02));
      bc.closePath();
      bc.clip();
      bc.fillStyle = 'rgba(0,0,0,.58)'; bc.fillRect(0, 0, 1024, 656);
      bc.fillStyle = bc.createPattern(meshTile, 'repeat'); bc.fillRect(0, 0, 1024, 656);
      g = bc.createLinearGradient(0, Y(-1.75), 0, Y(-3.02));
      g.addColorStop(0, 'rgba(0,0,0,.36)');
      g.addColorStop(.25, 'rgba(255,255,255,.03)');
      g.addColorStop(.85, 'rgba(0,0,0,.22)');
      g.addColorStop(1, 'rgba(0,0,0,.48)');
      bc.fillStyle = g; bc.fillRect(0, 0, 1024, 656);
      [-1, 1].forEach(s => {
        bc.strokeStyle = 'rgba(0,0,0,.45)'; bc.lineWidth = 4;
        bc.beginPath(); bc.moveTo(X(s * 3.26), Y(-2.05)); bc.lineTo(X(s * 3.38), Y(-2.72)); bc.stroke();
        bc.strokeStyle = 'rgba(235,240,250,.14)'; bc.lineWidth = 1.5;
        bc.beginPath(); bc.moveTo(X(s * 3.24), Y(-2.05)); bc.lineTo(X(s * 3.36), Y(-2.72)); bc.stroke();
      });
      bc.restore();
      bc.beginPath();
      bc.moveTo(X(-3.2), Y(-1.75)); bc.lineTo(X(3.2), Y(-1.75));
      bc.lineTo(X(3.55), Y(-3.02)); bc.lineTo(X(-3.55), Y(-3.02));
      bc.closePath();
      bc.lineJoin = 'round'; bc.lineWidth = 4; bc.strokeStyle = 'rgba(235,240,250,.22)'; bc.stroke();

      bc.fillStyle = 'rgba(0,0,0,.7)'; bc.beginPath(); bc.arc(X(0), Y(-2.1), .26 * U, 0, TP); bc.fill();
      bc.strokeStyle = 'rgba(235,240,250,.22)'; bc.lineWidth = 3; bc.stroke();
      bc.strokeStyle = 'rgba(0,0,0,.5)'; bc.lineWidth = 8;
      [-1, 1].forEach(s => { rr(bc, X(s * 1.4) - 18.4, Y(-2.55) - 23.5, 36.8, 47, 9); bc.stroke(); bc.beginPath(); c_arc(bc, X(s * 2.4), Y(-2.78), .2 * U); });
      [-1, 1].forEach(s => {
        bc.strokeStyle = 'rgba(0,0,0,.45)'; bc.lineWidth = 5; bc.beginPath(); bc.arc(X(s * 3.95), Y(-2.55), .3 * U, 0, TP); bc.stroke();
        bc.strokeStyle = 'rgba(235,240,250,.24)'; bc.lineWidth = 2; bc.beginPath(); bc.arc(X(s * 3.95), Y(-2.55), .15 * U, 0, TP); bc.stroke();
        bc.fillStyle = 'rgba(0,0,0,.5)'; bc.beginPath(); bc.arc(X(s * 3.95), Y(-2.55), 4, 0, TP); bc.fill();
        bc.strokeStyle = 'rgba(235,240,250,.2)'; bc.lineWidth = 2; bc.beginPath(); bc.moveTo(X(s * 4.72), Y(-1.5)); bc.lineTo(X(s * 4.4), Y(-1.95)); bc.stroke();
      });

      [[-4.55, 2.72], [4.55, 2.72], [-4.55, -2.72], [4.55, -2.72]].forEach(([x, y], j) => {
        const a = X(x), b = Y(y), t = (j * 47 + i * 23 + side * 11) * Math.PI / 180;
        const wellG = bc.createRadialGradient(a, b, 2, a, b, 20);
        wellG.addColorStop(0, 'rgba(0,0,0,.32)');
        wellG.addColorStop(.7, 'rgba(0,0,0,.6)');
        wellG.addColorStop(1, 'rgba(0,0,0,.75)');
        bc.fillStyle = wellG;
        bc.beginPath(); bc.arc(a, b, 20, 0, TP); bc.fill();
        bc.strokeStyle = 'rgba(235,240,250,.36)';
        bc.lineWidth = 1.8;
        bc.beginPath(); bc.arc(a, b, 18, 0, TP); bc.stroke();
        const hg = bc.createRadialGradient(a - 4, b - 5, 1, a, b, 14);
        hg.addColorStop(0, '#fafaf6');
        hg.addColorStop(.45, '#b2b2ac');
        hg.addColorStop(.85, '#6a6a64');
        hg.addColorStop(1, '#3a3a36');
        bc.fillStyle = hg;
        bc.beginPath(); bc.arc(a, b, 14, 0, TP); bc.fill();
        bc.strokeStyle = '#0a0a0e';
        bc.lineWidth = 2.6; bc.lineCap = 'round';
        bc.beginPath();
        [0, 1.5708].forEach(o => {
          bc.moveTo(a - 8.5 * Math.cos(t + o), b - 8.5 * Math.sin(t + o));
          bc.lineTo(a + 8.5 * Math.cos(t + o), b + 8.5 * Math.sin(t + o));
        });
        bc.stroke();
        bc.strokeStyle = 'rgba(255,255,255,.24)';
        bc.lineWidth = .7;
        bc.beginPath();
        [0, 1.5708].forEach(o => {
          bc.moveTo(a - 8.5 * Math.cos(t + o), b - 8.5 * Math.sin(t + o) - .9);
          bc.lineTo(a + 8.5 * Math.cos(t + o), b + 8.5 * Math.sin(t + o) - .9);
        });
        bc.stroke();
      });

      if (side) {
        const padX = lx - 9, padY = ly - 5, padW = pW + 18, padH = pH + 15, padR = 22;
        bc.save();
        bc.shadowColor = 'rgba(0,0,0,.6)'; bc.shadowBlur = 12; bc.shadowOffsetY = 4;
        bc.fillStyle = pl; rr(bc, padX, padY, padW, padH, padR); bc.fill();
        bc.restore();
        bc.save();
        rr(bc, padX, padY, padW, padH, padR); bc.clip();
        bc.fillStyle = 'rgba(10,11,14,' + SMOKE + ')'; bc.fillRect(padX, padY, padW, padH);
        const padG = bc.createLinearGradient(0, padY, 0, padY + padH);
        padG.addColorStop(0, 'rgba(255,255,255,.24)');
        padG.addColorStop(.15, 'rgba(255,255,255,.05)');
        padG.addColorStop(.5, 'rgba(0,0,0,.02)');
        padG.addColorStop(1, 'rgba(0,0,0,.38)');
        bc.fillStyle = padG; bc.fillRect(padX, padY, padW, padH);
        rr(bc, padX + 5, padY + 5, padW - 10, padH - 10, padR - 4);
        bc.strokeStyle = 'rgba(0,0,0,.22)'; bc.lineWidth = 1; bc.stroke();
        bc.restore();
        rr(bc, padX + 0.7, padY + 0.7, padW - 1.4, padH - 1.4, padR);
        bc.strokeStyle = 'rgba(255,255,255,.32)'; bc.lineWidth = 1.5; bc.stroke();
        rr(bc, padX + 1.8, padY + 1.8, padW - 3.6, padH - 3.6, padR - 1);
        bc.strokeStyle = 'rgba(0,0,0,.55)'; bc.lineWidth = 2; bc.stroke();
      }

      if (!side) {
        bc.strokeStyle = 'rgba(0,0,0,.35)'; bc.lineWidth = 10; rr(bc, X(-2.9), Y(.1), 5.8 * U, 1.5 * U, .6 * U); bc.stroke();
      }

      bc.save();
      if (side) {
        bc.shadowColor = 'rgba(0,0,0,.5)'; bc.shadowBlur = 8; bc.shadowOffsetY = 2;
        bc.fillStyle = pa; rr(bc, lx, ly, pW, pH, 16); bc.fill();
      } else {
        bc.shadowColor = 'rgba(0,0,0,.46)'; bc.shadowBlur = 16; bc.shadowOffsetY = 5;
        bc.fillStyle = pa; frontLabelPath(bc); bc.fill();
      }
      bc.restore();

      bc.strokeStyle = 'rgba(0,0,0,.30)';
      bc.lineWidth = 1.6;
      if (side) rr(bc, lx, ly, pW, pH, 16); else frontLabelPath(bc);
      bc.stroke();

      bc.save();
      clipLabel(bc);
      const cornerPts = [[lx, ly], [lx + pW, ly], [lx, ly + pH], [lx + pW, ly + pH]];
      cornerPts.forEach(([cx, cy]) => {
        const cg = bc.createRadialGradient(cx, cy, 0, cx, cy, 58);
        cg.addColorStop(0, 'rgba(0,0,0,.14)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        bc.fillStyle = cg;
        bc.fillRect(cx - 58, cy - 58, 116, 116);
      });
      g = bc.createLinearGradient(0, ly, 0, ly + pH); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(0,0,0,.1)'); bc.fillStyle = g; bc.fillRect(lx, ly, pW, pH);
      bc.restore();

      if (side) {
        bc.save();
        rr(bc, lx, ly, pW, pH, 16); bc.clip();
        let sG = bc.createLinearGradient(0, ly, 0, ly + 8);
        sG.addColorStop(0, 'rgba(0,0,0,.45)'); sG.addColorStop(1, 'rgba(0,0,0,0)');
        bc.fillStyle = sG; bc.fillRect(lx, ly, pW, 8);
        sG = bc.createLinearGradient(lx, 0, lx + 8, 0);
        sG.addColorStop(0, 'rgba(0,0,0,.35)'); sG.addColorStop(1, 'rgba(0,0,0,0)');
        bc.fillStyle = sG; bc.fillRect(lx, ly, 8, pH);
        sG = bc.createLinearGradient(0, ly + pH - 4, 0, ly + pH);
        sG.addColorStop(0, 'rgba(255,255,255,0)'); sG.addColorStop(1, 'rgba(255,255,255,.10)');
        bc.fillStyle = sG; bc.fillRect(lx, ly + pH - 4, pW, 4);
        sG = bc.createLinearGradient(lx + pW - 4, 0, lx + pW, 0);
        sG.addColorStop(0, 'rgba(255,255,255,0)'); sG.addColorStop(1, 'rgba(255,255,255,.08)');
        bc.fillStyle = sG; bc.fillRect(lx + pW - 4, ly, 4, pH);
        bc.restore();
        bc.strokeStyle = 'rgba(0,0,0,.4)'; bc.lineWidth = 14; rr(bc, X(-2.9), Y(.1), 5.8 * U, 1.5 * U, .6 * U); bc.stroke();
      }

      const grainPat = oc.createPattern(paperTile, 'repeat');
      oc.save(); clipLabel(oc);
      oc.fillStyle = grainPat; oc.globalAlpha = .65; oc.fillRect(lx, ly, pW, pH); oc.globalAlpha = 1;
      oc.restore();

      oc.save(); clipLabel(oc);
      drawScratches(oc, i * 97 + side * 31 + 3, { x: lx, y: ly, w: pW, h: pH }, 22, { light: .09, dark: .06 });
      oc.restore();

      const rg = oc.createLinearGradient(lx, 0, lx + pW, 0);
      rg.addColorStop(0, ac); rg.addColorStop(1, ac2);
      oc.save(); clipLabel(oc);
      if (side) {
        oc.fillStyle = rg; oc.fillRect(lx, ly, pW, 20);
      } else {
        frontTopCurvePath(oc);
        oc.strokeStyle = rg; oc.lineWidth = 36; oc.lineCap = 'round'; oc.lineJoin = 'round'; oc.stroke();
      }
      oc.restore();

      oc.save(); clipLabel(oc);
      oc.fillStyle = ac;
      if (side) {
        for (let j = 0; j < 9; j++) { const h = 10 + ((j * 37 + i * 53) % 28); oc.fillRect(lx + pW - 176 + j * 17, ly + pH - 14 - h, 10, h); }
      } else {
        for (let j = 0; j < 14; j++) { const h = 14 + ((j * 37 + i * 53) % 42); oc.fillRect(642 + j * 20.5, 302 - h, 12, h); }
      }
      oc.restore();

      const bigTxt = side ? '“' + q + '”' : ti;
      const txL = side ? lx + 20 : 148, txR = side ? lx + pW - 20 : 876, maxW = side ? pW - 44 : 460;
      let titleFs = side ? 68 : 94;
      while (titleFs > (side ? 24 : 30)) { oc.font = 'italic ' + titleFs + 'px "Instrument Serif",Georgia,serif'; if (oc.measureText(bigTxt).width <= maxW) break; titleFs -= 4; }
      const lineW = side ? pW - 212 : 460;

      if (!side) {
        oc.save(); clipLabel(oc);
        oc.shadowColor = 'rgba(0,0,0,0)'; oc.shadowBlur = 0; oc.fillStyle = ink;
        oc.font = '600 23px ' + SF; oc.textAlign = 'left'; oc.fillText('FRONT', txL, 114);
        oc.textAlign = 'right'; oc.fillText('C-' + mn + '  Type II', txR, 114);
        oc.textAlign = 'left'; oc.font = 'italic ' + titleFs + 'px "Instrument Serif",Georgia,serif'; oc.fillText(bigTxt, txL, 194);
        oc.font = '600 24px ' + SF; oc.fillText(ar, txL, 238);
        oc.globalAlpha = .3; oc.fillStyle = ink;
        oc.fillRect(txL, 264, lineW, 2); oc.fillRect(txL, 288, lineW, 2); oc.globalAlpha = 1;
        oc.restore();
      }

      drawStickersLayer(oc, d, i, side);

      oc.save(); oc.shadowColor = 'rgba(0,0,0,.55)'; oc.shadowBlur = 12; oc.shadowOffsetY = 3; oc.fillStyle = '#08090a'; rr(oc, X(LX) - 152, Y(side ? LY_BACK : LY) - 55, 304, 110, 18); oc.fill(); oc.restore();

      const tex = new THREE.CanvasTexture(comp); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = R.capabilities.getMaxAnisotropy();
      const compose = (t = 0) => {
        cc.setTransform(1, 0, 0, 1, 0, 0); cc.clearRect(0, 0, W, H);
        cc.drawImage(base, 0, 0);
        cc.save(); cc.scale(Q, Q);
        clipLabel(cc);

        const gif = (side === 1) ? BACK_IMG[i] : null;
        cc.globalAlpha = gif ? .32 : .92;
        cc.drawImage(bgObj.c, lx, ly, pW, pH);
        cc.globalAlpha = .18; cc.fillStyle = pa; cc.fillRect(lx, ly, pW, pH);

        if (gif) {
          cc.globalAlpha = .88;
          cc.globalCompositeOperation = 'multiply';
          cc.drawImage(gif, lx, ly, pW, pH);
          cc.globalCompositeOperation = 'source-over';
          cc.globalAlpha = .12; cc.fillStyle = pa; cc.fillRect(lx, ly, pW, pH);
        }
        cc.globalAlpha = 1;
        cc.restore();
        cc.drawImage(overlay, 0, 0);

        if (side) {
          cc.save(); cc.scale(Q, Q);
          clipLabel(cc);
          const ph = (t * 0.13) % 1;
          const wg = cc.createLinearGradient(lx, ly + pH * 0.2, lx + pW, ly + pH * 0.8);
          for (let s = 0; s <= 14; s++) {
            const u = s / 14;
            const wave = 0.5 + 0.5 * Math.cos((u - ph) * TP * 1.25);
            const gAmt = Math.pow(wave, 0.42);
            const rC = Math.round(136 + (255 - 136) * gAmt);
            const gC = Math.round(139 + (255 - 139) * gAmt);
            const bC = Math.round(146 + (255 - 146) * gAmt);
            wg.addColorStop(u, `rgb(${rC},${gC},${bC})`);
          }
          cc.shadowColor = 'rgba(255,255,255,' + (0.58 + 0.26 * (0.5 + 0.5 * Math.sin(t * 0.85))) + ')';
          cc.shadowBlur = 10; cc.shadowOffsetX = 0; cc.shadowOffsetY = 0;
          cc.fillStyle = wg;
          cc.font = '600 21px ' + SF; cc.textAlign = 'left'; cc.fillText('BACK', txL, ly + 48);
          cc.textAlign = 'right'; cc.fillText('C-' + mn + '  Type II', txR, ly + 48);
          cc.textAlign = 'left'; cc.font = 'italic ' + titleFs + 'px "Instrument Serif",Georgia,serif'; cc.fillText(bigTxt, txL, ly + 116);
          cc.font = '600 21px ' + SF; cc.fillText(pub, txL, ly + 154);
          cc.shadowBlur = 5; cc.globalAlpha = .72;
          cc.fillRect(txL, ly + pH - 36, lineW, 2); cc.fillRect(txL, ly + pH - 18, lineW, 2);
          cc.globalAlpha = 1;
          cc.restore();
        }
        tex.needsUpdate = true;
      };
      return { tex, compose };
    }

    // ---------- cassette geometry ----------
    const rp = (P, w, h, r, cx, cy) => { const x = cx - w / 2, y = cy - h / 2; P.moveTo(x + r, y); P.lineTo(x + w - r, y); P.quadraticCurveTo(x + w, y, x + w, y + r); P.lineTo(x + w, y + h - r); P.quadraticCurveTo(x + w, y + h, x + w - r, y + h); P.lineTo(x + r, y + h); P.quadraticCurveTo(x, y + h, x, y + h - r); P.lineTo(x, y + r); P.quadraticCurveTo(x, y, x + r, y); return P; };
    const trapPath = (P, pad = 0) => { P.moveTo(-3.2 - pad, -1.75 + pad); P.lineTo(-3.55 - pad, -3.02 - pad); P.lineTo(3.55 + pad, -3.02 - pad); P.lineTo(3.2 + pad, -1.75 + pad); P.closePath(); return P; };
    const trapHoles = () => { const a = []; [-1, 1].forEach(s => { a.push(rp(new THREE.Path(), .36, .46, .08, s * 1.4, -2.55)); a.push(new THREE.Path().absarc(s * 2.4, -2.78, .2, 0, TP, true)); }); return a; };
    const outline = () => {
      const s = new THREE.Shape(), w = 4.75, W = 4.82, T = 3.2, B = -3.2, y = -1.2, r = .22;
      s.moveTo(-w + r, T); s.lineTo(w - r, T); s.quadraticCurveTo(w, T, w, T - r);
      s.lineTo(w, 1.65); s.lineTo(w - .14, 1.5); s.lineTo(w - .14, 1.05); s.lineTo(w, .9);
      s.lineTo(w, y + .06); s.lineTo(W, y - .02); s.lineTo(W, B + r); s.quadraticCurveTo(W, B, W - r, B);
      s.lineTo(3.75, B); s.lineTo(3.55, -3.115); s.lineTo(-3.55, -3.115); s.lineTo(-3.75, B);
      s.lineTo(-W + r, B); s.quadraticCurveTo(-W, B, -W, B + r); s.lineTo(-W, y - .02); s.lineTo(-w, y + .06);
      s.lineTo(-w, .9); s.lineTo(-w + .14, 1.05); s.lineTo(-w + .14, 1.5); s.lineTo(-w, 1.65);
      s.lineTo(-w, T - r); s.quadraticCurveTo(-w, T, -w + r, T);
      return s;
    };
    const bodyShape = () => { const s = outline(); s.holes.push(rp(new THREE.Path(), 5.8, 1.5, .6, 0, -.65)); s.holes.push(trapPath(new THREE.Path(), .075)); return s; };
    const labShape = () => { const s = outline(); s.holes.push(rp(new THREE.Path(), 5.8, 1.5, .6, 0, -.65)); s.holes.push(trapPath(new THREE.Path(), 0)); return s; };
    const bodyG = new THREE.ExtrudeGeometry(bodyShape(), { depth: 1.15, bevelThickness: .1, bevelSize: .07, bevelSegments: 5, curveSegments: 24 }); bodyG.translate(0, 0, -.575);
    const labG = new THREE.ShapeGeometry(labShape(), 24), lp = labG.attributes.position, lu = labG.attributes.uv;
    for (let j = 0; j < lp.count; j++) lu.setXY(j, lp.getX(j) / 10 + .5, lp.getY(j) / 6.4 + .5);
    const trapFloorShape = () => { const s = trapPath(new THREE.Shape(), 0); trapHoles().forEach(h => s.holes.push(h)); return s; };
    const trapFloorG = new THREE.ShapeGeometry(trapFloorShape(), 20), tfp = trapFloorG.attributes.position, tfu = trapFloorG.attributes.uv;
    for (let j = 0; j < tfp.count; j++) tfu.setXY(j, tfp.getX(j) / 10 + .5, tfp.getY(j) / 6.4 + .5);
    const trapWallShape = (() => { const s = trapPath(new THREE.Shape(), .05); s.holes.push(trapPath(new THREE.Path(), 0)); return s; })();
    const trapWallG = new THREE.ExtrudeGeometry(trapWallShape, { depth: .135, bevelEnabled: false, curveSegments: 8 });
    const lockDetentG = new THREE.BoxGeometry(.09, .44, .08);
    const lockBottomBarG = new THREE.BoxGeometry(.68, .06, .06);
    const lockCenterBarG = new THREE.BoxGeometry(1.75, .06, .06);

    const glG = new THREE.ShapeGeometry(rp(new THREE.Shape(), 5.9, 1.6, .62, 0, -.65), 28);
    {
      const gp = glG.attributes.position, gu = glG.attributes.uv;
      for (let j = 0; j < gp.count; j++) gu.setXY(j, (gp.getX(j) + 2.95) / 5.9, (gp.getY(j) + 1.45) / 1.6);
    }
    const bezelShape = rp(new THREE.Shape(), 5.96, 1.66, .64, 0, -.65);
    bezelShape.holes.push(rp(new THREE.Path(), 5.74, 1.44, .56, 0, -.65));
    const windowBezelG = new THREE.ExtrudeGeometry(bezelShape, { depth: .06, bevelThickness: .02, bevelSize: .02, bevelSegments: 3, curveSegments: 24 });
    windowBezelG.translate(0, 0, -.03);

    const spG = new THREE.CylinderGeometry(1, 1, .86, 72);
    const hs = new THREE.Shape().absarc(0, 0, .46, 0, TP, false), hh = new THREE.Path();
    for (let k = 0; k < 6; k++) [[-13, .31], [-8, .2], [8, .2], [13, .31], [24, .31], [36, .31]].forEach(([a, r], j) => {
      const t = (k * 60 + a) * Math.PI / 180, x = r * Math.cos(t), y = r * Math.sin(t);
      k || j ? hh.lineTo(x, y) : hh.moveTo(x, y);
    });
    hs.holes.push(hh); const hubG = new THREE.ExtrudeGeometry(hs, { depth: .22, bevelEnabled: false, curveSegments: 64 }); hubG.translate(0, 0, -.11);
    const hubCollarG = new THREE.TorusGeometry(.36, .032, 10, 36);

    const capT = (() => {
      const k = document.createElement('canvas'); k.width = k.height = 256; const c = k.getContext('2d');
      c.fillStyle = '#1b0f09'; c.fillRect(0, 0, 256, 256);
      for (let r = 10; r < 126; r += 1.9) {
        const shade = 0.08 + 0.16 * Math.abs(Math.sin(r * 1.85));
        c.strokeStyle = 'rgba(204,136,88,' + shade + ')'; c.lineWidth = 1.05;
        c.beginPath(); c.arc(128, 128, r, 0, TP); c.stroke();
      }
      for (let a = 0; a < 6; a++) {
        const ang = a * Math.PI / 3;
        c.strokeStyle = 'rgba(255,215,180,.08)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(128 + 14 * Math.cos(ang), 128 + 14 * Math.sin(ang)); c.lineTo(128 + 124 * Math.cos(ang), 128 + 124 * Math.sin(ang)); c.stroke();
      }
      const rg = c.createRadialGradient(128, 128, 28, 128, 128, 128);
      rg.addColorStop(0, 'rgba(0,0,0,.45)'); rg.addColorStop(.5, 'rgba(255,210,170,.08)'); rg.addColorStop(1, 'rgba(0,0,0,.52)');
      c.fillStyle = rg; c.fillRect(0, 0, 256, 256);
      c.fillStyle = 'rgba(0,0,0,.52)';
      c.beginPath(); c.arc(128 + 58, 128, 5.5, 0, TP); c.fill();
      c.fillStyle = 'rgba(255,215,175,.24)';
      c.beginPath(); c.arc(128 + 58, 128, 8.5, 0, TP); c.fill();
      const t = new THREE.CanvasTexture(k); t.encoding = THREE.sRGBEncoding; return t;
    })();

    /* ══════════════════════════════════════════════════════════════════════
       ENGINEERED MECHANIZED CHASSIS, GEARS & REALISTIC TONED MATERIALS
       ══════════════════════════════════════════════════════════════════════ */
    function makeGearGeo(teeth, outerR, innerR, holeR, depth, spokes) {
      const s = new THREE.Shape();
      const step = TP / teeth;
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step, a1 = a0 + step * 0.18, a2 = a0 + step * 0.34, a3 = a0 + step * 0.66, a4 = a0 + step * 0.82;
        const pts = [
          [innerR * Math.cos(a0), innerR * Math.sin(a0)],
          [innerR * Math.cos(a1), innerR * Math.sin(a1)],
          [outerR * Math.cos(a2), outerR * Math.sin(a2)],
          [outerR * Math.cos(a3), outerR * Math.sin(a3)],
          [innerR * Math.cos(a4), innerR * Math.sin(a4)]
        ];
        pts.forEach(([x, y], j) => (!i && !j) ? s.moveTo(x, y) : s.lineTo(x, y));
      }
      s.closePath();
      if (holeR > 0) s.holes.push(new THREE.Path().absarc(0, 0, holeR, 0, TP, true));
      if (spokes) {
        const { count, rad, holeRad, offset } = spokes;
        for (let k = 0; k < count; k++) {
          const a = (offset || 0) + k * (TP / count);
          s.holes.push(new THREE.Path().absarc(rad * Math.cos(a), rad * Math.sin(a), holeRad, 0, TP, true));
        }
      }
      const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.011, bevelSegments: 2 });
      g.translate(0, 0, -depth / 2);
      return g;
    }

    const gearLargeG = makeGearGeo(18, 0.42, 0.34, 0.095, 0.16, { count: 4, rad: 0.228, holeRad: 0.044, offset: Math.PI / 4 });
    const gearMedG = makeGearGeo(12, 0.28, 0.22, 0.068, 0.16, { count: 4, rad: 0.145, holeRad: 0.026, offset: Math.PI / 4 });
    const gearSmallG = makeGearGeo(9, 0.20, 0.15, 0.050, 0.16, null);

    const centerSpiderGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.52, -1.82); s.lineTo(0.52, -1.82); s.lineTo(0.60, -1.08);
      s.quadraticCurveTo(0.58, -0.78, 0.36, -0.52); s.lineTo(0.36, -0.14);
      s.quadraticCurveTo(0.16, -0.02, 0.12, 0.30); s.lineTo(-0.12, 0.30);
      s.quadraticCurveTo(-0.16, -0.02, -0.36, -0.14); s.lineTo(-0.36, -0.52);
      s.quadraticCurveTo(-0.58, -0.78, -0.60, -1.08); s.closePath();
      const cut = new THREE.Path();
      cut.moveTo(-0.24, -1.56); cut.lineTo(0.24, -1.56); cut.lineTo(0.22, -1.08);
      cut.lineTo(0.08, -0.62); cut.lineTo(-0.08, -0.62); cut.lineTo(-0.22, -1.08); cut.closePath();
      s.holes.push(cut);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 });
      g.translate(0, 0, -0.045);
      return g;
    })();

    const centerFrontStrapGeo = (() => {
      const s = new THREE.Shape();
      rp(s, 0.62, 0.22, 0.10, 0, -0.32);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2 });
      g.translate(0, 0, -0.0275);
      return g;
    })();

    function makeSideChassisGeo(side) {
      const s = new THREE.Shape();
      const x = v => v * side;
      const pts = [
        [x(4.64), 2.84], [x(4.24), 2.84], [x(4.06), 1.10], [x(3.86), 0.72],
        [x(3.86), -0.45], [x(3.66), -1.08], [x(3.12), -1.56], [x(2.96), -2.18],
        [x(2.04), -2.06], [x(2.04), -2.42], [x(3.26), -2.84], [x(4.64), -2.84]
      ];
      if (side < 0) pts.reverse();
      pts.forEach(([px, py], i) => i ? s.lineTo(px, py) : s.moveTo(px, py));
      s.closePath();
      [1.85, 1.25].forEach(ly => { s.holes.push(new THREE.Path().absarc(x(4.36), ly, 0.13, 0, TP, true)); });
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.011, bevelSegments: 2 });
      g.translate(0, 0, -0.045);
      return g;
    }
    const sideChassisGeoL = makeSideChassisGeo(-1);
    const sideChassisGeoR = makeSideChassisGeo(1);

    const topTrussGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-4.62, 3.02); s.lineTo(4.62, 3.02); s.lineTo(4.62, 2.72); s.lineTo(1.20, 2.72);
      s.lineTo(0.85, 2.82); s.lineTo(-0.85, 2.82); s.lineTo(-1.15, 2.60); s.lineTo(-1.15, 0.80);
      s.lineTo(-1.60, 0.76); s.lineTo(-2.06, 1.22); s.lineTo(-2.06, 2.54); s.lineTo(-3.00, 2.54);
      s.lineTo(-3.20, 2.72); s.lineTo(-4.62, 2.72); s.closePath();
      [-3.6, -1.65, 1.85, 3.35].forEach(lx => {
        const slot = new THREE.Path(); rp(slot, 0.72, 0.11, 0.05, lx, 2.88); s.holes.push(slot);
      });
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.01, bevelSegments: 2 });
      g.translate(0, 0, -0.045);
      return g;
    })();

    const upperCenterBridgeGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.14, 2.84); s.lineTo(0.14, 2.84); s.lineTo(0.14, 0.24); s.lineTo(-0.14, 0.24); s.closePath();
      [2.25, 1.65, 1.05].forEach(ly => { s.holes.push(new THREE.Path().absarc(0, ly, 0.065, 0, TP, true)); });
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 });
      g.translate(0, 0, -0.04);
      return g;
    })();

    const lowerBayGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-3.45, -1.78); s.lineTo(3.45, -1.78); s.lineTo(3.45, -2.98); s.lineTo(1.28, -2.98);
      s.lineTo(1.12, -2.84); s.lineTo(-1.12, -2.84); s.lineTo(-1.28, -2.98); s.lineTo(-3.45, -2.98); s.closePath();
      [-1, 1].forEach(side => {
        s.holes.push(new THREE.Path().absarc(side * 2.40, -2.78, 0.21, 0, TP, true));
        const gpin = new THREE.Path(); rp(gpin, 0.36, 0.44, 0.08, side * 1.40, -2.55); s.holes.push(gpin);
      });
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.01, bevelSegments: 2 });
      g.translate(0, 0, -0.045);
      return g;
    })();

    const capstanG_inner = new THREE.CylinderGeometry(0.11, 0.11, 0.72, 20);
    const rollerG_inner = new THREE.CylinderGeometry(0.15, 0.15, 0.56, 22);
    const rollerFlangeG = new THREE.CylinderGeometry(0.22, 0.22, 0.055, 22);
    const axlePinG = new THREE.CylinderGeometry(0.048, 0.048, 0.42, 12);
    const bearingCollarG = new THREE.CylinderGeometry(0.095, 0.095, 0.24, 16);
    const standoffG = new THREE.CylinderGeometry(0.16, 0.16, 1.12, 20);
    const screwHeadMicroG = new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12);
    const hingePinG = new THREE.CylinderGeometry(0.08, 0.08, 0.38, 14);
    const crankPinG = new THREE.CylinderGeometry(0.045, 0.045, 0.28, 12);
    const rodEyeG = new THREE.CylinderGeometry(0.068, 0.068, 0.09, 14);
    const crankRodG = new THREE.BoxGeometry(1.426, 0.055, 0.065); crankRodG.translate(0.713, 0, 0);
    const rockerTabG = new THREE.BoxGeometry(0.36, 0.07, 0.11); rockerTabG.translate(0.18, 0, 0);
    const hingeArmG = new THREE.BoxGeometry(0.92, 0.085, 0.14); hingeArmG.translate(0.40, 0, 0);
    const tensionArmG = new THREE.BoxGeometry(0.66, 0.07, 0.13); tensionArmG.translate(0.28, 0, 0);
    const leafSpringG = new THREE.BoxGeometry(2.35, 0.042, 0.28);
    const springPostG = new THREE.CylinderGeometry(0.075, 0.085, 0.36, 14);
    const pressurePadG = new THREE.BoxGeometry(0.46, 0.085, 0.32);
    const headShieldG = new THREE.BoxGeometry(0.56, 0.34, 0.36);
    const headCoreG = new THREE.BoxGeometry(0.22, 0.24, 0.42);
    const headCoilG = new THREE.CylinderGeometry(0.075, 0.075, 0.22, 14);
    const glowG_inner = new THREE.PlaneGeometry(5.4, 1.7);

    const gunmetalChassisM = new THREE.MeshStandardMaterial({ color: 0x2a2f37, roughness: 0.44, metalness: 0.80, roughnessMap: brushedMetalTex, bumpMap: brushedMetalTex, bumpScale: 0.008, envMapIntensity: 1.1 });
    const darkAnodizedM = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.56, metalness: 0.62, roughnessMap: brushedMetalTex, bumpMap: brushedMetalTex, bumpScale: 0.006, envMapIntensity: 0.9 });
    const steelM_inner = new THREE.MeshStandardMaterial({ color: 0xbec6cf, roughness: 0.26, metalness: 0.92, roughnessMap: brushedMetalTex, bumpMap: brushedMetalTex, bumpScale: 0.005, envMapIntensity: 1.35 });
    const brassM_inner = new THREE.MeshStandardMaterial({ color: 0xc99c4a, roughness: 0.28, metalness: 0.88, roughnessMap: latheTurnedTex, bumpMap: latheTurnedTex, bumpScale: 0.006, envMapIntensity: 1.3 });
    const bronzeM_inner = new THREE.MeshStandardMaterial({ color: 0x9b7450, roughness: 0.34, metalness: 0.85, roughnessMap: latheTurnedTex, bumpMap: latheTurnedTex, bumpScale: 0.006, envMapIntensity: 1.2 });
    const bluedSteelM = new THREE.MeshStandardMaterial({ color: 0x3b506b, roughness: 0.22, metalness: 0.92, envMapIntensity: 1.4 });
    const copperM_inner = new THREE.MeshStandardMaterial({ color: 0xb6683e, roughness: 0.30, metalness: 0.86, roughnessMap: brushedMetalTex, envMapIntensity: 1.25 });
    const nickelHeadM = new THREE.MeshStandardMaterial({ color: 0x8f97a0, roughness: 0.22, metalness: 0.90, roughnessMap: brushedMetalTex, envMapIntensity: 1.35 });
    const padM_inner = new THREE.MeshStandardMaterial({ color: 0x161413, roughness: 0.92, metalness: 0.05 });

    const ribbonTexBase = (() => {
      const k = document.createElement('canvas'); k.width = 128; k.height = 32;
      const c = k.getContext('2d');
      c.fillStyle = '#24140c'; c.fillRect(0, 0, 128, 32);
      for (let x = 0; x < 128; x += 16) {
        c.fillStyle = 'rgba(255,205,165,0.12)'; c.fillRect(x, 0, 6, 32);
        c.fillStyle = 'rgba(0,0,0,0.24)'; c.fillRect(x + 8, 0, 4, 32);
      }
      c.fillStyle = 'rgba(255,220,185,0.20)';
      c.fillRect(0, 2, 128, 2); c.fillRect(0, 28, 128, 2);
      const t = new THREE.CanvasTexture(k);
      t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
      return t;
    })();

    function makeTapeRibbon(tex) {
      const W = 0.21, N = 7;
      const pos = new Float32Array(N * 2 * 3), uv = new Float32Array(N * 2 * 2), idxArr = [];
      for (let i = 0; i < N - 1; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idxArr.push(a, b, c, b, d, c); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(idxArr);
      const mat = new THREE.MeshStandardMaterial({ map: tex, color: 0x4f2c1a, roughness: 0.36, metalness: 0.32, side: THREE.DoubleSide, envMapIntensity: 1.0 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true; mesh.receiveShadow = true;

      const update = (r1, r2) => {
        const pts = [
          [-1.9 + r1 * Math.cos(-2.82), -0.65 + r1 * Math.sin(-2.82)],
          [-4.10, -2.56], [-3.92, -2.74], [0.00, -2.83], [3.92, -2.74], [4.10, -2.56],
          [1.9 + r2 * Math.cos(-0.32), -0.65 + r2 * Math.sin(-0.32)]
        ];
        let dist = 0;
        const pA = geo.attributes.position, uA = geo.attributes.uv;
        for (let i = 0; i < N; i++) {
          if (i > 0) dist += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          pA.setXYZ(i * 2, pts[i][0], pts[i][1], -W);
          pA.setXYZ(i * 2 + 1, pts[i][0], pts[i][1], W);
          uA.setXY(i * 2, dist * 1.4, 0);
          uA.setXY(i * 2 + 1, dist * 1.4, 1);
        }
        pA.needsUpdate = true; uA.needsUpdate = true; geo.computeVertexNormals();
      };
      update(0.99, 0.99);
      return { mesh, update };
    }

    const glowTex_inner = (() => {
      const k = document.createElement('canvas'); k.width = k.height = 128;
      const c = k.getContext('2d');
      const grd = c.createRadialGradient(64, 64, 2, 64, 64, 64);
      grd.addColorStop(0, 'rgba(255,215,175,0.28)'); grd.addColorStop(0.45, 'rgba(255,180,140,0.09)'); grd.addColorStop(1, 'rgba(255,180,140,0)');
      c.fillStyle = grd; c.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(k); t.encoding = THREE.sRGBEncoding; return t;
    })();
    const glowM_inner = new THREE.MeshBasicMaterial({ map: glowTex_inner, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.45 });

    const opticalGlassMat = new THREE.ShaderMaterial({
      uniforms: {
        uKeyDir: { value: new THREE.Vector3(-5.5, 8.5, 12.0).normalize() },
        uRimDir: { value: new THREE.Vector3(7.5, 4.2, -7.5).normalize() },
        uSheenPos: { value: new THREE.Vector3(0, 1.2, 4.5) }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uKeyDir;
        uniform vec3 uRimDir;
        uniform vec3 uSheenPos;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec2 vUv;
        void main() {
          vec3 N = normalize(vWorldNormal);
          if (!gl_FrontFacing) N = -N;
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
          float fresnel = 0.04 + 0.96 * pow(1.0 - ndotv, 3.6);
          vec3 R = reflect(-V, N);
          float diag = R.x * 0.72 + R.y * 0.69;
          float softbox1 = smoothstep(0.18, 0.36, diag) * (1.0 - smoothstep(0.42, 0.62, diag));
          float softbox2 = smoothstep(-0.55, -0.42, diag) * (1.0 - smoothstep(-0.36, -0.22, diag));
          float skyCurve = smoothstep(-0.2, 0.85, R.y) * 0.14;
          vec3 Hkey = normalize(uKeyDir + V);
          float specKey = pow(max(dot(N, Hkey), 0.0), 210.0) * 1.15;
          float sheenKey = pow(max(dot(N, Hkey), 0.0), 28.0) * 0.14;
          vec3 Hsheen = normalize(normalize(uSheenPos - vWorldPos) + V);
          float specSheen = pow(max(dot(N, Hsheen), 0.0), 120.0) * 0.55;
          vec2 dEdge = abs(vUv - 0.5) * 2.0;
          float boxDist = max(dEdge.x, dEdge.y);
          float rimGlow = smoothstep(0.86, 0.995, boxDist);
          float tickBand = step(0.46, vUv.y) * step(vUv.y, 0.54);
          float longTickBand = step(0.42, vUv.y) * step(vUv.y, 0.58);
          float gx = (vUv.x - 0.22) / 0.56;
          float inTicks = step(0.0, gx) * step(gx, 1.0);
          float fineTick = (1.0 - smoothstep(0.0, 0.06, abs(fract(gx * 20.0) - 0.5))) * tickBand * inTicks;
          float majorTick = (1.0 - smoothstep(0.0, 0.05, abs(fract(gx * 4.0) - 0.5))) * longTickBand * inTicks;
          float etched = max(fineTick * 0.18, majorTick * 0.28);
          float edgeDark = smoothstep(0.25, 1.0, abs(vUv.y - 0.5) * 2.0);
          float tintA = 0.22 + 0.06 * edgeDark;
          vec3 tintCol = vec3(0.030, 0.036, 0.050);
          vec3 refl = vec3(0.86, 0.93, 1.0) * (fresnel * 0.44 + skyCurve)
                    + vec3(1.0, 0.98, 0.94) * (softbox1 * (0.14 + fresnel * 0.42) + softbox2 * 0.06)
                    + vec3(1.0, 0.97, 0.92) * (specKey + sheenKey + specSheen)
                    + vec3(0.82, 0.92, 1.0) * (rimGlow * 0.24)
                    + vec3(0.92, 0.96, 1.0) * etched;
          float reflA = fresnel * 0.28 + softbox1 * 0.13 + softbox2 * 0.05 +
                        specKey * 0.70 + sheenKey * 0.26 + specSheen * 0.42 +
                        rimGlow * 0.20 + etched * 0.60;
          float alpha = clamp(tintA + reflA, 0.22, 0.90);
          vec3 finalCol = clamp((tintCol * tintA + refl) / max(alpha, 0.001), 0.0, 1.0);
          gl_FragColor = vec4(finalCol, alpha);
        }
      `,
      transparent: true, depthWrite: false, side: THREE.FrontSide
    });

    const windowBezelM = new THREE.MeshPhysicalMaterial({ color: 0x16191e, roughness: 0.08, metalness: 0.15, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.8 });
    const hubM = new THREE.MeshStandardMaterial({ color: col('#ece5d6'), roughness: .36, metalness: .06, roughnessMap: latheTurnedTex, envMapIntensity: .85 });
    const spM = new THREE.MeshStandardMaterial({ color: col('#241209'), roughness: .32, metalness: .24, envMapIntensity: .85 });
    const capM = new THREE.MeshStandardMaterial({ map: capT, roughness: .28, metalness: .22, envMapIntensity: 1.05 });

    const makeRoughnessMap = (back) => {
      const k = document.createElement('canvas'); k.width = 512; k.height = 328; const c = k.getContext('2d'), r = rnd(11); c.scale(.5, .5);
      c.fillStyle = 'rgb(255,77,0)'; c.fillRect(0, 0, 1024, 656);
      for (let j = 0; j < 220; j++) { c.strokeStyle = 'rgba(255,' + (r() > .5 ? 170 : 30) + ',0,' + (.08 + r() * .16) + ')'; c.lineWidth = 1 + r() * 2; c.beginPath(); const x = r() * 1024, y = r() * 656, a = r() * 6.3, l = 10 + r() * 70; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
      c.fillStyle = 'rgb(0,217,0)';
      if (back) rr(c, X(-4.05), Y(2.64), 5.05 * U, 2.16 * U, 16); else frontLabelPath(c);
      c.fill();
      const t = new THREE.CanvasTexture(k); t.anisotropy = 4; return t;
    };
    const RM = makeRoughnessMap(false), RM_back = makeRoughnessMap(true);

    const pm = m => new THREE.MeshPhysicalMaterial(Object.assign({ roughnessMap: RM, roughness: 1, clearcoatMap: RM, clearcoat: 1, clearcoatRoughness: .2, normalMap: FN, normalScale: new THREE.Vector2(.9, .9), clearcoatNormalMap: FN, clearcoatNormalScale: new THREE.Vector2(.9, .9), envMapIntensity: .95 }, m));
    const pmBack = m => new THREE.MeshPhysicalMaterial(Object.assign({ roughnessMap: RM_back, roughness: 1, clearcoatMap: RM_back, clearcoat: 1, clearcoatRoughness: .2, normalMap: FN_back, normalScale: new THREE.Vector2(.9, .9), clearcoatNormalMap: FN_back, clearcoatNormalScale: new THREE.Vector2(.9, .9), envMapIntensity: .95 }, m));

    /* ══════════════════════════════════════════════════════════════════════
       SUBTLE BREEZE WHOOSH & FLOWING LEAVES SYSTEM
       ══════════════════════════════════════════════════════════════════════ */
    const leafTex = (() => {
      const k = document.createElement('canvas'); k.width = 64; k.height = 128; const c = k.getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#eef3eb'); g.addColorStop(1, '#cfd9c8');
      c.fillStyle = g; c.fillRect(0, 0, 64, 128);
      c.strokeStyle = 'rgba(255,255,255,.48)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(32, 122); c.lineTo(32, 8); c.stroke();
      c.lineWidth = .9;
      for (let y = 26; y <= 106; y += 16) {
        c.beginPath(); c.moveTo(32, y); c.quadraticCurveTo(18, y - 8, 8, y - 16);
        c.moveTo(32, y); c.quadraticCurveTo(46, y - 8, 56, y - 16); c.stroke();
      }
      const t = new THREE.CanvasTexture(k); t.encoding = THREE.sRGBEncoding; return t;
    })();

    const leafGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.18);
      s.bezierCurveTo(0.085, -0.09, 0.095, 0.05, 0.00, 0.20);
      s.bezierCurveTo(-0.095, 0.05, -0.085, -0.09, 0.00, -0.18);
      const g = new THREE.ShapeGeometry(s, 10);
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j), y = p.getY(j);
        p.setZ(j, Math.abs(x) * 0.22 - y * y * 0.18);
        uv.setXY(j, (x + 0.10) / 0.20, (y + 0.18) / 0.38);
      }
      g.computeVertexNormals(); return g;
    })();

    function buildWindRibbonGeo(curve, width, segs) {
      const pts = curve.getSpacedPoints(segs);
      const pos = new Float32Array((segs + 1) * 2 * 3), uv = new Float32Array((segs + 1) * 2 * 2), idxArr = [];
      const tang = new THREE.Vector3(), bin = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        curve.getTangent(u, tang);
        up.set(Math.sin(u * Math.PI) * 0.35, Math.cos(u * Math.PI * 1.5) * 0.25, 1).normalize();
        bin.crossVectors(tang, up).normalize();
        const taper = Math.sin(u * Math.PI) * width * 0.5;
        const p = pts[i];
        pos[i * 6 + 0] = p.x - bin.x * taper; pos[i * 6 + 1] = p.y - bin.y * taper; pos[i * 6 + 2] = p.z - bin.z * taper;
        pos[i * 6 + 3] = p.x + bin.x * taper; pos[i * 6 + 4] = p.y + bin.y * taper; pos[i * 6 + 5] = p.z + bin.z * taper;
        uv[i * 4 + 0] = u; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = u; uv[i * 4 + 3] = 1;
        if (i < segs) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idxArr.push(a, b, c, b, d, c); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(idxArr);
      return geo;
    }

    const WIND_SHADERS = [
      { rx: 5.55, ry: 3.75, zA: 1.55, zB: -1.35, yOff: 0.85, a0: -0.75, span: 3.25, w: 0.20, delay: 0.00 },
      { rx: 5.90, ry: 3.45, zA: -1.10, zB: 1.75, yOff: -0.55, a0: 1.15, span: 3.40, w: 0.16, delay: 0.08 },
      { rx: 5.30, ry: 3.95, zA: 1.85, zB: -0.95, yOff: 0.10, a0: 2.35, span: 2.95, w: 0.14, delay: 0.14 },
      { rx: 6.15, ry: 3.25, zA: -1.45, zB: 1.40, yOff: -1.15, a0: -2.20, span: 3.10, w: 0.13, delay: 0.05 }
    ];

    const windRibbonGeos = WIND_SHADERS.map((cfg, k) => {
      const pts = [], steps = 14;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps, ang = cfg.a0 + u * cfg.span, rScale = 0.94 + 0.10 * Math.sin(u * Math.PI * 1.4 + k);
        pts.push(new THREE.Vector3(
          Math.cos(ang) * cfg.rx * rScale,
          Math.sin(ang) * cfg.ry * rScale * 0.72 + cfg.yOff + Math.sin(u * Math.PI) * 0.45,
          cfg.zA + (cfg.zB - cfg.zA) * u + Math.sin(u * Math.PI * 2.0 + k) * 0.55
        ));
      }
      return buildWindRibbonGeo(new THREE.CatmullRomCurve3(pts), cfg.w, 44);
    });

    const LEAF_TONES = ['#97ae92', '#b8a87e', '#a3baa6', '#c4ad86', '#8ca38b'];
    function makeWhoosh(tapeIdx) {
      const grp = new THREE.Group(); grp.visible = false;
      const ribbons = windRibbonGeos.map((geo, k) => {
        const mat = new THREE.ShaderMaterial({
          uniforms: { uProg: { value: 0 }, uEnv: { value: 0 }, uDir: { value: 1 }, uColor: { value: new THREE.Color('#f4f2ec') } },
          vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
          fragmentShader: `
            uniform float uProg; uniform float uEnv; uniform float uDir; uniform vec3 uColor; varying vec2 vUv;
            void main(){
              float u = uDir > 0.0 ? vUv.x : (1.0 - vUv.x);
              float edge = sin(vUv.y * 3.14159265);
              float head = uProg * 1.38;
              float body = smoothstep(head - 0.58, head - 0.14, u) * (1.0 - smoothstep(head - 0.03, head + 0.08, u));
              float endFade = sin(clamp(u, 0.0, 1.0) * 3.14159265);
              float a = edge * edge * body * endFade * uEnv * 0.21;
              if(a < 0.002) discard;
              gl_FragColor = vec4(uColor, a);
            }
          `,
          transparent: true, depthWrite: false, side: THREE.DoubleSide
        });
        const m = new THREE.Mesh(geo, mat); m.renderOrder = 6; grp.add(m);
        return { mat, delay: WIND_SHADERS[k].delay };
      });

      const r = rnd(tapeIdx * 313 + 91), leaves = [], leafCount = 11;
      for (let k = 0; k < leafCount; k++) {
        const mat = new THREE.MeshStandardMaterial({
          map: leafTex, color: col(LEAF_TONES[k % LEAF_TONES.length]),
          roughness: 0.62, metalness: 0.05, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide
        });
        const m = new THREE.Mesh(leafGeo, mat); m.scale.setScalar(0.85 + r() * 0.55); m.renderOrder = 6; grp.add(m);
        leaves.push({
          mesh: m, mat, a0: (k / leafCount) * TP + r() * 0.45, sweep: 1.55 + r() * 1.35,
          rx: 4.95 + r() * 1.25, ry: 2.95 + r() * 1.05, yBase: (r() - 0.5) * 3.4, yDrift: (r() - 0.5) * 1.4,
          zBase: (r() - 0.5) * 2.4, zArc: (r() - 0.5) * 1.8, spinF: 2.4 + r() * 2.8, tumF: 3.0 + r() * 3.2,
          seed: r() * TP, delay: r() * 0.18, maxOp: 0.48 + r() * 0.26
        });
      }

      let active = false, dir = 1, startDist = Math.PI;
      const start = (flipDir, dist) => { if (rm) return; active = true; dir = flipDir >= 0 ? 1 : -1; startDist = Math.max(0.8, dist || Math.PI); grp.visible = true; };
      const stop = () => { active = false; grp.visible = false; };
      const update = (rotDist, t) => {
        if (!active) return;
        if (rotDist <= 0.03) { stop(); return; }
        const prog = cl(1 - rotDist / startDist, 0, 1), env = Math.sin(prog * Math.PI);
        ribbons.forEach(rb => {
          const localP = cl((prog - rb.delay) / (1 - rb.delay), 0, 1);
          rb.mat.uniforms.uProg.value = localP;
          rb.mat.uniforms.uEnv.value = env * Math.sin(localP * Math.PI);
          rb.mat.uniforms.uDir.value = dir;
        });
        leaves.forEach(lf => {
          const lp = cl((prog - lf.delay) / (1 - lf.delay), 0, 1), le = Math.sin(lp * Math.PI);
          const ang = lf.a0 + dir * lp * lf.sweep;
          lf.mesh.position.set(
            Math.cos(ang) * lf.rx,
            Math.sin(ang) * lf.ry * 0.72 + lf.yBase + lf.yDrift * lp + Math.sin(t * 2.6 + lf.seed) * 0.16,
            lf.zBase + Math.sin(lp * Math.PI) * lf.zArc
          );
          lf.mesh.rotation.set(lf.seed + t * lf.tumF * 0.65, ang + Math.sin(t * lf.spinF + lf.seed) * 0.7, Math.cos(t * lf.tumF + lf.seed) * 0.85);
          lf.mat.opacity = le * lf.maxOp;
        });
      };
      return { grp, start, stop, update, isActive: () => active };
    }

    const lf = rp(new THREE.Shape(), 2.8, .9, .14, 0, 0); lf.holes.push(rp(new THREE.Path(), 2.46, .66, .08, 0, 0));
    const lfG = new THREE.ExtrudeGeometry(lf, { depth: .1, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 12 }), lsG = new THREE.PlaneGeometry(2.46, .66); lfG.translate(0, 0, -.05);
    const lfM = new THREE.MeshStandardMaterial({ color: 0x1b2022, roughness: .3, metalness: .6, envMapIntensity: 1.1 });
    const fmt = s => { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
    const lcd = (d, side, i) => {
      const k = document.createElement('canvas'); k.width = 512; k.height = 128; const c = k.getContext('2d'), t = new THREE.CanvasTexture(k), grp = new THREE.Group();
      t.encoding = THREE.sRGBEncoding; t.anisotropy = R.capabilities.getMaxAnisotropy();
      let lcdTitle = d[0].toUpperCase();
      { const m = document.createElement('canvas').getContext('2d'); m.font = 'bold 30px monospace'; while (m.measureText(lcdTitle).width > 456 && lcdTitle.length > 4) lcdTitle = lcdTitle.slice(0, -1); }
      const draw = (time, pos, dur, playing) => {
        const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#26433e'); g.addColorStop(1, '#0e1f1d'); c.fillStyle = g; c.fillRect(0, 0, 512, 128);
        c.fillStyle = '#a6f5d2'; c.font = 'bold 20px monospace'; c.textAlign = 'left'; c.fillText(side ? 'BACK' : 'FRONT', 28, 34);
        c.save(); c.translate(112, 27);
        if (playing) { c.beginPath(); c.moveTo(-6, -8); c.lineTo(-6, 8); c.lineTo(8, 0); c.closePath(); c.fill(); }
        else { c.fillRect(-6, -8, 4, 16); c.fillRect(2, -8, 4, 16); }
        c.restore();
        c.textAlign = 'right'; c.fillText(fmt(pos) + ' / ' + fmt(dur), 484, 34);
        c.font = 'bold 30px monospace'; c.textAlign = 'left'; c.fillText(lcdTitle, 28, 76);
        for (let j = 0; j < 24; j++) {
          const L = playing ? Math.round(2.5 + 2.5 * Math.sin(time * 5 + j * .9 + i) * Math.sin(time * 2.3 + j * .31)) : 0;
          for (let q = 0; q < 5; q++) { c.fillStyle = q < L ? (q > 3 ? '#ffb86b' : '#a6f5d2') : 'rgba(166,245,210,.08)'; c.fillRect(28 + j * 19, 114 - q * 7, 14, 5); }
        }
        c.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < 128; y += 3) c.fillRect(0, y, 512, 1);
        t.needsUpdate = true;
      };
      const fm = new THREE.Mesh(lfG, lfM); fm.castShadow = true; fm.receiveShadow = true; grp.add(fm);
      const sc = new THREE.Mesh(lsG, new THREE.MeshBasicMaterial({ map: t })); sc.position.z = .02; grp.add(sc);
      const gl = new THREE.Mesh(lsG, opticalGlassMat); gl.position.z = .065; gl.renderOrder = 5; grp.add(gl);
      grp.position.set(side ? -LX : LX, side ? LY_BACK : LY, side ? -.79 : .79); grp.rotation.y = side ? Math.PI : 0;
      draw(0, 0, d[4] * 60, false);
      return { grp, draw };
    };

    const makeSolid = m => { m.castShadow = true; m.receiveShadow = true; return m; };

    const tapes = D.map((d, i) => {
      const g = new THREE.Group(), pl = col(d[5]).lerp(col('#17181c'), SMOKE * .8); g.userData.i = i;
      const bgObj = makeBg(i); paintBg(bgObj, 0, d);
      const front = makeFace(d, i, 0, bgObj); front.compose();

      const bodyMesh = new THREE.Mesh(bodyG, new THREE.MeshPhysicalMaterial({
        color: pl, roughness: .24, clearcoat: .92, clearcoatRoughness: .08, envMapIntensity: 1.25,
        normalMap: WN, normalScale: new THREE.Vector2(.6, .6), transparent: true, opacity: .76
      }));
      bodyMesh.castShadow = false; bodyMesh.receiveShadow = true; bodyMesh.renderOrder = 4;
      g.add(bodyMesh);

      const frontMat = pm({ map: front.tex }), backMat = pmBack({ color: pl });
      const f = makeSolid(new THREE.Mesh(labG, frontMat)); f.position.z = .71; g.add(f);
      const fTrap = makeSolid(new THREE.Mesh(trapFloorG, frontMat)); fTrap.position.z = .58; g.add(fTrap);
      const b = makeSolid(new THREE.Mesh(labG, backMat)); b.position.z = -.71; b.rotation.y = Math.PI; g.add(b);
      const bTrap = makeSolid(new THREE.Mesh(trapFloorG, backMat)); bTrap.position.z = -.58; bTrap.rotation.y = Math.PI; g.add(bTrap);

      const trapWallMat = new THREE.MeshPhysicalMaterial({ color: pl, roughness: .36, metalness: .08, clearcoat: .7, clearcoatRoughness: .22, envMapIntensity: .9 });
      const twF = makeSolid(new THREE.Mesh(trapWallG, trapWallMat)); twF.position.z = .573; g.add(twF);
      const twB = makeSolid(new THREE.Mesh(trapWallG, trapWallMat)); twB.position.z = -.708; g.add(twB);
      [1, -1].forEach(zSide => {
        [-1, 1].forEach(xSide => {
          const ld = makeSolid(new THREE.Mesh(lockDetentG, trapWallMat));
          ld.position.set(xSide * 3.355, -2.38, zSide * .635); ld.rotation.z = xSide * .269; g.add(ld);
          const lb = makeSolid(new THREE.Mesh(lockBottomBarG, trapWallMat));
          lb.position.set(xSide * 3.08, -2.99, zSide * .615); g.add(lb);
        });
        const lc = makeSolid(new THREE.Mesh(lockCenterBarG, trapWallMat));
        lc.position.set(0, -2.99, zSide * .615); g.add(lc);
      });

      [1, -1].forEach(side => {
        const bz = makeSolid(new THREE.Mesh(windowBezelG, windowBezelM)); bz.position.z = side * .59; g.add(bz);
      });
      const gl = new THREE.Mesh(glG, opticalGlassMat); gl.position.z = .625; gl.renderOrder = 5; g.add(gl);
      const gb = new THREE.Mesh(glG, opticalGlassMat); gb.position.z = -.625; gb.rotation.y = Math.PI; gb.renderOrder = 5; g.add(gb);

      const hubs = [], sp = [[], []];
      [-1, 1].forEach((s, k) => {
        [1, -1].forEach(ff => {
          const h = makeSolid(new THREE.Mesh(hubG, hubM)); h.position.set(s * 1.9, -.65, ff * .49); g.add(h); hubs.push(h);
          const ring = makeSolid(new THREE.Mesh(hubCollarG, steelM_inner)); ring.position.set(s * 1.9, -.65, ff * .51); g.add(ring);
        });
        const p = makeSolid(new THREE.Mesh(spG, [spM, capM, capM]));
        p.rotation.x = Math.PI / 2; p.position.set(s * 1.9, -.65, 0); g.add(p); sp[k].push(p);
      });

      const sideFrameL = makeSolid(new THREE.Mesh(sideChassisGeoL, gunmetalChassisM)); sideFrameL.position.z = -0.17; g.add(sideFrameL);
      const sideFrameR = makeSolid(new THREE.Mesh(sideChassisGeoR, gunmetalChassisM)); sideFrameR.position.z = -0.17; g.add(sideFrameR);
      const topTruss = makeSolid(new THREE.Mesh(topTrussGeo, gunmetalChassisM)); topTruss.position.z = -0.17; g.add(topTruss);
      const upperBridge = makeSolid(new THREE.Mesh(upperCenterBridgeGeo, darkAnodizedM)); upperBridge.position.z = -0.17; g.add(upperBridge);
      const lowerBay = makeSolid(new THREE.Mesh(lowerBayGeo, darkAnodizedM)); lowerBay.position.z = -0.17; g.add(lowerBay);
      const centerSpider = makeSolid(new THREE.Mesh(centerSpiderGeo, gunmetalChassisM)); centerSpider.position.z = -0.15; g.add(centerSpider);
      const centerStrap = makeSolid(new THREE.Mesh(centerFrontStrapGeo, bluedSteelM)); centerStrap.position.z = 0.125; g.add(centerStrap);

      [[-4.55, 2.72], [4.55, 2.72], [-4.55, -2.72], [4.55, -2.72]].forEach(([sx, sy]) => {
        const pillar = makeSolid(new THREE.Mesh(standoffG, darkAnodizedM));
        pillar.rotation.x = Math.PI / 2; pillar.position.set(sx, sy, 0); g.add(pillar);
      });

      const headGrp = new THREE.Group(); headGrp.position.set(0, -2.62, 0);
      headGrp.add(makeSolid(new THREE.Mesh(headShieldG, nickelHeadM)));
      const hCore = makeSolid(new THREE.Mesh(headCoreG, padM_inner)); hCore.position.set(0, -0.04, 0); headGrp.add(hCore);
      [-0.17, 0.17].forEach(cx => {
        const coil = makeSolid(new THREE.Mesh(headCoilG, copperM_inner));
        coil.rotation.z = Math.PI / 2; coil.position.set(cx, 0.02, 0); headGrp.add(coil);
      });
      g.add(headGrp);

      const ribbonTex = ribbonTexBase.clone(); ribbonTex.needsUpdate = true;
      const ribbon = makeTapeRibbon(ribbonTex); g.add(ribbon.mesh);

      const rollers = [];
      const addRoller = (x, y, z, rScale, spinRatio) => {
        const rg = new THREE.Group(); rg.position.set(x, y, z);
        const core = makeSolid(new THREE.Mesh(rollerG_inner, steelM_inner));
        core.rotation.x = Math.PI / 2; core.scale.set(rScale, 1, rScale); rg.add(core);
        [-0.25, 0.25].forEach(zf => {
          const fl = makeSolid(new THREE.Mesh(rollerFlangeG, brassM_inner));
          fl.rotation.x = Math.PI / 2; fl.position.z = zf; fl.scale.set(rScale, 1, rScale); rg.add(fl);
        });
        const keyBar = makeSolid(new THREE.Mesh(hingeArmG, bluedSteelM));
        keyBar.scale.set(0.24 * rScale, 0.45 * rScale, 4.1); keyBar.position.set(-0.11 * rScale, 0, 0); rg.add(keyBar);
        const pin = makeSolid(new THREE.Mesh(axlePinG, steelM_inner));
        pin.rotation.x = Math.PI / 2; pin.position.set(x, y, -0.14); g.add(pin);
        g.add(rg); rollers.push({ mesh: rg, ratio: spinRatio });
      };

      [-1, 1].forEach(s => {
        addRoller(s * 0.44, -1.05, 0, 0.68, -s * 1.8);
        addRoller(s * 3.95, -2.55, 0, 1.02, -2.2);
        const cap = makeSolid(new THREE.Mesh(capstanG_inner, steelM_inner)); cap.rotation.x = Math.PI / 2;
        const capKey = makeSolid(new THREE.Mesh(hingeArmG, bronzeM_inner)); capKey.scale.set(0.19, 0.36, 4.9); capKey.position.set(-0.08, 0, 0);
        const capGrp = new THREE.Group(); capGrp.position.set(s * 2.40, -2.68, 0); capGrp.add(cap, capKey);
        g.add(capGrp); rollers.push({ mesh: capGrp, ratio: -2.8 });
      });

      const gears = [];
      const addGear = (geo, mat, x, y, z, ratio, phase, collarMat) => {
        const axle = makeSolid(new THREE.Mesh(axlePinG, steelM_inner)); axle.rotation.x = Math.PI / 2; axle.position.set(x, y, z - 0.04); g.add(axle);
        const collar = makeSolid(new THREE.Mesh(bearingCollarG, collarMat || darkAnodizedM)); collar.rotation.x = Math.PI / 2; collar.position.set(x, y, z - 0.12); g.add(collar);
        const cap = makeSolid(new THREE.Mesh(screwHeadMicroG, bluedSteelM)); cap.rotation.x = Math.PI / 2; cap.position.set(x, y, z + 0.16); g.add(cap);
        const m = makeSolid(new THREE.Mesh(geo, mat)); m.position.set(x, y, z); m.rotation.z = phase || 0; g.add(m);
        gears.push({ mesh: m, ratio, phase: phase || 0 });
        return m;
      };

      [-1, 1].forEach(s => {
        const gA = addGear(gearLargeG, brassM_inner, s * 3.52, -1.60, 0.00, 1.0, 0.12, bronzeM_inner);
        const cPin = makeSolid(new THREE.Mesh(crankPinG, steelM_inner)); cPin.rotation.x = Math.PI / 2; cPin.position.set(0.14, 0, 0.11); gA.add(cPin);
        addGear(gearMedG, steelM_inner, s * 3.99, -1.18, 0.00, -1.5, 0.25, bluedSteelM);
        addGear(gearSmallG, bronzeM_inner, s * 3.44, -2.15, 0.00, -2.0, 0.18, brassM_inner);
        addGear(gearMedG, s < 0 ? brassM_inner : steelM_inner, s * 4.22, 0.550, 0.00, 1.4, 0.20, bluedSteelM);
        addGear(gearSmallG, s < 0 ? steelM_inner : bronzeM_inner, s * 4.22, 0.125, 0.00, -1.4 * 12 / 9, 0.00, brassM_inner);
      });

      addGear(gearLargeG, steelM_inner, 0.00, -2.05, -0.04, 1.2, 0.0, bluedSteelM);
      addGear(gearSmallG, brassM_inner, 0.42, -2.41, -0.04, -2.4, 0.22, bronzeM_inner);
      addGear(gearSmallG, brassM_inner, -0.175, -0.32, -0.03, 1.8, 0.0, bluedSteelM);
      addGear(gearSmallG, steelM_inner, 0.175, -0.32, -0.03, -1.8, TP / 18, brassM_inner);
      addGear(gearSmallG, brassM_inner, -2.35, 2.86, 0.00, 1.8, 0.0, bluedSteelM);
      addGear(gearSmallG, steelM_inner, -2.70, 2.86, 0.00, -1.8, TP / 18, bronzeM_inner);
      addGear(gearMedG, bronzeM_inner, -1.42, 0.96, 0.00, 1.4, 0.1, bluedSteelM);
      addGear(gearSmallG, steelM_inner, -1.78, 1.19, 0.00, -1.4 * 12 / 9, 0.28, brassM_inner);

      const crankLinkages = [], tensionArms = [];
      [-1, 1].forEach(s => {
        const pivX = s * 2.20, pivY = -2.22;
        const hp = makeSolid(new THREE.Mesh(hingePinG, brassM_inner)); hp.rotation.x = Math.PI / 2; hp.position.set(pivX, pivY, 0); g.add(hp);
        const piv = new THREE.Group(); piv.position.set(pivX, pivY, 0);
        const tab = makeSolid(new THREE.Mesh(rockerTabG, bronzeM_inner)); tab.position.z = 0.06; piv.add(tab);
        const stab = makeSolid(new THREE.Mesh(hingeArmG, steelM_inner)); stab.rotation.z = s < 0 ? -1.42 : 1.42; piv.add(stab);
        g.add(piv);

        const rod = new THREE.Group();
        rod.add(makeSolid(new THREE.Mesh(crankRodG, steelM_inner)));
        const eyeA = makeSolid(new THREE.Mesh(rodEyeG, brassM_inner)); eyeA.rotation.x = Math.PI / 2; rod.add(eyeA);
        const eyeB = makeSolid(new THREE.Mesh(rodEyeG, brassM_inner)); eyeB.rotation.x = Math.PI / 2; eyeB.position.x = 1.426; rod.add(eyeB);
        rod.position.z = 0.14; g.add(rod);
        crankLinkages.push({ piv, rod, s, pivX, pivY, gx: s * 3.52, gy: -1.60 });

        const tp = makeSolid(new THREE.Mesh(hingePinG, brassM_inner)); tp.rotation.x = Math.PI / 2; tp.scale.set(0.75, 0.85, 0.75); tp.position.set(s * 4.22, -0.34, 0); g.add(tp);
        const tpiv = new THREE.Group(); tpiv.position.set(s * 4.22, -0.34, 0);
        const baseAng = s < 0 ? -0.35 : Math.PI + 0.35; tpiv.rotation.z = baseAng;
        tpiv.add(makeSolid(new THREE.Mesh(tensionArmG, bronzeM_inner))); g.add(tpiv);
        tensionArms.push({ piv: tpiv, s, base: baseAng });
      });

      [-1.18, 1.18].forEach(px => {
        const post = makeSolid(new THREE.Mesh(springPostG, brassM_inner)); post.rotation.x = Math.PI / 2; post.position.set(px, -2.97, -0.06); g.add(post);
      });
      const springGrp = new THREE.Group(); springGrp.position.set(0, -2.97, 0);
      springGrp.add(makeSolid(new THREE.Mesh(leafSpringG, copperM_inner)));
      const ppad = makeSolid(new THREE.Mesh(pressurePadG, padM_inner)); ppad.position.set(0, 0.065, 0); springGrp.add(ppad);
      g.add(springGrp);

      const glowMat = glowM_inner.clone();
      const glowF = new THREE.Mesh(glowG_inner, glowMat); glowF.position.set(0, -0.65, 0.45); glowF.renderOrder = 2; g.add(glowF);
      const glowB = new THREE.Mesh(glowG_inner, glowMat); glowB.position.set(0, -0.65, -0.45); glowB.rotation.y = Math.PI; glowB.renderOrder = 2; g.add(glowB);

      const l = [lcd(d, 0, i), lcd(d, 1, i)]; l.forEach(o => g.add(o.grp));
      root.add(g);

      const whoosh = makeWhoosh(i);
      root.add(whoosh.grp);

      return { g, hubs, sp, b, bTrap, l, u: 0, flip: 0, ft: 0, done: 0, bg: bgObj, front, back: null, lastBg: 0, packAng: 0, mechAng: 0, pendingPlay: false, ribbon, ribbonTex, rollers, gears, crankLinkages, tensionArms, springGrp, glowMat, engage: 0, lastPr: -1, whoosh };
    });

    const bake = T => {
      if (T.done) return; T.done = 1; const i = T.g.userData.i;
      const back = makeFace(D[i], i, 1, T.bg); back.compose(performance.now() / 1000); T.back = back;
      const m = T.b.material; m.map = back.tex; m.color.set(0xffffff); m.needsUpdate = true;
      if (T.bTrap) T.bTrap.material = m;
    };

    const MAXVOL = .8;
    const players = new Array(n).fill(null);
    const fades = new Map();
    let playingIndex = -1, arrived = false;
    let cassetteHasAudioPriority = false;

    function setCassetteAudioPriority(active) {
      if (cassetteHasAudioPriority === active) return;
      cassetteHasAudioPriority = active;
      window.dispatchEvent(new CustomEvent('ca:audio-priority', {
        detail: { active }
      }));
    }

    function ensureAudio(i) {
      if (!players[i]) {
        const a = new Audio(D[i][13]);
        a.loop = true; a.preload = 'auto'; a.volume = 0;
        a.addEventListener('error', () => {
          if (playingIndex === i) {
            if (hudEl) hudEl.textContent = 'Could not load this track.';
            playingIndex = -1;
            arrived = false;
          }
        });
        players[i] = a;
      }
      return players[i];
    }
    function fade(i, to, dur, resetOnPause = true) {
      const a = players[i]; if (!a) return;
      const fadeState = {
        from: a.volume,
        to,
        t0: performance.now(),
        dur: Math.max(80, dur),
        resetOnPause
      };
      fades.set(i, fadeState);

      if (to > 0 && a.paused) {
        a.play().catch(() => {
          // A delayed cassette flip may fall outside the browser's audio
          // gesture window. Reset cleanly so Space can retry playback.
          if (playingIndex !== i || fades.get(i) !== fadeState) return;
          fades.delete(i);
          playingIndex = -1;
          arrived = false;
          if (hudEl) hudEl.textContent = 'Playback was blocked. Press Space or the media play/pause key to try again.';
          if (fades.size === 0) setCassetteAudioPriority(false);
        });
      }
    }

    function togglePlay(i) {
      if (playingIndex === i) {
        // Pause without resetting currentTime, so Space can resume this song.
        fade(i, 0, 320, false);
        playingIndex = -1;
        arrived = false;
        playTapeSound('stop');
      } else {
        if (playingIndex >= 0) fade(playingIndex, 0, 420, true);

        const a = ensureAudio(i);
        // A paused cassette resumes where it stopped; a switched-away cassette
        // has already been reset by its completed fade-out.
        if (a.ended) {
          try { a.currentTime = 0; } catch (_) {}
        }

        playingIndex = i;
        arrived = Math.abs(i - cur) < 1.6;
        setCassetteAudioPriority(true);
        fade(i, MAXVOL, 900, false);
        if (tapes[i]) tapes[i].u = 0;
        playTapeSound('play');
      }
    }

    function updateFades(now) {
      fades.forEach((f, i) => {
        const a = players[i]; if (!a) return;
        const p = Math.min(1, (now - f.t0) / f.dur);
        const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        a.volume = cl(f.from + (f.to - f.from) * e, 0, 1);

        if (p >= 1) {
          fades.delete(i);
          if (f.to === 0) {
            a.pause();
            if (f.resetOnPause) {
              try { a.currentTime = 0; } catch (_) {}
            }
          }
        }
      });

      // Release audio priority only after all cassette fade-outs have finished.
      if (playingIndex < 0 && fades.size === 0) {
        setCassetteAudioPriority(false);
      }
    }

    // Finish short volume ramps before navigation, then stop rendering while
    // detached. The playing HTMLAudioElement continues independently.
    window.addEventListener('sp:before-page-swap', () => {
      fades.forEach((f, i) => {
        const a = players[i];
        if (!a) return;
        a.volume = f.to;
        if (f.to === 0) {
          a.pause();
          if (f.resetOnPause) {
            try { a.currentTime = 0; } catch (_) {}
          }
        }
      });
      fades.clear();

      if (playingIndex >= 0 && players[playingIndex]) {
        players[playingIndex].volume = MAXVOL;
      } else {
        setCassetteAudioPriority(false);
      }
    });

    idx.innerHTML = D.map((d, i) => `<button class="ca-archive-index-btn" data-ca-idx="${i}">${d[0]}<em class="ca-archive-index-year">${d[2]}</em></button>`).join('');
    const IB = [...idx.children], F = [...container.querySelectorAll('[data-ca-field]')]; let to, cs = -1;
    function show(i) {
      const d = D[i], v = { t: d[0], a: d[1], y: d[2], g: d[3], m: d[4] + ' min, ' + d[12] + ' tracks', p: d[9], q: d[10] }; clearTimeout(to);
      F.forEach((e, k) => { e.style.transitionDelay = k * 30 + 'ms'; e.classList.add('ca-archive-hidden'); });
      to = setTimeout(() => {
        F.forEach(e => {
          const k = e.dataset.caField;
          if (k === 'r') e.firstChild.style.width = d[11] * 20 + '%'; else e.textContent = v[k];
          e.classList.remove('ca-archive-hidden');
        });
      }, 260);
      IB.forEach((b, k) => b.classList.toggle('ca-archive-is-active', k === i));
    }

    let desktopCassetteScale = 1;
    let desktopCassetteView = false;

    function fit() {
      const w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      const as = w / h, wide = as > 1.1;
      const desktopView = w >= 721;
      desktopCassetteView = desktopView;
      // Give desktop a wider vertical camera window for the upper overlap,
      // then bring the camera slightly closer and enlarge the tapes. Mobile
      // keeps its original 35-degree camera and unscaled cassette geometry.
      const Dd = desktopView ? 30.5 : (wide ? 32.5 : Math.max(19.5, 12.5 / (.63 * as)));
      desktopCassetteScale = desktopView ? 1.14 : 1;
      R.setSize(w, h, false);
      cam.fov = desktopView ? 40 : 35;
      cam.aspect = as;
      cam.position.set(0, .8, Dd);
      cam.lookAt(0, desktopView ? 1.0 : 0, 0);
      cam.updateProjectionMatrix();
      root.position.set(wide ? (w > 1100 ? 2.4 : 1.6) : 0, 0, 0);
      S.fog.near = Dd + 1; S.fog.far = Dd + 10;
      key.position.set(root.position.x - 5.5, 8.5, 12.0);
      rim.position.set(root.position.x + 7.5, 4.2, -7.5);
      bounce.position.set(root.position.x + 4.5, -6.0, 7.5);
      container.classList.toggle('ca-is-wide', w >= 1100);
      container.classList.toggle('ca-is-compact', w <= 700);
    }
    fit();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(container);
    window.addEventListener('resize', fit);

    let cur = rm ? 0 : -2.5, tg = 0, last = 0, lw = 0, dr = null;
    const ptr = { x: 0, y: 0, sx: 0, sy: 0 }, rc = new THREE.Raycaster(), m2 = new THREE.Vector2();
    const step = s => { tg = cl(Math.round(tg) + s, 0, n - 1); };

    // Scoped wheel: only the center lane browses tapes. Edge scrolling stays with the page.
    container.addEventListener('wheel', e => {
      const rect = container.getBoundingClientRect();
      const middleStart = rect.left + rect.width * (1 / 3);
      const middleEnd = rect.left + rect.width * (2 / 3);
      if (e.clientX < middleStart || e.clientX > middleEnd) return;

      const delta = e.deltaY + e.deltaX;
      if (Math.abs(delta) < 8) return;
      const dir = delta > 0 ? 1 : -1;
      const next = Math.round(tg) + dir;
      if (next < 0 || next >= n) return;
      e.preventDefault();
      const t = performance.now();
      if (t - lw < 420) return;
      lw = t;
      step(dir);
    }, { passive: false });

    // Scoped keyboard: arrows browse tapes; Space / media key plays or pauses the selected tape.
    const isCassettePlayPauseKey = e =>
      e.code === 'Space' ||
      e.key === ' ' ||
      e.key === 'MediaPlayPause' ||
      e.key === 'Pause';

    container.addEventListener('keydown', e => {
      if (isCassettePlayPauseKey(e)) {
        e.preventDefault();
        e.stopPropagation();
        togglePlay(cl(Math.round(tg), 0, n - 1));
        return;
      }

      if (/^(ArrowDown|ArrowRight|PageDown)$/.test(e.key)) {
        e.preventDefault();
        step(1);
      }
      if (/^(ArrowUp|ArrowLeft|PageUp)$/.test(e.key)) {
        e.preventDefault();
        step(-1);
      }
    });

    // When the homepage is cached off-screen, keep media keys working too.
    // Space is handled globally only away from Home and outside editable controls.
    window.addEventListener('keydown', e => {
      if (container.isConnected || !isCassettePlayPauseKey(e)) return;

      const target = e.target;
      if (target && target.closest &&
          target.closest('input, textarea, select, button, a, [contenteditable="true"]')) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      togglePlay(cl(Math.round(tg), 0, n - 1));
    });

    idx.addEventListener('click', e => { const b = e.target.closest('button'); if (b) tg = +b.dataset.caIdx; });

    function updatePtr(e) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    }

    function pick(e) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      m2.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      rc.setFromCamera(m2, cam);
      const h = rc.intersectObjects(root.children.filter(g => g.visible && g.userData.i !== undefined), true)[0];
      if (!h) return;
      let o = h.object; while (o && o.userData.i === undefined) o = o.parent; if (!o) return;
      const i = o.userData.i, T = tapes[i];
      if (i !== Math.round(tg)) {
        const dir = i > cur ? 1 : -1;
        tg = i;
        T.whoosh.start(dir, Math.abs(i - cur));
      } else {
        const nextFt = T.ft ? 0 : Math.PI;
        const dir = nextFt > T.flip ? 1 : -1;
        T.ft = nextFt;
        bake(T);
        playFlipSound();
        T.pendingPlay = true;
        T.whoosh.start(dir, Math.abs(T.ft - T.flip));
      }
    }

    container.addEventListener('pointerdown', e => {
      if (e.target.closest('.ca-archive-index')) return;
      try { container.focus({ preventScroll: true }); } catch (_) {}
      dr = { x: e.clientX, y: e.clientY, b: tg };
      canvas.style.cursor = 'grabbing';
    });
    container.addEventListener('pointermove', updatePtr);
    window.addEventListener('pointermove', e => {
      if (!dr) return;
      updatePtr(e);
      tg = cl(dr.b + ((dr.y - e.clientY) + (dr.x - e.clientX)) / 220, 0, n - 1);
    });
    const endDrag = e => {
      if (!dr) return;
      const mv = Math.hypot(e.clientX - dr.x, e.clientY - dr.y);
      dr = null;
      canvas.style.cursor = '';
      tg = Math.round(tg);
      if (mv < 6 && e.type === 'pointerup') pick(e);
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    let cassetteRenderFrame = 0;

    function tick(now) {
      if (!container.isConnected) {
        cassetteRenderFrame = 0;
        return;
      }

      if (!cassetteVisible || document.hidden) {
        cassetteRenderFrame = 0;
        return;
      }

      const dt = Math.min(.05, (now - last) / 1000 || .016), t = now / 1000; last = now;
      const v = tg - cur; cur += v * (1 - Math.exp(-dt * 5));
      ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 4)); ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 4));

      sheenLight.position.set(root.position.x + ptr.sx * 3.6, 1.4 - ptr.sy * 2.4, 5.2);
      opticalGlassMat.uniforms.uSheenPos.value.copy(sheenLight.position);

      tapes.forEach((T, i) => {
        const d = i - cur, a = Math.abs(d), g = T.g, act = Math.max(0, 1 - a), e = act * act * (3 - 2 * act);
        g.visible = a < 2.2;
        if (!g.visible) {
          if (T.whoosh.isActive()) T.whoosh.stop();
          return;
        }
        const ph = d * .88;
        g.position.set(0, -10 * Math.sin(ph) + (rm ? 0 : Math.sin(t * 1.2 + i) * .07 * e), -10 * (1 - Math.cos(ph)) + e * 1.1);
        const cassetteBaseScale = desktopCassetteScale * (.82 + .33 * e);
        g.scale.set(cassetteBaseScale * (desktopCassetteView ? 1.12 : 1), cassetteBaseScale, cassetteBaseScale);
        if (e < .5) T.ft = 0;
        T.flip += (T.ft - T.flip) * (1 - Math.exp(-dt * 5));
        const baseRotX = -ph + ptr.sy * .16 * e + v * .03;
        const baseRotY = cl(d, -1, 1) * -.38 * (1 - e) + ptr.sx * .35 * e;
        const baseRotZ = cl(d, -2, 2) * .035;
        g.rotation.set(baseRotX, baseRotY + T.flip, baseRotZ);

        if (T.whoosh.isActive()) {
          T.whoosh.grp.position.copy(g.position);
          T.whoosh.grp.scale.copy(g.scale);
          T.whoosh.grp.rotation.set(baseRotX, baseRotY, baseRotZ);
          const rotRem = Math.max(Math.abs(T.ft - T.flip), (i === Math.round(tg) ? Math.abs(tg - cur) : 0));
          T.whoosh.update(rotRem, t);
        }

        if (T.pendingPlay && Math.abs(T.flip - T.ft) < 0.08) {
          T.pendingPlay = false;
          togglePlay(i);
        }

        const pl = players[i], playing = playingIndex === i && pl && !pl.paused;
        let prog = null;
        if (pl && isFinite(pl.duration) && pl.duration > 0) prog = cl(pl.currentTime / pl.duration, 0, 1);
        const pr = prog !== null ? prog : .5, r1 = .68 + .62 * (1 - pr), r2 = .68 + .62 * pr;
        T.sp[0].forEach(s => s.scale.set(r1, 1, r1)); T.sp[1].forEach(s => s.scale.set(r2, 1, r2));

        if (Math.abs(pr - T.lastPr) > 0.002) {
          T.lastPr = pr;
          T.ribbon.update(r1, r2);
        }

        const spin = playing ? 2.6 : 0;
        T.packAng += (spin * dt + Math.abs(v) * dt * 1.5);
        T.sp[0].forEach(s => s.rotation.set(Math.PI / 2, -T.packAng, 0));
        T.sp[1].forEach(s => s.rotation.set(Math.PI / 2, -T.packAng, 0));
        T.hubs.forEach(h => h.rotation.z -= (spin * dt + Math.abs(v) * dt * 1.5));

        const mechStep = (playing ? 2.6 : 0) * dt + Math.abs(v) * dt * 1.1;
        T.mechAng += mechStep;
        T.engage += ((playing ? 1 : 0) - T.engage) * (1 - Math.exp(-dt * 7));

        if (T.ribbonTex && playing) T.ribbonTex.offset.x = (T.ribbonTex.offset.x - dt * 1.35) % 1;
        if (T.rollers) T.rollers.forEach(r => r.mesh.rotation.z -= mechStep * r.ratio);
        if (T.gears) T.gears.forEach(gr => gr.mesh.rotation.z = gr.phase + T.mechAng * gr.ratio);

        if (T.crankLinkages) T.crankLinkages.forEach(lk => {
          const gAng = 0.12 + T.mechAng;
          const px = lk.gx + 0.14 * Math.cos(gAng), py = lk.gy + 0.14 * Math.sin(gAng);
          const dx = px - lk.pivX, dy = py - lk.pivY;
          const dist = Math.hypot(dx, dy);
          const R1 = 0.36, R2 = 1.426;
          const cosA = cl((R1 * R1 + dist * dist - R2 * R2) / (2 * R1 * dist), -1, 1);
          const baseA = Math.atan2(dy, dx);
          const theta = baseA + lk.s * Math.acos(cosA);
          lk.piv.rotation.z = theta;
          const ax = lk.pivX + R1 * Math.cos(theta), ay = lk.pivY + R1 * Math.sin(theta);
          lk.rod.position.set(ax, ay, 0.14);
          lk.rod.rotation.z = Math.atan2(py - ay, px - ax);
        });

        if (T.tensionArms) T.tensionArms.forEach(ta => {
          const osc = T.engage * Math.sin(T.mechAng * 2.0 + ta.s) * 0.045;
          ta.piv.rotation.z = ta.base + ta.s * (T.engage * 0.12 + osc);
        });
        if (T.springGrp) T.springGrp.position.y = -2.97 + T.engage * 0.065 + (playing ? Math.sin(t * 18) * 0.005 : 0);
        if (T.glowMat) T.glowMat.opacity = 0.42 + (playing ? 0.12 + Math.sin(t * 2.4 + i) * 0.10 : 0);

        if (e > .5) {
          const dur = (pl && isFinite(pl.duration) && pl.duration > 0) ? pl.duration : D[i][4] * 60;
          const pos = pl ? pl.currentTime : 0;
          const iv = playing ? 90 : 420;
          if (now - T.u > iv) { T.u = now; T.l.forEach(o => o.draw(t, pos, dur, playing)); }
        }
        if (!rm && a < 1.4 && now - T.lastBg > 50) {
          T.lastBg = now;
          paintBg(T.bg, t, D[i]);
          T.front.compose(t);
          if (T.back && T.flip > .2) T.back.compose(t);
        }
      });

      if (playingIndex >= 0) {
        const a = Math.abs(playingIndex - cur);
        if (a < .6) arrived = true;
        if (arrived && a > 1.6) { fade(playingIndex, 0, 1200); playingIndex = -1; arrived = false; }
      }
      updateFades(now);

      const ri = cl(Math.round(cur), 0, n - 1);
      if (ri !== cs) { cs = ri; show(ri); setTimeout(() => { if (cs === ri) bake(tapes[ri]); }, 600); }
      R.render(S, cam);
      if (!container.classList.contains("ca-archive-ready")) {
        container.classList.add("ca-archive-ready");
        const loadingLayer = qEl(".ca-archive-loading");
        if (loadingLayer) loadingLayer.setAttribute("aria-hidden", "true");
      }
      cassetteRenderFrame = cassetteVisible && !document.hidden ? requestAnimationFrame(tick) : 0;
    }

    let cassetteVisible = false;
    const startCassetteRender = () => {
      if (!container.isConnected || !cassetteVisible || document.hidden || cassetteRenderFrame) return;
      last = performance.now();
      cassetteRenderFrame = requestAnimationFrame(tick);
    };
    const stopCassetteRender = () => {
      if (cassetteRenderFrame) cancelAnimationFrame(cassetteRenderFrame);
      cassetteRenderFrame = 0;
    };

    if ("IntersectionObserver" in window) {
      const desktopCassetteViewport = window.matchMedia("(min-width: 721px)").matches;
      const renderTarget = canvas || container;
      const renderMargin = desktopCassetteViewport
        ? "260px 0px 260px 0px"
        : "140px 0px 140px 0px";
      const archiveVisibilityObserver = new IntersectionObserver(entries => {
        cassetteVisible = entries.some(entry => entry.isIntersecting);
        if (cassetteVisible) startCassetteRender();
        else stopCassetteRender();
      }, { threshold: 0.001, rootMargin: renderMargin });
      // Observe the actual transformed canvas. On desktop it extends beyond
      // the archive's layout box, so observing only the section can stop
      // rendering before the final visible part of the upward exit is gone.
      archiveVisibilityObserver.observe(renderTarget);
    } else {
      cassetteVisible = true;
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopCassetteRender();
      else startCassetteRender();
    });
    window.addEventListener("sp:after-page-swap", startCassetteRender);
    startCassetteRender();
  }

  window.initCassetteArchive = initCassetteArchive;

  // Load the 3D engine only when the archive is close to entering the viewport.
  let threeLoadPromise = null;
  const ensureThree = () => {
    if (window.THREE) return Promise.resolve();
    if (threeLoadPromise) return threeLoadPromise;

    threeLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
      script.async = true;
      script.crossOrigin = "anonymous";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Three.js could not be loaded."));
      document.head.appendChild(script);
    }).catch(error => {
      threeLoadPromise = null;
      throw error;
    });
    return threeLoadPromise;
  };

  const watchArchive = container => {
    if (!container || container.dataset.caObserved) return;
    container.dataset.caObserved = "1";

    const activate = () => {
      if (!container.isConnected || container.dataset.caInitialized) return;
      container.classList.remove("ca-archive-ready", "ca-archive-error");
      const loadingDetail = container.querySelector(".ca-archive-loading-detail");
      if (loadingDetail) loadingDetail.textContent = "Preparing the archive in the background.";

      ensureThree()
        .then(() => initCassetteArchive(container))
        .catch(() => {
          setCassetteArchiveError(container, "The 3D archive could not be loaded. Check your connection and refresh to retry.");
        });
    };

    // Paint the hero first, then let the first idle slice fetch Three.js and
    // prepare the cassette textures while the visitor reads the page.
    const startAfterFirstPaint = () => {
      const startIdle = () => {
        if ("requestIdleCallback" in window) {
          window.requestIdleCallback(activate, { timeout: 1100 });
        } else {
          window.setTimeout(activate, 650);
        }
      };
      if ("requestAnimationFrame" in window) window.requestAnimationFrame(startIdle);
      else window.setTimeout(startIdle, 180);
    };

    if (document.visibilityState === "hidden") {
      const onVisible = () => {
        if (document.visibilityState !== "visible") return;
        document.removeEventListener("visibilitychange", onVisible);
        startAfterFirstPaint();
      };
      document.addEventListener("visibilitychange", onVisible);
    } else {
      startAfterFirstPaint();
    }
  };

  const boot = () => document.querySelectorAll("[data-ca-archive]").forEach(watchArchive);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  document.addEventListener("sp:after-page-swap", boot);
})();

/* Draw the desktop light only along the nav-button divider. */
(() => {
  const cards = document.querySelectorAll("#carouselWrapper-MDDR > main > article");
  if (!cards.length) return;

  const update = card => {
    const w = card.clientWidth, h = card.clientHeight;
    const svg = card.querySelector(".service-corner-trace-MDDR");
    const nav = card.querySelector(".article-nav-section-MDDR");
    if (!w || !h || !svg || !nav) return;

    const cardRect = card.getBoundingClientRect();
    const navRect = nav.getBoundingClientRect();
    const secondButton = nav.querySelector(".article-nav-button-MDDR + .article-nav-button-MDDR");
    if (!cardRect.width || !navRect.height || !secondButton) return;

    const dividerRect = secondButton.getBoundingClientRect();
    const scaleX = w / cardRect.width;
    const scaleY = h / cardRect.height;
    const x = Math.max(1, Math.min(w - 1, (dividerRect.left - cardRect.left) * scaleX));
    const top = Math.max(1, Math.min(h - 1, (navRect.top - cardRect.top) * scaleY));
    const bottom = Math.max(top + 1, Math.min(h - 1, (navRect.bottom - cardRect.top) * scaleY));
    const d = `M ${x} ${bottom} V ${top}`;

    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.querySelectorAll("path").forEach(path => {
      path.setAttribute("d", d);
      path.setAttribute("pathLength", "100");
    });
  };

  const refresh = () => {
    if (window.matchMedia("(min-width: 901px)").matches) cards.forEach(update);
  };
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(refresh);
    cards.forEach(card => {
      observer.observe(card);
      const nav = card.querySelector(".article-nav-section-MDDR");
      const button = nav?.querySelector(".article-nav-button-MDDR + .article-nav-button-MDDR");
      if (nav) observer.observe(nav);
      if (button) observer.observe(button);
    });
  } else {
    window.addEventListener("resize", refresh);
  }
  window.addEventListener("resize", refresh);
  refresh();
})();

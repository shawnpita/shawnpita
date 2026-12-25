(() => {
  "use strict";

  // Social profile pop-ups are shared by direct page loads and in-app page swaps.
  const socialProfiles = {
    youtube: {
      title: "YouTube",
      handle: "@shawnpita101",
      url: "https://www.youtube.com/@shawnpita101",
      label: "Open YouTube channel",
      icon: '<i class="fa-brands fa-youtube" aria-hidden="true"></i>'
    },
    instagram: {
      title: "Instagram",
      handle: "@shawnpita_",
      url: "https://www.instagram.com/shawnpita_/",
      label: "Open Instagram profile",
      icon: '<i class="fa-brands fa-instagram" aria-hidden="true"></i>'
    },
    tiktok: {
      title: "TikTok",
      handle: "@shawnpita_",
      url: "https://www.tiktok.com/@shawnpita_",
      label: "Open TikTok profile",
      icon: '<i class="fa-brands fa-tiktok" aria-hidden="true"></i>'
    },
    pinterest: {
      title: "Pinterest",
      handle: "Featured pin",
      url: "https://pin.it/4wuNO0ir8",
      label: "Open Pinterest pin",
      icon: '<i class="fa-brands fa-pinterest-p" aria-hidden="true"></i>'
    }
  };

  window.openSocialProfile = function (platform) {
    const profile = socialProfiles[platform];
    const dialog = document.getElementById("spSocialDialog");
    if (!profile || !dialog) return;

    const title = document.getElementById("spSocialDialogTitle");
    const handle = document.getElementById("spSocialDialogHandle");
    const icon = document.getElementById("spSocialDialogIcon");
    const link = document.getElementById("spSocialDialogLink");
    if (!title || !handle || !icon || !link) return;

    title.textContent = profile.title;
    handle.textContent = profile.handle;
    icon.innerHTML = profile.icon;
    link.href = profile.url;
    link.innerHTML = profile.label + ' <span aria-hidden="true">↗</span>';

    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      window.open(profile.url, "_blank", "noopener,noreferrer");
    }
  };

  window.closeSocialProfile = function () {
    const dialog = document.getElementById("spSocialDialog");
    if (dialog && dialog.open) dialog.close();
  };

  document.addEventListener("click", function (event) {
    const dialog = document.getElementById("spSocialDialog");
    if (dialog && event.target === dialog) dialog.close();
  });


  function initSitePageFeatures(root = document) {
    if (typeof window.__spPageFeatureCleanup === "function") {
      window.__spPageFeatureCleanup();
    }

    const progress = root.querySelector(".sp-scroll-progress > span");
    const updateProgress = () => {
      if (!progress) return;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const amount = total > 0
        ? Math.min(100, Math.max(0, window.scrollY / total * 100))
        : 0;
      progress.style.width = amount + "%";
    };

    root.querySelectorAll("[data-current-year]").forEach(node => {
      node.textContent = String(new Date().getFullYear());
    });

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);

    let revealObserver = null;
    const revealItems = root.querySelectorAll("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      revealItems.forEach(item => item.classList.add("is-visible"));
    } else {
      revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

      revealItems.forEach(item => revealObserver.observe(item));
    }

    // The Explore spray can enters only after the hero has moved upward a little.
    const exploreHero = root.querySelector(".sp-page-hero--explore");
    const sprayCan = root.querySelector(".sp-explore-spray");
    let sprayScrollHandler = null;
    if (exploreHero && sprayCan) {
      const sprayTriggerDistance = 76;
      sprayScrollHandler = () => {
        if (exploreHero.getBoundingClientRect().top > -sprayTriggerDistance) return;
        sprayCan.classList.add("is-entered");
        window.removeEventListener("scroll", sprayScrollHandler);
        sprayScrollHandler = null;
      };
      window.addEventListener("scroll", sprayScrollHandler, { passive: true });
    }

    window.__spPageFeatureCleanup = () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
      if (revealObserver) revealObserver.disconnect();
      if (sprayScrollHandler) window.removeEventListener("scroll", sprayScrollHandler);
    };
  }

  initSitePageFeatures(document);

  // Scroll positions are intentionally in-memory only: a reload keeps the
  // browser's current position, while closing the tab/session clears every
  // remembered route position. The persistent Home router owns SPA swaps.

  // Full document navigation destroys browser audio. Keep the homepage DOM
  // and its cassette runtime alive, replacing only the visible page content.
  const initialRoot = document.querySelector("[data-sp-route-view]");
  const hasCassetteRuntime =
    !!document.querySelector("[data-ca-archive]") &&
    typeof window.initCassetteArchive === "function";

  // Direct visits to inner pages have no active cassette yet. Let their first
  // trip to Home load normally; the persistent router starts on Home.
  if (!initialRoot || !hasCassetteRuntime || window.__spPersistentRouterInstalled) {
    return;
  }

  window.__spPersistentRouterInstalled = true;
  history.scrollRestoration = "manual";

  const siteBase = new URL(".", location.href).pathname;
  const pageCache = new Map();
  let activeEntry = {
    root: initialRoot,
    bodyClass: document.body.className,
    bodyId: document.body.id,
    page: document.body.dataset.page || "home",
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.content || "",
    scrollY: window.scrollY
  };
  let navigationSequence = 0;
  let activeKey;

  const routeKey = url => {
    let path = url.pathname;
    if (path.endsWith("/index.html")) path = path.slice(0, -"index.html".length);
    return path.endsWith("/") ? path : path;
  };

  activeKey = routeKey(new URL(location.href));
  pageCache.set(activeKey, activeEntry);

  window.addEventListener("scroll", () => {
    if (activeEntry) activeEntry.scrollY = window.scrollY;
  }, { passive: true });

  function updateProgressForActivePage() {
    const progress = activeEntry?.root?.querySelector(".sp-scroll-progress > span");
    if (!progress) return;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const amount = total > 0
      ? Math.min(100, Math.max(0, window.scrollY / total * 100))
      : 0;
    progress.style.width = amount + "%";
  }

  function scrollToLocation(url, fallbackY = 0) {
    if (url.hash) {
      let id = url.hash.slice(1);
      try { id = decodeURIComponent(id); } catch (_) {}
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ block: "start" });
        return;
      }
    }
    window.scrollTo({
      top: Number.isFinite(fallbackY) ? fallbackY : 0,
      left: 0,
      behavior: "auto"
    });
  }

  function applyPageMetadata(entry) {
    document.body.id = entry.bodyId || "top";
    document.body.className = entry.bodyClass || "";
    if (entry.page) document.body.dataset.page = entry.page;
    else delete document.body.dataset.page;
    if (entry.title) document.title = entry.title;

    const description = document.querySelector('meta[name="description"]');
    if (description && entry.description) description.content = entry.description;
  }

  async function loadEntry(url, key, sequence) {
    if (pageCache.has(key)) return pageCache.get(key);

    const response = await fetch(url.href, {
      credentials: "same-origin",
      headers: { "X-SP-Page-Navigation": "1" }
    });
    if (!response.ok) throw new Error("Page request failed: " + response.status);

    const html = await response.text();
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const root = parsed.querySelector("[data-sp-route-view]");
    if (!root) throw new Error("The destination page has no route content.");

    const entry = {
      root,
      bodyClass: parsed.body.className,
      bodyId: parsed.body.id,
      page: parsed.body.dataset.page || "",
      title: parsed.title,
      description: parsed.querySelector('meta[name="description"]')?.content || ""
    };

    if (sequence === navigationSequence) pageCache.set(key, entry);
    return entry;
  }

  async function navigate(destination, addHistory = true) {
    const url = new URL(destination, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith(siteBase)) return false;

    const key = routeKey(url);
    const oldKey = activeKey;
    const outgoingScrollY = window.scrollY;
    if (activeEntry) {
      activeEntry.scrollY = outgoingScrollY;
      // Returning to an inner page after reaching its footer starts at the
      // top; pages not yet completed retain their exact in-session position.
      if (activeEntry.page !== "home" && activeEntry.root) {
        const pageBottom = Math.max(0,
          activeEntry.root.scrollHeight - window.innerHeight);
        activeEntry.completed = outgoingScrollY >= Math.max(0, pageBottom - 8);
      }
    }

    // Same-page links can scroll without destroying the current DOM.
    if (key === oldKey) {
      if (addHistory && url.href !== location.href) {
        history.pushState({ spPage: true }, "", url.href);
      }
      scrollToLocation(url, activeEntry?.scrollY ?? outgoingScrollY);
      return true;
    }

    const sequence = ++navigationSequence;

    try {
      const nextEntry = await loadEntry(url, key, sequence);
      if (sequence !== navigationSequence) return true;

      // Home always preserves its position. Inner pages that were left
      // at the bottom are considered complete and reopen at the top.
      const destinationScrollY = nextEntry.page !== "home" && nextEntry.completed
        ? 0
        : (Number.isFinite(nextEntry.scrollY) ? nextEntry.scrollY : 0);
      nextEntry.scrollY = destinationScrollY;

      pageCache.set(oldKey, activeEntry);
      window.dispatchEvent(new CustomEvent("sp:before-page-swap", {
        detail: { from: activeEntry.page, to: nextEntry.page }
      }));

      activeEntry.root.remove();
      document.body.appendChild(nextEntry.root);
      activeEntry = nextEntry;
      activeKey = key;
      applyPageMetadata(activeEntry);
      initSitePageFeatures(activeEntry.root);

      if (addHistory) {
        history.pushState({ spPage: true }, "", url.href);
      }

      // The browser may still be restoring an old native position while the
      // cached page is being swapped. Apply the route's in-memory position
      // only after the new document flow has had a frame to settle.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          scrollToLocation(url, destinationScrollY);
          updateProgressForActivePage();
        });
      });
      window.dispatchEvent(new CustomEvent("sp:after-page-swap", {
        detail: { page: activeEntry.page, url: url.href }
      }));
      return true;
    } catch (error) {
      console.warn("Portfolio navigation fallback:", error);
      if (addHistory) location.assign(url.href);
      return false;
    }
  }

  // Used by the homepage's existing contact button.
  window.spNavigate = href => navigate(new URL(href, location.href), true);

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const anchor = event.target.closest && event.target.closest("a[href]");
    if (!anchor || anchor.hasAttribute("download") ||
        (anchor.target && anchor.target.toLowerCase() !== "_self") ||
        anchor.relList.contains("external")) return;

    const url = new URL(anchor.href, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith(siteBase)) return;

    event.preventDefault();
    navigate(url, true);
  });

  window.addEventListener("popstate", () => {
    navigate(new URL(location.href), false);
  });
})();

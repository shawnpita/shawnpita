(() => {
  const progress = document.querySelector(".sp-scroll-progress > span");
  const yearNodes = document.querySelectorAll("[data-current-year]");
  const updateProgress = () => {
    if (!progress) return;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const amount = total > 0 ? Math.min(100, Math.max(0, window.scrollY / total * 100)) : 0;
    progress.style.width = amount + "%";
  };

  yearNodes.forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });

  updateProgress();
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);

  const revealItems = document.querySelectorAll("[data-reveal]");
  if (!("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

  revealItems.forEach((item) => revealObserver.observe(item));
})();
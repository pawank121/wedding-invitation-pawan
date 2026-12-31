(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const section = [...document.querySelectorAll("h2")].find(
    (heading) => heading.textContent.trim() === "Photo Gallery",
  )?.closest("section");

  if (section) {
    const previous = section.querySelector('button[aria-label="Previous photo"]');
    const next = section.querySelector('button[aria-label="Next photo"]');
    const viewport = next?.parentElement;
    const stack = viewport?.querySelector('[style*="perspective"]');
    const slides = stack ? [...stack.children] : [];
    const counter = section.querySelector(".tabular-nums");
    const gallery = viewport?.parentElement;
    const lightbox = [...document.querySelectorAll("dialog")].find((dialog) =>
      dialog.querySelector('button[aria-label="Close lightbox"]'),
    );
    const lightboxImage = lightbox
      ? [...lightbox.querySelectorAll("img")].find((image) => !image.closest("button"))
      : null;
    const lightboxCounter = lightbox
      ? [...lightbox.querySelectorAll("div")].find(
          (element) =>
            element.children.length === 0 && /^\d+ \/ \d+$/.test(element.textContent.trim()),
        )
      : null;
    const thumbnails = lightbox
      ? [...lightbox.querySelectorAll('button[aria-label^="View image "]')]
      : [];
    let active = 0;
    let hovering = false;
    let inView = false;
    let carouselTimer;

    const render = () => {
      const count = slides.length;
      slides.forEach((slide, slideIndex) => {
        let offset = (slideIndex - active + count) % count;
        if (offset > count / 2) offset -= count;
        const distance = Math.abs(offset);
        slide.style.transitionDuration = "1100ms";
        slide.style.transform = `translateX(${60 * offset}%) translateZ(${-150 * distance}px) rotateY(${45 * offset}deg) scale(${Math.max(0.7, 1 - 0.15 * distance)})`;
        slide.style.opacity = String(Math.max(0.3, 1 - 0.25 * distance));
        slide.style.zIndex = String(100 - distance);
        slide.classList.toggle("ring-2", distance === 0);
        slide.classList.toggle("ring-white/30", distance === 0);
      });

      if (counter) counter.textContent = `${active + 1} / ${count}`;
      if (lightboxImage && slides[active]) {
        const image = slides[active].querySelector("img");
        lightboxImage.src = image.src;
        lightboxImage.alt = image.alt;
      }
      if (lightboxCounter) lightboxCounter.textContent = `${active + 1} / ${count}`;
      thumbnails.forEach((thumbnail, index) => {
        const selected = index === active;
        thumbnail.setAttribute("aria-current", selected ? "true" : "false");
        thumbnail.classList.toggle("scale-105", selected);
        thumbnail.classList.toggle("shadow-lg", selected);
        thumbnail.classList.toggle("opacity-60", !selected);
        thumbnail.classList.toggle("hover:opacity-100", !selected);
        thumbnail.style.outline = selected ? "2px solid rgb(100, 14, 27)" : "";
        thumbnail.style.outlineOffset = selected ? "2px" : "";
      });
    };

    const setActive = (index) => {
      active = (index + slides.length) % slides.length;
      render();
    };

    const updateCarousel = () => {
      clearInterval(carouselTimer);
      if (!reducedMotion && inView && !hovering && !lightbox?.open && slides.length > 1) {
        carouselTimer = setInterval(() => setActive(active + 1), 1400);
      }
    };

    if (slides.length > 0) {
      render();
      previous?.addEventListener("click", () => setActive(active - 1));
      next?.addEventListener("click", () => setActive(active + 1));
      slides.forEach((slide, index) => {
        slide.addEventListener("click", () => {
          if (index !== active) {
            setActive(index);
          } else if (lightbox && !lightbox.open) {
            lightbox.showModal();
            updateCarousel();
          }
        });
      });
      gallery?.addEventListener("mouseenter", () => {
        hovering = true;
        updateCarousel();
      });
      gallery?.addEventListener("mouseleave", () => {
        hovering = false;
        updateCarousel();
      });

      let touchStart;
      viewport?.addEventListener(
        "touchstart",
        (event) => {
          const touch = event.touches[0];
          touchStart = { x: touch.clientX, y: touch.clientY };
        },
        { passive: true },
      );
      viewport?.addEventListener(
        "touchend",
        (event) => {
          if (!touchStart) return;
          const dx = event.changedTouches[0].clientX - touchStart.x;
          const dy = Math.abs(event.changedTouches[0].clientY - touchStart.y);
          touchStart = null;
          if (Math.abs(dx) > 50 && Math.abs(dx) > dy) setActive(active + (dx < 0 ? 1 : -1));
        },
        { passive: true },
      );

      lightbox?.querySelector('button[aria-label="Previous image"]')?.addEventListener("click", () =>
        setActive(active - 1),
      );
      lightbox?.querySelector('button[aria-label="Next image"]')?.addEventListener("click", () =>
        setActive(active + 1),
      );
      thumbnails.forEach((thumbnail, index) =>
        thumbnail.addEventListener("click", () => setActive(index)),
      );
      lightbox?.addEventListener("close", updateCarousel);
      lightbox?.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") setActive(active - 1);
        if (event.key === "ArrowRight") setActive(active + 1);
      });

      if ("IntersectionObserver" in window && gallery) {
        new IntersectionObserver(
          ([entry]) => {
            inView = entry.isIntersecting;
            updateCarousel();
          },
          { rootMargin: "300px 0px" },
        ).observe(gallery);
      }
    }
  }

  const music = document.querySelector("audio[data-video-audio]");
  if (music && !music.hasAttribute("src")) {
    music.src = "./assets/cards/wedding-invitation-music.mp3";
  }
  const musicButton = document.querySelector(
    'button[aria-label="Play music"], button[aria-label="Pause music"]',
  );
  if (music && musicButton) {
    const musicIcon = musicButton.querySelector("svg")?.parentElement;
    const staticIcon = musicIcon?.innerHTML;
    const animationStyles = document.createElement("style");
    animationStyles.textContent = `
      @keyframes local-cd-spin { to { transform: rotate(360deg); } }
      @keyframes local-music-dance {
        from { transform: scaleY(0.35); }
        to { transform: scaleY(1); }
      }
      [data-music-playing="true"] > div:first-child {
        animation: local-cd-spin 3s linear infinite;
      }
      .local-music-bars {
        display: flex;
        align-items: flex-end;
        gap: 2px;
        height: 16px;
      }
      .local-music-bars span {
        width: 4px;
        border-radius: 9999px;
        background: white;
        transform-origin: bottom;
        animation: local-music-dance 0.6s ease-in-out infinite alternate;
      }
      .local-music-bars span:nth-child(1) { height: 60%; animation-delay: -0.15s; }
      .local-music-bars span:nth-child(2) { height: 100%; animation-delay: -0.4s; }
      .local-music-bars span:nth-child(3) { height: 40%; animation-delay: -0.25s; }
      .local-music-bars span:nth-child(4) { height: 80%; animation-delay: -0.5s; }
      @media (prefers-reduced-motion: reduce) {
        [data-music-playing="true"] > div:first-child,
        .local-music-bars span {
          animation: none;
        }
      }
    `;
    document.head.append(animationStyles);

    const updateMusicButton = () => {
      const playing = !music.paused;
      musicButton.setAttribute("aria-label", playing ? "Pause music" : "Play music");
      musicButton.setAttribute("aria-pressed", String(playing));
      musicButton.dataset.musicPlaying = String(playing);
      if (musicIcon && staticIcon !== undefined) {
        musicIcon.innerHTML = playing
          ? '<div class="local-music-bars" aria-hidden="true"><span></span><span></span><span></span><span></span></div>'
          : staticIcon;
      }
    };
    const startMusic = () => {
      music.play().catch((error) => console.warn("Could not start the local music track.", error));
    };

    musicButton.addEventListener("click", () => {
      if (music.paused) startMusic();
      else music.pause();
    });
    music.addEventListener("play", updateMusicButton);
    music.addEventListener("pause", updateMusicButton);
    music.addEventListener("ended", updateMusicButton);
    updateMusicButton();
    startMusic();
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (event.target instanceof Node && musicButton.contains(event.target)) return;
        if (music.paused) startMusic();
      },
      { once: true },
    );
  }

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const root = document.documentElement;
  const originalScrollBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  root.scrollTop = 0;
  document.body.scrollTop = 0;
  root.style.scrollBehavior = originalScrollBehavior;

  if (reducedMotion) return;

  const main = document.querySelector("main");
  const interactiveSelector =
    "a, button, input, textarea, select, option, img, audio, video, summary, dialog, [role='button'], [role='link'], [contenteditable='true']";
  const scrollKeys = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "]);
  const scrollElement = document.scrollingElement || root;
  let autoScrollEnabled = true;
  let isAnimating = false;
  let startTimer;
  let animationFrame;
  let previousFrame;
  let originalAutoScrollBehavior;
  let touchStart;
  let suppressClickUntil = 0;

  const stopAutoScroll = () => {
    autoScrollEnabled = false;
    clearTimeout(startTimer);
    cancelAnimationFrame(animationFrame);
    animationFrame = undefined;
    previousFrame = undefined;
    if (isAnimating) {
      root.style.scrollBehavior = originalAutoScrollBehavior;
      originalAutoScrollBehavior = undefined;
      isAnimating = false;
    }
  };

  const scroll = (timestamp) => {
    if (!autoScrollEnabled) return;
    if (!isAnimating) {
      isAnimating = true;
      originalAutoScrollBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
    }
    if (previousFrame === undefined) previousFrame = timestamp;
    const delta = Math.min(timestamp - previousFrame, 100);
    previousFrame = timestamp;
    const maxScroll = scrollElement.scrollHeight - window.innerHeight;
    if (maxScroll <= 0 || scrollElement.scrollTop >= maxScroll) return stopAutoScroll();
    scrollElement.scrollTop = Math.min(maxScroll, scrollElement.scrollTop + (20 * delta) / 1000);
    animationFrame = requestAnimationFrame(scroll);
  };

  const resumeAutoScroll = () => {
    if (autoScrollEnabled) return;
    autoScrollEnabled = true;
    previousFrame = undefined;
    animationFrame = requestAnimationFrame(scroll);
  };

  startTimer = setTimeout(() => {
    if (autoScrollEnabled) animationFrame = requestAnimationFrame(scroll);
  }, 2000);

  window.addEventListener(
    "wheel",
    (event) => {
      if (event.deltaY !== 0) stopAutoScroll();
    },
    { passive: true },
  );
  window.addEventListener(
    "touchstart",
    (event) => {
      const touch = event.touches[0];
      touchStart = { x: touch.clientX, y: touch.clientY };
    },
    { passive: true },
  );
  window.addEventListener(
    "touchmove",
    (event) => {
      if (!touchStart) return;
      const touch = event.touches[0];
      const dx = Math.abs(touch.clientX - touchStart.x);
      const dy = Math.abs(touch.clientY - touchStart.y);
      if (dy > 8 && dy > dx) {
        suppressClickUntil = Date.now() + 500;
        touchStart = undefined;
        stopAutoScroll();
      }
    },
    { passive: true },
  );
  window.addEventListener("touchend", () => (touchStart = undefined), { passive: true });
  window.addEventListener(
    "keydown",
    (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (
        scrollKeys.has(event.key) &&
        !target?.closest("input, textarea, select, button, a, [contenteditable='true']")
      ) {
        stopAutoScroll();
      }
    },
    { passive: true },
  );

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const interactive = target.closest(interactiveSelector);
    const customInteractive = target.closest(".cursor-pointer");
    if (interactive || (customInteractive && main?.contains(customInteractive))) {
      stopAutoScroll();
      return;
    }
    if (
      !main?.contains(target) ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.detail === 0 ||
      Date.now() < suppressClickUntil
    ) {
      return;
    }
    if (autoScrollEnabled) stopAutoScroll();
    else resumeAutoScroll();
  });

})();

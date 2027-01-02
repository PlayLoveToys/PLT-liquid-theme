/**
 * Scroll, autoplay, and swipe for DS Carousel shells (data-plt-carousel).
 * Parity with the former Alpine carousel() plugin in alpine-bundle.js.
 *
 * The DS leaves the page indicator to the consumer (`data-plt-carousel-pagination`, one track child per page):
 * page buttons scroll to their page, and scrolling updates `aria-current` or the counter.
 *
 * Markup inserted after load (Section Rendering) is wired with `window.PltCarousel.scan(element)`; a carousel is
 * only wired once.
 */
;(() => {
  const DESKTOP_BP = 1152;
  const SWIPE_THRESHOLD = 50;
  const wired = new WeakSet();

  function isDesktop() {
    return window.innerWidth >= DESKTOP_BP;
  }

  function slideElements(track) {
    return [...track.children].filter((el) => el.nodeType === 1);
  }

  function scrollToIndex(track, slides, index) {
    const slide = slides[index];
    if (!slide) return;
    const left =
      slide.getBoundingClientRect().left -
      track.getBoundingClientRect().left +
      track.scrollLeft;
    track.scrollTo({ left, behavior: 'smooth' });
  }

  function nearestIndex(track, slides) {
    if (!slides.length) return 0;
    const trackLeft = track.getBoundingClientRect().left;
    let best = 0;
    let bestDist = Infinity;
    slides.forEach((slide, i) => {
      const dist = Math.abs(slide.getBoundingClientRect().left - trackLeft);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    return best;
  }

  function initPagination(root, track, slides) {
    const pagination = root.querySelector('[data-plt-carousel-pagination]');
    if (!pagination) return false;

    const buttons = [...pagination.querySelectorAll('[data-plt-carousel-page]')];
    const counter = pagination.querySelector('[data-plt-carousel-current]');
    let shown = 0;
    let frame = null;

    const show = (index) => {
      if (index === shown) return;
      shown = index;
      buttons.forEach((button, i) => {
        if (i === index) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      });
      // Written only on change: the counter is a live region.
      if (counter) counter.textContent = String(index + 1);
    };

    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        scrollToIndex(track, slides, Number.parseInt(button.dataset.pltCarouselPage, 10) || 0);
      });
    });

    track.addEventListener(
      'scroll',
      () => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = null;
          // A hidden track (closed disclosure) has no layout to measure.
          if (track.clientWidth) show(nearestIndex(track, slides));
        });
      },
      { passive: true },
    );

    return true;
  }

  function initRoot(root) {
    if (wired.has(root)) return;
    const track =
      root.querySelector('[data-plt-carousel-track]') || root.querySelector('.plt-carousel__track');
    if (!track) return;
    wired.add(root);

    const slides = slideElements(track);
    const prevBtn = root.querySelector('[data-plt-carousel-prev]');
    const nextBtn = root.querySelector('[data-plt-carousel-next]');
    const intervalMs = Number.parseInt(root.dataset.pltCarouselInterval || '0', 10) || 0;

    let current = 0;
    let autoplayTimer = null;
    let paused = false;
    let touchStartX = null;
    let touchEndX = null;
    let touchStartIndex = null;
    const paged = initPagination(root, track, slides);

    const syncIndex = () => {
      current = nearestIndex(track, slides);
    };

    const go = (delta, from = null) => {
      if (!slides.length) return;
      if (from == null) syncIndex();
      else current = from;
      if (delta < 0) {
        current = current > 0 ? current - 1 : slides.length - 1;
      } else {
        current = current < slides.length - 1 ? current + 1 : 0;
      }
      scrollToIndex(track, slides, current);
    };

    const clearAutoplay = () => {
      if (autoplayTimer) {
        clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    };

    const startAutoplay = () => {
      clearAutoplay();
      if (!intervalMs || isDesktop()) return;
      autoplayTimer = setInterval(() => {
        if (!paused) go(1);
      }, intervalMs);
    };

    const pause = () => {
      paused = true;
      clearAutoplay();
    };

    const resume = () => {
      paused = false;
      startAutoplay();
    };

    prevBtn?.addEventListener('click', () => go(-1));
    nextBtn?.addEventListener('click', () => go(1));

    track.addEventListener(
      'touchstart',
      (event) => {
        pause();
        touchStartX = event.touches[0]?.clientX ?? null;
        touchEndX = null;
        // One swipe turns one page: count from the page under the finger, not from where the native scroll got to.
        touchStartIndex = paged ? nearestIndex(track, slides) : null;
      },
      { passive: true },
    );

    track.addEventListener(
      'touchmove',
      (event) => {
        touchEndX = event.touches[0]?.clientX ?? null;
      },
      { passive: true },
    );

    track.addEventListener(
      'touchend',
      () => {
        if (touchStartX != null && touchEndX != null) {
          const delta = touchStartX - touchEndX;
          if (delta > SWIPE_THRESHOLD) go(1, touchStartIndex);
          else if (delta < -SWIPE_THRESHOLD) go(-1, touchStartIndex);
        }
        touchStartX = null;
        touchEndX = null;
        resume();
      },
      { passive: true },
    );

    const onResize = () => {
      if (isDesktop()) pause();
      else if (!paused) startAutoplay();
    };
    window.addEventListener('resize', onResize);

    if (intervalMs > 0) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) resume();
            else pause();
          });
        },
        { threshold: 0.1 },
      );
      observer.observe(root);
    }

    startAutoplay();
  }

  function scan(scope = document) {
    scope.querySelectorAll('[data-plt-carousel]').forEach(initRoot);
  }

  window.PltCarousel = { scan };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => scan());
  } else {
    scan();
  }
})();
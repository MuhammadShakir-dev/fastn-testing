(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const header = document.querySelector("[data-header]");
  const menuToggle = document.querySelector(".menu-toggle");
  const navLinks = document.querySelector("[data-nav-links]");
  const cursorLight = document.querySelector(".cursor-light");

  const setHeaderState = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 24);
  };

  setHeaderState();
  window.addEventListener("scroll", setHeaderState, { passive: true });

  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    const root = document.documentElement;
    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let scrollFrame = 0;
    let isAnimatingScroll = false;

    const maxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);
    const clampScroll = (value) => Math.min(Math.max(value, 0), maxScroll());

    const stopSmoothScroll = () => {
      cancelAnimationFrame(scrollFrame);
      isAnimatingScroll = false;
      currentY = window.scrollY;
      targetY = window.scrollY;
      root.classList.remove("smooth-scroll-active");
    };

    const renderSmoothScroll = () => {
      currentY += (targetY - currentY) * 0.11;

      if (Math.abs(targetY - currentY) < 0.35) {
        currentY = targetY;
        window.scrollTo(0, currentY);
        isAnimatingScroll = false;
        root.classList.remove("smooth-scroll-active");
        return;
      }

      window.scrollTo(0, currentY);
      scrollFrame = requestAnimationFrame(renderSmoothScroll);
    };

    const scrollSmoothlyTo = (position) => {
      targetY = clampScroll(position);
      if (!isAnimatingScroll) {
        currentY = window.scrollY;
        isAnimatingScroll = true;
        root.classList.add("smooth-scroll-active");
        scrollFrame = requestAnimationFrame(renderSmoothScroll);
      }
    };

    const canScrollWithin = (target, deltaY) => {
      let element = target instanceof Element ? target : null;
      while (element && element !== document.body) {
        const style = window.getComputedStyle(element);
        const allowsScroll = /(auto|scroll)/.test(style.overflowY);
        if (allowsScroll && element.scrollHeight > element.clientHeight + 1) {
          const canMoveDown = deltaY > 0 && element.scrollTop + element.clientHeight < element.scrollHeight - 1;
          const canMoveUp = deltaY < 0 && element.scrollTop > 1;
          if (canMoveDown || canMoveUp) return true;
        }
        element = element.parentElement;
      }
      return false;
    };

    window.addEventListener(
      "wheel",
      (event) => {
        if (
          event.ctrlKey ||
          document.body.classList.contains("menu-open") ||
          Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
          canScrollWithin(event.target, event.deltaY)
        ) {
          return;
        }

        event.preventDefault();
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
        const delta = event.deltaY * unit;
        if (!isAnimatingScroll) targetY = window.scrollY;
        scrollSmoothlyTo(targetY + delta);
      },
      { passive: false },
    );

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      if (link.classList.contains("skip-link")) return;
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const hash = link.getAttribute("href");
        const destination = hash === "#top" ? document.body : document.querySelector(hash);
        if (!destination) return;

        event.preventDefault();
        const headerOffset = header?.offsetHeight ?? 0;
        const destinationY = hash === "#top"
          ? 0
          : destination.getBoundingClientRect().top + window.scrollY - headerOffset - 16;
        scrollSmoothlyTo(destinationY);
        window.history.pushState(null, "", hash);
      });
    });

    window.addEventListener("resize", () => {
      targetY = clampScroll(targetY);
    }, { passive: true });
    window.addEventListener("touchstart", stopSmoothScroll, { passive: true });
    window.addEventListener("keydown", (event) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
        stopSmoothScroll();
      }
    });
  }

  if (menuToggle && navLinks) {
    const closeMenu = () => {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open menu");
      navLinks.classList.remove("is-open");
      document.body.classList.remove("menu-open");
    };

    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Open menu" : "Close menu");
      navLinks.classList.toggle("is-open", !isOpen);
      document.body.classList.toggle("menu-open", !isOpen);
    });

    navLinks.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
  }

  const reveals = [...document.querySelectorAll("[data-reveal]")];
  reveals.forEach((element, index) => {
    element.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
  });

  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6%" },
    );
    reveals.forEach((element) => revealObserver.observe(element));
  } else {
    reveals.forEach((element) => element.classList.add("is-visible"));
  }

  const sectionLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const linkedSections = sectionLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  const updateActiveNav = () => {
    const marker = window.scrollY + window.innerHeight * 0.34;
    let activeSection = null;
    linkedSections.forEach((section) => {
      if (section.offsetTop <= marker) activeSection = section;
    });
    sectionLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${activeSection?.id}`);
    });
  };
  updateActiveNav();
  window.addEventListener("scroll", updateActiveNav, { passive: true });

  document.querySelectorAll(".faq-item button").forEach((button) => {
    button.addEventListener("click", () => {
      const item = button.closest(".faq-item");
      const list = item?.closest(".faq-list");
      if (!item || !list) return;
      const willOpen = !item.classList.contains("is-open");

      list.querySelectorAll(".faq-item").forEach((otherItem) => {
        otherItem.classList.remove("is-open");
        otherItem.querySelector("button")?.setAttribute("aria-expanded", "false");
      });

      if (willOpen) {
        item.classList.add("is-open");
        button.setAttribute("aria-expanded", "true");
      }
    });
  });

  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener(
      "pointermove",
      (event) => {
        if (cursorLight) {
          cursorLight.style.left = `${event.clientX}px`;
          cursorLight.style.top = `${event.clientY}px`;
        }
      },
      { passive: true },
    );

    document.querySelectorAll("[data-spotlight]").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
        card.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
      });
    });

    document.querySelectorAll("[data-tilt]").forEach((element) => {
      element.addEventListener("pointermove", (event) => {
        const rect = element.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        element.style.transform = `perspective(1100px) rotateY(${x * 4 - 2}deg) rotateX(${-y * 4 + 1}deg)`;
      });
      element.addEventListener("pointerleave", () => {
        element.style.transform = "perspective(1100px) rotateY(-2deg) rotateX(1deg)";
      });
    });
  }

  const canvas = document.querySelector("#signal-field");
  const hero = document.querySelector(".hero");
  if (!(canvas instanceof HTMLCanvasElement) || !hero) return;

  const context = canvas.getContext("2d");
  if (!context) return;

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let particles = [];
  let animationFrame = 0;
  let pageVisible = !document.hidden;
  const pointer = { x: -1000, y: -1000 };

  const createParticle = (index) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.16,
    vy: (Math.random() - 0.5) * 0.16,
    radius: index % 9 === 0 ? 1.5 : Math.random() * 0.85 + 0.3,
    alpha: Math.random() * 0.38 + 0.08,
    blue: index % 5 === 0,
  });

  const resizeCanvas = () => {
    const rect = hero.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(hero.offsetHeight));
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const particleCount = Math.max(26, Math.min(68, Math.round(width / 22)));
    particles = Array.from({ length: particleCount }, (_, index) => createParticle(index));
  };

  const draw = () => {
    if (!pageVisible) return;
    context.clearRect(0, 0, width, height);

    particles.forEach((particle, index) => {
      if (!reduceMotion) {
        particle.x += particle.vx;
        particle.y += particle.vy;
      }
      if (particle.x < -10) particle.x = width + 10;
      if (particle.x > width + 10) particle.x = -10;
      if (particle.y < -10) particle.y = height + 10;
      if (particle.y > height + 10) particle.y = -10;

      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = particle.blue
        ? `rgba(74, 128, 239, ${particle.alpha})`
        : `rgba(188, 205, 236, ${particle.alpha})`;
      context.fill();

      if (index % 2 !== 0) return;
      for (let otherIndex = index + 1; otherIndex < particles.length; otherIndex += 1) {
        const other = particles[otherIndex];
        const dx = particle.x - other.x;
        const dy = particle.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance > 105) continue;
        context.beginPath();
        context.moveTo(particle.x, particle.y);
        context.lineTo(other.x, other.y);
        context.strokeStyle = `rgba(69, 102, 163, ${(1 - distance / 105) * 0.065})`;
        context.lineWidth = 0.6;
        context.stroke();
      }

      const pointerDistance = Math.hypot(particle.x - pointer.x, particle.y - pointer.y);
      if (pointerDistance < 150) {
        context.beginPath();
        context.moveTo(particle.x, particle.y);
        context.lineTo(pointer.x, pointer.y);
        context.strokeStyle = `rgba(46, 114, 255, ${(1 - pointerDistance / 150) * 0.17})`;
        context.stroke();
      }
    });

    if (!reduceMotion) animationFrame = requestAnimationFrame(draw);
  };

  hero.addEventListener(
    "pointermove",
    (event) => {
      const rect = hero.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    },
    { passive: true },
  );

  hero.addEventListener("pointerleave", () => {
    pointer.x = -1000;
    pointer.y = -1000;
  });

  document.addEventListener("visibilitychange", () => {
    pageVisible = !document.hidden;
    cancelAnimationFrame(animationFrame);
    if (pageVisible && !reduceMotion) animationFrame = requestAnimationFrame(draw);
  });

  window.addEventListener("resize", resizeCanvas, { passive: true });
  resizeCanvas();
  draw();
})();

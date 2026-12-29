(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-clip]").forEach((el) => {
    const text = el.getAttribute("data-clip") || el.textContent.trim();
    el.innerHTML = text
      .split(" ")
      .map((word) => {
        const letters = Array.from(word)
          .map((ch) => `<span class="clip-up">${ch}</span>`)
          .join("");
        return `<span class="clip-word">${letters}</span>`;
      })
      .join(" ");
  });

  const header = document.querySelector(".site-header");
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle("is-solid", y > 40);
    header.classList.toggle("is-clear", y <= 40);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  document.querySelector(".more-btn")?.addEventListener("click", (e) => {
    e.currentTarget.parentElement.classList.toggle("open");
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".more")) {
      document.querySelector(".more")?.classList.remove("open");
    }
  });

  const menuBtn = document.querySelector(".menu-btn");
  const mobile = document.querySelector(".mobile-nav");
  menuBtn?.addEventListener("click", () => {
    const open = mobile.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "Close" : "Menu";
  });

  document.querySelectorAll(".faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.parentElement;
      const was = item.classList.contains("open");
      document.querySelectorAll(".faq-item").forEach((n) => n.classList.remove("open"));
      if (!was) item.classList.add("open");
      btn.setAttribute("aria-expanded", String(!was));
    });
  });

  document.querySelectorAll("video[data-lazy]").forEach((video) => {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        if (!video.src) video.src = video.dataset.src;
        video.play().catch(() => {});
        io.disconnect();
      },
      { rootMargin: "200px" },
    );
    io.observe(video);
  });

  if (reduce) {
    document.querySelectorAll(".sr").forEach((el) => el.classList.add("is-in"));
  } else {
    document.querySelectorAll(".sr").forEach((el) => {
      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            el.classList.remove("is-in");
            requestAnimationFrame(() => {
              requestAnimationFrame(() => el.classList.add("is-in"));
            });
          } else {
            el.classList.remove("is-in");
          }
        },
        { threshold: 0.16, rootMargin: "0px 0px -10% 0px" },
      );
      io.observe(el);
    });
  }

  /* Interactive Free Marketing & Visibility Audit Brief */
  const auditForm = document.getElementById("auditForm");
  if (auditForm) {
    const goalPlans = {
      "Paid Ads & Lead Generation": {
        tier: "Recommended: Growth Retainer (From ₦150k/mo)",
        checks: [
          "Audit current Meta/Google ad targeting, creative hooks, and cost-per-lead leaks.",
          "Connect click-to-WhatsApp and landing page tracking so every naira spent is measurable.",
          "Launch 2–3 high-intent campaign angles within 7 days of kickoff."
        ]
      },
      "SEO & AI Search Visibility": {
        tier: "Recommended: Free Visibility Audit + SEO Setup",
        checks: [
          "Fix title tags, canonical URLs, sitemaps, and Schema.org JSON-LD for Google & AI search.",
          "Optimize Google Business Profile and local Lagos/Nigeria intent keywords.",
          "Publish authoritative proof pages so ChatGPT, Perplexity & Google cite your brand."
        ]
      },
      "Website or Online Store": {
        tier: "Recommended: Digital Presence (From ₦150k)",
        checks: [
          "Speed and mobile UX review tailored for Nigerian 4G networks.",
          "Clear value proposition above the fold with WhatsApp & Paystack conversion paths.",
          "Built-in SEO foundation and analytics tracking from day one."
        ]
      },
      "Full Marketing Retainer": {
        tier: "Recommended: Full Growth Partner (Custom Scope)",
        checks: [
          "Full-funnel audit across website conversion, search visibility, content, and paid ads.",
          "Weekly KPI reporting tied directly to enquiries, store orders, and pipeline.",
          "Dedicated creative, copy, and technical execution under one Lagos team."
        ]
      }
    };

    const resultBox = document.getElementById("auditResult");
    const resultTitle = document.getElementById("auditResultTitle");
    const resultTier = document.getElementById("auditResultTier");
    const resultChecks = document.getElementById("auditResultChecks");
    const waBtn = document.getElementById("auditWaBtn");
    const mailBtn = document.getElementById("auditMailBtn");
    const copyBtn = document.getElementById("auditCopyBtn");
    let latestSummary = "";

    auditForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const goal = document.getElementById("auditGoal").value;
      const biz = document.getElementById("auditBiz").value.trim();
      const url = document.getElementById("auditUrl").value.trim();
      const budget = document.getElementById("auditBudget").value;
      const plan = goalPlans[goal] || goalPlans["Full Marketing Retainer"];

      resultTitle.textContent = `48-Hr Growth Plan for ${biz}`;
      resultTier.textContent = plan.tier;
      resultChecks.innerHTML = plan.checks.map((item) => `<li>${item}</li>`).join("");

      latestSummary = [
        "Hi Hoberg Digital Agency, I'd like my free 48-hour Marketing & Visibility Audit:",
        `• Business: ${biz}`,
        `• Website / IG: ${url}`,
        `• Primary Goal: ${goal}`,
        `• Budget: ${budget}`
      ].join("\n");

      waBtn.href = `https://wa.me/2348104289365?text=${encodeURIComponent(latestSummary)}`;
      mailBtn.href = `mailto:hello@hoberg.com.ng?subject=${encodeURIComponent(
        `Free Growth Audit Request — ${biz}`
      )}&body=${encodeURIComponent(latestSummary)}`;

      resultBox.hidden = false;
      resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    copyBtn?.addEventListener("click", () => {
      if (!latestSummary || !navigator.clipboard) return;
      navigator.clipboard.writeText(latestSummary).then(() => {
        const orig = copyBtn.textContent;
        copyBtn.textContent = "Copied!";
        setTimeout(() => {
          copyBtn.textContent = orig;
        }, 2000);
      });
    });
  }

  if (!reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".hero .btn").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - rect.left - rect.width / 2) * 0.2;
        const dy = (e.clientY - rect.top - rect.height / 2) * 0.2;
        btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transform = "";
      });
    });
  }

  /*
   * From Uiverse.io by anand_4957 - https://uiverse.io/anand_4957/moody-ladybug-99
   * MIT License, Copyright (c) anand_4957 (Anand Kotadiya)
   * Plays pre-navigation speeder launch animation on red hero/header CTA clicks.
   */
  const speederOverlay = document.getElementById("speederLaunch");
  const launchTriggers = document.querySelectorAll("[data-speeder-launch]");
  if (speederOverlay && launchTriggers.length && !reduce) {
    let launching = false;
    let launchTimer = 0;

    const finishLaunch = (href) => {
      speederOverlay.classList.remove("is-active");
      speederOverlay.setAttribute("aria-hidden", "true");
      launching = false;
      if (href && href.startsWith("#")) {
        const dest = document.querySelector(href);
        if (dest) {
          dest.scrollIntoView({ behavior: "smooth", block: "start" });
          const firstField = dest.querySelector("input, select");
          if (firstField) {
            setTimeout(() => firstField.focus({ preventScroll: true }), 450);
          }
          return;
        }
      }
      if (href) window.location.href = href;
    };

    launchTriggers.forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        if (launching) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        launching = true;
        const href = trigger.getAttribute("href") || "#audit";
        speederOverlay.classList.add("is-active");
        speederOverlay.setAttribute("aria-hidden", "false");
        clearTimeout(launchTimer);
        launchTimer = setTimeout(() => finishLaunch(href), 920);
      });
    });

    speederOverlay.addEventListener("click", () => {
      if (!launching) return;
      clearTimeout(launchTimer);
      finishLaunch("#audit");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && launching) {
        clearTimeout(launchTimer);
        finishLaunch("#audit");
      }
    });
  }
})();

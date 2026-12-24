/* VINCORA — site behaviour. No libraries. */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /* Sticky header hairline on scroll */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* Mobile menu */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("primary-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    window.matchMedia("(min-width: 961px)").addEventListener("change", function (mq) {
      if (mq.matches) setOpen(false);
    });
  }

  /* Draw the process line when it enters the viewport */
  var lines = document.querySelectorAll(".process, [data-journey], [data-compare], .case");
  if (lines.length) {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-drawn");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.35 }
      );
      lines.forEach(function (el) { io.observe(el); });
    } else {
      lines.forEach(function (el) { el.classList.add("is-drawn"); });
    }
  }

  /* Trust figures: count from data-from to the number in the page, once, as they come into view.
     The page always holds the real number, so no script or reduced motion just shows it. */
  var counts = document.querySelectorAll("[data-count]");
  if (counts.length && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var countUp = function (el) {
      var to = parseInt(el.textContent, 10), from = parseInt(el.getAttribute("data-from"), 10) || 0;
      if (isNaN(to) || to === from) return;
      el.style.minWidth = el.offsetWidth + "px"; /* hold the final width so nothing shifts */
      var dur = 1100 + Math.min(600, Math.abs(to - from) * 4), start = null;
      el.textContent = from;
      function frame(now) {
        if (start === null) start = now;
        var t = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(from + (to - from) * e);
        if (t < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    };
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { cio.unobserve(entry.target); countUp(entry.target); }
      });
    }, { threshold: 0.6 });
    counts.forEach(function (el) { cio.observe(el); });
  }

  /* Services: a site that builds itself. On wide screens the step crossing the middle of the
     screen sets how far the mock has got; on narrow ones the mock plays through once when seen.
     The page ships the finished mock, so no script or reduced motion just shows it complete. */
  var build = document.querySelector("[data-build]");
  if (build && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var mock = build.querySelector("[data-build-mock]");
    var bSteps = [].slice.call(build.querySelectorAll(".build__step"));
    var capN = build.querySelector(".build__caption-n"), capT = build.querySelector(".build__caption-t");
    var wideMq = window.matchMedia("(min-width: 961px)"), wideMode = wideMq.matches;
    var stage = -1, timer = null, observers = [];
    var setStage = function (n) {
      if (n === stage) return;
      stage = n;
      for (var i = 1; i <= bSteps.length; i++) mock.classList.toggle("is-s" + i, i <= n);
      bSteps.forEach(function (s, i) {
        s.classList.toggle("is-active", i === n - 1);
        if (wideMode && i < n) s.classList.add("is-drawn");
      });
      if (capN && n > 0) {
        capN.textContent = (n < 10 ? "0" : "") + n;
        capT.textContent = bSteps[n - 1].querySelector("h3").textContent;
      }
    };
    build.classList.add("is-live");
    setStage(0);
    if (wideMode) {
      var sio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var n = parseInt(e.target.getAttribute("data-step"), 10);
          if (e.isIntersecting) setStage(Math.max(n, 1));
          else if (e.rootBounds && e.boundingClientRect.top > e.rootBounds.bottom && stage === n) setStage(n - 1); /* scrolled back up past it */
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      bSteps.forEach(function (s) { sio.observe(s); });
      observers.push(sio);
    } else {
      var pio = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        pio.disconnect();
        var n = 0;
        timer = setInterval(function () {
          setStage(++n);
          if (n >= bSteps.length) clearInterval(timer);
        }, 1300);
      }, { threshold: 0.5 });
      pio.observe(mock);
      observers.push(pio);
      /* the steps below draw their icons as each scrolls into view */
      var dio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("is-drawn"); dio.unobserve(e.target); }
        });
      }, { threshold: 0.6 });
      bSteps.forEach(function (s) { dio.observe(s); });
      observers.push(dio);
    }
    /* Crossing the breakpoint mid-visit: settle on the finished site rather than juggle modes */
    wideMq.addEventListener("change", function () {
      observers.forEach(function (o) { o.disconnect(); });
      clearInterval(timer);
      build.classList.remove("is-live");
      wideMode = false;
      setStage(bSteps.length);
      bSteps.forEach(function (s) { s.classList.add("is-drawn"); s.classList.remove("is-active"); });
    });
  } else if (build) {
    build.querySelectorAll(".build__step").forEach(function (s) { s.classList.add("is-drawn"); });
  }

  /* Our work: a guided tour of each site. While a project is on screen its homepage glides
     to each numbered feature in turn; hovering pauses it, and picking a feature takes over. */
  var reduceTour = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-showcase]").forEach(function (sc) {
    var art = sc.closest(".case");
    var screen = sc.querySelector(".showcase__screen"), page = sc.querySelector(".showcase__page");
    var dots = [].slice.call(sc.querySelectorAll(".showcase__dot"));
    var btns = [].slice.call(art.querySelectorAll("[data-goto]"));
    var idx = 0, timer = null, auto = !reduceTour, seen = false, held = false;
    var go = function (i) {
      idx = i;
      var dot = null;
      dots.forEach(function (d) {
        var on = d.getAttribute("data-spot") === String(i);
        d.classList.toggle("is-active", on);
        if (on) dot = d;
      });
      btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-goto") === String(i))); });
      var onPhone = !!(dot && dot.closest(".showcase__phone"));
      sc.classList.toggle("is-phone", onPhone);
      if (onPhone) return; /* the phone feature: leave the big screen where it is */
      var y = 0;
      if (dot) {
        var ph = page.offsetHeight, sh = screen.clientHeight;
        y = Math.max(0, Math.min(ph - sh, parseFloat(dot.getAttribute("data-y")) * ph - sh * 0.38));
      }
      page.style.transform = "translateY(" + -Math.round(y) + "px)";
    };
    var stop = function () { clearTimeout(timer); timer = null; };
    var tick = function () {
      var next = idx >= btns.length ? 0 : idx + 1;
      go(next);
      timer = setTimeout(tick, next === 0 ? 2200 : 3400);
    };
    var start = function () { if (auto && seen && !held && !timer) timer = setTimeout(tick, 900); };
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        auto = false; stop();
        var i = parseInt(b.getAttribute("data-goto"), 10);
        go(idx === i ? 0 : i); /* pick it again to go back to the top */
      });
    });
    sc.addEventListener("mouseenter", function () { held = true; stop(); });
    sc.addEventListener("mouseleave", function () { held = false; start(); });
    window.addEventListener("resize", function () { if (idx) go(idx); }, { passive: true });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        seen = entries[0].isIntersecting;
        if (seen) start(); else stop();
      }, { threshold: 0.55 }).observe(sc);
    }
  });

  /* Contact: arriving from "I want a site like this" on Our work. Only known projects are used. */
  var likedForm = document.getElementById("contact-form");
  if (likedForm && window.URLSearchParams) {
    var LIKED = { "westerman": "Westerman & Co", "foresters": "Adwick Park Foresters FC", "doncaster-doors": "Doncaster Doors & Joinery" };
    var liked = LIKED[new URLSearchParams(window.location.search).get("like")];
    if (liked) {
      likedForm.querySelector('[name="liked_site"]').value = liked;
      var need = likedForm.querySelector('[name="need"]');
      if (need && !need.value) need.value = "I liked the " + liked + " site and would like something similar for my business.";
    }
  }

  /* "Sound familiar?": a chat with Joe & Sam. Each problem arrives as a message and gets an answer.
     Visitors pick theirs from the chips; left alone, it carries on by itself while on screen. */
  var chat = document.querySelector("[data-chat]");
  if (chat && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var chatLog = chat.querySelector(".chat__log");
    var replies = chat.querySelector(".chat__replies");
    var chips = [].slice.call(chat.querySelectorAll("[data-ask]"));
    var typing = document.createElement("li");
    typing.className = "msg msg--us msg--typing is-in";
    typing.setAttribute("aria-hidden", "true");
    typing.innerHTML = "<i></i><i></i><i></i>";
    var asked = {}, busy = false, driving = true, onScreen = false, nextTimer = null;
    var toBottom = function () { chatLog.scrollTo({ top: chatLog.scrollHeight, behavior: "smooth" }); };
    var showMsg = function (sel) {
      var m = chatLog.querySelector(sel);
      chatLog.appendChild(m); /* keep the log in the order it was asked */
      m.classList.add("is-in");
      toBottom();
    };
    var remaining = function () { return chips.filter(function (c) { return !asked[c.getAttribute("data-ask")]; }); };
    var queueNext = function () {
      clearTimeout(nextTimer);
      if (driving && onScreen && !busy && remaining().length) nextTimer = setTimeout(function () { ask(remaining()[0].getAttribute("data-ask")); }, 2600);
    };
    var ask = function (n) {
      if (busy || asked[n]) return;
      busy = true; asked[n] = true;
      chips.forEach(function (c) { c.disabled = true; });
      var chip = chat.querySelector('[data-ask="' + n + '"]');
      chip.classList.add("is-sent");
      showMsg('.msg--you[data-turn="' + n + '"]');
      setTimeout(function () { chatLog.appendChild(typing); toBottom(); }, 450);
      setTimeout(function () {
        if (typing.parentNode) typing.parentNode.removeChild(typing);
        showMsg('.msg--us[data-turn="' + n + '"]');
        chip.hidden = true;
        busy = false;
        chips.forEach(function (c) { c.disabled = false; });
        if (!remaining().length) {
          replies.hidden = true;
          setTimeout(function () { showMsg('.msg--end'); }, 900);
        } else queueNext();
      }, 1700);
    };
    chat.classList.add("is-live");
    replies.hidden = false;
    chips.forEach(function (c) {
      c.addEventListener("click", function () { driving = false; clearTimeout(nextTimer); ask(c.getAttribute("data-ask")); });
    });
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      if (!onScreen) { clearTimeout(nextTimer); return; }
      if (!Object.keys(asked).length) { clearTimeout(nextTimer); nextTimer = setTimeout(function () { ask("1"); }, 500); }
      else queueNext();
    }, { threshold: 0.6 }).observe(chat);
  }

  /* FAQ: keep one answer open at a time (native <details> stays keyboard accessible) */
  document.querySelectorAll(".faq").forEach(function (faq) {
    faq.addEventListener(
      "toggle",
      function (e) {
        if (!e.target.open) return;
        faq.querySelectorAll("details[open]").forEach(function (d) {
          if (d !== e.target) d.open = false;
        });
      },
      true
    );
  });

  /* Forms: validation + success message */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validateField(field) {
    var input = field.querySelector("input, select, textarea");
    if (!input) return true;
    var value = input.value.trim();
    var error = "";
    if (input.required && !value) {
      error = field.getAttribute("data-msg-required") || "Please fill this in.";
    } else if (input.type === "email" && value && !EMAIL_RE.test(value)) {
      error = "Please enter a valid email address, like name@business.co.uk.";
    }
    var errEl = field.querySelector(".field__error");
    if (error) {
      field.setAttribute("data-invalid", "");
      input.setAttribute("aria-invalid", "true");
      if (errEl) errEl.textContent = error;
    } else {
      field.removeAttribute("data-invalid");
      input.removeAttribute("aria-invalid");
      if (errEl) errEl.textContent = "";
    }
    return !error;
  }

  document.querySelectorAll("form[data-validate]").forEach(function (form) {
    var fields = Array.prototype.slice.call(form.querySelectorAll(".field"));
    var summary = form.querySelector(".form-error-summary");

    fields.forEach(function (field) {
      var input = field.querySelector("input, select, textarea");
      if (!input) return;
      input.addEventListener("blur", function () {
        if (input.value.trim() || field.hasAttribute("data-invalid")) validateField(field);
      });
      input.addEventListener("input", function () {
        if (field.hasAttribute("data-invalid")) validateField(field);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstInvalid = null;
      var count = 0;
      fields.forEach(function (field) {
        if (!validateField(field)) {
          count++;
          if (!firstInvalid) firstInvalid = field.querySelector("input, select, textarea");
        }
      });
      if (count) {
        if (summary) {
          summary.hidden = false;
          summary.textContent =
            count === 1 ? "One field needs your attention." : count + " fields need your attention.";
        }
        firstInvalid.focus();
        return;
      }
      if (summary) summary.hidden = true;

      var button = form.querySelector('button[type="submit"]');
      var showSuccess = function () {
        var success = document.getElementById(form.getAttribute("data-success"));
        form.hidden = true;
        if (success) {
          success.hidden = false;
          success.focus();
        }
      };

      /* Posts to the form's action (Netlify Forms, action="/").
         With no action set, it only shows the success message: connect a form service before launch. */
      var action = form.getAttribute("action");
      if (!action) {
        showSuccess();
        return;
      }
      if (button) {
        button.disabled = true;
        button.textContent = "Sending…";
      }
      /* Netlify Forms expects a URL-encoded post that includes the hidden form-name field.
         Give up after 20 seconds so the button never sits on "Sending…" forever. */
      var controller = window.AbortController ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;
      fetch(action, {
        method: "POST",
        body: new URLSearchParams(new FormData(form)).toString(),
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        signal: controller ? controller.signal : undefined
      })
        .then(function (res) {
          if (timer) clearTimeout(timer);
          if (!res.ok) throw new Error("Request failed");
          showSuccess();
        })
        .catch(function () {
          if (timer) clearTimeout(timer);
          if (button) {
            button.disabled = false;
            button.textContent = button.getAttribute("data-label") || "Send";
          }
          if (summary) {
            summary.hidden = false;
            summary.textContent =
              "Sorry, that didn't send. Please try again, or email us at samuel@vincora.co.uk.";
            summary.focus();
          }
        });
    });
  });

  /* Business quiz: 3 taps, then the best page for you.
     Lives in the homepage hero ([data-quiz]) and in a dialog opened by "Help me choose" ([data-quiz-open]).
     Nothing opens on its own. Edit the questions, wording and pages here. */
  var QUIZ = {
    questions: [
      {
        key: "stage",
        text: "Which of these sounds like you?",
        options: [
          { value: "new", label: "Starting a new business" },
          { value: "nosite", label: "Running a business with no website" },
          { value: "redo", label: "Replacing an old website" },
          { value: "grow", label: "Growing an established business" },
          { value: "other", label: "Something else" }
        ]
      },
      {
        key: "size",
        text: "How many pages do you think you'll need?",
        options: [
          { value: "small", label: "Up to 5" },
          { value: "medium", label: "6 to 14" },
          { value: "large", label: "15 or more" },
          { value: "unsure", label: "Not sure yet" }
        ]
      },
      {
        key: "need",
        text: "What do you want to know first?",
        options: [
          { value: "speed", label: "How fast it can be live" },
          { value: "price", label: "What it will cost" },
          { value: "work", label: "What you've built before" },
          { value: "included", label: "What's included" }
        ]
      }
    ],
    intros: {
      "new": "Starting out? You'll want to look credible from day one.",
      "nosite": "No website yet? Let's get you a professional one without a long, expensive project.",
      "redo": "Replacing a tired site? We rebuild it properly.",
      "grow": "Growing an established business? You need a site that keeps up with you, and room to add more as you go.",
      "other": "Whatever you're working on, here's the best place to start."
    },
    results: {
      "speed": { href: "/process.html", title: "How the 48 hours works", text: "Every step from the free call to launch day, and what we need from you to start the clock.", cta: "See our process" },
      "price": { href: "/pricing.html", title: "How pricing works", text: "Websites from \u00a3200 during our launch offer (until 31 March 2027), priced by size, with a fixed quote agreed in writing before we start.", cta: "See pricing" },
      "work": { href: "/work.html", title: "Our work", text: "Websites we've built, with the story behind each one.", cta: "See our work" },
      "included": { href: "/services.html", title: "What's included", text: "Design, build, mobile, hosting and support, with SEO on Standard and Complete.", cta: "See what's included" }
    },
    /* When the visitor wants to know the cost, send them to the pricing page for the size of site they need */
    sizePricing: {
      "small": { href: "/pricing-starting-out.html", title: "Starter, for up to 5 pages", text: "Starter websites of up to 5 pages for \u00a3200 until 31 March 2027 (then \u00a3350), with your quote agreed in writing before we start.", cta: "See pricing for starting out" },
      "medium": { href: "/pricing-growing.html", title: "Standard, for 6 or more pages", text: "Standard websites of 6 or more pages from \u00a3550, with your quote agreed in writing before we start.", cta: "See pricing for growing businesses" },
      "large": { href: "/pricing-established.html", title: "Complete, for 15 or more pages", text: "Complete websites of 15 or more pages from \u00a31,000, with your quote agreed in writing before we start.", cta: "See pricing for established businesses" }
    }
  };

  var quizCount = 0;

  function buildQuiz(root) {
    var id = "quiz-" + ++quizCount;
    var answers = {};
    var step = 0;

    function el(tag, cls, text) {
      var node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text) node.textContent = text;
      return node;
    }

    function focusHeading() {
      var h = root.querySelector(".quiz__q");
      if (h) h.focus();
    }

    function renderQuestion() {
      var q = QUIZ.questions[step];
      var wrap = el("div", "quiz__step");
      var top = el("div", "quiz__top");
      top.appendChild(el("p", "quiz__count", "Question " + (step + 1) + " of " + QUIZ.questions.length));
      var bar = el("div", "quiz__bar");
      bar.setAttribute("aria-hidden", "true");
      var fill = el("span");
      fill.style.width = ((step + 1) / (QUIZ.questions.length + 1)) * 100 + "%";
      bar.appendChild(fill);
      top.appendChild(bar);
      wrap.appendChild(top);

      var heading = el("p", "quiz__q", q.text);
      heading.id = id + "-q" + step;
      heading.tabIndex = -1;
      wrap.appendChild(heading);

      var list = el("ul", "quiz__options");
      list.setAttribute("role", "list");
      list.setAttribute("aria-labelledby", heading.id);
      q.options.forEach(function (opt) {
        var li = el("li");
        var b = el("button", "quiz__option", opt.label);
        b.type = "button";
        if (answers[q.key] === opt.value) b.setAttribute("aria-pressed", "true");
        b.addEventListener("click", function () {
          answers[q.key] = opt.value;
          step++;
          render();
        });
        li.appendChild(b);
        list.appendChild(li);
      });
      wrap.appendChild(list);

      if (step > 0) {
        var back = el("button", "quiz__link", "\u2190 Back");
        back.type = "button";
        back.addEventListener("click", function () { step--; render(); });
        wrap.appendChild(back);
      }
      return wrap;
    }

    function renderResult() {
      var r = QUIZ.results[answers.need];
      if (answers.need === "price" && QUIZ.sizePricing[answers.size]) r = QUIZ.sizePricing[answers.size];
      var wrap = el("div", "quiz__step quiz__result");
      wrap.appendChild(el("p", "quiz__count", "Your best fit"));
      var heading = el("p", "quiz__q", r.title);
      heading.tabIndex = -1;
      wrap.appendChild(heading);
      wrap.appendChild(el("p", "quiz__text", QUIZ.intros[answers.stage] + " " + r.text));

      var row = el("div", "btn-row");
      var go = el("a", "btn");
      go.href = r.href;
      go.appendChild(document.createTextNode(r.cta + " "));
      var arrow = el("span", "arrow", "\u2192");
      arrow.setAttribute("aria-hidden", "true");
      go.appendChild(arrow);
      row.appendChild(go);
      var call = el("a", "btn btn--ghost", "Book a free call");
      call.href = "/contact.html#book";
      row.appendChild(call);
      wrap.appendChild(row);

      var again = el("button", "quiz__link", "Start again");
      again.type = "button";
      again.addEventListener("click", function () { answers = {}; step = 0; render(); });
      wrap.appendChild(again);
      return wrap;
    }

    function render() {
      var keepFocus = root.contains(document.activeElement);
      var body = root.querySelector(".quiz__body");
      if (!body) {
        body = el("div", "quiz__body");
        root.appendChild(body);
      }
      body.textContent = "";
      body.appendChild(step < QUIZ.questions.length ? renderQuestion() : renderResult());
      if (keepFocus) focusHeading();
    }

    var fallback = root.querySelector(".quiz-card__fallback");
    if (fallback) fallback.remove();
    root.classList.add("quiz");
    render();
    return { reset: function () { answers = {}; step = 0; render(); } };
  }

  document.querySelectorAll("[data-quiz]").forEach(buildQuiz);

  /* "Help me choose": the same quiz in a modal dialog. Native <dialog> traps focus, closes on Esc
     and hands focus back to the button. */
  var openers = document.querySelectorAll("[data-quiz-open]");
  if (openers.length && typeof HTMLDialogElement === "function") {
    var dialog = document.createElement("dialog");
    dialog.className = "quiz-dialog";
    dialog.setAttribute("aria-labelledby", "quiz-dialog-title");
    dialog.innerHTML =
      '<div class="quiz-dialog__inner">' +
      '<div class="quiz-dialog__head"><h2 id="quiz-dialog-title">Find the right page for you</h2>' +
      '<button class="quiz-dialog__close" type="button" aria-label="Close">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' +
      "</button></div>" +
      '<p class="quiz-dialog__lead">Three quick questions. Skip any time.</p>' +
      '<div class="quiz-dialog__quiz"></div></div>';
    document.body.appendChild(dialog);
    var dialogQuiz = buildQuiz(dialog.querySelector(".quiz-dialog__quiz"));

    var closeDialog = function () { dialog.close(); };
    dialog.querySelector(".quiz-dialog__close").addEventListener("click", closeDialog);
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) closeDialog(); /* click on the backdrop */
    });
    var lastOpener = null;
    dialog.addEventListener("close", function () {
      document.documentElement.classList.remove("has-dialog");
      /* If it was opened from the mobile menu (now closed), hand focus to the menu button instead */
      if (lastOpener && !lastOpener.offsetParent && toggle) toggle.focus();
    });

    openers.forEach(function (btn) {
      btn.hidden = false;
      btn.addEventListener("click", function () {
        lastOpener = btn;
        if (nav && nav.classList.contains("is-open") && toggle) toggle.click();
        dialogQuiz.reset();
        document.documentElement.classList.add("has-dialog");
        dialog.showModal();
        var first = dialog.querySelector(".quiz__option");
        if (first) first.focus();
      });
    });
  }

  /* Quiet Constellations: the generative background behind the hero, page headers and final call to action.
     Seeded Poisson-disc nodes, joined by a minimum spanning tree, sized by how connected they are,
     like the nodes in the Vincora mark. On the homepage it grows once from its largest hub, then rests.
     No loops, no libraries. Reduced motion, a hidden tab or no canvas support get the still image. */
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)");
  var COL = { link: "107,113,128", node: "142,108,255", lav: "196,181,253", dust: "164,168,179", spark: "221,214,254" };

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function smooth(e0, e1, x) {
    var t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }
  /* Where the constellation may gather, so it stays out from behind the words */
  var DENSITY = {
    hero: function (x, y, w, h) {
      /* Phones: gather all around the 3D phone in the top half, like desktop, then trail off
         down the right-hand side beside the headline, keeping clear of the words and buttons */
      if (w < 601) return 0.9 * Math.max(smooth(0.6, 0.42, y / h), 0.7 * smooth(0.7, 1, x / w) * smooth(0.92, 0.55, y / h));
      if (w < 961) return 0.85 * smooth(0.6, 1, x / w) * smooth(0.3, 0.04, y / h);
      return Math.max(smooth(0.5, 0.7, x / w), 0.7 * smooth(0.88, 1, y / h) * smooth(0.5, 0.62, x / w));
    },
    page: function (x, y, w, h) {
      if (w < 961) return 0.8 * smooth(0.6, 1, x / w) * smooth(0.4, 0.05, y / h);
      return smooth(0.5, 0.82, x / w);
    },
    edges: function (x, y, w) {
      var d = Math.abs(x / w - 0.5) * 2;
      return smooth(w < 961 ? 0.7 : 0.5, 0.95, d);
    }
  };

  /* Bridson's Poisson-disc sampling */
  function poisson(w, h, r, rand) {
    var cell = r / Math.SQRT2, gw = Math.ceil(w / cell), gh = Math.ceil(h / cell);
    var grid = new Array(gw * gh), pts = [], active = [];
    function add(p) { pts.push(p); active.push(p); grid[Math.floor(p[1] / cell) * gw + Math.floor(p[0] / cell)] = p; }
    add([rand() * w, rand() * h]);
    while (active.length) {
      var i = Math.floor(rand() * active.length), base = active[i], found = false;
      for (var k = 0; k < 24; k++) {
        var ang = rand() * Math.PI * 2, rad = r * (1 + rand());
        var x = base[0] + Math.cos(ang) * rad, y = base[1] + Math.sin(ang) * rad;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        var gx = Math.floor(x / cell), gy = Math.floor(y / cell), ok = true;
        for (var yy = Math.max(0, gy - 2); yy <= Math.min(gh - 1, gy + 2) && ok; yy++) {
          for (var xx = Math.max(0, gx - 2); xx <= Math.min(gw - 1, gx + 2); xx++) {
            var q = grid[yy * gw + xx];
            if (q && (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y) < r * r) { ok = false; break; }
          }
        }
        if (ok) { add([x, y]); found = true; break; }
      }
      if (!found) active.splice(i, 1);
    }
    return pts;
  }

  function buildSky(w, h, seed, mode) {
    var rand = rng(seed), dens = DENSITY[mode] || DENSITY.page;
    var narrow = w < 961;
    var nodes = poisson(w, h, narrow ? 46 : 62, rand).filter(function (p) {
      p[2] = dens(p[0], p[1], w, h);
      return p[2] > 0.04 && rand() < p[2];
    });
    var dust = poisson(w, h, narrow ? 30 : 34, rand).filter(function (p) {
      p[2] = dens(p[0], p[1], w, h);
      return rand() < p[2] * 0.55;
    });
    var n = nodes.length, edges = [], deg = new Array(n).fill(0);
    if (n > 1) {
      /* Prim's minimum spanning tree: the shortest set of lines that joins every node */
      var inTree = new Array(n).fill(false), best = new Array(n).fill(Infinity), from = new Array(n).fill(-1);
      best[0] = 0;
      for (var it = 0; it < n; it++) {
        var u = -1;
        for (var j = 0; j < n; j++) if (!inTree[j] && (u < 0 || best[j] < best[u])) u = j;
        inTree[u] = true;
        if (from[u] >= 0) { edges.push([from[u], u]); deg[u]++; deg[from[u]]++; }
        for (var v = 0; v < n; v++) {
          if (inTree[v]) continue;
          var dx = nodes[u][0] - nodes[v][0], dy = nodes[u][1] - nodes[v][1], d2 = dx * dx + dy * dy;
          if (d2 < best[v]) { best[v] = d2; from[v] = u; }
        }
      }
      /* Drop links that are much longer than the spacing, so separate clusters read as separate */
      var maxLen = (narrow ? 46 : 62) * 2.6;
      edges = edges.filter(function (e) {
        var a = nodes[e[0]], b = nodes[e[1]], keep = Math.hypot(a[0] - b[0], a[1] - b[1]) < maxLen;
        if (!keep) { deg[e[0]]--; deg[e[1]]--; }
        return keep;
      });
      /* A few extra short links, so it reads as a network rather than a diagram */
      for (var a = 0; a < n; a++) {
        if (rand() > 0.14) continue;
        var bestB = -1, bestD = Infinity;
        for (var b = 0; b < n; b++) {
          if (b === a) continue;
          var linked = edges.some(function (e) { return (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a); });
          var dd = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]);
          if (!linked && dd < bestD) { bestD = dd; bestB = b; }
        }
        if (bestB >= 0 && bestD < maxLen * 0.8) { edges.push([a, bestB]); deg[a]++; deg[bestB]++; }
      }
    }
    /* Size follows connections, as in the mark: the busiest node is the hub */
    var hub = 0;
    for (var m = 1; m < n; m++) if (deg[m] * nodes[m][2] > deg[hub] * nodes[hub][2]) hub = m;
    var R = narrow ? [1.6, 1.6, 2.2, 3, 3.8] : [1.8, 1.8, 2.6, 3.4, 4.4];
    var out = nodes.map(function (p, i) {
      return { x: p[0], y: p[1], d: p[2], r: i === hub ? R[4] * 1.45 : R[Math.min(deg[i], 4)], lav: deg[i] <= 1 && rand() < 0.22, depth: -1 };
    });
    /* Breadth-first depth from the hub, which sets the growth order */
    var adj = out.map(function () { return []; });
    edges.forEach(function (e) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); });
    var maxDepth = 0, queue = n ? [hub] : [];
    if (n) out[hub].depth = 0;
    while (queue.length) {
      var c = queue.shift();
      adj[c].forEach(function (nb) {
        if (out[nb].depth < 0) { out[nb].depth = out[c].depth + 1; maxDepth = Math.max(maxDepth, out[nb].depth); queue.push(nb); }
      });
    }
    out.forEach(function (o) { if (o.depth < 0) o.depth = Math.round(rand() * maxDepth); });
    return { nodes: out, edges: edges, dust: dust, maxDepth: maxDepth, adj: adj };
  }

  function drawSky(ctx, sky, t) {
    /* t: growth time in steps (Infinity = finished) */
    ctx.lineCap = "round";
    var dustA = Math.min(1, t / 2);
    sky.dust.forEach(function (p) {
      ctx.fillStyle = "rgba(" + COL.dust + "," + (0.16 * p[2] * dustA).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(p[0], p[1], 0.9, 0, 6.2832); ctx.fill();
    });
    ctx.lineWidth = 1.15;
    sky.edges.forEach(function (e) {
      var a = sky.nodes[e[0]], b = sky.nodes[e[1]];
      if (a.depth > b.depth) { var s = a; a = b; b = s; }
      var p = Math.min(1, Math.max(0, t - a.depth));
      if (p <= 0) return;
      ctx.strokeStyle = "rgba(" + COL.link + "," + (0.5 * Math.min(a.d, b.d) + 0.12).toFixed(3) + ")";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p);
      ctx.stroke();
    });
    sky.nodes.forEach(function (o) {
      var p = Math.min(1, Math.max(0, t - o.depth + 0.15) / 0.6);
      if (p <= 0) return;
      ctx.fillStyle = "rgba(" + (o.lav ? COL.lav : COL.node) + "," + ((0.3 + 0.7 * o.d) * p).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r * (0.6 + 0.4 * p), 0, 6.2832); ctx.fill();
    });
  }

  /* Sparks: every few seconds a small light runs a few links through the network, and each node it
     reaches glows briefly. Up to five at a time, only while the sky is on screen and the tab is open.
     The still sky is cached, so a spark frame is one image copy plus a few small strokes. */
  var SPARK = { speed: 150, tail: 58, glow: 1300, gapMin: 450, gapMax: 1500, max: 5, head: 2, halo: 11 };
  function rgba(c, a) { return "rgba(" + c + "," + Math.max(0, a).toFixed(3) + ")"; }

  function initConstellation(canvas) {
    var ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    var seed = parseInt(canvas.getAttribute("data-seed"), 10) || 48;
    var mode = canvas.getAttribute("data-constellation") || "page";
    var grow = canvas.hasAttribute("data-grow");
    var sky = null, lastW = 0, lastH = 0, grown = !grow;
    var base = document.createElement("canvas"), bctx = base.getContext("2d");
    var sparks = [], glows = [], running = false, timer = null, last = 0;
    var ready = !grow, inView = !("IntersectionObserver" in window);

    function size() {
      var rect = canvas.getBoundingClientRect();
      var w = Math.round(rect.width), h = Math.round(rect.height);
      if (!w || !h || (w === lastW && h === lastH)) return false;
      lastW = w; lastH = h;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = base.width = w * dpr; canvas.height = base.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sky = buildSky(w, h, seed, mode);
      drawSky(bctx, sky, Infinity);
      sparks = []; glows = [];
      return true;
    }
    function still() { if (!sky) return; ctx.clearRect(0, 0, lastW, lastH); ctx.drawImage(base, 0, 0, lastW, lastH); }

    function canSpark() { return ready && inView && !document.hidden && !REDUCED.matches && sky && sky.edges.length; }
    function schedule(delay) {
      clearTimeout(timer);
      timer = setTimeout(spawn, delay != null ? delay : SPARK.gapMin + Math.random() * (SPARK.gapMax - SPARK.gapMin));
    }
    function kick() { if (!timer && canSpark()) schedule(300 + Math.random() * 600); }
    function spawn() {
      timer = null;
      if (!canSpark()) return; /* kick() starts it again when the sky is back on screen */
      if (sparks.length < SPARK.max) {
        var path = walk();
        if (path) { sparks.push({ path: path, seg: 0, dist: 0, trav: 0 }); start(); }
      }
      schedule();
    }
    /* A short wander from a node, never doubling back, favouring the clearer parts of the sky */
    function walk() {
      var nodes = sky.nodes, adj = sky.adj;
      for (var tries = 0; tries < 16; tries++) {
        var s = Math.floor(Math.random() * nodes.length);
        if (!adj[s].length || Math.random() > nodes[s].d) continue;
        var path = [s], hops = 3 + Math.floor(Math.random() * 5);
        while (path.length <= hops) {
          var next = adj[path[path.length - 1]].filter(function (nb) { return path.indexOf(nb) < 0; });
          if (!next.length) break;
          path.push(next[Math.floor(Math.random() * next.length)]);
        }
        if (path.length > 1) return path;
      }
      return null;
    }
    function start() {
      if (running) return;
      running = true; last = 0;
      requestAnimationFrame(tick);
    }
    function drawGlow(g, now) {
      var k = (now - g.t0) / SPARK.glow;
      if (k >= 1) return false;
      var o = sky.nodes[g.i];
      var a = (k < 0.12 ? k / 0.12 : 1 - smooth(0.12, 1, k)) * g.s * (0.45 + 0.55 * o.d);
      var rad = o.r * 4 + 8;
      var rg = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, rad);
      rg.addColorStop(0, rgba(COL.lav, 0.5 * a));
      rg.addColorStop(1, rgba(COL.lav, 0));
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(o.x, o.y, rad, 0, 6.2832); ctx.fill();
      ctx.fillStyle = rgba(COL.spark, 0.85 * a);
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r * (1 + 0.35 * a), 0, 6.2832); ctx.fill();
      return true;
    }
    function drawSpark(s, a, b, len) {
      var ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
      var hx = a.x + ux * s.dist, hy = a.y + uy * s.dist;
      var t0 = Math.max(0, s.dist - SPARK.tail), tx = a.x + ux * t0, ty = a.y + uy * t0;
      var vis = Math.min(1, s.trav / 24) * (0.5 + 0.5 * Math.min(a.d, b.d));
      var lg = ctx.createLinearGradient(tx, ty, hx, hy);
      lg.addColorStop(0, rgba(COL.spark, 0));
      lg.addColorStop(1, rgba(COL.spark, 0.85 * vis));
      ctx.strokeStyle = lg; ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      var rg = ctx.createRadialGradient(hx, hy, 0, hx, hy, SPARK.halo);
      rg.addColorStop(0, rgba(COL.spark, 0.6 * vis));
      rg.addColorStop(1, rgba(COL.spark, 0));
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(hx, hy, SPARK.halo, 0, 6.2832); ctx.fill();
      ctx.fillStyle = rgba("255,255,255", 0.95 * vis);
      ctx.beginPath(); ctx.arc(hx, hy, SPARK.head, 0, 6.2832); ctx.fill();
    }
    function tick(now) {
      if (!sky) { running = false; return; }
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      still();
      glows = glows.filter(function (g) { return drawGlow(g, now); });
      sparks = sparks.filter(function (s) {
        var step = SPARK.speed * dt;
        s.dist += step; s.trav += step;
        var a = sky.nodes[s.path[s.seg]], b = sky.nodes[s.path[s.seg + 1]], len = Math.hypot(b.x - a.x, b.y - a.y);
        while (s.dist >= len) {
          s.dist -= len; s.seg++;
          var end = s.seg >= s.path.length - 1;
          glows.push({ i: s.path[s.seg], t0: now, s: end ? 1 : 0.5 });
          if (end) return false;
          a = b; b = sky.nodes[s.path[s.seg + 1]]; len = Math.hypot(b.x - a.x, b.y - a.y);
        }
        drawSpark(s, a, b, len);
        return true;
      });
      if (sparks.length || glows.length) requestAnimationFrame(tick);
      else { running = false; still(); }
    }

    function animate() {
      grown = true;
      if (!sky) return;
      if (REDUCED.matches || document.hidden || !sky.nodes.length) { still(); ready = true; kick(); return; }
      /* One-off reveal, about 1.2s in total; the sparks begin once it has settled */
      var step = Math.min(160, 1200 / Math.max(1, sky.maxDepth + 1)), begin = null;
      function frame(now) {
        if (begin === null) begin = now;
        var t = (now - begin) / step;
        ctx.clearRect(0, 0, lastW, lastH);
        drawSky(ctx, sky, t);
        if (t < sky.maxDepth + 1.2) requestAnimationFrame(frame);
        else { still(); ready = true; kick(); }
      }
      requestAnimationFrame(frame);
    }
    size();
    if (!grow) still();
    if ("IntersectionObserver" in window) {
      var seen = new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView && grow && !grown) animate();
        kick();
      }, { threshold: 0.2 });
      seen.observe(canvas);
    } else if (grow) animate();
    document.addEventListener("visibilitychange", kick);

    if ("ResizeObserver" in window) {
      var queued = false;
      new ResizeObserver(function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () {
          queued = false;
          if (size() && grown) still();
        });
      }).observe(canvas);
    }
  }
  document.querySelectorAll("canvas[data-constellation]").forEach(initConstellation);

  /* Hero showcase: the 3D phone cycles through client sites until someone taps a name.
     With reduced motion it stays on the first site until a name is tapped. */
  document.querySelectorAll("[data-hero-showcase]").forEach(function (root) {
    var shots = root.querySelectorAll("[data-showcase-shot]");
    var tabs = root.querySelectorAll("[data-showcase-tab]");
    var link = root.querySelector("[data-showcase-link]");
    var tabRow = root.querySelector(".showcase3d__tabs");
    if (!shots.length || shots.length !== tabs.length || !link || !tabRow) return;
    var current = 0;
    var timer = null;
    var touched = false;
    var still = window.matchMedia("(prefers-reduced-motion: reduce)");

    function show(i) {
      current = i;
      shots.forEach(function (img, j) { img.classList.toggle("is-active", j === i); });
      tabs.forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
      root.style.setProperty("--glow", tabs[i].getAttribute("data-glow"));
      link.href = tabs[i].getAttribute("data-href");
      link.setAttribute("aria-label", "See " + tabs[i].getAttribute("data-name") + " in our work");
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }
    function start() {
      stop();
      if (touched || still.matches) return;
      timer = setInterval(function () {
        if (!document.hidden) show((current + 1) % tabs.length);
      }, 4500);
    }
    function hold() { touched = true; stop(); }

    tabs.forEach(function (b, i) {
      b.addEventListener("click", function () { hold(); show(i); });
    });
    root.addEventListener("pointerenter", hold);
    root.addEventListener("focusin", hold);
    if (still.addEventListener) still.addEventListener("change", start);
    tabRow.hidden = false;
    start();
  });

  /* Footer year */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

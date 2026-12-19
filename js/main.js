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
  var lines = document.querySelectorAll(".process");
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

      /* Posts to the form's action when one is set (e.g. Formspree or Netlify Forms).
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
      fetch(action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      })
        .then(function (res) {
          if (!res.ok) throw new Error("Request failed");
          showSuccess();
        })
        .catch(function () {
          if (button) {
            button.disabled = false;
            button.textContent = button.getAttribute("data-label") || "Send";
          }
          if (summary) {
            summary.hidden = false;
            summary.textContent =
              "Sorry, that didn't send. Please try again, or email us directly.";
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
          { value: "other", label: "Something else" }
        ]
      },
      {
        key: "size",
        text: "Roughly what does your business turn over a month?",
        options: [
          { value: "small", label: "Up to \u00a310k" },
          { value: "medium", label: "\u00a310k to \u00a350k" },
          { value: "large", label: "Over \u00a350k" },
          { value: "unsure", label: "Not sure or rather not say" }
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
      "other": "Whatever you're working on, here's the best place to start."
    },
    results: {
      "speed": { href: "process.html", title: "How the 48 hours works", text: "Every step from the free call to launch day, and what we need from you to start the clock.", cta: "See our process" },
      "price": { href: "pricing.html", title: "How pricing works", text: "One fixed price, agreed in writing before we start, and a short form to request yours.", cta: "See pricing" },
      "work": { href: "work.html", title: "Our work", text: "Websites we've built, with the story behind each one.", cta: "See our work" },
      "included": { href: "services.html", title: "What's included", text: "Design, build, mobile, SEO basics, hosting and support, all in one fixed price.", cta: "See what's included" }
    },
    /* When the visitor wants to know the cost, send them to the pricing page for their stage */
    sizePricing: {
      "small": { href: "pricing-starting-out.html", title: "Pricing for businesses starting out", text: "Packages and offers for businesses turning over up to \u00a310k a month, each at one fixed price agreed before we start.", cta: "See pricing for starting out" },
      "medium": { href: "pricing-growing.html", title: "Pricing for growing businesses", text: "Packages and offers for businesses turning over \u00a310k to \u00a350k a month, each at one fixed price agreed before we start.", cta: "See pricing for growing businesses" },
      "large": { href: "pricing-established.html", title: "Pricing for established businesses", text: "Packages and offers for established businesses, with a fixed price and a fixed date agreed on the call.", cta: "See pricing for established businesses" }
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
      call.href = "contact.html#book";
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

  /* Footer year */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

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

  /* Footer year */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

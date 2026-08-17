// ===== Dananz — interactions: responsive scale, scroll reveal, validation =====
(function () {
  "use strict";

  /* ---------------------------------------------------------------------
   * 1. Responsive scale — ONLY for the 900–1439px "shrunk desktop" band.
   *    Below 900px a real responsive layout takes over (see style.css'
   *    @media rules), so the transform is switched off entirely there.
   * ------------------------------------------------------------------- */
  var DESIGN_WIDTH = 1440;
  var MOBILE_BREAKPOINT = 900;
  var wrap = document.getElementById("scale-wrap");
  var page = wrap ? wrap.querySelector(".page") : null;

  function applyScale() {
    if (!wrap || !page) return;
    var vw = window.innerWidth;

    if (vw < MOBILE_BREAKPOINT) {
      wrap.style.transform = "none";
      wrap.style.height = "auto";
      document.body.style.minHeight = "";
      return;
    }

    var scale = vw < DESIGN_WIDTH ? vw / DESIGN_WIDTH : 1;
    wrap.style.transform = "scale(" + scale + ")";
    var pageHeight = page.offsetHeight;
    document.body.style.minHeight = pageHeight * scale + "px";
    wrap.style.height = pageHeight + "px";
  }

  window.addEventListener("resize", applyScale);
  window.addEventListener("load", applyScale);
  applyScale();

  /* ---------------------------------------------------------------------
   * 2. Scroll-reveal animation for .reveal / .reveal-fade elements
   * ------------------------------------------------------------------- */
  function initReveal() {
    var targets = document.querySelectorAll(".reveal, .reveal-fade");
    if (!targets.length) return;

    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("visible"); });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach(function (el) { io.observe(el); });

    // Safety net: some browsers/webviews throttle or never fire
    // IntersectionObserver callbacks for backgrounded/inactive tabs.
    // Content must never stay permanently invisible because of that, so
    // anything still hidden a couple of seconds after load is revealed
    // unconditionally as a fallback.
    setTimeout(function () {
      document.querySelectorAll(".reveal:not(.visible), .reveal-fade:not(.visible)")
        .forEach(function (el) { el.classList.add("visible"); });
    }, 2000);
  }
  initReveal();

  /* ---------------------------------------------------------------------
   * 3. Validation helpers
   * ------------------------------------------------------------------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var PHONE_RE = /^[0-9+()\-\s]{7,20}$/;
  var NAME_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]{2,40}$/;

  function setFieldState(fieldEl, errorEl, valid, message) {
    if (!fieldEl) return;
    fieldEl.classList.toggle("field-invalid", !valid && !!message);
    fieldEl.classList.toggle("field-valid", valid);
    if (errorEl) {
      errorEl.textContent = message || "";
      errorEl.classList.toggle("visible", !!message);
    }
  }

  function validateValue(value, rule) {
    value = (value || "").trim();
    switch (rule) {
      case "name":
        if (!value) return "This field is required.";
        if (!NAME_RE.test(value)) return "Use letters only (2-40 characters).";
        return "";
      case "email":
        if (!value) return "Email is required.";
        if (!EMAIL_RE.test(value)) return "Enter a valid email address.";
        return "";
      case "phone":
        if (!value) return "Phone number is required.";
        if (!PHONE_RE.test(value)) return "Enter a valid phone number.";
        return "";
      case "message":
        if (!value) return "Please write a message.";
        if (value.length < 10) return "Message should be at least 10 characters.";
        if (value.length > 1000) return "Message is too long (max 1000 characters).";
        return "";
      default:
        return "";
    }
  }

  /* ---------------------------------------------------------------------
   * 4. Contact form (contact.html)
   * ------------------------------------------------------------------- */
  var contactForm = document.getElementById("contact-form");
  if (contactForm) {
    var fields = [
      { input: contactForm.querySelector("#field-first-name"), field: contactForm.querySelector("#wrap-first-name"), error: contactForm.querySelector("#error-first-name"), rule: "name" },
      { input: contactForm.querySelector("#field-last-name"), field: contactForm.querySelector("#wrap-last-name"), error: contactForm.querySelector("#error-last-name"), rule: "name" },
      { input: contactForm.querySelector("#field-email"), field: contactForm.querySelector("#wrap-email"), error: contactForm.querySelector("#error-email"), rule: "email" },
      { input: contactForm.querySelector("#field-phone"), field: contactForm.querySelector("#wrap-phone"), error: contactForm.querySelector("#error-phone"), rule: "phone" },
      { input: contactForm.querySelector("#field-message"), field: contactForm.querySelector("#wrap-message"), error: contactForm.querySelector("#error-message"), rule: "message" }
    ];

    function validateField(f, showValid) {
      var msg = validateValue(f.input.value, f.rule);
      setFieldState(f.field, f.error, !msg && (showValid || f.input.value.trim() !== ""), msg);
      return !msg;
    }

    fields.forEach(function (f) {
      if (!f.input) return;
      f.input.addEventListener("blur", function () { validateField(f, true); });
      f.input.addEventListener("input", function () {
        // Live-clear errors as the user fixes them; don't nag on first keystrokes.
        if (f.field.classList.contains("field-invalid")) validateField(f, true);
      });
    });

    var successEl = document.getElementById("contact-success");

    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var allValid = true;
      fields.forEach(function (f) {
        if (!f.input) return;
        if (!validateField(f, true)) allValid = false;
      });

      if (!allValid) {
        var firstInvalid = fields.find(function (f) { return f.field && f.field.classList.contains("field-invalid"); });
        if (firstInvalid && firstInvalid.input) firstInvalid.input.focus();
        if (successEl) {
          successEl.textContent = "Please fix the highlighted fields above.";
          successEl.style.color = "#e5484d";
          successEl.classList.add("visible");
        }
        return;
      }

      var btn = contactForm.querySelector("button[type='submit']");
      var btnSpan = btn ? btn.querySelector("span") : null;
      var original = btnSpan ? btnSpan.textContent : "";
      if (btn) btn.disabled = true;
      if (btnSpan) btnSpan.textContent = "Sending…";

      // No backend exists yet — simulate a network round trip so the UI
      // behaves like a real submit, then confirm and reset.
      setTimeout(function () {
        if (btnSpan) btnSpan.textContent = "Message Sent ✓";
        if (successEl) {
          successEl.textContent = "Thanks! Your message has been sent — we'll get back to you soon.";
          successEl.style.color = "#2f9e5c";
          successEl.classList.add("visible");
        }
        setTimeout(function () {
          contactForm.reset();
          fields.forEach(function (f) {
            if (f.field) f.field.classList.remove("field-valid", "field-invalid");
            if (f.error) f.error.classList.remove("visible");
          });
          if (btnSpan) btnSpan.textContent = original;
          if (btn) btn.disabled = false;
          if (successEl) successEl.classList.remove("visible");
        }, 2600);
      }, 700);
    });
  }

  /* ---------------------------------------------------------------------
   * 5. Newsletter subscribe forms (present on every page footer)
   * ------------------------------------------------------------------- */
  document.querySelectorAll(".newsletter-form").forEach(function (form) {
    var input = form.querySelector(".newsletter-input");
    var arrow = form.querySelector(".newsletter-arrow");
    var error = form.querySelector(".newsletter-error");
    if (!input || !arrow) return;

    function attempt() {
      var msg = validateValue(input.value, "email");
      var invalid = !!msg;
      input.classList.toggle("field-invalid", invalid);
      input.classList.toggle("field-valid", !invalid);
      if (error) {
        error.textContent = msg;
        error.classList.toggle("visible", invalid);
      }
      if (!invalid) {
        var original = input.getAttribute("placeholder");
        input.value = "";
        input.placeholder = "Subscribed! ✓ Thank you";
        input.classList.add("field-valid");
        setTimeout(function () {
          input.placeholder = original;
          input.classList.remove("field-valid");
        }, 3000);
      }
    }

    arrow.addEventListener("click", attempt);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); attempt(); }
    });
    input.addEventListener("input", function () {
      if (input.classList.contains("field-invalid")) {
        input.classList.remove("field-invalid");
        if (error) error.classList.remove("visible");
      }
    });
  });

  /* ---------------------------------------------------------------------
   * 6. Social icons — real link targets are unknown yet, so clicks are
   *    intercepted with a small, honest "coming soon" acknowledgement
   *    instead of silently doing nothing or dead-linking to "#".
   * ------------------------------------------------------------------- */
  document.querySelectorAll(".icon[data-social]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      var label = el.getAttribute("data-social");
      var original = el.getAttribute("title");
      el.setAttribute("title", label + " — coming soon");
      el.classList.add("pulse");
      setTimeout(function () { el.classList.remove("pulse"); }, 300);
    });
  });

  /* ---------------------------------------------------------------------
   * 7. Header shadow-on-scroll (subtle depth cue once the page moves)
   * ------------------------------------------------------------------- */
  var logoEls = document.querySelectorAll(".logo");
  if (logoEls.length) {
    // no-op placeholder kept intentionally simple — header is
    // absolutely positioned inside .page, not a fixed bar, matching Figma.
  }
})();

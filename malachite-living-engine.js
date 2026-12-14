/* Malachite calm-motion layer: keep the interface lively without constant movement. */
(function () {
  "use strict";
  if (window.__mlLivingStarted) return;
  window.__mlLivingStarted = true;

  var phrases = [
    "Bienvenue dans Malachite 💗 Ici, les belles rencontres commencent par une vraie conversation.",
    "Prends ton temps. Une rencontre sincère vaut mieux que mille likes ✨",
    "Un profil complet donne plus envie de faire connaissance 🌸",
    "Reste respectueux, authentique et toi-même.",
    "Tu peux découvrir et discuter tranquillement."
  ];
  var phraseIndex = -1;
  var faces = ["🥰", "🐻", "🐰", "🦊", "🐼", "🐱", "🦋", "💗"];
  var faceIndex = 0;

  function create(tag, attrs, content) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function installCalmMotionStyles() {
    if (document.getElementById("ml-stability-overrides")) return;
    var style = document.createElement("style");
    style.id = "ml-stability-overrides";
    style.textContent = [
      "html{scroll-behavior:auto!important}",
      "#ml-sparkles,#bgfx,.cpf,.mh,.hrt{display:none!important}",
      "#ml-mascot{width:52px!important;height:52px!important;right:12px!important;animation:none!important;transform:none!important;box-shadow:0 5px 16px rgba(139,28,72,.16)!important}",
      "#ml-mascot:after{display:none!important;animation:none!important}",
      "#ml-mascot .ml-face{font-size:28px!important}",
      ".ml-reveal{opacity:1!important;transform:none!important;transition:none!important}",
      ".ml-ripple,.ml-heart-pop{display:none!important}",
      ".card,.plan,.pop,.wel,header,.beat,.cup,.bgh,.hrt,.mal-startup-mark,body:before,body:after{animation:none!important}",
      "#ml-progress{height:2px!important;box-shadow:none!important;transition:width .08s linear!important}",
      "body.mal-chat-mode #ml-mascot,body.mal-chat-mode #ml-progress{display:none!important}",
      "@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}"
    ].join("");
    document.head.appendChild(style);
  }

  function setup() {
    if (!document.body) return;
    installCalmMotionStyles();

    if (!document.getElementById("ml-progress")) {
      document.body.appendChild(create("div", { id: "ml-progress", "aria-hidden": "true" }));
    }

    if (!document.getElementById("ml-mascot")) {
      var mascot = create("button", {
        id: "ml-mascot",
        type: "button",
        "aria-label": "Afficher un conseil Malachite",
        "aria-expanded": "false"
      });
      mascot.innerHTML = '<span class="ml-face" aria-hidden="true">🥰</span><span class="ml-count" aria-hidden="true">✦</span><span class="ml-speech" role="status" aria-live="polite"><small>Un petit mot de Malachite</small><span class="ml-words"></span></span>';
      mascot.addEventListener("click", function () {
        phraseIndex = (phraseIndex + 1) % phrases.length;
        faceIndex = (faceIndex + 1) % faces.length;
        mascot.querySelector(".ml-face").textContent = faces[faceIndex];
        mascot.querySelector(".ml-words").textContent = phrases[phraseIndex];
        var expanded = mascot.classList.toggle("speaking");
        mascot.setAttribute("aria-expanded", expanded ? "true" : "false");
        window.clearTimeout(mascot._hide);
        if (expanded) {
          mascot._hide = window.setTimeout(function () {
            mascot.classList.remove("speaking");
            mascot.setAttribute("aria-expanded", "false");
          }, 5000);
        }
      });
      document.body.appendChild(mascot);
    }
    updateProgress();
  }

  var progressFrame = 0;
  function updateProgress() {
    var root = document.documentElement;
    var range = root.scrollHeight - root.clientHeight;
    var percent = range > 0 ? Math.max(0, Math.min(100, root.scrollTop / range * 100)) : 0;
    var bar = document.getElementById("ml-progress");
    if (bar) bar.style.width = percent.toFixed(2) + "%";
  }

  window.addEventListener("scroll", function () {
    if (progressFrame) return;
    var schedule = window.requestAnimationFrame || function (callback) { return window.setTimeout(callback, 16); };
    progressFrame = schedule(function () {
      progressFrame = 0;
      updateProgress();
    });
  }, { passive: true });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup, { once: true });
  } else {
    setup();
  }
})();

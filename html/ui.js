(function () {
  if (window.__txtoUi) return;
  window.__txtoUi = true;

  var DRAFT_KEY = "txto_draft_content";

  function $(id) {
    return document.getElementById(id);
  }

  function isCreatePage() {
    var path = location.pathname.replace(/\/+$/, "") || "/";
    return (path === "/" || path === "/post" || path === "/new") && !!$("content-input") && !!$("submit") && !$("ori-edit-code");
  }

  function toast(text) {
    var el = document.createElement("div");
    el.className = "tx-ui-note";
    el.setAttribute("role", "status");
    el.textContent = text;
    var host = $("beforecreate") || document.querySelector(".maincard") || document.body;
    host.insertBefore(el, host.firstChild);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  function copyText(text, btn) {
    if (!text) return;
    var done = function () {
      var old = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(function () { btn.textContent = old; }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {});
    } else {
      var area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      document.body.removeChild(area);
    }
  }

  function addCopy(target) {
    if (!target || target.getAttribute("data-tx-copy") === "1") return;
    target.setAttribute("data-tx-copy", "1");
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tx-ui-copy";
    btn.textContent = "Copy";
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      copyText((target.textContent || "").trim(), btn);
    });
    if (target.parentNode) target.parentNode.insertBefore(btn, target.nextSibling);
  }

  function enhanceSuccess() {
    ["editcode", "posturl", "editurl"].forEach(function (id) {
      var el = $(id);
      if (el && (el.textContent || "").trim()) addCopy(el);
    });
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
  }

  function enhancePasswords() {
    ["password1", "password2"].forEach(function (id) {
      var input = $(id);
      if (!input || input.parentNode.classList.contains("tx-ui-pass")) return;
      var wrap = document.createElement("div");
      wrap.className = "tx-ui-pass";
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tx-ui-toggle";
      btn.textContent = "Show";
      btn.setAttribute("aria-label", "Show password");
      btn.addEventListener("click", function () {
        var hidden = input.type === "password";
        input.type = hidden ? "text" : "password";
        btn.textContent = hidden ? "Hide" : "Show";
        btn.setAttribute("aria-label", hidden ? "Hide password" : "Show password");
      });
      wrap.appendChild(btn);
    });
  }

  function enhanceEditor() {
    var input = $("content-input");
    if (!input) return;
    var meta = document.createElement("div");
    meta.className = "tx-ui-meta";
    var count = document.createElement("span");
    var hint = document.createElement("span");
    hint.textContent = "Ctrl / ⌘ + Enter to submit";
    meta.appendChild(count);
    meta.appendChild(hint);
    input.insertAdjacentElement("afterend", meta);

    function refresh() {
      var n = (input.value || "").length;
      count.textContent = n + (n === 1 ? " character" : " characters");
    }
    input.addEventListener("input", refresh);
    refresh();

    input.addEventListener("keydown", function (ev) {
      if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
        var submit = $("submit");
        if (!submit) return;
        ev.preventDefault();
        submit.click();
      }
    });

    if (!isCreatePage()) return;
    try {
      var saved = localStorage.getItem(DRAFT_KEY);
      if (saved && !input.value) {
        input.value = saved;
        refresh();
        toast("Draft restored");
      }
    } catch (e) {}
    input.addEventListener("input", function () {
      try {
        if (input.value) localStorage.setItem(DRAFT_KEY, input.value);
        else localStorage.removeItem(DRAFT_KEY);
      } catch (e) {}
    });
  }

  function enhanceOverlay() {
    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Escape") return;
      var close = document.querySelector(".close-btn");
      if (close) close.click();
    });
  }

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  function markNav() {
    var path = location.pathname.replace(/\/+$/, "") || "/";
    var links = document.querySelectorAll(".tx-nav a");
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute("href") || "";
      var active = href === path || (href === "/" && (path === "/new" || path === "/post"));
      if (href === "/my" && path.indexOf("/user") === 0) active = true;
      if (active) links[i].classList.add("is-active");
    }
  }

  ready(function () {
    markNav();
    enhanceEditor();
    enhancePasswords();
    enhanceOverlay();
    enhanceSuccess();
    setTimeout(enhanceSuccess, 400);
  });
})();

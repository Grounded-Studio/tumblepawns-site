// Tumblepawns site: language switch, mobile menu, videos.
(function () {
  var root = document.documentElement;

  // EN / NL
  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () {
      root.lang = b.dataset.l;
      localStorage.setItem("lang", b.dataset.l);
    });
  });

  // current page in the menu
  var page = document.body.dataset.page.replace(/^blog-.*/, "blog");
  document.querySelectorAll(".links a[data-p]").forEach(function (a) {
    if (a.dataset.p === page) a.classList.add("on");
  });

  // hamburger menu (mobile)
  var burger = document.querySelector(".burger");
  var menu = document.getElementById("menu");
  function setOpen(open) {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (burger && menu) {
    burger.addEventListener("click", function () { setOpen(!document.body.classList.contains("menu-open")); });
    menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
    window.addEventListener("resize", function () { if (window.innerWidth > 1100) setOpen(false); });
  }

  // videos: one at a time, and stop when the language changes
  var vids = document.querySelectorAll("video");
  function stopOthers(keep) { vids.forEach(function (v) { if (v !== keep) v.pause(); }); }
  vids.forEach(function (v) { v.addEventListener("play", function () { stopOthers(v); }); });
  document.querySelectorAll(".lang button").forEach(function (b) { b.addEventListener("click", function () { stopOthers(null); }); });
})();

// contact form -> the shared Grounded Studio mail endpoint (same as the other app sites)
(function () {
  var form = document.getElementById("contactForm");
  if (!form) return;
  var MAIL = "contact@grounded-studio.app";
  var T = {
    en: { bad: "Please fill in your name, a valid email address and a message.", busy: "Sending…",
          ok: "Thank you! Your message has been sent. We usually answer within a few days.",
          err: "Sending didn't work. Your text is still here. ", link: "Send it with your mail app" },
    nl: { bad: "Vul je naam, een geldig e-mailadres en een bericht in.", busy: "Bezig met versturen…",
          ok: "Bedankt! Je bericht is verstuurd. We antwoorden meestal binnen een paar dagen.",
          err: "Versturen lukte niet. Je tekst staat er nog. ", link: "Verstuur het met je mail-app" }
  };
  var box = document.getElementById("formStatus"), btn = document.getElementById("sendBtn");
  var topic = form.elements.topic, device = document.getElementById("deviceField");
  function lang() { return document.documentElement.lang === "nl" ? "nl" : "en"; }
  function say(kind, text) { box.className = "form-status " + kind; box.textContent = text; }
  function labels() { [].forEach.call(topic.options, function (o) { o.textContent = o.dataset[lang()]; }); }
  function onTopic() { device.hidden = topic.value !== "Bug report"; }
  function pick(k) { [].forEach.call(topic.options, function (o) { if (o.dataset.k === k) o.selected = true; }); onTopic(); }
  labels();
  document.querySelectorAll(".lang button").forEach(function (b) { b.addEventListener("click", function () { labels(); say("", ""); }); });
  topic.addEventListener("change", onTopic);
  pick(new URLSearchParams(location.search).get("topic"));   // contact.html?topic=idea
  document.getElementById("ideaCard").addEventListener("click", function (e) {
    e.preventDefault(); pick("idea"); form.elements.message.focus();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = T[lang()], v = function (n) { return form.elements[n].value.trim(); };
    if (v("_honey")) return;
    var wrong = { name: !v("name"), email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email")), message: !v("message") }, first = null;
    Object.keys(wrong).forEach(function (n) {
      form.elements[n].classList.toggle("bad", wrong[n]);
      if (wrong[n] && !first) first = form.elements[n];
    });
    if (first) { say("err", t.bad); first.focus(); return; }
    var data = { name: v("name"), email: v("email"), topic: topic.value, message: v("message"), product: "Tumblepawns", language: lang() };
    if (!device.hidden && v("device")) data.device = v("device");
    btn.disabled = true; say("ok", t.busy);
    fetch("https://api.buildexact.app/contact.php", { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || String(j.success) !== "true") throw 0; }); })
      .then(function () { form.reset(); onTopic(); say("ok", t.ok); })
      .catch(function () {
        say("err", t.err);
        var a = document.createElement("a");
        a.textContent = t.link;
        a.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Tumblepawns: " + data.topic) + "&body=" + encodeURIComponent(data.message + (data.device ? "\n\n" + data.device : ""));
        box.appendChild(a);
      })
      .then(function () { btn.disabled = false; });
  });
})();

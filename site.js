// Tumblepawns site: language switch, mobile menu, Google Play button.
(function () {
  // Flip to true once the app is public on Google Play.
  var LIVE = false;
  var PLAY = "https://play.google.com/store/apps/details?id=app.groundedstudio.tumblepawns";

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
    window.addEventListener("resize", function () { if (window.innerWidth > 980) setOpen(false); });
  }

  // Google Play buttons
  document.querySelectorAll(".play").forEach(function (btn) {
    if (btn.classList.contains("plain")) return;
    if (LIVE) {
      btn.href = PLAY; btn.rel = "noopener"; btn.classList.remove("soon");
      var w = btn.querySelector(".when");
      if (w) w.innerHTML = '<span class="en">Get it on</span><span class="nl">Ontdek het op</span>';
    } else {
      btn.addEventListener("click", function (e) { e.preventDefault(); });
    }
  });
})();

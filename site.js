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

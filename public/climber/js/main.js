// The phone menu: the button under 900 px wide shows and hides #mobile-menu.
// Without JS the button does nothing, but the footer still links every page.
(function () {
  var button = document.querySelector(".cl-menu-btn");
  var menu = document.getElementById("mobile-menu");
  if (!button || !menu) return;

  function setOpen(open) {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", open ? "true" : "false");
  }

  button.addEventListener("click", function () {
    setOpen(menu.hidden);
  });

  // A tap on one of the menu's section links scrolls the page under it, so
  // close the menu or it would cover where the reader just went.
  menu.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false);
  });

  menu.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      setOpen(false);
      button.focus();
    }
  });
})();

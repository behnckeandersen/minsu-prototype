// Topnavigation som på su.dk (Rasmus 30. nov.): vandret menu under headeren på desktop,
// "Menu"-knap med fold-ud-liste på mobil (under 992 px, FDS' lg). Fælles for alle sider.
(function () {
  var header = document.querySelector("header.header");
  if (!header) return;
  var her = location.pathname.split("/").pop() || "index.html";
  var PUNKTER = [
    { navn: "Overblik", href: "./", sider: ["index.html", ""] },
    { navn: "Min ansøgning", href: "ansoegning.html", sider: ["ansoegning.html"] },
    { navn: "Mine klip", href: "klip.html", sider: ["klip.html", "klip-b.html", "klip-c.html", "klip-d.html", "klip-f.html"] },
    { navn: "Fribeløb", href: "fribeloeb.html", sider: ["fribeloeb.html"] },
    { navn: "Udbetalinger", href: "#udbetalinger", sider: [] },
    { navn: "Breve", href: "#breve", sider: [] },
    { navn: "SU-lån", href: "#su-laan", sider: [] }
  ];
  var ikoner = "assets/fds/img/all-svg-icons.svg#";
  var nav = document.createElement("nav");
  nav.className = "topnav";
  nav.id = "topnav";
  nav.setAttribute("aria-label", "Menu");
  nav.innerHTML = '<div class="container"><ul class="topnav-liste no-max-width">' + PUNKTER.map(function (p) {
    var aktiv = p.sider.indexOf(her) > -1;
    return '<li><a class="topnav-punkt' + (aktiv ? ' aktiv' : '') + '" href="' + p.href + '"' + (aktiv ? ' aria-current="page"' : '') + '>' +
      '<span>' + p.navn + '</span><svg class="icon-svg topnav-pil" aria-hidden="true" focusable="false"><use href="' + ikoner + 'chevron-right"></use></svg></a></li>';
  }).join("") + '</ul></div>';
  header.appendChild(nav);

  // Mobil: Menu-knap i headeren
  var inner = header.querySelector(".solution-info-inner");
  var knap = document.createElement("button");
  knap.type = "button";
  knap.className = "topnav-knap";
  knap.setAttribute("aria-expanded", "false");
  knap.setAttribute("aria-controls", "topnav");
  knap.innerHTML = '<svg class="icon-svg" aria-hidden="true" focusable="false"><use href="' + ikoner + 'menu"></use></svg><span>Menu</span>';
  inner.appendChild(knap);
  function saet(aaben) {
    nav.classList.toggle("aaben", aaben);
    knap.setAttribute("aria-expanded", aaben ? "true" : "false");
    knap.querySelector("use").setAttribute("href", ikoner + (aaben ? "close" : "menu"));
    knap.querySelector("span").textContent = aaben ? "Luk" : "Menu";
  }
  knap.addEventListener("click", function () { saet(!nav.classList.contains("aaben")); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("aaben")) { saet(false); knap.focus(); } });
})();

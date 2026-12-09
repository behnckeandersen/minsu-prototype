// Topnavigation som på su.dk (Rasmus 30. nov.): vandret menu under headeren på desktop,
// "Menu"-knap med fold-ud-liste på mobil (under 992 px, FDS' lg). Fælles for alle sider.
(function () {
  var header = document.querySelector("header.header");
  if (!header) return;
  var her = location.pathname.split("/").pop() || "index.html";
  var PUNKTER = [
    { navn: "Overblik", href: "forside.html", sider: ["forside.html"] },
    { navn: "Min ansøgning", href: "ansoegning.html", sider: ["ansoegning.html"] },
    { navn: "Mine klip", href: "klip-b.html", sider: ["klip-b.html"] },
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

  // Links til dele, der ikke er bygget (href="#noget" uden mål på siden): vis en kort besked i stedet for ingenting.
  var besked = document.createElement("div");
  besked.className = "ikke-bygget";
  besked.setAttribute("role", "status");
  document.body.appendChild(besked);
  var skjul, sidsteLink = null;
  // Skjul beskeden og giv linket sit udseende tilbage (Rasmus 9. dec.).
  function skjulBesked() {
    besked.classList.toggle("vis", false);
    if (sidsteLink) { sidsteLink.classList.toggle("ikke-bygget-link", false); sidsteLink = null; }
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    skjulBesked();  // klik et andet sted skjuler beskeden
    if (!a) return;
    var id = a.getAttribute("href").slice(1);
    if (!id || document.getElementById(id)) return;
    e.preventDefault();
    besked.textContent = "Denne del er ikke med i prototypen.";
    // Rasmus 9. dec.: beskeden vises der, hvor man klikker (over punktet), ikke i bunden.
    var r = a.getBoundingClientRect();
    var x = e.clientX || (r.left + r.width / 2), y = e.clientY ? Math.min(e.clientY, r.top) : r.top;
    besked.classList.toggle("vis", false);
    besked.style.left = "0px"; besked.style.top = "0px";
    var w = besked.offsetWidth, h = besked.offsetHeight, kant = 12;
    var venstre = Math.max(kant, Math.min(x - w / 2, window.innerWidth - w - kant));
    var top = y - h - 8;
    if (top < kant) top = r.bottom + 10;  // ingen plads over: vis under
    besked.style.left = venstre + "px"; besked.style.top = top + "px";
    besked.classList.add("vis");
    // Linket ser deaktiveret ud, så man kan se, hvad beskeden handler om (Rasmus 9. dec.).
    a.classList.add("ikke-bygget-link"); sidsteLink = a;
    window.addEventListener("scroll", skjulBesked, { once: true, passive: true });
    clearTimeout(skjul);
    skjul = setTimeout(function () { skjulBesked(); besked.textContent = ""; }, 3500);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("aaben")) { saet(false); knap.focus(); } });
})();

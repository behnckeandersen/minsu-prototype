// Demo-udgave af klipværktøjet (version F, scenarie 2) til jobansøgning, 30. nov. 2026.
// Selvstændig kopi: bruger kun filer i demo/, så ændringer i den oprindelige prototype ikke påvirker den.
// Scenariet er låst, og navigationen vises, men leder ingen steder hen.
(function () {
  window.SCENARIE_NR = "2";
  window.PROTOTYPE_DATA = window.SCENARIER["2"];

  var header = document.querySelector("header.header");
  if (!header) return;
  var PUNKTER = ["Overblik", "Min ansøgning", "Mine klip", "Fribeløb", "Udbetalinger", "Breve", "SU-lån"];
  var AKTIV = "Mine klip";
  var ikoner = "assets/fds/img/all-svg-icons.svg#";
  var nav = document.createElement("nav");
  nav.className = "topnav";
  nav.id = "topnav";
  nav.setAttribute("aria-label", "Menu");
  nav.innerHTML = '<div class="container"><ul class="topnav-liste no-max-width">' + PUNKTER.map(function (navn) {
    var aktiv = navn === AKTIV;
    return '<li><a class="topnav-punkt' + (aktiv ? ' aktiv' : '') + '" href="#" data-demo-inaktiv' + (aktiv ? ' aria-current="page"' : '') + '>' +
      '<span>' + navn + '</span><svg class="icon-svg topnav-pil" aria-hidden="true" focusable="false"><use href="' + ikoner + 'chevron-right"></use></svg></a></li>';
  }).join("") + '</ul></div>';
  header.appendChild(nav);

  // Mobil: Menu-knappen åbner og lukker listen som i prototypen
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

  // Links i navigationen gør ingenting i demoen
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-demo-inaktiv]");
    if (a) e.preventDefault();
  });
})();

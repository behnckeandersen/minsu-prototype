// Demo-lag til eksaminatorer (Rasmus 9. dec. 2026): mørk bar øverst med de tre scenarier
// og et introkort, når man vælger et andet tidspunkt i baren. Erstatter scenarievælgeren.
(function () {
  var nr = +(window.SCENARIE_NR || 1);
  var SC = window.DEMO_SCENARIER = [
    { kort: "Ansøgning", bar: "August, har søgt SU", titel: "Hvor langt er min ansøgning?", tid: "August, lige optaget", tekst: "Freja er optaget på sin uddannelse og søgte SU i går." },
    { kort: "Klip", bar: "Januar, overvejer SU-klip", titel: "Rækker mine klip?", tid: "Januar, fire måneder inde", tekst: "Freja har læst i fire måneder og overvejer sit videre forløb." },
    { kort: "Fribeløb", bar: "November, tæt på fribeløbet", titel: "Hvor meget mere må jeg tjene?", tid: "November, andet studieår", tekst: "Freja har haft job ved siden af og har tjent næsten hele sit fribeløb." }
  ];
  var url = function (n) { return "forside.html?scenarie=" + n; };

  // ---------- Bar ----------
  var bar = document.createElement("nav");
  bar.className = "demo-bar";
  bar.setAttribute("aria-label", "Demo: vælg tidspunkt i Frejas forløb");
  bar.innerHTML = '<div class="container demo-bar-in">' +
    '<span class="demo-bar-mrk">Frejas forløb</span>' +
    '<ul class="demo-faner no-max-width">' + SC.map(function (s, i) {
      var on = i + 1 === nr;
      return '<li><a class="demo-fane' + (on ? ' aktiv' : '') + '" href="' + url(i + 1) + '"' + (on ? ' aria-current="true"' : '') + '>' + (i + 1) + '. ' + s.bar + '</a></li>';
    }).join("") + '</ul>' +
    '<a class="demo-om" href="./">Om prototypen</a>' +
    '<ul class="demo-mobil no-max-width">' + SC.map(function (s, i) {
      var n = i + 1;
      // Rasmus 9. dec.: kun tal på mobil; det aktive er fyldt. Teksten står i introkortet og på startsiden.
      return '<li><a class="demo-prik' + (n === nr ? ' aktiv' : '') + '" href="' + url(n) + '" aria-label="' + n + '. ' + s.bar + '"' + (n === nr ? ' aria-current="true"' : '') + '>' + n + '</a></li>';
    }).join("") + '</ul>' +
    '<a class="demo-info" href="./" aria-label="Om prototypen">i</a>' +
    '</div></div>';
  var skip = document.querySelector(".skipnav");
  if (skip) skip.after(bar); else document.body.prepend(bar);

  // ---------- Introkort ----------
  // Rasmus 9. dec.: kortet vises, når man vælger et andet tidspunkt i baren, FØR man skifter.
  // "Gå til tidspunktet" skifter; krydset (eller Esc) lukker, og man bliver, hvor man er.
  if (typeof HTMLDialogElement === "undefined") return;
  var dlg = null, udloeser = null;
  function visIntro(n, fra) {
    var s = SC[n - 1];
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.className = "demo-intro";
      dlg.setAttribute("aria-labelledby", "demo-intro-titel");
      document.body.appendChild(dlg);
      dlg.addEventListener("close", function () { if (udloeser) udloeser.focus(); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });  // klik uden for boksen
    }
    udloeser = fra;
    dlg.innerHTML = '<button type="button" class="demo-luk" aria-label="Luk, og bliv på det tidspunkt, du er på">×</button>' +
      '<p class="demo-intro-over">Tidspunkt ' + n + ' af 3: ' + s.tid.charAt(0).toLowerCase() + s.tid.slice(1) + '</p>' +
      '<h2 class="demo-intro-titel" id="demo-intro-titel" tabindex="-1">' + s.titel + '</h2>' +
      '<p class="demo-intro-tekst">' + s.tekst + '</p>' +
      '<p class="demo-intro-start">Forsiden tilpasser sig Frejas situation.</p>' +
      '<a class="demo-knap" href="' + url(n) + '">Gå til tidspunktet</a>';
    dlg.querySelector(".demo-luk").addEventListener("click", function () { dlg.close(); });
    dlg.showModal();
    dlg.querySelector("h2").focus();
  }
  bar.addEventListener("click", function (e) {
    var a = e.target.closest("a.demo-fane, a.demo-prik");
    if (!a || a.getAttribute("aria-current") === "true") return;
    var n = +new URLSearchParams(a.getAttribute("href").split("?")[1]).get("scenarie");
    if (!n) return;
    e.preventDefault();
    visIntro(n, a);
  });
})();

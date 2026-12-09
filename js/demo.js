// Demo-lag til eksaminatorer (Rasmus 9. dec. 2026): mørk bar øverst med de tre scenarier
// og et introkort, når man går ind i et scenarie (?intro=1). Erstatter scenarievælgeren.
(function () {
  var nr = +(window.SCENARIE_NR || 1);
  var SC = window.DEMO_SCENARIER = [
    { kort: "Ansøgning", titel: "Hvor langt er min ansøgning?", tekst: "minSU viser, hvor langt ansøgningen er, og hvornår pengene kommer." },
    { kort: "Klip", titel: "Rækker mine klip?", tekst: "Den studerende vil vide, om klippene rækker til hele forløbet. minSU lader hende afprøve det." },
    { kort: "Fribeløb", titel: "Hvor meget mere må jeg tjene?", tekst: "minSU gør opmærksom på, at fribeløbet er tæt på, og hjælper med, hvad man kan gøre." }
  ];
  var url = function (n) { return "index.html?scenarie=" + n + "&intro=1"; };

  // ---------- Bar ----------
  var bar = document.createElement("nav");
  bar.className = "demo-bar";
  bar.setAttribute("aria-label", "Demo: vælg scenarie");
  bar.innerHTML = '<div class="container demo-bar-in">' +
    '<a class="demo-bar-mrk" href="start.html">Demo</a>' +
    '<ul class="demo-faner no-max-width">' + SC.map(function (s, i) {
      var on = i + 1 === nr;
      return '<li><a class="demo-fane' + (on ? ' aktiv' : '') + '" href="' + url(i + 1) + '"' + (on ? ' aria-current="true"' : '') + '>' + (i + 1) + '. ' + s.kort + '</a></li>';
    }).join("") + '</ul>' +
    '<a class="demo-om" href="start.html">Om prototypen</a>' +
    '<div class="demo-mobil">' +
      (nr > 1 ? '<a class="demo-pil" href="' + url(nr - 1) + '" aria-label="Forrige scenarie">‹</a>' : '<span class="demo-pil" aria-hidden="true"></span>') +
      '<a class="demo-mobil-tekst" href="start.html">' + nr + '/3 <span>· ' + SC[nr - 1].kort + '</span></a>' +
      (nr < 3 ? '<a class="demo-pil" href="' + url(nr + 1) + '" aria-label="Næste scenarie">›</a>' : '<span class="demo-pil" aria-hidden="true"></span>') +
    '</div></div>';
  var skip = document.querySelector(".skipnav");
  if (skip) skip.after(bar); else document.body.prepend(bar);

  // ---------- Introkort ----------
  var q = new URLSearchParams(location.search);
  if (q.get("intro") !== "1" || typeof HTMLDialogElement === "undefined") return;
  var s = SC[nr - 1];
  var dlg = document.createElement("dialog");
  dlg.className = "demo-intro";
  dlg.setAttribute("aria-labelledby", "demo-intro-titel");
  dlg.innerHTML = '<p class="demo-intro-over">Scenarie ' + nr + ' af 3</p>' +
    '<h2 class="demo-intro-titel" id="demo-intro-titel" tabindex="-1">' + s.titel + '</h2>' +
    '<p class="demo-intro-tekst">' + s.tekst + '</p>' +
    '<p class="demo-intro-start">Du starter på forsiden.</p>' +
    '<form method="dialog"><button class="demo-knap" type="submit">Gå til scenariet</button></form>';
  document.body.appendChild(dlg);
  dlg.addEventListener("close", function () {
    q.delete("intro");
    history.replaceState(null, "", location.pathname + "?" + q.toString());
    var h = document.querySelector("main h1"); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
  });
  dlg.showModal();
  dlg.querySelector("h2").focus();
})();

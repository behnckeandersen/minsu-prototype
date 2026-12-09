// Demo-lag til eksaminatorer (Rasmus 9. dec. 2026): mørk bar øverst med de tre scenarier
// og et introkort, når man går ind i et scenarie (?intro=1). Erstatter scenarievælgeren.
(function () {
  var nr = +(window.SCENARIE_NR || 1);
  var SC = window.DEMO_SCENARIER = [
    { kort: "Ansøgning", bar: "August, har søgt SU", titel: "Hvor langt er min ansøgning?", tid: "August, lige optaget", tekst: "Freja er optaget på sin uddannelse og søgte SU i går." },
    { kort: "Klip", bar: "Januar, overvejer SU-klip", titel: "Rækker mine klip?", tid: "Januar, fire måneder inde", tekst: "Freja har læst i fire måneder og overvejer sit videre forløb." },
    { kort: "Fribeløb", bar: "November, tæt på fribeløbet", titel: "Hvor meget mere må jeg tjene?", tid: "November, andet studieår", tekst: "Freja har haft job ved siden af og har tjent næsten hele sit fribeløb." }
  ];
  var url = function (n) { return "index.html?scenarie=" + n + "&intro=1"; };

  // ---------- Bar ----------
  var bar = document.createElement("nav");
  bar.className = "demo-bar";
  bar.setAttribute("aria-label", "Demo: vælg tidspunkt i Frejas forløb");
  bar.innerHTML = '<div class="container demo-bar-in">' +
    '<a class="demo-bar-mrk" href="start.html">Frejas forløb</a>' +
    '<ul class="demo-faner no-max-width">' + SC.map(function (s, i) {
      var on = i + 1 === nr;
      return '<li><a class="demo-fane' + (on ? ' aktiv' : '') + '" href="' + url(i + 1) + '"' + (on ? ' aria-current="true"' : '') + '>' + (i + 1) + '. ' + s.bar + '</a></li>';
    }).join("") + '</ul>' +
    '<a class="demo-om" href="start.html">Om prototypen</a>' +
    '<ul class="demo-mobil no-max-width">' + SC.map(function (s, i) {
      var n = i + 1;
      // Rasmus 9. dec.: aktivt tidspunkt = pille med tal + tekst, de andre = prik med tal.
      return n === nr
        ? '<li class="demo-li-pille"><a class="demo-pille" href="' + url(n) + '" aria-current="true"><span class="demo-nr" aria-hidden="true">' + n + '</span><span class="demo-pille-tekst">' + s.bar + '</span></a></li>'
        : '<li><a class="demo-prik" href="' + url(n) + '" aria-label="' + n + '. ' + s.bar + '">' + n + '</a></li>';
    }).join("") + '</ul>' +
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
  dlg.innerHTML = '<p class="demo-intro-over">Tidspunkt ' + nr + ' af 3: ' + s.tid.charAt(0).toLowerCase() + s.tid.slice(1) + '</p>' +
    '<h2 class="demo-intro-titel" id="demo-intro-titel" tabindex="-1">' + s.titel + '</h2>' +
    '<p class="demo-intro-tekst">' + s.tekst + '</p>' +
    '<form method="dialog"><button class="demo-knap" type="submit">Gå til forsiden</button></form>';
  document.body.appendChild(dlg);
  dlg.addEventListener("close", function () {
    q.delete("intro");
    history.replaceState(null, "", location.pathname + "?" + q.toString());
    var h = document.querySelector("main h1"); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
  });
  dlg.showModal();
  dlg.querySelector("h2").focus();
})();

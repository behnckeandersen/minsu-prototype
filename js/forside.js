// Fylder forsiden med Frejas data.
// Kontrolleret generativ UI: byggeklodserne (ansøgning, fribeløb, klip, udbetaling) er faste.
// Ét kort står i fokus, valgt efter faste regler. Resten står som en liste.
(function () {
  var d = window.PROTOTYPE_DATA;
  var ikoner = "assets/fds/img/all-svg-icons.svg#";
  var MDR = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];
  var $ = function (id) { return document.getElementById(id); };
  function dato(iso) { var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function kort(x) { return x.getDate() + ". " + MDR[x.getMonth()]; }
  function kr(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " kr."; }
  function tekst(id, v) { var el = $(id); if (el) el.textContent = v; }

  tekst("hilsen", "Hej " + d.bruger.fornavn);
  var idag = dato(d.idag);

  // ---------- Regler ----------
  var ansoegningIGang = d.ansoegning.status !== "godkendt";
  var ind = d.indkomst;
  var suMd = ind.suMaaneder;
  var FR = window.FribeloebRegler.beregn(d);   // fælles regler (js/fribeloeb-regler.js)
  var loft = FR.aarsfribeloeb, tjent = FR.tjent, andel = FR.andel;
  var taetPaa = andel >= 0.85;

  var DAGE = ["søndag","mandag","tirsdag","onsdag","torsdag","fredag","lørdag"];
  function naeste(fra, dage) { var x = new Date(fra); do { x.setDate(x.getDate() + 1); } while (dage.indexOf(x.getDay()) < 0); return x; }
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  var klipTilbage = d.klip.samlet - d.klip.brugt;
  var u = d.udbetaling;

  // ---------- Hvilket kort står i fokus? (faste regler) ----------
  // 1. En ansøgning i gang  2. Tæt på fribeløbsgrænsen (85 %+)  3. Ellers næste udbetaling
  var fokusType = ansoegningIGang ? "ansoegning" : taetPaa ? "fribeloeb" : "udbetaling";

  var fokus = $("fokus"), html = "";
  if (fokusType === "ansoegning") {
    var sendt = dato(d.ansoegning.sendt);
    var data = naeste(sendt, [2, 4]), k1 = naeste(data, [5]), k2 = naeste(k1, [2]), penge = naeste(k2, [4]);
    var trin = [
      ["Modtaget " + DAGE[sendt.getDay()] + (d.ansoegning.kl ? " kl. " + d.ansoegning.kl : ""), sendt],
      [idag < data ? "Vi henter dine oplysninger" : "Vi beregner din SU", k2],
      ["Afgørelse, forventet " + kort(k2), k2],
      ["Penge, forventet " + kort(penge), penge]
    ];
    var nu = 1;
    html = '<p class="fokus-sub">Din SU-ansøgning</p><h2 class="fokus-titel" id="fokus-titel">Vi er i gang med din ansøgning</h2>' +
      '<ol class="fokus-trin no-max-width">' + trin.map(function (t, i) {
        var c = i < nu ? "ok" : i === nu ? "nu" : "";
        return '<li class="' + c + '"' + (c === "nu" ? ' aria-current="step"' : '') + '><span aria-hidden="true"></span>' + esc(t[0]) +
          (c === "ok" ? '<span class="sr-only"> (færdig)</span>' : c === "nu" ? '<span class="sr-only"> (i gang)</span>' : '') + '</li>';
      }).join("") + '</ol>' +
      '<p class="fokus-link"><a href="ansoegning.html">Se alle trin</a></p>';
  } else if (fokusType === "fribeloeb") {
    var pct = Math.round(andel * 100), r = 44, omk = 2 * Math.PI * r, del = Math.min(1, andel);
    var ring = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle class="fb-ring-bund" cx="50" cy="50" r="' + r + '"/>' +
      '<circle class="' + (andel > 1 ? 'fb-ring-over' : 'fb-ring-tjent') + '" cx="50" cy="50" r="' + r + '" stroke-dasharray="' + (omk * del).toFixed(2) + ' ' + omk.toFixed(2) + '"/></svg>' +
      '<div class="fokus-ring-midt"><b>' + pct + ' %</b><span>brugt</span></div>';
    html = '<p class="fokus-sub">Fribeløb ' + ind.aar + '</p><h2 class="fokus-titel" id="fokus-titel">Du kan tjene ' + kr(Math.max(0, loft - tjent)) + ' mere i år</h2>' +
      '<div class="fokus-fb"><div class="fokus-ring" role="img" aria-label="' + pct + ' procent af dit fribeløb er brugt">' + ring + '</div>' +
      '<div class="fokus-fb-tekst"><p class="fokus-tekst">Du har tjent ' + kr(tjent) + ' af ' + kr(loft) + ' i år. Tjener du mere, skal du betale noget af din SU tilbage.</p>' +
      '<p class="fokus-note">Din løn efter AM-bidrag, fra eIndkomst. Beregnet med satserne for ' + FR.satsAar + '.</p></div></div>' +
      '<p class="fokus-link"><a href="fribeloeb.html">Se dit fribeløb</a></p>';
  } else {
    html = '<p class="fokus-sub">Næste udbetaling</p><h2 class="fokus-titel" id="fokus-titel">' + (u.beloeb ? kr(u.beloeb) : kort(dato(u.dato))) + '</h2>' +
      '<p class="fokus-tekst">' + (u.beloeb ? "Kommer " + DAGE[dato(u.dato).getDay()] + " " + kort(dato(u.dato)) + ", før skat." : "Forventet.") + '</p>';
  }
  fokus.innerHTML = html;
  // Hele kortet er klikbart (Rasmus 30. nov.). CSS lægger linkets flade over kortet; klikket her er en reserve.
  var fokusLink = fokus.querySelector(".fokus-link a");
  if (fokusLink) {
    fokus.classList.add("fokus-klik");
    fokus.addEventListener("click", function (e) {
      if (e.target.closest("a") || String(window.getSelection())) return;
      location.href = fokusLink.href;
    });
  }

  // ---------- Listen: resten af byggeklodserne ----------
  var rk = [];
  rk.push({ titel: "Dine klip", lille: d.klip.brugt ? d.klip.brugt + " brugt af " + d.klip.samlet : "Din bachelor bruger " + d.uddannelse.normeretMaaneder,
            vaerdi: klipTilbage + " tilbage", href: "klip-b.html" });
  if (fokusType !== "udbetaling") rk.push({ titel: "Næste udbetaling",
            lille: u.beloeb ? kort(dato(u.dato)) + ", før skat" : "Forventet " + kort(dato(u.dato)),
            vaerdi: u.beloeb ? kr(u.beloeb) : "Efter afgørelsen" });
  if (fokusType !== "fribeloeb") rk.push(ind.startaar
    ? { titel: "Fribeløb " + ind.aar, lille: "Løn fra før studiestart tæller ikke med", vaerdi: "Fra " + MDR[suMd[0]], href: "fribeloeb.html" }
    : { titel: "Fribeløb " + ind.aar, lille: andel < 0.5 ? "Du er langt fra grænsen" : Math.round(andel * 100) + " % brugt", vaerdi: kr(Math.max(0, loft - tjent)) + " tilbage", href: "fribeloeb.html" });
  $("overblik-liste").innerHTML = rk.map(function (r) {
    var indre = '<span class="ol-tekst"><span class="ol-titel">' + esc(r.titel) + '</span><span class="ol-lille">' + esc(r.lille) + '</span></span>' +
      '<span class="ol-vaerdi">' + esc(r.vaerdi) + '</span>';
    return '<li>' + (r.href ? '<a class="ol-raekke" href="' + r.href + '">' + indre + '<span class="ol-pil" aria-hidden="true">›</span></a>' : '<div class="ol-raekke">' + indre + '</div>') + '</li>';
  }).join("");

  // ---------- Hvorfor ser forsiden sådan ud ----------
  var hvorfor = { ansoegning: "Din ansøgning står øverst, fordi den er i gang.",
                  fribeloeb: "Dit fribeløb står øverst, fordi du er tæt på grænsen.",
                  udbetaling: "" }[fokusType];
  if (hvorfor) {
    var h = $("dash-hvorfor");
    h.hidden = false;
    h.textContent = hvorfor + " Forsiden tilpasser sig din situation.";
  }

  // ---------- Situationer ----------
  var liste = $("situationer");
  d.situationer.forEach(function (s) {
    var li = document.createElement("li");
    li.className = "sit";
    li.innerHTML =
      '<a class="sit-kort" href="' + (s.href || ('#situation-' + s.id)) + '">' +
        '<span class="sit-tekst"><h3 class="sit-titel">' + s.titel + '</h3><span class="sit-lille">' + s.tekst + '</span></span>' +
        '<span class="sit-illu" aria-hidden="true"><svg class="icon-svg sit-ikon" focusable="false"><use href="' + ikoner + s.ikon + '"></use></svg></span>' +
      '</a>';
    liste.appendChild(li);
  });
})();

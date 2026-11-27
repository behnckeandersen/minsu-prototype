// Status på SU-ansøgningen (ansoegning.html).
// Trinene følger den faste kørselsplan (service blueprint, 27. nov. 2026):
// - CPR og Skattestyrelsen svarer tirsdag og torsdag.
// - Første kørsel natten til fredag: SU for året, hjemme/ude, skattekort.
// - Anden kørsel natten til tirsdag: månedlig SU og udbetaling. Støttemeddelelsen dannes derefter.
// - Første udbetaling torsdagen efter beregningen. Derefter sidste bankdag i måneden.
// Datoerne er vejledende. Hvor lang tid den enkelte ansøgning tager, er ikke bekræftet.
(function () {
  var d = window.PROTOTYPE_DATA, a = d.ansoegning;
  var DAGE = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
  var MDR = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
  var $ = function (id) { return document.getElementById(id); };

  function dato(iso) { var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  // Første dag efter `fra` (ikke samme dag), der er en af ugedagene i `dage`
  function naeste(fra, dage) {
    var x = new Date(fra);
    do { x.setDate(x.getDate() + 1); } while (dage.indexOf(x.getDay()) < 0);
    return x;
  }
  function kort(x) { return DAGE[x.getDay()] + " " + x.getDate() + ". " + MDR[x.getMonth()]; }
  function lang(x) { return kort(x) + " " + x.getFullYear(); }
  function smaat(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function stort(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  var idag = dato(d.idag), sendt = dato(a.sendt);
  var data = naeste(sendt, [2, 4]);          // tirsdag eller torsdag
  var koersel1 = naeste(data, [5]);          // natten til fredag
  var koersel2 = naeste(koersel1, [2]);      // natten til tirsdag
  var udbetaling = naeste(koersel2, [4]);    // torsdag efter
  var uddannelse = d.uddannelse.navn.toLowerCase();

  // fase: 0 modtaget, 1 behandles, 2 afgørelse, 3 udbetalt
  var trin = [
    { fase: 0, titel: "Vi har modtaget din ansøgning", dato: sendt, naar: kort(sendt) + (a.kl ? " kl. " + a.kl : ""),
      tekst: "Din ansøgning om SU til " + uddannelse + " er sendt, og vi har den. Du behøver ikke søge igen." },
    { fase: 1, titel: "Vi henter dine oplysninger", dato: data, naar: kort(data),
      tekst: "Vi henter oplysninger fra CPR og Skattestyrelsen, for eksempel din adresse. De svarer os tirsdag og torsdag." },
    { fase: 1, titel: "Vi beregner din SU for året", dato: koersel1, naar: "Natten til " + kort(koersel1),
      tekst: "Vi regner ud, om du får SU som hjemmeboende eller udeboende, og henter dit skattekort." },
    { fase: 1, titel: "Vi beregner din SU pr. måned", dato: koersel2, naar: "Natten til " + kort(koersel2),
      tekst: "Vi beregner, hvor meget du får hver måned, og gør din første udbetaling klar." },
    { fase: 2, titel: "Du får din afgørelse", dato: koersel2, naar: stort(kort(koersel2)),
      tekst: "Afgørelsen kommer i Digital Post. Her kan du se, hvor meget du får, og hvornår." },
    { fase: 3, titel: "Pengene kommer på din NemKonto", dato: udbetaling, naar: stort(kort(udbetaling)),
      tekst: "Din første udbetaling. Derefter får du SU den sidste bankdag i hver måned." }
  ];
  // Godkendt i data = hele vejen er gået
  var alt = a.status === "godkendt";
  trin.forEach(function (t, i) { t.faerdig = alt || i === 0 || idag >= t.dato; });
  var nu = -1;
  for (var i = 0; i < trin.length; i++) { if (!trin[i].faerdig) { nu = i; break; } }
  var fase = nu < 0 ? 4 : trin[nu].fase;

  // ---------- Intro ----------
  $("ansoegning-intro").textContent = "Du søgte om SU til " + uddannelse + " " + kort(sendt) + ". Her kan du se, hvor langt din ansøgning er.";

  // ---------- Statusboksen ----------
  $("ans-dato").textContent = "Status " + lang(idag);
  $("ans-status-overskrift").textContent =
    nu < 0 ? "Du får SU" :
    fase === 3 ? "Din afgørelse er klar" :
    "Din ansøgning er på vej";

  var FASER = ["Modtaget", "Behandles", "Afgørelse", "Udbetalt"];
  var ol = $("ans-faser");
  FASER.forEach(function (navn, f) {
    var li = document.createElement("li");
    var tilstand = f < fase ? "faerdig" : f === fase ? "nu" : "senere";
    li.className = "ans-fase ans-fase-" + tilstand;
    if (tilstand === "nu") li.setAttribute("aria-current", "step");
    li.innerHTML = '<span class="ans-fase-prik" aria-hidden="true"></span><span class="ans-fase-navn">' + navn +
      '<span class="sr-only">' + (tilstand === "faerdig" ? ", færdig" : tilstand === "nu" ? ", i gang" : ", kommer senere") + '</span></span>';
    ol.appendChild(li);
  });

  $("ans-nu").innerHTML = nu < 0
    ? "Din SU er beregnet, og din første udbetaling er sendt. Næste udbetaling kommer den sidste bankdag i måneden."
    : "<strong>Lige nu:</strong> " + trin[nu].titel + ". Forventet færdig " + smaat(trin[nu].naar) + ".";

  var dl = $("ans-noegletal");
  if (nu >= 0) {
    [["Forventet afgørelse", trin[4]], ["Første udbetaling", trin[5]]].forEach(function (p) {
      var dt = document.createElement("dt"); dt.textContent = p[0];
      var dd = document.createElement("dd"); dd.textContent = stort(kort(p[1].dato)) + (p[1].faerdig ? " ✓" : "");
      dl.appendChild(dt); dl.appendChild(dd);
    });
  } else dl.hidden = true;

  $("ans-tryg").textContent = nu < 0
    ? "Din afgørelse ligger i Digital Post."
    : "Du behøver ikke søge igen eller ringe. Vi opdaterer siden her, hver gang din ansøgning er kommet et skridt videre.";

  // ---------- Tidslinjen ----------
  var tl = $("ans-tidslinje");
  trin.forEach(function (t, i) {
    var tilstand = t.faerdig ? "faerdig" : i === nu ? "nu" : "senere";
    var li = document.createElement("li");
    li.className = "ans-trin ans-trin-" + tilstand;
    if (tilstand === "nu") li.setAttribute("aria-current", "step");
    var maerke = { faerdig: "Færdig", nu: "I gang", senere: "Kommer" }[tilstand];
    li.innerHTML =
      '<span class="ans-trin-prik" aria-hidden="true">' +
        (t.faerdig ? '<svg viewBox="0 0 24 24" focusable="false"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" fill="currentColor"/></svg>' : '') +
      '</span>' +
      '<div class="ans-trin-indhold">' +
        '<p class="ans-trin-naar">' + (t.faerdig || i === 0 ? "" : "Forventet ") + (t.faerdig || i === 0 ? t.naar : smaat(t.naar)) +
          ' <span class="sr-only">(' + maerke + ')</span>' +
          (tilstand === "nu" ? ' <span class="badge badge-info ans-badge">I gang</span>' : '') + '</p>' +
        '<h3 class="ans-trin-titel">' + t.titel + '</h3>' +
        '<p class="ans-trin-tekst">' + t.tekst + '</p>' +
      '</div>';
    tl.appendChild(li);
  });

  // ---------- Svar, der afhænger af datoerne ----------
  var penge = $("faq-penge");
  if (penge) penge.textContent = (nu < 0
    ? "Din første udbetaling kom " + kort(udbetaling) + ". "
    : "Vi forventer, at din første udbetaling kommer " + kort(udbetaling) + ", når din SU er beregnet. Fra " + kort(koersel2) + " kan du se beløbet under \"Udbetalinger\". ") +
    "Derefter får du SU den sidste bankdag i hver måned.";
})();

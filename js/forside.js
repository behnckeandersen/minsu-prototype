// Fylder forsiden med Frejas data.
// Kontrolleret generativ UI: byggeklodserne (ansøgning, året, klip, udbetaling) er faste.
// Kun hvad der vises, rækkefølge og fremhævning skifter efter faste regler herunder.
(function () {
  var d = window.PROTOTYPE_DATA;
  var ikoner = "assets/fds/img/all-svg-icons.svg#";
  var MDR = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];
  var MDR_KORT = ["J","F","M","A","M","J","J","A","S","O","N","D"];
  var $ = function (id) { return document.getElementById(id); };
  function dato(iso) { var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function kort(x) { return x.getDate() + ". " + MDR[x.getMonth()]; }
  function kr(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " kr."; }
  function tekst(id, v) { var el = $(id); if (el) el.textContent = v; }

  tekst("hilsen", "Hej " + d.bruger.fornavn);
  var idag = dato(d.idag);

  // ---------- Regler ----------
  var ansoegningIGang = d.ansoegning.status !== "godkendt";
  var ind = d.indkomst, F = d.fribeloeb;
  var suMd = ind.suMaaneder;
  var loft = suMd.length * F.suMaaned;   // forenklet: kun SU-månederne (startår: kun månederne efter studiestart)
  var tjent = 0;
  ind.maaneder.forEach(function (b, m) { if (!ind.startaar || suMd.indexOf(m) > -1) tjent += b; });
  var andel = loft ? tjent / loft : 0;
  var taetPaa = andel >= 0.85;

  // ---------- Ansøgning (kun mens den er i gang) ----------
  if (ansoegningIGang) {
    $("dash-ansoegning").hidden = false;
    tekst("dash-ansoegning-tekst", "Du sendte den " + kort(dato(d.ansoegning.sendt)) + ".");
  }

  // ---------- Året ----------
  var aarBoks = $("dash-aar");
  tekst("dash-aar-titel", "Dit år " + ind.aar);
  if (taetPaa) aarBoks.classList.add("dash-aar-advar");
  var hoved;
  if (ind.startaar) hoved = "Du får SU fra " + MDR[suMd[0]] + ".";
  else if (!tjent) hoved = "Du har ikke tjent noget endnu i " + ind.aar + ".";
  else hoved = "Du kan tjene " + kr(Math.max(0, loft - tjent)) + " mere i " + ind.aar + ".";
  tekst("dash-aar-hoved", hoved);

  var graf = $("aar-graf");
  var nuMd = idag.getFullYear() === ind.aar ? idag.getMonth() : -1;
  var max = Math.max(30000, F.suMaaned * 1.35);
  ind.maaneder.forEach(function (b) { max = Math.max(max, b * 1.1); });
  graf.style.setProperty("--graense", (F.suMaaned / max * 100).toFixed(1) + "%");
  for (var m = 0; m < 12; m++) {
    var b = ind.maaneder[m];
    var col = document.createElement("div");
    col.className = "aar-m" + (suMd.indexOf(m) > -1 ? " aar-su" : "") + (m === nuMd ? " aar-nu" : "") + (nuMd > -1 && m > nuMd ? " aar-senere" : "");
    col.innerHTML = '<div class="aar-stolpe"><i style="height:' + (b ? (b / max * 100).toFixed(1) : 0) + '%"></i></div>' +
      '<div class="aar-strib"></div><span>' + MDR_KORT[m] + '</span>';
    graf.appendChild(col);
  }
  var linje = document.createElement("div");
  linje.className = "aar-graense";
  graf.appendChild(linje);
  graf.setAttribute("aria-label", "Indkomst pr. måned i " + ind.aar + ". " +
    ind.maaneder.map(function (b, i) { return MDR[i] + " " + kr(b); }).join(", ") +
    ". Grænse pr. SU-måned " + kr(F.suMaaned) + ".");

  var t;
  if (ind.startaar) t = "Det år, du starter, gælder særlige regler. Løn fra før studiestart tæller som regel ikke med i dit fribeløb.";
  else if (!tjent) t = "Dit fribeløb for " + ind.aar + " er cirka " + kr(loft) + ". Det er hele årets indkomst, der tæller.";
  else t = "Du har tjent " + kr(tjent) + " af " + kr(loft) + " (" + Math.round(andel * 100) + " %)." +
    (taetPaa ? " Tjener du mere, skal du betale noget af din SU tilbage." : " Det er hele årets indkomst, der tæller.");
  tekst("dash-aar-tekst", t + " Beregnet med satserne for " + F.satsAar + ".");

  // ---------- Klip ----------
  tekst("klip-tal", (d.klip.samlet - d.klip.brugt) + " klip tilbage");
  tekst("klip-tekst", d.klip.brugt
    ? "Du har brugt " + d.klip.brugt + " af " + d.klip.samlet + "."
    : "Din bachelor er normeret til " + d.uddannelse.normeretMaaneder + " klip.");

  // ---------- Udbetaling ----------
  var u = d.udbetaling;
  tekst("udb-tal", u.beloeb ? kr(u.beloeb) : kort(dato(u.dato)));
  tekst("udb-tekst", u.beloeb ? kort(dato(u.dato)) + ", før skat" : "Forventet. Beløbet står i din afgørelse.");

  // ---------- Hvorfor ser forsiden sådan ud ----------
  var hvorfor = ansoegningIGang ? "Din ansøgning står øverst, fordi den er i gang."
    : taetPaa ? "Dit år er fremhævet, fordi du er tæt på grænsen for, hvad du må tjene."
    : "";
  if (hvorfor) {
    var h = $("dash-hvorfor");
    h.hidden = false;
    h.textContent = hvorfor + " Forsiden tilpasser sig din situation.";
  }

  // ---------- Situationer ----------
  var liste = $("situationer");
  d.situationer.forEach(function (s) {
    var li = document.createElement("li");
    li.className = "col-12 col-sm-6 col-lg-3";
    li.innerHTML =
      '<a class="card situationskort" href="' + (s.href || ('#situation-' + s.id)) + '">' +
        '<div class="card-content">' +
          '<svg class="icon-svg situationskort-ikon" aria-hidden="true" focusable="false"><use href="' + ikoner + s.ikon + '"></use></svg>' +
          '<h3 class="card-heading">' + s.titel + '</h3>' +
          '<p>' + s.tekst + '</p>' +
        '</div>' +
        '<svg class="icon-svg card-icon" aria-hidden="true" focusable="false"><use href="' + ikoner + 'arrow-forward"></use></svg>' +
      '</a>';
    liste.appendChild(li);
  });
})();

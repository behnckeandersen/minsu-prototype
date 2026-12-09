// Klipregler for klipberegneren (klip-b.html). Version A blev arkiveret 9. dec. 2026 på grenen arkiv-klip-a.
// Regler (su.dk, læst 27. nov. 2026):
// - Rammen er 58 klip. Hver måned med SU bruger ét klip.
// - En uddannelse giver højst det antal klip, den er normeret til.
// - Brugte klip kommer ikke igen, heller ikke ved studieskift.
// - Pause uden SU bruger ingen klip. Forsinkelse ud over normeret tid giver måneder uden SU.
// - En kandidat kræver en færdig bachelor.
(function () {
  function erGrund(u) { return u.type === "Bachelor" || u.type === "Professionsbachelor"; }

  // Er der en færdig (ikke stoppet) bachelor eller professionsbachelor før plads `index`?
  function bachelorFoer(forloeb, katalog, index) {
    for (var j = 0; j < index && j < forloeb.length; j++) {
      var b = forloeb[j];
      if (b.slags === "uddannelse" && !b.stopEfter && erGrund(katalog[b.uddannelseId])) return true;
    }
    return false;
  }

  // Regner forløbet igennem. Returnerer én række pr. klods + samlede tal.
  function beregn(forloeb, katalog, ramme, farver) {
    var brugt = 0, mangler = 0, udenSU = 0, farveNr = 0;
    var blokke = forloeb.map(function (b, i) {
      var r = { blok: b, index: i };
      if (b.slags === "uddannelse") {
        var u = katalog[b.uddannelseId];
        var maanederIalt = b.stopEfter ? b.stopEfter : u.klip;
        var afm = b.stopEfter ? 0 : Object.keys(b.afmeldt || {}).length;
        var behov = maanederIalt - afm;
        r.maanederIalt = maanederIalt;
        var tilbage = Math.max(0, ramme - brugt);
        r.u = u;
        r.behov = behov;
        r.ugyldig = u.type === "Kandidat" && !bachelorFoer(forloeb, katalog, i);
        r.bruger = r.ugyldig ? 0 : Math.min(behov, tilbage);
        r.mangler = r.ugyldig ? 0 : behov - r.bruger;
        r.nr = farveNr + 1;
        r.farve = farveNr++ % farver;
        brugt += r.bruger;
        mangler += r.mangler;
      } else if (b.slags === "forsinkelse") {
        udenSU += b.maaneder;
      }
      return r;
    });
    return { blokke: blokke, brugt: brugt, mangler: mangler, tilbage: Math.max(0, ramme - brugt), udenSU: udenSU };
  }

  // Knap + liste med alle kandidater. Den, der bygger videre på bacheloren, står øverst.
  // Bruges af alle tre versioner. vaelg(u) kaldes med den valgte kandidat.
  function kandidatValg(foreslaaet, vaelg, knapKlasse, knapTekst) {
    var wrap = document.createElement("div");
    wrap.className = "kandidat-valg";
    var id = "kandidat-liste-" + Math.random().toString(36).slice(2, 8);
    var knap = document.createElement("button");
    knap.type = "button";
    knap.className = knapKlasse || "button button-primary";
    knap.innerHTML = knapTekst || "Tilføj en kandidat";
    knap.setAttribute("aria-expanded", "false");
    knap.setAttribute("aria-controls", id);
    var ul = document.createElement("ul");
    ul.className = "soeg-resultater kandidat-liste";
    ul.id = id;
    ul.hidden = true;
    var ks = window.UDDANNELSER.filter(function (u) { return u.type === "Kandidat"; });
    if (foreslaaet) ks.sort(function (a, b) { return (b.id === foreslaaet.id) - (a.id === foreslaaet.id); });
    ks.forEach(function (u) {
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button";
      b.className = "soeg-resultat";
      b.innerHTML = '<span><span class="soeg-type">Kandidat</span><span class="soeg-navn">' + u.navn + '</span>' +
        (foreslaaet && u.id === foreslaaet.id ? '<span class="soeg-hint">Bygger videre på din bachelor</span>' : '') +
        '</span><span class="soeg-klip">' + u.klip + ' klip</span>';
      b.addEventListener("click", function () { vaelg(u); });
      li.appendChild(b);
      ul.appendChild(li);
    });
    knap.addEventListener("click", function () {
      ul.hidden = !ul.hidden;
      knap.setAttribute("aria-expanded", ul.hidden ? "false" : "true");
      if (!ul.hidden) ul.querySelector("button").focus();
    });
    wrap.appendChild(knap);
    wrap.appendChild(ul);
    return wrap;
  }

  window.KlipRegler = { erGrund: erGrund, bachelorFoer: bachelorFoer, beregn: beregn, kandidatValg: kandidatValg };
})();

// Fribeløb, version B (30. nov.): grafisk tættere på Skatteguidens SU-tracker (Rasmus).
// Ét lyst kort med en ring for "brugt af dit fribeløb" og rækker, der folder sig ud.
// Forskellen fra Skatteguiden: ingen opsætning. Løn fra eIndkomst og SU-måneder fra minSU er der allerede.
// Regler og satser: js/fribeloeb-regler.js.
(function () {
  var d = window.PROTOTYPE_DATA, R = window.FribeloebRegler;
  var MDR = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];
  var MDR_K = ["jan.","feb.","mar.","apr.","maj","jun.","jul.","aug.","sep.","okt.","nov.","dec."];
  function $(id) { return document.getElementById(id); }
  function kr(n) { return (n < 0 ? "−" : "") + Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " kr."; }
  function tal(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function stort(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  var idag = (function () { var p = d.idag.split("-"); return { y: +p[0], m: +p[1] - 1, d: +p[2] }; })();
  var ind = d.indkomst, AAR = ind.aar, AM = R.AM;
  var tilstand = { timeloen: (d.job && d.job.timeloen) || 140, fravalgt: [], forventet: null, aaben: {} };

  function fremtid() {
    var fra = Math.max(ind.maaneder.length, AAR === idag.y ? idag.m : 0);
    var r = []; for (var m = fra; m < 12; m++) r.push(m); return r;
  }
  function gennemsnit() {
    var l = ind.maaneder.slice(-3);
    return l.length ? Math.round(l.reduce(function (a, b) { return a + b; }, 0) / l.length / 100) * 100 : 0;
  }
  function beregn() { return R.beregn(d, { fravalgt: tilstand.fravalgt, forventet: {} }); }

  // ---------- Ringen ----------
  function tegnRing(a) {
    var pct = Math.min(1, a.andel), r = 88, o = 2 * Math.PI * r;
    var advar = a.andel >= 0.85;
    $("fbb-donut").innerHTML =
      '<svg viewBox="0 0 220 220" aria-hidden="true" focusable="false">' +
        '<circle cx="110" cy="110" r="' + r + '" class="fbb-spor"/>' +
        (pct > 0 ? '<circle cx="110" cy="110" r="' + r + '" class="fbb-fyld' + (advar ? ' fbb-fyld-advar' : '') + '" stroke-dasharray="' + (o * pct).toFixed(1) + ' ' + o.toFixed(1) + '" transform="rotate(-90 110 110)"/>' : '') +
      '</svg>' +
      '<p class="fbb-midt"><span class="fbb-pct">' + Math.round(a.andel * 100) + ' %</span><span class="fbb-pct-tekst">af dit fribeløb er brugt</span></p>';
    $("fbb-donut").setAttribute("role", "img");
    $("fbb-donut").setAttribute("aria-label", Math.round(a.andel * 100) + " procent af dit fribeløb er brugt. Du har tjent " + kr(a.tjent) + " af " + kr(a.aarsfribeloeb) + ".");
  }

  // ---------- Rækkerne ----------
  var RAEKKER = [
    { id: "mere", titel: "Så meget mere må du tjene" },
    { id: "timer", titel: "Så mange flere timer må du arbejde" },
    { id: "loen", titel: "Din løn i " + AAR },
    { id: "stoerre", titel: "Gør dit fribeløb større" },
    { id: "over", titel: "Hvis du tjener mere end dit fribeløb" }
  ];
  function hoved(id, a) {
    var s = a.satser, timer = Math.max(0, Math.floor(a.restNu / (tilstand.timeloen * (1 - AM))));
    switch (id) {
      case "mere": return a.restNu >= 0
        ? { lille: "Beløbet er efter AM-bidrag", vaerdi: kr(a.restNu), under: "Før AM-bidrag: " + kr(a.restNu / (1 - AM)), tone: "ok" }
        : { lille: "Du har tjent mere end dit fribeløb", vaerdi: kr(-a.restNu) + " over", under: "Beløbet er efter AM-bidrag", tone: "over" };
      case "timer": return { lille: "Ved din timeløn på " + tilstand.timeloen + " kr. før AM-bidrag", vaerdi: tal(timer) + " timer", tone: "ok" };
      case "loen": return { lille: ind.maaneder.length ? "Efter AM-bidrag, måned for måned" : "Vi har ikke fået nogen løn endnu", vaerdi: kr(a.tjent) };
      case "stoerre": return { lille: "Fravælg SU i en måned", vaerdi: "+" + kr(s.mellemste - s.laveste) + " pr. måned" };
      case "over": return { lille: "Sådan virker indkomstkontrollen" };
    }
  }
  function indhold(id, a) {
    var s = a.satser, mdr = fremtid();
    if (id === "mere") {
      var snit = tilstand.forventet != null ? tilstand.forventet : (gennemsnit() || 10000);
      var h = '<p>Dit fribeløb for ' + AAR + ' er <strong>' + kr(a.aarsfribeloeb) + '</strong> Du har tjent ' + kr(a.tjent) + ' efter AM-bidrag.</p>';
      if (a.periodiseret && a.foersteStud > 0) h += '<p>Du starter på din uddannelse i ' + MDR[a.foersteStud] + '. Derfor tæller kun din løn fra ' + MDR[a.foersteStud] + ' til december.</p>';
      if (mdr.length) {
        var prog = R.beregn(d, { fravalgt: tilstand.fravalgt, forventet: mdr.reduce(function (o, m) { o[m] = snit; return o; }, {}) });
        h += '<div class="form-group"><label class="form-label" for="fbb-forv">Hvad regner du med at tjene om måneden resten af året?</label>' +
          '<span class="form-hint" id="fbb-forv-hint">Løn før skat.' + (ind.maaneder.length ? ' Dine sidste tre måneder var i snit ' + kr(gennemsnit()) : '') + '</span>' +
          '<input class="form-input" type="number" inputmode="numeric" min="0" step="100" id="fbb-forv" aria-describedby="fbb-forv-hint" value="' + snit + '"></div>' +
          '<p class="fbb-svar ' + (prog.rest < 0 ? "fbb-svar-over" : "") + '" id="fbb-forv-svar" aria-live="polite">' + prognoseTekst(prog, snit, mdr) + '</p>';
      }
      return h;
    }
    if (id === "timer") {
      var uger = Math.max(1, Math.round((new Date(AAR, 11, 31) - Math.max(new Date(AAR, 0, 1), new Date(idag.y, idag.m, idag.d))) / 6048e5));
      var t = Math.max(0, Math.floor(a.restNu / (tilstand.timeloen * (1 - AM))));
      return '<div class="form-group mt-0"><label class="form-label" for="fbb-timeloen">Din timeløn før skat (kr.)</label>' +
        '<input class="form-input fbb-smal" type="number" inputmode="numeric" min="1" id="fbb-timeloen" value="' + tilstand.timeloen + '"></div>' +
        '<p class="fbb-svar" aria-live="polite">Det er ca. ' + tal(Math.floor(t / uger)) + ' timer om ugen i de ' + uger + ' uger, der er tilbage af ' + AAR + '. Vi regner med AM-bidrag, men ikke med tillæg eller feriepenge.</p>';
    }
    if (id === "loen") {
      var maks = Math.max.apply(null, a.maaneder.map(function (x) { return x.egen; }).concat([1]));
      return '<ul class="fbb-mdr no-max-width">' + a.maaneder.map(function (x) {
        var st = x.status === "su" ? "SU" : x.status === "fravalgt" ? "SU fravalgt" : "Ikke under uddannelse";
        return '<li class="' + (x.taeller ? "" : "fbb-ude") + '"><span class="fbb-md">' + stort(MDR_K[x.m]) + '</span>' +
          '<span class="fbb-md-bar"><i style="width:' + (x.egen / maks * 100).toFixed(1) + '%"></i></span>' +
          '<span class="fbb-md-kr">' + (x.harLoen ? kr(x.egen) : "–") + '</span>' +
          '<span class="fbb-md-st">' + st + (x.taeller ? "" : ", tæller ikke") + '</span></li>';
      }).join("") + '</ul><p class="fbb-kilde">Fra eIndkomst. Opdateres, når din arbejdsgiver indberetter din løn.</p>';
    }
    if (id === "stoerre") {
      var mulige = mdr.filter(function (m) { return ind.suMaaneder.indexOf(m) > -1; });
      if (!mulige.length) return '<p>Der er ingen måneder tilbage i ' + AAR + ', hvor du kan fravælge SU.</p>';
      return '<p>Fravælger du SU i en måned, stiger dit fribeløb med ' + kr(s.mellemste - s.laveste) + ' for den måned. Til gengæld får du ikke SU i den måned (ca. ' + kr(a.suPrMd) + ' før skat). Prøv det af her. Det ændrer ikke din SU.</p>' +
        '<fieldset><legend class="form-label">Måneder, du afprøver at fravælge</legend>' + mulige.map(function (m) {
          var on = tilstand.fravalgt.indexOf(m) > -1;
          return '<div class="form-group-checkbox"><input type="checkbox" class="form-checkbox" id="fbb-fra-' + m + '" data-m="' + m + '"' + (on ? ' checked' : '') + '><label for="fbb-fra-' + m + '">' + stort(MDR[m]) + ' ' + AAR + '</label></div>';
        }).join("") + '</fieldset>' +
        (tilstand.fravalgt.length ? '<p class="fbb-svar">Dit fribeløb bliver ' + kr(a.aarsfribeloeb) + ', og du får ca. ' + kr(tilstand.fravalgt.length * a.suPrMd) + ' mindre i SU før skat.</p>' : '');
    }
    if (id === "over") {
      return '<ul><li>Når året er omme, sammenligner Udbetaling Danmark din indkomst med dit fribeløb. Svaret kommer normalt mellem april og august året efter.</li>' +
        '<li>Du betaler forskellen tilbage, dog højst den SU, du har fået i året. Du får en rabat på ' + kr((s.mellemste - s.lavesteUngdom) / 2) + '</li>' +
        '<li>Der kan komme et tillæg på 7 %. Betaler du ikke inden for to måneder, kommer der også renter.</li></ul>' +
        '<p class="fbb-kilde">Kilde: su.dk, "Du har tjent for meget".</p>';
    }
  }
  function prognoseTekst(p, snit, mdr) {
    var fra = MDR[mdr[0]];
    return p.rest >= 0
      ? 'Tjener du ' + kr(snit) + ' om måneden fra ' + fra + ', har du <strong>' + kr(p.rest) + '</strong> tilbage af dit fribeløb, når året er omme.'
      : 'Tjener du ' + kr(snit) + ' om måneden fra ' + fra + ', ender du <strong>' + kr(-p.rest) + ' over</strong> dit fribeløb og skal betale ca. ' + kr(p.tilbagebetal) + ' SU tilbage.';
  }

  function tegn(fokus) {
    var a = beregn();
    $("fbb-aar").textContent = AAR;
    var sidst = ind.maaneder.length ? MDR[ind.maaneder.length - 1] : null;
    $("fbb-opdateret").textContent = "Opdateret " + idag.d + ". " + MDR[idag.m] + " " + idag.y + (sidst ? " · løn til og med " + sidst : "");
    tegnRing(a);
    var st = $("fbb-start");
    st.hidden = !(a.periodiseret && a.foersteStud > 0 && a.foersteStud < 12);
    if (!st.hidden) st.textContent = "Din løn fra før " + MDR[a.foersteStud] + " tæller ikke med, fordi du først starter på din uddannelse der.";
    $("fbb-raekker").innerHTML = RAEKKER.map(function (r) {
      var h = hoved(r.id, a), aaben = !!tilstand.aaben[r.id];
      return '<li class="fbb-raekke' + (aaben ? ' fbb-aaben' : '') + '"><h3 class="fbb-h3"><button type="button" class="fbb-knap" id="fbb-k-' + r.id + '" aria-expanded="' + aaben + '" aria-controls="fbb-i-' + r.id + '">' +
        '<span class="fbb-tekst"><span class="fbb-titel">' + r.titel + '</span>' +
        (h.lille ? '<span class="fbb-lille">' + h.lille + '</span>' : '') +
        (h.vaerdi ? '<span class="fbb-vaerdi' + (h.tone ? ' fbb-' + h.tone : '') + '">' + h.vaerdi + '</span>' : '') +
        (h.under ? '<span class="fbb-lille">' + h.under + '</span>' : '') + '</span>' +
        '<svg class="icon-svg fbb-pil" aria-hidden="true" focusable="false"><use href="assets/fds/img/all-svg-icons.svg#chevron-right"></use></svg></button></h3>' +
        '<div class="fbb-indhold" id="fbb-i-' + r.id + '"' + (aaben ? '' : ' hidden') + '>' + (aaben ? indhold(r.id, a) : '') + '</div></li>';
    }).join("");
    if (fokus) { var f = $(fokus); if (f) f.focus(); }
  }

  // Hændelser (delegeret, da rækkerne tegnes igen)
  $("fbb-raekker").addEventListener("click", function (e) {
    var k = e.target.closest(".fbb-knap"); if (!k) return;
    var id = k.id.replace("fbb-k-", "");
    tilstand.aaben[id] = !tilstand.aaben[id];
    tegn(k.id);
  });
  $("fbb-raekker").addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "fbb-timeloen") {
      tilstand.timeloen = Math.max(1, Math.round(+t.value || 0)) || 1;
      var a = beregn(), h = hoved("timer", a);
      $("fbb-k-timer").querySelector(".fbb-vaerdi").textContent = h.vaerdi;
      $("fbb-k-timer").querySelector(".fbb-lille").textContent = h.lille;
      var uger = Math.max(1, Math.round((new Date(AAR, 11, 31) - Math.max(new Date(AAR, 0, 1), new Date(idag.y, idag.m, idag.d))) / 6048e5));
      t.closest(".fbb-indhold").querySelector(".fbb-svar").textContent = "Det er ca. " + tal(Math.floor(Math.max(0, Math.floor(a.restNu / (tilstand.timeloen * (1 - AM)))) / uger)) + " timer om ugen i de " + uger + " uger, der er tilbage af " + AAR + ". Vi regner med AM-bidrag, men ikke med tillæg eller feriepenge.";
    }
    if (t.id === "fbb-forv") {
      tilstand.forventet = Math.max(0, Math.round(+t.value || 0));
      var mdr = fremtid(), snit = tilstand.forventet;
      var p = R.beregn(d, { fravalgt: tilstand.fravalgt, forventet: mdr.reduce(function (o, m) { o[m] = snit; return o; }, {}) });
      var s = $("fbb-forv-svar"); s.innerHTML = prognoseTekst(p, snit, mdr); s.classList.toggle("fbb-svar-over", p.rest < 0);
    }
  });
  $("fbb-raekker").addEventListener("change", function (e) {
    var t = e.target; if (!t.matches(".form-checkbox")) return;
    var m = +t.getAttribute("data-m"), i = tilstand.fravalgt.indexOf(m);
    if (t.checked && i < 0) tilstand.fravalgt.push(m); else if (!t.checked && i > -1) tilstand.fravalgt.splice(i, 1);
    tegn(t.id);
    $("fbb-status").textContent = "Dit fribeløb er nu " + kr(beregn().aarsfribeloeb) + ".";
  });

  tegn();
})();

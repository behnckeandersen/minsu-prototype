// Fælles regler for fribeløb (bruges af forsiden og fribeloeb.html).
// Kilder: su.dk, "Så meget må du tjene", "Sådan beregner du din indkomst", "Om årsfribeløb",
// "Periodisering af din indkomst", "Du har tjent for meget" og "Satser for månedsfribeløb" (læst 30. nov. 2026).
// - Egenindkomst = løn m.m. minus arbejdsmarkedsbidrag (8 %). SU tæller ikke med.
// - Årsfribeløb = summen af 12 månedsfribeløb: laveste (SU), mellemste (SU fravalgt), højeste (ikke under uddannelse).
// - Periodisering: er man ikke under uddannelse i januar eller december (eller under 4 måneder i træk),
//   tæller kun indkomst og fribeløb i månederne under uddannelse. Bruges kun, hvis det giver mindre at betale.
//   Forenklet her: bruges, når betingelsen er opfyldt.
// - Tjent for meget: forskellen betales tilbage, højst den SU man har fået, minus en rabat på halvdelen af
//   (mellemste sats − laveste sats for ungdomsuddannelser). Tillæg på 7 % kan komme oveni (ikke regnet med her).
(function () {
  var AM = 0.08;
  function satser(F, aar) {
    var aarene = Object.keys(F.satser).map(Number).sort();
    var brugt = aarene.filter(function (a) { return a <= aar; }).pop() || aarene[0];
    return { s: F.satser[brugt], aar: brugt };
  }
  // d: scenariets data. aendr: { forventet: {m: løn}, fravalgt: [m] }. tilMaaned: sidste måned med løn i eIndkomst.
  function beregn(d, aendr) {
    aendr = aendr || {};
    var ind = d.indkomst, aar = ind.aar, S = satser(d.fribeloeb, aar), s = S.s;
    var fravalgt = aendr.fravalgt || [], forventet = aendr.forventet || {};
    var studerer = function (m) { return ind.suMaaneder.indexOf(m) > -1; };
    var foersteStud = ind.suMaaneder.length ? Math.min.apply(null, ind.suMaaneder) : 12;
    // Periodisering: ikke under uddannelse i januar eller december
    var periodiseret = !studerer(0) || !studerer(11);
    var maaneder = [], aarsfri = 0, tjent = 0, forv = 0, suMd = 0;
    for (var m = 0; m < 12; m++) {
      var status = studerer(m) ? (fravalgt.indexOf(m) > -1 ? "fravalgt" : "su") : "udenfor";
      var taeller = !periodiseret || status !== "udenfor";
      var fri = status === "su" ? s.laveste : status === "fravalgt" ? s.mellemste : s.hoejeste;
      var loen = ind.maaneder[m];
      var harLoen = loen != null;
      var egen = harLoen ? Math.round(loen * (1 - AM)) : 0;
      var fEgen = !harLoen && forventet[m] != null ? Math.round(forventet[m] * (1 - AM)) : 0;
      if (taeller) { aarsfri += fri; tjent += egen; forv += fEgen; }
      if (status === "su") suMd++;
      maaneder.push({ m: m, status: status, taeller: taeller, fribeloeb: fri, loen: harLoen ? loen : null, egen: egen, forventet: fEgen, harLoen: harLoen });
    }
    var sidsteLoen = ind.maaneder.length - 1;
    var over = tjent + forv - aarsfri;
    var rabat = (s.mellemste - s.lavesteUngdom) / 2;
    var suPrMd = (d.udbetaling && d.udbetaling.beloeb) || 7100;  // opdigtet, før skat
    var tilbage = over > 0 ? Math.max(0, Math.min(over - rabat, suMd * suPrMd)) : 0;
    return { aar: aar, satsAar: S.aar, satser: s, periodiseret: periodiseret, foersteStud: foersteStud,
      maaneder: maaneder, aarsfribeloeb: aarsfri, tjent: tjent, forventet: forv, rest: aarsfri - tjent - forv,
      restNu: aarsfri - tjent, andel: aarsfri ? tjent / aarsfri : 0, over: Math.max(0, over), tilbagebetal: Math.round(tilbage),
      sidsteLoen: sidsteLoen, suPrMd: suPrMd, AM: AM };
  }
  window.FribeloebRegler = { beregn: beregn, AM: AM };
})();

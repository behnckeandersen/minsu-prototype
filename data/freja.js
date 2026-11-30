// Frejas opdigtede data, delt op i scenarier. Ingen rigtige personoplysninger.
// Scenariet vælges i headeren (js/scenarie.js) eller med ?scenarie=1, 2 eller 3 i adressen.
(function () {
  var faelles = {
    bruger: { fornavn: "Freja", alder: 20 },
    uddannelse: {
      navn: "Bachelor i sociologi",            // opdigtet
      institution: "Københavns Universitet",   // opdigtet valg
      studiestart: "2027-09-01",
      normeretMaaneder: 34                      // su.dk: 3-årig bachelor = 34 klip
    },
    situationer: [
      { id: "start",     ikon: "student",           titel: "Jeg skal starte på en uddannelse", tekst: "Søg SU og følg din ansøgning.", href: "ansoegning.html" },
      { id: "kandidat",  href: "klip.html", ikon: "flag", titel: "Jeg vil læse en kandidat", tekst: "Se, om dine klip rækker." },
      { id: "orlov",     ikon: "hourglass",         titel: "Jeg vil holde orlov eller pause",  tekst: "Se, hvad det betyder for din SU." },
      { id: "skift",     href: "klip.html", ikon: "sync", titel: "Jeg vil skifte uddannelse", tekst: "Se, hvad der sker med dine klip." },
      { id: "job", href: "fribeloeb.html", ikon: "payments",          titel: "Jeg har et job ved siden af",      tekst: "Se, hvor meget du kan tjene." },
      { id: "foraelder", ikon: "person-add",        titel: "Jeg skal være forælder",           tekst: "Se, hvilken ekstra støtte du kan få." },
      { id: "udland",    ikon: "language",          titel: "Jeg skal studere i udlandet",      tekst: "Se, hvordan du tager SU med." },
      { id: "handicap",  ikon: "accessibility-new", titel: "Jeg har brug for ekstra støtte",   tekst: "Se, om du kan få handicaptillæg." }
    ]
  };

  // Månedsfribeløb, videregående uddannelse (kr. pr. måned, før skat, efter AM-bidrag).
  // su.dk, "Satser for månedsfribeløb", læst 30. nov. 2026. 2027-satserne er offentliggjort 3. nov. 2026.
  // 2028-satserne findes ikke endnu, så år efter 2027 regnes med 2027-satserne (js/fribeloeb-regler.js).
  // laveste = måneder med SU, mellemste = SU fravalgt/orlov, hoejeste = ikke under uddannelse.
  // rabatUngdom = laveste sats for ungdomsuddannelser (bruges til rabatten ved tilbagebetaling).
  var SATSER = {
    2026: { laveste: 20749, mellemste: 23598, hoejeste: 45420, lavesteUngdom: 15297 },
    2027: { laveste: 21351, mellemste: 24282, hoejeste: 46737, lavesteUngdom: 15741 }
  };
  var FRIBELOEB = { satser: SATSER, suMaaned: SATSER[2026].laveste, udenSU: SATSER[2026].mellemste, ikkeStuderende: SATSER[2026].hoejeste, satsAar: 2026 };

  function med(ekstra) { return Object.assign({ fribeloeb: FRIBELOEB }, faelles, ekstra); }

  window.SCENARIER = {
    "1": med({
      titel: "Freja søgte SU i går",
      kort: "Søgte i går",
      beskrivelse: "Onsdag 4. august 2027. Hun sendte sin ansøgning i går aftes og vil se, hvor langt den er. Hun har ikke brugt nogen klip.",
      idag: "2027-08-04",
      ansoegning: { sendt: "2027-08-03", kl: "21.14", status: "under-behandling" },
      udbetaling: { dato: "2027-08-12", beloeb: null, forventet: true },
      // Løn pr. måned før AM-bidrag, som den står i eIndkomst (opdigtet). suMaaneder: måneder med SU (0 = januar).
      indkomst: { aar: 2027, maaneder: [9000, 9000, 9000, 9000, 9500, 10000, 10000, 3000], suMaaneder: [8, 9, 10, 11], startaar: true },
      job: { navn: "Café i Indre By", timeloen: 140 },  // opdigtet
      klip: {
        samlet: 58,
        brugt: 0,
        forloeb: [ { slags: "uddannelse", uddannelseId: "ba-soc", afventer: true } ]
      }
    }),
    "2": med({
      titel: "Freja har læst i 4 måneder",
      kort: "4 måneder inde",
      beskrivelse: "5. januar 2028. Hun har brugt 4 klip på sociologi og overvejer at skifte.",
      idag: "2028-01-05",
      ansoegning: { sendt: "2027-08-02", status: "godkendt" },
      udbetaling: { dato: "2028-01-31", beloeb: 7100 },  // beløb opdigtet
      indkomst: { aar: 2028, maaneder: [], suMaaneder: [0,1,2,3,4,5,6,7,8,9,10,11] },
      job: { navn: "Café i Indre By", timeloen: 145 },  // opdigtet
      klip: {
        samlet: 58,
        brugt: 4,
        forloeb: [ { slags: "uddannelse", uddannelseId: "ba-soc", brugt: 4 } ]
      }
    }),
    "3": med({
      titel: "Freja er tæt på fribeløbet",
      kort: "Tæt på fribeløb",
      beskrivelse: "2. november 2028. Hun har arbejdet meget i år og har næsten tjent det, hun må. Hun har brugt 15 klip.",
      idag: "2028-11-02",
      ansoegning: { sendt: "2027-08-02", status: "godkendt" },
      udbetaling: { dato: "2028-11-30", beloeb: 7100 },  // beløb opdigtet
      indkomst: { aar: 2028, maaneder: [24000, 24000, 25000, 25000, 25000, 26000, 30000, 25000, 24000, 24000], suMaaneder: [0,1,2,3,4,5,6,7,8,9,10,11] },
      job: { navn: "Café i Indre By", timeloen: 145 },  // opdigtet
      klip: {
        samlet: 58,
        brugt: 15,
        forloeb: [ { slags: "uddannelse", uddannelseId: "ba-soc", brugt: 15 } ]
      }
    })
  };
})();

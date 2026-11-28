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
      { id: "job",       ikon: "payments",          titel: "Jeg har et job ved siden af",      tekst: "Se, hvor meget du kan tjene." },
      { id: "foraelder", ikon: "person-add",        titel: "Jeg skal være forælder",           tekst: "Se, hvilken ekstra støtte du kan få." },
      { id: "udland",    ikon: "language",          titel: "Jeg skal studere i udlandet",      tekst: "Se, hvordan du tager SU med." },
      { id: "handicap",  ikon: "accessibility-new", titel: "Jeg har brug for ekstra støtte",   tekst: "Se, om du kan få handicaptillæg." }
    ]
  };

  // Fribeløb pr. måned, videregående uddannelse. 2026-satser fra su.dk (læst 27. nov. 2026),
  // da 2027- og 2028-satserne ikke er offentliggjort. Årets fribeløb = summen af 12 måneder.
  var FRIBELOEB = { suMaaned: 20749, udenSU: 23598, ikkeStuderende: 45420, satsAar: 2026 };

  function med(ekstra) { return Object.assign({ fribeloeb: FRIBELOEB }, faelles, ekstra); }

  window.SCENARIER = {
    "1": med({
      titel: "Freja søgte SU i går",
      kort: "Søgte i går",
      beskrivelse: "Onsdag 4. august 2027. Hun sendte sin ansøgning i går aftes og vil se, hvor langt den er. Hun har ikke brugt nogen klip.",
      idag: "2027-08-04",
      ansoegning: { sendt: "2027-08-03", kl: "21.14", status: "under-behandling" },
      udbetaling: { dato: "2027-08-12", beloeb: null, forventet: true },
      // Indkomst pr. måned i året (opdigtet). suMaaneder: måneder med SU (0 = januar).
      indkomst: { aar: 2027, maaneder: [9000, 9000, 9000, 9000, 9500, 10000, 10000, 3000], suMaaneder: [8, 9, 10, 11], startaar: true }, // modtaget | under-behandling | godkendt | afvist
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
      indkomst: { aar: 2028, maaneder: [20000, 21000, 22000, 22000, 23000, 25000, 30000, 22000, 22000, 23000], suMaaneder: [0,1,2,3,4,5,6,7,8,9,10,11] },
      klip: {
        samlet: 58,
        brugt: 15,
        forloeb: [ { slags: "uddannelse", uddannelseId: "ba-soc", brugt: 15 } ]
      }
    })
  };
})();

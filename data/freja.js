// Frejas opdigtede data, delt op i scenarier. Ingen rigtige personoplysninger.
// Scenariet vælges i headeren (js/scenarie.js) eller med ?scenarie=1 / ?scenarie=2 i adressen.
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

  function med(ekstra) { return Object.assign({}, faelles, ekstra); }

  window.SCENARIER = {
    "1": med({
      titel: "Freja søgte SU i går",
      beskrivelse: "Onsdag 4. august 2027. Hun sendte sin ansøgning i går aftes og vil se, hvor langt den er. Hun har ikke brugt nogen klip.",
      idag: "2027-08-04",
      ansoegning: { sendt: "2027-08-03", kl: "21.14", status: "under-behandling" }, // modtaget | under-behandling | godkendt | afvist
      klip: {
        samlet: 58,
        brugt: 0,
        forloeb: [ { slags: "uddannelse", uddannelseId: "ba-soc", afventer: true } ]
      }
    }),
    "2": med({
      titel: "Freja har læst i 4 måneder",
      beskrivelse: "5. januar 2028. Hun har brugt 4 klip på sociologi og overvejer at skifte.",
      idag: "2028-01-05",
      ansoegning: { sendt: "2027-08-02", status: "godkendt" },
      klip: {
        samlet: 58,
        brugt: 4,
        forloeb: [ { slags: "uddannelse", uddannelseId: "ba-soc", brugt: 4 } ]
      }
    })
  };
})();

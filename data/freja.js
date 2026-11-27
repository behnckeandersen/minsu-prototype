// Frejas opdigtede data. Ingen rigtige personoplysninger.
// Alt, prototypen viser om "brugeren", hentes herfra.
window.PROTOTYPE_DATA = {
  idag: "2027-08-10", // prototypens "i dag"
  bruger: {
    fornavn: "Freja",
    alder: 20
  },
  uddannelse: {
    navn: "Bachelor i sociologi",       // opdigtet
    institution: "Københavns Universitet", // opdigtet valg
    studiestart: "2027-09-01",
    normeretMaaneder: 36
  },
  ansoegning: {
    sendt: "2027-08-02",
    status: "under-behandling" // modtaget | under-behandling | godkendt | afvist
  },
  klip: {
    samlet: 58,
    brugt: 0,
    // Frejas forløb, som klipberegneren starter med. Første blok er hendes ansøgning.
    forloeb: [
      { slags: "uddannelse", uddannelseId: "ba-soc", afventer: true }
    ]
  },
  situationer: [
    { id: "start",    ikon: "student",          titel: "Jeg skal starte på en uddannelse", tekst: "Søg SU og følg din ansøgning." },
    { id: "kandidat", href: "klip.html", ikon: "flag",             titel: "Jeg vil læse en kandidat",         tekst: "Se, om dine klip rækker." },
    { id: "orlov",    ikon: "hourglass",        titel: "Jeg vil holde orlov eller pause",  tekst: "Se, hvad det betyder for din SU." },
    { id: "skift", href: "klip.html", ikon: "sync",             titel: "Jeg vil skifte uddannelse",        tekst: "Se, hvad der sker med dine klip." },
    { id: "job",      ikon: "payments",         titel: "Jeg har et job ved siden af",      tekst: "Se, hvor meget du kan tjene." },
    { id: "foraelder",ikon: "person-add",       titel: "Jeg skal være forælder",           tekst: "Se, hvilken ekstra støtte du kan få." },
    { id: "udland",   ikon: "language",         titel: "Jeg skal studere i udlandet",      tekst: "Se, hvordan du tager SU med." },
    { id: "handicap", ikon: "accessibility-new",titel: "Jeg har brug for ekstra støtte",   tekst: "Se, om du kan få handicaptillæg." }
  ]
};

// Eksempelliste til klipberegneren.
// Klip = normeret studietid i SU-måneder efter su.dk's standardtal (læst 27. nov. 2026):
// bachelor 34, kandidat 22, professionsbachelor 41.
// Den rigtige normering kan variere fra uddannelse til uddannelse. Tallene er eksempler.
window.UDDANNELSER = [
  { id: "ba-soc",  navn: "Sociologi",                 type: "Bachelor",            aar: "3 år",   klip: 34 },
  { id: "ba-psy",  navn: "Psykologi",                 type: "Bachelor",            aar: "3 år",   klip: 34 },
  { id: "ba-stat", navn: "Statskundskab",             type: "Bachelor",            aar: "3 år",   klip: 34 },
  { id: "ba-anth", navn: "Antropologi",               type: "Bachelor",            aar: "3 år",   klip: 34 },
  { id: "ba-dat",  navn: "Datalogi",                  type: "Bachelor",            aar: "3 år",   klip: 34 },
  { id: "ba-bio",  navn: "Biologi",                   type: "Bachelor",            aar: "3 år",   klip: 34 },
  { id: "ba-oek",  navn: "Økonomi",                   type: "Bachelor",            aar: "3 år",   klip: 34 },
  { id: "ba-jur",  navn: "Jura",                      type: "Bachelor",            aar: "3 år",   klip: 34 },
  { id: "ka-soc",  navn: "Sociologi",                 type: "Kandidat",            aar: "2 år",   klip: 22 },
  { id: "ka-psy",  navn: "Psykologi",                 type: "Kandidat",            aar: "2 år",   klip: 22 },
  { id: "ka-stat", navn: "Statskundskab",             type: "Kandidat",            aar: "2 år",   klip: 22 },
  { id: "ka-anth", navn: "Antropologi",               type: "Kandidat",            aar: "2 år",   klip: 22 },
  { id: "ka-dat",  navn: "Datalogi",                  type: "Kandidat",            aar: "2 år",   klip: 22 },
  { id: "ka-jur",  navn: "Jura",                      type: "Kandidat",            aar: "2 år",   klip: 22 },
  { id: "ka-pub",  navn: "Offentlig forvaltning",     type: "Kandidat",            aar: "2 år",   klip: 22 },
  { id: "pb-syg",  navn: "Sygeplejerske",             type: "Professionsbachelor", aar: "3,5 år", klip: 41 },
  { id: "pb-paed", navn: "Pædagog",                   type: "Professionsbachelor", aar: "3,5 år", klip: 41 },
  { id: "pb-soc",  navn: "Socialrådgiver",            type: "Professionsbachelor", aar: "3,5 år", klip: 41 },
  { id: "pb-fys",  navn: "Fysioterapeut",             type: "Professionsbachelor", aar: "3,5 år", klip: 41 }
];

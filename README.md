# minSU-prototype

Studieprototype fra et bachelorprojekt om et nyt design af minSU.

**Dette er ikke en officiel side fra Udbetaling Danmark.** Alle data er opdigtede, og prototypen indeholder ingen rigtige personoplysninger.

Prototypen vises på: https://behnckeandersen.github.io/minsu-prototype/

## Sådan er den bygget

- [Det Fælles Designsystem](https://designsystem.dk) (npm-pakken `dkfds` 11.3.0) med et tema i su.dk's farver: `scss/_tema-su.scss`.
- Primærfarve: su.dk's orange `#B45F28`. Links og overskrifter: su.dk's blå `#28506E`.
- Ingen server og ingen database. Siden er almindelig HTML, CSS og JavaScript.
- FDS' skrifttyper, ikoner og JavaScript ligger i `assets/fds/`, og den færdige CSS i `css/minsu.css`, så siden virker uden byggetrin.

Ombygning af CSS efter ændringer i `scss/`: `npm install` og derefter `npm run build`.

## Filer

- `index.html`: forsiden efter login (overblik og "Hvad skal du?").
- `data/freja.js`: Frejas opdigtede data. Alt om brugeren hentes herfra.
- `js/forside.js`: fylder forsiden med data.
- `scss/_egne-komponenter.scss`: hjemmelavede komponenter, der ikke findes i FDS (bånd i su.dk's blågrå, situationskort med ikon).
- `klip.html` + `js/klip.js`: klipberegneren. Byg et forløb af klodser (uddannelse, pause, forsinkelse, studieskift) og se klippekortet.
- `data/uddannelser.js`: eksempelliste over uddannelser med su.dk's standardtal (bachelor 34, kandidat 22, professionsbachelor 41 klip).
- `js/scenarie.js`: bagindgang til test. Knappen "Scenarie" i headeren skifter mellem scenarierne i `data/freja.js`. Et scenarie kan også åbnes direkte med `?scenarie=1` eller `?scenarie=2`.

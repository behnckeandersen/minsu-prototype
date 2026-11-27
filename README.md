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

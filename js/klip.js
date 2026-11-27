// Klipberegner: regner Frejas forløb igennem og tegner klippekort og klodser i én liste.
// Regler (su.dk, læst 27. nov. 2026):
// - Rammen er 58 klip. Hver måned med SU bruger ét klip.
// - En uddannelse giver højst det antal klip, den er normeret til.
// - Brugte klip kommer ikke igen, heller ikke ved studieskift.
// - Pause uden SU bruger ingen klip. Forsinkelse ud over normeret tid giver måneder uden SU.
// - En kandidat kræver en færdig bachelor.
(function () {
  var RAMME = window.PROTOTYPE_DATA.klip.samlet;
  var IKON = "assets/fds/img/all-svg-icons.svg#";
  var FARVER = 4; // antal farver til uddannelser, se scss/_egne-komponenter.scss
  // Antal semestre pr. uddannelsestype (bruges kun til at tegne klippekortet).
  var SEMESTRE = { "Bachelor": 6, "Kandidat": 4, "Professionsbachelor": 7 };

  var katalog = {};
  window.UDDANNELSER.forEach(function (u) { katalog[u.id] = u; });

  // Forløbet startes fra Frejas data. Kopi, så data-filen ikke ændres. Hver klods får et id.
  var naesteId = 1;
  function nyKlods(o) { o.id = naesteId++; return o; }
  var forloeb = window.PROTOTYPE_DATA.klip.forloeb.map(function (b) { return nyKlods(Object.assign({}, b)); });

  var aabne = {};        // id'er på klodser, der er foldet ud ("rest" = Klip tilbage)
  var erstatter = null;  // klodsen, man lige har stoppet på, og som skal erstattes
  var fokusEfter = null; // element-id, der skal have fokus efter tegning

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function ikon(navn) { return '<svg class="icon-svg" aria-hidden="true" focusable="false"><use href="' + IKON + navn + '"></use></svg>'; }
  function maaneder(n) { return n + (n === 1 ? " måned" : " måneder"); }
  function klip(n) { return n + " klip"; }
  function erGrund(u) { return u.type === "Bachelor" || u.type === "Professionsbachelor"; }

  function bachelorFoer(index) {
    for (var j = 0; j < index && j < forloeb.length; j++) {
      var b = forloeb[j];
      if (b.slags === "uddannelse" && !b.stopEfter && erGrund(katalog[b.uddannelseId])) return true;
    }
    return false;
  }

  // ---------- Beregning ----------
  function beregn() {
    var brugt = 0, mangler = 0, udenSU = 0, farveNr = 0;
    var blokke = forloeb.map(function (b, i) {
      var r = { blok: b, index: i };
      if (b.slags === "uddannelse") {
        var u = katalog[b.uddannelseId];
        var maanederIalt = b.stopEfter ? b.stopEfter : u.klip;
        var afm = b.stopEfter ? 0 : Object.keys(b.afmeldt || {}).length;
        var behov = maanederIalt - afm;
        r.maanederIalt = maanederIalt;
        var tilbage = Math.max(0, RAMME - brugt);
        r.u = u;
        r.behov = behov;
        r.ugyldig = u.type === "Kandidat" && !bachelorFoer(i);
        r.bruger = r.ugyldig ? 0 : Math.min(behov, tilbage);
        r.mangler = r.ugyldig ? 0 : behov - r.bruger;
        r.nr = farveNr + 1;
        r.farve = farveNr++ % FARVER;
        brugt += r.bruger;
        mangler += r.mangler;
      } else if (b.slags === "forsinkelse") {
        udenSU += b.maaneder;
      }
      return r;
    });
    return { blokke: blokke, brugt: brugt, mangler: mangler, tilbage: Math.max(0, RAMME - brugt), udenSU: udenSU };
  }

  // ---------- Status øverst ----------
  var MDR_LANG = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];

  // Øjebliksbillede øverst: fast, bygger kun på de rigtige data
  function tegnOejebliksbillede() {
    var d = window.PROTOTYPE_DATA;
    var dato = d.idag.split("-");
    $("klip-dato").textContent = "Status " + Number(dato[2]) + ". " + MDR_LANG[Number(dato[1]) - 1] + " " + dato[0];
    var brugtIalt = d.klip.brugt || 0;
    $("klip-status").textContent = "Du har " + klip(RAMME - brugtIalt) + " tilbage i dag";
    var nu = d.klip.forloeb.filter(function (b) { return b.slags === "uddannelse"; })[0];
    if (!nu) { $("klip-status-tekst").textContent = "Du har " + RAMME + " klip i alt."; return; }
    var u = katalog[nu.uddannelseId];
    var navn = u.type.toLowerCase() + " i " + u.navn.toLowerCase();
    var t;
    if (nu.afventer) {
      t = "Du har søgt SU til en " + navn + ". Ansøgningen er under behandling. Uddannelsen giver " + klip(u.klip) + ", og du har ikke brugt nogen endnu.";
    } else {
      var b = nu.brugt || 0;
      t = "Du er i gang med en " + navn + ", som giver " + klip(u.klip) + ". Du har brugt " + b + " af dem, så der er " + (u.klip - b) + " tilbage på uddannelsen.";
    }
    $("klip-status-tekst").textContent = t + " I alt har du " + RAMME + " klip til videregående uddannelser.";
  }

  // Resultatet af det forløb, man afprøver
  function tegnStatus(res) {
    $("forloeb-status").textContent = res.mangler > 0
      ? "Dette forløb kræver " + klip(res.mangler) + " mere, end du har."
      : "Efter dette forløb har du " + klip(res.tilbage) + " tilbage.";
  }

  // ---------- Muligheder ----------
  function tegnMuligheder(res) {
    var boks = $("muligheder");
    if (!res.mangler && !res.udenSU) { boks.hidden = true; return; }
    boks.hidden = false;
    var dele = [];
    if (res.mangler) {
      $("muligheder-overskrift").textContent = "Det kan du gøre, når klippene ikke rækker";
      dele.push("<p>Når dine klip er brugt, kan du stadig gøre din uddannelse færdig. Det er de mest almindelige muligheder:</p>");
    } else {
      $("muligheder-overskrift").textContent = "Du har " + maaneder(res.udenSU) + " uden SU. Det kan du gøre";
      dele.push("<p>En uddannelse giver højst SU i den tid, den er normeret til. Bliver du forsinket, får du ikke SU i de ekstra måneder, men der er muligheder:</p>");
    }
    dele.push('<ul>' +
      '<li><strong>Slutlån.</strong> Du kan låne i op til 24 måneder til at gøre din uddannelse færdig. Dit uddannelsessted skal bekræfte, at du kan blive færdig inden for den tid.</li>' +
      (res.udenSU ? '<li><strong>Ekstra klip ved sygdom og andre særlige forhold.</strong> Er du forsinket af for eksempel sygdom, kan du søge om ekstra klip.</li>' : '') +
      (res.mangler ? '<li><strong>Udvidelse af rammen.</strong> Nogle forløb er normeret til mere end 58 måneder i alt, for eksempel medicin. Så kan rammen blive udvidet.</li>' : '') +
      '<li><strong>Tal med en SU-vejleder.</strong> SU-vejlederen på dit uddannelsessted kan hjælpe dig med at planlægge dit forløb.</li>' +
      '</ul>');
    $("muligheder-indhold").innerHTML = dele.join("");
  }

  // ---------- Forløbet: én liste med klippekort og valg ----------
  var talt = 0; // løbende antal klip i hele forløbet, bruges til "I alt"

  // Kalender: hvilken måned hvert klip svarer til. Starter ved Frejas studiestart.
  var MDR = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
  var kurs = { y: 0, m: 0 };
  function nulstilKurs() {
    var p = window.PROTOTYPE_DATA.uddannelse.studiestart.split("-");
    kurs = { y: Number(p[0]), m: Number(p[1]) - 1 };
  }
  function normaliser() { while (kurs.m > 11) { kurs.m -= 12; kurs.y++; } }
  function startSeptember() { if (kurs.m > 8) { kurs.y++; } kurs.m = 8; }
  function maanedTekst(k) { return MDR[k.m] + " " + k.y; }
  function maanedsFelt(cls, tag) {
    var f = el(tag || "span", cls);
    f.innerHTML = '<span class="klip-md">' + MDR[kurs.m] + '</span><span class="klip-aarstal">' + kurs.y + '</span>';
    f.title = MDR[kurs.m] + " " + kurs.y;
    kurs.m++; normaliser();
    return f;
  }

  function sumTekst() { return talt > RAMME ? "+" + (talt - RAMME) : String(talt); }

  function raekke(label, indhold, sum, ekstraCls) {
    var r = el("div", "klip-raekke" + (ekstraCls ? " " + ekstraCls : ""));
    r.appendChild(typeof label === "string" ? el("span", "klip-aar", label) : label);
    r.appendChild(indhold);
    r.appendChild(el("span", "klip-sum", sum));
    return r;
  }

  // Én gruppe i listen: knap (FDS accordion), fold-ud-indhold og altid synlige rækker.
  function gruppe(noegle, cls, titelHtml, opsummering, ikonNavn) {
    var li = el("li", "forloeb-gruppe " + cls);
    var h = el("h3", "forloeb-gruppe-hoved");
    var aaben = !!aabne[noegle];
    var indholdId = "indhold-" + noegle;
    var knap = el("button", "accordion-button");
    knap.type = "button";
    knap.setAttribute("aria-expanded", aaben ? "true" : "false");
    knap.setAttribute("aria-controls", indholdId);
    knap.innerHTML = '<span class="accordion-title">' + titelHtml + '</span>' +
      '<span class="accordion-icon"><span class="icon_text">' + opsummering + '</span>' + ikon(ikonNavn || "edit") + '</span>';
    knap.addEventListener("click", function () {
      if (aabne[noegle]) delete aabne[noegle]; else aabne[noegle] = true;
      fokusEfter = "knap-" + noegle;
      tegnOejebliksbillede();
  opdater();
    });
    knap.id = "knap-" + noegle;
    h.appendChild(knap);
    li.appendChild(h);
    var indhold = el("div", "accordion-content");
    indhold.id = indholdId;
    indhold.setAttribute("aria-hidden", aaben ? "false" : "true");
    indhold.hidden = !aaben;
    li.appendChild(indhold);
    var felter = el("div", "forloeb-felter");
    li.appendChild(felter);
    return { li: li, indhold: indhold, felter: felter };
  }

  function tegnForloeb(res) {
    var ul = $("forloeb");
    ul.innerHTML = "";
    talt = 0;
    nulstilKurs();
    var forklaring = {};

    res.blokke.forEach(function (r) {
      var b = r.blok;

      // Pause og forsinkelse
      if (b.slags !== "uddannelse") {
        var navn = b.slags === "pause" ? "Pause eller orlov" : "Forsinkelse";
        var g0 = gruppe(b.id, "forloeb-pause", navn, maaneder(b.maaneder) + " uden SU", "edit");
        g0.indhold.appendChild(el("p", "", b.slags === "pause"
          ? "En pause eller orlov uden SU bruger ingen klip. Forløbet bliver " + maaneder(b.maaneder) + " længere."
          : "Du får højst SU i den normerede tid. De ekstra måneder er derfor uden SU."));
        g0.indhold.appendChild(funktionsKnap("Fjern " + (b.slags === "pause" ? "pausen" : "forsinkelsen"), "delete", function () { fjern(b); }));
        var fra = maanedTekst(kurs);
        kurs.m += b.maaneder; normaliser();
        var tilK = { y: kurs.y, m: kurs.m - 1 }; if (tilK.m < 0) { tilK.m = 11; tilK.y--; }
        g0.felter.appendChild(el("p", "klip-tom-tekst", (b.maaneder === 1 ? fra : fra + " – " + maanedTekst(tilK)) + " · uden SU · 0 klip"));
        ul.appendChild(g0.li);
        return;
      }

      // Uddannelse
      var u = r.u;
      var badge = b.afventer ? ' <span class="badge badge-warning">Afventer</span>' : '';
      var titel = u.type + " i " + u.navn.toLowerCase() + badge;
      var opsum = b.stopEfter ? "Skiftet efter " + maaneder(b.stopEfter) : r.ugyldig ? "Tæller ikke med" : klip(r.behov) + (r.behov < r.maanederIalt ? " · " + (r.maanederIalt - r.behov) + " mdr. afmeldt" : "");
      var cls = "forloeb-farve-" + r.farve + (b.stopEfter ? " forloeb-stoppet" : "") + (r.ugyldig ? " forloeb-ugyldig" : "");
      var g = gruppe(b.id, cls, titel, opsum, "edit");
      udfyldUddannelse(g.indhold, r, b);

      if (r.ugyldig) {
        g.felter.appendChild(el("p", "forloeb-note", "En kandidat kræver en færdig bachelor. Sæt en bachelor før kandidaten, så tæller den med."));
      } else {
        var fcls = "klip klip-farve-" + r.farve + (b.afventer ? " klip-afventer" : "");
        var brugtNu = b.stopEfter ? 0 : Math.min(b.brugt || 0, r.behov);
        var brugtCls = "klip klip-farve-" + r.farve;
        if (brugtNu) fcls += " klip-planlagt";
        // Ét felt pr. klip med måneden skrevet i. Uddannelser starter i september.
        startSeptember();
        var kanAfmelde = !b.stopEfter;
        if (kanAfmelde) g.felter.appendChild(el("p", "klip-hint", "Tryk på en måned for at afmelde SU i den måned."));
        var felt = el("div", "klip-felter klip-felter-stor");
        for (var k = 0; k < r.maanederIalt; k++) {
          var afmeldt = !b.stopEfter && b.afmeldt && b.afmeldt[k];
          var fc;
          if (afmeldt) fc = "klip klip-afmeldt";
          else { fc = talt >= RAMME ? "klip klip-mangler" : b.stopEfter ? "klip klip-stoppet" : (k < brugtNu ? brugtCls : fcls); talt++; }
          var klikbar = kanAfmelde && k >= brugtNu;
          var mf = maanedsFelt(fc, klikbar ? "button" : "span");
          if (klikbar) {
            mf.type = "button";
            mf.id = "md-" + b.id + "-" + k;
            mf.setAttribute("aria-pressed", afmeldt ? "true" : "false");
            mf.setAttribute("aria-label", mf.title + (afmeldt ? ", SU afmeldt. Tryk for at få SU igen" : ", med SU. Tryk for at afmelde SU"));
            if (afmeldt) mf.title += " · afmeldt SU";
            (function (blok, nr, id) {
              mf.addEventListener("click", function () { skiftAfmeldt(blok, nr); fokusEfter = id; opdater(); });
            })(b, k, mf.id);
          }
          felt.appendChild(mf);
          if (afmeldt) forklaring.afmeldt = { cls: "klip klip-afmeldt", tekst: "Afmeldt SU, bruger ikke klip" };
        }
        g.felter.appendChild(felt);
        g.felter.appendChild(el("p", "klip-ialt", "I alt " + Math.min(talt, RAMME) + " af " + RAMME + " klip" + (talt > RAMME ? ", " + (talt - RAMME) + " mangler" : "")));
        if (brugtNu) forklaring["brugt" + b.id] = { cls: brugtCls, tekst: "Brugt indtil nu" };
        if (b.stopEfter) forklaring.stoppet = { cls: "klip klip-stoppet", tekst: "Brugt klip" };
        else forklaring["u" + b.id] = { cls: fcls, tekst: (brugtNu ? "Resten af " + u.type.toLowerCase() : u.type) + " i " + u.navn.toLowerCase() };
      }
      ul.appendChild(g.li);
    });

    // Klip tilbage: altid sidst, også når der mangler klip
    var titelRest = res.tilbage ? "Klip tilbage efter forløbet" : "Tilføj mere til dit forløb";
    var gr = gruppe("rest", "forloeb-rest", titelRest, res.tilbage ? klip(res.tilbage) : "Ingen klip tilbage", "plus");
    udfyldRest(gr.indhold);
    if (res.tilbage) {
      var f2 = el("div", "klip-felter klip-felter-stor");
      for (var y = 0; y < res.tilbage; y++) f2.appendChild(el("span", "klip klip-tilbage"));
      gr.felter.appendChild(f2);
    }
    ul.appendChild(gr.li);

    if (res.tilbage) forklaring.tilbage = { cls: "klip klip-tilbage", tekst: "Klip tilbage efter forløbet" };
    if (res.mangler) forklaring.mangler = { cls: "klip klip-mangler", tekst: "Ikke dækket af dine klip" };
    var liste = $("klip-forklaring");
    liste.innerHTML = "";
    Object.keys(forklaring).forEach(function (n) {
      var li = el("li"); li.appendChild(el("span", forklaring[n].cls)); li.appendChild(document.createTextNode(forklaring[n].tekst)); liste.appendChild(li);
    });
  }

  // Indhold, når man folder en uddannelse ud
  function udfyldUddannelse(c, r, b) {
    var u = r.u;
    var tekst = b.stopEfter
      ? "Du skifter efter " + maaneder(b.stopEfter) + ". De " + b.stopEfter + " brugte klip kommer ikke igen."
      : b.brugt
        ? "Du har brugt " + b.brugt + " af " + u.klip + " klip. Der er " + (u.klip - b.brugt) + " tilbage på uddannelsen."
        : "Normeret til " + u.aar + " og " + klip(u.klip) + "." + (b.afventer ? " Din ansøgning er under behandling." : "");
    c.appendChild(el("p", "", tekst));

    if (b.stopEfter) {
      c.appendChild(funktionsKnap("Fortryd skiftet", "refresh", function () {
        var n = forloeb[r.index + 1];
        delete b.stopEfter;
        if (n && n.slags === "uddannelse" && !n.brugt) forloeb.splice(r.index + 1, 1);
        tegnOejebliksbillede();
  opdater();
      }));
    } else if (erstatter === b) {
      c.appendChild(erstatPanel(r.index, b));
    } else {
      var sk = el("button", "button button-primary");
      sk.type = "button";
      sk.innerHTML = ikon("sync") + "Skift til en anden uddannelse";
      sk.addEventListener("click", function () { erstatter = b; aabne[b.id] = true; fokusEfter = "erstat-soeg"; opdater(); });
      c.appendChild(sk);
    }
    if (!b.afventer && !b.brugt) c.appendChild(funktionsKnap("Fjern uddannelsen", "delete", function () { fjern(b); }));
  }

  // Indhold, når man folder "Klip tilbage" ud
  function udfyldRest(c) {
    var sidste = null;
    for (var j = forloeb.length - 1; j >= 0; j--) if (forloeb[j].slags === "uddannelse") { sidste = forloeb[j]; break; }
    var u = sidste ? katalog[sidste.uddannelseId] : null;
    var kandidat = (u && !sidste.stopEfter && erGrund(u)) ? (katalog["ka-" + u.id.split("-")[1]] || null) : null;

    c.appendChild(el("p", "", "Du kan tage flere uddannelser efter hinanden, for eksempel en kandidat efter din bachelor."));
    if (kandidat) {
      var k = el("button", "button button-primary");
      k.type = "button";
      k.innerHTML = ikon("plus") + "Tilføj kandidat i " + kandidat.navn.toLowerCase() + " (" + kandidat.klip + " klip)";
      k.addEventListener("click", function () { tilfoej({ slags: "uddannelse", uddannelseId: kandidat.id }, forloeb.length); });
      c.appendChild(k);
    }

    var sg = el("div", "form-group");
    sg.innerHTML = '<label class="form-label" for="rest-soeg">' + (kandidat ? "Eller søg efter en anden uddannelse" : "Søg efter en uddannelse") + '</label>' +
      '<span class="form-hint">For eksempel "kandidat", "psykologi" eller "sygeplejerske"</span>' +
      '<input class="form-input" type="search" id="rest-soeg" autocomplete="off">';
    c.appendChild(sg);
    var ul = el("ul", "soeg-resultater");
    ul.setAttribute("aria-live", "polite");
    c.appendChild(ul);
    var input = sg.querySelector("input");
    input.addEventListener("input", function () { visResultater(ul, input.value, forloeb.length, null); });
    visResultater(ul, "", forloeb.length, null, 4);

    var pg = el("div", "form-group forloeb-pause-valg");
    pg.innerHTML = '<label class="form-label" for="rest-maaneder">Eller tilføj en pause eller en forsinkelse</label>' +
      '<span class="form-hint">Pauser og forsinkelser bruger ingen klip.</span>';
    var sel = el("select", "form-select");
    sel.id = "rest-maaneder";
    for (var m = 1; m <= 12; m++) sel.appendChild(new Option(maaneder(m), m, m === 6, m === 6));
    pg.appendChild(sel);
    var knapper = el("div", "forloeb-knapper");
    var pk = el("button", "button button-secondary"); pk.type = "button"; pk.innerHTML = ikon("plus") + "Pause";
    pk.addEventListener("click", function () { tilfoej({ slags: "pause", maaneder: Number(sel.value) }, forloeb.length); });
    var fk = el("button", "button button-secondary"); fk.type = "button"; fk.innerHTML = ikon("plus") + "Forsinkelse";
    fk.addEventListener("click", function () { tilfoej({ slags: "forsinkelse", maaneder: Number(sel.value) }, forloeb.length); });
    knapper.appendChild(pk); knapper.appendChild(fk);
    pg.appendChild(knapper);
    c.appendChild(pg);
  }

  // Panel i den stoppede uddannelse: hvad skifter man til?
  function erstatPanel(i, gammel) {
    var panel = el("div", "erstat-panel");
    panel.innerHTML =
      '<h4 class="erstat-titel">Hvad skifter du til?</h4>' +
      '<p class="form-hint mt-0">' + (gammel.brugt ? "Du skifter nu. Dine " + gammel.brugt + " brugte klip kommer ikke igen, og den nye uddannelse starter i september." : "Den nye uddannelse kommer i stedet for " + katalog[gammel.uddannelseId].navn.toLowerCase() + ".") + ' En kandidat kræver en færdig bachelor.</p>' +
      '<div class="form-group mt-3"><label class="form-label" for="erstat-soeg">Søg efter en uddannelse</label>' +
      '<input class="form-input" type="search" id="erstat-soeg" autocomplete="off"></div>';
    var ul = el("ul", "soeg-resultater");
    ul.setAttribute("aria-live", "polite");
    panel.appendChild(ul);
    panel.appendChild(funktionsKnap("Annuller", "close", function () { erstatter = null; opdater(); }));
    var input = panel.querySelector("#erstat-soeg");
    function vaelg(u) {
      erstatter = null;
      if (gammel.brugt) { gammel.stopEfter = gammel.brugt; tilfoej({ slags: "uddannelse", uddannelseId: u.id }, i + 1); }
      else { gammel.uddannelseId = u.id; aabne = {}; fokusEfter = "knap-" + gammel.id; opdater(); }
    }
    function vis() {
      // Den gamle uddannelse bliver ikke færdig, så den tæller ikke som bachelor før en kandidat
      if (gammel.brugt) gammel.stopEfter = gammel.brugt;
      visResultater(ul, input.value, gammel.brugt ? i + 1 : i, gammel.uddannelseId, 8, vaelg);
      if (gammel.brugt) delete gammel.stopEfter;
    }
    input.addEventListener("input", vis);
    vis();
    return panel;
  }

  // Søgeresultater. indsaetVed = pladsen i forløbet, hvor uddannelsen sættes ind.
  function visResultater(ul, q, indsaetVed, undtag, max, vaelg) {
    q = q.trim().toLowerCase();
    ul.innerHTML = "";
    var kanKandidat = bachelorFoer(indsaetVed);
    var hits = window.UDDANNELSER.filter(function (u) {
      return u.id !== undtag && (!q || (u.type + " " + u.navn).toLowerCase().indexOf(q) > -1);
    });
    if (!kanKandidat) hits.sort(function (a, b) { return (a.type === "Kandidat") - (b.type === "Kandidat"); });
    else if (!q) hits.sort(function (a, b) { return (b.type === "Kandidat") - (a.type === "Kandidat"); });
    hits = hits.slice(0, max || 8);
    if (!hits.length) { ul.appendChild(el("li", "soeg-tom", "Ingen uddannelser matcher din søgning.")); return; }
    hits.forEach(function (u) {
      var li = el("li");
      var b = el("button", "soeg-resultat");
      b.type = "button";
      var spaerret = u.type === "Kandidat" && !kanKandidat;
      b.innerHTML = '<span><span class="soeg-type">' + u.type + '</span><span class="soeg-navn">' + u.navn + '</span>' +
        (spaerret ? '<span class="soeg-kraever">Kræver en færdig bachelor først</span>' : '') +
        '</span><span class="soeg-klip">' + u.klip + ' klip</span>';
      if (spaerret) b.disabled = true;
      else b.addEventListener("click", function () { if (vaelg) { vaelg(u); return; } erstatter = null; tilfoej({ slags: "uddannelse", uddannelseId: u.id }, indsaetVed); });
      li.appendChild(b);
      ul.appendChild(li);
    });
  }

  // ---------- Handlinger ----------
  function tilfoej(blok, ved) {
    var ny = nyKlods(blok);
    forloeb.splice(ved, 0, ny);
    aabne = {};                       // luk alt, så man ser resultatet
    fokusEfter = "knap-" + ny.id;
    tegnOejebliksbillede();
  opdater();
    var g = $("knap-" + ny.id);
    if (g) g.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function fjern(b) {
    forloeb.splice(forloeb.indexOf(b), 1);
    delete aabne[b.id];
    if (erstatter === b) erstatter = null;
    tegnOejebliksbillede();
  opdater();
  }
  function skiftAfmeldt(blok, nr) {
    var ny = {};
    var gl = blok.afmeldt || {};
    Object.keys(gl).forEach(function (n) { if (Number(n) !== nr) ny[n] = true; });
    if (!gl[nr]) ny[nr] = true;
    blok.afmeldt = ny;
  }
  function funktionsKnap(tekst, ikonNavn, fn) {
    var b = el("button", "function-link forloeb-funktion");
    b.type = "button";
    b.innerHTML = ikon(ikonNavn) + tekst;
    b.addEventListener("click", fn);
    return b;
  }

  // ---------- Start ----------
  function opdater() {
    var res = beregn();
    tegnStatus(res);
    tegnMuligheder(res);
    tegnForloeb(res);
    if (fokusEfter) { var f = $(fokusEfter); if (f) f.focus({ preventScroll: fokusEfter.indexOf("knap-") === 0 }); fokusEfter = null; }
  }

  tegnOejebliksbillede();
  opdater();
})();

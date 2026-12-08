// Klipberegner, version B (tidligere F): "Hvad nu hvis?" fra E med klippekortet fra C (runde huller).
// Version D: "Hvad nu hvis?"
// Idé: Studerende kender ofte deres antal klip, men ikke konsekvensen. Derfor svarer D i tid
// ("dine klip rækker til juni 2030"), viser klip som måneder på en tidslinje og lader den
// studerende afprøve én ændring ad gangen med før og efter side om side.
// Samme regler som A, B og C (js/klip-regler.js). Uddannelser starter i september.
(function () {
  var R = window.KlipRegler;
  var D = window.PROTOTYPE_DATA;
  var RAMME = D.klip.samlet;
  var FARVER = 4;
  var KANDIDAT_KLIP = 22;  // su.dk's standardtal for en kandidat

  var katalog = {};
  window.UDDANNELSER.forEach(function (u) { katalog[u.id] = u; });

  var naesteId = 1;
  function nyKlods(o) { o.id = naesteId++; return o; }
  var forloeb = D.klip.forloeb.map(function (b) { return nyKlods(Object.assign({}, b)); });
  // Har man afprøvet noget? Sammenlign med udgangspunktet (uden id'er).
  function signatur(f) { return JSON.stringify(f.map(function (b) { var o = Object.assign({}, b); delete o.id; return o; })); }
  var START = signatur(forloeb);
  function tomOgPlan() {
    var afproevet = signatur(forloeb) !== START;
    $("kf-hvis-tom").hidden = !!(hvis || kvittering || afproevet);
    $("kf-hvis-plan").hidden = !afproevet || !!hvis;
    $("kd").classList.toggle("kf-afproevet", afproevet);  // mobil: listen er forklaringen, når man har afprøvet noget
  }

  var hvis = null;     // åben situation: { type, ... }

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function maaneder(n) { return n + (n === 1 ? " måned" : " måneder"); }
  function klip(n) { return n + " klip"; }
  function kopi(f) { return f.map(function (b) { return Object.assign({}, b); }); }
  function navn(u) { return u.type + " i " + u.navn.toLowerCase(); }
  function lilleNavn(u) { return u.type.toLowerCase() + " i " + u.navn.toLowerCase(); }

  // ---------- Kalender ----------
  var MDR = ["jan.", "feb.", "mar.", "apr.", "maj", "jun.", "jul.", "aug.", "sep.", "okt.", "nov.", "dec."];
  var MDR_LANG = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
  var BOGSTAV = ["S", "O", "N", "D", "J", "F", "M", "A", "M", "J", "J", "A"];
  function frem(k, n) { var m = k.m + n, y = k.y; while (m > 11) { m -= 12; y++; } return { y: y, m: m }; }
  function noegle(k) { return k.y * 12 + k.m; }
  function fraNoegle(n) { return { y: Math.floor(n / 12), m: n % 12 }; }
  function mdTekst(n) { var k = fraNoegle(n); return MDR_LANG[k.m] + " " + k.y; }
  function mdKort(n) { var k = fraNoegle(n); return MDR[k.m] + " " + k.y; }
  function periode(fra, antal) {
    var til = frem(fra, antal - 1);
    if (antal <= 1) return MDR[fra.m] + " " + fra.y;
    return MDR[fra.m] + " " + (fra.y === til.y ? "" : fra.y + " ") + "– " + MDR[til.m] + " " + til.y;
  }
  var start = (function () { var p = D.uddannelse.studiestart.split("-"); return { y: +p[0], m: +p[1] - 1 }; })();
  var idag = (function () { var p = D.idag.split("-"); return { y: +p[0], m: +p[1] - 1, d: +p[2] }; })();

  // Start og længde for hver klods. Uddannelser starter i september; pauser og forsinkelser følger direkte efter.
  function tidslinje(f) {
    var k = { y: start.y, m: start.m };
    return f.map(function (b) {
      var fra;
      if (b.slags === "uddannelse") {
        var tidligst = { y: k.y, m: k.m };
        if (k.m > 8) k.y++;
        k.m = 8;
        // Valgt startmåned (Rasmus 8. dec.): bruges, hvis den ikke ligger før den forrige klods slutter
        if (b.start && noegle(b.start) >= noegle(tidligst)) k = { y: b.start.y, m: b.start.m };
        fra = { y: k.y, m: k.m };
        var n = b.stopEfter || katalog[b.uddannelseId].klip;
        k = frem(k, n);
        return { fra: fra, antal: n, tidligst: tidligst };
      }
      fra = { y: k.y, m: k.m };
      k = frem(k, b.maaneder);
      return { fra: fra, antal: b.maaneder };
    });
  }

  // ---------- Beregning: forløb → måneder + noegletal ----------
  // Hver måned får en tilstand: brugt, planlagt, pause, uden (forsinkelse), mangler (ingen klip), ugyldig.
  function analyse(f) {
    var res = R.beregn(f, katalog, RAMME, FARVER);
    var tid = tidslinje(f);
    var celler = {}, suSlut = null, slut = null, opbrugt = null;
    res.blokke.forEach(function (r, i) {
      var b = r.blok, t = tid[i];
      for (var k = 0; k < t.antal; k++) {
        var n = noegle(frem(t.fra, k)), c;
        if (b.slags === "pause") c = { t: "pause", titel: "Pause uden SU" };
        else if (b.slags === "forsinkelse") c = { t: "uden", titel: "Forsinket, uden SU" };
        else if (r.ugyldig) c = { t: "ugyldig", f: r.farve, titel: navn(r.u) + " · tæller ikke med" };
        else if (k < r.bruger) {
          var brugtNu = b.stopEfter ? b.stopEfter : (b.brugt || 0);
          c = { t: k < brugtNu ? "brugt" : "plan", f: b.stopEfter ? "s" : r.farve, afventer: !!b.afventer && k >= brugtNu, titel: navn(r.u) + (k < brugtNu ? " · klip brugt" : " · SU, 1 klip") };
          suSlut = n;
        } else {
          c = { t: "mangler", f: r.farve, titel: navn(r.u) + " · ingen klip tilbage" };
          if (opbrugt == null) opbrugt = n;
        }
        celler[n] = c;
        slut = n;
      }
    });
    var uden = 0;
    Object.keys(celler).forEach(function (n) { if (celler[n].t === "uden" || celler[n].t === "mangler") uden++; });
    return { res: res, tid: tid, celler: celler, suSlut: suSlut, slut: slut, opbrugt: opbrugt, udenSU: uden, f: f };
  }

  function harKandidatEfterBachelor(f) {
    var sidsteBa = -1;
    f.forEach(function (b, i) { if (b.slags === "uddannelse" && !b.stopEfter && R.erGrund(katalog[b.uddannelseId])) sidsteBa = i; });
    if (sidsteBa < 0) return null;
    for (var i = sidsteBa + 1; i < f.length; i++) if (f[i].slags === "uddannelse" && katalog[f[i].uddannelseId].type === "Kandidat") return true;
    return false;
  }

  // ---------- Svaret øverst ----------
  function tegnSvar(a) {
    var res = a.res, titel, tekst = [];
    var svar = $("kd-svar");
    svar.classList.toggle("kd-svar-advar", !!res.mangler);
    if (a.slut == null) {
      titel = "Du har " + klip(RAMME);
      tekst.push("Tilføj en uddannelse for at se, hvor langt dine klip rækker.");
    } else if (res.mangler) {
      titel = "Dine klip slipper op i " + mdTekst(a.opbrugt);
      tekst.push("Din plan kræver " + klip(res.mangler) + " mere, end du har. Det er " + maaneder(res.mangler) + " uden SU, før du er færdig.");
    } else {
      titel = "Dine klip rækker til hele din plan";
      tekst.push("Du får SU til og med " + mdTekst(a.suSlut) + ", og du har " + klip(res.tilbage) + " i overskud bagefter.");
      var k = harKandidatEfterBachelor(a.f);
      if (k === false) tekst.push(res.tilbage >= KANDIDAT_KLIP
        ? "Det er nok til en kandidat på " + klip(KANDIDAT_KLIP) + "."
        : "Det er ikke nok til en hel kandidat på " + klip(KANDIDAT_KLIP) + ".");
    }
    if (res.udenSU && !res.mangler) tekst.push("Du er forsinket og har " + maaneder(res.udenSU) + " uden SU.");
    $("kd-svar-titel").textContent = titel;
    $("kd-svar-tekst").textContent = tekst.join(" ");
    $("kd-tal").innerHTML = a.slut == null ? "" : noegletalHtml(a);
    tegnMuligheder(res);
  }
  function noegletal(a) {
    return [
      [a.res.mangler ? "Klip for lidt" : "Klip i overskud", a.res.mangler ? String(a.res.mangler) : String(a.res.tilbage)],
      ["SU til og med", a.suSlut != null ? mdKort(a.suSlut) : "–"],
      ["Færdig", a.slut != null ? mdKort(a.slut) : "–"],
      ["Måneder uden SU", String(a.udenSU)]
    ];
  }
  function noegletalHtml(a) {
    return noegletal(a).map(function (p) { return '<div><dt>' + p[0] + '</dt><dd>' + p[1] + '</dd></div>'; }).join("");
  }

  // Mobil: kort sætning + "Læs mere". Desktop: den fulde tekst (detaljerne står åbne, uden "Læs mere").
  // "Læs mere"-link til su.dk ved hver mulighed (Rasmus 8. dec.)
  var SU_DK = {
    "Slutlån": "https://www.su.dk/su-laan/slutlaan",
    "Udvidelse af rammen": "https://www.su.dk/su/om-su-til-videregaaende-uddannelser/su-klippekort-til-videregaaende-uddannelser",
    "Ekstra klip ved sygdom og andre særlige forhold": "https://www.su.dk/su/om-su-til-videregaaende-uddannelser/ekstra-su-klip-pga-sygdom-mv",
    "Tal med en SU-vejleder": "https://www.su.dk/kontakt/kontakt-du-laeser-i-danmark/su-kontorerne-paa-uddannelsesstederne"
  };
  function laesMere(titel, tekst) {
    return ' <a class="kf-mu-link" href="' + SU_DK[titel] + '" target="_blank" rel="noopener">' + tekst +
      '<span class="sr-only"> om ' + titel.toLowerCase() + ' på su.dk (åbner i et nyt vindue)</span></a>';
  }
  function mulighed(titel, kort, lang) {
    if (!MOBIL.matches) return '<li><strong>' + titel + '.</strong> ' + lang + laesMere(titel, "Læs mere") + '</li>';
    // Mobil: kort tekst, og "Læs mere" går direkte til su.dk (to "Læs mere" efter hinanden var forvirrende)
    return '<li><strong>' + titel + '.</strong> <span class="kf-mu-kort">' + kort + '</span>' + laesMere(titel, "Læs mere") + '</li>';
  }
  function aabnMere() {}
  var hjaelpAaben = false;
  function tegnMuligheder(res) {
    var boks = $("muligheder");
    if (!res.mangler && !res.udenSU) { boks.hidden = true; return; }
    boks.hidden = false;
    $("kf-svar-tid").hidden = true;
    $("muligheder-overskrift").textContent = res.mangler ? "Det kan du gøre, når klippene ikke rækker" : "Det kan du gøre, når du er forsinket";
    var a = analyse(forloeb);
    $("muligheder-indhold").innerHTML = '<p class="kf-hjaelp-tid">' + (res.mangler ? "Dine klip slipper op i " + mdTekst(a.opbrugt) + ". " : "") +
      maaneder(a.udenSU) + " uden SU" + (a.slut ? ", færdig " + mdTekst(a.slut) : "") + ".</p><ul class=\"kf-hjaelp-liste\">" +
      mulighed("Slutlån", "Lån i op til 24 måneder for at blive færdig.", "Du kan låne i op til 24 måneder til at gøre din uddannelse færdig. Dit uddannelsessted skal bekræfte, at du kan blive færdig inden for den tid.") +
      (res.udenSU ? mulighed("Ekstra klip ved sygdom og andre særlige forhold", "Søg om ekstra klip, hvis du er forsinket af for eksempel sygdom.", "Er du forsinket af for eksempel sygdom, kan du søge om ekstra klip.") : "") +
      (res.mangler ? mulighed("Udvidelse af rammen", "Nogle lange forløb kan give flere end 58 klip.", "Nogle forløb er normeret til mere end 58 måneder i alt, for eksempel medicin. Så kan rammen blive udvidet.") : "") +
      mulighed("Tal med en SU-vejleder", "Få hjælp til at planlægge dit forløb.", "SU-vejlederen på dit uddannelsessted kan hjælpe dig med at planlægge dit forløb.") + "</ul>";
    // Desktop (Rasmus 8. dec.): boksen står lige under tallet; mulighederne folder ud
    if (!MOBIL.matches) {
      var ul = $("muligheder-indhold").querySelector("ul"), d = el("details", "kf-hjaelp-fold");
      d.innerHTML = "<summary>Se hvad du kan gøre</summary>";
      d.open = hjaelpAaben;
      d.addEventListener("toggle", function () { hjaelpAaben = d.open; });
      ul.parentNode.insertBefore(d, ul); d.appendChild(ul);
    }
    aabnMere();
  }

  // ---------- Klippekortet (fra version C): 58 runde huller ----------
  // Hvert hul er ét klip. Brugt = klippet hul, planlagt = farve, fri = tom. Klip, der ikke er dækket, står på et ekstra stykke.
  function huller(a) {
    var h = [], m = [];
    a.res.blokke.forEach(function (r, i) {
      var b = r.blok, t = a.tid[i];
      if (b.slags !== "uddannelse" || r.ugyldig) return;
      var brugtNu = b.stopEfter ? b.stopEfter : Math.min(b.brugt || 0, r.bruger);
      for (var k = 0; k < t.antal; k++) {
        var n = noegle(frem(t.fra, k));
        var d = { n: n, f: b.stopEfter ? "stoppet" : r.farve, brugt: k < brugtNu, afventer: !!b.afventer && k >= brugtNu,
                  titel: mdKort(n) + " · " + navn(r.u) + (k < brugtNu ? " · brugt" : ""), navn: lilleNavn(r.u) };
        if (k < r.bruger) h.push(d); else { d.titel = navn(r.u) + " · ikke dækket"; m.push(d); }
      }
    });
    return { h: h, m: m };
  }
  function ens(x, y) { return (!x && !y) || (x && y && x.f === y.f && x.brugt === y.brugt && x.n === y.n); }
  function hulHtml(d, cls, aendret, idagN) {
    return '<span class="kc-hul ' + cls + '" title="' + esc(d ? d.titel : "Ikke planlagt endnu") + '"></span>';
  }
  function tegnTidslinje(a, foer) {
    var g = $("kd-gitter"), idagN = noegle(idag);
    var nu = huller(a), gl = foer ? huller(foer) : null;
    // Intet minus (Rasmus 8. dec.): "2 klip for lidt" er allerede negativt. "Før" får "for lidt"/"til overs" med, når fortegnet skifter.
    var tekstNu = a.res.mangler ? "−" + a.res.mangler : String(a.res.tilbage);
    var tekstFoer = foer ? (foer.res.mangler ? "−" + foer.res.mangler : String(foer.res.tilbage)) : null;
    var foerVis = tekstFoer == null ? null : !!foer.res.mangler === !!a.res.mangler ? tekstFoer.replace("−", "") : tekstFoer.replace("−", "") + (foer.res.mangler ? " for lidt" : " til overs");
    $("kf-tal").innerHTML = '<span>' + tekstNu.replace("−", "") + '</span> <b class="kf-tal-label">' + (a.res.mangler ? "klip for lidt" : "klip til overs") +
      '<small class="kf-tal-sub">efter forløbet' + (tekstFoer && tekstFoer !== tekstNu ? ' <em class="kf-foer">(før ' + foerVis + ')</em>' : '') + '</small></b>';
    // Kalender (Rasmus 8. dec.): én række pr. kalenderår, månederne øverst. Kun måneder i planen får en prik;
    // klip, der ikke er planlagt, vises ikke. Måneder uden klip står i gitteret, hvor de hører til.
    var ks = Object.keys(a.celler).map(Number);
    var y0 = ks.length ? Math.floor(Math.min.apply(null, ks) / 12) : idag.y;
    var y1 = ks.length ? Math.floor(Math.max.apply(null, ks) / 12) : idag.y;
    var html = '<div class="kal" aria-hidden="true"><span></span>';
    for (var m = 0; m < 12; m++) html += '<span class="kal-md">' + MDR_LANG[m].charAt(0).toUpperCase() + '</span>';
    for (var y = y0; y <= y1; y++) {
      html += '<span class="kal-aar">' + y + '</span>';
      for (var mm = 0; mm < 12; mm++) {
        var n = y * 12 + mm, c = a.celler[n], fc = c && c.f === "s" ? "stoppet" : c && c.f;
        var t = mdKort(n) + (c ? " · " + c.titel : "");
        if (!c || c.t === "pause") html += '<span class="kal-tom" title="' + esc(t) + '"></span>';
        else if (c.t === "uden") html += '<span class="kal-tom kal-uden" title="' + esc(t) + '"></span>';
        else if (c.t === "ugyldig") html += '<span class="kal-tom kal-ugyldig" title="' + esc(t) + '"></span>';
        else if (c.t === "mangler") html += '<span class="kc-hul kc-mangler kc-f-' + fc + '" title="' + esc(t) + '"></span>';
        else html += '<span class="kc-hul kc-f-' + fc + (c.t === "brugt" ? " kc-brugt" : "") + (c.afventer ? " kc-afventer" : "") + '" title="' + esc(t) + '"></span>';
      }
    }
    html += '</div>';
    g.innerHTML = html;
    // Svaret i tid under kalenderen, når klippene rækker (og man ikke er forsinket)
    var ok = a.slut != null && !a.res.mangler && !a.res.udenSU;
    $("kf-svar-tid").hidden = !ok;
    if (ok) $("kf-svar-tid").innerHTML = '<p class="kf-svar-tid-titel">Dine klip rækker til hele forløbet' + (a.f.some(function (b) { return b.afventer; }) ? ', hvis din ansøgning bliver godkendt' : '') + '.</p><p>SU til og med ' + mdTekst(a.suSlut) + ' · færdig ' + mdTekst(a.slut) + '</p>';
    g.setAttribute("aria-label", "Klippekort med " + RAMME + " klip. " + beskrivTidslinje(a) + " " + (a.res.mangler ? klip(a.res.mangler) + " for lidt." : klip(a.res.tilbage) + " tilbage."));
    $("kd-preview-tag").hidden = true;  // F: ændringer markeres ikke (Rasmus 28. nov.)

    // Forklaringen er brugerens egen: "4 brugt på bachelor i sociologi" osv. (Rasmus 28. nov.)
    var grupper = [], fundet = {};
    nu.h.forEach(function (d) {
      var k = d.f + "|" + (d.brugt ? "b" : "p") + "|" + d.navn;
      if (!fundet[k]) { fundet[k] = { d: d, n: 0 }; grupper.push(fundet[k]); }
      fundet[k].n++;
    });
    var lis = grupper.map(function (g) {
      var d = g.d;
      var cls = "kc-f-" + d.f + (d.brugt ? " kc-brugt" : "") + (d.afventer ? " kc-afventer" : "");
      return '<span><i class="kc-hul ' + cls + '"></i>' + g.n + (d.brugt ? " brugt på " : " til ") + esc(d.navn) + (d.f === "stoppet" ? " (før skiftet)" : "") + '</span>';
    });
    if (RAMME - nu.h.length > 0) lis.push('<span><i class="kc-hul kc-fri"></i>' + (RAMME - nu.h.length) + ' ikke planlagt endnu</span>');
    if (nu.m.length) lis.push('<span><i class="kc-hul kc-mangler kc-f-' + nu.m[0].f + '"></i>' + nu.m.length + ' ikke dækket</span>');
    var udenN = ks.filter(function (n) { return a.celler[n].t === "uden"; }).length;
    if (udenN) lis.push('<span><i class="kal-tom kal-uden"></i>' + maaneder(udenN) + ' forsinket uden SU</span>');
    $("kd-forklaring").innerHTML = lis.join("");
  }

  // Forklaring på de 58 klip
  var rk = $("ramme-knap"), rf = $("ramme-forklaring");
  rk.addEventListener("click", function () {
    rf.hidden = !rf.hidden;
    rk.setAttribute("aria-expanded", rf.hidden ? "false" : "true");
  });
  function beskrivTidslinje(a) {
    var dele = ["Tidslinje over din plan"];
    a.res.blokke.forEach(function (r, i) {
      var t = a.tid[i], b = r.blok;
      if (b.slags === "pause") dele.push("Pause " + periode(t.fra, t.antal));
      else if (b.slags === "forsinkelse") dele.push("Forsinkelse uden SU " + periode(t.fra, t.antal));
      else if (r.ugyldig) dele.push(navn(r.u) + " tæller ikke med");
      else dele.push(navn(r.u) + " " + periode(t.fra, t.antal) + ", " + klip(r.bruger) + (r.mangler ? ", " + r.mangler + " måneder uden klip" : ""));
    });
    return dele.join(". ") + ".";
  }

  // ---------- Planen som liste ----------
  function knap(tekst, cls, fn, label) {
    var b = el("button", cls, tekst);
    b.type = "button";
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", fn);
    return b;
  }
  // Startmåned (Rasmus 8. dec.): "Starter september 2028 · Ret". Ret folder små pilleknapper ud (ingen dropdown).
  var retStart = null;  // id på den klods, hvis start er ved at blive rettet
  function startVaelger(b, t) {
    var w = el("div", "kd-start"), valgt = noegle(t.fra), fra = noegle(t.tidligst);
    var linje = el("p", "kd-start-linje");
    linje.appendChild(document.createTextNode("Starter " + mdTekst(valgt) + " · "));
    var aaben = retStart === b.id;
    var ret = knap(aaben ? "Luk" : "Ret", "function-link kd-start-ret", function () {
      retStart = aaben ? null : b.id; opdater("kd-start-ret-" + b.id);
    }, (aaben ? "Luk valg af start for " : "Ret start for ") + lilleNavn(katalog[b.uddannelseId]));
    ret.id = "kd-start-ret-" + b.id;
    ret.setAttribute("aria-expanded", aaben ? "true" : "false");
    linje.appendChild(ret);
    w.appendChild(linje);
    if (aaben) {
      var muligheder = [];
      for (var n = fra; n <= fra + 36 && muligheder.length < 5; n++) { var mo = n % 12; if (mo === 1 || mo === 8 || n === valgt) muligheder.push(n); }
      var r = el("div", "kd-start-piller"); r.setAttribute("role", "group"); r.setAttribute("aria-label", "Vælg start");
      muligheder.forEach(function (n) {
        var pb = knap(mdKort(n), "kd-start-pille", function () {
          if (n === valgt) { retStart = null; opdater("kd-start-ret-" + b.id); return; }
          b.start = fraNoegle(n); retStart = null;
          $("kd-status").textContent = navn(katalog[b.uddannelseId]) + " starter nu i " + mdTekst(n) + ".";
          opdater("kd-start-ret-" + b.id);
        }, mdTekst(n));
        pb.setAttribute("aria-pressed", n === valgt ? "true" : "false");
        r.appendChild(pb);
      });
      w.appendChild(r);
    }
    return w;
  }
  function tegnPlan(a) {
    var ol = $("kd-plan-liste");
    ol.innerHTML = "";
    var tomListe = $("kf-tom-liste"); tomListe.innerHTML = "";
    a.res.blokke.forEach(function (r, i) {
      var b = r.blok, t = a.tid[i];
      var li = el("li", "kd-plan-punkt");
      var prik = el("span", "kd-prik " + (b.slags === "pause" ? "kd-s-pause" : b.slags === "forsinkelse" ? "kd-s-uden" : r.ugyldig ? "kd-s-ugyldig" : b.stopEfter ? "klip klip-stoppet" : "klip klip-farve-" + r.farve));
      prik.setAttribute("aria-hidden", "true");
      li.appendChild(prik);
      var tekst = el("span", "kd-plan-tekst");
      var titel, meta;
      if (b.slags !== "uddannelse") {
        titel = b.slags === "pause" ? "Pause eller orlov" : "Forsinkelse";
        meta = periode(t.fra, t.antal) + " · uden SU · 0 klip";
      } else {
        titel = navn(r.u);
        if (r.ugyldig) meta = "Tæller ikke med. En kandidat kræver en færdig bachelor først.";
        else if (b.stopEfter) meta = periode(t.fra, t.antal) + " · " + klip(b.stopEfter) + " brugt";  // kortere (Rasmus 8. dec.)
        else meta = periode(t.fra, t.antal) + " · " + klip(r.u.klip) + (b.brugt ? " · " + b.brugt + " brugt" : "") + (r.mangler ? " · " + r.mangler + " uden klip" : "");
      }
      tekst.innerHTML = '<span class="kd-plan-navn">' + esc(titel) + (b.afventer ? ' <span class="badge badge-warning">Ansøgt</span>' : '') + '</span><span class="kd-plan-meta">' + esc(meta) + '</span>';
      li.appendChild(tekst);
      if (b.slags === "uddannelse" && !b.stopEfter && !b.brugt && !b.afventer && !r.ugyldig) tekst.appendChild(startVaelger(b, t));
      if (!b.stopEfter && !r.ugyldig) tomListe.appendChild(el("li", "", titel + " · " + periode(t.fra, t.antal)));
      if (b.stopEfter) {
        li.appendChild(knap("Fortryd skiftet", "function-link", function () {
          var f = forloeb, idx = f.indexOf(b), n = f[idx + 1];
          delete b.stopEfter;
          if (n && n.slags === "uddannelse" && !n.brugt) f.splice(idx + 1, 1);
          lukHvis(); opdater(fokusEfterFjern(), true);
        }));
      } else if (!b.afventer && !b.brugt) {
        li.appendChild(knap("×", "kd-fjern", function () {
          forloeb.splice(forloeb.indexOf(b), 1);
          lukHvis(); opdater(fokusEfterFjern(), true);
        }, "Fjern " + (b.slags === "uddannelse" ? lilleNavn(r.u) : b.slags === "pause" ? "pausen" : "forsinkelsen")));
      }
      ol.appendChild(li);
    });
    tomOgPlan();
  }

  // ---------- Hvad nu hvis ----------
  // Hvilken uddannelse er man i gang med (eller har søgt)? Det er den, man skifter fra.
  function igang() {
    for (var i = forloeb.length - 1; i >= 0; i--) {
      var b = forloeb[i];
      if (b.slags === "uddannelse" && !b.stopEfter && (b.brugt || b.afventer)) return i;
    }
    for (var j = 0; j < forloeb.length; j++) if (forloeb[j].slags === "uddannelse" && !forloeb[j].stopEfter) return j;
    return -1;
  }
  function uddannelserIPlan() {
    var ud = [];
    forloeb.forEach(function (b, i) { if (b.slags === "uddannelse" && !b.stopEfter) ud.push(i); });
    return ud;
  }
  function sidsteBachelor() {
    for (var i = forloeb.length - 1; i >= 0; i--) {
      var b = forloeb[i];
      if (b.slags === "uddannelse" && !b.stopEfter && R.erGrund(katalog[b.uddannelseId])) return i;
    }
    return -1;
  }

  var SITUATIONER = [
    { type: "skift", tekst: "Skift nuværende uddannelse", kort: "Skift" },
    { type: "kandidat", tekst: "Tilføj uddannelse", kort: "Tilføj" },
    { type: "pause", tekst: "Hold pause eller orlov", kort: "Pause" },
    { type: "forsinkelse", tekst: "Tilføj en forsinkelse", kort: "Forsinkelse" }
  ];
  // Mobil: panelet folder sig ud lige under den knap, man trykker på (Rasmus 28. nov.). Desktop: under alle fire.
  var MOBIL = window.matchMedia("(max-width: 991.98px)");
  function placerPanel() {
    var c = $("kd-chips"), p = $("kd-panel"), aaben = c.querySelector(".kd-chip-aaben");
    c.insertAdjacentElement("afterend", p);  // mobil: knapperne står i 2 × 2, panelet lige under dem
    // Mobil: hjælpeboksen står efter planlisten, så knapperne kommer tættere på resultatet (Rasmus 8. dec.)
    var mu = $("muligheder");
    var leg = $("kd-forklaring"), top = document.querySelector(".kf-top"), sv = $("kf-svar-tid");
    if (MOBIL.matches) {
      var k = $("kd-kvittering"); (k || $("kf-hvis-plan")).insertAdjacentElement("afterend", mu);
      top.appendChild(leg); $("kd-gitter").insertAdjacentElement("afterend", sv);
    } else {
      // Desktop (Rasmus 8. dec.): hjælp/svar lige under tallet, forklaringen på én linje under kalenderen
      top.insertAdjacentElement("afterend", mu); mu.insertAdjacentElement("afterend", sv);
      $("kd-gitter").insertAdjacentElement("afterend", leg);
    }
    aabnMere();
  }
  function tegnChips() {
    var c = $("kd-chips");
    c.insertAdjacentElement("afterend", $("kd-panel"));
    c.innerHTML = "";
    SITUATIONER.forEach(function (s) {
      if (s.type === "skift" && igang() < 0) return;
      var aaben = hvis && hvis.type === s.type;
      // Mobil: korte piller i 2 × 2 (Rasmus 8. dec.); det fulde navn er knappens tilgængelige navn
      var b = el("button", "kd-chip" + (aaben ? " kd-chip-aaben" : ""));
      b.innerHTML = '<span class="kd-chip-lang">' + s.tekst + '</span><span class="kd-chip-kort" aria-hidden="true">' + s.kort + '</span>';
      b.setAttribute("aria-label", s.tekst);
      b.type = "button";
      b.setAttribute("aria-expanded", aaben ? "true" : "false");
      b.setAttribute("aria-controls", "kd-panel");
      b.addEventListener("click", function () {
        if (aaben) { lukHvis(); opdater(); return; }
        kvittering = null;
        hvis = { type: s.type };
        if (s.type === "pause" || s.type === "forsinkelse") {
          var ud = uddannelserIPlan();
          // Pause: som udgangspunkt mellem to uddannelser, hvis der er to. Forsinkelse: på den første.
          hvis.efter = s.type === "pause" && ud.length > 1 ? ud[ud.length - 2] : ud[0];
          hvis.maaneder = 6;
        }
        opdater();
        // Intet hop (Rasmus 30. nov.): fokus bliver på knappen, som står samme sted, også på desktop.
        var ny = $("kd-chips").querySelector(".kd-chip-aaben");
        if (ny) { ny.focus({ preventScroll: true }); var r = ny.getBoundingClientRect(); if (r.top < 0 || r.bottom > window.innerHeight) ny.scrollIntoView({ block: "start" }); }
      });
      c.appendChild(b);
    });
    placerPanel();
  }
  function lukHvis() { hvis = null; kvittering = null; }

  // Udkast pr. situation
  function lavUdkast() {
    if (!hvis) return null;
    var f = kopi(forloeb);
    if (hvis.type === "skift" && hvis.til) {
      var i = igang(), g = f[i];
      if (g.brugt) { g.stopEfter = g.brugt; f.splice(i + 1, 0, { slags: "uddannelse", uddannelseId: hvis.til.id }); }
      else { g.uddannelseId = hvis.til.id; delete g.afventer; }
      return f;
    }
    if (hvis.type === "kandidat" && hvis.til) { f.push({ slags: "uddannelse", uddannelseId: hvis.til.id }); return f; }
    if ((hvis.type === "pause" || hvis.type === "forsinkelse") && hvis.efter != null) {
      f.splice(hvis.efter + 1, 0, { slags: hvis.type, maaneder: hvis.maaneder });
      return f;
    }
    return null;
  }

  function tegnPanel(nu, ny) {
    var p = $("kd-panel");
    p.innerHTML = "";
    p.hidden = !hvis;
    tomOgPlan();
    if (!hvis) return;
    var trin = el("div", "kd-trin");
    if (hvis.type === "skift") {
      var g = forloeb[igang()], gu = katalog[g.uddannelseId];
      trin.appendChild(el("p", "kd-panel-titel", "Hvad skifter du til?"));
      trin.appendChild(el("p", "kd-panel-hint", "Du skifter fra " + lilleNavn(gu) + (g.brugt ? " efter " + klip(g.brugt) + "." : ".") + " Den nye uddannelse starter i september."));
      trin.appendChild(soegning(function (u) { hvis.til = u; anvend(); }, igang() + (g.brugt ? 1 : 0), g.uddannelseId, hvis.til, { skift: true }));
    } else if (hvis.type === "kandidat") {
      // "Tilføj uddannelse" (Rasmus 8. dec.): det er ikke nødvendigvis en kandidat
      var ba = sidsteBachelor(), bu = ba < 0 ? null : katalog[forloeb[ba].uddannelseId];
      trin.appendChild(el("p", "kd-panel-titel", "Hvilken uddannelse vil du tilføje?"));
      trin.appendChild(el("p", "kd-panel-hint", "Den starter efter den sidste uddannelse i din plan. En kandidat kræver en færdig bachelor."));
      trin.appendChild(soegning(function (u) { hvis.til = u; anvend(); }, forloeb.length, null, hvis.til,
        { foreslaaet: bu ? katalog["ka-" + bu.id.split("-")[1]] || null : null }));
    } else {
      var ud = uddannelserIPlan();
      var erPause = hvis.type === "pause";
      trin.appendChild(el("p", "kd-panel-titel", erPause ? "Hvornår og hvor længe?" : "Hvilken uddannelse, og hvor længe?"));
      trin.appendChild(el("p", "kd-panel-hint", erPause
        ? "En pause uden SU bruger ingen klip, men alt, der kommer efter, rykker. Næste uddannelse starter i september."
        : "En uddannelse giver højst SU i den tid, den er normeret til. Ekstra måneder er uden SU, men bruger ingen klip."));
      if (!ud.length) {
        trin.appendChild(el("p", "kd-panel-hint", "Tilføj en uddannelse først."));
      } else {
        if (hvis.efter == null) hvis.efter = ud[0];
        if (!hvis.maaneder) hvis.maaneder = 6;
        var rk = el("div", "kd-felter");
        var g1 = el("div", "form-group mt-0");
        g1.innerHTML = '<label class="form-label" for="kd-efter">' + (erPause ? "Efter hvilken uddannelse?" : "Forsinket på") + '</label>';
        var s1 = el("select", "form-select"); s1.id = "kd-efter";
        ud.forEach(function (i) { var u = katalog[forloeb[i].uddannelseId]; s1.appendChild(new Option(erPause ? navn(u) : lilleNavn(u), i, false, i === hvis.efter)); });
        s1.addEventListener("change", function () { hvis.efter = +s1.value; });
        g1.appendChild(s1);
        var g2 = el("div", "form-group mt-0");
        g2.innerHTML = '<label class="form-label" for="kd-maaneder">Hvor længe?</label>';
        var s2 = el("select", "form-select"); s2.id = "kd-maaneder";
        for (var m = 1; m <= 12; m++) s2.appendChild(new Option(maaneder(m), m, false, m === hvis.maaneder));
        s2.addEventListener("change", function () { hvis.maaneder = +s2.value; });
        g2.appendChild(s2);
        rk.appendChild(g1); rk.appendChild(g2);
        trin.appendChild(rk);
        var tk = knap(erPause ? "Tilføj pause" : "Tilføj forsinkelse", "button button-primary mt-4", anvend);
        trin.appendChild(tk);
      }
    }
    p.appendChild(trin);
  }

  // Kun søgefelt: der vises ingen uddannelser, før man skriver (Rasmus 28. nov.)
  function soegning(vaelg, indsaetVed, undtag, valgt, opt) {
    opt = opt || {};
    var wrap = el("div", "kd-soeg");
    wrap.innerHTML = '<div class="form-group mt-0"><label class="form-label" for="kd-soeg">' + (opt.kunType === "Kandidat" ? "Søg efter en kandidat" : "Søg efter en uddannelse") + '</label>' +
      '<span class="form-hint">For eksempel ' + (opt.kunType === "Kandidat" ? '"sociologi" eller "jura"' : '"psykologi" eller "sygeplejerske"') + '</span>' +
      '<input class="form-input" type="search" id="kd-soeg" autocomplete="off" value="' + esc(hvis.q || "") + '"></div>';
    var ul = el("ul", "soeg-resultater");
    ul.setAttribute("aria-live", "polite");
    wrap.appendChild(ul);
    var input = wrap.querySelector("input");
    // Kan der stå en kandidat her? Kræver en færdig bachelor før pladsen (med skiftet regnet med).
    var f = kopi(forloeb), gi = igang();
    if (opt.skift && f[gi].brugt) f[gi].stopEfter = f[gi].brugt;
    var kanKandidat = R.bachelorFoer(f, katalog, indsaetVed);
    function vis() {
      var q = input.value.trim().toLowerCase();
      hvis.q = input.value;
      ul.innerHTML = "";
      if (!q) return;
      var hits = window.UDDANNELSER.filter(function (u) { return u.id !== undtag && (!opt.kunType || u.type === opt.kunType) && (u.type + " " + u.navn).toLowerCase().indexOf(q) > -1; });
      var fo = opt.foreslaaet ? opt.foreslaaet.id : null;
      hits.sort(function (a, b) { return (b.id === fo) - (a.id === fo) || (a.type === "Kandidat") - (b.type === "Kandidat"); });
      hits = hits.slice(0, 8);
      if (!hits.length) { ul.appendChild(el("li", "soeg-tom", "Ingen uddannelser matcher din søgning.")); return; }
      hits.forEach(function (u) {
        var li = el("li"), b = el("button", "soeg-resultat" + (valgt && valgt.id === u.id ? " kd-valgt" : ""));
        b.type = "button";
        var spaerret = u.type === "Kandidat" && !kanKandidat;
        b.innerHTML = '<span><span class="soeg-type">' + u.type + '</span><span class="soeg-navn">' + u.navn + '</span>' +
          (opt.foreslaaet && opt.foreslaaet.id === u.id ? '<span class="soeg-hint">Bygger videre på din bachelor</span>' : '') +
          (spaerret ? '<span class="soeg-kraever">Kræver en færdig bachelor først</span>' : '') + '</span><span class="soeg-klip">' + u.klip + ' klip</span>';
        if (valgt) b.setAttribute("aria-pressed", valgt.id === u.id ? "true" : "false");
        if (spaerret) b.disabled = true; else b.addEventListener("click", function () { vaelg(u); });
        li.appendChild(b); ul.appendChild(li);
      });
      setTimeout(function () { tilpasListe(ul); }, 0);
    }
    input.addEventListener("input", vis);
    vis();
    return wrap;
  }
  // Desktop: søgeresultaterne ruller, så "Hvad nu hvis" ikke bliver højere end den faste højde
  function tilpasListe(ul) {
    if (!ul || typeof hvisEl === "undefined" || !hvisEl || !maksHoejde || !DESKTOP.matches) { if (ul) ul.style.maxHeight = ""; return; }
    ul.style.maxHeight = "";
    var ekstra = hvisEl.offsetHeight - maksHoejde;
    ul.classList.remove("kf-ruller");
    if (ekstra > 0) { ul.style.maxHeight = Math.max(96, ul.offsetHeight - ekstra) + "px"; ul.style.overflowY = "auto"; ul.classList.add("kf-ruller"); }
  }

  // Ændringen lægges direkte i planen (Rasmus 28. nov.: intet mellemtrin). Kvittering med Fortryd.
  var kvittering = null;  // { tekst, forrige }
  function kvitTekst() {
    if (hvis.type === "skift") return "Du skifter til " + lilleNavn(hvis.til) + ".";
    if (hvis.type === "kandidat") return navn(hvis.til) + " er lagt i din plan.";
    return (hvis.type === "pause" ? "En pause på " : "En forsinkelse på ") + maaneder(hvis.maaneder) + " er lagt i din plan.";
  }
  function anvend() {
    var ny = lavUdkast();
    if (!ny) return;
    var tekst = kvitTekst(), forrige = forloeb;
    lukHvis();
    kvittering = { tekst: tekst, forrige: forrige };
    forloeb = ny.map(function (b) { return b.id ? b : nyKlods(b); });
    opdater("kd-kvittering");
  }
  function tegnKvittering() {
    var k = $("kd-kvittering");
    if (!k) { k = el("div", "kd-kvittering"); k.id = "kd-kvittering"; k.setAttribute("tabindex", "-1"); $("kf-hvis-plan").insertAdjacentElement("afterend", k); }
    k.hidden = !kvittering;
    k.innerHTML = "";
    tomOgPlan();
    if (!kvittering) return;
    // Konsekvensen i tid og i klip, før og efter (UX-review 28. nov.)
    var nu = analyse(forloeb), foer = analyse(kvittering.forrige);
    var tal = function (a) { return a.res.mangler ? klip(a.res.mangler) + " for lidt" : klip(a.res.tilbage) + " til overs"; };
    var linjer = [];
    if (nu.res.mangler) linjer.push("Dine klip slipper op i " + mdTekst(nu.opbrugt) + ".");
    else if (nu.suSlut) linjer.push("SU til og med " + mdTekst(nu.suSlut) + (foer.suSlut && foer.suSlut !== nu.suSlut ? " (før " + mdTekst(foer.suSlut) + ")" : "") + ".");
    if (nu.udenSU) linjer.push(maaneder(nu.udenSU) + " uden SU.");
    if (nu.udenSU && nu.slut) linjer.push("Færdig " + mdTekst(nu.slut) + ".");
    linjer.push("Nu " + tal(nu) + (tal(foer) !== tal(nu) ? " (før " + tal(foer) + ")" : "") + ".");
    kvittering.lyd = kvittering.tekst + " " + linjer.join(" ");
    var tk = el("div", "kd-kvittering-tekst");
    tk.appendChild(el("p", "kd-kvittering-hvad", kvittering.tekst));
    // Kort kvittering (Rasmus 8. dec.): resultatet står i kortet og i bjælken. Konsekvensen læses stadig op.
    k.appendChild(tk);
    k.appendChild(knap("Fortryd seneste", "function-link", function () {
      forloeb = kvittering.forrige;
      lukHvis();
      opdater(fokusEfterFjern(), true);
      $("kd-status").textContent = "Ændringen er fortrudt.";
    }));
  }

  // Efter fjern/fortryd: fokus bliver i listen og siden hopper ikke til toppen (Rasmus 8. dec.)
  function fokusEfterFjern() { return "kd-plan-titel"; }
  function opdater(fokusId, blivStaaende) {
    // Bliv stående: "Afprøv en ændring" holdes samme sted på skærmen, selvom indholdet over ændrer højde
    var anker = blivStaaende ? $("kd-hvis-titel").getBoundingClientRect().top : null;
    var nu = analyse(forloeb);
    var foer = kvittering ? analyse(kvittering.forrige) : null;
    tegnSvar(nu);
    tegnChips();
    tegnPanel(nu);
    tegnKvittering();
    tegnTidslinje(nu, foer);
    tegnPlan(nu);
    placerPanel();
    // Planlisten ruller ikke længere: med startfelterne skal hele listen kunne ses (Rasmus 8. dec.)
    if (anker != null) window.scrollBy(0, $("kd-hvis-titel").getBoundingClientRect().top - anker);
    if (kvittering) $("kd-status").textContent = kvittering.lyd || kvittering.tekst;
    if (fokusId) {
      var f = $(fokusId);
      if (f && f.offsetParent === null) f = $("kd-hvis-titel");  // listen er skjult (alt fjernet): fokus på "Afprøv en ændring"
      if (f) { if (!/^(INPUT|SELECT|BUTTON|H2|H3)$/.test(f.tagName) && !f.hasAttribute("tabindex")) f.setAttribute("tabindex", "-1");
        if (!f.hasAttribute("tabindex") && /^H[23]$/.test(f.tagName)) f.setAttribute("tabindex", "-1");
        f.focus({ preventScroll: !!blivStaaende || fokusId === "kd-svar" }); }
    }
  }

  // ---------- Øjebliksbillede (fast, fra data) ----------
  function tegnSnap() {
    var brugt = D.klip.brugt || 0;
    $("kd-dato").textContent = "Status " + idag.d + ". " + MDR_LANG[idag.m] + " " + idag.y;
    $("kf-snap-titel").textContent = "Du har brugt " + brugt + " af dine " + RAMME + " klip";
    $("kf-bar").firstChild.style.width = (brugt / RAMME * 100).toFixed(1) + "%";
    var nuU = D.klip.forloeb.filter(function (b) { return b.slags === "uddannelse"; })[0];
    var u = nuU ? katalog[nuU.uddannelseId] : null;
    $("kf-skala-maks").textContent = RAMME + " klip";
    var tal = [["Tilbage i alt", String(RAMME - brugt)]];
    if (u) {
      $("kf-snap-tekst").textContent = nuU.afventer
        ? "Du har søgt SU til en " + lilleNavn(u) + ". Ansøgningen er under behandling, og du har ikke brugt nogen klip endnu."
        : "Du er i gang med en " + lilleNavn(u) + ", som giver " + klip(u.klip) + ".";
      tal.push(["Tilbage på din " + u.type.toLowerCase(), (u.klip - (nuU.brugt || 0)) + " af " + u.klip]);
    }
    $("kf-snap-tal").innerHTML = tal.map(function (p) { return '<div><dt>' + p[0] + '</dt><dd>' + p[1] + '</dd></div>'; }).join("");
  }

  // Desktop: værktøjet holder samme højde, uanset hvad der er foldet ud i "Hvad nu hvis" (Rasmus 28. nov.).
  // Højden måles med det, der fylder mest (pause- og forsinkelsesvalget), og sættes som minimum.
  var hvisEl = document.querySelector(".kf-hvis");
  var DESKTOP = window.matchMedia("(min-width: 992px)");
  var maksHoejde = 0;
  function maalHoejde() {
    hvisEl.style.minHeight = "";
    maksHoejde = 0;
    if (!DESKTOP.matches) return;
    var gem = hvis, gemK = kvittering, maks = hvisEl.offsetHeight;
    var nu = analyse(forloeb), ud = uddannelserIPlan();
    ["pause", "forsinkelse"].forEach(function (t) {
      if (!ud.length) return;
      hvis = { type: t, efter: t === "pause" && ud.length > 1 ? ud[ud.length - 2] : ud[0], maaneder: 6 };
      tegnChips(); tegnPanel(nu);
      maks = Math.max(maks, hvisEl.offsetHeight);
    });
    hvis = gem; kvittering = gemK;
    tegnChips(); tegnPanel(nu); tegnKvittering();
    hvisEl.style.minHeight = maks + "px";
    maksHoejde = maks;
  }
  var venter, sidstMobil = MOBIL.matches;
  window.addEventListener("resize", function () { clearTimeout(venter); venter = setTimeout(function () { var m = MOBIL.matches; if (m !== sidstMobil) { sidstMobil = m; opdater(); } placerPanel(); maalHoejde(); }, 150); });

  tegnSnap();
  opdater();
  maalHoejde();
})();

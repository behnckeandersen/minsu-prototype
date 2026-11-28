// Klipberegner, version E: D's layout ("Hvad nu hvis?") med A's klippekort.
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

  var hvis = null;     // åben situation: { type, ... }
  var udkast = null;   // forløbet med ændringen (forhåndsvisning)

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
        if (k.m > 8) k.y++;
        k.m = 8;
        fra = { y: k.y, m: k.m };
        var n = b.stopEfter || katalog[b.uddannelseId].klip;
        k = frem(k, n);
        return { fra: fra, antal: n };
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
          c = { t: k < brugtNu ? "brugt" : "plan", f: b.stopEfter ? "s" : r.farve, titel: navn(r.u) + (k < brugtNu ? " · klip brugt" : " · SU, 1 klip") };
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
    $("kd-dato").textContent = "Status " + idag.d + ". " + MDR_LANG[idag.m] + " " + idag.y + " · " + (RAMME - (D.klip.brugt || 0)) + " af " + RAMME + " klip tilbage i dag";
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

  function tegnMuligheder(res) {
    var boks = $("muligheder");
    if (!res.mangler && !res.udenSU) { boks.hidden = true; return; }
    boks.hidden = false;
    $("muligheder-overskrift").textContent = res.mangler ? "Det kan du gøre, når klippene ikke rækker" : "Det kan du gøre, når du er forsinket";
    $("muligheder-indhold").innerHTML = '<ul>' +
      '<li><strong>Slutlån.</strong> Du kan låne i op til 24 måneder til at gøre din uddannelse færdig. Dit uddannelsessted skal bekræfte, at du kan blive færdig inden for den tid.</li>' +
      (res.udenSU ? '<li><strong>Ekstra klip ved sygdom og andre særlige forhold.</strong> Er du forsinket af for eksempel sygdom, kan du søge om ekstra klip.</li>' : '') +
      (res.mangler ? '<li><strong>Udvidelse af rammen.</strong> Nogle forløb er normeret til mere end 58 måneder i alt, for eksempel medicin. Så kan rammen blive udvidet.</li>' : '') +
      '<li><strong>Tal med en SU-vejleder.</strong> SU-vejlederen på dit uddannelsessted kan hjælpe dig med at planlægge dit forløb.</li></ul>';
  }

  // ---------- Klippekortet (fra version A): ét felt pr. klip med måneden skrevet i ----------
  var MDR_KORT = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
  function felt(n, cls, titel, aendret) {
    var k = fraNoegle(n);
    return '<span class="klip ' + cls + (aendret ? " ke-aendret" : "") + '" title="' + esc(titel) + '">' +
      '<span class="klip-md">' + MDR_KORT[k.m] + '</span><span class="klip-aarstal">' + k.y + '</span></span>';
  }
  function tegnTidslinje(a, foer) {
    var g = $("kd-gitter");
    var html = "", talt = 0, findes = {}, idagN = noegle(idag);
    function aendret(n) {
      if (!foer) return false;
      var gl = foer.celler[n], c = a.celler[n];
      return !((!gl && !c) || (gl && c && gl.t === c.t && gl.f === c.f));
    }
    a.res.blokke.forEach(function (r, i) {
      var b = r.blok, t = a.tid[i], j, n;
      if (b.slags !== "uddannelse") {
        var ae = false;
        for (j = 0; j < t.antal; j++) if (aendret(noegle(frem(t.fra, j)))) ae = true;
        html += '<div class="ke-gruppe"><p class="ke-gruppe-navn">' + (b.slags === "pause" ? "Pause eller orlov" : "Forsinkelse") + '</p>' +
          '<p class="klip-tom-tekst' + (ae ? " ke-aendret" : "") + '">' + periode(t.fra, t.antal) + " · uden SU · 0 klip</p></div>";
        return;
      }
      var brugtNu = b.stopEfter ? b.stopEfter : Math.min(b.brugt || 0, r.bruger);
      html += '<div class="ke-gruppe"><p class="ke-gruppe-navn"><span class="ke-prik klip klip-farve-' + r.farve + (b.stopEfter ? " klip-stoppet" : "") + '" aria-hidden="true"></span>' +
        esc(navn(r.u)) + '<span class="ke-gruppe-meta">' + periode(t.fra, t.antal) + '</span></p>';
      if (r.ugyldig) {
        html += '<p class="forloeb-note">Tæller ikke med. En kandidat kræver en færdig bachelor først.</p></div>';
        return;
      }
      html += '<div class="klip-felter klip-felter-stor">';
      for (j = 0; j < t.antal; j++) {
        n = noegle(frem(t.fra, j));
        var cls, tt = mdKort(n) + " · " + navn(r.u);
        if (j >= r.bruger) { cls = "klip-mangler"; tt += " · ikke dækket af dine klip"; findes.mangler = 1; }
        else if (b.stopEfter) { cls = "klip-stoppet"; tt += " · brugt"; findes.stoppet = 1; }
        else if (j < brugtNu) { cls = "klip-farve-" + r.farve; tt += " · brugt"; findes.brugt = 1; }
        else { cls = "klip-farve-" + r.farve + (brugtNu ? " klip-planlagt" : "") + (b.afventer ? " klip-afventer" : ""); findes.plan = 1; }
        if (n === idagN) cls += " ke-idag";
        html += felt(n, cls, tt, aendret(n));
      }
      talt += r.bruger;
      html += '</div><p class="klip-ialt">' + klip(r.bruger) + (r.mangler ? " · " + r.mangler + " ikke dækket" : "") + ' · i alt ' + talt + " af " + RAMME + '</p></div>';
    });
    // Klip tilbage: altid sidst
    var tilbage = a.res.tilbage, foerTilbage = foer ? foer.res.tilbage : tilbage;
    html += '<div class="ke-gruppe"><p class="ke-gruppe-navn">' + (tilbage ? "Klip tilbage efter planen" : "Ingen klip tilbage efter planen") +
      '<span class="ke-gruppe-meta">' + klip(tilbage) + (foer && foerTilbage !== tilbage ? " (før " + foerTilbage + ")" : "") + '</span></p>';
    if (tilbage) {
      html += '<div class="klip-felter klip-felter-stor">';
      for (var y = 0; y < tilbage; y++) html += '<span class="klip klip-tilbage"></span>';
      html += '</div>';
    }
    html += '</div>';
    g.innerHTML = html;
    g.setAttribute("aria-label", beskrivTidslinje(a) + " " + klip(tilbage) + " tilbage efter planen.");
    $("kd-preview-tag").hidden = !foer;
    g.classList.toggle("ke-preview", !!foer);

    var F = [["brugt", "klip-farve-0", "Brugt"], ["plan", "klip-farve-0 klip-planlagt", "Planlagt"], ["stoppet", "klip-stoppet", "Brugt før skift"],
             ["mangler", "klip-mangler", "Ikke dækket af dine klip"]];
    var lis = F.filter(function (p) { return findes[p[0]]; }).map(function (p) { return '<li><span class="klip ' + p[1] + '"></span>' + p[2] + '</li>'; });
    if (tilbage) lis.push('<li><span class="klip klip-tilbage"></span>Klip tilbage</li>');
    if (foer) lis.push('<li><span class="klip klip-tilbage ke-aendret"></span>Ændret</li>');
    $("kd-forklaring").innerHTML = lis.join("");
  }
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
  function tegnPlan(a) {
    var ol = $("kd-plan-liste");
    ol.innerHTML = "";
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
        else if (b.stopEfter) meta = "Skiftet efter " + maaneder(b.stopEfter) + " · " + periode(t.fra, t.antal) + " · " + klip(b.stopEfter) + " brugt";
        else meta = periode(t.fra, t.antal) + " · " + klip(r.u.klip) + (b.brugt ? " · " + b.brugt + " brugt" : "") + (r.mangler ? " · " + r.mangler + " uden klip" : "");
      }
      tekst.innerHTML = '<span class="kd-plan-navn">' + esc(titel) + (b.afventer ? ' <span class="badge badge-warning">Ansøgt</span>' : '') + '</span><span class="kd-plan-meta">' + esc(meta) + '</span>';
      li.appendChild(tekst);
      if (b.stopEfter) {
        li.appendChild(knap("Fortryd skiftet", "function-link", function () {
          var f = forloeb, idx = f.indexOf(b), n = f[idx + 1];
          delete b.stopEfter;
          if (n && n.slags === "uddannelse" && !n.brugt) f.splice(idx + 1, 1);
          lukHvis(); opdater("kd-svar");
        }));
      } else if (!b.afventer && !b.brugt) {
        li.appendChild(knap("×", "kd-fjern", function () {
          forloeb.splice(forloeb.indexOf(b), 1);
          lukHvis(); opdater("kd-svar");
        }, "Fjern " + (b.slags === "uddannelse" ? lilleNavn(r.u) : b.slags === "pause" ? "pausen" : "forsinkelsen")));
      }
      ol.appendChild(li);
    });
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
    { type: "skift", tekst: "… jeg skifter uddannelse?" },
    { type: "kandidat", tekst: "… jeg læser en kandidat?" },
    { type: "pause", tekst: "… jeg holder pause eller orlov?" },
    { type: "forsinkelse", tekst: "… jeg bliver forsinket?" }
  ];
  function tegnChips() {
    var c = $("kd-chips");
    c.innerHTML = "";
    SITUATIONER.forEach(function (s) {
      if (s.type === "skift" && igang() < 0) return;
      var aaben = hvis && hvis.type === s.type;
      var b = el("button", "kd-chip" + (aaben ? " kd-chip-aaben" : ""), s.tekst);
      b.type = "button";
      b.setAttribute("aria-expanded", aaben ? "true" : "false");
      b.setAttribute("aria-controls", "kd-panel");
      b.addEventListener("click", function () {
        if (aaben) { lukHvis(); opdater(); return; }
        hvis = { type: s.type };
        if (s.type === "pause" || s.type === "forsinkelse") {
          var ud = uddannelserIPlan();
          // Pause: som udgangspunkt mellem to uddannelser, hvis der er to. Forsinkelse: på den første.
          hvis.efter = s.type === "pause" && ud.length > 1 ? ud[ud.length - 2] : ud[0];
          hvis.maaneder = 6;
        }
        udkast = null;
        opdater();
        var f = $("kd-panel").querySelector("input, select, button");
        if (f) f.focus();
      });
      c.appendChild(b);
    });
  }
  function lukHvis() { hvis = null; udkast = null; }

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
    if (!hvis) return;
    var trin = el("div", "kd-trin");
    if (hvis.type === "skift") {
      var g = forloeb[igang()], gu = katalog[g.uddannelseId];
      trin.appendChild(el("p", "kd-panel-titel", "Hvad skifter du til?"));
      trin.appendChild(el("p", "kd-panel-hint", "Du skifter fra " + lilleNavn(gu) + (g.brugt ? " efter " + klip(g.brugt) + "." : ".") + " Den nye uddannelse starter i september."));
      trin.appendChild(soegning(function (u) { hvis.til = u; opdater("kd-forhaand"); }, igang() + (g.brugt ? 1 : 0), g.uddannelseId, hvis.til, { skift: true }));
    } else if (hvis.type === "kandidat") {
      var ba = sidsteBachelor();
      trin.appendChild(el("p", "kd-panel-titel", "Hvilken kandidat?"));
      if (ba < 0) {
        trin.appendChild(el("p", "kd-panel-hint", "En kandidat kræver en færdig bachelor. Der er ingen bachelor i din plan. Prøv at skifte uddannelse i stedet."));
      } else {
        var bu = katalog[forloeb[ba].uddannelseId];
        trin.appendChild(el("p", "kd-panel-hint", "Kandidaten starter i september efter din " + lilleNavn(bu) + "."));
        trin.appendChild(soegning(function (u) { hvis.til = u; opdater("kd-forhaand"); }, forloeb.length, null, hvis.til,
          { kunType: "Kandidat", foreslaaet: katalog["ka-" + bu.id.split("-")[1]] || null }));
      }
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
        g1.innerHTML = '<label class="form-label" for="kd-efter">' + (erPause ? "Efter" : "Forsinket på") + '</label>';
        var s1 = el("select", "form-select"); s1.id = "kd-efter";
        ud.forEach(function (i) { var u = katalog[forloeb[i].uddannelseId]; s1.appendChild(new Option((erPause ? "Efter " : "") + lilleNavn(u), i, false, i === hvis.efter)); });
        s1.addEventListener("change", function () { hvis.efter = +s1.value; opdater("kd-efter"); });
        g1.appendChild(s1);
        var g2 = el("div", "form-group mt-0");
        g2.innerHTML = '<label class="form-label" for="kd-maaneder">Hvor længe?</label>';
        var s2 = el("select", "form-select"); s2.id = "kd-maaneder";
        for (var m = 1; m <= 12; m++) s2.appendChild(new Option(maaneder(m), m, false, m === hvis.maaneder));
        s2.addEventListener("change", function () { hvis.maaneder = +s2.value; opdater("kd-maaneder"); });
        g2.appendChild(s2);
        rk.appendChild(g1); rk.appendChild(g2);
        trin.appendChild(rk);
      }
    }
    p.appendChild(trin);
    if (ny) p.appendChild(forhaandsvisning(nu, ny));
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
      hits.sort(function (a, b) { return (a.type === "Kandidat") - (b.type === "Kandidat"); });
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
    }
    input.addEventListener("input", vis);
    vis();
    return wrap;
  }

  // Før og efter + konsekvenser i klart sprog
  function forhaandsvisning(nu, ny) {
    var boks = el("div", "kd-forhaand");
    boks.id = "kd-forhaand";
    boks.setAttribute("tabindex", "-1");
    boks.appendChild(el("p", "kd-panel-titel", "Det sker med din plan"));
    var a = noegletal(nu), b = noegletal(ny);
    var tabel = '<table class="kd-sammen"><thead><tr><th scope="col"><span class="sr-only">Nøgletal</span></th><th scope="col">Nu</th><th scope="col">Med ændringen</th></tr></thead><tbody>';
    // Klip: vis som "+24" / "−2", så skiftet fra overskud til underskud er tydeligt
    function klipTal(x) { return x.res.mangler ? "−" + x.res.mangler : "+" + x.res.tilbage; }
    var raekker = [["Klip efter planen", klipTal(nu), klipTal(ny)]].concat(a.slice(1).map(function (p, i) { return [p[0], p[1], b[i + 1][1]]; }));
    raekker.forEach(function (r) {
      var aendret = r[1] !== r[2];
      tabel += '<tr' + (aendret ? ' class="kd-sammen-aendret"' : '') + '><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td><td>' + r[2] + (aendret ? '<span class="sr-only"> (ændret)</span>' : '') + '</td></tr>';
    });
    tabel += '</tbody></table>';
    boks.insertAdjacentHTML("beforeend", tabel);
    var ul = el("ul", "kd-konsekvenser");
    konsekvenser(nu, ny).forEach(function (t) { ul.appendChild(el("li", null, t)); });
    boks.appendChild(ul);
    var knapper = el("div", "kd-knapper");
    knapper.appendChild(knap("Læg i min plan", "button button-primary", function () {
      forloeb = udkast.map(function (b) { return b.id ? b : nyKlods(b); });
      lukHvis();
      opdater("kd-svar");
      $("kd-status").textContent = "Ændringen er lagt i din plan.";
      $("kd-svar").scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    knapper.appendChild(knap("Fortryd", "function-link", function () { lukHvis(); opdater(); }));
    boks.appendChild(knapper);
    return boks;
  }
  function konsekvenser(nu, ny) {
    var t = [];
    if (hvis.type === "skift") {
      var g = forloeb[igang()];
      t.push(g.brugt ? "Dine " + klip(g.brugt) + " på " + katalog[g.uddannelseId].navn.toLowerCase() + " kommer ikke igen." : "Du har ikke brugt nogen klip endnu, så du mister ingen.");
    }
    if (hvis.type === "pause") t.push("Pausen bruger ingen klip.");
    if ((hvis.type === "pause" || hvis.type === "forsinkelse") && hvis.efter != null) {
      // Rykker det næste uddannelse? Uddannelser starter i september.
      var gl = hvis.efter + 1, nyI = hvis.efter + 2, bn = ny.f[nyI];
      if (bn && bn.slags === "uddannelse") {
        var fra0 = noegle(nu.tid[gl].fra), fra1 = noegle(ny.tid[nyI].fra);
        if (fra1 !== fra0) t.push("Din " + lilleNavn(katalog[bn.uddannelseId]) + " starter i " + mdTekst(fra1) + " i stedet for " + mdTekst(fra0) + "." +
          (fra1 - fra0 > hvis.maaneder ? " Uddannelser starter i september, så du venter længere end selve " + (hvis.type === "pause" ? "pausen" : "forsinkelsen") + "." : ""));
      }
    }
    if (hvis.type === "forsinkelse") t.push("Du får ikke SU i de " + maaneder(hvis.maaneder) + ", men de bruger heller ingen klip.");
    if (ny.res.mangler && !nu.res.mangler) t.push("Dine klip slipper op i " + mdTekst(ny.opbrugt) + ". Du mangler " + klip(ny.res.mangler) + ".");
    else if (ny.res.mangler && nu.res.mangler) t.push("Du mangler " + klip(ny.res.mangler) + " i stedet for " + nu.res.mangler + ".");
    else if (!ny.res.mangler && nu.res.mangler) t.push("Nu rækker dine klip til hele planen.");
    else if (ny.res.tilbage !== nu.res.tilbage) t.push("Du har " + klip(ny.res.tilbage) + " i overskud i stedet for " + nu.res.tilbage + ".");
    if (ny.slut !== nu.slut && ny.slut != null && nu.slut != null) t.push("Du bliver færdig i " + mdTekst(ny.slut) + " i stedet for " + mdTekst(nu.slut) + ".");
    if (hvis.type === "pause" && ny.slut === nu.slut) t.push("Der kommer ikke noget efter pausen i din plan, så den ændrer ikke dine klip. Tilføj en kandidat for at se, hvordan den rykker.");
    if (ny.res.mangler || ny.udenSU > nu.udenSU) t.push("Du kan søge slutlån til de sidste måneder. Se mulighederne øverst, når ændringen er lagt i planen.");
    return t;
  }

  // ---------- Opdater ----------
  function opdater(fokusId) {
    udkast = lavUdkast();
    var nu = analyse(forloeb);
    var ny = udkast ? analyse(udkast) : null;
    tegnSvar(nu);
    tegnChips();
    tegnPanel(nu, ny);
    tegnTidslinje(ny || nu, ny ? nu : null);
    tegnPlan(nu);
    if (ny) $("kd-status").textContent = konsekvenser(nu, ny).join(" ");
    if (fokusId) {
      var f = $(fokusId);
      if (f) { if (!/^(INPUT|SELECT|BUTTON)$/.test(f.tagName) && !f.hasAttribute("tabindex")) f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: fokusId === "kd-svar" }); }
    }
  }

  opdater();
})();

// Klipberegner, version C: dine 58 klip som et fysisk klippekort med huller.
// Bryder bevidst lidt med FDS: mørkt kort, runde klip, stærke farver. Samme regler (js/klip-regler.js) og samme liste/tilføj som version B.
// Reglerne ligger i js/klip-regler.js og er de samme som i version A.
(function () {
  var R = window.KlipRegler;
  var D = window.PROTOTYPE_DATA;
  var RAMME = D.klip.samlet;
  var FARVER = 4;

  var katalog = {};
  window.UDDANNELSER.forEach(function (u) { katalog[u.id] = u; });

  var naesteId = 1;
  function nyKlods(o) { o.id = naesteId++; return o; }
  var forloeb = D.klip.forloeb.map(function (b) { return nyKlods(Object.assign({}, b)); });

  var erstatter = null;  // klodsen, man er ved at skifte fra
  var fokusEfter = null;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function maaneder(n) { return n + (n === 1 ? " måned" : " måneder"); }
  function klip(n) { return n + " klip"; }
  function bachelorFoer(i) { return R.bachelorFoer(forloeb, katalog, i); }

  // ---------- Kalender (kun til visning) ----------
  var MDR = ["jan.", "feb.", "mar.", "apr.", "maj", "jun.", "jul.", "aug.", "sep.", "okt.", "nov.", "dec."];
  var MDR_LANG = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
  function periode(fra, antal) {
    var til = { y: fra.y, m: fra.m + antal - 1 };
    while (til.m > 11) { til.m -= 12; til.y++; }
    if (antal <= 1) return MDR[fra.m] + " " + fra.y;
    return MDR[fra.m] + " " + (fra.y === til.y ? "" : fra.y + " ") + "– " + MDR[til.m] + " " + til.y;
  }
  function frem(k, n) { var m = k.m + n, y = k.y; while (m > 11) { m -= 12; y++; } return { y: y, m: m }; }
  // Start- og slutmåned for hver klods. Uddannelser starter i september.
  function tidslinje() {
    var p = D.uddannelse.studiestart.split("-");
    var k = { y: Number(p[0]), m: Number(p[1]) - 1 };
    return forloeb.map(function (b) {
      var start;
      if (b.slags === "uddannelse") {
        if (k.m > 8) k.y++;
        k.m = 8;
        start = { y: k.y, m: k.m };
        var n = b.stopEfter || katalog[b.uddannelseId].klip;
        k = frem(k, n);
        return { fra: start, antal: n };
      }
      start = { y: k.y, m: k.m };
      k = frem(k, b.maaneder);
      return { fra: start, antal: b.maaneder };
    });
  }

  // ---------- Øjebliksbillede (fast) ----------
  function tegnOejebliksbillede() {
    var dato = D.idag.split("-");
    $("klip-dato").textContent = "Status " + Number(dato[2]) + ". " + MDR_LANG[Number(dato[1]) - 1] + " " + dato[0];
    var brugtIalt = D.klip.brugt || 0;
    $("klip-status").textContent = "Du har " + klip(RAMME - brugtIalt) + " tilbage i dag";
    var nu = D.klip.forloeb.filter(function (b) { return b.slags === "uddannelse"; })[0];
    if (!nu) { $("klip-status-tekst").textContent = "Du har " + RAMME + " klip i alt."; return; }
    var u = katalog[nu.uddannelseId];
    var navn = u.type.toLowerCase() + " i " + u.navn.toLowerCase();
    var t = nu.afventer
      ? "Du har søgt SU til en " + navn + ". Ansøgningen er under behandling. Uddannelsen giver " + klip(u.klip) + ", og du har ikke brugt nogen endnu."
      : "Du er i gang med en " + navn + ", som giver " + klip(u.klip) + ". Du har brugt " + (nu.brugt || 0) + " af dem, så der er " + (u.klip - (nu.brugt || 0)) + " tilbage på uddannelsen.";
    $("klip-status-tekst").textContent = t + " I alt har du " + RAMME + " klip til videregående uddannelser.";
  }

  // ---------- Resultat og muligheder ----------
  function tegnStatus(res) {
    $("forloeb-status").textContent = res.mangler > 0
      ? "Dette forløb kræver " + klip(res.mangler) + " mere, end du har."
      : "Efter dette forløb har du " + klip(res.tilbage) + " tilbage.";
  }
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

  // ---------- Klippekortet ----------
  // Hvert klip er en cirkel. Brugt = klippet hul. Planlagt = farvet. Fri = tom. Mangler = på et ekstra kort.
  var KOLONNER = 10;
  function tegnKort(res) {
    var kort = $("bjaelke");
    var tid = tidslinje();
    var felter = [], mangler = [], beskrivelse = [];
    res.blokke.forEach(function (r, i) {
      var b = r.blok;
      if (b.slags !== "uddannelse" || r.ugyldig) return;
      var navn = r.u.type + " i " + r.u.navn.toLowerCase();
      var brugtNu = b.stopEfter ? b.stopEfter : Math.min(b.brugt || 0, r.bruger);
      for (var k = 0; k < r.bruger; k++) {
        var md = frem(tid[i].fra, k);
        felter.push({ farve: b.stopEfter ? "stoppet" : r.farve, brugt: k < brugtNu, afventer: !!b.afventer && k >= brugtNu,
                      titel: MDR[md.m] + " " + md.y + " · " + navn + (k < brugtNu ? " · brugt" : "") });
      }
      for (var x = 0; x < r.mangler; x++) mangler.push({ farve: r.farve, titel: navn + " · ikke dækket" });
      beskrivelse.push(navn + ": " + klip(r.bruger) + (b.stopEfter ? " brugt" : "") + (r.mangler ? ", " + r.mangler + " ikke dækket" : ""));
    });
    var tidligere = kort.querySelectorAll(".kc-hul").length;
    var html = '<p class="kc-tal"><span>' + (res.mangler ? "−" + res.mangler : res.tilbage) + '</span> ' + (res.mangler ? "klip for lidt" : "klip tilbage") + '</p>' +
      '<div class="kc-gitter" aria-hidden="true">';
    for (var n = 0; n < RAMME; n++) {
      var f = felter[n];
      var cls = "kc-hul" + (f ? " kc-f-" + f.farve + (f.brugt ? " kc-brugt" : "") + (f.afventer ? " kc-afventer" : "") : " kc-fri");
      html += '<span class="' + cls + (n >= tidligere ? " kc-ny" : "") + '" title="' + (f ? f.titel : "Fri") + '"></span>';
    }
    html += '</div>';
    var stub = $("kc-stub");
    stub.hidden = !mangler.length;
    stub.innerHTML = "";
    if (mangler.length) {
      stub.innerHTML = '<div class="kc-stub-indhold"><p class="kc-stub-titel">Ikke dækket</p><div class="kc-gitter kc-gitter-stub" aria-hidden="true">' +
        mangler.map(function (m) { return '<span class="kc-hul kc-mangler kc-f-' + m.farve + '" title="' + m.titel + '"></span>'; }).join("") + '</div></div>';
    }
    kort.innerHTML = html;
    if (res.tilbage) beskrivelse.push(klip(res.tilbage) + " tilbage");
    kort.setAttribute("aria-label", "Klippekort med " + RAMME + " klip. " + beskrivelse.join(". ") + ".");
  }

  // ---------- Listen ----------
  function knap(tekst, cls, fn, label) {
    var b = el("button", cls, tekst);
    b.type = "button";
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", fn);
    return b;
  }
  function tegnListe(res) {
    var ol = $("bjaelke-liste");
    ol.innerHTML = "";
    $("erstat-plads").innerHTML = "";
    $("erstat-plads").hidden = true;
    var tid = tidslinje();
    // Øverst: klip tilbage eller det, der mangler
    // Version C: "klip tilbage/ikke dækket" står kun på kortet

    for (var i = res.blokke.length - 1; i >= 0; i--) {
      (function (r, t) {
        var b = r.blok;
        var li = el("li", "bjaelke-punkt");
        li.dataset.anker = "b" + r.index;
        if (b.slags !== "uddannelse") {
          li.className += " bjaelke-punkt-pause";
          li.innerHTML = '<span class="bjaelke-farve bjaelke-farve-pause" aria-hidden="true"></span>' +
            '<span class="bjaelke-punkt-tekst"><span class="bjaelke-navn">' + (b.slags === "pause" ? "Pause eller orlov" : "Forsinkelse") + '</span>' +
            '<span class="bjaelke-meta">' + periode(t.fra, t.antal) + " · uden SU · 0 klip" + '</span></span>';
          li.appendChild(knap("×", "bjaelke-fjern", function () { fjern(b); }, "Fjern " + (b.slags === "pause" ? "pausen" : "forsinkelsen")));
          ol.appendChild(li);
          return;
        }
        var u = r.u;
        var farveCls = r.ugyldig ? "bjaelke-farve-ugyldig" : b.stopEfter ? "bjaelke-stoppet" : "bjaelke-farve-" + r.farve;
        var meta;
        if (r.ugyldig) meta = "Tæller ikke med. En kandidat kræver en færdig bachelor først.";
        else if (b.stopEfter) meta = "Skiftet efter " + maaneder(b.stopEfter) + " · " + periode(t.fra, t.antal) + " · " + klip(b.stopEfter) + " brugt";
        else meta = klip(u.klip) + " · " + periode(t.fra, t.antal) + (b.brugt ? " · " + b.brugt + " brugt" : "");
        li.innerHTML = '<span class="bjaelke-farve ' + farveCls + (b.afventer ? " bjaelke-afventer" : "") + '" aria-hidden="true"></span>' +
          '<span class="bjaelke-punkt-tekst"><span class="bjaelke-navn">' + u.type + " i " + u.navn.toLowerCase() +
          (b.afventer ? ' <span class="badge badge-warning">Afventer</span>' : '') + '</span>' +
          '<span class="bjaelke-meta">' + meta + '</span></span>';
        var handlinger = el("span", "bjaelke-handlinger");
        if (b.stopEfter) {
          handlinger.appendChild(knap("Fortryd skiftet", "function-link", function () {
            var n = forloeb[r.index + 1];
            delete b.stopEfter;
            if (n && n.slags === "uddannelse" && !n.brugt) forloeb.splice(r.index + 1, 1);
            opdater();
          }));
        } else if (!r.ugyldig && (b.brugt || b.afventer)) {
          handlinger.appendChild(knap("Skift", "function-link", function () {
            erstatter = erstatter === b ? null : b;
            fokusEfter = erstatter ? "erstat-soeg" : null;
            opdater();
          }, "Skift " + u.type.toLowerCase() + " i " + u.navn.toLowerCase() + " til en anden uddannelse"));
        }
        if (!b.afventer && !b.brugt && !b.stopEfter) {
          handlinger.appendChild(knap("×", "bjaelke-fjern", function () { fjern(b); }, "Fjern " + u.type.toLowerCase() + " i " + u.navn.toLowerCase()));
        }
        li.appendChild(handlinger);
        ol.appendChild(li);
        if (erstatter === b) {
          var plads = $("erstat-plads");
          plads.appendChild(erstatPanel(r.index, b));
          plads.hidden = false;
        }
      })(res.blokke[i], tid[i]);
    }
  }

  // ---------- Søgning ----------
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
      else b.addEventListener("click", function () { if (vaelg) { vaelg(u); return; } tilfoej({ slags: "uddannelse", uddannelseId: u.id }, indsaetVed); });
      li.appendChild(b);
      ul.appendChild(li);
    });
  }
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
    panel.appendChild(knap("Annuller", "function-link", function () { erstatter = null; opdater(); }));
    var input = panel.querySelector("#erstat-soeg");
    function vaelg(u) {
      erstatter = null;
      if (gammel.brugt) { gammel.stopEfter = gammel.brugt; tilfoej({ slags: "uddannelse", uddannelseId: u.id }, i + 1); }
      else { gammel.uddannelseId = u.id; opdater(); }
    }
    function vis() {
      if (gammel.brugt) gammel.stopEfter = gammel.brugt;
      visResultater(ul, input.value, gammel.brugt ? i + 1 : i, gammel.uddannelseId, 8, vaelg);
      if (gammel.brugt) delete gammel.stopEfter;
    }
    input.addEventListener("input", vis);
    vis();
    return panel;
  }

  // ---------- Tilføj ----------
  var aabentPanel = null;  // "uddannelse" | "pause" | null
  function tegnTilfoej() {
    var c = $("tilfoej");
    c.innerHTML = "";
    c.appendChild(el("h3", "kc-zone-titel", "Tilføj til dit forløb"));
    var sidste = null;
    for (var j = forloeb.length - 1; j >= 0; j--) if (forloeb[j].slags === "uddannelse") { sidste = forloeb[j]; break; }
    var u = sidste ? katalog[sidste.uddannelseId] : null;
    var kandidat = (u && !sidste.stopEfter && R.erGrund(u)) ? (katalog["ka-" + u.id.split("-")[1]] || null) : null;

    var chips = el("div", "kc-chips");
    function chip(tekst, fn, panel) {
      var b = el("button", "kc-chip" + (panel && aabentPanel === panel ? " kc-chip-aaben" : ""), tekst);
      b.type = "button";
      if (panel) { b.setAttribute("aria-expanded", aabentPanel === panel ? "true" : "false"); b.setAttribute("aria-controls", "kc-panel"); }
      b.addEventListener("click", fn);
      chips.appendChild(b);
      return b;
    }
    if (kandidat) chip("+ Kandidat", function () { aabentPanel = aabentPanel === "kandidat" ? null : "kandidat"; tegnTilfoej(); if (aabentPanel) $("kc-panel").querySelector("button").focus(); }, "kandidat");
    chip(kandidat ? "+ Anden uddannelse" : "+ Uddannelse", function () { aabentPanel = aabentPanel === "uddannelse" ? null : "uddannelse"; fokusEfter = aabentPanel ? "tilfoej-soeg" : null; tegnTilfoej(); if (fokusEfter) { $(fokusEfter).focus(); fokusEfter = null; } }, "uddannelse");
    chip("+ Pause eller forsinkelse", function () { aabentPanel = aabentPanel === "pause" ? null : "pause"; tegnTilfoej(); if (aabentPanel) $("tilfoej-maaneder").focus(); }, "pause");
    c.appendChild(chips);

    if (aabentPanel === "kandidat" && !kandidat) aabentPanel = null;
    if (!aabentPanel) return;
    var panel = el("div", "kc-panel");
    panel.id = "kc-panel";
    if (aabentPanel === "kandidat") {
      panel.appendChild(el("p", "kc-panel-titel", "Vælg en kandidat"));
      var kl = R.kandidatValg(kandidat, function (k) { aabentPanel = null; tilfoej({ slags: "uddannelse", uddannelseId: k.id }, forloeb.length); });
      var kul = kl.querySelector("ul"); kul.hidden = false;
      panel.appendChild(kul);
    } else if (aabentPanel === "uddannelse") {
      var sg = el("div", "form-group mt-0");
      sg.innerHTML = '<label class="form-label" for="tilfoej-soeg">Søg efter en uddannelse</label>' +
        '<span class="form-hint">For eksempel "kandidat", "psykologi" eller "sygeplejerske"</span>' +
        '<input class="form-input" type="search" id="tilfoej-soeg" autocomplete="off">';
      panel.appendChild(sg);
      var ul = el("ul", "soeg-resultater");
      ul.setAttribute("aria-live", "polite");
      panel.appendChild(ul);
      var input = sg.querySelector("input");
      input.addEventListener("input", function () { visResultater(ul, input.value, forloeb.length, null, input.value ? 8 : 3); });
      visResultater(ul, "", forloeb.length, null, 3);
    } else {
      var pg = el("div", "form-group mt-0");
      pg.innerHTML = '<label class="form-label" for="tilfoej-maaneder">Hvor længe?</label>' +
        '<span class="form-hint">En pause eller en forsinkelse bruger ingen klip, men gør forløbet længere.</span>';
      var sel = el("select", "form-select");
      sel.id = "tilfoej-maaneder";
      for (var m = 1; m <= 12; m++) sel.appendChild(new Option(maaneder(m), m, m === 6, m === 6));
      pg.appendChild(sel);
      var knapper = el("div", "forloeb-knapper");
      var pk = el("button", "button button-primary", "Tilføj pause eller orlov"); pk.type = "button";
      pk.addEventListener("click", function () { aabentPanel = null; tilfoej({ slags: "pause", maaneder: Number(sel.value) }, forloeb.length); });
      var fk = el("button", "button button-secondary", "Tilføj forsinkelse"); fk.type = "button";
      fk.addEventListener("click", function () { aabentPanel = null; tilfoej({ slags: "forsinkelse", maaneder: Number(sel.value) }, forloeb.length); });
      knapper.appendChild(pk); knapper.appendChild(fk);
      pg.appendChild(knapper);
      panel.appendChild(pg);
    }
    c.appendChild(panel);
  }

  // ---------- Handlinger ----------
  function tilfoej(blok, ved) {
    forloeb.splice(ved, 0, nyKlods(blok));
    fokusEfter = "kc-kort";
    opdater();
    $("kc-kort").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function fjern(b) {
    forloeb.splice(forloeb.indexOf(b), 1);
    if (erstatter === b) erstatter = null;
    fokusEfter = "kc-kort";
    opdater();
  }

  // Forklaring på de 58 klip (knappen over bjælken)
  var rk = $("ramme-knap"), rf = $("ramme-forklaring");
  rk.addEventListener("click", function () {
    rf.hidden = !rf.hidden;
    rk.setAttribute("aria-expanded", rf.hidden ? "false" : "true");
  });

  function opdater() {
    var res = R.beregn(forloeb, katalog, RAMME, FARVER);
    tegnStatus(res);
    tegnMuligheder(res);
    tegnKort(res);
    tegnListe(res);
    tegnTilfoej();
    if (fokusEfter) {
      var f = $(fokusEfter);
      if (f) { if (!f.hasAttribute("tabindex")) f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: true }); }
      fokusEfter = null;
    }
  }

  tegnOejebliksbillede();
  opdater();
})();

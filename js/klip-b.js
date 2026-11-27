// Klipberegner, version B: alle klip i én lodret bjælke (0-58) med forløbet som liste ved siden af.
// Inspireret af solution sketch fra ideworkshoppen 23. nov. (klip-planlæggeren) og "klipbjælken".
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

  // ---------- Bjælken ----------
  function tegnBjaelke(res) {
    var bj = $("bjaelke");
    bj.innerHTML = "";
    var overskud = res.mangler;
    var total = RAMME + overskud;
    bj.style.setProperty("--enheder", total);
    bj.style.setProperty("--ramme", RAMME);
    // Stak nedefra: første uddannelse nederst
    var stak = el("div", "bjaelke-stak");
    var beskrivelse = [];
    res.blokke.forEach(function (r) {
      var b = r.blok;
      if (b.slags !== "uddannelse") {
        var pd = el("div", "bjaelke-pause");
        pd.dataset.anker = "b" + r.index;
        stak.appendChild(pd);
        return;
      }
      if (r.ugyldig) return;
      var brugtNu = b.stopEfter ? 0 : Math.min(b.brugt || 0, r.bruger);
      var farve = b.stopEfter ? "stoppet" : "farve-" + r.farve;
      // Brugte og kommende klip på samme uddannelse samles i én blok med fælles kant
      var gruppe = el("div", "bjaelke-gruppe" + (b.stopEfter ? "" : " bjaelke-gruppe-" + r.farve));
      gruppe.dataset.anker = "b" + r.index;
      stak.appendChild(gruppe);
      if (brugtNu) {
        var sb = el("div", "bjaelke-del bjaelke-" + farve + " bjaelke-brugt");
        sb.style.setProperty("--n", brugtNu);
        if (brugtNu >= 3 && r.bruger > brugtNu) sb.appendChild(el("span", "bjaelke-tal bjaelke-tal-brugt", brugtNu + " brugt"));
        gruppe.appendChild(sb);
      }
      var rest = r.bruger - brugtNu;
      if (rest > 0) {
        var d = el("div", "bjaelke-del bjaelke-" + farve + (brugtNu ? " bjaelke-planlagt" : "") + (b.afventer ? " bjaelke-afventer" : ""));
        d.style.setProperty("--n", rest);
        if (r.bruger >= 3) d.appendChild(el("span", "bjaelke-tal", String(r.bruger)));
        gruppe.appendChild(d);
      } else if (brugtNu && brugtNu >= 3) {
        sb.appendChild(el("span", "bjaelke-tal", String(brugtNu)));
      }
      if (r.mangler > 0) {
        var m = el("div", "bjaelke-del bjaelke-mangler bjaelke-" + farve);
        m.style.setProperty("--n", r.mangler);
        m.dataset.anker = "rest";
        m.appendChild(el("span", "bjaelke-tal", "+" + r.mangler));
        stak.appendChild(m);
      }
      beskrivelse.push(r.u.type + " i " + r.u.navn.toLowerCase() + ": " + klip(r.bruger) + (b.stopEfter ? " brugt" : "") + (r.mangler ? ", " + r.mangler + " ikke dækket" : ""));
    });
    // Usynlig plads for de klip, der er tilbage (forankrer "Klip tilbage" i listen)
    if (res.tilbage) {
      var tb = el("div", "bjaelke-del bjaelke-tilbage");
      tb.style.setProperty("--n", res.tilbage);
      tb.dataset.anker = "rest";
      stak.appendChild(tb);
    }
    bj.appendChild(stak);
    // Markering ved 58 og skala
    var linje = el("div", "bjaelke-rammelinje");
    bj.appendChild(linje);
    [0, 29].forEach(function (t) {
      var s = el("span", "bjaelke-skala", String(t));
      s.style.setProperty("--t", t);
      bj.appendChild(s);
    });
    if (res.tilbage) beskrivelse.push(klip(res.tilbage) + " tilbage");
    bj.setAttribute("aria-label", "Klipbjælke med " + RAMME + " klip. " + beskrivelse.join(". ") + ".");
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
    var top = el("li", "bjaelke-punkt bjaelke-punkt-rest");
    top.innerHTML = '<span class="bjaelke-farve ' + (res.mangler ? "bjaelke-mangler bjaelke-farve-mangler" : "bjaelke-tom") + '" aria-hidden="true"></span>' +
      '<span class="bjaelke-punkt-tekst"><span class="bjaelke-navn">' + (res.mangler ? "Ikke dækket af dine klip" : "Klip tilbage") + '</span>' +
      '<span class="bjaelke-meta">' + (res.mangler ? klip(res.mangler) + " mangler" : klip(res.tilbage)) + '</span></span>';
    top.dataset.anker = "rest";
    ol.appendChild(top);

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
  function tegnTilfoej() {
    var c = $("tilfoej");
    c.innerHTML = "";
    c.appendChild(el("h3", "bjaelke-tilfoej-titel", "Tilføj til dit forløb"));
    var sidste = null;
    for (var j = forloeb.length - 1; j >= 0; j--) if (forloeb[j].slags === "uddannelse") { sidste = forloeb[j]; break; }
    var u = sidste ? katalog[sidste.uddannelseId] : null;
    var kandidat = (u && !sidste.stopEfter && R.erGrund(u)) ? (katalog["ka-" + u.id.split("-")[1]] || null) : null;
    if (kandidat) {
      var k = el("button", "button button-primary");
      k.type = "button";
      k.textContent = "Tilføj kandidat i " + kandidat.navn.toLowerCase() + " (" + kandidat.klip + " klip)";
      k.addEventListener("click", function () { tilfoej({ slags: "uddannelse", uddannelseId: kandidat.id }, forloeb.length); });
      c.appendChild(k);
    }
    var sg = el("div", "form-group");
    sg.innerHTML = '<label class="form-label" for="tilfoej-soeg">' + (kandidat ? "Eller søg efter en anden uddannelse" : "Søg efter en uddannelse") + '</label>' +
      '<span class="form-hint">For eksempel "kandidat", "psykologi" eller "sygeplejerske"</span>' +
      '<input class="form-input" type="search" id="tilfoej-soeg" autocomplete="off">';
    c.appendChild(sg);
    var ul = el("ul", "soeg-resultater");
    ul.setAttribute("aria-live", "polite");
    c.appendChild(ul);
    var input = sg.querySelector("input");
    input.addEventListener("input", function () { visResultater(ul, input.value, forloeb.length, null, input.value ? 8 : 3); });
    visResultater(ul, "", forloeb.length, null, 3);

    var pg = el("div", "form-group");
    pg.innerHTML = '<label class="form-label" for="tilfoej-maaneder">Pauser</label>' +
      '<span class="form-hint">En pause eller en forsinkelse bruger ingen klip, men gør forløbet længere.</span>';
    var sel = el("select", "form-select");
    sel.id = "tilfoej-maaneder";
    for (var m = 1; m <= 12; m++) sel.appendChild(new Option(maaneder(m), m, m === 6, m === 6));
    pg.appendChild(sel);
    var knapper = el("div", "forloeb-knapper");
    var pk = el("button", "button button-secondary", "Tilføj pause eller orlov"); pk.type = "button";
    pk.addEventListener("click", function () { tilfoej({ slags: "pause", maaneder: Number(sel.value) }, forloeb.length); });
    var fk = el("button", "button button-secondary", "Tilføj forsinkelse"); fk.type = "button";
    fk.addEventListener("click", function () { tilfoej({ slags: "forsinkelse", maaneder: Number(sel.value) }, forloeb.length); });
    knapper.appendChild(pk); knapper.appendChild(fk);
    pg.appendChild(knapper);
    c.appendChild(pg);
  }

  // ---------- Handlinger ----------
  function tilfoej(blok, ved) {
    forloeb.splice(ved, 0, nyKlods(blok));
    fokusEfter = "forloeb-status";
    opdater();
    $("bjaelke").scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function fjern(b) {
    forloeb.splice(forloeb.indexOf(b), 1);
    if (erstatter === b) erstatter = null;
    fokusEfter = "forloeb-status";
    opdater();
  }

  // Forklaring på de 58 klip (knappen over bjælken)
  var rk = $("ramme-knap"), rf = $("ramme-forklaring");
  rk.addEventListener("click", function () {
    rf.hidden = !rf.hidden;
    rk.setAttribute("aria-expanded", rf.hidden ? "false" : "true");
  });

  // ---------- Hver forklaring ud for sin blok ----------
  // Punkterne i listen placeres i højde med deres del af bjælken og forbindes med en streg.
  function placerForklaringer() {
    var layout = document.querySelector(".bjaelke-layout"), ol = $("bjaelke-liste"), bj = $("bjaelke");
    if (!layout || !ol) return;
    var items = Array.prototype.slice.call(ol.children);
    ol.classList.add("bjaelke-liste-placeret");
    var olR = ol.getBoundingClientRect(), bjR = bj.getBoundingClientRect(), lR = layout.getBoundingClientRect();
    var GAB = 6, pos = [];
    items.forEach(function (li) {
      var dele = bj.querySelectorAll('[data-anker="' + li.dataset.anker + '"]'), mid = null;
      if (dele.length) {
        var top = Infinity, bund = -Infinity;
        Array.prototype.forEach.call(dele, function (d) { var r = d.getBoundingClientRect(); top = Math.min(top, r.top); bund = Math.max(bund, r.bottom); });
        mid = (top + bund) / 2 - olR.top;
      }
      pos.push({ li: li, h: li.offsetHeight, mid: mid });
    });
    // Ønsket placering: punktets første linje ud for midten af blokken
    var NAVN = 12;
    pos.forEach(function (p, i) { p.top = p.mid === null ? (i ? pos[i - 1].top + pos[i - 1].h + GAB : 0) : p.mid - NAVN; });
    // Ingen overlap (fremad), hold inden for bjælkens højde (bagud), og fremad igen
    var maks = bjR.bottom - olR.top;
    pos.forEach(function (p, i) { p.top = Math.max(p.top, i ? pos[i - 1].top + pos[i - 1].h + GAB : 0); });
    for (var i = pos.length - 1; i >= 0; i--) {
      var graense = i === pos.length - 1 ? maks : pos[i + 1].top - GAB;
      if (pos[i].top + pos[i].h > graense) pos[i].top = graense - pos[i].h;
    }
    pos.forEach(function (p, i) { p.top = Math.max(p.top, i ? pos[i - 1].top + pos[i - 1].h + GAB : 0); });
    var hoejde = 0;
    pos.forEach(function (p) { p.li.style.top = p.top + "px"; hoejde = Math.max(hoejde, p.top + p.h); });
    ol.style.height = hoejde + "px";
    // Streger fra blok til punkt
    var svg = layout.querySelector(".bjaelke-streger");
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "bjaelke-streger");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      layout.appendChild(svg);
    }
    olR = ol.getBoundingClientRect(); lR = layout.getBoundingClientRect(); bjR = bj.getBoundingClientRect();
    svg.setAttribute("width", lR.width); svg.setAttribute("height", lR.height);
    var x1 = bjR.right - lR.left + 3, x2 = olR.left - lR.left - 4, xm = x1 + (x2 - x1) / 2, d = "";
    pos.forEach(function (p) {
      if (p.mid === null) return;
      var y1 = olR.top - lR.top + p.mid, y2 = olR.top - lR.top + p.top + NAVN;
      d += "M" + x1 + " " + y1 + "H" + xm + "V" + y2 + "H" + x2;
    });
    svg.innerHTML = '<path d="' + d + '" fill="none" stroke="#3F4A54" stroke-width="1"/>';
  }
  var placerVent;
  window.addEventListener("resize", function () { clearTimeout(placerVent); placerVent = setTimeout(placerForklaringer, 80); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placerForklaringer);

  function opdater() {
    var res = R.beregn(forloeb, katalog, RAMME, FARVER);
    tegnStatus(res);
    tegnMuligheder(res);
    tegnBjaelke(res);
    tegnListe(res);
    tegnTilfoej();
    placerForklaringer();
    if (fokusEfter) {
      var f = $(fokusEfter);
      if (f) { if (fokusEfter === "forloeb-status") f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: true }); }
      fokusEfter = null;
    }
  }

  tegnOejebliksbillede();
  opdater();
})();

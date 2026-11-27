// Klipberegner: regner Frejas forløb igennem og tegner klippekortet.
// Regler (su.dk, læst 27. nov. 2026):
// - Rammen er 58 klip. Hver måned med SU bruger ét klip.
// - En uddannelse giver højst det antal klip, den er normeret til.
// - Brugte klip kommer ikke igen, heller ikke ved studieskift.
// - Pause uden SU bruger ingen klip. Forsinkelse ud over normeret tid giver måneder uden SU.
(function () {
  var RAMME = window.PROTOTYPE_DATA.klip.samlet;
  var IKON = "assets/fds/img/all-svg-icons.svg#";
  var FARVER = 4; // antal farver til uddannelser, se scss/_egne-komponenter.scss
  // Antal semestre pr. uddannelsestype (bruges kun til at tegne klippekortet).
  var SEMESTRE = { "Bachelor": 6, "Kandidat": 4, "Professionsbachelor": 7 };

  var katalog = {};
  window.UDDANNELSER.forEach(function (u) { katalog[u.id] = u; });

  // Forløbet startes fra Frejas data. Kopi, så data-filen ikke ændres.
  var forloeb = window.PROTOTYPE_DATA.klip.forloeb.map(function (b) { return Object.assign({}, b); });

  var erstatter = null; // uddannelsen, man lige har valgt at stoppe på, og som skal erstattes

  function erGrunduddannelse(u) { return u.type === "Bachelor" || u.type === "Professionsbachelor"; }
  // En kandidat kræver en færdig bachelor tidligere i forløbet.
  function bachelorFoer(index) {
    for (var j = 0; j < index && j < forloeb.length; j++) {
      var b = forloeb[j];
      if (b.slags === "uddannelse" && !b.stopEfter && erGrunduddannelse(katalog[b.uddannelseId])) return true;
    }
    return false;
  }

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function ikon(navn) { return '<svg class="icon-svg" aria-hidden="true" focusable="false"><use href="' + IKON + navn + '"></use></svg>'; }
  function maaneder(n) { return n + (n === 1 ? " måned" : " måneder"); }
  function klip(n) { return n + " klip"; }

  // ---------- Beregning ----------
  function beregn() {
    var brugt = 0, mangler = 0, udenSU = 0, farveNr = 0, mangelUddannelser = [];
    var blokke = forloeb.map(function (b, i) {
      var r = { blok: b, index: i };
      if (b.slags === "uddannelse") {
        var u = katalog[b.uddannelseId];
        var behov = b.stopEfter ? b.stopEfter : u.klip;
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
        if (r.mangler > 0) mangelUddannelser.push(u);
      } else if (b.slags === "forsinkelse") {
        udenSU += b.maaneder;
      }
      return r;
    });
    return { blokke: blokke, brugt: brugt, mangler: mangler, tilbage: Math.max(0, RAMME - brugt), udenSU: udenSU, mangelUddannelser: mangelUddannelser };
  }

  // ---------- Overblik ----------
  function tegnOverblik(res) {
    if (res.mangler > 0) {
      $("klip-status").textContent = "mangler du " + klip(res.mangler);
      $("klip-status-tekst").textContent = "Forløbet kræver " + (res.brugt + res.mangler) + " klip, og du har " + RAMME + ". Se dine muligheder nedenfor.";
    } else {
      $("klip-status").textContent = "har du " + klip(res.tilbage) + " tilbage";
      $("klip-status-tekst").textContent = "Du bruger " + res.brugt + " af dine " + RAMME + " klip.";
    }

    var kort = $("klippekort");
    kort.innerHTML = "";
    var forklaring = {};
    var talt = 0; // klip talt indtil nu i hele forløbet

    function raekke(label, indhold, sum, ekstraCls) {
      var r = el("div", "klip-raekke" + (ekstraCls ? " " + ekstraCls : ""));
      r.appendChild(el("span", "klip-aar", label));
      r.appendChild(indhold);
      r.appendChild(el("span", "klip-sum", sum));
      kort.appendChild(r);
    }
    function sumTekst() { return talt > RAMME ? "+" + (talt - RAMME) : String(talt); }

    var top = el("div", "klip-raekke klip-kolonner");
    top.appendChild(el("span", "klip-aar", "Semester"));
    top.appendChild(el("span", "", ""));
    top.appendChild(el("span", "klip-sum", "I alt"));
    kort.appendChild(top);

    res.blokke.forEach(function (r) {
      var b = r.blok;
      if (b.slags === "pause" || b.slags === "forsinkelse") {
        var tekst = el("span", "klip-tom-tekst", maaneder(b.maaneder) + " uden SU · 0 klip");
        raekke(b.slags === "pause" ? "Pause" : "Ekstra", tekst, sumTekst(), "klip-raekke-pause");
        return;
      }
      if (r.ugyldig) return;

      var cls = "klip klip-farve-" + r.farve;
      if (b.afventer) cls += " klip-afventer";
      var brugtNu = b.stopEfter ? 0 : Math.min(b.brugt || 0, r.behov);
      var brugtCls = "klip klip-farve-" + r.farve;
      if (brugtNu) cls += " klip-planlagt";

      kort.appendChild(el("p", "klip-gruppe", r.u.type + " i " + r.u.navn.toLowerCase() +
        (b.stopEfter ? ", stopper efter " + maaneder(b.stopEfter) : "") + (b.afventer ? " (afventer)" : "")));

      // Fordel uddannelsens klip på semestre, for eksempel 34 = 6+6+6+6+5+5.
      var sem = SEMESTRE[r.u.type] || 6;
      var base = Math.floor(r.u.klip / sem), rest = r.u.klip % sem;
      var k = 0;
      for (var si = 0; si < sem && k < r.behov; si++) {
        var antal = Math.min(base + (si < rest ? 1 : 0), r.behov - k);
        var felt = el("div", "klip-felter");
        for (var x = 0; x < antal; x++, k++, talt++) {
          var c = talt >= RAMME ? "klip klip-mangler" : b.stopEfter ? "klip klip-stoppet" : (k < brugtNu ? brugtCls : cls);
          felt.appendChild(el("span", c));
        }
        raekke((si + 1) + ".", felt, sumTekst());
      }

      if (brugtNu) forklaring["brugt" + r.index] = { cls: brugtCls, tekst: "Brugt indtil nu på " + r.u.navn.toLowerCase() };
      var noegle = b.stopEfter ? "stoppet" : ("u" + r.index);
      forklaring[noegle] = b.stopEfter
        ? { cls: "klip klip-stoppet", tekst: "Brugt klip" }
        : { cls: cls, tekst: (brugtNu ? "Resten af " : "") + r.u.type.toLowerCase().replace(/^./, function (c) { return brugtNu ? c : c.toUpperCase(); }) + " i " + r.u.navn.toLowerCase() + (b.afventer ? " (afventer)" : "") };
    });

    if (res.tilbage) {
      kort.appendChild(el("p", "klip-gruppe", "Klip tilbage"));
      for (var t0 = 0; t0 < res.tilbage; t0 += 6) {
        var f2 = el("div", "klip-felter");
        for (var y = t0; y < Math.min(t0 + 6, res.tilbage); y++) { f2.appendChild(el("span", "klip klip-tilbage")); talt++; }
        raekke("", f2, String(talt));
      }
    }

    kort.setAttribute("aria-label", "Klippekort: " + res.brugt + " af " + RAMME + " klip brugt" +
      (res.mangler ? ", " + res.mangler + " klip mangler" : ", " + res.tilbage + " klip tilbage"));

    var liste = $("klip-forklaring");
    liste.innerHTML = "";
    Object.keys(forklaring).forEach(function (n) {
      var li = el("li"); li.appendChild(el("span", forklaring[n].cls)); li.appendChild(document.createTextNode(forklaring[n].tekst)); liste.appendChild(li);
    });
    if (res.tilbage) { var t = el("li"); t.appendChild(el("span", "klip klip-tilbage")); t.appendChild(document.createTextNode("Klip tilbage")); liste.appendChild(t); }
    if (res.mangler) { var m = el("li"); m.appendChild(el("span", "klip klip-mangler")); m.appendChild(document.createTextNode("Mangler")); liste.appendChild(m); }
  }

  // ---------- Muligheder ----------
  function tegnMuligheder(res) {
    var boks = $("muligheder");
    if (!res.mangler && !res.udenSU) { boks.hidden = true; return; }
    boks.hidden = false;
    var dele = [];
    if (res.mangler) {
      $("muligheder-overskrift").textContent = "Du mangler " + klip(res.mangler) + ". Det kan du gøre";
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

  // ---------- Klodser ----------
  function tegnForloeb(res) {
    var ol = $("forloeb");
    ol.innerHTML = "";
    res.blokke.forEach(function (r, i) {
      var b = r.blok;
      var li = el("li", "klods klods-" + b.slags);
      var hoved = el("div", "klods-hoved");
      var titel = el("div", "klods-titel");
      var meta = el("p", "klods-meta");
      var tal = el("p", "klods-tal");

      if (b.slags === "uddannelse") {
        li.classList.add(b.stopEfter ? "klods-stoppet" : "klods-farve-" + r.farve);
        titel.innerHTML = '<span class="klods-type">Uddannelse ' + r.nr + ' · ' + r.u.type + (b.afventer ? ' <span class="badge badge-warning">Afventer</span>' : '') + '</span><h3 class="klods-navn">' + r.u.navn + '</h3>';
        meta.textContent = b.stopEfter
          ? "Du stopper efter " + maaneder(b.stopEfter) + ". De " + b.stopEfter + " brugte klip kommer ikke igen."
          : b.brugt
            ? "Du har brugt " + b.brugt + " af " + r.u.klip + " klip. Der er " + (r.u.klip - b.brugt) + " tilbage på uddannelsen."
            : "Normeret til " + r.u.aar + (b.afventer ? ". Din ansøgning er under behandling." : ".");
        tal.innerHTML = '<span class="klods-tal-stort">' + r.behov + '</span> klip' +
          (r.mangler ? '<span class="klods-mangler">' + r.mangler + ' mangler</span>' : '');
        if (r.ugyldig) {
          li.classList.add("klods-ugyldig");
          meta.textContent = "En kandidat kræver en færdig bachelor. Sæt en bachelor før kandidaten, så tæller den med.";
          tal.innerHTML = '<span class="klods-tal-stort">' + r.behov + '</span> klip<span class="klods-mangler">tæller ikke med</span>';
        }
      } else if (b.slags === "pause") {
        titel.innerHTML = '<span class="klods-type">Pause eller orlov</span><h3 class="klods-navn">' + maaneder(b.maaneder) + ' uden SU</h3>';
        meta.textContent = "Bruger ingen klip. Forløbet bliver " + maaneder(b.maaneder) + " længere.";
        tal.innerHTML = '<span class="klods-tal-stort">0</span> klip';
      } else {
        var forrige = forrigeUddannelse(i);
        titel.innerHTML = '<span class="klods-type">Forsinkelse' + (forrige ? ' på ' + forrige.navn.toLowerCase() : '') + '</span><h3 class="klods-navn">' + maaneder(b.maaneder) + ' ekstra</h3>';
        meta.textContent = "Du får højst SU i den normerede tid, så de ekstra måneder er uden SU.";
        tal.innerHTML = '<span class="klods-tal-stort">0</span> klip';
      }

      hoved.appendChild(titel);
      hoved.appendChild(tal);
      li.appendChild(hoved);
      li.appendChild(meta);

      // Handlinger
      var handl = el("div", "klods-handlinger");
      if (b.slags === "uddannelse") {
        if (b.stopEfter) {
          handl.appendChild(knap("Gennemfør hele uddannelsen", "undo", function () { delete b.stopEfter; if (erstatter === b) erstatter = null; opdater(); }));
        } else {
          if (b.brugt) {
            (function (blok) {
              handl.appendChild(knap("Skift nu, efter " + maaneder(blok.brugt), "sync", function () { blok.stopEfter = blok.brugt; erstatter = blok; opdater(); fokusErstat(); }));
            })(b);
          }
          var stopId = "stop-" + i;
          var wrap = el("div", "klods-stop");
          wrap.innerHTML = '<label class="form-label" for="' + stopId + '">' + (b.brugt ? "Eller stop senere, efter" : "Skifter du undervejs? Stop efter") + '</label>';
          var sel = el("select", "form-select");
          sel.id = stopId;
          sel.appendChild(new Option("Vælg antal måneder", ""));
          for (var m = Math.max(1, (b.brugt || 0) + 1); m < r.u.klip; m++) sel.appendChild(new Option(maaneder(m), m));
          sel.addEventListener("change", function () { if (sel.value) { b.stopEfter = Number(sel.value); erstatter = b; opdater(); fokusErstat(); } });
          wrap.appendChild(sel);
          handl.appendChild(wrap);
        }
      }
      if (!b.afventer && !b.brugt) {
        handl.appendChild(knap("Fjern", "delete", function () { forloeb.splice(i, 1); opdater(); }));
      }
      li.appendChild(handl);
      if (b === erstatter) li.appendChild(erstatPanel(i));
      ol.appendChild(li);
    });
    ol.appendChild(forslagKlods());
  }

  // Tom klods sidst i forløbet, som viser, at man kan tage flere uddannelser efter hinanden.
  function forslagKlods() {
    var sidste = null;
    for (var j = forloeb.length - 1; j >= 0; j--) if (forloeb[j].slags === "uddannelse") { sidste = forloeb[j]; break; }
    var u = sidste ? katalog[sidste.uddannelseId] : null;
    var li = el("li", "klods klods-forslag");
    li.appendChild(el("p", "klods-type", "Næste uddannelse"));
    li.appendChild(el("h3", "klods-navn", "Hvad vil du læse bagefter?"));
    li.appendChild(el("p", "klods-meta", "Du kan tage flere uddannelser efter hinanden, for eksempel en kandidat efter din bachelor. Se, om dine klip rækker til det hele."));
    var handl = el("div", "klods-forslag-knapper");
    var kandidat = (u && !sidste.stopEfter && (u.type === "Bachelor" || u.type === "Professionsbachelor"))
      ? (katalog["ka-" + u.id.split("-")[1]] || null) : null;
    if (kandidat) {
      var k = el("button", "button button-primary");
      k.type = "button";
      k.innerHTML = ikon("plus") + "Tilføj kandidat i " + kandidat.navn.toLowerCase() + " (" + kandidat.klip + " klip)";
      k.addEventListener("click", function () { forloeb.push({ slags: "uddannelse", uddannelseId: kandidat.id }); opdater(); });
      handl.appendChild(k);
    }
    var anden = el("button", "button " + (kandidat ? "button-secondary" : "button-primary"));
    anden.type = "button";
    anden.innerHTML = ikon("search") + (kandidat ? "Vælg en anden uddannelse" : "Find en uddannelse");
    anden.addEventListener("click", function () {
      if (aabentPanel !== "uddannelse") visPanel("uddannelse");
      $("soeg-uddannelse").value = (u && (u.type === "Bachelor" || u.type === "Professionsbachelor") && !sidste.stopEfter) ? "Kandidat" : "";
      soeg();
      $("panel-uddannelse").scrollIntoView({ behavior: "smooth", block: "center" });
      $("soeg-uddannelse").focus();
    });
    handl.appendChild(anden);
    li.appendChild(handl);
    return li;
  }

  function forrigeUddannelse(i) {
    for (var j = i - 1; j >= 0; j--) if (forloeb[j].slags === "uddannelse") return katalog[forloeb[j].uddannelseId];
    return null;
  }

  function knap(tekst, ikonNavn, fn) {
    var b = el("button", "function-link");
    b.type = "button";
    b.innerHTML = ikon(ikonNavn === "undo" ? "refresh" : ikonNavn) + tekst;
    b.addEventListener("click", fn);
    return b;
  }

  // ---------- Tilføj ----------
  var aabentPanel = null;
  function visPanel(navn) {
    ["uddannelse", "pause", "forsinkelse"].forEach(function (p) {
      var vis = p === navn && aabentPanel !== navn;
      $("panel-" + p).hidden = !vis;
      document.querySelector('[data-tilfoej="' + p + '"]').setAttribute("aria-expanded", vis ? "true" : "false");
    });
    aabentPanel = aabentPanel === navn ? null : navn;
    if (aabentPanel === "uddannelse") { $("soeg-uddannelse").value = ""; soeg(); $("soeg-uddannelse").focus(); }
  }

  // Viser søgeresultater. indsaetVed = pladsen i forløbet, hvor uddannelsen sættes ind.
  function visResultater(ul, q, indsaetVed, valgt, undtag) {
    q = q.trim().toLowerCase();
    ul.innerHTML = "";
    var kanKandidat = bachelorFoer(indsaetVed);
    var hits = window.UDDANNELSER.filter(function (u) {
      return u.id !== undtag && (!q || (u.type + " " + u.navn).toLowerCase().indexOf(q) > -1);
    });
    // Uden en færdig bachelor vises bacheloruddannelser først.
    if (!kanKandidat) hits.sort(function (a, b) { return (a.type === "Kandidat") - (b.type === "Kandidat"); });
    hits = hits.slice(0, 8);
    if (!hits.length) { ul.appendChild(el("li", "soeg-tom", "Ingen uddannelser matcher din søgning.")); return; }
    hits.forEach(function (u) {
      var li = el("li");
      var b = el("button", "soeg-resultat");
      b.type = "button";
      var spaerret = u.type === "Kandidat" && !kanKandidat;
      b.innerHTML = '<span><span class="soeg-type">' + u.type + '</span><span class="soeg-navn">' + u.navn + '</span>' +
        (spaerret ? '<span class="soeg-kraever">Kræver en færdig bachelor først</span>' : '') +
        '</span><span class="soeg-klip">' + u.klip + ' klip</span>';
      if (spaerret) { b.disabled = true; b.setAttribute("aria-disabled", "true"); }
      else b.addEventListener("click", function () {
        forloeb.splice(indsaetVed, 0, { slags: "uddannelse", uddannelseId: u.id });
        valgt();
        opdater();
      });
      li.appendChild(b);
      ul.appendChild(li);
    });
  }

  function soeg() {
    visResultater($("soeg-resultater"), $("soeg-uddannelse").value, forloeb.length, function () { visPanel("uddannelse"); });
  }

  // Panel i den stoppede uddannelse: hvad skifter man til?
  function erstatPanel(i) {
    var panel = el("div", "erstat-panel");
    panel.innerHTML =
      '<h4 class="erstat-titel">Hvad skifter du til?</h4>' +
      '<p class="form-hint mt-0">Den nye uddannelse kommer lige efter. En kandidat kræver stadig en færdig bachelor.</p>' +
      '<div class="form-group mt-3"><label class="form-label" for="erstat-soeg">Søg efter en uddannelse</label>' +
      '<input class="form-input" type="search" id="erstat-soeg" autocomplete="off"></div>';
    var ul = el("ul", "soeg-resultater");
    ul.setAttribute("aria-live", "polite");
    panel.appendChild(ul);
    var luk = knap("Jeg ved det ikke endnu", "close", function () { erstatter = null; opdater(); });
    panel.appendChild(luk);
    var input = panel.querySelector("#erstat-soeg");
    function vis() { visResultater(ul, input.value, i + 1, function () { erstatter = null; }, forloeb[i].uddannelseId); }
    input.addEventListener("input", vis);
    vis();
    return panel;
  }

  function fokusErstat() {
    var f = $("erstat-soeg");
    if (f) { f.closest(".klods").scrollIntoView({ behavior: "smooth", block: "start" }); f.focus({ preventScroll: true }); }
  }

  function fyldMaaneder(id, max, standard) {
    var s = $(id);
    for (var m = 1; m <= max; m++) s.appendChild(new Option(maaneder(m), m, m === standard, m === standard));
  }

  // ---------- Start ----------
  function opdater() {
    var res = beregn();
    tegnOverblik(res);
    tegnMuligheder(res);
    tegnForloeb(res);
  }

  document.querySelectorAll("[data-tilfoej]").forEach(function (b) {
    b.addEventListener("click", function () { visPanel(b.getAttribute("data-tilfoej")); });
  });
  document.querySelectorAll("[data-bekraeft]").forEach(function (b) {
    b.addEventListener("click", function () {
      var slags = b.getAttribute("data-bekraeft");
      forloeb.push({ slags: slags, maaneder: Number($(slags + "-maaneder").value) });
      visPanel(slags);
      opdater();
    });
  });
  $("soeg-uddannelse").addEventListener("input", soeg);
  fyldMaaneder("pause-maaneder", 12, 6);
  fyldMaaneder("forsinkelse-maaneder", 12, 6);

  opdater();
})();

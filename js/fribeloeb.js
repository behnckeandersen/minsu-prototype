// Fribeløb (HMW 3): "Hvordan kan vi løbende vise den studerende, hvor meget de kan tjene, før det går ud over deres SU?"
// Version 9. dec. 2026 (Rasmus): Skatteguidens SU-tracker (ring, "så meget mere må du tjene", timer, opgørelse, månedskalender)
// i klipværktøjets mørke kort. Konsekvensen står i en hvid boks under tallene, som hjælpen på klipsiden.
// Uden opsætning: minSU kender SU-månederne, og lønnen kommer fra eIndkomst. Regler og satser: js/fribeloeb-regler.js.
(function () {
  var d = window.PROTOTYPE_DATA, R = window.FribeloebRegler;
  var MDR = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];
  var MDR_K = ["jan.","feb.","mar.","apr.","maj","jun.","jul.","aug.","sep.","okt.","nov.","dec."];
  var BOGSTAV = ["J","F","M","A","M","J","J","A","S","O","N","D"];
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function kr(n) { return (n < 0 ? "−" : "") + Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " kr."; }
  function tal(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function stort(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function knap(tekst, cls, fn) { var b = el("button", cls, tekst); b.type = "button"; b.addEventListener("click", fn); return b; }
  var idag = (function () { var p = d.idag.split("-"); return { y: +p[0], m: +p[1] - 1, d: +p[2] }; })();
  var ind = d.indkomst, AAR = ind.aar;
  var timeloen = (d.job && d.job.timeloen) || 140;
  var SU_DK = {
    forMeget: "https://www.su.dk/su/naar-du-faar-su/saa-meget-maa-du-tjene/du-har-tjent-for-meget",
    fravalg: "https://www.su.dk/su/naar-du-faar-su/fravalg-af-su-i-en-periode"
  };

  // Måneder uden løn i eIndkomst endnu, som ikke er før i dag
  function fremtid() {
    var fra = Math.max(ind.maaneder.length, AAR === idag.y ? idag.m : 0);
    var r = []; for (var m = fra; m < 12; m++) r.push(m); return r;
  }
  // Fravalg skal ske senest den 15. i måneden før (su.dk, "Fravalg af SU i en periode"); ikke bagudrettet
  function kanFravaelges(m) {
    if (ind.suMaaneder.indexOf(m) < 0) return false;
    if (AAR > idag.y) return true;
    if (AAR < idag.y) return false;
    return m >= idag.m + (idag.d <= 15 ? 1 : 2);
  }
  function fravaelgMuligt() { var r = []; for (var m = 0; m < 12; m++) if (kanFravaelges(m) && aendr.fravalgt.indexOf(m) < 0) r.push(m); return r; }
  function gennemsnit() {
    var l = ind.maaneder.filter(function (x) { return x != null; }).slice(-3);
    return l.length ? Math.round(l.reduce(function (a, b) { return a + b; }, 0) / l.length / 100) * 100 : 0;
  }

  // ---------- Tilstand ----------
  var START = { forventet: {}, fravalgt: [] };
  var aendr = kopi(START);
  var hvis = null, kvittering = null, hjaelpAaben = false;
  function kopi(a) { return { forventet: Object.assign({}, a.forventet), fravalgt: a.fravalgt.slice() }; }
  function afproevet() { return Object.keys(aendr.forventet).length || aendr.fravalgt.length; }

  // ---------- Øjebliksbillede (fast) ----------
  function tegnSnap() {
    var a = R.beregn(d);
    $("fb-dato").textContent = "Status " + idag.d + ". " + MDR[idag.m] + " " + idag.y;
    $("fb-snap-titel").textContent = a.restNu >= 0 ? "Du kan tjene " + kr(a.restNu) + " mere i " + AAR : "Du har tjent " + kr(-a.restNu) + " mere end dit fribeløb i " + AAR;
    var t = null;
    if (a.periodiseret && a.foersteStud > 0 && a.foersteStud < 12) t = "Du starter på din uddannelse i " + MDR[a.foersteStud] + ". Derfor tæller kun din løn fra " + MDR[a.foersteStud] + " til december, og dit fribeløb gælder kun for de måneder.";
    else if (!ind.maaneder.length) t = "Vi har ikke fået nogen løn fra eIndkomst for " + AAR + " endnu. Du har hele dit fribeløb tilbage.";
    $("fb-snap-tekst").hidden = !t; if (t) $("fb-snap-tekst").textContent = t;
    var sidst = ind.maaneder.length ? MDR[ind.maaneder.length - 1] : null;
    $("fb-kilde").textContent = (sidst ? "Løn til og med " + sidst + " fra eIndkomst, efter AM-bidrag. " : "") + "Dine SU-måneder kommer fra minSU. Du skal ikke selv indtaste noget.";
  }

  // ---------- Ring og tal ----------
  function tegnTop(a, foer) {
    $("fb-navn").textContent = "Min indtjening " + AAR;
    var brugt = a.tjent + a.forventet, over = a.rest < 0;
    var andel = a.aarsfribeloeb ? brugt / a.aarsfribeloeb : 0;
    var r = 44, omk = 2 * Math.PI * r;
    var tj = Math.min(1, a.aarsfribeloeb ? a.tjent / a.aarsfribeloeb : 0), fv = Math.max(0, Math.min(1, andel) - tj);
    var bue = function (fra, del, cls) { return del > 0 ? '<circle class="' + cls + '" cx="50" cy="50" r="' + r + '" stroke-dasharray="' + (omk * del).toFixed(2) + ' ' + omk.toFixed(2) + '" stroke-dashoffset="' + (-omk * fra).toFixed(2) + '"/>' : ''; };
    $("fb-ring").innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle class="fb-ring-bund" cx="50" cy="50" r="' + r + '"/>' +
      (over ? bue(0, 1, "fb-ring-over") : bue(0, tj, "fb-ring-tjent") + bue(tj, fv, "fb-ring-forv")) + '</svg>' +
      '<div class="fb-ring-midt"><b>' + Math.round(andel * 100) + ' %</b><span>af dit fribeløb er brugt' + (a.forventet ? ' med det du afprøver' : '') + '</span></div>';
    $("fb-ring").setAttribute("aria-label", Math.round(andel * 100) + " % af dit fribeløb er brugt" + (a.forventet ? ", med den løn du afprøver" : "") + ".");

    var foerTxt = foer && foer.rest !== a.rest ? ' <em class="kf-foer">(før ' + (foer.rest < 0 ? kr(-foer.rest) + " over" : kr(foer.rest)) + ')</em>' : '';
    $("fb-rest-l").textContent = over ? "Så meget er du over dit fribeløb" : "Så meget mere må du tjene";
    $("fb-rest").innerHTML = kr(Math.abs(a.rest)) + foerTxt;
    $("fb-rest").classList.toggle("fb-over", over);
    $("fb-rest-f").textContent = over ? "" : "Før AM-bidrag: " + kr(a.rest / (1 - R.AM));
    $("fb-timer-blok").hidden = over;
    $("fb-timer").textContent = "ca. " + tal(Math.max(0, Math.floor(a.rest / (timeloen * (1 - R.AM))))) + " timer";
    $("fb-timer-f").textContent = "Ved " + tal(timeloen) + " kr. i timen før AM-bidrag";
  }
  (function () {
    var b = $("fb-timer-ret"), f = $("fb-timer-ret-felt"), inp = $("fb-timeloen");
    inp.value = timeloen;
    b.addEventListener("click", function () { var aaben = f.hidden; f.hidden = !aaben; b.setAttribute("aria-expanded", aaben ? "true" : "false"); if (aaben) inp.focus(); });
    inp.addEventListener("input", function () { var v = Math.round(+inp.value || 0); if (v > 0) { timeloen = v; tegnTop(R.beregn(d, aendr), kvittering ? R.beregn(d, kvittering.forrige) : null); } });
  })();

  // ---------- Konsekvensen (hvid boks) eller svaret (rolig boks) ----------
  function tegnHjaelp(a) {
    var s = a.satser, snit = gennemsnit(), mdr = fremtid(), t = null, svar = null;
    if (a.rest < 0) {
      t = "<strong>Med det du afprøver, ender du " + kr(-a.rest) + " over dit fribeløb.</strong> Så skal du betale ca. " + kr(a.tilbagebetal) + " af din SU tilbage.";
    } else if (!afproevet() && mdr.length && snit) {
      var p = R.beregn(d, { forventet: mdr.reduce(function (o, m) { o[m] = snit; return o; }, {}), fravalgt: [] });
      if (p.rest < 0) t = "<strong>Fortsætter du med ca. " + kr(snit) + " om måneden, ender du " + kr(-p.rest) + " over.</strong> Så skal du betale ca. " + kr(p.tilbagebetal) + " af din SU tilbage.";
      else svar = ["Du holder dig under dit fribeløb", "Fortsætter du med ca. " + kr(snit) + " om måneden, har du " + kr(p.rest) + " til overs, når året er omme."];
    } else if (afproevet()) {
      svar = ["Du holder dig under dit fribeløb", "Med det du afprøver, har du " + kr(a.rest) + " til overs, når året er omme."];
    } else if (mdr.length) {
      svar = ["Har du et job?", "Læg din forventede løn ind, så kan du se, om du holder dig under dit fribeløb."];
    }
    var h = $("fb-hjaelp"), sv = $("fb-svar");
    h.hidden = !t; sv.hidden = !svar;
    if (svar) sv.innerHTML = '<p class="kf-svar-tid-titel">' + svar[0] + '</p><p>' + svar[1] + '</p>';
    if (!t) return;
    var fra = s.mellemste - s.laveste, muligt = fravaelgMuligt();
    $("fb-hjaelp-indhold").innerHTML = '<p class="kf-hjaelp-tid">' + t + '</p>' +
      '<details class="kf-hjaelp-fold" id="fb-fold"' + (hjaelpAaben ? ' open' : '') + '><summary>Se hvad du kan gøre</summary><ul class="kf-hjaelp-liste">' +
      (muligt.length ? '<li><strong>Fravælg SU i en måned.</strong> Så stiger dit fribeløb med ' + kr(fra) + ' for den måned, men du får ikke SU i den måned. Du skal fravælge senest den 15. i måneden før. <a class="kf-mu-link" href="' + SU_DK.fravalg + '" target="_blank" rel="noopener">Læs mere<span class="sr-only"> om fravalg af SU på su.dk (åbner i et nyt vindue)</span></a></li>' : '') +
      '<li><strong>Tjen mindre resten af året.</strong> Du kan se i kalenderen, hvor meget du har tjent, og hvad der er tilbage.</li>' +
      '<li><strong>Betal tilbage, når året er gjort op.</strong> Du betaler forskellen tilbage, dog højst den SU, du har fået. Du får en rabat på ' + kr((s.mellemste - s.lavesteUngdom) / 2) + ', men der kan komme et tillæg på 7 %. <a class="kf-mu-link" href="' + SU_DK.forMeget + '" target="_blank" rel="noopener">Læs mere<span class="sr-only"> om at tjene for meget på su.dk (åbner i et nyt vindue)</span></a></li>' +
      '</ul></details>';
    var f = $("fb-fold"); f.addEventListener("toggle", function () { hjaelpAaben = f.open; });
  }

  // ---------- Månedskalenderen: tryk på en fremtidig SU-måned for at fravælge SU ----------
  function tegnMdr(a) {
    var ul = $("fb-mdr"); ul.innerHTML = "";
    a.maaneder.forEach(function (x) {
      var li = el("li", "fb-md" + (x.taeller ? "" : " fb-md-ude"));
      var statusTxt = x.status === "su" ? "SU" : x.status === "fravalgt" ? "SU fravalgt" : "ikke under uddannelse";
      var loenTxt = x.harLoen ? kr(x.egen) + " efter AM-bidrag" : x.forventet ? kr(x.forventet) + " afprøvet" : "ingen løn endnu";
      var label = stort(MDR[x.m]) + ": " + statusTxt + ", " + loenTxt + (x.taeller ? "" : ", tæller ikke med");
      var prik = '<span class="fb-md-navn" aria-hidden="true">' + BOGSTAV[x.m] + '</span><i class="fb-prik fb-prik-' + x.status + (x.forventet ? " fb-prik-afproevet" : "") + '" aria-hidden="true"></i>';
      var kan = x.status === "fravalgt" ? aendr.fravalgt.indexOf(x.m) > -1 : kanFravaelges(x.m);
      if (kan) {
        var b = el("button", "fb-md-knap"); b.type = "button"; b.innerHTML = prik;
        b.setAttribute("aria-pressed", x.status === "fravalgt" ? "true" : "false");
        b.setAttribute("aria-label", (x.status === "fravalgt" ? "Fortryd fravalg af SU i " : "Fravælg SU i ") + MDR[x.m] + ". " + label);
        b.id = "fb-md-" + x.m;
        b.addEventListener("click", function () {
          var foer = kopi(aendr), i = aendr.fravalgt.indexOf(x.m);
          if (i > -1) { aendr.fravalgt.splice(i, 1); anvend(foer, "SU i " + MDR[x.m] + " er ikke længere fravalgt.", "fb-md-" + x.m); }
          else { aendr.fravalgt.push(x.m); anvend(foer, "SU i " + MDR[x.m] + " er fravalgt.", "fb-md-" + x.m); }
        });
        li.appendChild(b);
      } else {
        li.innerHTML = prik + '<span class="sr-only">' + label + '</span>';
      }
      li.title = label;
      ul.appendChild(li);
    });
    var lis = ['<span><i class="fb-prik fb-prik-su"></i>Måned med SU</span>', '<span><i class="fb-prik fb-prik-fravalgt"></i>SU fravalgt</span>'];
    if (a.maaneder.some(function (x) { return x.status === "udenfor"; })) lis.push('<span><i class="fb-prik fb-prik-udenfor"></i>Ikke under uddannelse</span>');
    $("fb-forklaring").innerHTML = lis.join("");
  }

  // ---------- Opgørelsen ----------
  function tegnOp(a) {
    var over = a.rest < 0;
    var t = "Du må i år i alt tjene " + kr(a.aarsfribeloeb) + ", og du har indtil videre tjent " + kr(a.tjent) +
      (a.forventet ? " Med den løn du afprøver, kommer der " + kr(a.forventet) + " oven i" : "") + "." +
      (over ? " Det er " + kr(-a.rest) + " mere, end du må." : " Det vil sige, at du må tjene " + kr(a.rest) + " " + (a.forventet ? "mere end det." : "resten af året."));
    var r = '<p>' + t + '</p><table><tr><td>Dit fribeløb</td><td>' + kr(a.aarsfribeloeb) + '</td></tr>' +
      '<tr><td>− Din indkomst indtil nu</td><td>' + kr(-a.tjent) + '</td></tr>' +
      (a.forventet ? '<tr><td>− Forventet løn, du afprøver</td><td>' + kr(-a.forventet) + '</td></tr>' : '') +
      '<tr class="fb-op-sum' + (over ? " fb-over" : "") + '"><td>' + (over ? "Over dit fribeløb" : "Det må du tjene " + (a.forventet ? "derudover" : "resten af året")) + '</td><td>' + kr(Math.abs(a.rest)) + '</td></tr></table>';
    $("fb-op").innerHTML = r;
  }

  // Hvordan regnes fribeløbet? (knappen i kortet)
  (function () {
    var a = R.beregn(d), s = a.satser, b = $("fb-ramme-knap"), f = $("fb-ramme-forklaring");
    f.innerHTML = '<p><strong>Dit fribeløb er summen af 12 måneder.</strong> En måned med SU giver ' + kr(s.laveste) + ', en måned, hvor du har fravalgt SU, giver ' + kr(s.mellemste) +
      ', og en måned, hvor du ikke er under uddannelse, giver ' + kr(s.hoejeste) + ' (satser for ' + a.satsAar + ').</p>' +
      '<p>Det er din løn før skat, men efter AM-bidrag, der tæller. Det betyder ikke noget, om du tjener meget i én måned og intet i den næste.</p>';
    b.addEventListener("click", function () { var aaben = f.hidden; f.hidden = !aaben; b.setAttribute("aria-expanded", aaben ? "true" : "false"); });
  })();

  // ---------- Afprøv en ændring ----------
  var SITUATIONER = [
    { type: "fravaelg", tekst: "Fravælg SU i en måned" },
    { type: "loen", tekst: "Læg forventet løn ind" }
  ];
  var MOBIL = window.matchMedia("(max-width: 991.98px)");
  function tegnChips() {
    var c = $("kd-chips");
    c.insertAdjacentElement("afterend", $("kd-panel"));
    c.innerHTML = "";
    SITUATIONER.forEach(function (s) {
      if (s.type === "fravaelg" && !fravaelgMuligt().length) return;
      if (s.type === "loen" && !fremtid().length) return;
      var aaben = hvis && hvis.type === s.type;
      var b = el("button", "kd-chip" + (aaben ? " kd-chip-aaben" : ""), s.tekst);
      b.type = "button";
      b.setAttribute("aria-expanded", aaben ? "true" : "false");
      b.setAttribute("aria-controls", "kd-panel");
      b.addEventListener("click", function () {
        if (aaben) { hvis = null; opdater(); return; }
        kvittering = null;
        hvis = { type: s.type };
        opdater();
        var f = $("kd-panel").querySelector("input, select"); if (f) f.focus();
      });
      c.appendChild(b);
    });
  }
  function felt(label, id, input, hint) {
    var g = el("div", "form-group mt-0");
    g.innerHTML = '<label class="form-label" for="' + id + '">' + label + '</label>' + (hint ? '<span class="form-hint" id="' + id + '-hint">' + hint + '</span>' : '');
    input.id = id; if (hint) input.setAttribute("aria-describedby", id + "-hint");
    g.appendChild(input); return g;
  }
  function tegnPanel(a) {
    var p = $("kd-panel");
    p.innerHTML = ""; p.hidden = !hvis;
    if (!hvis) return;
    var trin = el("div", "kd-trin");
    if (hvis.type === "loen") {
      var mdr = fremtid();
      trin.appendChild(el("p", "kd-panel-titel", "Hvad regner du med at tjene?"));
      trin.appendChild(el("p", "kd-panel-hint", "Skriv din løn før skat. Vi trækker AM-bidraget fra og lægger den ind for hver måned resten af året."));
      var rk = el("div", "kd-felter");
      var inp = el("input", "form-input"); inp.type = "number"; inp.inputMode = "numeric"; inp.min = "0"; inp.step = "100";
      inp.value = hvis.beloeb != null ? hvis.beloeb : (gennemsnit() || Math.round(timeloen * 60 / 100) * 100);
      rk.appendChild(felt("Løn pr. måned (kr.)", "fb-loen", inp, ind.maaneder.length ? "Dine sidste tre måneder var i snit " + kr(gennemsnit()) + "." : null));
      var sel = el("select", "form-select");
      mdr.forEach(function (m) { sel.appendChild(new Option(stort(MDR[m]) + " " + AAR, m)); });
      rk.appendChild(felt("Fra", "fb-fra", sel));
      trin.appendChild(rk);
      trin.appendChild(knap("Tilføj løn", "button button-primary mt-4", function () {
        var v = Math.max(0, Math.round(+inp.value || 0)), fra = +sel.value, foer = kopi(aendr);
        mdr.forEach(function (m) { if (m >= fra) aendr.forventet[m] = v; });
        anvend(foer, "Løn på " + kr(v) + " om måneden fra " + MDR[fra] + " er lagt ind.");
      }));
    } else if (hvis.type === "fravaelg") {
      var mulige = fravaelgMuligt(), s = a.satser;
      trin.appendChild(el("p", "kd-panel-titel", "Hvilken måned?"));
      trin.appendChild(el("p", "kd-panel-hint", "Dit fribeløb stiger med " + kr(s.mellemste - s.laveste) + " for den måned, men du får ikke SU i den måned (ca. " + kr(a.suPrMd) + " før skat). Du skal fravælge senest den 15. i måneden før."));
      var sel2 = el("select", "form-select");
      mulige.forEach(function (m) { sel2.appendChild(new Option(stort(MDR[m]) + " " + AAR, m)); });
      sel2.value = String(mulige[mulige.length - 1]);
      trin.appendChild(felt("Måned", "fb-fravaelg", sel2));
      trin.appendChild(knap("Fravælg SU", "button button-primary mt-4", function () {
        var m = +sel2.value, foer = kopi(aendr);
        aendr.fravalgt.push(m);
        anvend(foer, "SU i " + MDR[m] + " er fravalgt.");
      }));
    }
    p.appendChild(trin);
  }
  function anvend(foer, tekst, fokus) {
    hvis = null;
    kvittering = { tekst: tekst, forrige: foer };
    opdater(fokus || "fb-kvittering");
  }
  function tegnKvittering(a) {
    var k = $("fb-kvittering");
    if (!k) { k = el("div", "kd-kvittering"); k.id = "fb-kvittering"; k.setAttribute("tabindex", "-1"); $("fb-plan").insertAdjacentElement("afterend", k); }
    k.hidden = !kvittering; k.innerHTML = "";
    if (!kvittering) return;
    var linje = a.rest >= 0 ? "Nu må du tjene " + kr(a.rest) + " mere." : "Du ender " + kr(-a.rest) + " over dit fribeløb.";
    kvittering.lyd = kvittering.tekst + " " + linje;
    var tk = el("div", "kd-kvittering-tekst");
    tk.appendChild(el("p", "kd-kvittering-hvad", kvittering.tekst));
    k.appendChild(tk);
    k.appendChild(knap("Fortryd seneste", "function-link", function () { aendr = kvittering.forrige; kvittering = null; hvis = null; opdater("fb-hvis-titel"); $("kd-status").textContent = "Ændringen er fortrudt."; }));
  }
  function tegnPlan(a) {
    var ol = $("fb-plan-liste"); ol.innerHTML = "";
    var forv = Object.keys(aendr.forventet).map(Number).sort(function (x, y) { return x - y; });
    if (forv.length) {
      var li = el("li", "kd-plan-punkt");
      li.appendChild(el("span", "kd-prik fb-prik-forv"));
      var t = el("span", "kd-plan-tekst");
      t.innerHTML = '<span class="kd-plan-navn">Forventet løn</span><span class="kd-plan-meta">' + kr(aendr.forventet[forv[0]]) + ' om måneden · ' + MDR_K[forv[0]] + (forv.length > 1 ? ' – ' + MDR_K[forv[forv.length - 1]] : '') + '</span>';
      li.appendChild(t);
      li.appendChild(knap("×", "kd-fjern", function () { aendr.forventet = {}; kvittering = null; opdater("fb-hvis-titel"); }));
      li.lastChild.setAttribute("aria-label", "Fjern forventet løn");
      ol.appendChild(li);
    }
    aendr.fravalgt.slice().sort(function (x, y) { return x - y; }).forEach(function (m) {
      var li = el("li", "kd-plan-punkt");
      li.appendChild(el("span", "kd-prik fb-prik-fra"));
      var t = el("span", "kd-plan-tekst");
      t.innerHTML = '<span class="kd-plan-navn">SU fravalgt i ' + MDR[m] + '</span><span class="kd-plan-meta">+' + kr(a.satser.mellemste - a.satser.laveste) + ' i fribeløb · ca. ' + kr(a.suPrMd) + ' mindre i SU</span>';
      li.appendChild(t);
      li.appendChild(knap("×", "kd-fjern", function () { aendr.fravalgt.splice(aendr.fravalgt.indexOf(m), 1); kvittering = null; opdater("fb-hvis-titel"); }));
      li.lastChild.setAttribute("aria-label", "Fjern fravalg i " + MDR[m]);
      ol.appendChild(li);
    });
    var af = afproevet();
    $("fb-tom").hidden = !!(hvis || af) || !fravaelgMuligt().length;
    $("fb-plan").hidden = !af || !!hvis;
  }

  // ---------- Saml det hele ----------
  function opdater(fokusId) {
    var a = R.beregn(d, aendr);
    var foer = kvittering ? R.beregn(d, kvittering.forrige) : null;
    tegnTop(a, foer);
    tegnHjaelp(a);
    tegnMdr(a);
    tegnOp(a);
    tegnChips();
    tegnPanel(a);
    tegnPlan(a);
    tegnKvittering(a);
    if (kvittering) $("kd-status").textContent = kvittering.lyd || kvittering.tekst;
    if (fokusId) { var f = $(fokusId); if (f) f.focus({ preventScroll: true }); }
  }
  $("fb-forfra").addEventListener("click", function () { aendr = kopi(START); hvis = null; kvittering = null; opdater("fb-hvis-titel"); $("kd-status").textContent = "Alt, du har afprøvet, er fjernet."; });

  tegnSnap();
  opdater();
})();

// Fribeløb (HMW 3): "Hvordan kan vi løbende vise den studerende, hvor meget de kan tjene, før det går ud over deres SU?"
// Inspireret af Skatteguidens SU-tracker, men uden opsætning: minSU kender SU-månederne, og lønnen kommer fra eIndkomst.
// Samme opbygning som klipværktøjet (version F/G): fast øjebliksbillede øverst, derefter et mørkt kort med
// "Afprøv en ændring" (læg forventet løn ind, fravælg SU i en måned, timer), kvittering med Fortryd og et regelbaseret forslag.
// Regler og satser: js/fribeloeb-regler.js.
(function () {
  var d = window.PROTOTYPE_DATA, R = window.FribeloebRegler;
  var MDR = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];
  var MDR_K = ["jan.","feb.","mar.","apr.","maj","jun.","jul.","aug.","sep.","okt.","nov.","dec."];
  var BOGSTAV = ["J","F","M","A","M","J","J","A","S","O","N","D"];
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function kr(n) { return (n < 0 ? "−" : "") + Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " kr."; }
  function tal(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function knap(tekst, cls, fn) { var b = el("button", cls, tekst); b.type = "button"; b.addEventListener("click", fn); return b; }
  var idag = (function () { var p = d.idag.split("-"); return { y: +p[0], m: +p[1] - 1, d: +p[2] }; })();
  var ind = d.indkomst, AAR = ind.aar;
  var job = d.job || { timeloen: 140 };

  // Måneder, man kan afprøve: dem uden løn i eIndkomst endnu, som ikke er før i dag
  function fremtid() {
    var fra = Math.max(ind.maaneder.length, AAR === idag.y ? idag.m : 0);
    var r = []; for (var m = fra; m < 12; m++) r.push(m); return r;
  }
  function gennemsnit() {
    var l = ind.maaneder.filter(function (x, m) { return x != null; }).slice(-3);
    return l.length ? Math.round(l.reduce(function (a, b) { return a + b; }, 0) / l.length / 100) * 100 : 0;
  }

  // ---------- Tilstand ----------
  var START = { forventet: {}, fravalgt: [] };
  var aendr = kopi(START);
  var hvis = null, kvittering = null;
  function kopi(a) { return { forventet: Object.assign({}, a.forventet), fravalgt: a.fravalgt.slice() }; }
  function afproevet() { return Object.keys(aendr.forventet).length || aendr.fravalgt.length; }

  // ---------- Øjebliksbillede (fast) ----------
  function tegnSnap() {
    var a = R.beregn(d);
    $("fb-dato").textContent = "Status " + idag.d + ". " + MDR[idag.m] + " " + idag.y;
    $("fb-snap-titel").textContent = a.restNu >= 0 ? "Du kan tjene " + kr(a.restNu) + " mere i " + AAR : "Du har tjent " + kr(-a.restNu) + " mere end dit fribeløb i " + AAR;
    $("fb-bar").firstChild.style.width = Math.min(100, a.andel * 100).toFixed(1) + "%";
    $("fb-bar").classList.toggle("fb-bar-advar", a.andel >= 0.85);
    $("fb-skala-maks").textContent = kr(a.aarsfribeloeb);
    var t;
    if (a.periodiseret && a.foersteStud > 0 && a.foersteStud < 12) {
      t = "Du starter på din uddannelse i " + MDR[a.foersteStud] + ". Derfor tæller kun din løn fra " + MDR[a.foersteStud] + " til december, og dit fribeløb gælder kun for de måneder.";
    } else if (!ind.maaneder.length) {
      t = "Vi har ikke fået nogen løn fra eIndkomst for " + AAR + " endnu. Du har hele dit fribeløb tilbage.";
    } else {
      t = "Du har tjent " + kr(a.tjent) + " efter AM-bidrag. Det er " + Math.round(a.andel * 100) + " % af dit fribeløb.";
    }
    if (a.restNu > 0) t += " Før AM-bidrag svarer det, du kan tjene mere, til " + kr(a.restNu / (1 - R.AM)) + " i løn.";
    $("fb-snap-tekst").textContent = t;
    var sidst = ind.maaneder.length ? MDR[ind.maaneder.length - 1] : null;
    $("fb-kilde").textContent = "Opdateret " + idag.d + ". " + MDR[idag.m] + " " + idag.y + ". " + (sidst ? "Løn til og med " + sidst + " fra eIndkomst. " : "") + "Dine SU-måneder kommer fra minSU. Du skal ikke selv indtaste noget.";
    var timer = Math.max(0, Math.floor(a.restNu / (job.timeloen * (1 - R.AM))));
    var felter = [["Tjent i " + AAR, kr(a.tjent)], ["Dit fribeløb i " + AAR, kr(a.aarsfribeloeb)],
      ["Det svarer til", "ca. " + tal(timer) + " timer"]];
    $("fb-snap-tal").innerHTML = felter.map(function (p, i) {
      return '<div><dt>' + p[0] + '</dt><dd>' + p[1] + (i === 2 ? '<span class="fb-lille"> ved ' + job.timeloen + ' kr. i timen</span>' : '') + '</dd></div>';
    }).join("");
  }

  // ---------- Kortet: året og månederne ----------
  function tegnKort(a, foer) {
    $("fb-navn").textContent = "Min indtjening " + AAR;
    var over = a.rest < 0;
    var nuTxt = kr(Math.abs(a.rest)), foerTxt = foer ? kr(Math.abs(foer.rest)) + (foer.rest < 0 ? " over" : "") : null;
    $("fb-tal").innerHTML = '<span>' + tal(Math.abs(a.rest)) + '</span> <b class="kf-tal-label">' + (over ? "kr. over fribeløbet" : "kr. kan du tjene mere") +
      '<small class="kf-tal-sub">' + (a.forventet ? "med det du afprøver" : "i " + AAR) +
      (foer && foer.rest !== a.rest ? ' <em class="kf-foer">(før ' + foerTxt + ')</em>' : '') + '</small></b>';
    $("fb-tal").classList.toggle("fb-tal-over", over);
    var rest = fremtid().filter(function (m) { return a.maaneder[m].taeller && !a.maaneder[m].forventet; });
    var tid = [];
    if (over) tid.push("Du skal betale ca. " + kr(a.tilbagebetal) + " SU tilbage");
    else if (rest.length && !a.forventet) tid.push("Det er ca. " + kr(a.rest / rest.length) + " om måneden resten af året");
    else if (a.forventet) tid.push("Du holder dig under fribeløbet");
    $("fb-tid").textContent = tid.join(" · ");

    // Årsbjælke: tjent, forventet, rest. Går man over, vises det, der er over, efter stregen.
    var total = Math.max(a.aarsfribeloeb, a.tjent + a.forventet);
    var p = function (n) { return (n / total * 100).toFixed(2) + "%"; };
    var tjentDel = Math.min(a.tjent, total), forvDel = a.forventet;
    var html = '<div class="fb-aar-bane">' +
      '<i class="fb-seg fb-seg-tjent" style="left:0;width:' + p(tjentDel) + '"></i>' +
      (forvDel ? '<i class="fb-seg fb-seg-forv" style="left:' + p(tjentDel) + ';width:' + p(forvDel) + '"></i>' : '') +
      (over ? '<i class="fb-seg fb-seg-over" style="left:' + p(a.aarsfribeloeb) + ';width:' + p(a.tjent + a.forventet - a.aarsfribeloeb) + '"></i>' : '') +
      '<span class="fb-graense" style="left:' + p(a.aarsfribeloeb) + '"><b>Fribeløb ' + kr(a.aarsfribeloeb) + '</b></span>' +
      '</div>';
    $("fb-aar").innerHTML = html;
    $("fb-aar").setAttribute("aria-label", "Du har tjent " + kr(a.tjent) + (a.forventet ? " og afprøver " + kr(a.forventet) + " mere" : "") + " af et fribeløb på " + kr(a.aarsfribeloeb) + ".");

    // Månederne: søjler med løn efter AM-bidrag, og om måneden har SU
    var maks = Math.max.apply(null, a.maaneder.map(function (x) { return x.egen + x.forventet; }).concat([a.satser.laveste]));
    $("fb-mdr").innerHTML = a.maaneder.map(function (x) {
      var v = x.egen || x.forventet, h = v ? Math.max(4, v / maks * 100) : 0;
      var cls = x.forventet ? "fb-soejle fb-soejle-forv" : "fb-soejle";
      var statusTxt = x.status === "su" ? "SU" : x.status === "fravalgt" ? "SU fravalgt" : "ikke under uddannelse";
      var info = MDR[x.m] + " · " + (x.harLoen ? kr(x.egen) + " efter AM-bidrag" : x.forventet ? kr(x.forventet) + " (afprøvet)" : "ingen løn endnu") + " · " + statusTxt + (x.taeller ? "" : " · tæller ikke med");
      return '<div class="fb-md' + (x.taeller ? "" : " fb-md-ude") + '" data-info="' + info + '" title="' + info + '">' +
        '<div class="fb-md-felt"><i class="' + cls + '" style="height:' + h.toFixed(1) + '%"></i></div>' +
        '<span class="fb-md-navn">' + BOGSTAV[x.m] + '</span>' +
        '<span class="fb-md-status fb-st-' + x.status + '"></span></div>';
    }).join("");

    var lis = ['<span><i class="fb-pr fb-pr-tjent"></i>Tjent ' + kr(a.tjent) + '</span>'];
    if (a.forventet) lis.push('<span><i class="fb-pr fb-pr-forv"></i>Afprøvet ' + kr(a.forventet) + '</span>');
    if (over) lis.push('<span><i class="fb-pr fb-pr-over"></i>Over fribeløbet ' + kr(a.tjent + a.forventet - a.aarsfribeloeb) + '</span>');
    else lis.push('<span><i class="fb-pr fb-pr-rest"></i>Tilbage ' + kr(a.rest) + '</span>');
    var antalFra = a.maaneder.filter(function (x) { return x.status === "fravalgt"; }).length;
    lis.push('<span><i class="fb-pr fb-pr-su"></i>Prik: måned med SU' + (antalFra ? ' (orange: SU fravalgt)' : '') + '</span>');
    if (a.periodiseret) lis.push('<span><i class="fb-pr fb-pr-su fb-pr-ude"></i>Tom prik: tæller ikke med</span>');
    $("fb-forklaring").innerHTML = lis.join("");
  }
  var INFO_TEKST = window.matchMedia("(hover: hover)").matches ? "Peg på en måned for at se din løn." : "Tryk på en måned for at se din løn.";
  function visMd(e) { var md = e.target.closest(".fb-md"); $("fb-md-info").textContent = md ? md.getAttribute("data-info") : INFO_TEKST; }
  $("fb-mdr").addEventListener("pointerover", visMd);
  $("fb-mdr").addEventListener("click", visMd);
  $("fb-mdr").addEventListener("pointerleave", function () { $("fb-md-info").textContent = INFO_TEKST; });
  $("fb-md-info").textContent = INFO_TEKST;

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
    { type: "loen", tekst: "Læg forventet løn ind" },
    { type: "fravaelg", tekst: "Fravælg SU i en måned" },
    { type: "timer", tekst: "Beregn dine timer" }
  ];
  var MOBIL = window.matchMedia("(max-width: 991.98px)");
  function placerPanel() {
    var c = $("kd-chips"), p = $("kd-panel"), aaben = c.querySelector(".kd-chip-aaben");
    if (MOBIL.matches && aaben) aaben.insertAdjacentElement("afterend", p); else c.insertAdjacentElement("afterend", p);
  }
  function fravaelgMuligt() { return fremtid().filter(function (m) { return ind.suMaaneder.indexOf(m) > -1 && aendr.fravalgt.indexOf(m) < 0; }); }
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
        var ny = $("kd-chips").querySelector(".kd-chip-aaben");
        if (MOBIL.matches) { if (ny) ny.focus({ preventScroll: true }); }
        else { var f = $("kd-panel").querySelector("input, select"); if (f) f.focus(); }
      });
      c.appendChild(b);
    });
    placerPanel();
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
      inp.value = hvis.beloeb != null ? hvis.beloeb : (gennemsnit() || Math.round(job.timeloen * 60 / 100) * 100);
      rk.appendChild(felt("Løn pr. måned (kr.)", "fb-loen", inp, ind.maaneder.length ? "Dine sidste tre måneder var i snit " + kr(gennemsnit()) + "." : null));
      var sel = el("select", "form-select");
      mdr.forEach(function (m) { sel.appendChild(new Option(MDR[m].charAt(0).toUpperCase() + MDR[m].slice(1) + " " + AAR, m)); });
      rk.appendChild(felt("Fra", "fb-fra", sel));
      trin.appendChild(rk);
      trin.appendChild(knap("Tilføj løn", "button button-primary mt-4", function () {
        var v = Math.max(0, Math.round(+inp.value || 0)), fra = +sel.value;
        var foer = kopi(aendr);
        mdr.forEach(function (m) { if (m >= fra) aendr.forventet[m] = v; });
        anvend(foer, "Løn på " + kr(v) + " om måneden fra " + MDR[fra] + " er lagt ind.");
      }));
    } else if (hvis.type === "fravaelg") {
      var mulige = fravaelgMuligt(), s = a.satser;
      trin.appendChild(el("p", "kd-panel-titel", "Hvilken måned?"));
      trin.appendChild(el("p", "kd-panel-hint", "Fravælger du SU i en måned, stiger dit fribeløb med " + kr(s.mellemste - s.laveste) + " for den måned. Til gengæld får du ikke SU i den måned (ca. " + kr(a.suPrMd) + " før skat)."));
      var sel2 = el("select", "form-select");
      mulige.forEach(function (m) { sel2.appendChild(new Option(MDR[m].charAt(0).toUpperCase() + MDR[m].slice(1) + " " + AAR, m)); });
      sel2.value = String(mulige[mulige.length - 1]);
      trin.appendChild(felt("Måned", "fb-fravaelg", sel2));
      trin.appendChild(knap("Fravælg SU", "button button-primary mt-4", function () {
        var m = +sel2.value, foer = kopi(aendr);
        aendr.fravalgt.push(m);
        anvend(foer, "SU i " + MDR[m] + " er fravalgt. Du mister ca. " + kr(a.suPrMd) + " i SU før skat.");
      }));
    } else if (hvis.type === "timer") {
      trin.appendChild(el("p", "kd-panel-titel", "Hvor mange timer kan du arbejde?"));
      trin.appendChild(el("p", "kd-panel-hint", "Skriv din timeløn før skat. Vi regner med AM-bidrag, men ikke med tillæg eller feriepenge."));
      var inp2 = el("input", "form-input"); inp2.type = "number"; inp2.inputMode = "numeric"; inp2.min = "1"; inp2.value = hvis.timeloen || job.timeloen;
      trin.appendChild(felt("Timeløn (kr.)", "fb-timeloen", inp2));
      var svar = el("p", "fb-timer-svar"); svar.setAttribute("aria-live", "polite");
      var regn = function () {
        var tl = Math.max(1, +inp2.value || 0); hvis.timeloen = tl;
        var t = Math.max(0, Math.floor(a.rest / (tl * (1 - R.AM))));
        var uger = Math.max(1, Math.round((new Date(AAR, 11, 31) - new Date(Math.max(new Date(AAR, 0, 1), new Date(idag.y, idag.m, idag.d)))) / 6048e5));
        svar.innerHTML = a.rest <= 0 ? "Med det du afprøver, er du allerede over dit fribeløb."
          : "Du kan arbejde ca. <strong>" + tal(t) + " timer</strong> mere i " + AAR + ". Det er ca. " + tal(Math.floor(t / uger)) + " timer om ugen i de " + uger + " uger, der er tilbage.";
      };
      inp2.addEventListener("input", regn); regn();
      trin.appendChild(svar);
    }
    p.appendChild(trin);
  }
  function anvend(foer, tekst) {
    hvis = null;
    kvittering = { tekst: tekst, forrige: foer };
    opdater("fb-kvittering");
  }
  function tegnKvittering(a) {
    var k = $("fb-kvittering");
    if (!k) { k = el("div", "kd-kvittering"); k.id = "fb-kvittering"; k.setAttribute("tabindex", "-1"); $("fb-plan").insertAdjacentElement("afterend", k); }
    k.hidden = !kvittering; k.innerHTML = "";
    if (!kvittering) return;
    var f = R.beregn(d, kvittering.forrige);
    var linje = a.rest >= 0 ? "Nu kan du tjene " + kr(a.rest) + " mere" + (f.rest !== a.rest ? " (før " + (f.rest >= 0 ? kr(f.rest) : kr(-f.rest) + " over") + ")" : "") + "."
      : "Du ender " + kr(-a.rest) + " over dit fribeløb og skal betale ca. " + kr(a.tilbagebetal) + " SU tilbage.";
    if (f.aarsfribeloeb !== a.aarsfribeloeb) linje = "Dit fribeløb er nu " + kr(a.aarsfribeloeb) + " " + linje;
    kvittering.lyd = kvittering.tekst + " " + linje;
    var tk = el("div", "kd-kvittering-tekst");
    tk.appendChild(el("p", "kd-kvittering-hvad", kvittering.tekst));
    tk.appendChild(el("p", "kd-kvittering-konsekvens", linje));
    k.appendChild(tk);
    k.appendChild(knap("Fortryd seneste", "function-link", function () { aendr = kvittering.forrige; kvittering = null; hvis = null; opdater("fb-vt-titel"); $("kd-status").textContent = "Ændringen er fortrudt."; }));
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
      li.appendChild(knap("×", "kd-fjern", function () { aendr.forventet = {}; kvittering = null; opdater("fb-vt-titel"); }));
      li.lastChild.setAttribute("aria-label", "Fjern forventet løn");
      ol.appendChild(li);
    }
    aendr.fravalgt.slice().sort(function (x, y) { return x - y; }).forEach(function (m) {
      var li = el("li", "kd-plan-punkt");
      li.appendChild(el("span", "kd-prik fb-prik-fra"));
      var t = el("span", "kd-plan-tekst");
      t.innerHTML = '<span class="kd-plan-navn">SU fravalgt i ' + MDR[m] + '</span><span class="kd-plan-meta">+' + kr(a.satser.mellemste - a.satser.laveste) + ' i fribeløb · ca. ' + kr(a.suPrMd) + ' mindre i SU</span>';
      li.appendChild(t);
      li.appendChild(knap("×", "kd-fjern", function () { aendr.fravalgt.splice(aendr.fravalgt.indexOf(m), 1); kvittering = null; opdater("fb-vt-titel"); }));
      li.lastChild.setAttribute("aria-label", "Fjern fravalg i " + MDR[m]);
      ol.appendChild(li);
    });
    var af = afproevet();
    $("fb-tom").hidden = !!(hvis || kvittering || af);
    $("fb-plan").hidden = !af || !!hvis;
  }

  // ---------- Forslag (regelbaseret: faste tekster og knapper, reglerne vælger) ----------
  function tegnForslag(a) {
    var f = $("fb-forslag"); f.innerHTML = "";
    var tekst = null, knapTekst = null, handling = null, mdr = fremtid(), snit = gennemsnit();
    if (!hvis && !afproevet() && mdr.length) {
      var prognose = R.beregn(d, { forventet: mdr.reduce(function (o, m) { o[m] = snit; return o; }, {}), fravalgt: [] });
      if (snit && prognose.rest < 0) {
        tekst = "Fortsætter du med at tjene ca. " + kr(snit) + " om måneden, ender du " + kr(-prognose.rest) + " over dit fribeløb.";
        knapTekst = "Læg det ind og se, hvad det betyder";
        handling = function () { var foer = kopi(aendr); mdr.forEach(function (m) { aendr.forventet[m] = snit; }); anvend(foer, "Løn på " + kr(snit) + " om måneden resten af året er lagt ind."); };
      } else if (snit) {
        tekst = "Fortsætter du med at tjene ca. " + kr(snit) + " om måneden, holder du dig " + kr(prognose.rest) + " under dit fribeløb.";
      } else if (a.rest > 0) {
        tekst = "Har du et job, kan du lægge din forventede løn ind og se, hvor meget du har tilbage, når året er omme.";
        knapTekst = "Læg forventet løn ind"; handling = function () { klikSituation("loen"); };
      }
    }
    f.hidden = !tekst;
    if (!tekst) return;
    f.appendChild(el("p", "kg-forslag-tekst", tekst));
    if (knapTekst) f.appendChild(knap(knapTekst, "function-link", handling));
  }
  function klikSituation(type) {
    var b = Array.prototype.filter.call($("kd-chips").querySelectorAll(".kd-chip"), function (x) { return x.textContent === SITUATIONER.filter(function (s) { return s.type === type; })[0].tekst; })[0];
    if (b) b.click();
  }

  // ---------- Hvis du tjener for meget (su.dk) ----------
  (function () {
    var a = R.beregn(d), s = a.satser;
    $("fb-for-meget-indhold").innerHTML = '<ul>' +
      '<li><strong>Kontrollen sker bagefter.</strong> Når året er omme, sammenligner Udbetaling Danmark din indkomst med dit fribeløb. Svaret kommer normalt mellem april og august året efter.</li>' +
      '<li><strong>Du betaler forskellen tilbage,</strong> dog højst den SU, du har fået i året. Du får en rabat på ' + kr((s.mellemste - s.lavesteUngdom) / 2) + ' (' + a.satsAar + ').</li>' +
      '<li><strong>Der kan komme et tillæg på 7 %.</strong> Betaler du ikke inden for to måneder, kommer der også renter.</li>' +
      '<li><strong>Du kan gøre dit fribeløb større</strong> ved at fravælge SU i en eller flere måneder. Så får du ikke SU i de måneder.</li>' +
      '</ul><p class="fb-kilde-lille">Kilde: su.dk, "Så meget må du tjene" og "Du har tjent for meget".</p>';
  })();

  // ---------- Saml det hele ----------
  function opdater(fokusId) {
    var a = R.beregn(d, aendr);
    var foer = kvittering ? R.beregn(d, kvittering.forrige) : null;
    tegnKort(a, foer);
    tegnChips();
    tegnPanel(a);
    tegnPlan(a);
    tegnKvittering(a);
    tegnForslag(a);
    if (kvittering) $("kd-status").textContent = kvittering.lyd || kvittering.tekst;
    if (fokusId) { var f = $(fokusId); if (f) f.focus({ preventScroll: MOBIL.matches && fokusId === "fb-kvittering" ? false : false }); }
  }
  $("fb-forfra").addEventListener("click", function () { aendr = kopi(START); hvis = null; kvittering = null; opdater("fb-vt-titel"); $("kd-status").textContent = "Alt, du har afprøvet, er fjernet."; });
  var venter; window.addEventListener("resize", function () { clearTimeout(venter); venter = setTimeout(placerPanel, 150); });

  tegnSnap();
  opdater();
})();

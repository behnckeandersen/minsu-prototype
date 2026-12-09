// Demo-lag til eksaminatorer (Rasmus 9. dec. 2026): mørk bar øverst med de tre scenarier
// og et introkort, når man vælger et andet tidspunkt i baren. Erstatter scenarievælgeren.
(function () {
  var nr = +(window.SCENARIE_NR || 1);
  var SC = window.DEMO_SCENARIER = [
    { kort: "Ansøgning", bar: "August, har søgt SU", titel: "Hvor langt er min ansøgning?", tid: "August, lige optaget", tekst: "Freja er optaget på sin uddannelse og søgte SU i går." },
    { kort: "Klip", bar: "Januar, overvejer SU-klip", titel: "Rækker mine klip?", tid: "Januar, fire måneder inde", tekst: "Freja har læst i fire måneder og overvejer sit videre forløb." },
    { kort: "Fribeløb", bar: "November, tæt på fribeløbet", titel: "Hvor meget mere må jeg tjene?", tid: "November, andet studieår", tekst: "Freja har haft job ved siden af og har tjent næsten hele sit fribeløb." }
  ];
  var url = function (n) { return "forside.html?scenarie=" + n; };

  // ---------- Bar ----------
  var bar = document.createElement("nav");
  bar.className = "demo-bar";
  bar.setAttribute("aria-label", "Demo: vælg tidspunkt i Frejas forløb");
  bar.innerHTML = '<div class="container demo-bar-in">' +
    '<span class="demo-bar-mrk">Frejas forløb</span>' +
    '<ul class="demo-faner no-max-width">' + SC.map(function (s, i) {
      var on = i + 1 === nr;
      return '<li><a class="demo-fane' + (on ? ' aktiv' : '') + '" href="' + url(i + 1) + '"' + (on ? ' aria-current="true"' : '') + '>' + (i + 1) + '. ' + s.bar + '</a></li>';
    }).join("") + '</ul>' +
    '<a class="demo-om" href="./">Om prototypen</a>' +
    '<ul class="demo-mobil no-max-width">' + SC.map(function (s, i) {
      var n = i + 1;
      // Rasmus 9. dec.: kun tal på mobil; det aktive er fyldt. Teksten står i introkortet og på startsiden.
      return '<li><a class="demo-prik' + (n === nr ? ' aktiv' : '') + '" href="' + url(n) + '" aria-label="' + n + '. ' + s.bar + '"' + (n === nr ? ' aria-current="true"' : '') + '>' + n + '</a></li>';
    }).join("") + '</ul>' +
    '<a class="demo-info" href="./" aria-label="Om prototypen">i</a>' +
    '</div></div>';
  var skip = document.querySelector(".skipnav");
  if (skip) skip.after(bar); else document.body.prepend(bar);

  // ---------- Hjælpeboks første gang (Rasmus 9. dec.) ----------
  // Vises én gang pr. besøg, når man kommer fra startsiden (?hjaelp=1). Peger op på baren.
  var q = new URLSearchParams(location.search);
  if (q.get("hjaelp") === "1") {
    q.delete("hjaelp");
    history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q.toString() : ""));
    var vist = false; try { vist = sessionStorage.getItem("demoHjaelp") === "1"; sessionStorage.setItem("demoHjaelp", "1"); } catch (e) {}
    if (!vist) {
      var hj = document.createElement("div");
      hj.className = "demo-hjaelp";
      hj.setAttribute("role", "status");
      hj.innerHTML = '<div class="container demo-hjaelp-in"><div class="demo-hjaelp-boks"><span class="demo-hjaelp-pil" aria-hidden="true"></span>' +
        '<p>Du er på scenarie ' + nr + ' af 3. Skift til de andre her i toppen.</p>' +
        '<button type="button" class="demo-hjaelp-ok">Forstået</button></div></div>';
      bar.appendChild(hj);
      var luk = function () { hj.remove(); document.removeEventListener("keydown", esc); };
      var esc = function (e) { if (e.key === "Escape") luk(); };
      hj.querySelector(".demo-hjaelp-ok").addEventListener("click", luk);
      document.addEventListener("keydown", esc);
      // Pilen peger på det aktive tidspunkt (fane på desktop, tal på mobil).
      var placer = function () {
        var akt = [].slice.call(bar.querySelectorAll(".demo-fane.aktiv, .demo-prik.aktiv")).filter(function (el) { return el.offsetParent; })[0];
        var boks = hj.querySelector(".demo-hjaelp-boks");
        if (!akt || !boks) return;
        var r = akt.getBoundingClientRect(), b = boks.getBoundingClientRect();
        var midt = r.left + r.width / 2;
        var venstre = Math.max(0, Math.min(midt - 40, window.innerWidth - b.width - 16));
        boks.style.marginLeft = Math.max(0, venstre - boks.parentNode.getBoundingClientRect().left - parseFloat(getComputedStyle(boks.parentNode).paddingLeft)) + "px";
        var b2 = boks.getBoundingClientRect();
        hj.querySelector(".demo-hjaelp-pil").style.left = (midt - b2.left - 8) + "px";
      };
      placer(); window.addEventListener("resize", placer);
    }
  }

  // ---------- Introkort ----------
  // Rasmus 9. dec.: kortet vises, når man vælger et andet tidspunkt i baren, FØR man skifter.
  // "Gå til tidspunktet" skifter; krydset (eller Esc) lukker, og man bliver, hvor man er.
  if (typeof HTMLDialogElement === "undefined") return;
  var dlg = null, udloeser = null;
  function visIntro(n, fra) {
    var s = SC[n - 1];
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.className = "demo-intro";
      dlg.setAttribute("aria-labelledby", "demo-intro-titel");
      document.body.appendChild(dlg);
      dlg.addEventListener("close", function () { if (udloeser) udloeser.focus(); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });  // klik uden for boksen
    }
    udloeser = fra;
    dlg.innerHTML = '<button type="button" class="demo-luk" aria-label="Luk, og bliv på det tidspunkt, du er på">×</button>' +
      '<p class="demo-intro-over">Tidspunkt ' + n + ' af 3: ' + s.tid.charAt(0).toLowerCase() + s.tid.slice(1) + '</p>' +
      '<h2 class="demo-intro-titel" id="demo-intro-titel" tabindex="-1">' + s.titel + '</h2>' +
      '<p class="demo-intro-tekst">' + s.tekst + '</p>' +
      '<p class="demo-intro-start">Forsiden tilpasser sig Frejas situation.</p>' +
      '<a class="demo-knap" href="' + url(n) + '">Gå til tidspunktet</a>';
    dlg.querySelector(".demo-luk").addEventListener("click", function () { dlg.close(); });
    dlg.showModal();
    dlg.querySelector("h2").focus();
  }
  bar.addEventListener("click", function (e) {
    var a = e.target.closest("a.demo-fane, a.demo-prik");
    if (!a || a.getAttribute("aria-current") === "true") return;
    var n = +new URLSearchParams(a.getAttribute("href").split("?")[1]).get("scenarie");
    if (!n) return;
    e.preventDefault();
    visIntro(n, a);
  });
})();

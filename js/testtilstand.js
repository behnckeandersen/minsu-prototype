// TESTTILSTAND til brugertesten 7.-9. december 2026 (midlertidig).
// Slås kun til med ?test=ab eller ?test=ba i adressen og huskes derefter i fanen (sessionStorage).
// ?test=ab: opgave 2 = version A (klip.html), opgave 3 = version B (klip-b.html). ?test=ba: omvendt.
// Alle opgaver starter på forsiden; i opgave 2 og 3 peger alle links til klipsiden på opgavens version.
// &opgave=N åbner pop-uppen til opgave N (klar, ikke startet). ?test=0 slår testtilstanden fra.
// Uden testtilstand gør filen intet. FJERN EFTER TESTEN: slet denne fil, css/testtilstand.css
// og linjen <script src="js/testtilstand.js…"> i <head> på hver side (se README).
(function () {
  var NOEGLE = "minsu-testtilstand";
  var q = new URLSearchParams(location.search);
  var tilstand = null;
  try { tilstand = JSON.parse(sessionStorage.getItem(NOEGLE) || "null"); } catch (e) {}

  var t = q.get("test");
  if (t === "0") { try { sessionStorage.removeItem(NOEGLE); } catch (e) {} return; }
  var frisk = false, visOpgave = null, fraOpgaveLink = q.has("opgave");
  if (t === "ab" || t === "ba") {
    var n = Number(q.get("opgave"));
    tilstand = { raekke: t, opgave: (n >= 1 && n <= 3) ? n : 1, startet: false };
    frisk = true;
    visOpgave = tilstand.opgave;
  }
  if (!tilstand) return;
  function gem() { try { sessionStorage.setItem(NOEGLE, JSON.stringify(tilstand)); } catch (e) {} }
  gem();

  // Fjern ?test fra adressen, så en genindlæsning ikke starter forfra
  if (frisk) {
    q.delete("test"); q.delete("opgave");
    var rest = q.toString();
    history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
  }

  document.documentElement.classList.add("testtilstand");
  var v = (document.currentScript && document.currentScript.src.split("?")[1]) || "";
  var css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "css/testtilstand.css" + (v ? "?" + v : "");
  document.head.appendChild(css);

  var versioner = tilstand.raekke === "ab" ? ["klip.html", "klip-b.html"] : ["klip-b.html", "klip.html"];
  var OPGAVER = {
    1: { side: "index.html", scenarie: 1,
         tekst: ["Det er onsdag 4. august 2027.", "Du søgte SU i går aftes og vil se, hvordan det går med din ansøgning."] },
    2: { side: "index.html", klip: versioner[0], scenarie: 2,
         tekst: ["Det er januar 2028. Du er Freja og har læst sociologi i fire måneder.", "Du overvejer, hvad du skal efter bacheloren."] },
    3: { side: "index.html", klip: versioner[1], scenarie: 2,
         tekst: ["Du ser nu en anden version af den samme side.", "Det er stadig januar 2028, og du har læst sociologi i fire måneder."] }
  };
  var VENT = "Vent med at trykke på Start, til du får besked.";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function start(n) {
    tilstand.opgave = n; tilstand.startet = true; gem();
    var o = OPGAVER[n];
    location.href = o.side + "?scenarie=" + o.scenarie;
  }

  var dialog;
  function aabn(n, fuld) {
    var o = OPGAVER[n];
    dialog.className = "tt-dialog" + (fuld ? " tt-fuld" : "");
    dialog.setAttribute("aria-labelledby", "tt-titel");
    dialog.innerHTML =
      '<div class="tt-indhold">' +
        '<p class="tt-maerke">TESTTILSTAND</p>' +
        (fuld ? '<h1 class="tt-velkommen" id="tt-titel">Velkommen</h1>' +
                '<p>Du skal prøve en prototype af en ny minSU. Testen har tre korte opgaver. Sig gerne højt, hvad du tænker.</p>' +
                '<h2 class="tt-titel">Opgave 1</h2>'
              : '<h1 class="tt-titel" id="tt-titel">Opgave ' + n + '</h1>') +
        o.tekst.map(function (l) { return "<p>" + esc(l) + "</p>"; }).join("") +
        '<p class="tt-vent">' + VENT + '</p>' +
        '<div class="tt-knapper">' +
          '<button type="button" class="tt-start">Start opgave ' + n + '</button>' +
          (fuld ? "" : '<button type="button" class="tt-luk">Luk</button>') +
        '</div>' +
      '</div>';
    dialog.querySelector(".tt-start").addEventListener("click", function () { start(n); });
    var luk = dialog.querySelector(".tt-luk");
    if (luk) luk.addEventListener("click", function () { dialog.close(); });
    if (!dialog.open) dialog.showModal();
    dialog.querySelector(".tt-start").focus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    // Bar øverst
    var bar = document.createElement("div");
    bar.className = "tt-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Testtilstand");
    bar.innerHTML = '<span class="tt-bar-navn"><span class="tt-lang">TESTTILSTAND</span><span class="tt-kort">TEST</span></span>' +
      '<span class="tt-bar-knapper">' + [1, 2, 3].map(function (n) {
        var aktiv = tilstand.startet && tilstand.opgave === n;
        return '<button type="button" data-opgave="' + n + '"' + (aktiv ? ' aria-current="step" class="aktiv"' : "") + '>Opgave ' + n + '</button>';
      }).join("") + '</span>';
    document.body.insertBefore(bar, document.body.firstChild);
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-opgave]");
      if (b) aabn(Number(b.getAttribute("data-opgave")), false);
    });

    // Links til klipsiden peger på den version, der hører til opgaven
    if (tilstand.startet && tilstand.opgave >= 2) {
      var side = OPGAVER[tilstand.opgave].klip;
      document.querySelectorAll('a[href^="klip.html"], a[href^="klip-b.html"]').forEach(function (a) {
        a.setAttribute("href", a.getAttribute("href").replace(/^klip(-b)?\.html/, side));
      });
    }

    dialog = document.createElement("dialog");
    document.body.appendChild(dialog);
    dialog.addEventListener("close", function () { dialog.innerHTML = ""; });
    // Startskærmen kan ikke lukkes med Escape; kun med Start
    dialog.addEventListener("cancel", function (e) { if (dialog.classList.contains("tt-fuld")) e.preventDefault(); });

    if (visOpgave) aabn(visOpgave, visOpgave === 1 && !fraOpgaveLink);
  });
})();

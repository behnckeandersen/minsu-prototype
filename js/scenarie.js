// Bagindgang til prototypen: vælg scenarie i headeren.
// Rækkefølge: ?scenarie=N i adressen, ellers det sidst valgte, ellers scenarie 1.
(function () {
  var S = window.SCENARIER, NOEGLE = "minsu-prototype-scenarie", nr = null;
  var fraUrl = new URLSearchParams(location.search).get("scenarie");
  if (fraUrl && S[fraUrl]) {
    nr = fraUrl;
    try { localStorage.setItem(NOEGLE, nr); } catch (e) {}
  } else {
    try { nr = localStorage.getItem(NOEGLE); } catch (e) {}
    if (!S[nr]) nr = "1";
  }
  window.SCENARIE_NR = nr;
  window.PROTOTYPE_DATA = S[nr];

  // Knap og boks i headeren
  var inner = document.querySelector(".solution-info-inner");
  if (!inner) return;
  var wrap = document.createElement("div");
  wrap.className = "scenarie-vaelger";
  wrap.innerHTML =
    '<button type="button" class="function-link scenarie-knap" aria-expanded="false" aria-controls="scenarie-boks">' +
      '<svg class="icon-svg" aria-hidden="true" focusable="false"><use href="assets/fds/img/all-svg-icons.svg#tune"></use></svg>' +
      'Scenarie ' + nr + ({ 'klip.html': ' · A', 'klip-b.html': ' · B' }[location.pathname.split('/').pop()] || '') +
    '</button>' +
    '<div class="scenarie-boks" id="scenarie-boks" hidden>' +
      '<p class="scenarie-boks-titel">Vis prototypen som</p>' +
      '<ul class="scenarie-liste"></ul>' +
      '<p class="scenarie-boks-titel mt-5">Klipberegner</p>' +
      '<ul class="scenarie-liste scenarie-versioner"></ul>' +
      '<p class="scenarie-boks-note">Kun til test. Valget huskes på denne enhed.</p>' +
    '</div>';
  inner.appendChild(wrap);

  var knap = wrap.querySelector(".scenarie-knap");
  var boks = wrap.querySelector(".scenarie-boks");
  var liste = wrap.querySelector(".scenarie-liste");
  Object.keys(S).forEach(function (n) {
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.className = "scenarie-valg" + (n === nr ? " valgt" : "");
    a.href = location.pathname + "?scenarie=" + n;
    if (n === nr) a.setAttribute("aria-current", "true");
    a.innerHTML = '<span class="scenarie-valg-titel">' + n + '. ' + S[n].titel + '</span><span class="scenarie-valg-tekst">' + S[n].beskrivelse + '</span>';
    li.appendChild(a);
    liste.appendChild(li);
  });

  // Version A og B af klipberegneren (samme scenarie)
  var VERSIONER = [
    { side: "klip.html", titel: "Version A: Klippekort", tekst: "Ét felt pr. måned, uddannelse for uddannelse." },
    { side: "klip-b.html", titel: "Version B: Klipbjælke", tekst: "Alle 58 klip i én bjælke, inspireret af workshoppen." }
  ];
  var her = location.pathname.split("/").pop();
  var vliste = wrap.querySelector(".scenarie-versioner");
  VERSIONER.forEach(function (v) {
    var li = document.createElement("li");
    var a = document.createElement("a");
    var valgt = her === v.side;
    a.className = "scenarie-valg" + (valgt ? " valgt" : "");
    a.href = v.side + "?scenarie=" + nr;
    if (valgt) a.setAttribute("aria-current", "page");
    a.innerHTML = '<span class="scenarie-valg-titel">' + v.titel + '</span><span class="scenarie-valg-tekst">' + v.tekst + '</span>';
    li.appendChild(a);
    vliste.appendChild(li);
  });

  function luk() { boks.hidden = true; knap.setAttribute("aria-expanded", "false"); }
  knap.addEventListener("click", function (e) {
    e.stopPropagation();
    var aaben = boks.hidden;
    boks.hidden = !aaben;
    knap.setAttribute("aria-expanded", aaben ? "true" : "false");
  });
  document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) luk(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { luk(); knap.focus(); } });
})();

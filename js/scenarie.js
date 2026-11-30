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
      'Scenarie ' + nr + ({ 'klip.html': ' · A', 'klip-b.html': ' · B', 'klip-c.html': ' · C', 'klip-d.html': ' · D', 'klip-e.html': ' · E', 'klip-f.html': ' · F', 'klip-g.html': ' · G', 'fribeloeb.html': ' · A', 'fribeloeb-b.html': ' · B' }[location.pathname.split('/').pop()] || '') +
    '</button>' +
    '<div class="scenarie-boks" id="scenarie-boks" hidden>' +
      '<ul class="scenarie-liste" aria-label="Scenarie"></ul>' +
      '<p class="scenarie-ab" aria-label="Klipberegner"><span>Klip</span></p>' +
      '<p class="scenarie-ab scenarie-ab-fb" aria-label="Fribeløb"><span>Fribeløb</span></p>' +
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
    a.innerHTML = '<span class="scenarie-nr">' + n + '</span>' + (S[n].kort || S[n].titel);
    li.appendChild(a);
    liste.appendChild(li);
  });

  // Version A og B af klipberegneren (samme scenarie)
  var her = location.pathname.split("/").pop();
  var ab = wrap.querySelector(".scenarie-ab");
  [["klip.html", "A", "Version A: klippekort"], ["klip-b.html", "B", "Version B: klipbjælke"], ["klip-c.html", "C", "Version C: klippekort med huller"], ["klip-d.html", "D", "Version D: hvad nu hvis"], ["klip-e.html", "E", "Version E: hvad nu hvis med klippekort"], ["klip-f.html", "F", "Version F: hvad nu hvis med runde klip"], ["klip-g.html", "G", "Version G: klip omsat til tid"]].forEach(function (v) {
    var a = document.createElement("a");
    a.className = "scenarie-ab-valg" + (her === v[0] ? " valgt" : "");
    a.href = v[0] + "?scenarie=" + nr;
    a.textContent = v[1];
    a.setAttribute("aria-label", v[2]);
    if (her === v[0]) a.setAttribute("aria-current", "page");
    ab.appendChild(a);
  });
  var abFb = wrap.querySelector(".scenarie-ab-fb");
  [["fribeloeb.html", "A", "Fribeløb version A: afprøv resten af året"], ["fribeloeb-b.html", "B", "Fribeløb version B: ring og rækker"]].forEach(function (v) {
    var a = document.createElement("a");
    a.className = "scenarie-ab-valg" + (her === v[0] ? " valgt" : "");
    a.href = v[0] + "?scenarie=" + nr;
    a.textContent = v[1];
    a.setAttribute("aria-label", v[2]);
    if (her === v[0]) a.setAttribute("aria-current", "page");
    abFb.appendChild(a);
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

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

  // Scenarievælgeren i headeren er erstattet af demo-baren (js/demo.js), 9. dec. 2026.
})();

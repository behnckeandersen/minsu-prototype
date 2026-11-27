// Fylder forsiden med Frejas data.
(function () {
  var d = window.PROTOTYPE_DATA;
  var ikoner = "assets/fds/img/all-svg-icons.svg#";
  var maaneder = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];
  function dato(iso) { var p = iso.split("-"); return Number(p[2]) + ". " + maaneder[Number(p[1]) - 1] + " " + p[0]; }
  function tekst(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }

  tekst("hilsen", "Hej " + d.bruger.fornavn);

  var statusTekst = {
    "modtaget": ["Modtaget", "badge-info"],
    "under-behandling": ["Under behandling", "badge-warning"],
    "godkendt": ["Godkendt", "badge-success"],
    "afvist": ["Afvist", "badge-error"]
  }[d.ansoegning.status];
  // Når ansøgningen er godkendt, forsvinder boksen fra forsiden.
  if (d.ansoegning.status === "godkendt") {
    var boks = document.getElementById("ansoegning-boks");
    if (boks) boks.parentNode.removeChild(boks);
  }
  var badge = document.getElementById("ansoegning-status");
  if (badge) {
    badge.textContent = statusTekst[0];
    badge.className = "badge " + statusTekst[1];
  }
  tekst("ansoegning-tekst", "Du sendte din ansøgning " + dato(d.ansoegning.sendt) + " til " + d.uddannelse.navn.toLowerCase() + ".");

  tekst("klip-tal", (d.klip.samlet - d.klip.brugt) + " klip tilbage i dag");
  tekst("klip-tekst", d.klip.brugt
    ? "Du har brugt " + d.klip.brugt + " klip på " + d.uddannelse.navn.toLowerCase() + "."
    : "Du har ikke brugt nogen endnu. Din bachelor er normeret til " + d.uddannelse.normeretMaaneder + " klip.");

  var liste = document.getElementById("situationer");
  d.situationer.forEach(function (s) {
    var li = document.createElement("li");
    li.className = "col-12 col-sm-6 col-lg-3";
    li.innerHTML =
      '<a class="card situationskort" href="' + (s.href || ('#situation-' + s.id)) + '">' +
        '<div class="card-content">' +
          '<svg class="icon-svg situationskort-ikon" aria-hidden="true" focusable="false"><use href="' + ikoner + s.ikon + '"></use></svg>' +
          '<h3 class="card-heading">' + s.titel + '</h3>' +
          '<p>' + s.tekst + '</p>' +
        '</div>' +
        '<svg class="icon-svg card-icon" aria-hidden="true" focusable="false"><use href="' + ikoner + 'arrow-forward"></use></svg>' +
      '</a>';
    liste.appendChild(li);
  });
})();

(function () {
  "use strict";
  var installed = false;
  function install() {
    if (installed || typeof window.founderDashboard !== "function") return;
    installed = true;
    var original = window.founderDashboard;
    window.founderDashboard = function () {
      var html = original.apply(this, arguments);
      if (!window.me || !window.me.id || !window.malAdminAuthorized) return html;
      window.setTimeout(function () {
        var panel = document.getElementById("malFounderMonetizationPanel");
        if (panel) window.malFounderMonetizationRefresh();
      }, 0);
      return html +
        '<section class="card" id="malFounderMonetizationPanel" style="margin:14px 0">' +
          '<span class="ml-auth-kicker">MONÉTISATION · ESPACE FONDATEUR</span>' +
          '<h3 style="margin:6px 0">Publicités et partenariats</h3>' +
          '<p class="note">Suivi des campagnes sponsorisées, sans publicité dans les conversations privées. Les chiffres ci-dessous mesurent les événements, pas les paiements reçus.</p>' +
          '<div class="g2" style="margin:12px 0">' +
            '<label>Du <input type="date" id="malMonetizationFrom"></label>' +
            '<label>Au <input type="date" id="malMonetizationTo"></label>' +
          '</div>' +
          '<button class="b1 big" style="width:100%" onclick="malFounderMonetizationRefresh()">Actualiser les statistiques</button>' +
          '<div id="malFounderMonetizationResults" aria-live="polite" style="margin-top:12px"><p class="note">Chargement des statistiques…</p></div>' +
        '</section>';
    };
    window.malFounderMonetizationRefresh = async function () {
      var target = document.getElementById("malFounderMonetizationResults");
      if (!target) return;
      if (!window.me || !window.me.id || !window.malAdminAuthorized || !window.sb) {
        target.innerHTML = '<p class="err">Accès refusé.</p>';
        return;
      }
      var fromValue = (document.getElementById("malMonetizationFrom") || {}).value || "";
      var toValue = (document.getElementById("malMonetizationTo") || {}).value || "";
      var from = fromValue ? new Date(fromValue + "T00:00:00").toISOString() : null;
      var to = null;
      if (toValue) { var end = new Date(toValue + "T00:00:00"); end.setDate(end.getDate() + 1); to = end.toISOString(); }
      if (from && to && from >= to) { target.innerHTML = '<p class="err">Vérifie la période.</p>'; return; }
      target.innerHTML = '<p class="note">Chargement…</p>';
      try {
        var response = await window.sb.rpc("founder_monetization_overview", {p_from:from,p_to:to});
        if (!response || response.error || !response.data) throw new Error("unavailable");
        var data = response.data, campaigns = Array.isArray(data.campaigns) ? data.campaigns : [];
        var impressions = Number(data.impressions || 0), clicks = Number(data.clicks || 0);
        var ctr = impressions ? (clicks / impressions * 100).toFixed(2) + " %" : "0 %";
        var rows = campaigns.length ? campaigns.map(function (c) {
          return '<article class="card" style="margin-top:8px"><b>' + escapeHtml(c.title || "Campagne") + '</b>' +
            '<p class="note">' + escapeHtml(c.status || "") + ' · ' + Number(c.impressions || 0).toLocaleString("fr-FR") +
            ' impressions · ' + Number(c.clicks || 0).toLocaleString("fr-FR") + ' clics</p></article>';
        }).join("") : '<p class="note">Aucune campagne sponsorisée enregistrée pour le moment.</p>';
        target.innerHTML =
          '<div class="g2">' +
            '<article class="card"><span class="note">Campagnes actives</span><h2>' + Number(data.active_campaigns || 0) + '</h2></article>' +
            '<article class="card"><span class="note">Impressions</span><h2>' + impressions.toLocaleString("fr-FR") + '</h2></article>' +
            '<article class="card"><span class="note">Clics</span><h2>' + clicks.toLocaleString("fr-FR") + '</h2></article>' +
            '<article class="card"><span class="note">Taux de clics</span><h2>' + ctr + '</h2></article>' +
          '</div><h4>Campagnes</h4>' + rows +
          '<p class="note" style="margin-top:12px">' + escapeHtml(data.revenue_note || "") + '</p>';
      } catch (error) {
        target.innerHTML = '<p class="err">Statistiques indisponibles. Vérifie que la migration de monétisation est installée.</p>';
      }
    };
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  window.addEventListener("malachite:founder-dashboard-ready", install);
  install();
  var attempts = 0;
  var timer = window.setInterval(function () {
    install();
    if (installed || ++attempts > 40) window.clearInterval(timer);
  }, 250);
})();

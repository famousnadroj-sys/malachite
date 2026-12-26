(function () {
  "use strict";
  var installed = false;
  var campaignsLoaded = false, campaignsLoading = false, campaignsCache = [];
  function visitorKey() {
    try {
      var key = sessionStorage.getItem("malachite-ad-session");
      if (!key) {
        key = window.crypto && crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,function(c){var r=Math.random()*16|0;return (c==="x"?r:(r&3|8)).toString(16)});
        sessionStorage.setItem("malachite-ad-session",key);
      }
      return key;
    } catch (e) { return null; }
  }
  window.malTrackAdEvent = function (campaignId, eventType) {
    if (!window.sb || !campaignId || !/^(impression|click)$/.test(eventType)) return Promise.resolve();
    var key = visitorKey();
    if (!key) return Promise.resolve();
    return window.sb.rpc("track_malachite_ad_event",{p_campaign_id:campaignId,p_event_type:eventType,p_visitor_key:key})
      .then(function(r){if(r&&r.error)console.warn("Suivi sponsorisé indisponible",r.error);})
      .catch(function(){});
  };
  function safeText(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]});
  }
  function sponsoredHtml() {
    if (!campaignsCache.length) return "";
    return '<section class="mal-sponsored-feed" aria-label="Contenus sponsorisés">' +
      campaignsCache.map(function(c){
        var link = /^https?:\/\//i.test(c.lien || "") ? c.lien : "";
        return '<article class="card mal-sponsored-card" data-mal-sponsored="' + safeText(c.id) + '">' +
          '<div class="ml-auth-kicker">CONTENU SPONSORISÉ</div><h3>' + safeText(c.titre) + '</h3>' +
          '<p>' + safeText(c.description) + '</p>' +
          (link ? '<a href="' + safeText(link) + '" target="_blank" rel="noopener noreferrer" onclick="malTrackAdEvent(\'' + safeText(c.id) + '\',\'click\')">En savoir plus →</a>' : '') +
        '</article>';
      }).join("") + '</section>';
  }
  function observeSponsored() {
    if (!("IntersectionObserver" in window)) return;
    document.querySelectorAll("[data-mal-sponsored]:not([data-mal-observed])").forEach(function(el){
      el.setAttribute("data-mal-observed","1");
      var id=el.getAttribute("data-mal-sponsored"),timer=null;
      var observer=new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(entry.isIntersecting && entry.intersectionRatio>=0.5 && !el.getAttribute("data-mal-impression")){
            if(!timer) timer=window.setTimeout(function(){
              if(el.isConnected){el.setAttribute("data-mal-impression","1");window.malTrackAdEvent(id,"impression");}
              observer.disconnect();
            },1000);
          } else if(timer){window.clearTimeout(timer);timer=null;}
        });
      },{threshold:[0.5]});
      observer.observe(el);
    });
  }
  function loadCampaigns() {
    if (campaignsLoaded || campaignsLoading || !window.sb) return;
    campaignsLoading = true;
    window.sb.rpc("malachite_active_sponsored_campaigns",{p_placement:"discover_top"})
      .then(function(r){campaignsCache = !r.error && Array.isArray(r.data) ? r.data : [];})
      .catch(function(){campaignsCache=[];})
      .then(function(){
        campaignsLoaded=true;campaignsLoading=false;
        if(window.me && window.tab==="home" && typeof originalDraw==="function"){ originalDraw(true); window.requestAnimationFrame(observeSponsored); }
      });
  }
  var originalHome = window.home, originalDraw = window.draw;
  if (typeof originalHome === "function") {
    window.home = function () {
      var html=originalHome.apply(this,arguments),slot=sponsoredHtml();
      if(slot) html=html.replace('<section class="mal-connection-guide"',slot+'<section class="mal-connection-guide"');
      return html;
    };
  }
  if (typeof originalDraw === "function") {
    window.draw = function () {
      var result=originalDraw.apply(this,arguments);
      if(window.me && window.tab==="home" && !campaignsLoaded) loadCampaigns();
      if(window.tab==="home") window.requestAnimationFrame(observeSponsored);
      return result;
    };
  }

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
          '<div class="card" style="margin:12px 0"><b>Créer une annonce partenaire</b>' +
          '<label>Titre <input id="malSponsorTitle" maxlength="90" placeholder="Ex. Restaurant partenaire"></label>' +
          '<label>Description <textarea id="malSponsorDescription" maxlength="500" rows="3" placeholder="Présentez brièvement le partenaire"></textarea></label>' +
          '<label>Lien du partenaire <input id="malSponsorLink" type="url" placeholder="https://..."></label>' +
          '<button class="b1" style="width:100%;margin-top:8px" onclick="malFounderCreateCampaign()">Enregistrer en brouillon</button>' +
          '<p class="note">Une annonce reste en brouillon jusqu’à son activation manuelle après accord avec le partenaire.</p></div>' +
          '<div class="g2" style="margin:12px 0">' +
            '<label>Du <input type="date" id="malMonetizationFrom"></label>' +
            '<label>Au <input type="date" id="malMonetizationTo"></label>' +
          '</div>' +
          '<button class="b1 big" style="width:100%" onclick="malFounderMonetizationRefresh()">Actualiser les statistiques</button>' +
          '<div id="malFounderMonetizationResults" aria-live="polite" style="margin-top:12px"><p class="note">Chargement des statistiques…</p></div>' +
        '</section>';
    };

    window.malFounderCreateCampaign = async function () {
      var title=document.getElementById("malSponsorTitle"),description=document.getElementById("malSponsorDescription"),link=document.getElementById("malSponsorLink");
      if(!title||!description||!link)return;
      var parsedLink; try { parsedLink = new URL(link.value.trim()); } catch (e) { parsedLink = null; }
      if(!title.value.trim()||!description.value.trim()||!parsedLink||!/^https?:$/.test(parsedLink.protocol)){alert("Complète le titre, la description et un lien https:// valide.");return;}
      try{
        var r=await window.sb.rpc("founder_create_sponsored_campaign",{p_titre:title.value.trim(),p_description:description.value.trim(),p_lien:link.value.trim()});
        if(r.error)throw r.error;
        title.value="";description.value="";link.value="";
        window.malFounderMonetizationRefresh();
      }catch(e){alert("Impossible d’enregistrer cette annonce. Vérifie les champs et réessaie.");}
    };
    window.malFounderRecordCampaignRevenue = async function () {
      if (!window.me || !window.me.id || !window.malAdminAuthorized || !window.sb) return;
      var campaign = document.getElementById("malSponsorPaymentCampaign");
      var amount = document.getElementById("malSponsorPaymentAmount");
      var currency = document.getElementById("malSponsorPaymentCurrency");
      var reference = document.getElementById("malSponsorPaymentReference");
      var notes = document.getElementById("malSponsorPaymentNotes");
      if (!campaign || !amount || !currency || !reference) return;
      var numericAmount = Number(amount.value);
      if (!campaign.value || !Number.isFinite(numericAmount) || numericAmount <= 0 || reference.value.trim().length < 3) {
        alert("Choisis une campagne, indique le montant réellement reçu et sa référence de paiement.");
        return;
      }
      try {
        var result = await window.sb.rpc("founder_record_campaign_revenue", {
          p_campaign_id: campaign.value,
          p_amount: numericAmount,
          p_currency: currency.value,
          p_reference: reference.value.trim(),
          p_notes: notes ? notes.value.trim() : ""
        });
        if (result.error) throw result.error;
        amount.value = "";
        reference.value = "";
        if (notes) notes.value = "";
        window.malFounderMonetizationRefresh();
      } catch (error) {
        alert("Paiement non enregistré. Vérifie la référence (non déjà utilisée) et réessaie.");
      }
    };
    window.malFounderSetCampaignStatus = async function (id,status) {
      if(!window.me||!window.malAdminAuthorized)return;
      try{
        var r=await window.sb.rpc("founder_set_sponsored_campaign_status",{p_campaign_id:id,p_status:status});
        if(r.error)throw r.error;
        window.malFounderMonetizationRefresh();
      }catch(e){alert("Impossible de modifier le statut de cette annonce.");}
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
        var revenue = Array.isArray(data.confirmed_revenue) ? data.confirmed_revenue : [];
        var revenueLabel = revenue.length ? revenue.map(function (r) {
          return escapeHtml(r.currency) + " " + Number(r.amount || 0).toLocaleString("fr-FR", {minimumFractionDigits:2,maximumFractionDigits:2});
        }).join(" · ") : "Aucun paiement sponsorisé confirmé";
        var campaignOptions = campaigns.map(function (c) {
          return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.title || "Campagne") + '</option>';
        }).join("");
        var rows = campaigns.length ? campaigns.map(function (c) {
          var paid = Array.isArray(c.confirmed_revenue) ? c.confirmed_revenue.map(function (r) {
            return escapeHtml(r.currency) + " " + Number(r.amount || 0).toLocaleString("fr-FR", {minimumFractionDigits:2,maximumFractionDigits:2});
          }).join(" · ") : "Aucun paiement confirmé";
          return '<article class="card" style="margin-top:8px"><b>' + escapeHtml(c.title || "Campagne") + '</b>' +
            '<p class="note">' + escapeHtml(c.status || "") + ' · ' + Number(c.impressions || 0).toLocaleString("fr-FR") +
            ' impressions · ' + Number(c.clicks || 0).toLocaleString("fr-FR") + ' clics</p>' +
            '<p class="note">Recettes confirmées : ' + paid + '</p>' +
            '<button type="button" data-id="' + escapeHtml(c.id) + '" data-status="' + (c.status === "active" ? "pause" : "active") + '" onclick="malFounderSetCampaignStatus(this.dataset.id,this.dataset.status)">' +
            (c.status === "active" ? "Mettre en pause" : "Activer") + '</button></article>';
        }).join("") : '<p class="note">Aucune campagne sponsorisée enregistrée pour le moment.</p>';
        var paymentForm = campaigns.length ?
          '<section class="card" style="margin:12px 0"><b>Enregistrer un paiement partenaire reçu</b>' +
          '<p class="note">À utiliser uniquement après vérification de l’encaissement réel.</p>' +
          '<label>Campagne <select id="malSponsorPaymentCampaign">' + campaignOptions + '</select></label>' +
          '<div class="g2"><label>Montant reçu <input id="malSponsorPaymentAmount" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00"></label>' +
          '<label>Devise <select id="malSponsorPaymentCurrency"><option value="USD">USD</option><option value="CDF">CDF</option></select></label></div>' +
          '<label>Référence du paiement <input id="malSponsorPaymentReference" maxlength="100" placeholder="Référence bancaire ou reçu"></label>' +
          '<label>Note (facultatif) <input id="malSponsorPaymentNotes" maxlength="500" placeholder="Partenaire, période…"></label>' +
          '<button type="button" class="b1" style="width:100%;margin-top:8px" onclick="malFounderRecordCampaignRevenue()">Confirmer le paiement reçu</button></section>' : "";
        target.innerHTML =
          '<div class="g2">' +
            '<article class="card"><span class="note">Campagnes actives</span><h2>' + Number(data.active_campaigns || 0) + '</h2></article>' +
            '<article class="card"><span class="note">Impressions</span><h2>' + impressions.toLocaleString("fr-FR") + '</h2></article>' +
            '<article class="card"><span class="note">Clics</span><h2>' + clicks.toLocaleString("fr-FR") + '</h2></article>' +
            '<article class="card"><span class="note">Taux de clics</span><h2>' + ctr + '</h2></article>' +
          '</div><section class="card" style="margin:12px 0"><span class="note">Recettes sponsorisées confirmées</span><h3>' + revenueLabel + '</h3></section>' +
          paymentForm + '<h4>Campagnes</h4>' + rows +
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

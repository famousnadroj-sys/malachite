/* Malachite AI Manager — secure admin copilot and live operational overview. */
(function () {
  "use strict";
  if (window.__malAiManagerUiLoaded) return;
  window.__malAiManagerUiLoaded = true;
  var history = [], historyUserId = null, busy = false, busyUserId = null, chatGeneration = 0, dashboardBusy = false, dashboardBusyUserId = null, dashboardGeneration = 0, lastDashboard = null, lastDashboardUserId = null, lastDashboardAt = 0, operationsGeneration = 0;
  function currentAdminUserId(){return window.me&&window.me.id||null;}
  function isCurrentAdminUser(id){return !!id&&currentAdminUserId()===id;}
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function metric(label, value, hint, icon) {
    return '<div class="mal-ai-metric"><span>'+icon+'</span><div><small>'+label+'</small><b>'+esc(value == null ? "—" : value)+'</b><em>'+hint+'</em></div></div>';
  }
  function renderMessages() {
    var box = document.getElementById("malAiMessages");
    if (!box) return;
    box.innerHTML = history.length ? history.map(function (m) {
      return '<div class="mal-ai-msg '+(m.role === "user" ? "user" : "assistant")+'"><small>'+(m.role === "user" ? "VOUS" : "MALACHITE AI")+'</small><div>'+esc(m.text)+'</div></div>';
    }).join("") : '<div class="mal-ai-empty"><b>Bonjour, je suis ton copilote Malachite.</b><p>Je surveille les indicateurs et dossiers via le worker planifié. Je peux consulter les paiements en attente, examiner un paiement, rejeter un paiement en attente sur ordre explicite, traiter le support et examiner les signalements. La confirmation d’encaissement Airtel/Orange exige encore une intégration officielle.</p></div>';
    box.scrollTop = box.scrollHeight;
  }
  window.aiManagerPreview = function () {
    return '<section class="mal-ai-shell">'+
      '<div class="mal-ai-head"><div class="mal-ai-orb">✦</div><div class="mal-ai-heading"><b>Malachite AI Manager</b><small>SUPERVISION OPÉRATIONNELLE · ADMINISTRATEUR</small></div><button class="mal-ai-refresh" type="button" onclick="malAiLoadDashboard(true)" title="Actualiser les indicateurs">↻</button></div>'+
      '<div class="mal-ai-status" id="malAiState"><i></i><span>Connexion sécurisée · chargement des indicateurs…</span></div>'+
      '<div class="mal-ai-section-title"><b>Vue d’ensemble</b><small id="malAiUpdated">Indicateurs agrégés</small></div>'+
      '<div class="mal-ai-metrics" id="malAiMetrics"><div class="mal-ai-skeleton"></div><div class="mal-ai-skeleton"></div><div class="mal-ai-skeleton"></div><div class="mal-ai-skeleton"></div></div>'+
      '<div class="mal-ai-section-title"><b>Centre des opérations</b><small>Informations administrateur · actualisation manuelle</small></div>'+
      '<div class="mal-ai-ops-actions"><button type="button" onclick="malAiLoadOperations()">↻ Actualiser les dossiers</button></div>'+
      '<div id="malAiOperations" class="mal-ai-operations"><p class="mal-ai-loading">Chargement des dossiers de gestion…</p></div>'+
      '<div class="mal-ai-section-title"><b>Conseils automatiques</b><small>Basés sur les chiffres réels</small></div><div id="malAiInsights" class="mal-ai-insights">Chargement des priorités…</div><div class="mal-ai-section-title"><b>Actions rapides</b><small>Surveillance automatique et alertes</small></div>'+
      '<div class="mal-ai-quick">'+
      '<button type="button" onclick="malAiQuickPrompt(\'Prépare mon briefing quotidien à partir des indicateurs actuels. Donne-moi les trois priorités et les risques à surveiller.\')">☀️ Briefing du jour</button>'+
      '<button type="button" onclick="malAiQuickPrompt(\'Liste les paiements en attente\')">💳 Paiements</button>'+
      '<button type="button" onclick="malAiQuickPrompt(\'Aide-moi à prioriser les signalements et les demandes de support sans prendre de décision à ma place.\')">🛡️ Sécurité & support</button>'+
      '<button type="button" onclick="malAiQuickPrompt(\'Propose cinq améliorations concrètes pour augmenter la qualité des profils, la confiance et la rétention des membres.\')">📈 Croissance</button>'+
      '</div>'+
      '<div class="mal-ai-section-title"><b>Assistant intelligent</b><small>Réponses en français</small></div>'+
      '<div id="malAiMessages" class="mal-ai-messages" aria-live="polite"></div>'+
      '<label class="mal-ai-input-label">Ton message<textarea id="malAiPrompt" rows="3" maxlength="2000" placeholder="Ex. Fais le point sur les risques et les priorités de Malachite…"></textarea></label>'+
      '<button id="malAiSend" class="mal-ai-send" type="button" onclick="malAiSendMessage()"><span>Envoyer à Malachite AI</span><b>↗</b></button>'+
      '<p class="mal-ai-footnote">🔒 Accès administrateur. Commandes : « liste les paiements en attente », « examine paiement 123 », « rejette paiement 123 motif ... » (uniquement en attente), « résous le ticket support 12 », « réponds au ticket support 12 : [texte] » (brouillon non envoyé), « examine le signalement 4 », « suspends le membre [UUID] pour [motif] », « réactive le membre [UUID] ». Aucun paiement ne peut être marqué encaissé sans confirmation officielle Airtel/Orange.</p>'+
      '</section>';
  };
  window.malAiLoadDashboard = async function (force) {
    var root = document.getElementById("malAiMetrics");
    var state = document.getElementById("malAiState");
    var updated = document.getElementById("malAiUpdated");
    var userId=currentAdminUserId();
    if (!userId || !root) return;
    if (dashboardBusy && dashboardBusyUserId===userId) return;
    if (!force && lastDashboard && lastDashboardUserId===userId && Date.now() - lastDashboardAt < 20000) return;
    var requestGeneration=++dashboardGeneration;
    dashboardBusy=true;dashboardBusyUserId=userId;
    if (!window.sb || !sb.functions || !sb.functions.invoke) {
      if (state) state.innerHTML = '<i class="bad"></i><span>Connexion Supabase indisponible.</span>';
      return;
    }
    try {
      var result = await sb.functions.invoke("malachite-ai-manager", {body:{action:"dashboard"}});
      if (!isCurrentAdminUser(userId) || requestGeneration!==dashboardGeneration) return;
      if (result.error) {
        var detail = result.data && result.data.error;
        if (state) state.innerHTML = '<i class="bad"></i><span>'+esc(detail === "admin_only" ? "Accès réservé à l’administrateur." : "Indicateurs indisponibles. Vérifie la connexion.")+'</span>';
        root.innerHTML = '<p class="mal-ai-error">Impossible de charger les indicateurs.</p>';
        return;
      }
      var d = result.data && result.data.metrics;
      if (!d) throw new Error("Indicateurs non reçus.");
      lastDashboard = d;lastDashboardUserId=userId;
      root.innerHTML =
        metric("Membres",d.members,"Total des profils","👥")+
        metric("Nouveaux · 7 jours",d.new_members_7d,"Inscriptions récentes","✨")+
        metric("Premium actifs",d.premium_active,"Abonnements en cours","⭐")+
        metric("Paiements à vérifier",d.pending_payments,"À traiter manuellement","💳")+
        metric("Signalements nouveaux",d.new_reports,"À examiner","🛡️")+
        metric("Support ouvert",d.open_support,"Demandes en cours","💬")+
        metric("Comptes suspendus",d.suspended_members,"État actuel","⛔")+
        metric("Avis des membres",d.member_reviews,"Notes et commentaires","⭐")+
        metric("Blocages",d.member_blocks,"Entre membres","🚫");
      if (state) state.innerHTML = '<i class="'+(d.ai_ready ? "good" : "warn")+'"></i><span>'+(d.ai_ready ? "Tableau connecté · moteur IA prêt" : "Tableau connecté · clé du moteur IA à configurer")+'</span>';
      var insightBox=document.getElementById("malAiInsights");
      if(insightBox){
        var tips=[];
        if(d.pending_payments>0)tips.push(["À vérifier",d.pending_payments+" paiement(s) attendent un contrôle manuel.","💳"]);
        if(d.new_reports>0)tips.push(["Priorité sécurité",d.new_reports+" signalement(s) sont nouveaux. Examine les cas avant toute sanction.","🛡️"]);
        if(d.open_support>0)tips.push(["Service membres",d.open_support+" demande(s) de support sont ouvertes.","💬"]);
        if(d.new_members_7d>0)tips.push(["Acquisition",d.new_members_7d+" nouveau(x) profil(s) sur les 7 derniers jours. Surveille la qualité des profils et l’accueil.","✨"]);
        if(!tips.length)tips.push(["Tout est calme","Aucun paiement en attente, signalement nouveau ou ticket de support ouvert n’a été détecté dans les indicateurs disponibles.","✓"]);
        insightBox.innerHTML=tips.map(function(t){return '<div class="mal-ai-insight"><span>'+t[2]+'</span><div><b>'+esc(t[0])+'</b><p>'+esc(t[1])+'</p></div></div>'}).join("");
      }
      if (updated) updated.textContent = "Actualisé à "+new Date(d.generated_at).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
      window.malAiLoadOperations();
    } catch (e) {
      if (!isCurrentAdminUser(userId) || requestGeneration!==dashboardGeneration) return;
      if (state) state.innerHTML = '<i class="bad"></i><span>Erreur de chargement des indicateurs.</span>';
      root.innerHTML = '<p class="mal-ai-error">'+esc(e.message || "Erreur inconnue")+'</p>';
    } finally {
      if(requestGeneration===dashboardGeneration){dashboardBusy=false;dashboardBusyUserId=null;}
    }
  };
  window.malAiQuickPrompt = function (value) {
    var input = document.getElementById("malAiPrompt");
    if (!input) return;
    input.value = value;
    window.malAiSendMessage();
  };
  window.malAiSendMessage = async function () {
    var input = document.getElementById("malAiPrompt");
    var state = document.getElementById("malAiState");
    var button = document.getElementById("malAiSend");
    var userId=currentAdminUserId();
    if (!userId || !input || !button || (busy && busyUserId===userId)) return;
    if(historyUserId!==userId){history=[];historyUserId=userId;renderMessages();}
    var requestGeneration=++chatGeneration;
    var message = input.value.trim();
    if (message.length < 2 || message.length > 2000) {
      if (state) state.innerHTML = '<i class="warn"></i><span>Écris un message de 2 à 2 000 caractères.</span>';
      return;
    }
    if (!window.sb || !sb.functions || !sb.functions.invoke) {
      if (state) state.innerHTML = '<i class="bad"></i><span>Connexion au serveur indisponible.</span>';
      return;
    }
    busy = true; busyUserId=userId; button.disabled = true; button.innerHTML = '<span>Analyse en cours…</span><b>•••</b>';
    history.push({role:"user",text:message}); input.value = ""; renderMessages();
    try {
      var conversation = history.slice(-9,-1).map(function(m){return {role:m.role==="assistant"?"model":"user",text:m.text}});
      var result = await sb.functions.invoke("malachite-ai-manager", {body:{action:"chat",message:message,history:conversation}});
      if(!isCurrentAdminUser(userId)||requestGeneration!==chatGeneration)return;
      var detail = result.data && result.data.error;
      if (result.error && !detail && result.error.context && typeof result.error.context.clone === "function") {
        try { var errorPayload = await result.error.context.clone().json(); if(!isCurrentAdminUser(userId)||requestGeneration!==chatGeneration)return; detail = errorPayload && errorPayload.error; } catch (_) {}
      }
      if (result.error) {
        if (detail === "ai_provider_not_configured") throw new Error("Le tableau de gestion fonctionne, mais le moteur de réponse nécessite encore la clé GEMINI_API_KEY dans les secrets Supabase.");
        if (detail === "admin_only") throw new Error("Accès réservé au compte administrateur.");
        if (detail === "rate_limited") throw new Error("Limite temporaire atteinte. Attends une minute avant de réessayer.");
        throw new Error("Le moteur IA n’a pas répondu. Vérifie la configuration et réessaie.");
      }
      var answer = result.data && result.data.reply;
      if (!answer) throw new Error("Le service n’a pas retourné de réponse exploitable.");
      history.push({role:"assistant",text:answer});
      if (state) state.innerHTML = '<i class="good"></i><span>Analyse terminée · surveillance automatique active · actions sensibles protégées</span>';
    } catch (e) {
      if(!isCurrentAdminUser(userId)||requestGeneration!==chatGeneration)return;
      history.push({role:"assistant",text:"Je ne peux pas encore répondre : "+(e && e.message ? e.message : "service indisponible")});
      if (state) state.innerHTML = '<i class="warn"></i><span>Moteur IA à vérifier</span>';
    } finally {
      if(requestGeneration===chatGeneration){busy=false;busyUserId=null;button.disabled=false;button.innerHTML='<span>Envoyer à Malachite AI</span><b>↗</b>';renderMessages();}
    }
  };

  window.malAiLoadOperations = async function () {
    var root=document.getElementById("malAiOperations"),userId=currentAdminUserId();
    if(!userId||!root || !window.sb || !sb.functions || !sb.functions.invoke) return;
    var requestGeneration=++operationsGeneration;
    root.innerHTML='<p class="mal-ai-loading">Actualisation des dossiers…</p>';
    try{
      var result=await sb.functions.invoke("malachite-ai-manager",{body:{action:"operations"}});
      if(!isCurrentAdminUser(userId)||requestGeneration!==operationsGeneration)return;
      if(result.error || !result.data || !result.data.operations) throw new Error("Dossiers non accessibles. Vérifie la connexion administrateur.");
      var o=result.data.operations;
      function group(title,rows,render){
        return '<section class="mal-ai-op-group"><h4>'+esc(title)+' <span>'+rows.length+' élément(s) récents</span></h4>'+
          (rows.length?rows.map(render).join(""):'<p class="mal-ai-op-empty">Aucun élément à afficher.</p>')+'</section>';
      }
      function item(title,sub,tag){return '<div class="mal-ai-op-item"><b>'+esc(title)+'</b><span>'+esc(sub||"")+'</span>'+(tag?'<span class="mal-ai-op-tag">'+esc(tag)+'</span>':"")+'</div>'}
      root.innerHTML=
        group("Historique des paiements",o.payments||[],function(x){return item("#"+x.id+" · "+x.offre,"Statut : "+x.statut+" · "+(x.operateur||"opérateur non précisé")+" · "+new Date(x.created_at).toLocaleString("fr-FR"),x.admin_reason||"")})+
        group("Signalements",o.reports||[],function(x){return item("Signalement #"+x.id,x.motif+" · "+new Date(x.created_at).toLocaleString("fr-FR"),x.statut)})+
        group("Comptes suspendus",o.suspensions||[],function(x){return item("Compte "+String(x.user_id).slice(0,8)+"…",x.motif+" · depuis "+new Date(x.depuis).toLocaleDateString("fr-FR"),"Suspendu")})+
        group("Blocages entre membres",o.blocks||[],function(x){return item(String(x.user_id).slice(0,8)+"… a bloqué "+String(x.cible).slice(0,8)+"…",new Date(x.created_at).toLocaleString("fr-FR"),"Blocage utilisateur")})+
        group("Avis et commentaires",o.reviews||[],function(x){return item((x.note||"—")+"/5 · "+(x.categorie||"Avis"),x.message+" · "+new Date(x.created_at).toLocaleDateString("fr-FR"),"Avis membre")})+
        group("Demandes de support",o.support||[],function(x){return item(x.sujet,x.message+" · "+new Date(x.created_at).toLocaleDateString("fr-FR"),x.statut+" · "+x.categorie)})+
        group("Alertes automatiques Malachite AI",o.alerts||[],function(x){return item(x.title, "Détectée : "+new Date(x.first_seen_at).toLocaleString("fr-FR")+" · dernière détection : "+new Date(x.last_seen_at).toLocaleString("fr-FR")+" · éléments : "+((x.details&&x.details.count)||0),x.status==="open"?"Ouverte · "+x.severity:"Résolue")})+
        group("File de tâches IA — validation humaine",o.review_queue||[],function(x){var a=x.details&&x.details.automation||{};var extra=a.recommendation||"Analyse automatique en attente";if(a.response_draft)extra+=" · Brouillon : "+a.response_draft;var html=item(x.title,"Dossier #"+x.record_id+" · "+new Date(x.created_at).toLocaleString("fr-FR")+" · "+extra,x.status==="awaiting_human"?"Préparé · validation requise · risque "+x.risk_level:x.status+" · "+x.task_type);if(x.status==="awaiting_human"&&x.task_type==="support_review")html+='<div class="mal-ai-task-actions"><button type="button" onclick="malAiReviewTask('+Number(x.id)+',\'approve\')">Valider le brouillon</button><button type="button" onclick="malAiReviewTask('+Number(x.id)+',\'reject\')">Refuser</button></div>';return html});
      var stamp=document.getElementById("malAiUpdated");
      if(stamp)stamp.textContent="Dossiers actualisés à "+new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
    }catch(e){if(!isCurrentAdminUser(userId)||requestGeneration!==operationsGeneration)return;root.innerHTML='<p class="mal-ai-error">'+esc(e.message||"Erreur de chargement des dossiers.")+'</p>';}
  };

  window.malAiReviewTask = async function(taskId, decision) {
    var userId=currentAdminUserId();
    if (!userId || !window.sb || !sb.functions || !sb.functions.invoke) { window.alert("Connexion administrateur indisponible."); return; }
    try {
      var result = await sb.functions.invoke("malachite-ai-manager",{body:{action:"review_task",task_id:Number(taskId),decision:decision}});
      if(!isCurrentAdminUser(userId))return;
      if (result.error || !result.data || !result.data.ok) {
        var reason=result.data&&result.data.error;
        window.alert(reason==="task_not_reviewable"?"Ce dossier a déjà été traité.":"Impossible de valider ce dossier. Actualise et réessaie.");
        return;
      }
      window.alert(decision==="approve"?"Brouillon approuvé. Le travailleur Malachite l’enregistrera dans le dossier support lors de son prochain passage.":"Dossier refusé.");
      window.malAiLoadOperations();
    } catch (_) { if(isCurrentAdminUser(userId))window.alert("Erreur de connexion lors de la validation."); }
  };
  var originalDraw = window.draw;
  if (typeof originalDraw === "function") {
    window.draw = function () {
      var result = originalDraw.apply(this, arguments);
      if (typeof tab !== "undefined" && tab === "adm" && document.getElementById("malAiMetrics")) {
        window.malAiLoadDashboard();
      }
      return result;
    };
  }
  var style = document.createElement("style");
  style.textContent = `
  .mal-ai-shell{margin:0 0 18px;padding:16px;border:1px solid #f0c4d5;border-radius:23px;background:linear-gradient(145deg,#fff 0%,#fff7fa 55%,#f8f3ff 100%);box-shadow:0 14px 38px rgba(105,34,63,.08);display:grid;gap:14px}
  .mal-ai-head{display:flex;align-items:center;gap:11px}.mal-ai-orb{width:46px;height:46px;display:grid;place-items:center;border-radius:16px;color:white;font-size:24px;background:linear-gradient(145deg,#d81b60,#8f55bd);box-shadow:0 7px 18px #d81b6030}.mal-ai-heading{display:grid;gap:2px;flex:1}.mal-ai-heading b{font-size:17px}.mal-ai-heading small{font-size:10px;letter-spacing:.09em;color:#916578;font-weight:800}.mal-ai-refresh{width:39px;height:39px;border-radius:13px;background:#fff;border:1px solid #f0d3df;color:#9b3b65;font-size:22px;padding:0}
  .mal-ai-status{display:flex;align-items:center;gap:8px;font-size:12px;color:#785467;background:#fff;border:1px solid #f3dce5;border-radius:12px;padding:10px}.mal-ai-status i{width:8px;height:8px;border-radius:50%;background:#d6a13c;flex:none}.mal-ai-status i.good{background:#1eaa70}.mal-ai-status i.bad{background:#d34c62}.mal-ai-status i.warn{background:#d6a13c}
  .mal-ai-section-title{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.mal-ai-section-title b{font-size:14px}.mal-ai-section-title small{font-size:10px;color:#987486;text-align:right}
  .mal-ai-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.mal-ai-metric{min-width:0;display:flex;gap:9px;align-items:center;background:rgba(255,255,255,.9);border:1px solid #f1dce4;border-radius:14px;padding:10px}.mal-ai-metric>span{font-size:21px}.mal-ai-metric>div{display:grid;min-width:0}.mal-ai-metric small{font-size:10px;color:#8b6a79}.mal-ai-metric b{font-size:20px;line-height:1.2;color:#3d1b2b}.mal-ai-metric em{font-size:9px;font-style:normal;color:#a18793}.mal-ai-skeleton{height:66px;border-radius:14px;background:linear-gradient(90deg,#f8eaf0,#fff,#f8eaf0);background-size:200% 100%;animation:malAiShimmer 1.2s linear infinite}@keyframes malAiShimmer{to{background-position:-200% 0}}
  .mal-ai-insights{display:grid;gap:7px}.mal-ai-insight{display:flex;gap:9px;align-items:flex-start;padding:10px;border:1px solid #f0dce4;background:#fff;border-radius:12px}.mal-ai-insight>span{font-size:18px}.mal-ai-insight b{font-size:11px;color:#643349}.mal-ai-insight p{font-size:11px;color:#866b78;margin:2px 0 0;line-height:1.4}.mal-ai-quick{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mal-ai-quick button{font-size:11px;padding:10px 8px;background:#fff;border:1px solid #ecd4df;color:#70374f;line-height:1.35;text-align:left;min-height:44px}.mal-ai-messages{display:grid;gap:9px;max-height:330px;overflow:auto;padding:11px;background:#fff;border:1px solid #efd9e3;border-radius:15px;min-height:96px}.mal-ai-empty{color:#6d4a5a;font-size:13px;line-height:1.5}.mal-ai-empty p{margin:5px 0 0}.mal-ai-msg{max-width:96%;padding:10px 12px;border-radius:14px;background:#f7f1f5;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}.mal-ai-msg.user{justify-self:end;background:#fce5ef}.mal-ai-msg small{display:block;font-size:9px;letter-spacing:.08em;color:#a16b83;font-weight:800;margin-bottom:4px}.mal-ai-input-label{font-size:12px!important;color:#70475a}.mal-ai-input-label textarea{width:100%;min-height:74px;border:1px solid #e9cbd8;border-radius:13px;background:#fff;padding:11px;resize:vertical}.mal-ai-send{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;background:linear-gradient(100deg,#d81b60,#9652b5);color:#fff;border-radius:13px;min-height:47px}.mal-ai-send:disabled{opacity:.65}.mal-ai-footnote{font-size:10px;line-height:1.45;color:#8b6d7a;margin:0}.mal-ai-error{grid-column:1/-1;color:#9d3651;font-size:12px}
  .mal-ai-task-actions{display:flex;gap:7px;flex-wrap:wrap}.mal-ai-task-actions button{border:1px solid #e7cbd7;background:#fff;color:#75364f;border-radius:8px;padding:6px 9px;font-size:10px}.mal-ai-task-actions button:first-child{background:#f7e7ef;font-weight:700}\n  .mal-ai-ops-actions{display:flex;justify-content:flex-end}.mal-ai-ops-actions button{border:1px solid #ecd4df;background:#fff;color:#70374f;border-radius:10px;padding:8px 12px;font-size:11px}.mal-ai-operations{display:grid;gap:10px}.mal-ai-op-group{background:#fff;border:1px solid #f0dce4;border-radius:14px;padding:11px;display:grid;gap:8px}.mal-ai-op-group h4{margin:0;font-size:12px;color:#65364b;display:flex;justify-content:space-between;gap:8px}.mal-ai-op-group h4 span{font-size:10px;color:#9a7484;font-weight:500}.mal-ai-op-item{border-top:1px solid #f4e8ed;padding-top:8px;display:grid;gap:3px;font-size:11px;color:#76596a;overflow-wrap:anywhere}.mal-ai-op-item b{color:#4d2b3b;font-size:11px}.mal-ai-op-empty,.mal-ai-loading{font-size:11px;color:#987486;margin:0}.mal-ai-op-stars{color:#a75a21;font-weight:800}.mal-ai-op-tag{display:inline-block;background:#f8edf2;border-radius:7px;padding:2px 6px;font-size:10px;color:#82425e;width:max-content}@media(max-width:350px){.mal-ai-metric{padding:8px 6px;gap:5px}.mal-ai-metric>span{font-size:18px}.mal-ai-metric b{font-size:18px}.mal-ai-quick button{font-size:10px}}
  `;
  document.head.appendChild(style);
})();
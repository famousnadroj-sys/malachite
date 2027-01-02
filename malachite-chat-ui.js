
function matchBox(){
 if(blockedCurrent)return '<div class="mrow"><i class=mi-ban aria-hidden=true></i> Cette conversation est bloquée.</div>';
 if(av2===null)return '<div class="mrow pop"><span>Vous avez bien discuté ?</span><button class="b1" onclick="avis(true)"><i class=mi-heart aria-hidden=true></i> Ça match</button><button onclick="avis(false)">Pas pour moi</button></div>';
 if(av2===false)return '<div class="mrow"><span class="note">Tu as répondu « Pas pour moi ».</span><button onclick="avis(true)">Changer d’avis</button></div>';
 if(!mutual)return '<div class="mrow pop"><span><i class=mi-heart aria-hidden=true></i> Ton « Ça match » est envoyé. On attend l’autre personne.</span></div>';
 var h='<div class="mrow pop"><b><i class=mi-sparkles aria-hidden=true></i> Match !</b><button class="b1" onclick="rdvFor=\''+open+'\';go(\'rdv\')"><i class=mi-calendar aria-hidden=true></i> Rendez-vous</button><span class="note">Continuez à discuter ici en toute simplicité.</span></div>';
 h+='<div class="mrow pop" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b><svg class=\"mal-call-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 11.2 19a19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z\"/></svg> Appeler ce match</b><button type="button" class="b1" onclick="call(\'audio\')" ><svg class=\"mal-call-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 11.2 19a19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z\"/></svg> Appel audio</button><button type="button" class="b1" onclick="call(\'video\')" ><svg class=\"mal-call-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"5\" width=\"13\" height=\"14\" rx=\"2\"/><path d=\"m16 10 5-3v10l-5-3z\"/></svg> Appel vidéo</button><span class="note">Appels réservés aux comptes Premium ou avec un Pass Appels valide.</span></div>';
 if(ct)h+='<div class="mrow">📞 <b>'+esc(ct.nom||'')+'</b> · <a href="tel:'+esc(ct.tel||'')+'">'+esc(ct.tel||'pas de numéro')+'</a></div>';
 return h
}

var malOriginalChatMatchBox=window.matchBox;
if(typeof malOriginalChatMatchBox==='function')window.matchBox=function(){
 var html=malOriginalChatMatchBox.apply(this,arguments);
 if(!me||!open||blockedCurrent||mutual)return html;
 return html+'<div class="mrow mal-call-entry"><b>📞 Appels audio et vidéo</b><span class="note">Disponibles après un match réciproque.</span><button type="button" disabled ><svg class=\"mal-call-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"9\" y=\"2\" width=\"6\" height=\"12\" rx=\"3\"/><path d=\"M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8\"/></svg> Appel audio</button><button type="button" disabled ><svg class=\"mal-call-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"5\" width=\"13\" height=\"14\" rx=\"2\"/><path d=\"m16 10 5-3v10l-5-3z\"/></svg> Appel vidéo</button></div>';
};
function admin0(){
 var pages=Math.max(1,Math.ceil(admTotal/50));
 return '<h2>💳 Paiements à confirmer</h2><p class="note">'+admTotal+' demande(s) en attente. Traitement individuel, maximum 50 affichées à la fois.</p><div class="mal-payment-filters"><label>Période<select id="admPaymentPeriod" onchange="admPeriodChange()"><option value="today" '+(admPaymentPeriod==='today'?'selected':'')+'>Aujourd’hui</option><option value="yesterday" '+(admPaymentPeriod==='yesterday'?'selected':'')+'>Hier</option><option value="older" '+(admPaymentPeriod==='older'?'selected':'')+'>Plus anciens</option><option value="all" '+(admPaymentPeriod==='all'?'selected':'')+'>Toutes les dates</option></select></label><label>Recherche<input id="admPaymentSearch" value="'+esc(admSearch)+'" placeholder="Référence ou offre" onkeydown="if(event.key===\'Enter\')admSearchChange()"></label><button onclick="admSearchChange()">Chercher</button></div><div class="mal-payment-count">Page '+(admPage+1)+' / '+pages+' · '+adm.length+' demande(s) affichée(s)</div><div class="list">'+(adm.length?adm.map(function(x){var p=prof(x.user_id)||{},c=x.cible?prof(x.cible):null;var date=new Date(x.created_at);return '<article class="mal-payment-card"><div class="mal-payment-head"><div><b>'+esc(p.prenom||'Membre')+'</b><div class="sub">'+esc(x.offre)+' · '+esc(PRIX[x.offre]||'')+'</div></div><span class="mal-payment-status">À confirmer</span></div>'+(c?'<div class="sub">Pour : '+esc(c.prenom||'un membre')+'</div>':'')+'<div class="mal-payment-detail"><span>Opérateur</span><b>'+esc(x.operateur==='airtel'?'Airtel Money':x.operateur==='orange'?'Orange Money':x.operateur||'Non précisé')+'</b></div><div class="mal-payment-detail"><span>Référence</span><b>'+esc(x.code)+'</b></div>'+(x.receipt_url?'<a class="mal-payment-receipt" href="'+esc(x.receipt_url)+'" target="_blank" rel="noopener noreferrer">Voir le reçu ↗</a>':'<div class="note">Aucun reçu joint</div>')+(x.receipt_path?'<div class="mal-ai-payment-review" id="malAiPaymentReview'+x.id+'"><b>Malakit AI · lecture automatique</b><p>Préparation de l’analyse de la capture…</p><button type="button" onclick="malAiAnalyzePayment('+x.id+')">Lire avec Malakit AI</button></div>':'')+'<small class="note">'+date.toLocaleString('fr-FR')+'</small><div class="mal-payment-actions"><button class="b1" data-payment-action="'+x.id+'" onclick="trt('+x.id+',true)">✔ Confirmer reçu</button><button data-payment-action="'+x.id+'" onclick="trt('+x.id+',false)">Refuser</button></div></article>'}).join(''):'<div class="card"><b>Aucun paiement en attente dans cette période.</b><p class="note">Choisis une autre période ou efface la recherche.</p></div>')+'</div><div class="acts"><button '+(admPage<=0?'disabled':'')+' onclick="admPageChange(-1)">← Précédent</button><span class="note">'+(admPage+1)+' / '+pages+'</span><button '+(admPage+1>=pages?'disabled':'')+' onclick="admPageChange(1)">Suivant →</button></div>';
}
function malShowLegal(){alert("CONDITIONS D’UTILISATION — 18 ans et plus\n\n"+mt("termsBody")+"\n\nCONFIDENTIALITÉ\n"+mt("privacyBody")+"\n\nSÉCURITÉ\n"+mt("safetyBody")+"\n\n"+mt("pending"))}
function persistMalView(){
 if(!me)return;
 try{sessionStorage.setItem('malachite:view:'+me.id,JSON.stringify({tab:tab,open:tab==='chat'&&open&&open!==me.id?open:null}))}catch(e){}
}
function restoreMalView(){
 var state=null;try{state=JSON.parse(sessionStorage.getItem('malachite:view:'+me.id)||'null')}catch(e){}
 var allowed=['home','search','chat','rdv','offres','me','centre','adm'];
 tab=state&&allowed.indexOf(state.tab)>=0?state.tab:'home';
 // Never reopen the app on the profile/avatar setup screen after a fresh page load.
 if(tab==='me'){tab='home';try{sessionStorage.removeItem('malachite:view:'+me.id)}catch(e){}}
 if(tab==='adm'&&me.email!==ADM)tab='home';
 open=tab==='chat'&&state&&state.open&&state.open!==me.id?state.open:null;
 chatCursor=null;chatCursorId=0;chatCursorFor=null;msgs=[];lastSig='';
 return tab;
}
var malAuthBooted=false;
function go(t){
 if(t==='home'&&typeof loadPublicCampaigns==='function')loadPublicCampaigns();
 if(t==="centre"&&!me){malShowLegal();return}
 document.querySelectorAll(".sheetbg,.viewer,.lbx").forEach(function(e){e.remove()});
 tab=t;msg="";lastSig="";clearInterval(timer);persistMalView();
 if(t==="chat"){if(open&&chatCursorFor!==open){chatInitialLoading=true;chatCursorId=0;chatBeforeId=0;chatHasOlder=false;msgs=[]}draw(true);loadChat();timer=setInterval(function(){if(tab==="chat"&&!document.hidden&&!msgRealtimeReady)loadChat()},15000);return}
 if(t==="home"||t==="search"){
  if(loadedUid===me.id&&profs.length&&Date.now()-profilesLoadedAt<60000){draw(true);return}
  load().then(function(){if(tab===t)draw(true)});draw(true);return
 }
 if(t==="rdv"){loadRdv().then(function(){if(tab===t)draw(true)});draw(true);return}
 if(t==="adm"){loadAdm();return}
 draw(true);
}

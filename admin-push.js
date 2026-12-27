(function(){
"use strict";
function malPushBoundedRequest(request,timeoutMs,label){
 var controller=typeof AbortController==="function"?new AbortController():null,pending=request,timer;
 if(controller&&request&&typeof request.abortSignal==="function")pending=request.abortSignal(controller.signal);
 return Promise.race([Promise.resolve(pending),new Promise(function(resolve,reject){timer=setTimeout(function(){if(controller)controller.abort();reject(new Error((label||"La requête")+' a expiré.'));},Math.max(1,timeoutMs||10000));})]).finally(function(){if(timer)clearTimeout(timer);});
}
function b64ToBytes(value){
 var pad="=".repeat((4-value.length%4)%4),raw=atob((value+pad).replace(/-/g,"+").replace(/_/g,"/"));
 var out=new Uint8Array(raw.length);for(var i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);return out;
}
function sameVapidKey(current,expected){
 if(!current||!expected)return false;
 var bytes;
 try{bytes=current instanceof ArrayBuffer?new Uint8Array(current):new Uint8Array(current.buffer||current,current.byteOffset||0,current.byteLength)}catch(e){return false}
 if(bytes.length!==expected.length)return false;
 for(var i=0;i<bytes.length;i++)if(bytes[i]!==expected[i])return false;
 return true;
}
function setStatus(message){var el=document.getElementById("malPushStatus");if(el)el.textContent=message;}
function currentPushUserId(){return window.me&&window.me.id||null;}
function samePushUser(id){return !!id&&currentPushUserId()===id;}
window.malEnableAdminPush=async function(){
 var userId=currentPushUserId();
 if(!userId||!window.ADM||window.me.email!==window.ADM){alert("Connexion administrateur requise.");return;}
 if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)){alert("Ce navigateur ne prend pas en charge les notifications push. Utilise Chrome et installe Malachite sur l’écran d’accueil.");return;}
 try{
  var permission=Notification.permission;
  if(permission!=="granted")permission=await Notification.requestPermission();
  if(!samePushUser(userId))return;
  if(permission!=="granted"){setStatus("Notifications non autorisées. Autorise-les dans les paramètres du navigateur.");return;}
  var registration=await malPushBoundedRequest(navigator.serviceWorker.register("./sw.js"),10000,"Enregistrement du Service Worker");
  if(!samePushUser(userId))return;
  await malPushBoundedRequest(navigator.serviceWorker.ready,10000,'Initialisation du Service Worker');
  if(!samePushUser(userId))return;
  var keyResult=await malPushBoundedRequest(window.sb.functions.invoke("malachite-admin-push",{body:{action:"public-key"}}),10000,"Lecture de la clé des notifications administrateur");
  if(!samePushUser(userId))return;
  if(keyResult.error||!keyResult.data||typeof keyResult.data.publicKey!=="string")throw new Error((keyResult.data&&keyResult.data.error)||"Clé publique des notifications indisponible");
  var publicKeyBytes=b64ToBytes(keyResult.data.publicKey);
  var subscription=await malPushBoundedRequest(registration.pushManager.getSubscription(),8000,'Lecture de la souscription push');
  if(!samePushUser(userId))return;
  if(subscription&&subscription.options&&subscription.options.applicationServerKey&&!sameVapidKey(subscription.options.applicationServerKey,publicKeyBytes)){
   await malPushBoundedRequest(subscription.unsubscribe(),8000,"Renouvellement de la souscription push");
   if(!samePushUser(userId))return;
   subscription=null;
  }
  if(!subscription)subscription=await malPushBoundedRequest(registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKeyBytes}),12000,'Activation des notifications push');
  if(!samePushUser(userId))return;
  var result=await malPushBoundedRequest(window.sb.functions.invoke("malachite-admin-push",{body:{action:"subscribe",subscription:subscription.toJSON(),device_label:(navigator.userAgent||"Appareil").slice(0,80)}}),10000,"Enregistrement des notifications administrateur");
  if(!samePushUser(userId))return;
  if(result.error||!result.data||!result.data.ok)throw new Error((result.data&&result.data.error)||result.error&&result.error.message||"Enregistrement impossible");
  setStatus("Alertes activées sur cet appareil. Connecte-toi au même compte administrateur sur tes autres appareils et active-les aussi.");
  alert("Alertes Malachite activées sur cet appareil.");
 }catch(error){if(!samePushUser(userId))return;console.error("Activation push Malachite",error);setStatus("Activation impossible : "+(error.message||"erreur temporaire")+". Réessaie après avoir vérifié la connexion.");}
};
window.malTestAdminPush=async function(){
 var userId=currentPushUserId();
 if(!userId||!window.ADM||window.me.email!==window.ADM){alert("Connexion administrateur requise.");return;}
 setStatus("Envoi du test en cours…");
 try{
  var result=await malPushBoundedRequest(window.sb.functions.invoke("malachite-admin-push",{body:{action:"test"}}),10000,"Envoi du test de notification");
  if(!samePushUser(userId))return;
  if(result.error||!result.data||!result.data.ok)throw new Error((result.data&&result.data.error)||result.error&&result.error.message||"Test impossible");
  setStatus("Test envoyé à "+result.data.sent+" appareil(s). Vérifie la notification sur tes appareils.");
  alert("Test envoyé à "+result.data.sent+" appareil(s).");
 }catch(error){if(!samePushUser(userId))return;setStatus("Test non envoyé : "+(error.message||"erreur temporaire"));alert("Le test n’a pas abouti. Active d’abord les alertes sur cet appareil.");}
};
window.malRefreshAdminPushStatus=async function(){
 var userId=currentPushUserId();
 if(!userId||!window.ADM||window.me.email!==window.ADM)return;
 try{
  var result=await malPushBoundedRequest(window.sb.functions.invoke("malachite-admin-push",{body:{action:"status"}}),10000,"Lecture du statut des notifications");
  if(!samePushUser(userId))return;
  if(!result.error&&result.data&&result.data.ok){
   var count=result.data.registered_devices||0;
   setStatus(count+" appareil(s) connecté(s) aux alertes push.");
   var list=document.getElementById("malPushDevices");
   if(list){list.innerHTML=(result.data.devices||[]).map(function(d){var label=String(d.device_label||"Appareil").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]});return '<div class="plan"><b>'+label+'</b><div class="note">Dernière activité : '+new Date(d.last_seen_at).toLocaleString('fr-FR')+'</div><button onclick="malRemoveAdminPushDevice(\''+d.id+'\')">Retirer cet appareil</button></div>'}).join('')||'<p class="note">Aucun appareil enregistré.</p>';}

  }
 }catch(error){console.warn("État des alertes push indisponible",error);}
};
window.malRemoveAdminPushDevice=async function(id){
 var userId=currentPushUserId();
 if(!userId||!window.ADM||window.me.email!==window.ADM)return;
 if(!confirm("Retirer cet appareil des notifications Malachite ?"))return;
 try{
  var result=await malPushBoundedRequest(window.sb.functions.invoke("malachite-admin-push",{body:{action:"unsubscribe",subscription_id:id}}),10000,"Retrait de l’appareil");
  if(!samePushUser(userId))return;
  if(result.error||!result.data||!result.data.ok)throw new Error("Suppression impossible");
  await window.malRefreshAdminPushStatus();
 }catch(error){if(!samePushUser(userId))return;alert("Impossible de retirer cet appareil. Réessaie.");}
};
window.malDisableAdminPush=async function(){
 var userId=currentPushUserId();
 if(!userId||!window.ADM||window.me.email!==window.ADM){alert("Connexion administrateur requise.");return;}
 try{
  var registration=await malPushBoundedRequest(navigator.serviceWorker.ready,10000,"Initialisation du Service Worker"),subscription=await malPushBoundedRequest(registration.pushManager.getSubscription(),8000,"Lecture de la souscription push");
  if(!samePushUser(userId))return;
  if(!subscription){setStatus("Aucun abonnement push actif sur cet appareil.");return;}
  var result=await malPushBoundedRequest(window.sb.functions.invoke("malachite-admin-push",{body:{action:"unsubscribe",endpoint:subscription.endpoint}}),10000,"Désactivation des notifications");
  if(!samePushUser(userId))return;
  if(result.error||!result.data||!result.data.ok)throw new Error((result.data&&result.data.error)||"Désactivation impossible");
  await malPushBoundedRequest(subscription.unsubscribe(),8000,"Désabonnement de cet appareil");
  if(!samePushUser(userId))return;
  setStatus("Alertes désactivées sur cet appareil uniquement.");
 }catch(error){if(!samePushUser(userId))return;console.error("Désactivation push Malachite",error);setStatus("Impossible de désactiver : "+(error.message||"erreur temporaire"));}
};

window.malEnableCallPush=async function(){
 var userId=currentPushUserId();
 if(!userId){alert("Connecte-toi à Malachite avant d’activer les alertes d’appels.");return;}
 if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)){
  alert("Les notifications d’appels nécessitent Chrome ou un navigateur compatible. Installe aussi Malachite sur l’écran d’accueil pour une meilleure réception.");
  return;
 }
 try{
  var permission=Notification.permission;
  if(permission!=="granted")permission=await Notification.requestPermission();
  if(!samePushUser(userId))return;
  if(permission!=="granted"){alert("Autorise les notifications Malachite dans les paramètres du navigateur.");return;}
  var registration=await malPushBoundedRequest(navigator.serviceWorker.register("./sw.js"),10000,"Enregistrement du Service Worker");
  if(!samePushUser(userId))return;
  await malPushBoundedRequest(navigator.serviceWorker.ready,10000,"Initialisation du Service Worker");
  if(!samePushUser(userId))return;
  var keyResult=await malPushBoundedRequest(window.sb.functions.invoke("malachite-call-push",{body:{action:"public-key"}}),10000,"Lecture de la clé des notifications d’appel");
  if(!samePushUser(userId))return;
  if(keyResult.error||!keyResult.data||typeof keyResult.data.publicKey!=="string")throw new Error((keyResult.data&&keyResult.data.error)||"Clé publique des notifications d’appel indisponible");
  var publicKeyBytes=b64ToBytes(keyResult.data.publicKey);
  var subscription=await malPushBoundedRequest(registration.pushManager.getSubscription(),8000,"Lecture de la souscription push");
  if(!samePushUser(userId))return;
  if(subscription&&subscription.options&&subscription.options.applicationServerKey&&!sameVapidKey(subscription.options.applicationServerKey,publicKeyBytes)){
   await malPushBoundedRequest(subscription.unsubscribe(),8000,"Renouvellement de la souscription push");
   if(!samePushUser(userId))return;
   subscription=null;
  }
  if(!subscription)subscription=await malPushBoundedRequest(registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKeyBytes}),12000,"Activation des notifications push");
  if(!samePushUser(userId))return;
  var result=await malPushBoundedRequest(window.sb.functions.invoke("malachite-call-push",{body:{action:"subscribe",subscription:subscription.toJSON(),device_label:(navigator.userAgent||"Appareil").slice(0,80)}}),10000,"Activation des alertes d’appel");
  if(!samePushUser(userId))return;
  if(result.error||!result.data||!result.data.ok)throw new Error((result.data&&result.data.error)||result.error&&result.error.message||"Enregistrement impossible");
  alert("Les alertes d’appels sont activées sur cet appareil. Vérifie aussi que les notifications Malachite sont autorisées dans les paramètres Android.");
 }catch(error){
  if(!samePushUser(userId))return;
  console.error("Activation des alertes d’appels",error);
  alert("Activation impossible : "+(error.message||"erreur temporaire")+". Réessaie après avoir vérifié les autorisations du navigateur.");
 }
};
})();
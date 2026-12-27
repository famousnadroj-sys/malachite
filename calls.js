
/* Malachite: paid real-time audio/video calls and faster private profile photo loading. */
(function(){
 'use strict';
 var CALL_PROVIDER_ENABLED=false,callMicProblem='',callCameraProblem='',callMicPermissionState='unknown',callCameraPermissionState='unknown',callMicPermissionReason='',callCameraPermissionReason='',callMediaStatsTimer=null,callMediaStatsBusy=false,callMediaStats={audioUpload:0,audioDownload:0,videoUpload:0,videoDownload:0,videoFramesDecoded:0,updatedAt:0,iceState:'unknown'},photoCache=Object.create(null),callInbox=null,callInboxUserId=null,sessionChannel=null,callState=null,incoming=null,jitsiApi=null,callBusy=false,joiningCallId=null,callClockTimer=null,callStartedAt=0,remoteParticipantConnected=false,audioOutputDevices=[],offerStatusFor=null,offerStatusPending=false,ringTimer=null,ringContext=null,callStatusPollTimer=null,remoteLeaveTimer=null,incomingExpiryTimer=null,notificationBridge={show:null},notificationMessageBound=false,callAcceptStartedAt=0,callMicManuallyChanged=false,callMicAutoUnmuteBusyId=null,callMicAutoUnmuteRetryId=null,callMicToggleBusy=false,callCameraToggleBusy=false;
 var JAAS_PUBLIC_APP_ID='',jaasSdkPromise=null,jaasSdkAppId=null,jaasEdgeWarmPromise=null,jaasEdgeWarmAt=0,callFirstAudioRtpLogged=false;
 function malCallBoundedRequest(request,timeoutMs,label){
  var controller=typeof AbortController==='function'?new AbortController():null,pending=request,timer;
  if(controller&&request&&typeof request.abortSignal==='function')pending=request.abortSignal(controller.signal);
  return Promise.race([Promise.resolve(pending),new Promise(function(resolve,reject){timer=setTimeout(function(){if(controller)controller.abort();reject(new Error((label||'La requête')+' a expiré.'))},Math.max(1,timeoutMs||10000))})]).finally(function(){if(timer)clearTimeout(timer)});
 }
 function malCallRequestResult(request,timeoutMs,label){return malCallBoundedRequest(request,timeoutMs,label).catch(function(error){return {data:null,error:error}})}
 function callDiag(stage,details){var base={stage:stage,callElapsedMs:callAcceptStartedAt?Math.round(performance.now()-callAcceptStartedAt):null,secureContext:!!window.isSecureContext,mediaDevicesAvailable:!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia),jitsiApiReady:!!window.JitsiMeetExternalAPI};if(details&&typeof details==='object')Object.keys(details).forEach(function(k){base[k]=details[k]});console.info('[Malachite call diagnostic]',base)}
 if(typeof PRIX==='object')PRIX.Appels='Temporairement indisponible';
 window.CALL_PROVIDER_ENABLED=false;
 window.MAL_PAYMENTS_ENABLED=false;
 var callProviderStatusPromise=null,callProviderStatusFor=null,callProviderStatusCheckedAt=0,callProviderStatusResult=false;
async function refreshCallProviderStatus(force){
  var uid=me&&me.id;if(!uid)return false;
  var now=Date.now();
  if(callProviderStatusPromise&&callProviderStatusFor===uid)return callProviderStatusPromise;
  var cooldown=callProviderStatusResult?30000:5000;
  if(!force&&callProviderStatusFor===uid&&now-callProviderStatusCheckedAt<cooldown)return callProviderStatusResult;
  callProviderStatusFor=uid;callProviderStatusCheckedAt=now;
  var task=(async function(){
   try{
    if(!sb||!sb.functions||typeof sb.functions.invoke!=='function')throw new Error('Supabase Functions indisponible');
    var result=await malCallBoundedRequest(sb.functions.invoke('malachite-jaas-token',{body:{action:'status'}}),8000,'Vérification du service d’appel');
    if(!me||me.id!==uid)return false;
    if(result.error||!result.data||result.data.enabled!==true||result.data.configured!==true||typeof result.data.app_id!=='string'||!/^vpaas-magic-cookie-[a-f0-9]{32}$/i.test(result.data.app_id))throw result.error||new Error('JaaS non configuré ou désactivé');
    JAAS_PUBLIC_APP_ID=result.data.app_id;jaasEdgeWarmAt=Date.now();
    CALL_PROVIDER_ENABLED=true;window.CALL_PROVIDER_ENABLED=true;
    if(typeof PRIX==='object')PRIX.Appels=window.MAL_PAYMENTS_ENABLED===true?'1 $ / 7 jours':'Inclus dans Premium';
    if(me&&me.id===uid)startInbox();
    if(tab==='offres'&&typeof draw==='function')draw(true);
    return true;
   }catch(error){
    if(me&&me.id===uid){
     CALL_PROVIDER_ENABLED=false;window.CALL_PROVIDER_ENABLED=false;JAAS_PUBLIC_APP_ID='';stopCallInbox();
     if(typeof PRIX==='object')PRIX.Appels='Temporairement indisponible';
     if(tab==='offres'&&typeof draw==='function')draw(true);
    }
    console.warn('Fournisseur d’appels sécurisé indisponible',error);
    return false;
   }
  })();
  callProviderStatusPromise=task;
  try{
   var value=await task;
   if(me&&me.id===uid)callProviderStatusResult=value;
   return value;
  }finally{
   if(callProviderStatusPromise===task)callProviderStatusPromise=null;
  }
 }

 function readPhotoCache(key){
  // Signed Storage URLs expire on the server clock. Do not persist them in
  // localStorage: a device clock that is behind can keep an expired JWT alive
  // for days. Use only a monotonic, in-memory TTL for this page session.
  var v=photoCache[key],now=performance.now();
  if(v&&v.expMono>now+30000)return v;
  delete photoCache[key];
  try{localStorage.removeItem('mal_photo_cache:'+key)}catch(e){}
  return null;
 }
 function writePhotoCache(key,value){
  photoCache[key]={url:value.url,expMono:performance.now()+3500000};
  try{localStorage.removeItem('mal_photo_cache:'+key)}catch(e){}
 }
 async function resolveProfilesPhotosFast(list){
  list=list||[];
  var groups=Object.create(null),resolved=Object.create(null),refs=[],now=Date.now();
  list.forEach(function(p){
   if(!p)return;p.photoUrls=[];
   (p.photos||[]).filter(Boolean).forEach(function(raw,index){
    var s=String(raw),bucket=s.indexOf('/storage/v1/object/public/photos/')>=0?'photos':'profile-photos';
    var path=storagePath(bucket,raw),key=bucket+'|'+path,item={p:p,index:index,key:key,bucket:bucket,path:path};
    refs.push(item);
    var cached=readPhotoCache(key,now);
    if(cached)resolved[key]=cached.url;
    else{if(!groups[bucket])groups[bucket]=Object.create(null);if(!groups[bucket][path])groups[bucket][path]=[];groups[bucket][path].push(item)}
   });
  });
  await Promise.all(Object.keys(groups).map(async function(bucket){
   var paths=Object.keys(groups[bucket]);
   for(var offset=0;offset<paths.length;offset+=100){
    var batch=paths.slice(offset,offset+100);
    try{
     var result=await window.malBoundedRequest(sb.storage.from(bucket).createSignedUrls(batch,3600),10000,'Signature des photos des appels');
     if(result.error)throw result.error;
     (result.data||[]).forEach(function(value,index){
      var path=value.path||batch[index],url=value.signedUrl||'';
      if(!url)return;
      var key=bucket+'|'+path;resolved[key]=url;writePhotoCache(key,{url:url,exp:now+3500000});
     });
    }catch(error){console.warn('Photos profil: signature groupée impossible',error)}
   }
  }));
  refs.forEach(function(item){var url=resolved[item.key];if(url)item.p.photoUrls.push(url)});
  return list;
 }
 async function resolveProfilePhotosFast(p){if(!p)return p;await resolveProfilesPhotosFast([p]);return p;}
 function hydrateCallAvatar(id,p){if(!p)return;var render=function(){var node=document.getElementById(id),url=p.photoUrls&&p.photoUrls[0];if(node&&url)node.innerHTML='<img src="'+esc(url)+'" alt="">'};render();if(!(p.photoUrls&&p.photoUrls[0])&&p.photos&&p.photos.length)resolveProfilePhotosFast(p).then(render).catch(function(error){console.warn('Photo d’appel indisponible',error)})}
 window.resolveProfilePhotosBatch=resolveProfilesPhotosFast;
 window.resolveProfilePhotos=resolveProfilePhotosFast;
 if(typeof resolveProfilePhotos==='function')resolveProfilePhotos=resolveProfilePhotosFast;

 function ensureCallStyles(){
  if(document.getElementById('malCallVisualStyles'))return;var s=document.createElement('style');s.id='malCallVisualStyles';
  s.textContent='#malCallOverlay{position:fixed!important;inset:0!important;z-index:2147483000!important;display:flex!important;align-items:stretch!important;justify-content:center!important;padding:0!important;background:#111014!important;color:#fff!important}#malCallOverlay .mal-call-card{position:relative!important;width:min(100%,520px)!important;height:100dvh!important;min-height:0!important;max-height:100dvh!important;display:flex!important;flex-direction:column!important;justify-content:center!important;border:0!important;border-radius:0!important;background:#111014!important;box-shadow:none!important;overflow:hidden!important}#malCallOverlay header{position:absolute!important;top:0!important;left:0!important;right:0!important;z-index:4!important;display:flex!important;align-items:center!important;justify-content:space-between!important;padding:calc(18px + env(safe-area-inset-top)) 20px 12px!important;border:0!important;background:transparent!important;color:#fff!important;font-size:12px!important}#malCallOverlay header b{font-size:11px!important;font-weight:650!important;letter-spacing:.14em!important}#malCallOverlay .mal-call-body{flex:1!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:10px!important;padding:76px 22px 24px!important;text-align:center!important;color:#fff!important}#malCallOverlay .mal-caller-avatar{width:88px!important;height:88px!important;display:grid!important;place-items:center!important;border:1px solid rgba(255,255,255,.16)!important;border-radius:50%!important;background:#392632!important;box-shadow:none!important;font-size:30px!important;font-weight:600!important;overflow:hidden!important}#malCallOverlay .mal-caller-avatar img{width:100%!important;height:100%!important;object-fit:cover!important}#malCallOverlay .mal-caller-name{margin:8px 0 0!important;font-size:24px!important;font-weight:650!important;line-height:1.2!important;color:#fff!important}#malCallOverlay .mal-call-subtitle{margin:0!important;color:rgba(255,255,255,.66)!important;font-size:13px!important;font-weight:400!important}#malCallOverlay .mal-call-actions{display:flex!important;align-items:center!important;justify-content:center!important;gap:14px!important;padding:22px 20px calc(28px + env(safe-area-inset-bottom))!important;background:transparent!important}#malCallOverlay .mal-call-actions button{min-width:112px!important;min-height:48px!important;padding:10px 18px!important;border:1px solid rgba(255,255,255,.16)!important;border-radius:10px!important;font-size:13px!important;font-weight:600!important;color:#fff!important}#malCallOverlay .mal-call-actions .accept{background:#16a34a!important;border-color:#16a34a!important}#malCallOverlay .mal-call-actions .reject{background:#d92d48!important;border-color:#d92d48!important}#malCallOverlay .mal-call-actions .hangup{background:#d92d48!important;border-color:#d92d48!important}#malCallOverlay #malJitsiMount{position:relative!important;width:100%!important;height:auto!important;min-height:0!important;flex:1 1 auto!important;background:#050507!important;overflow:hidden!important}#malCallOverlay #malJitsiMount iframe{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;border:0!important}#malCallOverlay.mal-audio-mode #malJitsiMount{height:1px!important;min-height:1px!important;flex:0 0 1px!important;opacity:.01!important}#malCallOverlay.mal-video-mode{background:#050507!important}#malCallOverlay.mal-video-mode .mal-call-card{width:100vw!important;background:#050507!important}#malCallOverlay.mal-video-mode header{justify-content:center!important;min-height:64px!important;padding-top:calc(12px + env(safe-area-inset-top))!important;background:linear-gradient(180deg,rgba(0,0,0,.52),transparent)!important}#malCallOverlay.mal-video-mode header b{display:none!important}#malCallOverlay.mal-video-mode .mal-call-body{position:absolute!important;top:66px!important;left:0!important;right:0!important;z-index:3!important;flex:0 0 auto!important;align-items:center!important;justify-content:flex-start!important;gap:4px!important;padding:12px 16px!important;background:transparent!important;pointer-events:none!important}#malCallOverlay.mal-video-mode .mal-caller-avatar{display:none!important}#malCallOverlay.mal-video-mode .mal-caller-name{font-size:20px!important;font-weight:650!important}#malCallOverlay.mal-video-mode .mal-call-subtitle{font-size:12px!important;color:rgba(255,255,255,.78)!important}#malCallOverlay.mal-video-mode .mal-call-statusline{font-size:11px!important;color:rgba(255,255,255,.78)!important}#malCallOverlay.mal-video-mode #malJitsiMount{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:0!important;flex:0 0 auto!important}#malCallOverlay.mal-video-mode .mal-call-actions{position:absolute!important;left:0!important;right:0!important;bottom:0!important;z-index:5!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:clamp(12px,4vw,24px)!important;padding:18px 14px calc(24px + env(safe-area-inset-bottom))!important;background:linear-gradient(180deg,transparent,rgba(0,0,0,.78))!important}#malCallOverlay.mal-video-mode .mal-wa-control{display:grid!important;place-items:center!important;flex:0 0 58px!important;width:58px!important;height:58px!important;min-width:0!important;min-height:0!important;max-width:none!important;padding:0!important;border:0!important;border-radius:50%!important;background:#39343b!important;color:#fff!important;box-shadow:none!important}#malCallOverlay.mal-video-mode .mal-wa-control svg{width:25px!important;height:25px!important}#malCallOverlay.mal-video-mode .mal-wa-control.is-muted{background:#d81b60!important}#malCallOverlay.mal-video-mode .mal-wa-control.hangup{background:#d92d48!important}#malCallOverlay.mal-video-mode .mal-wa-control.hangup svg{transform:rotate(135deg)!important}#malCallOverlay.mal-audio-mode .mal-call-person{display:flex!important;flex-direction:column!important;align-items:center!important;gap:10px!important}#malCallOverlay.mal-audio-mode .mal-caller-avatar{width:132px!important;height:132px!important;border:2px solid rgba(255,255,255,.24)!important;background:radial-gradient(circle at 30% 20%,#684052,#241820 72%)!important;box-shadow:0 0 0 10px rgba(216,27,96,.08),0 18px 48px rgba(0,0,0,.3)!important;font-size:42px!important}#malCallOverlay.mal-audio-mode .mal-caller-name{font-size:25px!important;letter-spacing:-.025em!important}#malCallOverlay.mal-audio-mode .mal-call-statusline{display:flex!important;align-items:center!important;gap:10px!important;margin-top:8px!important;padding:8px 14px!important;border:1px solid rgba(255,255,255,.12)!important;border-radius:999px!important;background:rgba(255,255,255,.055)!important}#malCallOverlay.mal-audio-mode #malCallStatus{font-size:12px!important;color:rgba(255,255,255,.8)!important}#malCallOverlay.mal-audio-mode #malCallTimer{font-size:12px!important;font-variant-numeric:tabular-nums!important;color:#fff!important}#malCallOverlay.mal-audio-mode .mal-call-actions{gap:28px!important;padding-bottom:calc(38px + env(safe-area-inset-bottom))!important}#malCallOverlay.mal-audio-mode .mal-wa-control{display:grid!important;place-items:center!important;width:62px!important;height:62px!important;min-width:62px!important;min-height:62px!important;padding:0!important;border:1px solid rgba(255,255,255,.14)!important;border-radius:50%!important;background:#39343b!important;color:#fff!important}#malCallOverlay.mal-audio-mode .mal-wa-control svg{width:25px!important;height:25px!important}#malCallOverlay.mal-audio-mode .mal-wa-control.is-muted{background:#d81b60!important;border-color:#d81b60!important}#malCallOverlay.mal-audio-mode .mal-wa-control.hangup{background:#d92d48!important;border-color:#d92d48!important}#malCallOverlay.mal-audio-mode .mal-wa-control.hangup svg{transform:rotate(135deg)!important}#malCallOverlay .mal-call-actions button:focus-visible{outline:3px solid rgba(255,143,184,.9)!important;outline-offset:4px!important}#malCallOverlay .mal-wa-control:active{transform:scale(.94)!important}#malCallOverlay .mal-audio-route{display:flex;align-items:center;gap:6px;padding:0;margin:0}#malCallOverlay .mal-audio-route button{width:46px;height:46px;min-width:46px;min-height:46px;border-radius:50%;background:#39343b;border:1px solid rgba(255,255,255,.14);padding:0}#malCallOverlay .mal-audio-route button.is-on{background:#f4f1f4;color:#17171d}#malCallOverlay .mal-audio-route select{display:none!important;max-width:110px;min-width:70px;height:38px;padding:0 5px;border:1px solid rgba(255,255,255,.18);border-radius:9px;background:#302a31;color:#fff;font-size:10px}#malCallOverlay .mal-audio-route select:disabled{opacity:.5}#malCallOverlay .mal-wa-control:disabled{opacity:.4;cursor:not-allowed}';
  s.textContent+='#malCallOverlay .mal-wa-control.is-pending{outline:2px solid #f0b85a!important;outline-offset:2px!important}#malMediaDiagnostics{position:relative;z-index:6;max-width:min(92vw,420px);margin:10px auto 0;padding:7px 10px;border:1px solid rgba(255,255,255,.18);border-radius:10px;background:rgba(10,9,12,.72);color:#fff;text-align:left;font-size:10px;line-height:1.45;pointer-events:auto}#malMediaDiagnostics summary{cursor:pointer;font-size:11px;font-weight:600}#malMediaDiagnosticText{margin:6px 0 0;white-space:pre-line;overflow-wrap:anywhere;font:10px/1.5 system-ui,sans-serif;color:rgba(255,255,255,.86)}#malCallOverlay.mal-video-mode #malMediaDiagnostics{position:absolute;top:118px;left:12px;right:12px;margin:0;max-width:none}';
  s.textContent+='#malCallOverlay{background:radial-gradient(ellipse at 50% 22%,#3a2633 0%,#19131b 44%,#0b0a0f 100%)!important}#malCallOverlay .mal-call-card{background:radial-gradient(ellipse at 50% 24%,rgba(103,53,78,.28),transparent 52%),linear-gradient(180deg,#17121a,#0d0c11)!important}#malCallOverlay header{padding-left:22px!important;padding-right:22px!important}#malCallOverlay header b{font-size:10px!important;letter-spacing:.18em!important;color:rgba(255,255,255,.72)!important}#malCallOverlay .mal-call-body{gap:14px!important}#malCallOverlay .mal-caller-avatar{border:1px solid rgba(255,255,255,.24)!important;box-shadow:0 0 0 8px rgba(255,255,255,.035),0 0 0 18px rgba(216,27,96,.045),0 22px 60px rgba(0,0,0,.35)!important}#malCallOverlay.mal-audio-mode .mal-caller-avatar{animation:malCallAura 4.5s ease-in-out infinite}#malCallOverlay .mal-caller-name{font-family:Fraunces,Georgia,serif!important;font-size:28px!important;letter-spacing:-.035em!important;font-weight:600!important}#malCallOverlay .mal-call-subtitle{font-size:12px!important;letter-spacing:.035em!important;color:rgba(255,255,255,.58)!important}#malCallOverlay .mal-call-statusline{gap:12px!important;margin-top:12px!important;padding:9px 15px!important;border:1px solid rgba(255,255,255,.10)!important;border-radius:999px!important;background:rgba(255,255,255,.055)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.04)!important}#malCallOverlay .mal-call-actions{gap:18px!important;width:calc(100% - 32px)!important;max-width:440px!important;align-self:center!important;margin:0 auto calc(18px + env(safe-area-inset-bottom))!important;padding:15px 14px calc(15px + env(safe-area-inset-bottom))!important;border:1px solid rgba(255,255,255,.11)!important;border-radius:25px!important;background:rgba(255,255,255,.065)!important;backdrop-filter:blur(22px) saturate(130%)!important;box-shadow:0 18px 45px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.05)!important}#malCallOverlay .mal-wa-control{border:1px solid rgba(255,255,255,.12)!important;background:rgba(255,255,255,.10)!important;box-shadow:0 5px 16px rgba(0,0,0,.16)!important;transition:transform .18s ease,background .18s ease,box-shadow .18s ease!important}#malCallOverlay .mal-wa-control.is-on{background:#fff!important;color:#26151e!important;box-shadow:0 7px 20px rgba(255,255,255,.13)!important}#malCallOverlay .mal-wa-control.is-muted{background:rgba(255,255,255,.12)!important;color:#fff!important}#malCallOverlay .mal-wa-control.hangup{background:linear-gradient(145deg,#f04d68,#c91e46)!important;border-color:#ff8396!important;box-shadow:0 8px 22px rgba(217,45,72,.28)!important}#malCallOverlay .mal-audio-route button{border:1px solid rgba(255,255,255,.14)!important;background:rgba(255,255,255,.10)!important}#malCallOverlay .mal-audio-route button.is-on{background:#fff!important;color:#26151e!important}#malCallOverlay.mal-video-mode #malJitsiMount{background:#07070a!important}#malCallOverlay.mal-video-mode .mal-call-actions{width:100%!important;max-width:none!important;margin:0!important;border:0!important;border-top:1px solid rgba(255,255,255,.10)!important;border-radius:28px 28px 0 0!important;background:linear-gradient(180deg,rgba(22,17,24,.66),rgba(8,8,11,.94))!important;box-shadow:0 -10px 35px rgba(0,0,0,.22)!important;padding:20px 12px calc(22px + env(safe-area-inset-bottom))!important}#malCallOverlay.mal-video-mode .mal-wa-control{background:rgba(255,255,255,.16)!important;border:1px solid rgba(255,255,255,.16)!important;box-shadow:0 7px 22px rgba(0,0,0,.22)!important}#malCallOverlay.mal-video-mode .mal-wa-control.is-on{background:#fff!important;color:#25151e!important}#malCallOverlay.mal-video-mode .mal-wa-control.hangup{background:linear-gradient(145deg,#f04d68,#c91e46)!important}@keyframes malCallAura{0%,100%{box-shadow:0 0 0 8px rgba(255,255,255,.035),0 0 0 18px rgba(216,27,96,.045),0 22px 60px rgba(0,0,0,.35)}50%{box-shadow:0 0 0 11px rgba(255,255,255,.045),0 0 0 24px rgba(216,27,96,.07),0 22px 60px rgba(0,0,0,.35)}}@media(max-width:380px){#malCallOverlay .mal-call-actions{gap:11px!important;width:calc(100% - 20px)!important;padding-left:8px!important;padding-right:8px!important}#malCallOverlay .mal-audio-route button{width:42px!important;height:42px!important;min-width:42px!important;min-height:42px!important}}@media(prefers-reduced-motion:reduce){#malCallOverlay.mal-audio-mode .mal-caller-avatar{animation:none!important}}';
  document.head.appendChild(s);
 }
 function overlay(title,body,actions,mount){
  ensureCallStyles();var old=document.getElementById('malCallOverlay');if(old)old.remove();
  var html='<div id="malCallOverlay" class="mal-call-overlay"><section class="mal-call-card"><header><b>MALACHITE</b><span style="font-size:12px;opacity:.8">'+esc(title)+'</span></header><div class="mal-call-body">'+body+'</div>'+(mount?'<div id="malJitsiMount"></div>':'')+(actions?'<div class="mal-call-actions">'+actions+'</div>':'')+'</section></div>';
  document.body.insertAdjacentHTML('beforeend',html);
 }
 function closeUI(){stopRingtone();if(jitsiApi){try{jitsiApi.dispose()}catch(e){}jitsiApi=null}var el=document.getElementById('malCallOverlay');if(el)el.remove()}
 window.malCloseCallUI=closeUI;
 function unlockCallAudio(){try{var C=window.AudioContext||window.webkitAudioContext;if(C){if(!ringContext)ringContext=new C();if(ringContext.state==='suspended')ringContext.resume().catch(function(){});var b=ringContext.createBuffer(1,1,ringContext.sampleRate),src=ringContext.createBufferSource();src.buffer=b;src.connect(ringContext.destination);src.start(0)}}catch(e){console.warn('Déverrouillage audio impossible',e)}}
 function stopRingtone(){if(ringTimer){clearInterval(ringTimer);ringTimer=null}if(navigator.vibrate&&navigator.vibrate(0)){} }
 function startRingtone(vibrate){stopRingtone();unlockCallAudio();function tone(){try{if(!ringContext)return;var now=ringContext.currentTime;[0,.34].forEach(function(offset){var osc=ringContext.createOscillator(),gain=ringContext.createGain();osc.type='sine';osc.frequency.value=offset===0?660:880;gain.gain.setValueAtTime(.0001,now+offset);gain.gain.exponentialRampToValueAtTime(.16,now+offset+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+offset+.23);osc.connect(gain);gain.connect(ringContext.destination);osc.start(now+offset);osc.stop(now+offset+.25)})}catch(e){console.warn('Sonnerie indisponible',e)}}tone();ringTimer=setInterval(tone,1600);if(vibrate!==false){try{if(navigator.vibrate)navigator.vibrate([500,250,500,900])}catch(e){}}}
 function clearCallNotification(id){if(!id||!navigator.serviceWorker)return;navigator.serviceWorker.getRegistration().then(function(reg){if(!reg||!reg.getNotifications)return;return reg.getNotifications({tag:'malachite-call-'+id}).then(function(list){list.forEach(function(n){n.close()})})}).catch(function(){})}
function dismissIncoming(id){
  if(!incoming||incoming.id!==id||callBusy||callState)return false;
  if(incomingExpiryTimer){clearTimeout(incomingExpiryTimer);incomingExpiryTimer=null}
  incoming=null;stopRingtone();clearCallNotification(id);closeUI();
  callDiag('incoming-call-dismissed',{reason:'remote-state-change'});
  return true;
 }
 function routeNotificationFallback(id,action){
  var target=new URL(location.href);target.searchParams.set('incoming_call',id);
  if(action==='reject')target.searchParams.set('incoming_action','reject');else target.searchParams.delete('incoming_action');
  location.href=target.href;
 }
 function bindNotificationMessages(){
  if(notificationMessageBound||!navigator.serviceWorker||typeof navigator.serviceWorker.addEventListener!=='function')return;
  notificationMessageBound=true;
  navigator.serviceWorker.addEventListener('message',function(event){
   var data=event&&event.data;
   if(!data||data.type!=='malachite-call-notification-action'||!/^[0-9a-f-]{36}$/i.test(String(data.call_session_id||'')))return;
   var id=data.call_session_id,uid=me&&me.id;
   if(!uid){routeNotificationFallback(id,data.action);return}
   if(data.action==='reject'){
    malCallRequestResult(sb.rpc('update_my_call_session_status',{p_id:id,p_status:'rejected'}),8000,'Refus depuis la notification').then(function(result){
     if(!me||me.id!==uid)return;
     if(result.error){console.warn('Refus depuis la notification non confirmé',result.error);return}
     clearCallNotification(id);dismissIncoming(id);callDiag('incoming-call-rejected-from-notification',{confirmed:true,viaMessage:true});
    }).catch(function(error){console.warn('Refus depuis la notification impossible',error)});
    return;
   }
   if(callState||callBusy||incoming)return;
   if(!notificationBridge.show){routeNotificationFallback(id,'answer');return}
   malCallRequestResult(sb.from('call_sessions').select('id,caller_id,callee_id,mode,status,room,expires_at').eq('id',id).eq('callee_id',uid).eq('status','pending').gt('expires_at',new Date().toISOString()).maybeSingle(),8000,'Lecture de l’appel depuis la notification').then(function(result){
    if(me&&me.id===uid&&!result.error&&result.data&&notificationBridge.show)notificationBridge.show(result.data);
   }).catch(function(error){console.warn('Impossible de reprendre l’appel entrant depuis la notification',error)});
  });
 }
 bindNotificationMessages();
 document.addEventListener('pointerdown',unlockCallAudio,{once:true,capture:true});document.addEventListener('keydown',unlockCallAudio,{once:true,capture:true});
 function stopCallInbox(){
  if(callInbox){try{sb.removeChannel(callInbox)}catch(e){}callInbox=null}
  if(incomingExpiryTimer){clearTimeout(incomingExpiryTimer);incomingExpiryTimer=null}
  notificationBridge.show=null;
  var hadIncoming=!!incoming;
  if(hadIncoming){stopRingtone();closeUI()}
  callInboxUserId=null;incoming=null;
 }
 function vapidKeyBytes(value){
   var base64=String(value||'').replace(/-/g,'+').replace(/_/g,'/');
   while(base64.length%4)base64+='=';
   var raw=atob(base64),bytes=new Uint8Array(raw.length);
   for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   return bytes;
  }
  async function saveCallPushSubscription(subscription,expectedUid){
   var uid=expectedUid||me&&me.id;
   if(!uid||!me||me.id!==uid||!subscription)throw new Error('Souscription push ou session utilisateur absente.');
   var saved=await malCallBoundedRequest(sb.functions.invoke('malachite-call-push',{body:{action:'subscribe',subscription:subscription.toJSON(),device_label:'Malachite · Android'}}),10000,'Enregistrement des notifications d’appel');
   if(!me||me.id!==uid)throw new Error('Session modifiée pendant l’enregistrement de la souscription push.');
   if(saved.error||!saved.data||saved.data.registered!==true)throw saved.error||new Error('Enregistrement de la souscription push non confirmé.');
   callDiag('push-subscription-registered',{registered:true});
   return true;
  }
  async function syncCallPushSubscription(){
   var uid=me&&me.id;if(!uid)return false;
   if(!navigator.serviceWorker||!window.PushManager||!('Notification' in window)){callDiag('push-sync-unsupported',{serviceWorker:!!navigator.serviceWorker,pushManager:!!window.PushManager,notificationApi:('Notification' in window)});return false}
   if(Notification.permission!=='granted'){callDiag('push-sync-skipped',{permission:Notification.permission,reason:'permission-not-granted'});return false}
   try{var reg=await malCallBoundedRequest(navigator.serviceWorker.ready,10000,'Service Worker des notifications d’appel');if(!me||me.id!==uid)return false;var sub=await malCallBoundedRequest(reg.pushManager.getSubscription(),8000,'Lecture de la souscription push');if(!me||me.id!==uid)return false;callDiag('push-subscription-state',{permission:Notification.permission,subscriptionPresent:!!sub});if(!sub)return false;await saveCallPushSubscription(sub,uid);return !!me&&me.id===uid}catch(error){callDiag('push-subscription-sync-error',{errorName:error&&typeof error.name==='string'?error.name:'unknown'});console.warn('Réactualisation de la souscription push d’appel impossible',error);return false}
  }
  // Allows the general notification opt-in to register incoming-call alerts too.
  window.malSyncCallPushSubscription=function(){
   if(!CALL_PROVIDER_ENABLED)return Promise.resolve(false);
   return syncCallPushSubscription();
  };
  window.malEnableCallNotifications=async function(){
   var uid=me&&me.id;
   try{
    if(!uid)throw new Error('Connecte-toi pour activer les notifications d’appel.');
    if(!navigator.serviceWorker||!window.PushManager||!('Notification' in window))throw new Error('Ce navigateur ne prend pas en charge les notifications push d’appel.');
    var permission=Notification.permission;
    if(permission!=='granted')permission=await Notification.requestPermission();
    if(!me||me.id!==uid)throw new Error('La session a changé. Recommence l’activation des notifications.');
    if(permission!=='granted')throw new Error('Permission de notification refusée par le navigateur.');
    var reg=await malCallBoundedRequest(navigator.serviceWorker.ready,10000,'Service Worker des notifications d’appel');if(!me||me.id!==uid)throw new Error('La session a changé. Recommence l’activation des notifications.');
    var sub=await malCallBoundedRequest(reg.pushManager.getSubscription(),8000,'Lecture de la souscription push');if(!me||me.id!==uid)throw new Error('La session a changé. Recommence l’activation des notifications.');
    if(!sub){
     var key=await malCallBoundedRequest(sb.functions.invoke('malachite-call-push',{body:{action:'public-key'}}),8000,'Chargement de la clé des notifications');
     if(!me||me.id!==uid)throw new Error('La session a changé. Recommence l’activation des notifications.');
     if(key.error||!key.data||typeof key.data.publicKey!=='string')throw key.error||new Error('Clé publique Push indisponible.');
     sub=await malCallBoundedRequest(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapidKeyBytes(key.data.publicKey)}),12000,'Activation des notifications push');
    }
    await saveCallPushSubscription(sub,uid);
    if(!me||me.id!==uid)throw new Error('La session a changé. Recommence l’activation des notifications.');
    alert('Notifications d’appel activées sur cet appareil. Android peut encore limiter les alertes si les notifications du navigateur sont coupées.');
    return true;
   }catch(error){if(!me||me.id!==uid)return false;console.error('Activation des notifications d’appel',error);alert('Notifications d’appel non activées : '+(error&&error.message||'erreur inconnue'));return false}
  };
 function startInbox(){
  if(!CALL_PROVIDER_ENABLED)return false;
  if(!me)return;var uid=me.id;
  if(callInbox&&callInboxUserId===uid)return;
  if(callInbox)stopCallInbox();
  callInboxUserId=uid;syncCallPushSubscription();
  function expireIncoming(id){
   if(!incoming||incoming.id!==id)return;
   if(callBusy||callState){incomingExpiryTimer=setTimeout(function(){expireIncoming(id)},1000);return}
   dismissIncoming(id);
  }
  function showIncomingCall(row){
   if(!row||row.status!=='pending'||new Date(row.expires_at)<=new Date()||!me||me.id!==uid)return;
   if(callState||callBusy||incoming)return;
   incoming=row;if(incomingExpiryTimer)clearTimeout(incomingExpiryTimer);incomingExpiryTimer=setTimeout(function(){expireIncoming(row.id)},Math.max(1000,new Date(row.expires_at).getTime()-Date.now()+800));var p=prof(row.caller_id)||{},name=p.prenom||'Un membre',photo=(p.photoUrls&&p.photoUrls[0])||(p.photos&&String(p.photos[0]||'').indexOf('https://')===0?p.photos[0]:'');
   startRingtone();preloadJitsiSdk();warmJaasTokenFunction();
   var avatar=photo?'<div id="malIncomingAvatar" class="mal-caller-avatar"><img src="'+esc(photo)+'" alt=""></div>':'<div id="malIncomingAvatar" class="mal-caller-avatar">'+esc(name.slice(0,1).toUpperCase())+'</div>';
   overlay('Appel entrant',avatar+'<div class="mal-call-person"><h2 class="mal-caller-name">'+esc(name)+'</h2><div class="mal-call-subtitle">Malachite · Appel '+(row.mode==='video'?'vidéo':'audio')+' entrant</div><div class="mal-call-statusline"><span>Appel entrant</span></div></div>','<button class="reject" onclick="malRejectCall()">Refuser</button><button class="accept" onclick="malAcceptCall()">Accepter</button>',false);hydrateCallAvatar('malIncomingAvatar',p);var incomingOverlay=document.getElementById('malCallOverlay');if(incomingOverlay)incomingOverlay.classList.add('mal-audio-mode');
  }
  notificationBridge.show=showIncomingCall;
  function syncPendingIncoming(){if(!me||me.id!==uid||callState||callBusy||incoming)return;sb.from('call_sessions').select('id,caller_id,callee_id,mode,status,room,expires_at').eq('callee_id',uid).eq('status','pending').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(1).maybeSingle().then(function(result){if(!result.error&&result.data)showIncomingCall(result.data)}).catch(function(error){console.warn('Synchronisation des appels entrants impossible',error)})}
  callInbox=sb.channel('malachite-call-inbox-'+uid).on('postgres_changes',{event:'INSERT',schema:'public',table:'call_sessions',filter:'callee_id=eq.'+uid},function(ev){var row=ev&&ev.new;if(!row||row.status!=='pending'||new Date(row.expires_at)<=new Date()||!me||me.id!==uid)return;if(callState||callBusy||incoming){if(!incoming||incoming.id!==row.id)sb.rpc('update_my_call_session_status',{p_id:row.id,p_status:'rejected'}).then(function(){});return}if(tab==='calls'&&!document.hidden)loadCallCenter();showIncomingCall(row)}).on('postgres_changes',{event:'INSERT',schema:'public',table:'call_sessions',filter:'caller_id=eq.'+uid},function(){if(tab==='calls'&&!document.hidden)loadCallCenter()}).on('postgres_changes',{event:'UPDATE',schema:'public',table:'call_sessions',filter:'caller_id=eq.'+uid},function(){if(tab==='calls'&&!document.hidden)loadCallCenter()}).on('postgres_changes',{event:'UPDATE',schema:'public',table:'call_sessions',filter:'callee_id=eq.'+uid},function(ev){var row=ev&&ev.new;if(row&&['accepted','ended','rejected','expired'].indexOf(row.status)>=0)dismissIncoming(row.id);if(tab==='calls'&&!document.hidden)loadCallCenter()}).subscribe(function(status){if(status==='SUBSCRIBED')syncPendingIncoming();if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){if(callInboxUserId===uid){callInbox=null;callInboxUserId=null}console.warn('Réception des appels indisponible : '+status)}});
  var notificationParams=new URLSearchParams(location.search),incomingId=notificationParams.get('incoming_call'),incomingAction=notificationParams.get('incoming_action');
  if(incomingId&&/^[0-9a-f-]{36}$/i.test(incomingId)){
   sb.from('call_sessions').select('id,caller_id,callee_id,mode,status,room,expires_at').eq('id',incomingId).eq('callee_id',uid).eq('status','pending').gt('expires_at',new Date().toISOString()).maybeSingle()
    .then(function(result){
     if(result.error||!result.data)return;
     if(incomingAction==='reject'){
      sb.rpc('update_my_call_session_status',{p_id:incomingId,p_status:'rejected'}).then(function(rejected){
       if(rejected.error){console.warn('Refus depuis la notification non confirmé',rejected.error);showIncomingCall(result.data);return}
       clearCallNotification(incomingId);
       callDiag('incoming-call-rejected-from-notification',{confirmed:true});
      }).catch(function(error){console.warn('Refus depuis la notification impossible',error);showIncomingCall(result.data)});
     }else{
      showIncomingCall(result.data);
     }
     history.replaceState({},'',location.pathname+location.hash);
    })
    .catch(function(error){console.warn('Impossible de reprendre l’appel entrant depuis la notification',error)});
  }
 }
 function startCallStatusPolling(id){
  var uid=me&&me.id;if(!uid||!callState||(callState.caller_id!==uid&&callState.callee_id!==uid))return;
  if(callStatusPollTimer)clearInterval(callStatusPollTimer);
  var busy=false,timer=null;
  var check=async function(){
   if(!me||me.id!==uid||!callState||callState.id!==id||(callState.caller_id!==uid&&callState.callee_id!==uid)){if(timer!==null)clearInterval(timer);if(callStatusPollTimer===timer)callStatusPollTimer=null;return}
   if(busy)return;
   busy=true;
   try{
    var current=await malCallBoundedRequest(sb.from('call_sessions').select('status').eq('id',id).maybeSingle(),8000,'Vérification de la session d’appel');
    if(!me||me.id!==uid||!callState||callState.id!==id||(callState.caller_id!==uid&&callState.callee_id!==uid))return;
    if(!current.error&&current.data){
     var status=current.data.status;callState.status=status;
     if(status==='accepted'&&callState.caller&&!jitsiApi&&joiningCallId!==id)joinJitsi(callState);
     else if(status==='rejected'){alert('L’autre membre a refusé l’appel.');await finishCall(false)}
     else if(status==='ended'||status==='expired'){if(status==='expired'&&callState.caller)alert('Pas de réponse.');await finishCall(false)}
    }
   }catch(error){if(me&&me.id===uid&&callState&&callState.id===id)console.warn('Vérification de l’état de l’appel impossible',error)}
   finally{if(me&&me.id===uid&&callState&&callState.id===id&&(callState.caller_id===uid||callState.callee_id===uid))busy=false}
  };
  check();timer=setInterval(check,3500);callStatusPollTimer=timer;
 }
 async function watchAcceptedCall(state){var uid=me&&me.id;if(!uid||!state||!state.id||(state.caller_id!==uid&&state.callee_id!==uid))return;if(sessionChannel){try{sb.removeChannel(sessionChannel)}catch(e){}sessionChannel=null}var id=state.id,ch=sb.channel('malachite-call-session-'+id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'call_sessions',filter:'id=eq.'+id},function(ev){var row=ev&&ev.new;if(!me||me.id!==uid||!row||!callState||callState.id!==id)return;callState.status=row.status;if(row.status==='ended'||row.status==='rejected'||row.status==='expired')finishCall(false)});sessionChannel=ch;try{await subscribeReady(ch);if(!me||me.id!==uid||!callState||callState.id!==id)return;var current=await malCallBoundedRequest(sb.from('call_sessions').select('status').eq('id',id).maybeSingle(),8000,'Vérification de la session d’appel');if(!me||me.id!==uid||!callState||callState.id!==id)return;if(current.error)throw current.error;if(current.data&&['ended','rejected','expired'].indexOf(current.data.status)>=0){callState.status=current.data.status;await finishCall(false)}}catch(error){if(me&&me.id===uid)console.warn('Realtime de l’appel indisponible, contrôle de secours activé',error)}finally{if(me&&me.id===uid&&callState&&callState.id===id)startCallStatusPolling(id)}} async function acceptIncoming(){var uid=me&&me.id,row=incoming;if(!uid||!row||row.callee_id!==uid||callBusy)return;callAcceptStartedAt=performance.now();callFirstAudioRtpLogged=false;callMicManuallyChanged=false;callDiag('accept-click',{mode:row.mode});callBusy=true;var acceptButton=document.querySelector('#malCallOverlay .accept');if(acceptButton){acceptButton.disabled=true;acceptButton.textContent='Connexion…'}stopRingtone();unlockCallAudio();try{var r=await malCallBoundedRequest(sb.rpc('update_my_call_session_status',{p_id:row.id,p_status:'accepted'}),12000,'Acceptation de l’appel');if(!me||me.id!==uid)return;var accepted=Array.isArray(r.data)?r.data[0]:r.data;if(r.error)throw r.error;if(!accepted||accepted.status!=='accepted'||new Date(accepted.expires_at).getTime()<=Date.now())throw new Error('Cet appel n’est plus en attente ou a expiré.');clearCallNotification(row.id);if(incomingExpiryTimer){clearTimeout(incomingExpiryTimer);incomingExpiryTimer=null}callState={id:accepted.id,caller:false,caller_id:accepted.caller_id,callee_id:accepted.callee_id,mode:accepted.mode,room:accepted.room,status:accepted.status};incoming=null;watchAcceptedCall(callState);await joinJitsi(callState)}catch(error){if(!me||me.id!==uid){if(callState&&callState.id===row.id)await finishCall(false);return}console.error('Acceptation de l’appel Malachite',error);if(callState&&callState.id===row.id)await finishCall(true);else{incoming=null;callAcceptStartedAt=0;callFirstAudioRtpLogged=false;closeUI()}alert('Impossible de rejoindre l’appel : '+(error&&error.message?error.message:'vérifie ta connexion puis réessaie.'))}finally{callBusy=false}}
 async function rejectIncoming(){var uid=me&&me.id,row=incoming;if(!uid||!row||row.callee_id!==uid||callBusy)return;callBusy=true;var rejectButton=document.querySelector('#malCallOverlay .reject'),acceptButton=document.querySelector('#malCallOverlay .accept'),statusNode=document.getElementById('malCallStatus');if(rejectButton){rejectButton.disabled=true;rejectButton.textContent='Refus…'}if(acceptButton)acceptButton.disabled=true;stopRingtone();try{var result=await malCallBoundedRequest(sb.rpc('update_my_call_session_status',{p_id:row.id,p_status:'rejected'}),10000,'Refus de l’appel');if(!me||me.id!==uid)return;if(result.error)throw result.error;clearCallNotification(row.id);if(incomingExpiryTimer){clearTimeout(incomingExpiryTimer);incomingExpiryTimer=null}incoming=null;closeUI()}catch(error){if(!me||me.id!==uid)return;console.error('Refus de l’appel Malachite',error);if(statusNode)statusNode.textContent='Refus non confirmé · vérifie la connexion et réessaie';if(rejectButton){rejectButton.disabled=false;rejectButton.textContent='Réessayer'}if(acceptButton)acceptButton.disabled=false;startRingtone()}finally{callBusy=false}}
 window.malAcceptCall=acceptIncoming;window.malRejectCall=rejectIncoming;
 async function hasPass(expectedUid){
  var uid=expectedUid||me&&me.id;if(!uid||!me||me.id!==uid)return false;
  var s=await malCallBoundedRequest(sb.from('statuts').select('premium_until').eq('user_id',uid).maybeSingle(),8000,'Vérification de Premium');
  if(!me||me.id!==uid)return false;if(s.error)throw s.error;
  if(s.data&&s.data.premium_until&&new Date(s.data.premium_until).getTime()>Date.now())return true;
  var r=await malCallBoundedRequest(sb.from('paiements').select('id,entitlement_expires_at,reviewed_at,created_at').eq('user_id',uid).eq('offre','Appels').eq('statut','valide').limit(20),8000,'Vérification du Pass Appels');
  if(!me||me.id!==uid)return false;if(r.error)throw r.error;var now=Date.now();return !!(r.data||[]).some(function(x){var until=x.entitlement_expires_at||((x.reviewed_at||x.created_at)?new Date(x.reviewed_at||x.created_at).getTime()+7*86400000:0);return until>now});
 }
 function subscribeReady(ch){return new Promise(function(resolve,reject){var done=false,t=setTimeout(function(){if(!done){done=true;reject(new Error('Le service temps réel ne répond pas.'))}},12000);ch.subscribe(function(status,error){if(done)return;if(status==='SUBSCRIBED'){done=true;clearTimeout(t);resolve()}else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){done=true;clearTimeout(t);reject(error||new Error('Connexion Realtime impossible'))}})})}
 function dispatchIncomingCallPushWithRetry(sessionId,uid,expiresAt,attempt){
  attempt=Number(attempt)||1;
  var expiry=Date.parse(expiresAt);
  if(!me||me.id!==uid||!callState||callState.id!==sessionId||callState.status!=='pending'||!Number.isFinite(expiry)||expiry<=Date.now())return;
  sb.functions.invoke('malachite-call-push',{body:{action:'notify',session_id:sessionId}})
   .then(function(push){
    if(!me||me.id!==uid||!callState||callState.id!==sessionId||callState.status!=='pending')return;
    if(push&&push.error){
     var status=Number(push.error.context&&push.error.context.status||push.error.status||0);
     console.warn('Notification push de l’appel non envoyée',push.error);
     if(attempt<3&&(status===0||status===408||status===429||status>=500)){
      window.setTimeout(function(){dispatchIncomingCallPushWithRetry(sessionId,uid,expiresAt,attempt+1)},31000);
     }
     return;
    }
    var data=push&&push.data||{},sent=Number(data.sent||0),failed=Number(data.failed||0);
    callDiag('push-provider-result',{attempt:attempt,sent:sent,removed:Number(data.removed||0),failed:failed,reason:typeof data.reason==='string'?data.reason:'none'});
    // The database allows three attempts, at least 30 seconds apart. Retry only
    // when every provider delivery failed, so a successful device is never rung twice.
    if(failed>0&&sent===0&&attempt<3){
     window.setTimeout(function(){dispatchIncomingCallPushWithRetry(sessionId,uid,expiresAt,attempt+1)},31000);
    }
   })
   .catch(function(error){
    if(!me||me.id!==uid||!callState||callState.id!==sessionId||callState.status!=='pending')return;
    console.warn('Notification push de l’appel indisponible',error);
    if(attempt<3)window.setTimeout(function(){dispatchIncomingCallPushWithRetry(sessionId,uid,expiresAt,attempt+1)},31000);
   });
 }
 async function startCall(mode){
  var uid=me&&me.id;unlockCallAudio();
  if(!uid){alert('Connecte-toi pour passer un appel.');return}
  if(!CALL_PROVIDER_ENABLED&&!(await refreshCallProviderStatus(true))){if(!me||me.id!==uid)return;alert('Les appels audio et vidéo ne sont pas encore activés : le fournisseur JaaS sécurisé doit être configuré et vérifié.');return}
  if(!me||me.id!==uid)return;
  if(!me||!open){alert('Ouvre une conversation avant d’appeler.');return}
  if(mode!=='audio'&&mode!=='video')mode='audio';
  if(!mutual){alert('Appel impossible : un match réciproque est nécessaire.');return}
  if(callBusy||callState){alert('Un appel est déjà en cours.');return}
  var target=open,targetProfile=prof(target)||{};
  callMicManuallyChanged=false;callBusy=true;preloadJitsiSdk();warmJaasTokenFunction();
  try{
   var entitled=await hasPass(uid);if(!me||me.id!==uid)return;if(!entitled){alert('Accès aux appels non actif : Premium ou Pass Appels validé (1 USD / 7 jours) requis.');go('offres');return}
   callAcceptStartedAt=performance.now();callFirstAudioRtpLogged=false;callDiag('outgoing-call-started',{mode:mode});
   if(!me||me.id!==uid||open!==target)throw new Error('La conversation ou la session a changé. Relance l’appel depuis la bonne conversation.');
   var id=crypto.randomUUID(),room='Malachite-'+id.replace(/-/g,'');
   var ch=sb.channel('malachite-call-session-'+id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'call_sessions',filter:'id=eq.'+id},function(ev){
    var row=ev&&ev.new;if(!me||me.id!==uid||!row||!callState||callState.id!==id)return;callState.status=row.status;
    if(row.status==='accepted'&&callState.caller&&!jitsiApi)joinJitsi(callState);
    else if(row.status==='rejected'){alert('L’autre membre a refusé l’appel.');finishCall(false)}
    else if(row.status==='ended'||row.status==='expired'){finishCall(false);if(row.status==='expired')alert('Pas de réponse.')} 
   });
   await subscribeReady(ch);if(!me||me.id!==uid){try{sb.removeChannel(ch)}catch(e){}throw new Error('La session a changé pendant la préparation de l’appel.')}sessionChannel=ch;
   var ins=await malCallBoundedRequest(sb.rpc('start_call_session',{p_id:id,p_callee_id:target,p_room:room,p_mode:mode,p_expires_at:null}),12000,'Création de la session d’appel');
   if(!me||me.id!==uid){try{sb.removeChannel(ch)}catch(e){}if(sessionChannel===ch)sessionChannel=null;throw new Error('La session a changé pendant la création de l’appel.')}if(ins.error)throw ins.error;
   var created=Array.isArray(ins.data)?ins.data[0]:ins.data;
   if(!created||!created.id||!created.expires_at)throw new Error('La base n’a pas confirmé la création et l’expiration de l’appel.');
   var pendingExpiryAt=Date.parse(created.expires_at);if(!Number.isFinite(pendingExpiryAt)||pendingExpiryAt<=Date.now())throw new Error('La session d’appel a expiré avant sa confirmation.');
   callState={id:created.id,caller:true,caller_id:created.caller_id,callee_id:created.callee_id,mode:created.mode,room:created.room,status:created.status,expires_at:created.expires_at};
   startCallStatusPolling(id);
   dispatchIncomingCallPushWithRetry(created.id,uid,created.expires_at,1);
   var targetPhoto=targetProfile.photoUrls&&targetProfile.photoUrls[0]||'',targetAvatar=targetPhoto?'<div id="malOutgoingAvatar" class="mal-caller-avatar"><img src="'+esc(targetPhoto)+'" alt=""></div>':'<div id="malOutgoingAvatar" class="mal-caller-avatar">'+esc((targetProfile.prenom||'M').slice(0,1).toUpperCase())+'</div>';overlay(mode==='video'?'Appel vidéo en cours':'Appel audio en cours',targetAvatar+'<div class="mal-call-person"><h2 class="mal-caller-name">'+esc(targetProfile.prenom||'Ton match')+'</h2><div class="mal-call-subtitle">Malachite · Appel sécurisé</div><div class="mal-call-statusline"><span id="malCallStatus">Appel sortant · En attente de réponse…</span></div></div>','<button class="hangup" onclick="malHangup()">Annuler l’appel</button>',false);hydrateCallAvatar('malOutgoingAvatar',targetProfile);var outgoingOverlay=document.getElementById('malCallOverlay');if(outgoingOverlay)outgoingOverlay.classList.add('mal-audio-mode');startRingtone(false);
   var expirePendingCall=async function(){
    if(!me||me.id!==uid||!callState||callState.id!==id||callState.finishing||callState.status!=='pending')return;
    try{
     var result=await malCallBoundedRequest(sb.rpc('update_my_call_session_status',{p_id:id,p_status:'expired'}),8000,'Expiration de l’appel');
     if(!me||me.id!==uid||!callState||callState.id!==id)return;
     if(result.error)throw result.error;
     var latest=Array.isArray(result.data)?result.data[0]:result.data;
     if(!latest||!latest.status)throw new Error('État serveur de l’appel non confirmé.');
     callState.status=latest.status;
     if(latest.status==='accepted'){if(callState.caller&&!jitsiApi)await joinJitsi(callState);return}
     if(latest.status==='pending'){callState.timeout=setTimeout(expirePendingCall,3000);return}
     if(latest.status==='expired'){finishCall(false);alert('Aucune réponse. Réessaie plus tard.');return}
     if(latest.status==='rejected'){alert('L’autre membre a refusé l’appel.');finishCall(false);return}
     if(latest.status==='ended'){finishCall(false);return}
    }catch(error){
     if(!me||me.id!==uid)return;
     console.warn('Expiration de l’appel non confirmée, nouvelle vérification serveur',error);
     if(callState&&callState.id===id&&!callState.finishing)callState.timeout=setTimeout(expirePendingCall,3000);
    }
   };
   callState.timeout=setTimeout(expirePendingCall,Math.max(1000,pendingExpiryAt-Date.now()+500));
  }catch(e){if(!me||me.id!==uid){if(sessionChannel){try{sb.removeChannel(sessionChannel)}catch(error){}sessionChannel=null}return}console.error('Appel Malachite',e);var em=e&&e.message?e.message:'erreur inconnue';if(em.indexOf('call_entitlement_required')>=0)em='Les appels nécessitent Premium actif ou un Pass Appels validé.';else if(em.indexOf('mutual_match_required')>=0)em='Appel impossible : ce membre ne figure pas comme match réciproque dans la base. Ouvre un match confirmé.';else if(em.indexOf('call_already_active')>=0)em='Un appel est déjà en cours pour toi ou ce membre. Termine-le avant de recommencer.';else if(em.indexOf('row-level security')>=0||em.indexOf('42501')>=0)em='La base a refusé la création de l’appel. Réessaie après reconnexion.';alert('Appel impossible : '+em);if(sessionChannel){sb.removeChannel(sessionChannel);sessionChannel=null}callState=null;callAcceptStartedAt=0;callFirstAudioRtpLogged=false}
  finally{callBusy=false}
 }
 async function loadJitsi(appId){
  if(window.JitsiMeetExternalAPI){if(jaasSdkAppId!==appId)return Promise.reject(new Error('Le SDK JaaS chargé ne correspond pas à l’application de la session.'));return Promise.resolve()}
  if(jaasSdkPromise){
   if(jaasSdkAppId!==appId)return Promise.reject(new Error('Le SDK JaaS déjà chargé ne correspond pas à l’application de la session.'));
   return jaasSdkPromise;
  }
  var scriptUrl=window.MalCallRuntime.jaasApiScriptUrl(appId);
  var existing=document.querySelector('script[data-mal-jitsi]');
  if(existing&&existing.src!==scriptUrl)return Promise.reject(new Error('Le SDK JaaS chargé ne correspond pas à l’AppID de la session.'));
  jaasSdkAppId=appId;
  jaasSdkPromise=new Promise(function(resolve,reject){
   var settled=false,timer=null,s=existing,created=!s;
   function finish(error){
    if(settled)return;settled=true;if(timer)clearTimeout(timer);
    if(error){jaasSdkPromise=null;jaasSdkAppId=null;if(s&&s.parentNode)s.parentNode.removeChild(s);reject(error);return}
    if(!window.JitsiMeetExternalAPI){jaasSdkPromise=null;jaasSdkAppId=null;reject(new Error('Le SDK JaaS est chargé mais son API est indisponible.'));return}
    callDiag('jaas-sdk-loaded',{sdkOrigin:new URL(scriptUrl).origin,appScopedUrl:true});resolve();
   }
   if(!s){s=document.createElement('script');s.src=scriptUrl;s.async=true;s.fetchPriority='high';s.dataset.malJitsi='1'}
   s.addEventListener('load',function(){finish()},{once:true});
   s.addEventListener('error',function(){finish(new Error('Impossible de charger le SDK JaaS pour cette application.'))},{once:true});
   timer=setTimeout(function(){if(window.JitsiMeetExternalAPI)finish();else finish(new Error('Délai du SDK JaaS dépassé.'))},15000);
   if(created)document.head.appendChild(s);
   if(window.JitsiMeetExternalAPI)finish();
  });
  return jaasSdkPromise;
 }
 function warmJaasTokenFunction(){
  if(!sb||!sb.functions||typeof sb.functions.invoke!=='function'||jaasEdgeWarmPromise)return jaasEdgeWarmPromise;
  var now=Date.now();if(now-jaasEdgeWarmAt<30000)return null;jaasEdgeWarmAt=now;
  jaasEdgeWarmPromise=malCallBoundedRequest(sb.functions.invoke('malachite-jaas-token',{body:{action:'status'}}),8000,'Préparation du fournisseur d’appel').then(function(result){
   if(result.error)throw result.error;
   var data=result.data||{},enabled=data.enabled===true&&data.configured===true&&typeof data.app_id==='string'&&/^vpaas-magic-cookie-[a-f0-9]{32}$/i.test(data.app_id);
   CALL_PROVIDER_ENABLED=enabled;window.CALL_PROVIDER_ENABLED=enabled;JAAS_PUBLIC_APP_ID=enabled?data.app_id:'';
   if(!enabled){callDiag('jaas-edge-prewarm-skipped',{enabled:data.enabled===true,configured:data.configured===true});return}
   callDiag('jaas-edge-prewarmed');preloadJitsiSdk();
  }).catch(function(error){callDiag('jaas-edge-prewarm-failed',{errorType:error&&typeof error.name==='string'?error.name:'unknown'})}).finally(function(){jaasEdgeWarmPromise=null});
  return jaasEdgeWarmPromise;
 }
 function startCallClock(){if(callStartedAt)return;callStartedAt=Date.now();clearInterval(callClockTimer);callClockTimer=setInterval(function(){var node=document.getElementById('malCallTimer');if(node&&callStartedAt){var n=Math.floor((Date.now()-callStartedAt)/1000);node.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}},1000)}
 function preloadJitsiSdk(){
  if(!CALL_PROVIDER_ENABLED||!JAAS_PUBLIC_APP_ID||window.JitsiMeetExternalAPI)return;
  loadJitsi(JAAS_PUBLIC_APP_ID).then(function(){callDiag('jaas-sdk-preloaded',{appScopedUrl:true})}).catch(function(error){callDiag('jaas-sdk-preload-failed',{errorType:error&&typeof error.name==='string'?error.name:'unknown'});console.warn('Préchargement du SDK JaaS indisponible',error)});
 }
 async function joinJitsi(state){
  var uid=me&&me.id;if(!uid||!state||(state.caller_id!==uid&&state.callee_id!==uid)||!callState||callState.id!==state.id||joiningCallId===state.id||jitsiApi)return;
  joiningCallId=state.id;callMicProblem='';callCameraProblem='';state.conferenceJoined=false;
  if(state.joinTimeout)clearTimeout(state.joinTimeout);
  state.joinTimeout=setTimeout(function(){
   if(!me||me.id!==uid||!callState||callState.id!==state.id||state.finishing||state.conferenceJoined)return;
   callDiag('jaas-join-timeout',{sdkReady:!!window.JitsiMeetExternalAPI,iframeCreated:!!jitsiApi});
   var status=document.getElementById('malCallStatus');if(status)status.textContent='Connexion JaaS non confirmée après 45 secondes.';
   finishCall(true).then(function(){alert('Impossible de rejoindre la salle d’appel. La session a été terminée automatiquement. Réessaie.')});
  },45000);
  try{
   var tokenStartedAt=performance.now();callDiag('call-token-request-start',{mode:state.mode});
   var tokenResult=await malCallBoundedRequest(sb.functions.invoke('malachite-jaas-token',{body:{action:'token',session_id:state.id}}),10000,'Préparation du jeton d’appel');
   if(!me||me.id!==uid||!callState||callState.id!==state.id)return;
   callDiag('call-token-ready',{mode:state.mode,ok:!tokenResult.error&&!!(tokenResult.data&&tokenResult.data.jwt),requestDurationMs:Math.round(performance.now()-tokenStartedAt)});
   if(tokenResult.error||!tokenResult.data||typeof tokenResult.data.jwt!=='string'||tokenResult.data.domain!=='8x8.vc'||typeof tokenResult.data.roomName!=='string')throw tokenResult.error||new Error('Jeton JaaS invalide ou absent');
   var jaasAppId=window.MalCallRuntime.jaasAppIdFromRoomName(tokenResult.data.roomName);callDiag('jaas-token-validated',{domain:tokenResult.data.domain,appIdFormatValid:true,roomFormatValid:true});
   var sdkStartedAt=performance.now();await loadJitsi(jaasAppId);if(!me||me.id!==uid||!callState||callState.id!==state.id)return;callDiag('jaas-sdk-ready',{loadDurationMs:Math.round(performance.now()-sdkStartedAt)});
   if(!callState||callState.id!==state.id)return;
   var p=prof(state.caller?state.callee_id:state.caller_id)||{},name=(mine&&mine.prenom)||'Membre Malachite';
   var callTitle=state.mode==='video'?'Appel vidéo':'Appel audio';
   var remotePhoto=p.photoUrls&&p.photoUrls[0]||'',remoteAvatar=remotePhoto?'<div id="malConnectedAvatar" class="mal-caller-avatar"><img src="'+esc(remotePhoto)+'" alt=""></div>':'<div id="malConnectedAvatar" class="mal-caller-avatar">'+esc((p.prenom||'M').slice(0,1).toUpperCase())+'</div>';var callBody=remoteAvatar+'<div class="mal-call-person"><b class="mal-caller-name">'+esc(p.prenom||'Ton match')+'</b><div class="mal-call-subtitle">Malachite · Appel sécurisé</div><div class="mal-call-statusline"><span id="malCallStatus">Connexion à l’appel…</span><small id="malCallTimer"></small></div><details id="malMediaDiagnostics"><summary>Diagnostic média</summary><pre id="malMediaDiagnosticText">En attente des états micro, caméra et transport…</pre></details></div>';
   var micSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
   var camSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h8A2.5 2.5 0 0 1 16 7.5v9a2.5 2.5 0 0 1-2.5 2h-8A2.5 2.5 0 0 1 3 16.5zM16 10l5-3v10l-5-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
   var flipSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-3M4 7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3m4-6 2-2 2 2m-2-2v6m-4-2 2 2 2-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
   var speakerSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm13-1a6 6 0 0 1 0 8m2-11a10 10 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
   var hangSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14.5c4.8-4 11.2-4 16 0l-2.1 4.1a1.5 1.5 0 0 1-1.8.7l-2.3-1a1.5 1.5 0 0 1-.9-1.4v-1.2a12 12 0 0 0-3.8 0v1.2a1.5 1.5 0 0 1-.9 1.4l-2.3 1a1.5 1.5 0 0 1-1.8-.7z" fill="currentColor"/></svg>';
   var routeControl='<div class="mal-audio-route" id="malAudioRoute"><button type="button" id="malAudioSpeaker" class="mal-wa-control" disabled onclick="malToggleSpeaker()" aria-label="Basculer le haut-parleur" title="Haut-parleur">'+speakerSvg+'</button><select id="malAudioOutput" aria-label="Choisir la sortie audio" onchange="malSetAudioOutput(this.value)"><option value="">Sortie audio automatique</option></select></div>';
   var callControls=(state.mode==='video'?'<button type="button" class="mal-wa-control mal-control-toggle" id="malCameraBtn" onclick="malToggleCamera()" aria-pressed="false" aria-label="Activer la caméra" title="Caméra">'+camSvg+'</button><button type="button" class="mal-wa-control" id="malFlipCameraBtn" onclick="malFlipCamera()" aria-label="Basculer caméra avant/arrière" title="Changer de caméra">'+flipSvg+'</button>':'')+'<button type="button" class="mal-wa-control mal-control-toggle" id="malMicBtn" onclick="malToggleMic()" aria-pressed="false" aria-label="Activer le micro" title="Microphone">'+micSvg+'</button>'+routeControl+'<button type="button" class="mal-wa-control hangup" onclick="malHangup()" aria-label="Raccrocher" title="Raccrocher">'+hangSvg+'</button>';
   overlay(callTitle,callBody,callControls,true);hydrateCallAvatar('malConnectedAvatar',p);
   var callOverlay=document.getElementById('malCallOverlay');if(callOverlay){callOverlay.classList.add(state.mode==='video'?'mal-video-mode':'mal-audio-mode');if(state.mode==='video'){var callHeader=callOverlay.querySelector('header');if(callHeader)callHeader.innerHTML='<span class="mal-wa-topline"><span aria-hidden="true"><i class=mi-lock aria-hidden=true></i></span> Appel vidéo privé · Malachite</span>'}}var mount=document.getElementById('malJitsiMount');
   if(!mount)throw new Error('Interface de l’appel introuvable.');
   jitsiApi=new JitsiMeetExternalAPI(tokenResult.data.domain,{
    roomName:tokenResult.data.roomName,jwt:tokenResult.data.jwt,parentNode:mount,width:'100%',height:'100%',userInfo:{displayName:name},
    configOverwrite:{prejoinConfig:{enabled:false,showAudioTest:false,showHangUp:false},enableWelcomePage:false,disableInitialGUM:false,startAudioOnly:state.mode==='audio',startWithAudioMuted:false,startWithVideoMuted:true,startSilent:false,disableAEC:false,disableAGC:false,disableNS:false,disableAP:false,enableNoAudioDetection:true,enableNoisyMicDetection:true,disableDeepLinking:true,disableInviteFunctions:true,hideConferenceTimer:true,resolution:480,p2p:{enabled:false},toolbarButtons:[]},interfaceConfigOverwrite:{TOOLBAR_BUTTONS:[],SHOW_JITSI_WATERMARK:false,SHOW_BRAND_WATERMARK:false,SHOW_POWERED_BY:false,DEFAULT_BACKGROUND:'#09090d'}
   });
   var callApi=jitsiApi;function isCurrentConference(){return !!me&&me.id===uid&&jitsiApi===callApi&&!!callState&&callState.id===state.id}
   var callFrame=typeof jitsiApi.getIFrame==='function'?jitsiApi.getIFrame():null;
   if(callFrame){callFrame.setAttribute('allow','camera *; microphone *; autoplay *; speaker-selection *; fullscreen *; display-capture *; clipboard-write *');callFrame.setAttribute('allowfullscreen','true');callFrame.setAttribute('playsinline','true');callFrame.style.width='100%';callFrame.style.height='100%';callDiag('jaas-iframe-created',{iframeOrigin:callFrame.src?new URL(callFrame.src,location.href).origin:'unknown',cameraDelegated:callFrame.allow.indexOf('camera *')>=0,microphoneDelegated:callFrame.allow.indexOf('microphone *')>=0,mediaMode:state.mode})}
   callStartedAt=0;remoteParticipantConnected=false;
   clearInterval(callClockTimer);callClockTimer=null;if(callMediaStatsTimer){clearInterval(callMediaStatsTimer);callMediaStatsTimer=null}callMediaStatsBusy=false;callMediaStats={audioUpload:0,audioDownload:0,videoUpload:0,videoDownload:0,videoFramesDecoded:0,updatedAt:0,iceState:'unknown'};
   jitsiApi.addListener('videoConferenceJoined',function(){if(!isCurrentConference())return;
    state.conferenceJoined=true;if(state.joinTimeout){clearTimeout(state.joinTimeout);state.joinTimeout=null}
    if(!remoteParticipantConnected){if(state.remoteJoinTimeout)clearTimeout(state.remoteJoinTimeout);state.remoteJoinTimeout=setTimeout(function(){if(!isCurrentConference()||remoteParticipantConnected)return;callDiag('jaas-remote-join-timeout',{participantCount:typeof callApi.getNumberOfParticipants==='function'?callApi.getNumberOfParticipants():null});var status=document.getElementById('malCallStatus');if(status)status.textContent='Le correspondant ne s’est pas connecté.';finishCall(true).then(function(){alert('Le correspondant n’a pas rejoint la salle. La session a été terminée automatiquement.')})},60000)}
    callDiag('conference-joined',{mode:state.mode});
    requestCallMicAutoUnmute(jitsiApi,state.id)
    var node=document.getElementById('malCallStatus');
    if(node)node.textContent='Appel connecté · activation du média à vérifier';
    loadAudioOutputDevices();
    updateCallAudioStatus();
    startCallMediaStatsPolling();
   });
   jitsiApi.addListener('deviceListChanged',function(){if(!isCurrentConference())return;loadAudioOutputDevices()});
   jitsiApi.addListener('participantJoined',function(){if(!isCurrentConference())return;if(state.joinTimeout){clearTimeout(state.joinTimeout);state.joinTimeout=null}if(state.remoteJoinTimeout){clearTimeout(state.remoteJoinTimeout);state.remoteJoinTimeout=null}callDiag('remote-participant-joined',{participantCount:typeof jitsiApi.getNumberOfParticipants==='function'?jitsiApi.getNumberOfParticipants():null});if(remoteLeaveTimer){clearTimeout(remoteLeaveTimer);remoteLeaveTimer=null}remoteParticipantConnected=true;stopRingtone();startCallClock();var status=document.getElementById('malCallStatus');if(status)status.textContent='Appel connecté';updateCallAudioStatus()});
   jitsiApi.addListener('participantLeft',function(){if(!isCurrentConference())return;remoteParticipantConnected=false;var status=document.getElementById('malCallStatus');if(status)status.textContent='Correspondant déconnecté · tentative de reconnexion…';updateCallAudioStatus();if(remoteLeaveTimer)clearTimeout(remoteLeaveTimer);remoteLeaveTimer=setTimeout(function(){if(!isCurrentConference())return;remoteLeaveTimer=null;if(typeof callApi.getNumberOfParticipants==='function'&&callApi.getNumberOfParticipants()<=1)finishCall(true)},15000)});
   jitsiApi.addListener('audioAvailabilityChanged',function(event){if(!isCurrentConference())return;callDiag(event&&event.available===true?'microphone-available':'audio-availability',{available:event&&typeof event.available==='boolean'?event.available:null,permissionState:callMicPermissionState});if(event&&event.available===true)requestCallMicAutoUnmute(jitsiApi,state.id);updateCallAudioStatus()});
    jitsiApi.addListener('videoAvailabilityChanged',function(event){if(!isCurrentConference())return;callDiag('video-availability',{available:event&&typeof event.available==='boolean'?event.available:null,permissionState:callCameraPermissionState});updateCallAudioStatus()});
   jitsiApi.addListener('devicePermissionsChanged',function(event){if(!isCurrentConference())return;var permissions=event&&event.permissions||{},audio=permissions.audio,video=permissions.video;if(audio&&typeof audio.state==='string'){callMicPermissionState=audio.state;callMicPermissionReason=typeof audio.reason==='string'&&/^(user|browser|os|policy)$/.test(audio.reason)?audio.reason:'';if(audio.state==='denied')callMicProblem='Micro refusé ('+(callMicPermissionReason||'cause non précisée')+') · vérifie les permissions Android/Chrome et du site';else if(audio.state==='granted')callMicProblem=''}if(video&&typeof video.state==='string'){callCameraPermissionState=video.state;callCameraPermissionReason=typeof video.reason==='string'&&/^(user|browser|os|policy)$/.test(video.reason)?video.reason:'';if(video.state==='denied')callCameraProblem='Caméra refusée ('+(callCameraPermissionReason||'cause non précisée')+') · vérifie les permissions Android/Chrome et du site';else if(video.state==='granted')callCameraProblem=''}callDiag('device-permissions',{microphone:callMicPermissionState,microphoneReason:callMicPermissionReason,camera:callCameraPermissionState,cameraReason:callCameraPermissionReason});updateCallAudioStatus()});
   jitsiApi.addListener('cameraError',function(event){if(!isCurrentConference())return;var errorType=event&&typeof event.type==='string'?event.type:'unknown';callDiag('camera-error',{errorType:errorType});callCameraProblem='Erreur caméra : '+errorType+' · vérifie la permission et l’entrée vidéo';updateCallAudioStatus()});
    jitsiApi.addListener('micError',function(event){if(!isCurrentConference())return;var errorType=event&&typeof event.type==='string'?event.type:'unknown';callDiag('microphone-error',{errorType:errorType});callMicProblem='Erreur micro : '+errorType+' · vérifie la permission et l’entrée audio';updateCallAudioStatus()});
   jitsiApi.addListener('connectionQualityChanged',function(event){if(!isCurrentConference())return;var node=document.getElementById('malCallStatus');if(node&&event){if(event.connectionQuality==='poor')node.textContent='Connexion faible · vérifie ton réseau';else if(remoteParticipantConnected)node.textContent='Appel connecté'}});
   jitsiApi.addListener('peerConnectionFailure',function(event){if(!isCurrentConference())return;callDiag('peer-connection-failure',{wasConnected:!!(event&&event.wasConnected)});var node=document.getElementById('malCallStatus');if(node)node.textContent=event&&event.wasConnected?'Connexion interrompue · tentative de reconnexion…':'Connexion réseau impossible · vérifie le réseau des deux téléphones'});
   jitsiApi.addListener('errorOccurred',function(event){if(!isCurrentConference())return;if(event&&event.type==='CONNECTION'){var node=document.getElementById('malCallStatus');if(node)node.textContent=event.isFatal?'Connexion perdue · termine l’appel puis réessaie':'Connexion instable · reconnexion…';console.warn('JaaS connection error',event)}});
   jitsiApi.addListener('audioMuteStatusChanged',function(){if(!isCurrentConference())return;updateCallAudioStatus()});
   jitsiApi.addListener('videoMuteStatusChanged',function(){if(!isCurrentConference())return;updateCallAudioStatus()});
   jitsiApi.addListener('readyToClose',function(){if(!isCurrentConference())return;finishCall(true)});
   jitsiApi.addListener('videoConferenceLeft',function(){if(!isCurrentConference())return;finishCall(true)});
  }catch(e){
   if(!me||me.id!==uid||!callState||callState.id!==state.id)return;
   console.error('Connexion Jitsi Malachite',e);
   alert('Connexion à l’appel impossible : '+(e&&e.message?e.message:'service indisponible')+'. Vérifie ta connexion puis réessaie.');
   await finishCall(true);
  }finally{if(joiningCallId===state.id)joiningCallId=null}
 }
 function sumDecodedFrames(value){
  if(typeof value==='number'&&isFinite(value))return value;
  if(!value||typeof value!=='object')return 0;
  return Object.keys(value).reduce(function(total,key){return total+sumDecodedFrames(value[key])},0);
 }
 function mediaRateText(value){return typeof value==='number'&&isFinite(value)?(value/1000).toFixed(1)+' kb/s':'indisponible'}
 function renderMediaDiagnostics(values){
  var node=document.getElementById('malMediaDiagnosticText');if(!node)return;
  var audioStateKnown=typeof values[0]==='boolean'&&typeof values[1]==='boolean';
  var videoStateKnown=typeof values[3]==='boolean'&&typeof values[4]==='boolean';
  var audioMuted=values[0]===true,audioAvailable=values[1]===true,videoMuted=values[3]===true,videoAvailable=values[4]===true;
  var audioPermission=callMicPermissionState+(callMicPermissionReason?' ('+callMicPermissionReason+')':'');
  var videoPermission=callCameraPermissionState+(callCameraPermissionReason?' ('+callCameraPermissionReason+')':'');
  var audioLocal=!audioStateKnown?'état Jitsi indisponible':audioAvailable?'permission/disponibilité OK':'capture non disponible';
  var videoLocal=!videoStateKnown?'état Jitsi indisponible':videoAvailable?'permission/disponibilité OK':'capture non disponible';
  var statsFresh=window.MalCallRuntime.isMediaStatsFresh(callMediaStats.updatedAt,Date.now(),7000);
  var audioOut=statsFresh?(callMediaStats.audioUpload>0?'RTP sortant détecté · '+mediaRateText(callMediaStats.audioUpload):'aucun RTP sortant détecté'):'statistiques RTP absentes ou obsolètes';
  var audioIn=statsFresh?(callMediaStats.audioDownload>0?'RTP entrant détecté · '+mediaRateText(callMediaStats.audioDownload):'aucun RTP audio entrant détecté'):'statistiques RTP absentes ou obsolètes';
  var videoOut=statsFresh?(callMediaStats.videoUpload>0?'RTP vidéo sortant détecté · '+mediaRateText(callMediaStats.videoUpload):'aucun RTP vidéo sortant détecté'):'statistiques RTP absentes ou obsolètes';
  var videoIn=statsFresh?(callMediaStats.videoDownload>0||callMediaStats.videoFramesDecoded>0?'vidéo distante reçue · '+mediaRateText(callMediaStats.videoDownload)+' · images décodées '+callMediaStats.videoFramesDecoded:'aucun RTP vidéo entrant / aucune image décodée'):'statistiques vidéo absentes ou obsolètes';
  var audioStatus=!audioStateKnown?'état inconnu':audioMuted?'coupé':'non coupé';
  var videoStatus=!videoStateKnown?'état inconnu':videoMuted?'coupée':'non coupée';
  var lines=['Micro : '+audioPermission+' · '+audioLocal+' · '+audioStatus,audioOut,audioIn];
  if(callState&&callState.mode==='video')lines.push('Caméra : '+videoPermission+' · '+videoLocal+' · '+videoStatus,videoOut,videoIn);
  lines.push('ICE : '+(statsFresh?callMediaStats.iceState:'statistiques absentes ou obsolètes'));
  lines.push('Fraîcheur des statistiques : '+(statsFresh?'à jour':'non confirmée'));
  lines.push('Note : l’API iframe ne donne pas accès directement à l’objet MediaStreamTrack local. Le RTP montant confirme l’émission; les statistiques entrantes confirment la réception, pas l’audibilité sur le haut-parleur.');
  node.textContent=lines.join('\\n');
 }
 async function updateCallAudioStatus(){
  var uid=me&&me.id,api=jitsiApi,state=callState,callId=state&&state.id;
  function isCurrentCall(){return !!uid&&!!me&&me.id===uid&&!!state&&(state.caller_id===uid||state.callee_id===uid)&&callState===state&&jitsiApi===api&&callState.id===callId}
  if(!api||!callId)return;
  try{
   var queries=[function(){return api.isAudioMuted()},function(){return api.isAudioAvailable()},function(){return api.getRoomsInfo()},function(){return api.isVideoMuted()},function(){return api.isVideoAvailable()}];
   var values=await Promise.all(queries.map(function(query){return Promise.resolve().then(query).catch(function(){return undefined})}));
   if(!isCurrentCall())return;
   var audioStateKnown=typeof values[0]==='boolean'&&typeof values[1]==='boolean',videoStateKnown=typeof values[3]==='boolean'&&typeof values[4]==='boolean';
   var audioMuted=values[0]===true,audioAvailable=values[1]===true,videoMuted=values[3]===true,videoAvailable=values[4]===true;
   var micState=audioStateKnown?window.MalCallRuntime.classifyMediaState(callMicPermissionState,values[1],values[0]):'unknown';
   var cameraState=videoStateKnown?window.MalCallRuntime.classifyMediaState(callCameraPermissionState,values[4],values[3]):'unknown';
   var node=document.getElementById('malCallStatus'),micBtn=document.getElementById('malMicBtn'),camBtn=document.getElementById('malCameraBtn'),flipBtn=document.getElementById('malFlipCameraBtn');
   var statsFresh=window.MalCallRuntime.isMediaStatsFresh(callMediaStats.updatedAt,Date.now(),7000);
   var audioSending=audioStateKnown&&statsFresh&&window.MalCallRuntime.classifyLocalTransport(audioMuted,audioAvailable,callMediaStats.audioUpload)==='sending';
   var videoSending=videoStateKnown&&statsFresh&&window.MalCallRuntime.classifyLocalTransport(videoMuted,videoAvailable,callMediaStats.videoUpload)==='sending';
   if(micBtn){
    micBtn.classList.toggle('is-on',audioSending);micBtn.classList.toggle('is-muted',!audioStateKnown||audioMuted||!audioAvailable);micBtn.classList.toggle('is-pending',audioStateKnown&&!audioMuted&&audioAvailable&&!audioSending);
    micBtn.setAttribute('aria-pressed',String(audioStateKnown&&!audioMuted&&audioAvailable));micBtn.setAttribute('aria-label',audioSending?'Couper le micro':(!audioStateKnown?'État du micro indisponible':(!audioMuted&&audioAvailable?'Micro ouvert · émission non confirmée':'Activer le micro')));
    micBtn.title=audioSending?'Micro actif · RTP audio sortant détecté':(!audioStateKnown?'État du micro indisponible':(!audioMuted&&audioAvailable?'Micro ouvert · en attente du premier RTP audio':'Activer le micro'));
   }
   if(camBtn){
    camBtn.classList.toggle('is-on',videoSending);camBtn.classList.toggle('is-muted',!videoStateKnown||videoMuted||!videoAvailable);camBtn.classList.toggle('is-pending',videoStateKnown&&!videoMuted&&videoAvailable&&!videoSending);
    camBtn.setAttribute('aria-pressed',String(videoStateKnown&&!videoMuted&&videoAvailable));camBtn.setAttribute('aria-label',videoSending?'Désactiver la caméra':(!videoStateKnown?'État de la caméra indisponible':(!videoMuted&&videoAvailable?'Caméra ouverte · émission non confirmée':'Activer la caméra')));
    camBtn.title=videoSending?'Caméra active · RTP vidéo sortant détecté':(!videoStateKnown?'État de la caméra indisponible':(!videoMuted&&videoAvailable?'Caméra ouverte · en attente du RTP vidéo':'Activer la caméra'));
   }
   if(flipBtn)flipBtn.disabled=!videoStateKnown||!videoAvailable||videoMuted;
   var rooms=values[2]&&values[2].rooms||[],participants=[];
   rooms.forEach(function(room){(room.participants||[]).forEach(function(person){participants.push(person)})});
   renderMediaDiagnostics(values);
   if(!node)return;
   if(callMicProblem)node.textContent=callMicProblem;
   else if(!audioStateKnown)node.textContent='État du micro indisponible · vérifie la connexion à l’appel';
   else if(micState==='permission-denied')node.textContent='Micro refusé · vérifie les permissions Android/Chrome et de l’appel';
   else if(micState==='permission-pending-or-initializing')node.textContent='Micro en attente · autorise le micro puis patiente';
   else if(micState==='device-unavailable')node.textContent='Micro autorisé mais entrée audio indisponible';
   else if(audioMuted)node.textContent='Micro coupé';
   else if(audioSending)node.textContent='Micro actif · RTP audio sortant confirmé';
   else node.textContent='Micro ouvert · aucun RTP audio sortant confirmé';
   if(callState&&callState.mode==='video'&&callCameraProblem)node.textContent=callCameraProblem;
   else if(callState&&callState.mode==='video'&&!videoStateKnown)node.textContent='État de la caméra indisponible · vérifie la connexion à l’appel';
   else if(callState&&callState.mode==='video'&&cameraState==='permission-denied')node.textContent='Caméra refusée · vérifie les permissions Android/Chrome et de l’appel';
   else if(callState&&callState.mode==='video'&&cameraState==='permission-pending-or-initializing')node.textContent='Caméra en attente · autorise la caméra puis patiente';
   else if(callState&&callState.mode==='video'&&cameraState==='device-unavailable')node.textContent='Caméra autorisée mais indisponible';
   else if(callState&&callState.mode==='video'&&videoSending)node.textContent='Micro et vidéo : émission RTP confirmée';
   var remote=participants.filter(function(person){return person.role!=='moderator'}),others=remote.filter(function(person){return person.userContext&&person.userContext.id!==me.id});
   if(others.length&&others.every(function(person){return person.audioMuted===true})&&audioSending)node.textContent='Ton correspondant a coupé son micro';
  }catch(error){if(!isCurrentCall())return;callDiag('media-status-check-failed',{errorType:error&&typeof error.name==='string'?error.name:'unknown'})}
 }
 function startCallMediaStatsPolling(){
  if(callMediaStatsTimer)clearInterval(callMediaStatsTimer);
  var api=jitsiApi,callId=callState&&callState.id;
  function isCurrentCall(){return jitsiApi===api&&!!callState&&callState.id===callId}
  if(!api||!callId||typeof api.getConnectionStats!=='function')return;
  var timer=null;
  var sample=async function(){
   if(!isCurrentCall()){if(timer!==null)clearInterval(timer);if(callMediaStatsTimer===timer)callMediaStatsTimer=null;return}
   if(callMediaStatsBusy)return;
   callMediaStatsBusy=true;
   try{
    var stats=await api.getConnectionStats();
    if(!isCurrentCall())return;
    var bitrate=stats&&stats.bitrate||{},audio=bitrate.audio||{},video=bitrate.video||{};
    callMediaStats.audioUpload=Number(audio.upload)||0;
    callMediaStats.audioDownload=Number(audio.download)||0;
    callMediaStats.videoUpload=Number(video.upload)||0;
    callMediaStats.videoDownload=Number(video.download)||0;
    callMediaStats.videoFramesDecoded=sumDecodedFrames(stats&&stats.framesDecoded);
    callMediaStats.iceState=stats&&typeof stats.iceConnectionState==='string'?stats.iceConnectionState:(stats&&stats.iceConnected===true?'connected':stats&&stats.iceConnected===false?'not-connected':'unknown');
    callMediaStats.updatedAt=Date.now();
    if(callMediaStats.audioUpload>0&&!callFirstAudioRtpLogged){callFirstAudioRtpLogged=true;callDiag('first-audio-rtp',{audioUploadBps:callMediaStats.audioUpload})}
    callDiag('media-transport-stats',{audioUploadBps:callMediaStats.audioUpload,audioDownloadBps:callMediaStats.audioDownload,videoUploadBps:callMediaStats.videoUpload,videoDownloadBps:callMediaStats.videoDownload,videoFramesDecoded:callMediaStats.videoFramesDecoded,iceState:callMediaStats.iceState});
   }catch(error){
    if(!isCurrentCall())return;
    callMediaStats.audioUpload=0;callMediaStats.audioDownload=0;callMediaStats.videoUpload=0;callMediaStats.videoDownload=0;callMediaStats.videoFramesDecoded=0;callMediaStats.updatedAt=0;callMediaStats.iceState='unknown';
    callDiag('media-stats-unavailable',{errorType:error&&typeof error.name==='string'?error.name:'unknown'});
   }
   finally{if(isCurrentCall()){callMediaStatsBusy=false;updateCallAudioStatus()}}
  };
  sample();timer=setInterval(sample,2200);callMediaStatsTimer=timer;
 }
 async function updateCallAudioStatus(){
  var api=jitsiApi,callId=callState&&callState.id;
  function isCurrentCall(){return jitsiApi===api&&!!callState&&callState.id===callId}
  if(!api||!callId)return;
  try{
   var values=await Promise.all([api.isAudioMuted(),api.isAudioAvailable(),api.getRoomsInfo(),api.isVideoMuted(),api.isVideoAvailable()]);
   if(!isCurrentCall())return;
   var audioMuted=values[0]===true,audioAvailable=values[1]===true,videoMuted=values[3]===true,videoAvailable=values[4]===true;
   var micState=window.MalCallRuntime.classifyMediaState(callMicPermissionState,values[1],values[0]),cameraState=window.MalCallRuntime.classifyMediaState(callCameraPermissionState,values[4],values[3]);
   var node=document.getElementById('malCallStatus'),micBtn=document.getElementById('malMicBtn'),camBtn=document.getElementById('malCameraBtn'),flipBtn=document.getElementById('malFlipCameraBtn');
   var statsFresh=window.MalCallRuntime.isMediaStatsFresh(callMediaStats.updatedAt,Date.now(),7000);
   var audioSending=statsFresh&&window.MalCallRuntime.classifyLocalTransport(audioMuted,audioAvailable,callMediaStats.audioUpload)==='sending';
   var videoSending=statsFresh&&window.MalCallRuntime.classifyLocalTransport(videoMuted,videoAvailable,callMediaStats.videoUpload)==='sending';
   if(micBtn){
    micBtn.classList.toggle('is-on',audioSending);micBtn.classList.toggle('is-muted',audioMuted||!audioAvailable);micBtn.classList.toggle('is-pending',!audioMuted&&audioAvailable&&!audioSending);
    micBtn.setAttribute('aria-pressed',String(!audioMuted&&audioAvailable));micBtn.setAttribute('aria-label',audioSending?'Couper le micro':(!audioMuted&&audioAvailable?'Micro ouvert · émission non confirmée':'Activer le micro'));
    micBtn.title=audioSending?'Micro actif · RTP audio sortant détecté':(!audioMuted&&audioAvailable?'Micro ouvert · en attente du premier RTP audio':'Activer le micro');
   }
   if(camBtn){
    camBtn.classList.toggle('is-on',videoSending);camBtn.classList.toggle('is-muted',videoMuted||!videoAvailable);camBtn.classList.toggle('is-pending',!videoMuted&&videoAvailable&&!videoSending);
    camBtn.setAttribute('aria-pressed',String(!videoMuted&&videoAvailable));camBtn.setAttribute('aria-label',videoSending?'Désactiver la caméra':(!videoMuted&&videoAvailable?'Caméra ouverte · émission non confirmée':'Activer la caméra'));
    camBtn.title=videoSending?'Caméra active · RTP vidéo sortant détecté':(!videoMuted&&videoAvailable?'Caméra ouverte · en attente du RTP vidéo':'Activer la caméra');
   }
   if(flipBtn)flipBtn.disabled=!videoAvailable||videoMuted;
   var rooms=values[2]&&values[2].rooms||[],participants=[];
   rooms.forEach(function(room){(room.participants||[]).forEach(function(person){participants.push(person)})});
   renderMediaDiagnostics(values);
   if(!node)return;
   if(callMicProblem)node.textContent=callMicProblem;
   else if(micState==='permission-denied')node.textContent='Micro refusé · vérifie les permissions Android/Chrome et de l’appel';
   else if(micState==='permission-pending-or-initializing')node.textContent='Micro en attente · autorise le micro puis patiente';
   else if(micState==='device-unavailable')node.textContent='Micro autorisé mais entrée audio indisponible';
   else if(audioMuted)node.textContent='Micro coupé';
   else if(audioSending)node.textContent='Micro actif · RTP audio sortant confirmé';
   else node.textContent='Micro ouvert · aucun RTP audio sortant confirmé';
   if(callState&&callState.mode==='video'&&callCameraProblem)node.textContent=callCameraProblem;
   else if(callState&&callState.mode==='video'&&cameraState==='permission-denied')node.textContent='Caméra refusée · vérifie les permissions Android/Chrome et de l’appel';
   else if(callState&&callState.mode==='video'&&cameraState==='permission-pending-or-initializing')node.textContent='Caméra en attente · autorise la caméra puis patiente';
   else if(callState&&callState.mode==='video'&&cameraState==='device-unavailable')node.textContent='Caméra autorisée mais indisponible';
   else if(callState&&callState.mode==='video'&&videoSending)node.textContent='Micro et vidéo : émission RTP confirmée';
   var remote=participants.filter(function(person){return person.role!=='moderator'}),others=remote.filter(function(person){return person.userContext&&person.userContext.id!==me.id});
   if(others.length&&others.every(function(person){return person.audioMuted===true})&&audioSending)node.textContent='Ton correspondant a coupé son micro';
  }catch(error){if(!isCurrentCall())return;callDiag('media-status-check-failed',{errorType:error&&typeof error.name==='string'?error.name:'unknown'})}
 }
 function waitForJitsiMuteState(api,media,desired){
  var audio=media==='audio',method=audio?'isAudioMuted':'isVideoMuted',eventName=audio?'audioMuteStatusChanged':'videoMuteStatusChanged';
  return window.MalCallRuntime.waitForMediaMuteState(function(){
   if(jitsiApi!==api)return Promise.reject(new Error('La session d’appel a changé'));
   return api[method]();
  },function(check){
   if(typeof api.addListener!=='function'||typeof api.removeListener!=='function')return null;
   var listener=function(event){if(event&&typeof event.muted==='boolean'&&event.muted!==desired)return;check()};
   api.addListener(eventName,listener);
   return function(){api.removeListener(eventName,listener)};
  },desired,3000,120);
 }
 function requestCallMicAutoUnmute(api,callId){
  if(!api||jitsiApi!==api||!callState||callState.id!==callId||callMicManuallyChanged)return;
  if(callMicAutoUnmuteBusyId===callId){callMicAutoUnmuteRetryId=callId;return}
  callMicAutoUnmuteBusyId=callId;
  window.MalCallRuntime.ensureMediaUnmuted(function(){if(jitsiApi!==api||!callState||callState.id!==callId)throw new Error('Call session changed');return api.isAudioMuted()},function(){if(jitsiApi!==api||!callState||callState.id!==callId||callMicManuallyChanged)return false;return api.executeCommand('toggleAudio')},function(){return waitForJitsiMuteState(api,'audio',false)},function(){return jitsiApi===api&&!!callState&&callState.id===callId&&!callMicManuallyChanged},3000).then(function(result){callDiag('microphone-auto-unmute-result',{result:result})}).catch(function(error){callDiag('microphone-auto-unmute-failed',{errorType:error&&typeof error.name==='string'?'timeout-or-jitsi-error':'unknown'});console.warn('Activation automatique du micro non confirmée',error)}).finally(function(){
   if(callMicAutoUnmuteBusyId===callId)callMicAutoUnmuteBusyId=null;
   if(callMicAutoUnmuteRetryId===callId){callMicAutoUnmuteRetryId=null;if(jitsiApi===api&&callState&&callState.id===callId&&!callMicManuallyChanged)requestCallMicAutoUnmute(api,callId)}
  });
 }
 window.malToggleMic=async function(){
  var api=jitsiApi,callId=callState&&callState.id;
  function isCurrentCall(){return jitsiApi===api&&!!callState&&callState.id===callId}
  if(!api||!callId||callMicToggleBusy)return;
  callMicToggleBusy=true;callMicManuallyChanged=true;callMicProblem='';
  var button=document.getElementById('malMicBtn');
  if(button){button.disabled=true;button.classList.add('is-pending');button.setAttribute('aria-busy','true')}
  try{
   var currentMuted=await window.MalCallRuntime.withTimeout(function(){return api.isAudioMuted()},3000,'Lecture de l’état du micro trop longue');
   if(!isCurrentCall())return;
   if(typeof currentMuted!=='boolean')throw new Error('État initial du micro indisponible');
   var expectedMuted=!currentMuted;
   await window.MalCallRuntime.withTimeout(function(){return api.executeCommand('toggleAudio')},3000,'Commande du micro trop longue');
   if(!isCurrentCall())return;
   if(!await waitForJitsiMuteState(api,'audio',expectedMuted))throw new Error('Le nouvel état du micro n’a pas été confirmé après 3 secondes');
   if(!isCurrentCall())return;
   Promise.resolve().then(updateCallAudioStatus).catch(function(){});
   setTimeout(function(){if(isCurrentCall())Promise.resolve().then(updateCallAudioStatus).catch(function(){})},1800);
  }catch(error){if(!isCurrentCall())return;callMicProblem='Activation du micro impossible : '+(error&&error.message?error.message:(error&&error.name?error.name:'erreur'));callDiag('micro-toggle-failed',{errorType:error&&typeof error.name==='string'?error.name:'unknown'});Promise.resolve().then(updateCallAudioStatus).catch(function(){})}
  finally{if(isCurrentCall()){callMicToggleBusy=false;button=document.getElementById('malMicBtn');if(button){button.disabled=false;button.classList.remove('is-pending');button.removeAttribute('aria-busy')}}}
 };
 window.malToggleCamera=async function(){
  var api=jitsiApi,callId=callState&&callState.id;
  function isCurrentCall(){return jitsiApi===api&&!!callState&&callState.id===callId}
  if(!api||!callId||callCameraToggleBusy)return;
  callCameraToggleBusy=true;callCameraProblem='';
  var button=document.getElementById('malCameraBtn');
  if(button){button.disabled=true;button.classList.add('is-pending');button.setAttribute('aria-busy','true')}
  try{
   var currentMuted=await window.MalCallRuntime.withTimeout(function(){return api.isVideoMuted()},3000,'Lecture de l’état de la caméra trop longue');
   if(!isCurrentCall())return;
   if(typeof currentMuted!=='boolean')throw new Error('État initial de la caméra indisponible');
   var expectedMuted=!currentMuted;
   await window.MalCallRuntime.withTimeout(function(){return api.executeCommand('toggleVideo')},3000,'Commande de la caméra trop longue');
   if(!isCurrentCall())return;
   if(!await waitForJitsiMuteState(api,'video',expectedMuted))throw new Error('Le nouvel état de la caméra n’a pas été confirmé après 3 secondes');
   if(!isCurrentCall())return;
   Promise.resolve().then(updateCallAudioStatus).catch(function(){});
   setTimeout(function(){if(isCurrentCall())Promise.resolve().then(updateCallAudioStatus).catch(function(){})},1800);
  }catch(error){if(!isCurrentCall())return;callCameraProblem='Activation de la caméra impossible : '+(error&&error.message?error.message:(error&&error.name?error.name:'erreur'));callDiag('camera-toggle-failed',{errorType:error&&typeof error.name==='string'?error.name:'unknown'});Promise.resolve().then(updateCallAudioStatus).catch(function(){})}
  finally{if(isCurrentCall()){callCameraToggleBusy=false;button=document.getElementById('malCameraBtn');if(button){button.disabled=false;button.classList.remove('is-pending');button.removeAttribute('aria-busy')}}}
 };
 window.malFlipCamera=async function(){
  var api=jitsiApi,callId=callState&&callState.id;
  function isCurrentCall(){return jitsiApi===api&&!!callState&&callState.id===callId}
  if(!api||!callId||callState.mode!=='video')return;
  try{
   if(await api.isVideoMuted()){if(!isCurrentCall())return;var status=document.getElementById('malCallStatus');if(status)status.textContent='Active d’abord ta caméra pour changer d’objectif.';return}
   if(!isCurrentCall())return;
   api.executeCommand('toggleCamera');
   var button=document.getElementById('malFlipCameraBtn');
   if(button){button.classList.add('is-on');setTimeout(function(){if(isCurrentCall()){var currentButton=document.getElementById('malFlipCameraBtn');if(currentButton)currentButton.classList.remove('is-on')}},350)}
  }catch(e){if(!isCurrentCall())return;console.warn('Changement de caméra indisponible',e);var node=document.getElementById('malCallStatus');if(node)node.textContent='Changement de caméra indisponible sur ce navigateur.'}
 };
 async function loadAudioOutputDevices(){
  var api=jitsiApi,callId=callState&&callState.id;
  if(!api||!callId||typeof api.getAvailableDevices!=='function')return;
  function isCurrentCall(){return jitsiApi===api&&!!callState&&callState.id===callId}
  try{
   var devices=await api.getAvailableDevices();
   if(!isCurrentCall())return;
   var outputs=devices&&Array.isArray(devices.audioOutput)?devices.audioOutput:[];
   var selectedDeviceId='',current='';
   var select=document.getElementById('malAudioOutput');if(!select)return;
   current=select.value;
   try{if(typeof api.getCurrentDevices==='function'){var selected=await api.getCurrentDevices();if(!isCurrentCall())return;selectedDeviceId=selected&&selected.audioOutput&&selected.audioOutput.deviceId||''}}catch(e){if(!isCurrentCall())return;console.warn('Sortie audio active non détectée',e)}
   if(!isCurrentCall())return;
   audioOutputDevices=outputs;
   select.innerHTML='<option value="">Sortie audio automatique</option>'+outputs.map(function(d){return '<option value="'+esc(d.deviceId)+'">'+esc(d.label||'Sortie audio')+'</option>'}).join('');
   if(selectedDeviceId&&outputs.some(function(d){return d.deviceId===selectedDeviceId}))select.value=selectedDeviceId;
   else if(current&&outputs.some(function(d){return d.deviceId===current}))select.value=current;
   else if(outputs.length===1&&outputs[0].deviceId!=='default')select.value=outputs[0].deviceId;
   var outputChangeAvailable=typeof api.isDeviceChangeAvailable==='function'?await Promise.resolve(api.isDeviceChangeAvailable('output')).catch(function(){return false}):typeof api.setAudioOutputDevice==='function';
   if(!isCurrentCall())return;
   var canChangeOutput=outputChangeAvailable&&typeof api.setAudioOutputDevice==='function';
   var showOutputPicker=canChangeOutput&&outputs.length>1;
   select.disabled=!canChangeOutput||outputs.length===0;
   select.style.setProperty('display',showOutputPicker?'block':'none','important');
   select.setAttribute('aria-hidden',String(!showOutputPicker));
   var route=document.getElementById('malAudioRoute');if(route)route.style.display='flex';
   var speaker=document.getElementById('malAudioSpeaker');
   if(speaker){
    speaker.disabled=!canChangeOutput||outputs.filter(function(d){return d&&d.deviceId&&d.deviceId!=='default'}).length<2;
    speaker.title=speaker.disabled?'Ce navigateur ne permet pas de choisir plusieurs sorties audio':'Basculer entre les sorties audio disponibles';
    speaker.setAttribute('aria-disabled',String(speaker.disabled));
   }
  }catch(e){if(isCurrentCall())console.warn('Liste des sorties audio indisponible',e)}
 }
 window.malSetAudioOutput=async function(deviceId){
  var api=jitsiApi,callId=callState&&callState.id;
  if(!api||!callId||!deviceId)return;
  var device=audioOutputDevices.find(function(d){return d.deviceId===deviceId});
  if(!device)return;
  try{
   if(typeof api.setAudioOutputDevice!=='function')throw new Error('output-device-selection-unsupported');
   await api.setAudioOutputDevice(device.label||'',device.deviceId);
   if(jitsiApi!==api||!callState||callState.id!==callId)return;
   var button=document.getElementById('malAudioSpeaker');if(button){button.classList.toggle('is-on',/speaker|haut.?parleur|loudspeaker/i.test(device.label||''));button.setAttribute('aria-pressed',String(button.classList.contains('is-on')))}
  }catch(e){if(jitsiApi!==api||!callState||callState.id!==callId)return;var status=document.getElementById('malCallStatus');if(status)status.textContent='Cette sortie audio ne peut pas être sélectionnée dans ce navigateur. Le téléphone conserve sa sortie audio système.'}
 };
 window.malToggleSpeaker=async function(){
  var api=jitsiApi,callId=callState&&callState.id;
  if(!api||!callId||typeof api.setAudioOutputDevice!=='function')return;
  var button=document.getElementById('malAudioSpeaker'),status=document.getElementById('malCallStatus');
  if(!button||button.disabled||audioOutputDevices.length<2)return;
  button.disabled=true;button.classList.add('is-pending');
  function isCurrentCall(){return jitsiApi===api&&!!callState&&callState.id===callId}
  try{
   var current=typeof api.getCurrentDevices==='function'?await api.getCurrentDevices():null;
   if(!isCurrentCall())return;
   var currentId=current&&current.audioOutput&&current.audioOutput.deviceId||'';
   var target=window.MalCallRuntime.chooseAlternateAudioOutput(audioOutputDevices,currentId);
   if(!target)throw new Error('multiple-output-devices-unavailable');
   await api.setAudioOutputDevice(target.label||'',target.deviceId);
   if(!isCurrentCall())return;
   var selected=typeof api.getCurrentDevices==='function'?await api.getCurrentDevices():null;
   if(!isCurrentCall())return;
   if(!selected||!selected.audioOutput||selected.audioOutput.deviceId!==target.deviceId)throw new Error('output-route-not-confirmed');
   button.classList.toggle('is-on',/speaker|haut.?parleur|loudspeaker/i.test(target.label||''));
   button.setAttribute('aria-pressed',String(button.classList.contains('is-on')));
   if(status)status.textContent='Sortie audio : '+(target.label||'périphérique sélectionné');
  }catch(error){
   if(!isCurrentCall())return;
   callDiag('audio-output-route-failed',{errorType:error&&error.name||'unknown'});
   if(status)status.textContent='Changement de sortie audio non confirmé · appel conservé';
  }finally{
   if(isCurrentCall()){
    if(button)button.classList.remove('is-pending');
    if(button){
     var canChange=typeof api.setAudioOutputDevice==='function';
     try{if(typeof api.isDeviceChangeAvailable==='function')canChange=!!(await Promise.resolve(api.isDeviceChangeAvailable('output')).catch(function(){return false}))&&canChange}catch(routeCheckError){canChange=false}
     if(isCurrentCall())button.disabled=!canChange||audioOutputDevices.filter(function(d){return d&&d.deviceId&&d.deviceId!=='default'}).length<2;
    }
   }
  }
 };
 async function finishCall(updateServer){
  var s=callState,finishUid=me&&me.id;if(!s){callAcceptStartedAt=0;callFirstAudioRtpLogged=false;stopRingtone();clearInterval(callClockTimer);callClockTimer=null;return}
  if(s.finishing)return;
  s.finishing=true;
  stopRingtone();if(s.timeout)clearTimeout(s.timeout);if(s.joinTimeout){clearTimeout(s.joinTimeout);s.joinTimeout=null}if(s.remoteJoinTimeout){clearTimeout(s.remoteJoinTimeout);s.remoteJoinTimeout=null}
  clearInterval(callClockTimer);callClockTimer=null;remoteParticipantConnected=false;if(callStatusPollTimer){clearInterval(callStatusPollTimer);callStatusPollTimer=null}if(remoteLeaveTimer){clearTimeout(remoteLeaveTimer);remoteLeaveTimer=null}callStartedAt=0;callAcceptStartedAt=0;callFirstAudioRtpLogged=false;callMicManuallyChanged=false;callMicToggleBusy=false;callCameraToggleBusy=false;joiningCallId=null;audioOutputDevices=[];callMicProblem='';callCameraProblem='';callMicPermissionReason='';callCameraPermissionReason='';if(callMediaStatsTimer){clearInterval(callMediaStatsTimer);callMediaStatsTimer=null}callMediaStatsBusy=false;
  if(sessionChannel){var ch=sessionChannel;sessionChannel=null;try{sb.removeChannel(ch)}catch(e){}}
  var api=jitsiApi;jitsiApi=null;if(api){try{api.dispose()}catch(e){}}
  closeUI();callState=null;callBusy=false;
  if(updateServer&&finishUid&&me&&me.id===finishUid&&(s.caller_id===finishUid||s.callee_id===finishUid)&&s.status!=='ended'&&s.status!=='rejected'&&s.status!=='expired'){
   var endConfirmed=false;
   for(var endAttempt=0;endAttempt<3&&!endConfirmed&&me&&me.id===finishUid;endAttempt++){
    try{
     var ended=await malCallBoundedRequest(sb.rpc('update_my_call_session_status',{p_id:s.id,p_status:'ended'}),8000,'Fin de la session d’appel');
     if(ended&&ended.error)throw ended.error;
     var endRow=Array.isArray(ended.data)?ended.data[0]:ended.data;
     if(endRow&&['ended','rejected','expired'].indexOf(endRow.status)>=0){endConfirmed=true;break}
     throw new Error('La session reste active côté serveur.');
    }catch(error){
     if(endAttempt===2)console.warn('Fin d’appel non confirmée après trois tentatives',error);
     else await new Promise(function(resolve){setTimeout(resolve,500*(endAttempt+1))});
    }
   }
  }
 }
 window.malHangup=function(){stopRingtone();finishCall(true)};
 window.call=function(mode){return startCall(mode||'audio')};
 if(typeof call==='function')call=function(mode){return startCall(mode||'audio')};

 // Les actions d’appel sont dans l’en-tête compact de la conversation.
 // Le Match et les coordonnées restent dans le menu secondaire.
if(me&&open&&tab==='chat'&&typeof draw==='function')draw(true);
 var oldThread=window.thread;
 if(typeof oldThread==='function')window.thread=function(){return oldThread.apply(this,arguments)};
 window.startCallInbox=startInbox;

 function refreshOfferPremiumStatus(){
  if(!me||offerStatusFor===me.id||offerStatusPending)return;
  offerStatusPending=true;var uid=me.id;
  sb.from('statuts').select('premium_until').eq('user_id',uid).maybeSingle().then(function(r){
   if(r.error)throw r.error;
   if(!me||me.id!==uid)return;
   st[uid]=r.data||{};offerStatusFor=uid;
   if(tab==='offres'&&typeof draw==='function')draw(true);
  }).catch(function(e){console.warn('Vérification Premium pour les offres',e)}).finally(function(){offerStatusPending=false});
 }
 window.offres=function(){
  refreshOfferPremiumStatus();
  if(!document.getElementById('mal-offers-visual-style')){
   var offerStyle=document.createElement('style');
   offerStyle.id='mal-offers-visual-style';
   offerStyle.textContent='.mal-offer-card{padding:0!important;overflow:hidden;gap:0!important;border-radius:18px!important;border:1px solid #f0c5d5!important;box-shadow:0 8px 24px rgba(115,40,72,.07)}.mal-offer-card .mal-offer-image{display:block;width:100%;height:158px;object-fit:cover;background:#fbeaf1}.mal-offer-card>h3,.mal-offer-card>p{margin-left:14px!important;margin-right:14px!important}.mal-offer-card>h3{margin-top:13px!important}.mal-offer-card>p{margin-bottom:14px!important}.mal-offer-card.mal-premium-card{border-color:#d8a2b8!important;box-shadow:0 10px 26px rgba(150,55,94,.12)}@media(min-width:560px){.mal-offer-card .mal-offer-image{height:180px}}@media(prefers-reduced-motion:reduce){.mal-offer-card{animation:none!important}}';
   document.head.appendChild(offerStyle);
  }
  var paymentsEnabled=window.MAL_PAYMENTS_ENABLED===true;
  var offerStyle=document.getElementById('mal-offers-visual-style');
  if(offerStyle&&!offerStyle.textContent.includes('.mal-offer-details'))offerStyle.textContent+='.mal-offer-card .mal-offer-details{margin:0 14px 16px;padding:13px 14px;background:linear-gradient(145deg,#fff9fb,#fff);border:1px solid #f1dce4;border-radius:14px}.mal-offer-card .mal-offer-details p{margin:0 0 8px!important;color:#66545d;font-size:12px;line-height:1.6}.mal-offer-card .mal-offer-details ul{margin:7px 0 12px;padding-left:19px}.mal-offer-card .mal-offer-details li{margin:6px 0;line-height:1.5;color:#5f5158;font-size:12px}.mal-offer-card .mal-offer-price-list{display:grid;gap:7px;margin:10px 0 12px}.mal-offer-card .mal-offer-price-list span{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 11px;background:#fff;border:1px solid #f2e6eb;border-radius:10px}.mal-offer-card .mal-offer-status{margin:10px 14px 14px;padding:11px 13px;background:#fff7f0;border:1px solid #f0dfd0;border-radius:11px;color:#704a2b;font-size:12px;line-height:1.55}.mal-offer-card h3 span{white-space:nowrap}';
  if(offerStyle&&!offerStyle.textContent.includes('.mal-offer-price-value'))offerStyle.textContent+='.mal-offer-card{border:1px solid #eadde3!important;border-radius:20px!important;background:#fff!important;box-shadow:0 10px 28px rgba(61,29,43,.065)!important;transition:box-shadow .2s ease,border-color .2s ease}.mal-offer-card .mal-offer-image{height:172px;object-position:center 43%;background:#f7edf1}.mal-offer-card>h3{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:15px 16px 7px!important;color:#34262e;font-size:16px;line-height:1.3;letter-spacing:-.025em}.mal-offer-card>h3 .mal-offer-price{flex:0 0 auto;padding:6px 10px;border:1px solid #f2c8cf;border-radius:999px;background:#fff1f2;color:#c62828;font-size:13px;font-weight:800;letter-spacing:-.01em;font-variant-numeric:tabular-nums}.mal-offer-card>p{margin:0 16px 13px!important;color:#76666e;font-size:12px;line-height:1.65}.mal-offer-card .mal-offer-details{margin:0 14px 16px!important}.mal-offer-card .mal-offer-details>p:first-child{color:#49343d;font-weight:700}.mal-offer-card .mal-offer-price-value{color:#c62828;font-size:14px;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:-.015em}.mal-offer-card.mal-premium-card{border-color:#d9a8b8!important;box-shadow:0 12px 30px rgba(145,48,87,.10)!important}.mal-offer-card.mal-premium-card>h3 .mal-offer-price{background:#fff0f2;border-color:#e9b8c5;color:#b71c1c}.mal-offer-card:focus-within{outline:2px solid rgba(198,40,40,.18);outline-offset:3px}@media(hover:hover){.mal-offer-card:hover{border-color:#d9b8c5!important;box-shadow:0 14px 34px rgba(61,29,43,.10)!important}}@media(max-width:420px){.mal-offer-card .mal-offer-image{height:150px}.mal-offer-card>h3{align-items:flex-start;font-size:15px}.mal-offer-card>h3 .mal-offer-price{font-size:12px;padding:5px 8px}}@media(prefers-reduced-motion:reduce){.mal-offer-card{transition:none!important}}';
  if(offerStyle&&!offerStyle.textContent.includes('.mal-offer-visual'))offerStyle.textContent+='.mal-offer-card .mal-offer-visual{position:relative;display:flex;align-items:center;min-height:94px;height:94px;margin:0;overflow:hidden;background:#f8edf2}.mal-offer-card .mal-offer-image{position:absolute;inset:0 0 0 auto;width:64%;height:100%!important;object-fit:cover;object-position:center 42%;opacity:.94}.mal-offer-card .mal-offer-visual:before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,#f8edf2 0%,#f8edf2 27%,rgba(248,237,242,.94) 39%,rgba(248,237,242,.18) 74%,rgba(44,22,33,.12) 100%)}.mal-offer-card .mal-offer-brand{position:relative;z-index:2;display:flex;align-items:center;gap:9px;margin-left:15px;color:#653448}.mal-offer-card .mal-offer-mark{width:38px;height:38px;display:grid;place-items:center;border:1px solid rgba(139,54,91,.24);border-radius:13px;background:rgba(255,255,255,.78);box-shadow:0 4px 12px rgba(91,35,59,.08);font-family:Georgia,serif;font-size:21px;font-weight:700;color:#9b315e}.mal-offer-card .mal-offer-brand-copy{display:flex;flex-direction:column;gap:3px;max-width:178px}.mal-offer-card .mal-offer-brand-copy b{font-size:15px;line-height:1.08;letter-spacing:.035em;font-weight:850;text-transform:uppercase;color:#54263b;text-shadow:0 1px 0 rgba(255,255,255,.35)}.mal-offer-card .mal-offer-brand-copy small{font-size:8px;line-height:1.2;letter-spacing:.06em;color:#987987}.mal-offer-card .mal-offer-visual-symbol{position:absolute;z-index:2;right:12px;bottom:9px;display:grid;place-items:center;width:29px;height:29px;border:1px solid rgba(255,255,255,.72);border-radius:50%;background:rgba(255,255,255,.88);color:#a52f60;font-size:15px;box-shadow:0 3px 12px rgba(40,15,28,.12)}.mal-offer-card.mal-premium-card .mal-offer-visual{background:#f7e8ee}.mal-offer-card.mal-premium-card .mal-offer-mark{background:#fff9fb;border-color:#d8a2b8;color:#a32d5e}@media(max-width:420px){.mal-offer-card .mal-offer-visual{height:84px;min-height:84px}.mal-offer-card .mal-offer-image{width:62%}.mal-offer-card .mal-offer-brand{margin-left:12px;gap:7px}.mal-offer-card .mal-offer-mark{width:34px;height:34px;font-size:19px}.mal-offer-card .mal-offer-brand-copy{max-width:148px}.mal-offer-card .mal-offer-brand-copy b{font-size:13px;line-height:1.05}.mal-offer-card .mal-offer-brand-copy small{font-size:7px}}';
  var makeOfferCard=function(image,alt,title,price,summary,details,extraClass){
   var symbol=title.indexOf('Premium')>=0?'♛':title.indexOf('Appels')>=0?'♫':title.indexOf('Boost')>=0?'↗':title.indexOf('Rencontre')>=0?'♡':title.indexOf('Spotlight')>=0?'✦':'⌂';
   return '<div class="plan mal-offer-card '+(extraClass||'')+'"><div class="mal-offer-visual"><img class="mal-offer-image" src="'+image+'" alt="'+alt+'" loading="lazy" decoding="async" width="720" height="300"><div class="mal-offer-brand"><span class="mal-offer-mark" aria-hidden="true">M</span><span class="mal-offer-brand-copy"><b class="mal-offer-name">'+String(title).replace(/^[^A-Za-zÀ-ÿ]+/,'').trim()+'</b><small>UNE RENCONTRE, UNE HISTOIRE</small></span></div><span class="mal-offer-visual-symbol" aria-hidden="true">'+symbol+'</span></div><h3>'+title+(price?' <span class="mal-offer-price">'+price+'</span>':'')+'</h3><p>'+summary+'</p><div class="mal-offer-details">'+details+'</div></div>';
  };
  var freeCard=makeOfferCard('https://images.pexels.com/photos/5711517/pexels-photo-5711517.jpeg?auto=compress&cs=tinysrgb&w=1200','Deux membres découvrent Malachite ensemble','Gratuit','0 $','Découvre Malachite sans abonnement et commence à faire des rencontres.','<p><b>Avantages :</b></p><ul><li>Créer et consulter ton profil.</li><li>Découvrir des profils et envoyer des likes.</li><li>Messages illimités dans les conversations déjà ouvertes.</li><li>Jusqu’à 15 nouvelles conversations initiées par jour.</li><li>1 rendez-vous par semaine.</li></ul><p><b>Durée :</b> accès gratuit, sans date d’expiration.</p>');
  var premiumCard=makeOfferCard('https://images.unsplash.com/photo-1753088876743-59b66edd47fe?auto=format&fit=crop&w=1200&q=85','Un couple partage un moment romantique au coucher du soleil','👑 Premium','2 $ / 30 jours','Tous les services payants de Malachite réunis dans un seul abonnement, sans achat supplémentaire ni double paiement pendant sa validité.','<p><b>Tout est compris :</b></p><ul><li>Appels audio et vidéo illimités pendant l’abonnement, sous réserve du consentement mutuel et de la disponibilité technique.</li><li>Boost inclus : visibilité renforcée du profil.</li><li>Malachite Rencontre inclus : recherche personnalisée et recommandations selon tes critères.</li><li>Spotlight inclus : profil mis en avant dans « Profils à découvrir ».</li><li>Nouvelles conversations sans quota et rendez-vous sans quota pendant Premium.</li><li>Accès aux coordonnées des matchs lorsque cette fonction est disponible et autorisée.</li></ul><p><b>Durée :</b> 30 jours à compter de l’activation.</p><p><b>À l’expiration :</b> les avantages Premium prennent fin. Renouvelle pour les retrouver. Tant que Premium est actif, tu ne paies pas séparément les appels, Boost, Rencontre ou Spotlight.</p>','mal-premium-card');
  var callsCard=makeOfferCard('https://images.pexels.com/photos/5876449/pexels-photo-5876449.jpeg?auto=compress&cs=tinysrgb&w=1200','Un couple sourit pendant un appel vidéo','Appels audio et vidéo','1 $ / 7 jours','Un Pass Appels autonome pour communiquer par audio et vidéo sans limite pendant 7 jours.','<p><b>Avantages :</b></p><ul><li>Passer des appels audio aux membres autorisés.</li><li>Passer des appels vidéo aux membres autorisés.</li><li>Recevoir des appels et rappeler depuis une conversation admissible.</li><li>Utilisation illimitée pendant les 7 jours, sous réserve du consentement mutuel, des règles de sécurité et de la disponibilité du service.</li></ul><p><b>Durée :</b> 7 jours à compter de l’activation.</p><p><b>Premium :</b> les appels sont déjà inclus. N’achète pas de Pass Appels séparé si ton Premium est actif.</p><p><b>Disponibilité :</b> Les appels sont inclus dans Premium. Le Pass Appels est temporairement indisponible, car les paiements sont désactivés.</p>');
  var boostCard=makeOfferCard('https://images.unsplash.com/photo-1545921406-e8a234c30d85?auto=format&fit=crop&w=1200&q=85','Une personne souriante consulte son profil sur smartphone','🔥 Boost','0,40 $ / 30 jours','Une visibilité renforcée pour donner à ton profil davantage d’occasions d’être découvert.','<p><b>Avantages :</b></p><ul><li>Priorité de visibilité dans les recommandations et l’espace Découvrir pendant la période active.</li><li>Davantage de membres peuvent avoir l’occasion de découvrir ton profil.</li><li>N’ajoute pas de fonctions de messagerie ou d’appel.</li></ul><p><b>Durée :</b> 30 jours à compter de l’activation.</p><p><b>Important :</b> une meilleure visibilité ne garantit ni likes, ni match, ni rendez-vous.</p><p><b>Premium :</b> le Boost est inclus sans supplément pendant les 30 jours Premium.</p>');
  var rencontreCard=makeOfferCard('https://images.pexels.com/photos/32103510/pexels-photo-32103510.jpeg?auto=compress&cs=tinysrgb&w=1200','Un couple africain échange dans un café','Malachite Rencontre','','Une recherche personnalisée pour découvrir des profils correspondant davantage à tes attentes.','<p><b>Avantages :</b></p><ul><li>Affiner la recherche selon la tranche d’âge souhaitée.</li><li>Préciser une zone géographique.</li><li>Choisir des centres d’intérêt pertinents.</li><li>Indiquer le type de relation recherché.</li><li>Recevoir des recommandations de profils compatibles et des indications lorsque l’intérêt est réciproque.</li></ul><p><b>Tarifs et durées :</b></p><div class="mal-offer-price-list"><span><b>7 jours</b><b class="mal-offer-price-value">0,75 $</b></span><span><b>30 jours</b><b class="mal-offer-price-value">2 $</b></span><span><b>90 jours</b><b class="mal-offer-price-value">5 $</b></span></div><p><b>Important :</b> les recommandations ne garantissent pas un match, une réponse ou une relation.</p><p><b>Premium :</b> Malachite Rencontre est inclus pendant les 30 jours Premium.</p>');
  var spotlightCard=makeOfferCard('https://images.pexels.com/photos/6684783/pexels-photo-6684783.jpeg?auto=compress&cs=tinysrgb&w=1200','Un couple prend un selfie ensemble','Spotlight','','Une mise en avant spéciale de ton profil dans la rubrique « Profils à découvrir ».','<p><b>Avantages :</b></p><ul><li>Ton profil apparaît dans un espace dédié aux profils mis en avant.</li><li>Une présentation spéciale attire l’attention sur ton profil.</li><li>Cette exposition supplémentaire peut favoriser les visites, likes et occasions de match.</li></ul><p><b>Tarifs et durées :</b></p><div class="mal-offer-price-list"><span><b>24 heures</b><b class="mal-offer-price-value">0,30 $</b></span><span><b>3 jours</b><b class="mal-offer-price-value">0,60 $</b></span><span><b>7 jours</b><b class="mal-offer-price-value">1 $</b></span><span><b>30 jours</b><b class="mal-offer-price-value">3 $</b></span></div><p><b>Important :</b> Spotlight augmente l’exposition, sans garantir de visites, likes, matchs ou rendez-vous.</p><p><b>Premium :</b> Spotlight est inclus pendant les 30 jours Premium.</p>');
  var offerAvailability=paymentsEnabled?'':'<p class="mal-offer-status"><b>Information importante :</b> les tarifs et avantages sont affichés pour informer les membres. Les paiements et nouvelles souscriptions sont actuellement désactivés. Ne transfère aucun argent et ne communique aucun code de transaction tant que Malachite n’a pas annoncé officiellement la réouverture.</p>';
  var paymentPanel=window.MAL_PAYMENTS_ENABLED===true
   ? '<h2>💳 Payer et soumettre le code de transaction</h2><div class="box list"><p>1. Choisis l’offre et le moyen de paiement configuré. 2. Envoie exactement le montant affiché au numéro destinataire ci-dessous. 3. Copie la référence de transaction reçue de ton opérateur. 4. Soumets cette référence. L’accès est activé seulement après vérification manuelle par l’administrateur.</p>'+(NUM?'<div class="card"><b>Numéro Airtel Money destinataire</b><div style="font-size:20px;font-weight:800;letter-spacing:1px">'+esc(NUM)+'</div></div>':'<p class="note">Numéro Airtel Money non configuré.</p>')+(ORANGE?'<div class="card"><b>Numéro Orange Money destinataire</b><div style="font-size:20px;font-weight:800;letter-spacing:1px">'+esc(ORANGE)+'</div></div>':'<p class="note">Numéro Orange Money non configuré.</p>')+'<label>Offre<select id="of"><option value="Premium">Premium — 2 USD / 30 jours (tous les services payants inclus)</option>'+(CALL_PROVIDER_ENABLED?'<option value="Appels">Pass Appels — 1 USD / 7 jours</option>':'')+'<option value="Boost">Boost — 0,40 USD / 30 jours</option></select></label><label>Moyen de paiement<select id="malOperator"><option value="airtel">Airtel Money</option><option value="orange">Orange Money</option></select></label><label>Code de transaction<input id="cd" maxlength="100" autocomplete="off" placeholder="Référence exacte reçue après transfert"></label><p class="note">Ne communique jamais ton PIN ni ton code OTP.</p><label>Justificatif de paiement (JPEG, PNG ou WebP · 5 Mo maximum)<input id="malReceipt" type="file" accept="image/jpeg,image/png,image/webp"></label><button class="b1" id="malSubmitPayment" onclick="pay()">Soumettre le paiement avec justificatif</button><div class="note" id="pm" aria-live="polite"></div></div><section id="malPaymentHistory"><h3>Suivi de mes demandes</h3><p class="note">Chargement…</p></section>'
   : '<h2>💳 Paiements</h2><div class="box"><p><b>Paiements temporairement désactivés.</b> Ne transfère aucun argent. Les numéros de réception et les modalités seront confirmés avant l’ouverture.</p></div>';
  return '<h2>⭐ Nos offres</h2><p>Compare les formules, leurs avantages, leurs prix et leur durée avant de choisir.</p><div class="list">'+freeCard+premiumCard+callsCard+boostCard+rencontreCard+spotlightCard+'</div>'+offerAvailability+paymentPanel;
 };
 async function loadMyPayments(){
  var node=document.getElementById('malPaymentHistory');if(!node||!me)return;
  var uid=me.id,r=await malCallRequestResult(sb.from('paiements').select('id,offre,statut,created_at,reviewed_at,admin_reason,operateur').eq('user_id',uid).order('created_at',{ascending:false}).limit(10),10000,'Chargement du suivi des paiements');if(!me||me.id!==uid)return;
  if(r.error){node.innerHTML='<p class="note">Impossible de charger le suivi : '+esc(r.error.message)+'</p>';return}
  node.innerHTML='<h3>Suivi de mes demandes</h3>'+(r.data&&r.data.length?'<div class="list">'+r.data.map(function(x){var label=x.statut==='valide'?'Demande vérifiée — accès activé':x.statut==='rejete'?'Demande refusée':'En cours de vérification';var detail=x.statut==='rejete'?'Motif : '+esc(x.admin_reason||'Aucun motif communiqué.'):x.statut==='attente'?'Ta demande reste en vérification manuelle.':'Ton avantage est maintenant actif.';detail+=' · '+(x.operateur==='orange'?'Orange Money':'Airtel Money');return '<div class="card"><b>Demande #'+x.id+' · '+esc(x.offre)+'</b><div>'+label+'</div><div class="note">'+detail+'</div><small>'+new Date(x.created_at).toLocaleString('fr-FR')+'</small></div>'}).join('')+'</div>':'<p class="note">Aucune demande de paiement pour le moment.</p>');
 }
 window.loadMyPayments=loadMyPayments;
 window.pay=async function(){
  if(window.MAL_PAYMENTS_ENABLED!==true){var paused=document.getElementById('pm');if(paused)paused.textContent='Les paiements sont temporairement désactivés. Ne transfère aucun argent.';return}
  var input=document.getElementById('cd'),offer=document.getElementById('of'),operator=document.getElementById('malOperator'),proof=document.getElementById('malReceipt'),msgEl=document.getElementById('pm'),button=document.getElementById('malSubmitPayment');
  if(!me){if(msgEl)msgEl.textContent='Connecte-toi avant de soumettre un paiement.';return}
  var code=input?input.value.trim():'';
  if(code.length<4||code.length>100){if(msgEl)msgEl.textContent='Code invalide : saisis entre 4 et 100 caractères.';return}
  if(!offer||!['Premium','Appels','Boost'].includes(offer.value)){if(msgEl)msgEl.textContent='Choisis une offre valide.';return}
  if(offer.value==='Appels'&&!CALL_PROVIDER_ENABLED){if(msgEl)msgEl.textContent='Le Pass Appels est temporairement indisponible. Aucun paiement ne sera accepté avant la sécurisation du service.';return}
  if(!proof||!proof.files||!proof.files[0]){if(msgEl)msgEl.textContent='Ajoute le justificatif du transfert pour continuer.';return}
  if(button){button.disabled=true;button.textContent='Envoi sécurisé…'}
  if(msgEl)msgEl.textContent='Téléversement privé du justificatif puis enregistrement de la demande…';
  try{
   if(offer.value==='Appels'){
    var paymentUid=me.id,premiumCheck=await malCallBoundedRequest(sb.from('statuts').select('premium_until').eq('user_id',paymentUid).maybeSingle(),8000,'Vérification de Premium');if(!me||me.id!==paymentUid)throw new Error('La session a changé.');
    if(premiumCheck.error)throw premiumCheck.error;
    if(premiumCheck.data&&premiumCheck.data.premium_until&&new Date(premiumCheck.data.premium_until).getTime()>Date.now())throw new Error('Les appels audio et vidéo sont déjà inclus dans ton abonnement Premium actif. Tu ne dois pas payer le pass à 1 $.');
   }
   var network=operator?operator.value:'airtel';
   var duplicate=await malCallBoundedRequest(sb.from('paiements').select('id,offre,statut,user_id,operateur').eq('code',code).eq('operateur',network).maybeSingle(),8000,'Vérification de la référence de paiement');if(!me||me.id!==paymentUid)throw new Error('La session a changé.');
   if(duplicate.error)throw duplicate.error;
   if(duplicate.data){if(duplicate.data.user_id!==me.id)throw new Error('Cette référence de transaction a déjà été utilisée. Vérifie le nouveau code reçu de ton opérateur.');throw new Error('Cette référence a déjà été soumise (demande #'+duplicate.data.id+', statut : '+duplicate.data.statut+'). Consulte le suivi de tes demandes ; ne la soumets pas une deuxième fois.');}
   if(typeof malSubmitPayment!=='function')throw new Error('Le module sécurisé de justificatif est indisponible. Recharge la page puis réessaie.');
   var result=await malSubmitPayment({offer:offer.value,code:code,operator:network,file:proof.files[0]});
   if(result&&result.error)throw new Error(result.error);
   if(msgEl)msgEl.textContent='Demande enregistrée avec justificatif privé. L’accès sera activé après vérification du transfert par l’administrateur.';
   if(input)input.value='';
   proof.value='';
   await loadMyPayments();
  }catch(e){console.error('Soumission paiement Malachite',e);if(msgEl)msgEl.textContent='Échec de la soumission : '+(e&&e.message?e.message:'erreur réseau')+'. Vérifie le suivi avant de réessayer.'}
  finally{if(button){button.disabled=false;button.textContent='Soumettre le paiement avec justificatif'}}
 };
 var oldTrt=window.trt;
 window.trt=async function(id,ok){
  var uid=me&&me.id,reason=null;if(!uid)return;if(!ok){reason=prompt('Indique la raison précise du refus (obligatoire, 500 caractères maximum) :');if(reason===null)return;reason=reason.trim();if(!reason||reason.length>500){alert('La raison du refus est obligatoire.');return}if(!me||me.id!==uid)return}
  try{var r=await malCallBoundedRequest(sb.rpc('traiter_paiement',{pid:id,accepter:ok,raison:reason}),12000,'Traitement du paiement');if(!me||me.id!==uid)return;if(r.error)throw r.error;alert(ok?'Paiement validé. L’avantage correspondant est activé.':'Paiement refusé. Le membre recevra le motif.');if(typeof loadAdm==='function')await loadAdm()}
  catch(error){if(me&&me.id===uid)alert('Traitement impossible : '+(error&&error.message||'réessaie.'))}
 };
 var adminPaymentChannel=null,adminPaymentUserId=null,adminPaymentPendingFor=null,userNotificationChannel=null,userNotificationUserId=null,userNotificationPendingFor=null,seenNotificationIds=Object.create(null);
 function stopPaymentRealtime(){
  if(adminPaymentChannel){try{sb.removeChannel(adminPaymentChannel)}catch(e){}}
  adminPaymentChannel=null;adminPaymentUserId=null;adminPaymentPendingFor=null;
 }
 function stopUserNotifications(){
  if(userNotificationChannel){try{sb.removeChannel(userNotificationChannel)}catch(e){}}
  userNotificationChannel=null;userNotificationUserId=null;userNotificationPendingFor=null;
 }
 function showUserNotification(row){
  if(!row||!row.id||seenNotificationIds[row.id])return;
  seenNotificationIds[row.id]=true;
  if(typeof window.malAnnounceUserNotification==='function')window.malAnnounceUserNotification(row);
  else notify(row.title||'Notification Malachite',row.body||'Tu as une nouvelle notification.','offres',String(row.id));
 }
 async function startUserNotifications(){
  if(!me)return;
  var uid=me.id;
  if(userNotificationChannel&&userNotificationUserId===uid)return;
  if(userNotificationChannel&&userNotificationUserId!==uid)stopUserNotifications();
  if(userNotificationPendingFor===uid)return;
  userNotificationPendingFor=uid;
  try{
   // Expiry checks and notification-state refresh are best-effort. A temporary
   // failure in either must never prevent the realtime inbox from subscribing.
   try{await malCallBoundedRequest(sb.rpc('check_my_entitlement_expirations'),8000,'Actualisation des avantages')}
   catch(error){console.warn('Vérification des avantages avant notifications indisponible',error)}
   if(!me||me.id!==uid)return;
   if(typeof window.malRefreshNotificationState==='function'){
    try{await window.malRefreshNotificationState()}
    catch(error){console.warn('Actualisation de l’état des notifications indisponible',error)}
   }
   if(!me||me.id!==uid)return;
   if(userNotificationChannel&&userNotificationUserId!==uid)stopUserNotifications();
   if(!userNotificationChannel){
    var channel=sb.channel('mal-user-notifications-'+uid).on('postgres_changes',{event:'INSERT',schema:'public',table:'user_notifications',filter:'user_id=eq.'+uid},function(ev){if(me&&me.id===uid)showUserNotification(ev&&ev.new)}).subscribe(function(status){if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){if(userNotificationChannel===channel){userNotificationChannel=null;userNotificationUserId=null}}});
    userNotificationChannel=channel;userNotificationUserId=uid;
   }
  }catch(e){console.warn('Notifications Malachite',e)}
  finally{if(userNotificationPendingFor===uid)userNotificationPendingFor=null}
 }
async function startPaymentRealtime(){
  if(!me)return;
  var uid=me.id;
  if(adminPaymentChannel&&adminPaymentUserId===uid)return;
  if(adminPaymentChannel&&adminPaymentUserId!==uid)stopPaymentRealtime();
  if(adminPaymentPendingFor===uid)return;
  adminPaymentPendingFor=uid;
  try{
   var access=await malCallRequestResult(sb.rpc('malachite_ai_manager_is_admin'),8000,'Vérification des droits administrateur');
   if(!me||me.id!==uid||access.error||access.data!==true)return;
   if(adminPaymentChannel&&adminPaymentUserId===uid)return;
   var channel=sb.channel('mal-admin-payment-inbox-'+uid).on('postgres_changes',{event:'INSERT',schema:'public',table:'paiements'},function(ev){
    var row=ev&&ev.new;if(!row||!me||me.id!==uid)return;
    notify('💳 Nouvelle demande de paiement',row.offre+' · Code : '+row.code,'adm','payment-'+row.id);
    if(tab==='adm'&&typeof loadAdm==='function')loadAdm();
   });
   adminPaymentChannel=channel;adminPaymentUserId=uid;
   channel.subscribe(function(status){
    if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
     if(adminPaymentChannel===channel){adminPaymentChannel=null;adminPaymentUserId=null}
    }
   });
  }catch(e){console.warn('Notifications administrateur des paiements indisponibles',e)}
  finally{if(adminPaymentPendingFor===uid)adminPaymentPendingFor=null}
 }
 var originalSub=window.sub;
 if(typeof originalSub==='function')window.sub=function(){
  originalSub();
  var uid=me&&me.id;if(!uid)return;
  // Keep optional call/notification services out of the profile-load and auth callback stack.
  window.setTimeout(function(){
   if(!me||me.id!==uid)return;
   startInbox();startPaymentRealtime();startUserNotifications();refreshCallProviderStatus();
  },0);
 };
 var originalGo=window.go;
 if(typeof originalGo==='function')window.go=function(t,forceRefresh){originalGo(t,forceRefresh);if(t==='offres')setTimeout(loadMyPayments,0)};


 var callCenterBusy=false,callCenterQueued=false,callCenterRows=[],callCenterTimerStarted=false;
 function callCenterLabel(row){
  if(row.status==='accepted')return Date.parse(row.expires_at)<=Date.now()?'Session expirée · à fermer':'Appel en cours';
  if(row.status==='pending')return Date.parse(row.expires_at)<=Date.now()?'Invitation expirée · à fermer':'En attente de réponse';
  if(row.status==='rejected')return 'Appel refusé';
  if(row.status==='expired')return 'Sans réponse';
  return 'Appel terminé';
 }
 function callCenterName(row){var other=row.caller_id===me.id?row.callee_id:row.caller_id,p=prof(other)||{};return p.prenom||'Membre Malachite'}
 function callCenterDate(value){try{return new Date(value).toLocaleString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}}
 window.malRenderCallCenter=function(){
  if(!callCenterTimerStarted){callCenterTimerStarted=true;setInterval(function(){if(tab==='calls'&&!document.hidden&&me)loadCallCenter()},20000)}
  setTimeout(loadCallCenter,0);
  return '<section class="mal-call-center"><div class="mal-call-center-head"><div><small>MALACHITE · COMMUNICATION</small><h2>Appels</h2><p>Retrouve tes appels et reprends une session encore active.</p></div><button class="mal-call-center-notify" onclick="malEnableCallNotifications()">Activer les notifications d’appel</button><button onclick="malRefreshCallCenter()">↻ Actualiser</button></div><div id="malCallCenterBody"><div class="mal-call-center-empty">Chargement de tes appels…</div></div></section>';
 };
 window.malRefreshCallCenter=function(){return loadCallCenter()};
 async function loadCallCenter(){
  if(!me||tab!=='calls')return;
  if(callCenterBusy){callCenterQueued=true;return}
  callCenterBusy=true;callCenterQueued=false;var uid=me.id;
  try{
   var r=await malCallBoundedRequest(sb.from('call_sessions').select('id,caller_id,callee_id,mode,status,created_at,expires_at,ended_at').or('caller_id.eq.'+uid+',callee_id.eq.'+uid).order('created_at',{ascending:false}).limit(50),10000,'Chargement de l’historique des appels');
   if(r.error)throw r.error;if(!me||me.id!==uid||tab!=='calls')return;
   callCenterRows=r.data||[];
   var active=callCenterRows.filter(function(x){return (x.status==='pending'||x.status==='accepted')&&Date.parse(x.expires_at)>Date.now()}),historyRows=callCenterRows.filter(function(x){return ['ended','rejected','expired'].indexOf(x.status)>=0||((x.status==='pending'||x.status==='accepted')&&Date.parse(x.expires_at)<=Date.now())}).slice(0,30);
   function card(row,isActive){
    var name=callCenterName(row),out=row.caller_id===uid,expired=Date.parse(row.expires_at)<=Date.now(),buttons='',kind=out?'Appel envoyé':'Appel reçu',mode=row.mode==='video'?'Vidéo':'Audio';
    if(isActive){
     if(row.status==='pending'&&!out&&!expired)buttons+='<button class="mal-call-center-primary" onclick="malCallCenterAnswer(\''+esc(row.id)+'\')">Répondre</button><button onclick="malCallCenterReject(\''+esc(row.id)+'\')">Refuser</button>';
     if(row.status==='accepted'&&!expired)buttons+='<button class="mal-call-center-primary" onclick="malCallCenterResume(\''+esc(row.id)+'\')">Reprendre l’appel</button>';
     buttons+='<button class="mal-call-center-danger" onclick="malCallCenterEnd(\''+esc(row.id)+'\')">'+(row.status==='accepted'?'Terminer':'Annuler')+'</button>';
    }else if(expired&&(row.status==='pending'||row.status==='accepted')){
     buttons+='<button class="mal-call-center-danger" onclick="malCallCenterEnd(\''+esc(row.id)+'\')">Fermer la session</button>';
    }
    return '<article class="mal-call-center-row"><div class="mal-call-center-avatar">'+esc((name||'M').slice(0,1).toUpperCase())+'</div><div class="mal-call-center-details"><b>'+esc(name)+'</b><span>'+kind+' · '+mode+' · '+callCenterDate(row.created_at)+'</span><small class="'+(isActive?'mal-call-center-live':'')+'">'+callCenterLabel(row)+'</small>'+(buttons?'<div class="mal-call-center-actions">'+buttons+'</div>':'')+'</div></article>';
   }
   var node=document.getElementById('malCallCenterBody');if(!node)return;
   node.innerHTML='<section class="mal-call-center-section"><h3>En cours <span>'+active.length+'</span></h3>'+(active.length?active.map(function(x){return card(x,true)}).join(''):'<div class="mal-call-center-empty">Aucun appel actif. Si un appel bloque encore la création, actualise cette liste pour le retrouver.</div>')+'</section><section class="mal-call-center-section"><h3>Historique récent <span>'+historyRows.length+'</span></h3>'+(historyRows.length?historyRows.map(function(x){return card(x,false)}).join(''):'<div class="mal-call-center-empty">Tes appels reçus et envoyés apparaîtront ici après leur fin.</div>')+'</section>';
  }catch(e){if(!me||me.id!==uid)return;console.warn('Historique des appels Malachite',e);var node=document.getElementById('malCallCenterBody');if(node)node.innerHTML='<div class="mal-call-center-empty">Impossible de charger les appels. Vérifie ta connexion puis actualise.<small>'+esc(e&&e.message||'Erreur réseau')+'</small></div>'}
  finally{callCenterBusy=false;if(callCenterQueued&&me&&tab==='calls'){callCenterQueued=false;window.setTimeout(loadCallCenter,0)}}
 }
 async function callCenterGet(id,expectedUid){var uid=expectedUid||me&&me.id;if(!uid||!me||me.id!==uid||!id)throw new Error('Session utilisateur absente.');var r=await malCallBoundedRequest(sb.from('call_sessions').select('id,caller_id,callee_id,mode,status,room,created_at,expires_at,ended_at').eq('id',id).maybeSingle(),8000,'Chargement de la session d’appel');if(!me||me.id!==uid)throw new Error('La session a changé. Actualise la liste des appels.');if(r.error)throw r.error;if(!r.data)throw new Error('Cet appel n’est plus accessible.');return r.data}
 window.malCallCenterAnswer=async function(id){var uid=me&&me.id;try{if(!uid)throw new Error('Session utilisateur absente.');if(!(await refreshCallProviderStatus(true)))throw new Error('Le fournisseur d’appels est temporairement indisponible.');if(!me||me.id!==uid)return;var row=await callCenterGet(id,uid);if(!me||me.id!==uid)return;if(row.callee_id!==uid||row.status!=='pending')throw new Error('Cet appel n’est plus en attente.');incoming=row;await acceptIncoming()}catch(e){if(!me||me.id!==uid)return;alert('Impossible de répondre : '+(e.message||'erreur réseau'));loadCallCenter()}};
 window.malCallCenterReject=async function(id){var uid=me&&me.id;try{if(!uid)throw new Error('Session utilisateur absente.');var row=await callCenterGet(id,uid);if(!me||me.id!==uid)return;if(row.callee_id!==uid||row.status!=='pending')throw new Error('Cet appel n’est plus en attente.');var r=await malCallBoundedRequest(sb.rpc('update_my_call_session_status',{p_id:id,p_status:'rejected'}),10000,'Refus de l’appel');if(!me||me.id!==uid)return;if(r.error)throw r.error;if(incoming&&incoming.id===id)incoming=null;clearCallNotification(id);closeUI();loadCallCenter()}catch(e){if(!me||me.id!==uid)return;alert('Impossible de refuser : '+(e.message||'erreur réseau'))}};
 window.malCallCenterResume=async function(id){
  var uid=me&&me.id;if(!uid)return;
  if(callState||callBusy){alert('Un autre appel est déjà ouvert. Termine-le avant de reprendre celui-ci.');return}
  try{if(!(await refreshCallProviderStatus(true)))throw new Error('Le fournisseur d’appels est temporairement indisponible.');if(!me||me.id!==uid)return;var row=await callCenterGet(id,uid);if(!me||me.id!==uid)return;if(row.caller_id!==uid&&row.callee_id!==uid)throw new Error('Cet appel n’appartient plus à cette session.');if(row.status!=='accepted'||Date.parse(row.expires_at)<=Date.now())throw new Error('Cette session a expiré. Termine-la puis relance un appel depuis la conversation.');callMicManuallyChanged=false;callBusy=true;callState={id:row.id,caller:row.caller_id===me.id,caller_id:row.caller_id,callee_id:row.callee_id,mode:row.mode,room:row.room,status:row.status};await watchAcceptedCall(callState);if(callState&&callState.id===id)await joinJitsi(callState)}
  catch(e){if(!me||me.id!==uid){if(callState&&callState.id===id)await finishCall(false);return}console.error('Reprise d’appel Malachite',e);if(callState&&callState.id===id)await finishCall(true);alert('Impossible de reprendre : '+(e.message||'erreur réseau'))}
  finally{callBusy=false}
 };
 window.malCallCenterEnd=async function(id){
  var uid=me&&me.id;if(!uid)return;
  if(!confirm('Terminer cet appel et libérer la session ?'))return;if(!me||me.id!==uid)return;
  try{if(callState&&callState.id===id){if(callState.caller_id!==uid&&callState.callee_id!==uid)throw new Error('Cet appel appartient à une autre session.');await finishCall(true)}else{var row=await callCenterGet(id,uid);if(!me||me.id!==uid)return;if(row.caller_id!==uid&&row.callee_id!==uid)throw new Error('Cet appel n’appartient plus à cette session.');if(['pending','accepted'].indexOf(row.status)<0){loadCallCenter();return}var r=await malCallBoundedRequest(sb.rpc('update_my_call_session_status',{p_id:id,p_status:'ended'}),8000,'Fin de la session d’appel');if(!me||me.id!==uid)return;if(r.error)throw r.error;if(incoming&&incoming.id===id)incoming=null;clearCallNotification(id);if(document.getElementById('malCallOverlay'))closeUI()}await loadCallCenter()}
  catch(e){if(!me||me.id!==uid)return;alert('Impossible de fermer cet appel côté serveur : '+(e.message||'erreur réseau')+'. Réessaie après reconnexion.')}
 };
 window.addEventListener('visibilitychange',function(){if(!document.hidden&&tab==='calls'&&me)loadCallCenter()});
 var callCenterStyle=document.createElement('style');
 callCenterStyle.textContent='.mal-call-center{max-width:720px;margin:0 auto;padding:18px 14px;color:#30232a}.mal-call-center-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:16px 0 18px;border-bottom:1px solid #eee3e9;background:#fff}.mal-call-center-head small{color:#9c315e;font-weight:650;letter-spacing:.12em;font-size:10px}.mal-call-center-head h2{margin:4px 0;font-size:25px;font-weight:650;letter-spacing:-.02em;color:#321624}.mal-call-center-head p{margin:0;color:#806d77;font-size:13px}.mal-call-center-head>button{border:1px solid #ead7e0;border-radius:9px;padding:9px 12px;background:#fff;color:#7d294b;font-weight:600;white-space:nowrap}.mal-call-center-section{margin-top:22px}.mal-call-center-section h3{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:650;margin:0 0 10px}.mal-call-center-section h3 span{font-size:11px;border-radius:6px;background:#f8edf2;color:#8d3156;padding:3px 7px}.mal-call-center-row{display:flex;align-items:flex-start;gap:12px;padding:13px 0;margin:0;border-bottom:1px solid #f0e7ec;background:#fff}.mal-call-center-avatar{width:38px;height:38px;flex:none;border-radius:50%;display:grid;place-items:center;background:#f7eaf0;color:#81314f;font-weight:650}.mal-call-center-details{min-width:0;flex:1;display:flex;flex-direction:column;gap:4px}.mal-call-center-details>b{font-size:14px;font-weight:650}.mal-call-center-details>span,.mal-call-center-details>small{font-size:12px;color:#806f79}.mal-call-center-details .mal-call-center-live{color:#a52c5d;font-weight:650}.mal-call-center-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:7px}.mal-call-center-actions button{border:1px solid #e9dbe2;border-radius:8px;padding:7px 11px;background:#fff;color:#6f3a50;font-size:12px;font-weight:600}.mal-call-center-actions .mal-call-center-primary{background:#d81b60;border-color:#d81b60;color:#fff}.mal-call-center-actions .mal-call-center-danger{background:#fff;border-color:#e8cbd8;color:#a42b56}.mal-call-center-empty{padding:13px 0;border:0;border-bottom:1px solid #eee3e9;border-radius:0;color:#8b7b84;font-size:13px;background:#fff}.mal-call-center-empty small{display:block;margin-top:6px;overflow-wrap:anywhere}@media(max-width:420px){.mal-call-center{padding:14px 12px}.mal-call-center-head{align-items:flex-start;padding:12px 0 15px}.mal-call-center-head h2{font-size:23px}.mal-call-center-head>button{padding:8px;font-size:12px}.mal-call-center-row{gap:9px;padding:11px 0}}';
 document.head.appendChild(callCenterStyle);

 var style=document.createElement('style');style.textContent='.mal-call-entry{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:5px 0}.mal-call-entry>span{font-weight:700;margin-right:auto}.mal-call-hint{width:100%;font-size:12px;color:#806b76}.mal-call-entry button:disabled{opacity:.45;cursor:not-allowed}.mal-call-entry button{border:0;border-radius:999px;padding:8px 12px;font-size:12px;font-weight:700}.mal-call-audio{background:#d81b60!important;color:#fff!important}.mal-call-video{background:#fff0f5!important;color:#8c2148!important}.mal-call-head{border:0!important;border-radius:50%!important;width:38px;height:38px;padding:0!important;background:#fff0f5!important;color:#9b315e!important;font-size:18px!important;flex:none}.mal-call-overlay{position:fixed;inset:0;z-index:100000;background:#101014;display:flex;align-items:center;justify-content:center;padding:0}.mal-call-card{position:relative;width:100%;height:100%;max-width:900px;background:#111116;color:#fff;display:flex;flex-direction:column;overflow:hidden;border-radius:0}.mal-call-card header{display:flex;justify-content:space-between;align-items:center;min-height:48px;padding:10px 16px;background:#17171d;color:#fff;border-bottom:1px solid rgba(255,255,255,.08);font-size:12px;letter-spacing:.08em}.mal-call-body{text-align:center;padding:12px 16px;flex:none;background:#111116}.mal-call-person{display:flex;flex-direction:column;align-items:center;gap:4px}.mal-call-person .mal-caller-name{font-size:18px;font-weight:650;letter-spacing:0}.mal-call-subtitle{font-size:12px;color:#b9b4bd}.mal-call-statusline{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:5px;color:#d7d2da;font-size:12px}.mal-call-statusline small{font-variant-numeric:tabular-nums;color:#fff}.mal-call-live{font-size:13px;font-weight:700}#malJitsiMount{position:relative;flex:1 1 auto;width:100%;height:auto;min-height:0;background:#09090d;overflow:hidden}#malJitsiMount iframe{display:block;width:100%!important;height:100%!important;border:0!important}.mal-call-actions{display:flex;justify-content:center;align-items:center;gap:16px;flex-wrap:nowrap;padding:16px 12px calc(16px + env(safe-area-inset-bottom,0px));background:#111116}.mal-call-actions button,.mal-call-actions button{width:54px;height:54px;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:50%;padding:0;background:#303039;color:#fff;font-weight:700}.mal-call-actions button svg{width:23px;height:23px}.mal-call-actions button.is-on{background:#f4f1f4;color:#17171d}.mal-call-actions button.is-muted{background:#34343d;color:#fff}.mal-call-actions button.hangup,.mal-call-actions button.hangup,.mal-call-actions button.reject{background:#d92d48;color:#fff}.mal-call-actions{display:flex;justify-content:center;gap:14px;padding:16px 12px calc(16px + env(safe-area-inset-bottom,0px));background:#111116}.mal-call-actions button.accept{background:#d81b60;color:#fff;border-radius:999px;width:auto;min-width:120px;padding:0 22px}.mal-call-actions button.reject{border-radius:999px;width:auto;min-width:120px;padding:0 22px}.mal-audio-mode #malJitsiMount{position:absolute!important;width:1px!important;height:1px!important;min-height:1px!important;left:-10px!important;bottom:0!important;opacity:.01!important;pointer-events:none!important}.mal-audio-mode .mal-call-body{flex:1;display:flex;align-items:center;justify-content:center}.mal-video-mode .mal-call-body{position:absolute;top:10px;left:0;right:0;z-index:3;background:linear-gradient(180deg,rgba(0,0,0,.55),transparent);pointer-events:none}.mal-video-mode .mal-call-person{align-items:flex-start;padding-left:8px}.mal-video-mode .mal-call-person .mal-caller-name{font-size:14px}.mal-video-mode .mal-call-actions{position:absolute;z-index:4;left:0;right:0;bottom:0;background:linear-gradient(0deg,rgba(0,0,0,.78),transparent);padding-top:42px}.mal-video-mode .mal-call-card header{position:absolute;z-index:4;top:0;left:0;right:0;background:linear-gradient(180deg,rgba(0,0,0,.55),transparent);border:0}.mal-video-mode .mal-call-card header b{display:none}.mal-video-mode .mal-call-card header .mal-wa-topline{font-size:11px;letter-spacing:.04em}.mal-audio-mode .mal-call-card header{background:#17171d}@media(max-width:520px){.mal-call-card{max-width:none}.mal-call-actions{gap:22px;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))}.mal-call-actions button{width:58px;height:58px}.mal-call-body{padding:12px}.mal-video-mode .mal-call-person{padding-left:14px}#malCallOverlay.mal-video-mode .mal-wa-control{flex-basis:52px!important;width:52px!important;height:52px!important}#malCallOverlay.mal-video-mode .mal-call-actions{gap:8px!important;padding-left:8px!important;padding-right:8px!important}}';document.head.appendChild(style);
 sb.auth.onAuthStateChange(function(event,session){
  // Never start Supabase queries, RPCs, channels or call teardown while the
  // Supabase Auth state-change callback may still hold its internal lock.
  window.setTimeout(function(){
   var next=session&&session.user?session.user:null;
   if(callInboxUserId&&(!next||next.id!==callInboxUserId))stopCallInbox();
   if(adminPaymentUserId&&(!next||next.id!==adminPaymentUserId))stopPaymentRealtime();
   if(userNotificationUserId&&(!next||next.id!==userNotificationUserId))stopUserNotifications();
   if(!next&&userNotificationPendingFor)stopUserNotifications();
   var recordingUid=window.malVoiceRecordingUserId;if(recordingUid&&(!next||next.id!==recordingUid)&&typeof window.recStop==='function')window.recStop(true);
   if(callState&&(!next||(callState.caller_id!==next.id&&callState.callee_id!==next.id)))finishCall(false);
   if(next&&callInboxUserId!==next.id)startInbox();
   if(next)startPaymentRealtime();
  },0);
 });
 window.addEventListener('online',function(){if(me){refreshCallProviderStatus();startPaymentRealtime()}});
 document.addEventListener('visibilitychange',function(){if(!document.hidden&&me){refreshCallProviderStatus();startPaymentRealtime()}});
 if(me){var initialCallServicesUid=me.id;window.setTimeout(function(){if(me&&me.id===initialCallServicesUid){refreshCallProviderStatus();startPaymentRealtime()}},0)};
})();

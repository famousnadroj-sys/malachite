
/* Malachite: paid real-time audio/video calls and faster private profile photo loading. */
(function(){
 'use strict';
 var CALL_PROVIDER_ENABLED=false,callMicProblem='',callCameraProblem='',photoCache=Object.create(null),callInbox=null,callInboxUserId=null,sessionChannel=null,callState=null,incoming=null,jitsiApi=null,callBusy=false,joiningCallId=null,callClockTimer=null,callStartedAt=0,audioOutputDevices=[],offerStatusFor=null,offerStatusPending=false,ringTimer=null,ringContext=null;
 if(typeof PRIX==='object')PRIX.Appels='Temporairement indisponible';
 window.CALL_PROVIDER_ENABLED=false;
 window.MAL_PAYMENTS_ENABLED=false;
 async function refreshCallProviderStatus(){
  try{
   if(!sb||!sb.functions||typeof sb.functions.invoke!=='function')throw new Error('Supabase Functions indisponible');
   var result=await sb.functions.invoke('malachite-jaas-token',{body:{action:'status'}});
   if(result.error||!result.data||result.data.enabled!==true||result.data.configured!==true)throw result.error||new Error('JaaS non configuré ou désactivé');
   CALL_PROVIDER_ENABLED=true;window.CALL_PROVIDER_ENABLED=true;
   if(typeof PRIX==='object')PRIX.Appels='1 $ / 7 jours';
   if(me)startInbox();
   if(tab==='offres'&&typeof draw==='function')draw(true);
   return true;
  }catch(error){
   CALL_PROVIDER_ENABLED=false;window.CALL_PROVIDER_ENABLED=false;stopCallInbox();
   if(typeof PRIX==='object')PRIX.Appels='Temporairement indisponible';
   if(tab==='offres'&&typeof draw==='function')draw(true);
   console.warn('Fournisseur d’appels sécurisé indisponible',error);
   return false;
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
     var result=await sb.storage.from(bucket).createSignedUrls(batch,3600);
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
 window.resolveProfilePhotosBatch=resolveProfilesPhotosFast;
 window.resolveProfilePhotos=resolveProfilePhotosFast;
 if(typeof resolveProfilePhotos==='function')resolveProfilePhotos=resolveProfilePhotosFast;

 function ensureCallStyles(){if(document.getElementById('malCallVisualStyles'))return;var s=document.createElement('style');s.id='malCallVisualStyles';s.textContent='#malCallOverlay{position:fixed!important;inset:0!important;z-index:2147483000!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:20px!important;background:radial-gradient(circle at 50% 15%,#7b234e 0%,#27101f 55%,#100b10 100%)!important;color:#fff!important}#malCallOverlay .mal-call-card{width:min(100%,520px)!important;min-height:90vh!important;max-height:96vh!important;display:flex!important;flex-direction:column!important;justify-content:space-between!important;border:1px solid rgba(255,255,255,.16)!important;border-radius:28px!important;background:linear-gradient(160deg,rgba(255,255,255,.12),rgba(255,255,255,.045))!important;box-shadow:0 24px 80px rgba(0,0,0,.45)!important;overflow-y:auto!important}#malCallOverlay header{display:flex!important;align-items:center!important;justify-content:space-between!important;padding:20px 22px!important;border-bottom:1px solid rgba(255,255,255,.12)!important;background:rgba(255,255,255,.05)!important;color:#fff!important;font-size:17px!important}#malCallOverlay header b{letter-spacing:.08em!important;font-weight:900!important}#malCallOverlay .mal-call-body{flex:1!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:14px!important;padding:28px 22px!important;text-align:center!important;color:#fff!important}#malCallOverlay .mal-caller-avatar{width:116px!important;height:116px!important;display:grid!important;place-items:center!important;border:4px solid rgba(255,255,255,.75)!important;border-radius:50%!important;background:linear-gradient(145deg,#f5b9d0,#a52f61)!important;box-shadow:0 0 0 12px rgba(255,255,255,.08),0 14px 40px rgba(0,0,0,.25)!important;font-size:42px!important;font-weight:900!important;overflow:hidden!important}#malCallOverlay .mal-caller-avatar img{width:100%!important;height:100%!important;object-fit:cover!important}#malCallOverlay .mal-caller-name{margin:0!important;font-size:30px!important;font-weight:850!important;line-height:1.15!important;color:#fff!important}#malCallOverlay .mal-call-subtitle{margin:0!important;color:#f3dce7!important;font-size:15px!important}#malCallOverlay .mal-call-actions{display:flex!important;justify-content:center!important;gap:18px!important;padding:22px!important}#malCallOverlay .mal-call-actions button{min-width:118px!important;min-height:54px!important;border:0!important;border-radius:999px!important;font-size:15px!important;font-weight:800!important;color:#fff!important}#malCallOverlay .mal-call-actions .accept{background:#20a66a!important}#malCallOverlay .mal-call-actions .reject,#malCallOverlay .mal-call-actions .hangup{background:#d93454!important}#malCallOverlay #malJitsiMount{width:100%!important;height:min(56vh,600px)!important;min-height:340px!important;flex:1 0 340px!important}#malCallOverlay #malJitsiMount iframe{width:100%!important;height:100%!important;border:0!important}#malCallOverlay.mal-video-mode .mal-call-body{padding:8px 12px!important;gap:5px!important;flex:0 0 auto!important}#malCallOverlay.mal-video-mode .mal-caller-avatar{display:none!important}#malCallOverlay.mal-video-mode .mal-caller-name{font-size:18px!important}#malCallOverlay.mal-video-mode .mal-call-subtitle{font-size:12px!important}#malCallOverlay .mal-call-live{color:#fff!important;text-align:center!important}#malCallOverlay .mal-call-controls{display:flex!important;flex-wrap:wrap!important;justify-content:center!important;gap:8px!important;margin-top:14px!important}#malCallOverlay .mal-call-controls button,#malCallOverlay .mal-audio-route{padding:10px 12px!important;border:1px solid rgba(255,255,255,.2)!important;border-radius:14px!important;background:rgba(255,255,255,.12)!important;color:#fff!important}';s.textContent+='#malCallOverlay{padding:10px!important;align-items:center!important}#malCallOverlay .mal-call-card{width:min(100%,980px)!important;height:min(94dvh,900px)!important;min-height:0!important;max-height:94dvh!important;justify-content:flex-start!important;overflow:hidden!important;border-radius:24px!important}#malCallOverlay header{flex:0 0 46px!important;padding:8px 14px!important;font-size:13px!important}#malCallOverlay .mal-call-body{flex:0 0 auto!important;min-height:52px!important;padding:6px 14px!important;gap:3px!important;align-items:flex-start!important;justify-content:center!important;text-align:left!important}#malCallOverlay .mal-caller-name{font-size:17px!important;line-height:1.15!important}#malCallOverlay .mal-call-subtitle{font-size:11px!important}#malCallOverlay .mal-call-statusline{display:flex!important;align-items:center!important;gap:8px!important;flex-wrap:wrap!important;font-size:11px!important;color:#f3dce7!important}#malCallOverlay #malCallTimer{opacity:.75!important;font-variant-numeric:tabular-nums!important}#malCallOverlay #malJitsiMount{height:auto!important;min-height:0!important;flex:1 1 auto!important;background:#101018!important;overflow:hidden!important}#malCallOverlay #malJitsiMount iframe{width:100%!important;height:100%!important;border:0!important}#malCallOverlay.mal-audio-mode #malJitsiMount{height:1px!important;min-height:1px!important;flex:0 0 1px!important;opacity:.01!important}#malCallOverlay.mal-video-mode .mal-call-body{flex:0 0 52px!important;min-height:52px!important;padding:6px 14px!important}#malCallOverlay.mal-video-mode .mal-caller-avatar{display:none!important}#malCallOverlay .mal-call-actions{flex:0 0 auto!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;padding:10px 10px calc(10px + env(safe-area-inset-bottom))!important;background:linear-gradient(180deg,rgba(24,12,20,.72),rgba(15,8,13,.98))!important}#malCallOverlay .mal-call-actions button{min-width:0!important;min-height:48px!important;padding:9px 12px!important;border-radius:15px!important;font-size:12px!important;flex:1 1 auto!important;max-width:180px!important}#malCallOverlay .mal-call-actions .mal-control-toggle{background:#493442!important;border:1px solid rgba(255,255,255,.16)!important;color:#fff!important}#malCallOverlay .mal-call-actions .mal-control-toggle.is-on{background:#d81b60!important;border-color:#d81b60!important}#malCallOverlay .mal-call-actions .hangup{background:#d93454!important;flex:0 0 auto!important;max-width:120px!important}#malCallOverlay .mal-audio-route{padding:7px 8px!important;max-width:120px!important;font-size:11px!important}#malCallOverlay .mal-audio-route select{max-width:85px!important}@media(max-width:600px){#malCallOverlay{padding:0!important;align-items:stretch!important}#malCallOverlay .mal-call-card{width:100%!important;height:100dvh!important;min-height:0!important;max-height:100dvh!important;border-radius:0!important}#malCallOverlay header{flex-basis:44px!important;padding:7px 12px!important}#malCallOverlay .mal-call-body{min-height:46px!important;padding:5px 12px!important}#malCallOverlay.mal-video-mode .mal-call-body{min-height:46px!important;flex-basis:46px!important}#malCallOverlay .mal-call-actions{gap:6px!important;padding:8px 8px calc(8px + env(safe-area-inset-bottom))!important}#malCallOverlay .mal-call-actions button{min-height:46px!important;padding:8px 9px!important;font-size:11px!important}#malCallOverlay .mal-call-actions .hangup{max-width:90px!important}#malCallOverlay .mal-audio-route{max-width:75px!important;padding:5px!important}#malCallOverlay .mal-audio-route select{max-width:45px!important}}';s.textContent+='#malCallOverlay.mal-video-mode{padding:0!important;align-items:stretch!important;justify-content:stretch!important;background:#050507!important}#malCallOverlay.mal-video-mode .mal-call-card{position:relative!important;width:100vw!important;height:100dvh!important;min-height:0!important;max-height:100dvh!important;border:0!important;border-radius:0!important;background:#050507!important;box-shadow:none!important;overflow:hidden!important}#malCallOverlay.mal-video-mode header{position:absolute!important;top:0!important;left:0!important;right:0!important;z-index:4!important;height:auto!important;min-height:72px!important;display:flex!important;align-items:flex-start!important;justify-content:center!important;padding:calc(12px + env(safe-area-inset-top)) 12px 18px!important;border:0!important;background:linear-gradient(180deg,rgba(0,0,0,.65),transparent)!important;color:#fff!important}#malCallOverlay.mal-video-mode header b{display:none!important}#malCallOverlay .mal-wa-topline{display:flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;font-size:13px!important;font-weight:500!important;letter-spacing:.01em!important;text-shadow:0 1px 5px #000!important}#malCallOverlay.mal-video-mode .mal-call-body{position:absolute!important;top:70px!important;left:0!important;right:0!important;z-index:3!important;min-height:0!important;flex:0 0 auto!important;align-items:center!important;justify-content:flex-start!important;padding:14px 16px!important;text-align:center!important;background:transparent!important;pointer-events:none!important;text-shadow:0 1px 6px #000!important}#malCallOverlay.mal-video-mode .mal-caller-name{font-size:25px!important;font-weight:800!important;line-height:1.15!important;color:#fff!important}#malCallOverlay.mal-video-mode .mal-call-subtitle{font-size:13px!important;color:rgba(255,255,255,.92)!important}#malCallOverlay.mal-video-mode .mal-call-statusline{justify-content:center!important;font-size:12px!important;color:rgba(255,255,255,.92)!important}#malCallOverlay.mal-video-mode #malCallTimer{font-size:12px!important;color:#fff!important}#malCallOverlay.mal-video-mode #malJitsiMount{position:absolute!important;inset:0!important;z-index:1!important;width:100%!important;height:100%!important;min-height:0!important;flex:0 0 auto!important;background:#050507!important;overflow:hidden!important}#malCallOverlay.mal-video-mode #malJitsiMount iframe{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;border:0!important}#malCallOverlay.mal-video-mode .mal-call-actions{position:absolute!important;left:0!important;right:0!important;bottom:0!important;z-index:5!important;display:flex!important;align-items:center!important;justify-content:center!important;flex-wrap:nowrap!important;gap:clamp(10px,4vw,28px)!important;padding:22px 14px calc(24px + env(safe-area-inset-bottom))!important;margin:0!important;border-radius:30px 30px 0 0!important;background:linear-gradient(180deg,rgba(18,15,18,.62),rgba(18,15,18,.96))!important;backdrop-filter:blur(14px)!important;-webkit-backdrop-filter:blur(14px)!important}#malCallOverlay.mal-video-mode .mal-wa-control{display:grid!important;place-items:center!important;flex:0 0 clamp(58px,16vw,76px)!important;width:clamp(58px,16vw,76px)!important;height:clamp(58px,16vw,76px)!important;min-width:0!important;max-width:none!important;min-height:0!important;padding:0!important;border:0!important;border-radius:50%!important;background:#403940!important;color:#fff!important;box-shadow:none!important}#malCallOverlay.mal-video-mode .mal-wa-control svg{width:30px!important;height:30px!important;display:block!important}#malCallOverlay.mal-video-mode .mal-wa-control.is-muted{background:#d81b60!important}#malCallOverlay.mal-video-mode .mal-wa-control.hangup{flex:0 0 clamp(62px,17vw,80px)!important;width:clamp(62px,17vw,80px)!important;height:clamp(62px,17vw,80px)!important;background:#e53935!important;color:#fff!important}#malCallOverlay.mal-video-mode .mal-wa-control.hangup svg{width:32px!important;height:32px!important;transform:rotate(135deg)!important}#malCallOverlay.mal-video-mode #malAudioRoute{display:none!important}@media(max-width:600px){#malCallOverlay.mal-video-mode header{min-height:68px!important;padding-top:calc(12px + env(safe-area-inset-top))!important}#malCallOverlay.mal-video-mode .mal-call-body{top:72px!important;padding:14px 12px!important}#malCallOverlay.mal-video-mode .mal-caller-name{font-size:23px!important}#malCallOverlay.mal-video-mode .mal-call-actions{gap:clamp(8px,4vw,18px)!important;padding:18px 10px calc(24px + env(safe-area-inset-bottom))!important}}';
document.head.appendChild(s)}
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
 document.addEventListener('pointerdown',unlockCallAudio,{once:true,capture:true});document.addEventListener('keydown',unlockCallAudio,{once:true,capture:true});
 function stopCallInbox(){
  if(callInbox){try{sb.removeChannel(callInbox)}catch(e){}callInbox=null}
  callInboxUserId=null;incoming=null;
 }
 function startInbox(){
  if(!CALL_PROVIDER_ENABLED)return false;
  if(!me)return;var uid=me.id;
  if(callInbox&&callInboxUserId===uid)return;
  if(callInbox)stopCallInbox();
  callInboxUserId=uid;
  function showIncomingCall(row){
   if(!row||row.status!=='pending'||new Date(row.expires_at)<=new Date()||!me||me.id!==uid)return;
   if(callState||callBusy||incoming)return;
   incoming=row;var p=prof(row.caller_id)||{},name=p.prenom||'Un membre',photo=(p.photoUrls&&p.photoUrls[0])||(p.photos&&String(p.photos[0]||'').indexOf('https://')===0?p.photos[0]:'');
   startRingtone();
   var avatar=photo?'<div class="mal-caller-avatar"><img src="'+esc(photo)+'" alt=""></div>':'<div class="mal-caller-avatar">'+esc(name.slice(0,1).toUpperCase())+'</div>';
   overlay('Appel entrant',avatar+'<h2 class="mal-caller-name">'+esc(name)+'</h2><p class="mal-call-subtitle">'+(row.mode==='video'?'Appel vidéo entrant':'Appel audio entrant')+'</p><p class="mal-call-subtitle">Malachite · Appel personnel</p>','<button class="reject" onclick="malRejectCall()">Refuser</button><button class="accept" onclick="malAcceptCall()">Répondre</button>',false);
  }
  callInbox=sb.channel('malachite-call-inbox-'+uid).on('postgres_changes',{event:'INSERT',schema:'public',table:'call_sessions',filter:'callee_id=eq.'+uid},function(ev){
   var row=ev&&ev.new;
   if(!row||row.status!=='pending'||new Date(row.expires_at)<=new Date())return;
   if(!me||me.id!==uid)return;
   if(callState||callBusy||incoming){
    if(!incoming||incoming.id!==row.id)sb.rpc('update_my_call_session_status',{p_id:row.id,p_status:'rejected'}).then(function(){});
    return;
   }
   showIncomingCall(row);
  }).subscribe(function(status){if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){if(callInboxUserId===uid){callInbox=null;callInboxUserId=null}console.warn('Réception des appels indisponible : '+status)}});
  var incomingId=new URLSearchParams(location.search).get('incoming_call');
  if(incomingId&&/^[0-9a-f-]{36}$/i.test(incomingId)){
   sb.from('call_sessions').select('id,caller_id,callee_id,mode,status,room,expires_at').eq('id',incomingId).eq('callee_id',uid).eq('status','pending').gt('expires_at',new Date().toISOString()).maybeSingle()
    .then(function(result){if(!result.error&&result.data){showIncomingCall(result.data);history.replaceState({},'',location.pathname+location.hash)}})
    .catch(function(error){console.warn('Impossible de reprendre l’appel entrant depuis la notification',error)});
  }
 }
 async function watchAcceptedCall(state){
  if(!state||!state.id)return;
  if(sessionChannel){try{sb.removeChannel(sessionChannel)}catch(e){}sessionChannel=null}
  var id=state.id,ch=sb.channel('malachite-call-session-'+id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'call_sessions',filter:'id=eq.'+id},function(ev){
   var row=ev&&ev.new;if(!row||!callState||callState.id!==id)return;
   callState.status=row.status;
   if(row.status==='ended'||row.status==='rejected'||row.status==='expired')finishCall(false);
  });
  sessionChannel=ch;
  await subscribeReady(ch);
  // Re-read after subscribing to close the race where the caller hangs up
  // between the accept RPC and the Realtime subscription becoming active.
  var current=await sb.from('call_sessions').select('status').eq('id',id).maybeSingle();
  if(current.error)throw current.error;
  if(callState&&callState.id===id&&current.data&&['ended','rejected','expired'].indexOf(current.data.status)>=0){
   callState.status=current.data.status;await finishCall(false);
  }
 }
 async function acceptIncoming(){
  var row=incoming;if(!row||!me)return;
  stopRingtone();unlockCallAudio();
  var r=await sb.rpc('update_my_call_session_status',{p_id:row.id,p_status:'accepted'});var accepted=Array.isArray(r.data)?r.data[0]:r.data;
  if(r.error||!accepted||accepted.status!=='accepted'||new Date(accepted.expires_at).getTime()<=Date.now()){
   alert('Impossible d’accepter : cet appel n’est plus en attente ou a expiré.');incoming=null;closeUI();return
  }
  clearCallNotification(row.id);callState={id:accepted.id,caller:false,caller_id:accepted.caller_id,callee_id:accepted.callee_id,mode:accepted.mode,room:accepted.room,status:accepted.status};
  incoming=null;try{await watchAcceptedCall(callState)}catch(error){console.warn('Synchronisation de l’appel indisponible',error);await finishCall(true);alert('La connexion temps réel est instable. L’appel a été fermé pour éviter une session bloquée.');return}if(callState&&callState.id===accepted.id)await joinJitsi(callState);
 }
 async function rejectIncoming(){stopRingtone();var row=incoming;if(row&&me){await sb.rpc('update_my_call_session_status',{p_id:row.id,p_status:'rejected'});clearCallNotification(row.id)}incoming=null;closeUI()}
 window.malAcceptCall=acceptIncoming;window.malRejectCall=rejectIncoming;
 async function hasPass(){
  var s=await sb.from('statuts').select('premium_until').eq('user_id',me.id).maybeSingle();
  if(s.error)throw s.error;
  if(s.data&&s.data.premium_until&&new Date(s.data.premium_until).getTime()>Date.now())return true;
  var r=await sb.from('paiements').select('id,entitlement_expires_at,reviewed_at,created_at').eq('user_id',me.id).eq('offre','Appels').eq('statut','valide').limit(20);
  if(r.error)throw r.error;var now=Date.now();return !!(r.data||[]).some(function(x){var until=x.entitlement_expires_at||((x.reviewed_at||x.created_at)?new Date(x.reviewed_at||x.created_at).getTime()+7*86400000:0);return until>now});
 }
 function subscribeReady(ch){return new Promise(function(resolve,reject){var done=false,t=setTimeout(function(){if(!done){done=true;reject(new Error('Le service temps réel ne répond pas.'))}},12000);ch.subscribe(function(status,error){if(done)return;if(status==='SUBSCRIBED'){done=true;clearTimeout(t);resolve()}else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){done=true;clearTimeout(t);reject(error||new Error('Connexion Realtime impossible'))}})})}
 async function startCall(mode){
  unlockCallAudio();
  if(!CALL_PROVIDER_ENABLED&&!(await refreshCallProviderStatus())){alert('Les appels audio et vidéo ne sont pas encore activés : le fournisseur JaaS sécurisé doit être configuré et vérifié.');return}
  if(!me||!open){alert('Ouvre une conversation avant d’appeler.');return}
  if(mode!=='audio'&&mode!=='video')mode='audio';
  if(!mutual){alert('Appel impossible : un match réciproque est nécessaire.');return}
  if(callBusy||callState){alert('Un appel est déjà en cours.');return}
  var target=open,targetProfile=prof(target)||{};
  callBusy=true;
  try{
   if(!(await hasPass())){alert('Accès aux appels non actif : Premium ou Pass Appels validé (1 USD / 7 jours) requis.');go('offres');return}
   if(!me||open!==target)throw new Error('La conversation a changé. Relance l’appel depuis la bonne conversation.');
   var id=crypto.randomUUID(),room='Malachite-'+id.replace(/-/g,'');
   var ch=sb.channel('malachite-call-session-'+id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'call_sessions',filter:'id=eq.'+id},function(ev){
    var row=ev&&ev.new;if(!row||!callState||callState.id!==id)return;callState.status=row.status;
    if(row.status==='accepted'&&callState.caller&&!jitsiApi)joinJitsi(callState);
    else if(row.status==='rejected'){alert('L’autre membre a refusé l’appel.');finishCall(false)}
    else if(row.status==='ended'||row.status==='expired'){finishCall(false);if(row.status==='expired')alert('Pas de réponse.')} 
   });
   await subscribeReady(ch);sessionChannel=ch;
   var ins=await sb.rpc('start_call_session',{p_id:id,p_callee_id:target,p_room:room,p_mode:mode,p_expires_at:new Date(Date.now()+90000).toISOString()});
   if(ins.error)throw ins.error;
   var created=Array.isArray(ins.data)?ins.data[0]:ins.data;
   if(!created||!created.id)throw new Error('La base n’a pas confirmé la création de l’appel.');
   callState={id:created.id,caller:true,caller_id:created.caller_id,callee_id:created.callee_id,mode:created.mode,room:created.room,status:created.status};
   sb.functions.invoke('malachite-call-push',{body:{action:'notify',session_id:created.id}})
    .then(function(push){if(push.error)console.warn('Notification push de l’appel non envoyée',push.error);else if(push.data&&push.data.failed)console.warn('Échec de livraison push',push.data.failed)})
    .catch(function(error){console.warn('Notification push de l’appel indisponible',error)});
   overlay(mode==='video'?'Appel vidéo en cours':'Appel audio en cours','<div class="mal-caller-avatar">'+esc(((prof(target)||{}).prenom||'M').slice(0,1).toUpperCase())+'</div><h2 class="mal-caller-name">'+esc((prof(target)||{}).prenom||'Ton match')+'</h2><p class="mal-call-subtitle">Appel sortant · En attente de réponse…</p>','<button class="hangup" onclick="malHangup()">Annuler l’appel</button>',false);startRingtone(false);
   callState.timeout=setTimeout(async function(){if(callState&&callState.id===id&&callState.status==='pending'){await sb.rpc('update_my_call_session_status',{p_id:id,p_status:'expired'});finishCall(false);alert('Aucune réponse. Réessaie plus tard.')}},90000);
  }catch(e){console.error('Appel Malachite',e);var em=e&&e.message?e.message:'erreur inconnue';if(em.indexOf('call_entitlement_required')>=0)em='Les appels nécessitent Premium actif ou un Pass Appels validé.';else if(em.indexOf('mutual_match_required')>=0)em='Appel impossible : ce membre ne figure pas comme match réciproque dans la base. Ouvre un match confirmé.';else if(em.indexOf('call_already_active')>=0)em='Un appel est déjà en cours pour toi ou ce membre. Termine-le avant de recommencer.';else if(em.indexOf('row-level security')>=0||em.indexOf('42501')>=0)em='La base a refusé la création de l’appel. Réessaie après reconnexion.';alert('Appel impossible : '+em);if(sessionChannel){sb.removeChannel(sessionChannel);sessionChannel=null}callState=null}
  finally{callBusy=false}
 }
 async function loadJitsi(){
  if(window.JitsiMeetExternalAPI)return;
  await new Promise(function(resolve,reject){var s=document.querySelector('script[data-mal-jitsi]');if(s){s.addEventListener('load',resolve,{once:true});s.addEventListener('error',function(){reject(new Error('Jitsi ne se charge pas.'))},{once:true});setTimeout(function(){window.JitsiMeetExternalAPI?resolve():reject(new Error('Délai Jitsi dépassé.'))},15000);return}
   s=document.createElement('script');s.src='https://8x8.vc/external_api.js';s.async=true;s.dataset.malJitsi='1';s.onload=resolve;s.onerror=function(){reject(new Error('Impossible de charger Jitsi.'))};document.head.appendChild(s);
  });
 }
 async function joinJitsi(state){
  if(!state||!callState||callState.id!==state.id||joiningCallId===state.id||jitsiApi)return;
  joiningCallId=state.id;callMicProblem='';callCameraProblem='';
  try{
   var tokenResult=await sb.functions.invoke('malachite-jaas-token',{body:{action:'token',session_id:state.id}});
   if(tokenResult.error||!tokenResult.data||typeof tokenResult.data.jwt!=='string'||tokenResult.data.domain!=='8x8.vc'||typeof tokenResult.data.roomName!=='string')throw tokenResult.error||new Error('Jeton JaaS invalide ou absent');
   await loadJitsi();
   if(!callState||callState.id!==state.id)return;
   var p=prof(state.caller?state.callee_id:state.caller_id)||{},name=(mine&&mine.prenom)||'Membre Malachite';
   var callTitle=(state.mode==='video'?'Appel vidéo':'Appel audio')+' avec '+(p.prenom||'ton match');
   var callBody='<div class="mal-call-person"><b class="mal-caller-name">'+esc(p.prenom||'Ton match')+'</b><div class="mal-call-subtitle">Malachite · Appel sécurisé</div><div class="mal-call-statusline"><span id="malCallStatus">Connexion à l’appel…</span><small id="malCallTimer"></small></div></div>';
   var callControls=state.mode==='video'?'<button type="button" class="mal-wa-control mal-wa-flip" id="malFlipBtn" onclick="malFlipCamera()" aria-label="Changer de caméra" title="Changer de caméra"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3h5v5M21 3l-6 6M8 21H3v-5M3 21l6-6M4.5 9a7.5 7.5 0 0 1 12-3M19.5 15a7.5 7.5 0 0 1-12 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="mal-wa-control mal-control-toggle" id="malCameraBtn" onclick="malToggleCamera()" aria-pressed="false" aria-label="Désactiver la caméra" title="Caméra"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h8A2.5 2.5 0 0 1 16 7.5v9a2.5 2.5 0 0 1-2.5 2h-8A2.5 2.5 0 0 1 3 16.5zM16 10l5-3v10l-5-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button><button type="button" class="mal-wa-control mal-control-toggle" id="malMicBtn" onclick="malToggleMic()" aria-pressed="false" aria-label="Couper le micro" title="Microphone"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><button type="button" class="mal-wa-control hangup" onclick="malHangup()" aria-label="Raccrocher" title="Raccrocher"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14.5c4.8-4 11.2-4 16 0l-2.1 4.1a1.5 1.5 0 0 1-1.8.7l-2.3-1a1.5 1.5 0 0 1-.9-1.4v-1.2a12 12 0 0 0-3.8 0v1.2a1.5 1.5 0 0 1-.9 1.4l-2.3 1a1.5 1.5 0 0 1-1.8-.7z" fill="currentColor"/></svg></button><label class="mal-audio-route" id="malAudioRoute" style="display:none">🔊 <select id="malAudioOutput" onchange="malSetAudioOutput(this.value)"><option value="">Sortie auto</option></select></label>':'<button type="button" class="mal-wa-control mal-control-toggle" id="malMicBtn" onclick="malToggleMic()" aria-pressed="false" aria-label="Couper le micro" title="Microphone"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><button type="button" class="mal-wa-control hangup" onclick="malHangup()" aria-label="Raccrocher" title="Raccrocher"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14.5c4.8-4 11.2-4 16 0l-2.1 4.1a1.5 1.5 0 0 1-1.8.7l-2.3-1a1.5 1.5 0 0 1-.9-1.4v-1.2a12 12 0 0 0-3.8 0v1.2a1.5 1.5 0 0 1-.9 1.4l-2.3 1a1.5 1.5 0 0 1-1.8-.7z" fill="currentColor"/></svg></button>';
   overlay(callTitle,callBody,callControls,true);
   var callOverlay=document.getElementById('malCallOverlay');if(callOverlay){callOverlay.classList.add(state.mode==='video'?'mal-video-mode':'mal-audio-mode');if(state.mode==='video'){var callHeader=callOverlay.querySelector('header');if(callHeader)callHeader.innerHTML='<span class="mal-wa-topline"><span aria-hidden="true">🔒</span> Appel privé · Malachite</span>'}}var mount=document.getElementById('malJitsiMount');
   if(!mount)throw new Error('Interface de l’appel introuvable.');
   jitsiApi=new JitsiMeetExternalAPI(tokenResult.data.domain,{
    roomName:tokenResult.data.roomName,jwt:tokenResult.data.jwt,parentNode:mount,width:'100%',height:'100%',userInfo:{displayName:name},
    configOverwrite:{prejoinConfig:{enabled:true,showAudioTest:true,showHangUp:true},enableWelcomePage:false,startWithAudioMuted:false,startWithVideoMuted:state.mode!=='video',startSilent:false,enableNoAudioDetection:true,enableNoisyMicDetection:true,disableDeepLinking:true,hideConferenceTimer:true,p2p:{enabled:false},toolbarButtons:[]}
   });
   var callFrame=typeof jitsiApi.getIFrame==='function'?jitsiApi.getIFrame():null;
   if(callFrame){callFrame.setAttribute('allow','camera *; microphone *; autoplay *; speaker-selection *; fullscreen *; display-capture *; clipboard-write *');callFrame.setAttribute('allowfullscreen','true');callFrame.setAttribute('playsinline','true');callFrame.style.width='100%';callFrame.style.height='100%'}
   callStartedAt=0;
   clearInterval(callClockTimer);callClockTimer=null;
   jitsiApi.addListener('videoConferenceJoined',function(){
    stopRingtone();
    // JaaS disableInitialGUM defers capture until the first unmute.
    // Start muted, then request microphone access from inside the JaaS iframe.
    try{Promise.all([jitsiApi.isAudioMuted(),jitsiApi.isVideoMuted(),jitsiApi.isAudioAvailable(),jitsiApi.isVideoAvailable()]).then(function(states){if(!jitsiApi)return;var node=document.getElementById('malCallStatus');if(node){if(states[2]===false)node.textContent='Micro indisponible : utilise l’aperçu JaaS avant de rejoindre et autorise le microphone.';else if(state.mode==='video'&&states[3]===false)node.textContent='Caméra indisponible : autorise la caméra dans l’aperçu JaaS.';else if(states[0]||state.mode==='video'&&states[1])node.textContent='Active ton micro'+(state.mode==='video'?' et ta caméra':'')+' dans les commandes de l’appel.';else node.textContent='Appel connecté';}}).catch(function(error){console.warn('Vérification des périphériques média impossible',error)})}catch(error){console.warn('Vérification des périphériques média impossible',error)}
    callStartedAt=Date.now();clearInterval(callClockTimer);
    callClockTimer=setInterval(function(){var node=document.getElementById('malCallTimer');if(node&&callStartedAt){var n=Math.floor((Date.now()-callStartedAt)/1000);node.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}},1000);
    var node=document.getElementById('malCallStatus');if(node)node.textContent='Appel connecté';loadAudioOutputDevices();updateCallAudioStatus();
    if(jitsiApi&&typeof jitsiApi.getConnectionStats==='function')jitsiApi.getConnectionStats().then(function(stats){var a=stats&&stats.bitrate&&stats.bitrate.audio;console.info('Malachite audio transport',a?{upload:a.upload,download:a.download}: 'indisponible')}).catch(function(){});
   });
   jitsiApi.addListener('deviceListChanged',loadAudioOutputDevices);
   jitsiApi.addListener('participantJoined',updateCallAudioStatus);
   jitsiApi.addListener('participantLeft',updateCallAudioStatus);
   jitsiApi.addListener('audioAvailabilityChanged',function(event){callMicProblem=event&&event.available===false?'Microphone indisponible : vérifie les autorisations et l’entrée audio.':'';updateCallAudioStatus()});
   jitsiApi.addListener('devicePermissionsChanged',function(event){var permissions=event&&event.permissions||{},audio=permissions.audio,video=permissions.video;if(audio&&audio.state==='denied'){callMicProblem='Micro bloqué ('+(audio.reason||'permission refusée')+') : autorise le microphone dans JaaS.';console.warn('JaaS microphone permission denied',audio)}else if(audio&&audio.state==='granted')callMicProblem='';if(state.mode==='video'&&video&&video.state==='denied'){callCameraProblem='Caméra bloquée ('+(video.reason||'permission refusée')+') : autorise la caméra dans JaaS.';console.warn('JaaS camera permission denied',video)}else if(video&&video.state==='granted')callCameraProblem='';updateCallAudioStatus()});
   jitsiApi.addListener('micError',function(event){console.error('JaaS microphone error',event);callMicProblem='Microphone indisponible : vérifie l’autorisation, le périphérique et l’entrée audio sélectionnée.';updateCallAudioStatus()});
   jitsiApi.addListener('connectionQualityChanged',function(event){var node=document.getElementById('malCallStatus');if(node&&event&&event.connectionQuality==='poor')node.textContent='Connexion faible · vérifie ton réseau'});
   jitsiApi.addListener('audioMuteStatusChanged',function(){updateCallAudioStatus()});
   jitsiApi.addListener('videoMuteStatusChanged',function(){updateCallAudioStatus()});
   jitsiApi.addListener('readyToClose',function(){finishCall(true)});
   jitsiApi.addListener('videoConferenceLeft',function(){finishCall(true)});
  }catch(e){
   console.error('Connexion Jitsi Malachite',e);
   alert('Connexion à l’appel impossible : '+(e&&e.message?e.message:'service indisponible')+'. Vérifie ta connexion puis réessaie.');
   await finishCall(true);
  }finally{if(joiningCallId===state.id)joiningCallId=null}
 }
 async function updateCallAudioStatus(){if(!jitsiApi)return;try{var values=await Promise.all([jitsiApi.isAudioMuted(),jitsiApi.isAudioAvailable(),jitsiApi.getRoomsInfo(),jitsiApi.isVideoMuted(),jitsiApi.isVideoAvailable()]);var node=document.getElementById('malCallStatus'),micBtn=document.getElementById('malMicBtn'),camBtn=document.getElementById('malCameraBtn');var muted=values[0],available=values[1],rooms=values[2]&&values[2].rooms||[],cameraMuted=values[3],cameraAvailable=values[4],participants=[];if(micBtn){var micOn=available!==false&&!muted;micBtn.classList.toggle('is-on',micOn);micBtn.classList.toggle('is-muted',!micOn);micBtn.setAttribute('aria-pressed',String(micOn));micBtn.setAttribute('aria-label',micOn?'Couper le micro':'Activer le micro')}if(camBtn){var camOn=cameraAvailable!==false&&!cameraMuted;camBtn.classList.toggle('is-on',camOn);camBtn.classList.toggle('is-muted',!camOn);camBtn.setAttribute('aria-pressed',String(camOn));camBtn.setAttribute('aria-label',camOn?'Désactiver la caméra':'Activer la caméra')}if(!node)return;rooms.forEach(function(room){(room.participants||[]).forEach(function(person){participants.push(person)})});if(available!==false)callMicProblem='';if(cameraAvailable!==false)callCameraProblem='';if(available===false||callMicProblem)node.textContent=callMicProblem||'Microphone indisponible · autorise le micro dans l’aperçu JaaS';else if(callState&&callState.mode==='video'&&(cameraAvailable===false||callCameraProblem))node.textContent=callCameraProblem||'Caméra indisponible · autorise la caméra dans l’aperçu JaaS';else if(muted)node.textContent='Micro coupé · appuie sur le bouton Micro';else{var remote=participants.filter(function(person){return person.role!=='moderator'});var others=remote.filter(function(person){return person.userContext&&person.userContext.id!==me.id});if(others.length&&others.every(function(person){return person.audioMuted===true}))node.textContent='Ton correspondant a coupé son micro';else if(others.length)node.textContent='Micro prêt · '+(others[0].displayName||'correspondant')+' connecté';else node.textContent='Micro prêt · en attente du correspondant'}}catch(error){console.warn('Diagnostic audio Malachite',error)}}
 window.malToggleMic=function(){if(!jitsiApi)return;callMicProblem='';try{jitsiApi.executeCommand('toggleAudio')}catch(e){callMicProblem='Impossible d’activer le micro depuis cette interface.'}setTimeout(updateCallAudioStatus,500);setTimeout(updateCallAudioStatus,1400)};
 window.malToggleCamera=function(){if(!jitsiApi)return;callCameraProblem='';try{jitsiApi.executeCommand('toggleVideo')}catch(e){callCameraProblem='Impossible d’activer la caméra depuis cette interface.'}setTimeout(updateCallAudioStatus,500);setTimeout(updateCallAudioStatus,1400)};
  window.malFlipCamera=function(){if(!jitsiApi||!callState||callState.mode!=='video')return;try{jitsiApi.executeCommand('toggleCamera')}catch(e){console.warn('Changement de caméra indisponible',e);var node=document.getElementById('malCallStatus');if(node)node.textContent='Changement de caméra indisponible sur ce navigateur.'}};
 async function loadAudioOutputDevices(){
  if(!jitsiApi||typeof jitsiApi.getAvailableDevices!=='function')return;
  try{
   var devices=await jitsiApi.getAvailableDevices();
   audioOutputDevices=devices&&Array.isArray(devices.audioOutput)?devices.audioOutput:[];
   var select=document.getElementById('malAudioOutput');if(!select)return;
   var current=select.value;
   select.innerHTML='<option value="">Haut-parleur par défaut</option>'+audioOutputDevices.map(function(d){return '<option value="'+esc(d.deviceId)+'">'+esc(d.label||'Sortie audio')+'</option>'}).join('');
   if(current&&audioOutputDevices.some(function(d){return d.deviceId===current}))select.value=current;
   else if(audioOutputDevices.length===1&&audioOutputDevices[0].deviceId!=='default')select.value=audioOutputDevices[0].deviceId;
   select.disabled=audioOutputDevices.length===0;var route=document.getElementById('malAudioRoute');if(route)route.style.display=audioOutputDevices.length>1?'flex':'none';
  }catch(e){console.warn('Liste des sorties audio indisponible',e)}
 }
 window.malSetAudioOutput=async function(deviceId){
  if(!jitsiApi||!deviceId)return;
  var device=audioOutputDevices.find(function(d){return d.deviceId===deviceId});
  if(!device)return;
  try{await jitsiApi.setAudioOutputDevice(device.label||'',device.deviceId)}
  catch(e){alert('Ce navigateur ne permet pas de changer la sortie audio. Utilise le réglage haut-parleur de ton téléphone.')}
 };
 async function finishCall(updateServer){
  var s=callState;if(!s){stopRingtone();clearInterval(callClockTimer);callClockTimer=null;return}
  if(s.finishing)return;
  s.finishing=true;
  stopRingtone();if(s.timeout)clearTimeout(s.timeout);
  clearInterval(callClockTimer);callClockTimer=null;callStartedAt=0;joiningCallId=null;audioOutputDevices=[];callMicProblem='';callCameraProblem='';
  if(sessionChannel){var ch=sessionChannel;sessionChannel=null;try{sb.removeChannel(ch)}catch(e){}}
  var api=jitsiApi;jitsiApi=null;if(api){try{api.dispose()}catch(e){}}
  closeUI();callState=null;callBusy=false;
  if(updateServer&&me&&s.status!=='ended'&&s.status!=='rejected'&&s.status!=='expired'){
   try{var ended=await sb.rpc('update_my_call_session_status',{p_id:s.id,p_status:'ended'});if(ended&&ended.error)console.warn('Fin d’appel non confirmée côté serveur',ended.error)}catch(error){console.warn('Échec de synchronisation de la fin d’appel',error)}
  }
 }
 window.malHangup=function(){stopRingtone();finishCall(true)};
 window.call=function(mode){return startCall(mode||'audio')};
 if(typeof call==='function')call=function(mode){return startCall(mode||'audio')};

 var oldMatch=window.matchBox;
 if(typeof oldMatch==='function')window.matchBox=function(){
  var html=oldMatch.apply(this,arguments);
  if(!me||!open||blockedCurrent)return html;
  // malachite-chat-ui.js already renders the disabled controls before a
  // reciprocal match. Do not append a second disabled pair here.
  if(html.indexOf('mal-call-entry')>=0)return html;
  var ready=!!mutual;
  return html+'<div class="mrow mal-call-entry"><span>📞 Appels audio et vidéo</span>'+(ready?'':'<small class="mal-call-hint">Disponibles après un match réciproque.</small>')+'<button type="button" class="mal-call-audio" '+(ready?'':'disabled')+' onclick="window.call(\'audio\')">🎙️ Audio</button><button type="button" class="mal-call-video" '+(ready?'':'disabled')+' onclick="window.call(\'video\')">📹 Vidéo</button><button type="button" class="mal-call-push" onclick="window.malEnableCallPush&&window.malEnableCallPush()">🔔 Activer alertes</button></div>';
 };
 if(me&&open&&tab==='chat'&&typeof draw==='function')draw(true);
 var oldThread=window.thread;
 if(typeof oldThread==='function')window.thread=function(){return oldThread.apply(this,arguments)};
 var oldSub=window.sub;
 if(typeof oldSub==='function')window.sub=function(){oldSub();startInbox()};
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
  var callsCard=CALL_PROVIDER_ENABLED?'<div class="plan"><h3>📞 Appels audio + vidéo</h3><p>Service activé avec accès sécurisé. Les appels sont inclus dans Premium ou accessibles avec le Pass Appels à 1 USD pour 7 jours.</p></div>':'<div class="plan"><h3>📞 Appels audio + vidéo</h3><p>Activation temporairement indisponible. Le Pass Appels ne peut pas être acheté tant que le fournisseur sécurisé n’est pas confirmé actif.</p></div>';
  var paymentPanel=window.MAL_PAYMENTS_ENABLED===true
   ? '<h2>💳 Payer et soumettre le code de transaction</h2><div class="box list"><p>1. Choisis l’offre et le moyen de paiement configuré. 2. Envoie exactement le montant affiché au numéro destinataire ci-dessous. 3. Copie la référence de transaction reçue de ton opérateur. 4. Soumets cette référence. L’accès est activé seulement après vérification manuelle par l’administrateur.</p>'+(NUM?'<div class="card"><b>Numéro Airtel Money destinataire</b><div style="font-size:20px;font-weight:800;letter-spacing:1px">'+esc(NUM)+'</div></div>':'<p class="note">Numéro Airtel Money non configuré.</p>')+(ORANGE?'<div class="card"><b>Numéro Orange Money destinataire</b><div style="font-size:20px;font-weight:800;letter-spacing:1px">'+esc(ORANGE)+'</div></div>':'<p class="note">Numéro Orange Money non configuré.</p>')+'<label>Offre<select id="of"><option value="Premium">Premium — 2 USD / 30 jours (appels dès activation sécurisée)</option>'+(CALL_PROVIDER_ENABLED?'<option value="Appels">Pass Appels — 1 USD / 7 jours</option>':'')+'<option value="Boost">Boost — 0,50 USD / 24 heures</option></select></label><label>Moyen de paiement<select id="malOperator"><option value="airtel">Airtel Money</option><option value="orange">Orange Money</option></select></label><label>Code de transaction<input id="cd" maxlength="100" autocomplete="off" placeholder="Référence exacte reçue après transfert"></label><p class="note">Ne communique jamais ton PIN ni ton code OTP.</p><label>Justificatif de paiement (JPEG, PNG ou WebP · 5 Mo maximum)<input id="malReceipt" type="file" accept="image/jpeg,image/png,image/webp"></label><button class="b1" id="malSubmitPayment" onclick="pay()">Soumettre le paiement avec justificatif</button><div class="note" id="pm" aria-live="polite"></div></div><section id="malPaymentHistory"><h3>Suivi de mes demandes</h3><p class="note">Chargement…</p></section>'
   : '<h2>💳 Paiements</h2><div class="box"><p><b>Paiements temporairement désactivés.</b> Ne transfère aucun argent. Les numéros de réception et les modalités seront confirmés avant l’ouverture.</p></div>';
  return '<h2>⭐ Nos offres</h2><div class="list"><div class="plan"><h3>Gratuit <span>0 $</span></h3><p>Profil, découverte, likes, messages illimités dans les conversations existantes, jusqu’à 15 nouvelles conversations initiées par jour et 1 rendez-vous par semaine.</p></div><div class="plan" style="border:2px solid var(--pink)"><h3>👑 Premium <span>2 $ / 30 jours</span></h3><p>Tout le confort Premium pendant 30 jours : appels audio et vidéo inclus dès activation sécurisée, nouvelles conversations sans quota, rendez-vous illimités et accès aux coordonnées de tes matchs sans payer le déblocage contact séparément. À l’expiration, les avantages Premium s’arrêtent automatiquement ; renouvelle pour les retrouver.</p></div>'+callsCard+'<div class="plan"><h3>🔥 Boost <span>0,50 $ / 24 h</span></h3><p>Ton profil passe en priorité en haut de Découvrir pendant 24 heures pour augmenter sa visibilité. Le Boost n’ajoute pas de fonctionnalités de messagerie ou d’appel.</p></div></div>'+paymentPanel;
 };
 async function loadMyPayments(){
  var node=document.getElementById('malPaymentHistory');if(!node||!me)return;
  var r=await sb.from('paiements').select('id,offre,statut,created_at,reviewed_at,admin_reason,operateur').eq('user_id',me.id).order('created_at',{ascending:false}).limit(10);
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
    var premiumCheck=await sb.from('statuts').select('premium_until').eq('user_id',me.id).maybeSingle();
    if(premiumCheck.error)throw premiumCheck.error;
    if(premiumCheck.data&&premiumCheck.data.premium_until&&new Date(premiumCheck.data.premium_until).getTime()>Date.now())throw new Error('Les appels audio et vidéo sont déjà inclus dans ton abonnement Premium actif. Tu ne dois pas payer le pass à 1 $.');
   }
   var network=operator?operator.value:'airtel';
   var duplicate=await sb.from('paiements').select('id,offre,statut,user_id,operateur').eq('code',code).eq('operateur',network).maybeSingle();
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
  var reason=null;if(!ok){reason=prompt('Indique la raison précise du refus (obligatoire, 500 caractères maximum) :');if(reason===null)return;reason=reason.trim();if(!reason||reason.length>500){alert('La raison du refus est obligatoire.');return}}
  var r=await sb.rpc('traiter_paiement',{pid:id,accepter:ok,raison:reason});
  if(r.error){alert('Traitement impossible : '+r.error.message);return}
  alert(ok?'Paiement validé. L’avantage correspondant est activé.':'Paiement refusé. Le membre recevra le motif.');
  if(typeof loadAdm==='function')await loadAdm();
 };
 var adminPaymentChannel=null,adminPaymentUserId=null,adminPaymentPendingFor=null,userNotificationChannel=null,seenNotificationIds=Object.create(null);
 function stopPaymentRealtime(){
  if(adminPaymentChannel){try{sb.removeChannel(adminPaymentChannel)}catch(e){}}
  adminPaymentChannel=null;adminPaymentUserId=null;adminPaymentPendingFor=null;
 }
 function showUserNotification(row){
  if(!row||!row.id||seenNotificationIds[row.id])return;
  seenNotificationIds[row.id]=true;
  if(typeof window.malAnnounceUserNotification==='function')window.malAnnounceUserNotification(row);
  else notify(row.title||'Notification Malachite',row.body||'Tu as une nouvelle notification.','offres',String(row.id));
 }
 async function startUserNotifications(){
  if(!me)return;
  try{
   await sb.rpc('check_my_entitlement_expirations');
   if(typeof window.malRefreshNotificationState==='function')await window.malRefreshNotificationState();
  }catch(e){console.warn('Notifications Malachite',e)}
  if(!userNotificationChannel){
   userNotificationChannel=sb.channel('mal-user-notifications-'+me.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'user_notifications',filter:'user_id=eq.'+me.id},function(ev){showUserNotification(ev&&ev.new)}).subscribe(function(status){if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED')userNotificationChannel=null});
  }
 }
 async function startPaymentRealtime(){
  if(!me)return;
  var uid=me.id;
  if(adminPaymentChannel&&adminPaymentUserId===uid)return;
  if(adminPaymentChannel&&adminPaymentUserId!==uid)stopPaymentRealtime();
  if(adminPaymentPendingFor===uid)return;
  adminPaymentPendingFor=uid;
  try{
   var access=await sb.rpc('malachite_ai_manager_is_admin');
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
 if(typeof originalSub==='function')window.sub=function(){originalSub();startInbox();startPaymentRealtime();startUserNotifications();refreshCallProviderStatus()};
 var originalGo=window.go;
 if(typeof originalGo==='function')window.go=function(t){originalGo(t);if(t==='offres')setTimeout(loadMyPayments,0)};


 var callCenterBusy=false,callCenterRows=[],callCenterTimerStarted=false;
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
  return '<section class="mal-call-center"><div class="mal-call-center-head"><div><small>MALACHITE · COMMUNICATION</small><h2>Appels</h2><p>Retrouve tes appels et reprends une session encore active.</p></div><button onclick="malRefreshCallCenter()">↻ Actualiser</button></div><div id="malCallCenterBody"><div class="mal-call-center-empty">Chargement de tes appels…</div></div></section>';
 };
 window.malRefreshCallCenter=function(){return loadCallCenter()};
 async function loadCallCenter(){
  if(!me||tab!=='calls'||callCenterBusy)return;
  callCenterBusy=true;var uid=me.id;
  try{
   var r=await sb.from('call_sessions').select('id,caller_id,callee_id,mode,status,created_at,expires_at,ended_at').or('caller_id.eq.'+uid+',callee_id.eq.'+uid).order('created_at',{ascending:false}).limit(50);
   if(r.error)throw r.error;if(!me||me.id!==uid||tab!=='calls')return;
   callCenterRows=r.data||[];
   var active=callCenterRows.filter(function(x){return x.status==='pending'||x.status==='accepted'}),historyRows=callCenterRows.filter(function(x){return ['ended','rejected','expired'].indexOf(x.status)>=0}).slice(0,30);
   function card(row,isActive){
    var name=callCenterName(row),out=row.caller_id===uid,expired=Date.parse(row.expires_at)<=Date.now(),buttons='',kind=out?'Appel envoyé':'Appel reçu',mode=row.mode==='video'?'Vidéo':'Audio';
    if(isActive){
     if(row.status==='pending'&&!out&&!expired)buttons+='<button class="mal-call-center-primary" onclick="malCallCenterAnswer(\''+esc(row.id)+'\')">Répondre</button><button onclick="malCallCenterReject(\''+esc(row.id)+'\')">Refuser</button>';
     if(row.status==='accepted'&&!expired)buttons+='<button class="mal-call-center-primary" onclick="malCallCenterResume(\''+esc(row.id)+'\')">Reprendre l’appel</button>';
     buttons+='<button class="mal-call-center-danger" onclick="malCallCenterEnd(\''+esc(row.id)+'\')">'+(row.status==='accepted'?'Terminer':'Annuler')+'</button>';
    }
    return '<article class="mal-call-center-row"><div class="mal-call-center-avatar">'+esc((name||'M').slice(0,1).toUpperCase())+'</div><div class="mal-call-center-details"><b>'+esc(name)+'</b><span>'+kind+' · '+mode+' · '+callCenterDate(row.created_at)+'</span><small class="'+(isActive?'mal-call-center-live':'')+'">'+callCenterLabel(row)+'</small>'+(buttons?'<div class="mal-call-center-actions">'+buttons+'</div>':'')+'</div></article>';
   }
   var node=document.getElementById('malCallCenterBody');if(!node)return;
   node.innerHTML='<section class="mal-call-center-section"><h3>En cours <span>'+active.length+'</span></h3>'+(active.length?active.map(function(x){return card(x,true)}).join(''):'<div class="mal-call-center-empty">Aucun appel actif. Si un appel bloque encore la création, actualise cette liste pour le retrouver.</div>')+'</section><section class="mal-call-center-section"><h3>Historique récent <span>'+historyRows.length+'</span></h3>'+(historyRows.length?historyRows.map(function(x){return card(x,false)}).join(''):'<div class="mal-call-center-empty">Tes appels reçus et envoyés apparaîtront ici après leur fin.</div>')+'</section>';
  }catch(e){console.warn('Historique des appels Malachite',e);var node=document.getElementById('malCallCenterBody');if(node)node.innerHTML='<div class="mal-call-center-empty">Impossible de charger les appels. Vérifie ta connexion puis actualise.<small>'+esc(e&&e.message||'Erreur réseau')+'</small></div>'}
  finally{callCenterBusy=false}
 }
 async function callCenterGet(id){if(!me||!id)throw new Error('Session utilisateur absente.');var r=await sb.from('call_sessions').select('id,caller_id,callee_id,mode,status,room,created_at,expires_at,ended_at').eq('id',id).maybeSingle();if(r.error)throw r.error;if(!r.data)throw new Error('Cet appel n’est plus accessible.');return r.data}
 window.malCallCenterAnswer=async function(id){try{if(!(await refreshCallProviderStatus()))throw new Error('Le fournisseur d’appels est temporairement indisponible.');var row=await callCenterGet(id);if(row.callee_id!==me.id||row.status!=='pending')throw new Error('Cet appel n’est plus en attente.');incoming=row;await acceptIncoming()}catch(e){alert('Impossible de répondre : '+(e.message||'erreur réseau'));loadCallCenter()}};
 window.malCallCenterReject=async function(id){try{var row=await callCenterGet(id);if(row.callee_id!==me.id||row.status!=='pending')throw new Error('Cet appel n’est plus en attente.');var r=await sb.rpc('update_my_call_session_status',{p_id:id,p_status:'rejected'});if(r.error)throw r.error;if(incoming&&incoming.id===id)incoming=null;clearCallNotification(id);closeUI();loadCallCenter()}catch(e){alert('Impossible de refuser : '+(e.message||'erreur réseau'))}};
 window.malCallCenterResume=async function(id){
  if(callState||callBusy){alert('Un autre appel est déjà ouvert. Termine-le avant de reprendre celui-ci.');return}
  try{if(!(await refreshCallProviderStatus()))throw new Error('Le fournisseur d’appels est temporairement indisponible.');var row=await callCenterGet(id);if(row.status!=='accepted'||Date.parse(row.expires_at)<=Date.now())throw new Error('Cette session a expiré. Termine-la puis relance un appel depuis la conversation.');callBusy=true;callState={id:row.id,caller:row.caller_id===me.id,caller_id:row.caller_id,callee_id:row.callee_id,mode:row.mode,room:row.room,status:row.status};await watchAcceptedCall(callState);if(callState&&callState.id===id)await joinJitsi(callState)}
  catch(e){console.error('Reprise d’appel Malachite',e);if(callState&&callState.id===id)await finishCall(true);alert('Impossible de reprendre : '+(e.message||'erreur réseau'))}
  finally{callBusy=false}
 };
 window.malCallCenterEnd=async function(id){
  if(!confirm('Terminer cet appel et libérer la session ?'))return;
  try{if(callState&&callState.id===id)await finishCall(true);else{var row=await callCenterGet(id);if(['pending','accepted'].indexOf(row.status)<0){loadCallCenter();return}var r=await sb.rpc('update_my_call_session_status',{p_id:id,p_status:'ended'});if(r.error)throw r.error;if(incoming&&incoming.id===id)incoming=null;clearCallNotification(id);if(document.getElementById('malCallOverlay'))closeUI()}await loadCallCenter()}
  catch(e){alert('Impossible de fermer cet appel côté serveur : '+(e.message||'erreur réseau')+'. Réessaie après reconnexion.')}
 };
 window.addEventListener('visibilitychange',function(){if(!document.hidden&&tab==='calls'&&me)loadCallCenter()});
 var callCenterStyle=document.createElement('style');
 callCenterStyle.textContent='.mal-call-center{max-width:760px;margin:0 auto;padding:clamp(12px,3vw,24px);color:var(--text,#30222a)}.mal-call-center-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px;border:1px solid #f3d6e2;border-radius:22px;background:linear-gradient(135deg,#fff8fb,#fff 70%);box-shadow:0 8px 26px #8d36500c}.mal-call-center-head small{color:#a13c68;font-weight:800;letter-spacing:.12em;font-size:10px}.mal-call-center-head h2{margin:5px 0;font-size:28px;color:#7d2348}.mal-call-center-head p{margin:0;color:#886a78;font-size:13px}.mal-call-center-head>button{border:1px solid #edc7d8;border-radius:999px;padding:10px 13px;background:#fff;color:#8e2852;font-weight:800;white-space:nowrap}.mal-call-center-section{margin-top:20px}.mal-call-center-section h3{display:flex;align-items:center;gap:8px;font-size:16px;margin:0 0 10px}.mal-call-center-section h3 span{font-size:12px;border-radius:999px;background:#fce8f1;color:#9b315e;padding:3px 8px}.mal-call-center-row{display:flex;align-items:flex-start;gap:12px;padding:13px 12px;margin:8px 0;border:1px solid #f1e2e9;border-radius:17px;background:#fff}.mal-call-center-avatar{width:42px;height:42px;flex:none;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#f9d7e5,#ed9dbb);color:#7d2348;font-weight:900}.mal-call-center-details{min-width:0;flex:1;display:flex;flex-direction:column;gap:4px}.mal-call-center-details>b{font-size:15px}.mal-call-center-details>span,.mal-call-center-details>small{font-size:12px;color:#8a7180}.mal-call-center-details .mal-call-center-live{color:#a32f60;font-weight:800}.mal-call-center-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:7px}.mal-call-center-actions button{border:1px solid #efd5e1;border-radius:999px;padding:7px 11px;background:#fff;color:#7f3655;font-size:12px;font-weight:800}.mal-call-center-actions .mal-call-center-primary{background:#d81b60;border-color:#d81b60;color:#fff}.mal-call-center-actions .mal-call-center-danger{background:#fff1f5;border-color:#f3c4d5;color:#b42353}.mal-call-center-empty{padding:15px;border:1px dashed #edcedb;border-radius:15px;color:#927484;font-size:13px;background:#fffafd}.mal-call-center-empty small{display:block;margin-top:6px;overflow-wrap:anywhere}@media(max-width:420px){.mal-call-center-head{align-items:flex-start;padding:14px}.mal-call-center-head h2{font-size:24px}.mal-call-center-head>button{padding:9px;font-size:12px}.mal-call-center-row{gap:9px;padding:11px 9px}}';
 document.head.appendChild(callCenterStyle);

 var style=document.createElement('style');style.textContent='.mal-call-entry{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:3px 0}.mal-call-entry>span{font-weight:700;margin-right:auto}.mal-call-hint{width:100%;font-size:12px;color:#7a5566}.mal-call-entry button:disabled{opacity:.45;cursor:not-allowed}.mal-call-entry button{border:0;border-radius:999px;padding:7px 10px;font-size:12px;font-weight:800}.mal-call-audio{background:#e6195e!important;color:#fff!important}.mal-call-video{background:#ffe3ee!important;color:#7a1b43!important}.mal-call-head{border:0!important;border-radius:50%!important;width:38px;height:38px;padding:0!important;background:#fce9f0!important;color:#9b315e!important;font-size:18px!important;flex:none}.mal-call-overlay{position:fixed;inset:0;z-index:100000;background:#0c1218e8;display:flex;align-items:center;justify-content:center;padding:12px}.mal-call-card{width:min(100%,720px);background:#fff;border-radius:20px;overflow:hidden;color:#25313a}.mal-call-card header{display:flex;justify-content:space-between;padding:14px 16px;background:#075e54;color:#fff}.mal-call-body{text-align:center;padding:12px}.mal-call-live{font-size:13px;font-weight:700}.mal-call-controls{display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap;padding:8px}.mal-call-controls button{border:0;border-radius:999px;padding:10px 14px;background:#edf3f4;color:#203338;font-weight:700}.mal-call-controls small{display:block;width:100%;font-weight:400;color:#667}.mal-audio-route{display:flex;align-items:center;gap:6px;font-size:12px;color:#344;max-width:100%}.mal-audio-route select{max-width:150px;border:1px solid #d4e0e2;border-radius:10px;padding:8px;background:#fff;color:#203338}.mal-call-actions{display:flex;justify-content:center;gap:10px;padding:12px}.mal-call-actions button{border:0;border-radius:12px;padding:12px 18px;font-weight:700}.mal-call-actions .accept{background:#087e55;color:white}.mal-call-actions .reject,.mal-call-actions .hangup{background:#c62828;color:white}#malJitsiMount{width:100%;height:min(68vh,620px);min-height:340px;background:#101820}@media(max-width:520px){.mal-call-overlay{padding:0}.mal-call-card{width:100%;height:100%;border-radius:0;display:flex;flex-direction:column}.mal-call-body{padding:10px 8px}.mal-call-live{flex:none}#malJitsiMount{flex:1;height:auto;min-height:0}.mal-call-actions{flex:none}}';document.head.appendChild(style);
 sb.auth.onAuthStateChange(function(event,session){
  var next=session&&session.user?session.user:null;
  if(callInboxUserId&&(!next||next.id!==callInboxUserId))stopCallInbox();
  if(adminPaymentUserId&&(!next||next.id!==adminPaymentUserId))stopPaymentRealtime();
  if(!next&&callState)finishCall(true);
  if(next&&callInboxUserId!==next.id)startInbox();
  if(next)startPaymentRealtime();
 });
 window.addEventListener('online',function(){if(me){refreshCallProviderStatus();startPaymentRealtime()}});
 document.addEventListener('visibilitychange',function(){if(!document.hidden&&me){refreshCallProviderStatus();startPaymentRealtime()}});
 if(me){refreshCallProviderStatus();startPaymentRealtime()};
})();

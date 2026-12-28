(function(){
 'use strict';
 var accountRevision=0,groupRecordedAudio=null,groupRecorder=null,groupRecordStream=null,groupCallApi=null,groupCallOverlay=null,groupCallSessionId=null,groupCallClosing=false,groupCallStarting=false;
 var state={uid:null,groups:[],pending:[],active:null,channel:null,listChannel:null,loading:false,loaded:false,callSession:null};
 function client(){return window.sb}
 function user(){return window.me||null}
 function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function root(){return document.getElementById('malGroupsMount')}
 function status(node,msg){if(node)node.textContent=msg||''}
 function bounded(request,ms,label){var timer;return Promise.race([Promise.resolve(request),new Promise(function(_,reject){timer=window.setTimeout(function(){reject(new Error(label||'La requête a expiré.'))},ms||12000)})]).finally(function(){if(timer)window.clearTimeout(timer)})}
 function stopGroupRecordingTracks(){if(groupRecorder&&groupRecorder.state!=='inactive'){try{groupRecorder.stop()}catch(_){}}if(groupRecordStream){groupRecordStream.getTracks().forEach(function(t){t.stop()});groupRecordStream=null}groupRecorder=null}
 function cleanThreadChannel(){stopGroupRecordingTracks();groupRecordedAudio=null;if(groupCallApi||groupCallOverlay||groupCallSessionId)closeGroupCall(true);else if(groupCallStarting)groupCallStarting=false;if(state.channel&&client())client().removeChannel(state.channel);state.channel=null}
 function cleanChannel(){cleanThreadChannel();if(state.listChannel&&client())client().removeChannel(state.listChannel);state.listChannel=null}
 window.malIsGroupCallActive=function(){return groupCallStarting||!!groupCallApi||!!groupCallSessionId};
 window.malGroupsCleanup=function(){accountRevision++;cleanChannel();state={uid:null,groups:[],pending:[],active:null,channel:null,listChannel:null,loading:false,loaded:false};var el=root();if(el){el.innerHTML='';delete el.dataset.ready}};
 function markup(){return '<section class="mal-groups"><header><div><small>ESPACE COLLECTIF</small><h2>Groupes</h2><p>Retrouve tes groupes et les invitations reçues.</p></div><button type="button" data-group-create>＋ Créer</button></header><div class="mal-group-invites" data-group-invites></div><div class="mal-group-list" data-group-list><p class="mal-group-muted">Chargement des groupes…</p></div><div class="mal-group-thread" data-group-thread hidden></div><div class="mal-group-dialog" data-group-dialog hidden><form data-group-create-form><header><b>Créer un groupe</b><button type="button" data-group-close aria-label="Fermer">×</button></header><label>Nom du groupe<input name="name" maxlength="60" minlength="2" required placeholder="Ex. Les amis du quartier"></label><label>Inviter des membres<input name="members" required placeholder="noms d’utilisateur séparés par des virgules"></label><small>Les invitations restent en attente jusqu’à leur acceptation.</small><footer><button type="button" data-group-close>Annuler</button><button type="submit">Créer le groupe</button></footer></form></div><div class="mal-group-status" role="status" aria-live="polite"></div></section>'}
 async function mount(force){
  var el=root(),u=user();if(!el||!u||!client())return;
  if(state.uid!==u.id){accountRevision++;cleanChannel();state={uid:u.id,groups:[],pending:[],active:null,channel:null,listChannel:null,loading:false,loaded:false}}
  if(!el.dataset.ready){el.innerHTML=markup();el.dataset.ready='1';el.querySelector('[data-group-create]').addEventListener('click',createDialog);el.querySelectorAll('[data-group-close]').forEach(b=>b.addEventListener('click',()=>{el.querySelector('[data-group-dialog]').hidden=true}));el.querySelector('[data-group-create-form]').addEventListener('submit',submitCreate)}
  var revision=accountRevision;
  if(state.loading){await new Promise(function(resolve){var start=Date.now();(function wait(){if(!state.loading||Date.now()-start>5000)return resolve();setTimeout(wait,50)})()});if(force&&!state.loading)return mount(true);return}if(state.loaded&&!force)return;state.loading=true;
  try{
   var m=await bounded(client().from('chat_group_members').select('group_id,status,role,invited_at').eq('user_id',u.id).in('status',['active','pending']).limit(100),10000,'Chargement des groupes');
   if(revision!==accountRevision||!user()||user().id!==u.id)return;
   if(m.error)throw m.error;
   var ids=(m.data||[]).map(x=>x.group_id);state.pending=(m.data||[]).filter(x=>x.status==='pending');
   var g=ids.length?await bounded(client().from('chat_groups').select('id,name,description,owner_id,updated_at,archived_at').in('id',ids).is('archived_at',null).order('updated_at',{ascending:false}),10000,'Chargement des groupes'):{data:[],error:null};
   if(revision!==accountRevision||!user()||user().id!==u.id)return;
   if(g.error)throw g.error;
   state.groups=g.data||[];state.loaded=true;renderList();
  }catch(e){if(revision===accountRevision&&user()&&user().id===u.id)status(el.querySelector('.mal-group-status'),'Les groupes sont momentanément indisponibles. Vérifie ta connexion et réessaie.')}
  finally{if(revision===accountRevision)state.loading=false}
  if(!state.listChannel&&state.uid===u.id){state.listChannel=client().channel('mal-groups-list-'+u.id).on('postgres_changes',{event:'*',schema:'public',table:'chat_group_members',filter:'user_id=eq.'+u.id},function(){if(!state.loading)mount(true)}).subscribe()}
 }
 function renderList(){
  var el=root();if(!el)return;
  var inv=el.querySelector('[data-group-invites]'),list=el.querySelector('[data-group-list]');
  inv.innerHTML=state.pending.map(function(m){var g=state.groups.find(x=>x.id===m.group_id);return '<article class="mal-group-invite"><div><b>'+esc(g?g.name:'Invitation à un groupe')+'</b><small>Tu peux accepter ou refuser cette invitation.</small></div><button data-accept="'+esc(m.group_id)+'">Accepter</button><button data-decline="'+esc(m.group_id)+'">Refuser</button></article>'}).join('');
  inv.querySelectorAll('[data-accept],[data-decline]').forEach(function(b){b.addEventListener('click',async function(){var accept=b.hasAttribute('data-accept'),id=b.getAttribute(accept?'data-accept':'data-decline');b.disabled=true;var r=await client().rpc('respond_chat_group_invitation',{p_group_id:id,p_accept:accept});if(r.error){status(el.querySelector('.mal-group-status'),'Cette invitation n’a pas pu être traitée.');b.disabled=false;return}await mount(true)})});
  var active=state.groups.filter(g=>!state.pending.some(m=>m.group_id===g.id));
  list.innerHTML=active.length?active.map(g=>'<button class="mal-group-row" type="button" data-open-group="'+esc(g.id)+'"><span class="mal-group-avatar">✦</span><span><b>'+esc(g.name)+'</b><small>'+esc(g.description||'Conversation de groupe')+'</small></span><i>›</i></button>').join(''):'<div class="mal-group-empty"><b>Pas encore de groupe</b><p>Crée un groupe pour réunir tes amis autour d’une conversation.</p></div>';
  list.querySelectorAll('[data-open-group]').forEach(b=>b.addEventListener('click',()=>openGroup(b.dataset.openGroup)));
 }
 async function createDialog(){
  var el=root(),dialog=el&&el.querySelector('[data-group-dialog]');if(!dialog)return;
  dialog.hidden=false;var input=dialog.querySelector('[name=name]');if(input)input.focus();
 }
 async function submitCreate(ev){
  ev.preventDefault();var el=root(),form=ev.currentTarget,name=form.elements.name.value.trim(),members=form.elements.members.value;
  var usernames=Array.from(new Set(members.split(',').map(x=>x.trim().replace(/^@/, '').toLowerCase()).filter(Boolean)));
  if(name.length<2||name.length>60||!usernames.length){status(el.querySelector('.mal-group-status'),'Indique un nom et au moins un nom d’utilisateur.');return}
  var submit=form.querySelector('button[type=submit]');submit.disabled=true;status(el.querySelector('.mal-group-status'),'Recherche des membres…');
  try{
   var q=await bounded(client().from('profiles').select('id,username').in('username',usernames).limit(49),10000,'Recherche des membres');
   if(q.error)throw q.error;
   var found=q.data||[],missing=usernames.filter(n=>!found.some(p=>String(p.username||'').toLowerCase()===n));
   if(missing.length){status(el.querySelector('.mal-group-status'),'Utilisateur introuvable : '+missing.join(', '));return}
   var r=await bounded(client().rpc('create_chat_group',{p_name:name,p_description:'',p_member_ids:found.map(x=>x.id)}),15000,'Création du groupe');
   if(r.error)throw r.error;
   form.reset();el.querySelector('[data-group-dialog]').hidden=true;
   status(el.querySelector('.mal-group-status'),'Groupe créé. Les invitations ont été envoyées.');await mount(true);
  }catch(e){status(el.querySelector('.mal-group-status'),'Création impossible. Vérifie les noms et réessaie.')}
  finally{submit.disabled=false}
 }
 async function openGroup(id){
  var el=root();if(!el)return;cleanThreadChannel();state.active=id;
  var g=state.groups.find(x=>x.id===id);if(!g)return;
  var thread=el.querySelector('[data-group-thread]');thread.hidden=false;
  thread.innerHTML='<header><button type="button" data-group-back>←</button><div><b>'+esc(g.name)+'</b><small>Conversation de groupe</small></div><div class="mal-group-call-actions"><button type="button" data-group-call-audio>☎ Audio</button><button type="button" data-group-call-video>▣ Vidéo</button><button type="button" data-group-call-join hidden>Rejoindre l’appel</button></div><button type="button" data-group-leave>Quitter</button></header><div class="mal-group-messages" data-group-messages><p>Chargement des messages…</p></div><form data-group-send><textarea name="body" maxlength="4000" rows="2" placeholder="Écrire un message…" aria-label="Message du groupe"></textarea><label class="mal-group-attach" title="Ajouter une photo, vidéo ou un audio">＋<input type="file" name="media" accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"></label><button type="button" class="mal-group-record" data-group-record>🎙️ Audio</button><button type="button" class="mal-group-record-stop" data-group-record-stop hidden>Terminer</button><button type="submit">Envoyer</button></form>';
  thread.querySelector('[data-group-back]').addEventListener('click',()=>{cleanThreadChannel();state.active=null;thread.hidden=true;mount(true)});
  thread.querySelector('[data-group-leave]').addEventListener('click',async()=>{if(!confirm('Quitter ce groupe ?'))return;if(groupCallApi||groupCallOverlay)await closeGroupCall(true);var r=await client().rpc('leave_chat_group',{p_group_id:id});if(r.error){status(el.querySelector('.mal-group-status'),'Impossible de quitter ce groupe.');return}thread.hidden=true;state.active=null;await mount(true)});
  thread.querySelector('[data-group-send]').addEventListener('submit',sendMessage);
  thread.querySelector('[data-group-call-audio]').addEventListener('click',()=>startGroupCall('audio'));
  thread.querySelector('[data-group-call-video]').addEventListener('click',()=>startGroupCall('video'));
  thread.querySelector('[data-group-call-join]').addEventListener('click',()=>state.callSession&&joinGroupCall(state.callSession.id));
  thread.querySelector('[data-group-record]').addEventListener('click',startGroupRecording);
  thread.querySelector('[data-group-record-stop]').addEventListener('click',stopGroupRecording);
  await loadMessages(id);
  if(state.active!==id||!user()||user().id!==state.uid)return;
  state.channel=client().channel('mal-group-'+id).on('postgres_changes',{event:'INSERT',schema:'public',table:'chat_group_messages',filter:'group_id=eq.'+id},()=>loadMessages(id)).on('postgres_changes',{event:'*',schema:'public',table:'chat_group_call_sessions',filter:'group_id=eq.'+id},()=>refreshGroupCall(id)).on('postgres_changes',{event:'*',schema:'public',table:'chat_group_call_participants',filter:'group_id=eq.'+id},()=>refreshGroupCall(id)).subscribe();
  await refreshGroupCall(id);
 }
 async function refreshGroupCall(groupId){
  var el=root(),thread=el&&el.querySelector('[data-group-thread]');
  if(!thread||state.active!==groupId||!user())return;
  var result=await client().from('chat_group_call_sessions').select('id,group_id,creator_id,mode,status,expires_at').eq('group_id',groupId).eq('status','active').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(1).maybeSingle();
  if(state.active!==groupId||!user()||user().id!==state.uid)return;
  state.callSession=result.error?null:(result.data||null);
  var audio=thread.querySelector('[data-group-call-audio]'),video=thread.querySelector('[data-group-call-video]'),join=thread.querySelector('[data-group-call-join]');
  var active=!!state.callSession;
  if(audio)audio.hidden=active;
  if(video)video.hidden=active;
  if(join){join.hidden=!active;join.textContent=active?'Rejoindre l’appel '+(state.callSession.mode==='video'?'vidéo':'audio'):'Rejoindre l’appel';}
 }
 async function startGroupCall(mode){
  var uid=user()&&user().id,groupId=state.active,el=root();
  if(!uid||!groupId||!['audio','video'].includes(mode))return;
  var audio=el&&el.querySelector('[data-group-call-audio]'),video=el&&el.querySelector('[data-group-call-video]');
  if(audio)audio.disabled=true;if(video)video.disabled=true;
  if(groupCallStarting||groupCallApi)return;groupCallStarting=true;
  try{
   if(window.malIsDirectCallActive&&window.malIsDirectCallActive())throw new Error('Termine d’abord ton appel individuel.');
   var result=await client().rpc('start_chat_group_call',{p_group_id:groupId,p_mode:mode});
   if(result.error)throw result.error;
   var sessionId=typeof result.data==='string'?result.data:(result.data&&result.data.id);
   if(!sessionId)throw new Error('La session de groupe n’a pas été créée.');
   groupCallSessionId=sessionId;
   if(!user()||user().id!==uid||state.active!==groupId){groupCallStarting=false;try{await client().rpc('leave_chat_group_call',{p_session_id:sessionId})}catch(_){}return}
   groupCallStarting=false;await joinGroupCall(sessionId);
  }catch(error){
   if(user()&&user().id===uid){var message=String(error&&error.message||'');status(el&&el.querySelector('.mal-group-status'),message.includes('group_call_already_active')?'Un appel est déjà en cours dans ce groupe.':message.includes('secure_call_provider')?'Le service d’appel sécurisé est momentanément indisponible.':message.includes('call_entitlement_required')?'Premium actif ou un Pass Appels validé est nécessaire pour lancer un appel de groupe.':message.includes('direct')?'Termine d’abord ton appel individuel.':'Impossible de démarrer l’appel de groupe. Réessaie.');}
  }finally{
   groupCallStarting=false;if(audio)audio.disabled=false;if(video)video.disabled=false;
   if(state.active===groupId)refreshGroupCall(groupId);
  }
 }
 async function joinGroupCall(sessionId){
  var uid=user()&&user().id,groupId=state.active,el=root();
  if(!uid||!groupId||groupCallApi||groupCallStarting)return;
  groupCallStarting=true;groupCallSessionId=sessionId;var api=null,overlay=null;
  try{
   if(window.malIsDirectCallActive&&window.malIsDirectCallActive())throw new Error('Termine d’abord ton appel individuel.');
   if(typeof window.malLoadJaasSdkForGroup!=='function')throw new Error('Le service d’appel n’est pas prêt.');
   var appId=await window.malLoadJaasSdkForGroup();
   if(!user()||user().id!==uid||state.active!==groupId){groupCallStarting=false;return}
   var joined=await client().rpc('join_chat_group_call',{p_session_id:sessionId});
   if(joined.error)throw joined.error;
   var token=await client().functions.invoke('malachite-jaas-group-token',{body:{group_call_session_id:sessionId}});
   if(!user()||user().id!==uid||state.active!==groupId){groupCallStarting=false;return}
   if(token.error||!token.data||typeof token.data.jwt!=='string'||token.data.domain!=='8x8.vc'||typeof token.data.roomName!=='string'||!token.data.roomName.startsWith(appId+'/'))throw token.error||new Error('Jeton d’appel de groupe invalide.');
   var session=state.callSession;
   if(!session||session.id!==sessionId){
    var lookup=await client().from('chat_group_call_sessions').select('id,creator_id,mode,room,status').eq('id',sessionId).maybeSingle();
    if(lookup.error||!lookup.data)throw new Error('Session de groupe introuvable.');
    session=lookup.data;
   }
   overlay=document.createElement('section');overlay.className='mal-group-call-overlay';
   overlay.innerHTML='<div class="mal-group-call-card"><header><span>Malachite · Appel de groupe</span><button type="button" data-group-call-close aria-label="Quitter l’appel">×</button></header><div class="mal-group-call-stage" data-group-call-stage></div><div class="mal-group-call-status" data-group-call-status>Connexion à la salle sécurisée…</div><footer><button type="button" data-group-call-mic>Micro</button><button type="button" data-group-call-camera '+(session.mode==='video'?'':'hidden')+'>Caméra</button><button type="button" class="hangup" data-group-call-hangup>Raccrocher</button></footer></div>';
   document.body.appendChild(overlay);groupCallOverlay=overlay;groupCallSessionId=sessionId;groupCallClosing=false;
   var mount=overlay.querySelector('[data-group-call-stage]');
   api=new window.JitsiMeetExternalAPI(token.data.domain,{roomName:token.data.roomName,jwt:token.data.jwt,parentNode:mount,width:'100%',height:'100%',userInfo:{displayName:(user()&&user().prenom)||'Membre Malachite'},configOverwrite:{prejoinConfig:{enabled:false,showAudioTest:false},enableWelcomePage:false,disableDeepLinking:true,disableInviteFunctions:true,startAudioOnly:session.mode==='audio',startWithAudioMuted:false,startWithVideoMuted:session.mode==='audio',p2p:{enabled:false},toolbarButtons:[]},interfaceConfigOverwrite:{TOOLBAR_BUTTONS:[],SHOW_JITSI_WATERMARK:false,SHOW_BRAND_WATERMARK:false,SHOW_POWERED_BY:false,DEFAULT_BACKGROUND:'#100d12'}});
   groupCallApi=api;groupCallStarting=false;
   var frame=typeof api.getIFrame==='function'?api.getIFrame():null;
   if(frame){frame.setAttribute('allow','camera *; microphone *; autoplay *; speaker-selection *; fullscreen *');frame.setAttribute('allowfullscreen','true');frame.setAttribute('playsinline','true')}
   function current(){return groupCallApi===api&&groupCallSessionId===sessionId&&user()&&user().id===uid&&!groupCallClosing}
   api.addListener('videoConferenceJoined',function(){if(!current())return;var node=overlay.querySelector('[data-group-call-status]');if(node)node.textContent='Appel connecté · '+(api.getNumberOfParticipants?api.getNumberOfParticipants()+' participant(s)':'participants en ligne')});
   api.addListener('participantJoined',function(){if(!current())return;var node=overlay.querySelector('[data-group-call-status]');if(node&&api.getNumberOfParticipants)node.textContent='Appel connecté · '+api.getNumberOfParticipants()+' participant(s)'});
   api.addListener('participantLeft',function(){if(!current())return;var node=overlay.querySelector('[data-group-call-status]');if(node&&api.getNumberOfParticipants)node.textContent='Participant parti · '+api.getNumberOfParticipants()+' participant(s)'});
   api.addListener('readyToClose',function(){if(current())closeGroupCall(true)});
   api.addListener('videoConferenceLeft',function(){if(current())closeGroupCall(true)});
   overlay.querySelector('[data-group-call-close]').addEventListener('click',function(){closeGroupCall(true)});
   overlay.querySelector('[data-group-call-hangup]').addEventListener('click',function(){closeGroupCall(true)});
   overlay.querySelector('[data-group-call-mic]').addEventListener('click',function(){if(current())api.executeCommand('toggleAudio')});
   overlay.querySelector('[data-group-call-camera]').addEventListener('click',function(){if(current())api.executeCommand('toggleVideo')});
  }catch(error){
   if(api){try{api.dispose()}catch(_){}}
   if(overlay&&overlay.parentNode)overlay.parentNode.removeChild(overlay);
   groupCallStarting=false;if(groupCallApi===api)groupCallApi=null;if(groupCallOverlay===overlay)groupCallOverlay=null;groupCallSessionId=null;
   if(user()&&user().id===uid)status(el&&el.querySelector('.mal-group-status'),String(error&&error.message||'').includes('direct')?'Termine d’abord ton appel individuel.':'Impossible de rejoindre cet appel. Vérifie ta connexion et réessaie.');
   try{await client().rpc('leave_chat_group_call',{p_session_id:sessionId})}catch(_){}
  }
 }
 async function closeGroupCall(notifyServer){
  if(groupCallClosing)return;groupCallClosing=true;
  var api=groupCallApi,overlay=groupCallOverlay,sessionId=groupCallSessionId,uid=user()&&user().id;
  groupCallApi=null;groupCallOverlay=null;groupCallSessionId=null;groupCallStarting=false;
  if(api){try{api.dispose()}catch(_){}}
  if(overlay&&overlay.parentNode)overlay.parentNode.removeChild(overlay);
  if(notifyServer&&sessionId&&client()&&uid){
   try{await client().rpc('leave_chat_group_call',{p_session_id:sessionId})}catch(_){}
  }
  groupCallClosing=false;
  if(state.active)refreshGroupCall(state.active);
 }
 async function startGroupRecording(){
  var el=root(),thread=el&&el.querySelector('[data-group-thread]'),start=thread&&thread.querySelector('[data-group-record]'),stop=thread&&thread.querySelector('[data-group-record-stop]');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||typeof MediaRecorder==='undefined'){status(el&&el.querySelector('.mal-group-status'),'L’enregistrement audio n’est pas pris en charge par ce navigateur.');return}
  if(!window.isSecureContext){status(el&&el.querySelector('.mal-group-status'),'Autorise le microphone depuis une connexion HTTPS sécurisée.');return}
  try{
   groupRecordedAudio=null;groupRecordStream=await navigator.mediaDevices.getUserMedia({audio:true});
   var mime=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(function(t){return MediaRecorder.isTypeSupported(t)});
   groupRecorder=new MediaRecorder(groupRecordStream,mime?{mimeType:mime}:undefined);
   var chunks=[];groupRecorder.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};
   groupRecorder.onstop=function(){var type=groupRecorder&&groupRecorder.mimeType||'audio/webm';groupRecordedAudio=chunks.length?new Blob(chunks,{type:type}):null;if(groupRecordStream){groupRecordStream.getTracks().forEach(function(t){t.stop()});groupRecordStream=null}if(start)start.hidden=false;if(stop)stop.hidden=true;status(el&&el.querySelector('.mal-group-status'),groupRecordedAudio?'Message vocal prêt à être envoyé.':'Aucun audio enregistré.')};
   groupRecorder.start(250);if(start)start.hidden=true;if(stop)stop.hidden=false;status(el&&el.querySelector('.mal-group-status'),'Enregistrement en cours… Appuie sur Terminer quand tu as fini.');
  }catch(e){stopGroupRecordingTracks();status(el&&el.querySelector('.mal-group-status'),'Microphone indisponible : vérifie son autorisation puis réessaie.')}
 }
 function stopGroupRecording(){if(groupRecorder&&groupRecorder.state!=='inactive')groupRecorder.stop()}
 async function loadMessages(id,forceBottom){
  var el=root(),box=el&&el.querySelector('[data-group-messages]'),u=user();if(!box||state.active!==id||!u)return;
  var requestUid=u.id;
  var r=await bounded(client().from('chat_group_messages').select('id,group_id,sender_id,body,media_path,media_type,created_at').eq('group_id',id).order('id',{ascending:false}).limit(60),12000,'Chargement des messages du groupe');
  if(state.active!==id||!user()||user().id!==requestUid||!box.isConnected)return;
  if(r.error){box.textContent='Messages indisponibles pour le moment.';return}
  var rows=(r.data||[]).reverse(),senderIds=Array.from(new Set(rows.map(m=>m.sender_id)));
  var profiles=senderIds.length?await bounded(client().from('profiles').select('id,prenom,username').in('id',senderIds).limit(60),10000,'Chargement des profils du groupe'):{data:[],error:null};
  if(state.active!==id||!user()||user().id!==requestUid||!box.isConnected)return;
  var names={};(profiles.data||[]).forEach(p=>names[p.id]=p.prenom||p.username||'Membre');
  var mediaRows=rows.filter(m=>m.media_path).slice(-15);
  await Promise.all(mediaRows.map(async function(m){try{var signed=await bounded(client().storage.from('group-chat-media').createSignedUrl(m.media_path,1800),10000,'Ouverture du média du groupe');if(!signed.error&&signed.data)m.signed_url=signed.data.signedUrl}catch(_){}}));
  if(state.active!==id||!user()||user().id!==requestUid||!box.isConnected)return;
  var shouldStickToBottom=!!forceBottom||!box.dataset.loaded||(box.scrollHeight-box.scrollTop-box.clientHeight<80);
  box.innerHTML=rows.length?rows.map(m=>{
   var media='';
   if(m.signed_url&&m.media_type==='image')media='<img class="mal-group-media-image" src="'+esc(m.signed_url)+'" alt="Photo partagée dans le groupe" loading="lazy">';
   else if(m.signed_url&&m.media_type==='video')media='<video class="mal-group-media-video" src="'+esc(m.signed_url)+'" controls playsinline preload="metadata"></video>';
   else if(m.signed_url&&m.media_type==='audio')media='<audio class="mal-group-media-audio" src="'+esc(m.signed_url)+'" controls preload="none"></audio>';
   else if(m.signed_url&&m.media_type==='document')media='<a class="mal-group-media-document" href="'+esc(m.signed_url)+'" target="_blank" rel="noopener">Ouvrir le document ↗</a>';
   else if(m.media_path)media='<small>Pièce jointe momentanément indisponible.</small>';
   return '<article class="mal-group-message'+(m.sender_id===u.id?' mine':'')+'"><small>'+esc(m.sender_id===u.id?'Toi':names[m.sender_id]||'Membre')+' · '+esc(new Date(m.created_at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}))+'</small>'+(m.body?'<p>'+esc(m.body)+'</p>':'')+media+'</article>';
  }).join(''):'<p class="mal-group-muted">Le groupe est prêt. Envoie le premier message.</p>';
  box.dataset.loaded='1';
  if(shouldStickToBottom)box.scrollTop=box.scrollHeight;
  if(rows.length)client().rpc('mark_chat_group_messages_read',{p_group_id:id,p_through_message_id:rows[rows.length-1].id}).then(()=>{});
 }
 async function sendMessage(ev){
  ev.preventDefault();var form=ev.currentTarget,id=state.active,u=user();if(!id||!u)return;
  var body=form.elements.body.value.trim(),file=form.elements.media.files[0]||groupRecordedAudio,path=null,type=null,send=form.querySelector('button[type=submit]');
  if(!body&&!file)return;send.disabled=true;
  try{
   if(file){
    if(file.size>20*1024*1024)throw new Error('size');
    type=file.type.startsWith('image/')?'image':file.type.startsWith('video/')?'video':file.type.startsWith('audio/')?'audio':'document';
    var ext=((file.name&&file.name.split('.').pop())||(type==='audio'?'webm':'bin')).replace(/[^a-z0-9]/gi,'').slice(0,8)||'bin';
    path=id+'/'+u.id+'/'+(window.crypto&&window.crypto.randomUUID?window.crypto.randomUUID():(Date.now().toString(36)+Math.random().toString(36).slice(2)))+'.'+ext;
    var up=await client().storage.from('group-chat-media').upload(path,file,{contentType:file.type,upsert:false});if(up.error)throw up.error;
   }
   var r=await bounded(client().rpc('send_chat_group_message',{p_group_id:id,p_body:body,p_media_path:path,p_media_type:type}),15000,'Envoi du message de groupe');if(r.error)throw r.error;
   form.reset();groupRecordedAudio=null;await loadMessages(id,true);
  }catch(e){if(path){try{await client().storage.from('group-chat-media').remove([path])}catch(_){}}var el=root();if(el)status(el.querySelector('.mal-group-status'),e.message==='size'?'Fichier trop volumineux (20 Mo maximum).':'Envoi impossible. Vérifie ta connexion et réessaie.')}
  finally{send.disabled=false}
 }
 window.malGroupsMount=mount;
 window.malGroupsOpenGroupById=async function(id){await mount(true);var pending=state.pending.find(x=>String(x.group_id)===String(id));if(pending){var invite=root()&&Array.from(root().querySelectorAll('[data-accept]')).find(function(node){return String(node.getAttribute('data-accept'))===String(id)});if(invite){invite.scrollIntoView({behavior:'smooth',block:'center'});invite.focus();return true}return false}var group=state.groups.find(x=>String(x.id)===String(id));if(!group)return false;await openGroup(group.id);var panel=root()&&root().querySelector('[data-group-thread]');if(panel)panel.scrollIntoView({behavior:'smooth',block:'nearest'});return true};
})();
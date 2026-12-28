(function(){
 'use strict';
 var bridge=window.malSocialBridge,rootId='malSocialFeedMount',signedUrls=Object.create(null),loading=false,uidLoaded=null,feedChannel=null,feedTimer=null,refreshPending=false,realtimeUid=null;
 function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function client(){return bridge&&bridge.client?bridge.client():null}
 function user(){return bridge&&bridge.user?bridge.user():null}
 function bounded(request,ms,label){var timer;return Promise.race([Promise.resolve(request),new Promise(function(_,reject){timer=window.setTimeout(function(){reject(new Error(label||'La requête a expiré.'))},ms||12000)})]).finally(function(){if(timer)window.clearTimeout(timer)})}
 function optional(request,ms,label){return bounded(request,ms,label).then(function(result){if(result&&result.error){console.warn(label,result.error);return {data:[],error:null}}return result}).catch(function(error){console.warn(label,error);return {data:[],error:null}})}
 function id(){return window.crypto&&crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)})}
 function root(){return document.getElementById(rootId)}
 function fileExt(file){var m=(file.name||'').match(/\.([a-z0-9]{2,5})$/i);return m?m[1].toLowerCase():(file.type==='video/mp4'?'mp4':file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg')}
 async function signed(path){if(!path)return '';var cached=signedUrls[path];if(cached&&cached.until>Date.now())return cached.url;var r=await bounded(client().storage.from('community-media').createSignedUrl(path,3600),10000,'La signature du média a expiré.');if(r.error)throw r.error;signedUrls[path]={url:r.data.signedUrl,until:Date.now()+3300000};return r.data.signedUrl}
 function profileName(p){return p&&p.prenom?p.prenom:(p&&p.username?'@'+p.username:'Membre Malachite')}
 function mediaMarkup(post,url){if(!url)return '';if(post.media_type==='video')return '<div class="mal-social-media"><video controls playsinline preload="metadata" muted src="'+esc(url)+'" aria-label="Vidéo publiée sur Malachite"></video></div>';return '<div class="mal-social-media"><img loading="lazy" decoding="async" src="'+esc(url)+'" alt="Photo publiée sur Malachite"></div>'}
 async function load(){
  var el=root(),u=user(),c=client();if(!el||!u||!c)return;if(loading){refreshPending=true;return}
  loading=true;el.setAttribute('aria-busy','true');
  try{
   var res=await bounded(c.from('community_posts').select('id,author_id,body,media_type,media_path,visibility,created_at').or('visibility.eq.public,and(author_id.eq.'+u.id+',visibility.eq.private)').order('created_at',{ascending:false}).limit(20),12000,'Le chargement du fil a expiré.');
   if(res.error)throw res.error;
   var posts=res.data||[],linkedId=new URLSearchParams(location.search).get('community_post');
   if(linkedId&&!posts.some(function(p){return p.id===linkedId})){var linkedResult=await bounded(c.from('community_posts').select('id,author_id,body,media_type,media_path,visibility,created_at').eq('id',linkedId).maybeSingle(),8000,'Cette publication a mis trop de temps à répondre.');if(!linkedResult.error&&linkedResult.data)posts.push(linkedResult.data)}
   var ids=Array.from(new Set(posts.map(function(p){return p.author_id})));
   var profs={},reacts={},comments={},urls={};
   if(ids.length){
    var extras=await Promise.all([
     optional(c.from('profiles').select('id,prenom,username,photos,avatar,ville').in('id',ids),10000,'Profils indisponibles :'),
     optional(c.from('community_post_reactions').select('post_id,user_id,reaction').in('post_id',posts.map(function(p){return p.id})),10000,'Réactions indisponibles :'),
     optional(c.from('community_post_comments').select('post_id').in('post_id',posts.map(function(p){return p.id})),10000,'Commentaires indisponibles :')
    ]);
    if(extras[0].error)throw extras[0].error;
    (extras[0].data||[]).forEach(function(p){profs[p.id]=p});
    (extras[1].data||[]).forEach(function(x){(reacts[x.post_id]||(reacts[x.post_id]=[])).push(x)});
    (extras[2].data||[]).forEach(function(x){comments[x.post_id]=(comments[x.post_id]||0)+1});
   }
   await Promise.all(posts.map(async function(p){if(p.media_path)try{urls[p.id]=await signed(p.media_path)}catch(e){console.warn('Média social indisponible',e)}}));
   if(!root()||!user()||user().id!==u.id)return;
   render(posts,profs,reacts,comments,urls,u);
  }catch(e){console.warn('Fil social Malachite',e);var status=el.querySelector('.mal-social-status');if(status)status.textContent='Le fil ne peut pas être chargé pour le moment. Réessaie.'}
  finally{loading=false;if(root())root().removeAttribute('aria-busy');if(refreshPending){refreshPending=false;scheduleLoad()}}
 }
 function scheduleLoad(){if(feedTimer)window.clearTimeout(feedTimer);feedTimer=window.setTimeout(function(){feedTimer=null;if(loading){refreshPending=true;return}load()},350)}
 function stopRealtime(c){var current=c||client();if(feedChannel&&current&&typeof current.removeChannel==='function')current.removeChannel(feedChannel);feedChannel=null;realtimeUid=null;if(feedTimer)window.clearTimeout(feedTimer);feedTimer=null;refreshPending=false}
 function startRealtime(u,c){if(!u||!c||typeof c.channel!=='function')return;if(realtimeUid===u.id&&feedChannel)return;stopRealtime(c);realtimeUid=u.id;var channel=c.channel('mal-social-feed:'+u.id);['community_posts','community_post_reactions','community_post_comments'].forEach(function(table){channel.on('postgres_changes',{event:'*',schema:'public',table:table},function(){var active=user();if(active&&active.id===u.id)scheduleLoad()})});feedChannel=channel;channel.subscribe(function(status){if(status!=='SUBSCRIBED')console.warn('Synchronisation du fil social :',status)})}
 function render(posts,profs,reacts,comments,urls,u){
  var el=root();if(!el)return;
  var cards=posts.map(function(p){
   var author=profs[p.author_id]||{},mine=(reacts[p.id]||[]).some(function(x){return x.user_id===u.id}),count=(reacts[p.id]||[]).length,photo=author.photos&&author.photos[0],avatar=typeof photo==='string'&&/^https?:\/\//i.test(photo)?'<img src="'+esc(photo)+'" alt="" loading="lazy">':'<span>'+esc(profileName(author).slice(0,1).toUpperCase())+'</span>';
   var actions='';
   if(p.visibility==='public'){
    if(p.author_id!==u.id)actions+='<button type="button" data-social-like="'+esc(p.id)+'" aria-pressed="'+(mine?'true':'false')+'" class="'+(mine?'is-liked':'')+'">♡ <span>'+(count||'J’aime')+'</span></button><button type="button" data-social-comment="'+esc(p.id)+'">Commenter · '+(comments[p.id]||0)+'</button>';
    actions+='<button type="button" data-social-share="'+esc(p.id)+'">Partager</button><button type="button" data-social-group="'+esc(p.id)+'">Groupe</button><button type="button" data-social-story="'+esc(p.id)+'">Story</button>';
   }else actions='<span class="mal-social-private-label">Publication privée · visible par toi</span>';
   return '<article class="mal-social-card" data-post="'+esc(p.id)+'"><header class="mal-social-author"><span class="mal-social-avatar">'+avatar+'</span><span><b>'+esc(profileName(author))+'</b><small>'+esc(author.ville||'Communauté Malachite')+' · '+new Date(p.created_at).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})+'</small></span><span class="mal-social-tag">'+(p.visibility==='private'?'Privée':'Communauté')+'</span></header>'+(p.body?'<p class="mal-social-copy">'+esc(p.body)+'</p>':'')+mediaMarkup(p,urls[p.id])+'<footer class="mal-social-actions">'+actions+'</footer></article>';
  }).join('');
  el.innerHTML='<section class="mal-social-feed" aria-label="Fil social Malachite"><div class="mal-social-heading"><div><span class="ml-auth-kicker">MALACHITE · COMMUNAUTÉ</span><h2>Le fil des belles choses.</h2><p>Partage un moment, une idée ou une vidéo. À ton rythme.</p></div><button type="button" data-social-refresh aria-label="Actualiser le fil">↻</button></div><form class="mal-social-composer" data-social-form><label for="malSocialBody">Qu’as-tu envie de partager ?</label><textarea id="malSocialBody" name="body" maxlength="3000" rows="3" placeholder="Une pensée, un moment, une belle nouvelle…" ></textarea><div class="mal-social-compose-tools"><label class="mal-social-file">＋ Photo ou vidéo<input type="file" name="media" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"></label><select name="visibility" aria-label="Visibilité de la publication"><option value="public">Visible par la communauté</option><option value="private">Moi uniquement</option></select><button type="submit" class="b1">Publier</button></div><small class="mal-social-status" role="status" aria-live="polite">Photos et vidéos jusqu’à 50 Mo.</small></form><div class="mal-social-list">'+(cards||'<div class="mal-social-empty"><b>Le fil commence avec vous.</b><p>Partage une photo, une vidéo ou quelques mots pour lancer la conversation.</p></div>')+'</div></section>';
  el.querySelector('[data-social-refresh]').addEventListener('click',load);
  el.querySelector('[data-social-form]').addEventListener('submit',publish);
  el.querySelectorAll('[data-social-like]').forEach(function(b){b.addEventListener('click',function(){react(b.dataset.socialLike,b.getAttribute('aria-pressed')==='true')})});
  el.querySelectorAll('[data-social-comment]').forEach(function(b){b.addEventListener('click',function(){comment(b.dataset.socialComment)})});
  el.querySelectorAll('[data-social-share]').forEach(function(b){b.addEventListener('click',function(){share(b.dataset.socialShare)})});
  el.querySelectorAll('[data-social-group]').forEach(function(b){b.addEventListener('click',function(){shareToGroup(b.dataset.socialGroup)})});
  el.querySelectorAll('[data-social-story]').forEach(function(b){b.addEventListener('click',function(){shareToStory(b.dataset.socialStory)})});
  var linkedPost=new URLSearchParams(location.search).get('community_post');if(linkedPost){var linked=el.querySelector('[data-post="'+linkedPost+'"]');if(linked){linked.classList.add('is-deep-linked');window.setTimeout(function(){linked.scrollIntoView({behavior:'smooth',block:'center'})},180)}}
 }
 async function publish(event){
  event.preventDefault();var form=event.currentTarget,u=user(),c=client(),body=form.elements.body.value.trim(),file=form.elements.media.files[0],visibility=form.elements.visibility.value,status=form.querySelector('.mal-social-status'),button=form.querySelector('button[type=submit]');
  if(!u||(!body&&!file)){status.textContent='Ajoute un texte ou une photo/vidéo.';return}
  if(body.length>3000||file&&file.size>50*1024*1024){status.textContent='Texte trop long ou fichier supérieur à 50 Mo.';return}
  if(file&&!/^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime))$/.test(file.type)){status.textContent='Format non pris en charge.';return}
  button.disabled=true;status.textContent='Publication en cours…';
  var postId=id(),path=null,mediaType='none';
  try{
   if(file){var ext=fileExt(file);path=u.id+'/'+postId+'.'+ext;mediaType=file.type.indexOf('video/')===0?'video':'image';
    var up=await c.storage.from('community-media').upload(path,file,{contentType:file.type,cacheControl:'3600',upsert:false});if(up.error)throw up.error;
   }
   var ins=await c.from('community_posts').insert({id:postId,author_id:u.id,body:body,media_type:mediaType,media_path:path,visibility:visibility});
   if(ins.error)throw ins.error;
   form.reset();status.textContent='Publication partagée.';await load();
  }catch(e){if(path)await c.storage.from('community-media').remove([path]).catch(function(){});status.textContent='Publication impossible : '+(e.message||'réessaie.')}
  finally{button.disabled=false}
 }
 async function react(postId,already){var c=client(),u=user();if(!c||!u)return;var r=already?await bounded(c.from('community_post_reactions').delete().eq('post_id',postId).eq('user_id',u.id),10000,'La réaction a expiré.'):await bounded(c.from('community_post_reactions').insert({post_id:postId,user_id:u.id,reaction:'like'}),10000,'La réaction a expiré.');if(r.error){console.warn(r.error);return}await load()}
 async function comment(postId){var body=window.prompt('Ton commentaire :');if(body===null)return;body=body.trim();if(!body||body.length>1200)return;var r=await bounded(client().from('community_post_comments').insert({post_id:postId,author_id:user().id,body:body}),10000,'Le commentaire a expiré.');if(r.error){window.alert('Commentaire impossible : '+r.error.message);return}await load()}
 async function share(postId){var url=location.origin+location.pathname+'?community_post='+encodeURIComponent(postId);var text='Découvre cette publication sur Malachite';try{if(navigator.share)await navigator.share({title:'Malachite',text:text,url:url});else if(navigator.clipboard){await navigator.clipboard.writeText(url);var el=root(),s=el&&el.querySelector('.mal-social-status');if(s)s.textContent='Lien copié.'}}catch(e){if(e&&e.name!=='AbortError')console.warn(e)}}
 async function shareToGroup(postId){var u=user(),c=client();if(!u||!c)return;var q=await c.from('chat_group_members').select('group_id,chat_groups(name)').eq('user_id',u.id).eq('status','active');if(q.error){window.alert('Impossible de charger tes groupes.');return}var groups=q.data||[];if(!groups.length){window.alert('Tu ne fais encore partie d’aucun groupe.');return}var choice=window.prompt('Dans quel groupe partager cette publication ?\\n'+groups.map(function(g,i){return(i+1)+'. '+(g.chat_groups&&g.chat_groups.name||'Groupe')}).join('\\n')+'\\n\\nEntre le numéro du groupe.');if(choice===null)return;var index=Number(choice)-1;if(!Number.isInteger(index)||index<0||index>=groups.length)return window.alert('Choix invalide.');var card=root()&&root().querySelector('[data-post="'+postId+'"]'),copy=card&&card.querySelector('.mal-social-copy'),url=location.origin+location.pathname+'?community_post='+encodeURIComponent(postId),caption=copy?copy.textContent.slice(0,220):'Une publication de la communauté',body='📌 Publication Malachite\\n'+caption+'\\n'+url,post=await c.from('community_posts').select('author_id,media_type,media_path').eq('id',postId).maybeSingle(),path=null,type=null;try{if(!post.error&&post.data&&post.data.author_id===u.id&&post.data.media_path&&['image','video'].includes(post.data.media_type)){var meta=await c.storage.from('community-media').createSignedUrl(post.data.media_path,300);if(!meta.error&&meta.data){var response=await fetch(meta.data.signedUrl);if(response.ok){var blob=await response.blob();if(blob.size<=20*1024*1024){type=post.data.media_type;var ext=(post.data.media_path.split('.').pop()||'bin').replace(/[^a-z0-9]/gi,'').slice(0,8)||'bin';path=groups[index].group_id+'/'+u.id+'/'+id()+'.'+ext;var uploaded=await c.storage.from('group-chat-media').upload(path,blob,{contentType:blob.type|| (type==='video'?'video/mp4':'image/jpeg'),upsert:false});if(uploaded.error){path=null;type=null;console.warn('Copie du média vers le groupe impossible',uploaded.error)}}else body+='\\n(Média trop volumineux pour une pièce jointe de groupe ; ouvre le lien pour le voir.)'}}}}catch(copyError){path=null;type=null;console.warn('Partage média de groupe limité au lien',copyError)}var sent=await c.rpc('send_chat_group_message',{p_group_id:groups[index].group_id,p_body:body,p_media_path:path,p_media_type:type});if(sent.error){if(path)await c.storage.from('group-chat-media').remove([path]);window.alert('Partage dans le groupe impossible : '+sent.error.message);return}window.alert(path?'Publication et média partagés dans le groupe.':'Lien de publication partagé dans le groupe.')} 
 async function shareToStory(postId){var u=user(),c=client();if(!u||!c||!window.malStoriesOpenComposer)return;var card=root()&&root().querySelector('[data-post="'+postId+'"]'),copy=card&&card.querySelector('.mal-social-copy'),text=copy?copy.textContent:'';try{var r=await c.from('community_posts').select('author_id,media_type,media_path').eq('id',postId).maybeSingle();if(r.error)throw r.error;var file=null;if(r.data&&r.data.author_id===u.id&&r.data.media_path&&['image','video'].includes(r.data.media_type)){var signedResult=await c.storage.from('community-media').createSignedUrl(r.data.media_path,300);if(!signedResult.error&&signedResult.data){var response=await fetch(signedResult.data.signedUrl);if(response.ok){var blob=await response.blob(),mime=blob.type||'';if(blob.size<=(r.data.media_type==='video'?20:10)*1024*1024&&(['image/jpeg','image/png','image/webp'].includes(mime)||['video/mp4','video/webm'].includes(mime))){var ext=mime.split('/')[1]||'jpg';file=new File([blob],'malachite-story.'+ext,{type:mime})}}}}window.malStoriesOpenComposer(text,file);if(r.data&&r.data.author_id!==u.id&&r.data.media_path)window.alert('Le texte est repris dans ta Story. Pour respecter la publication d’origine, sélectionne toi-même une photo ou vidéo que tu possèdes.')}catch(e){console.warn('Préparation de la Story depuis le fil social',e);window.malStoriesOpenComposer(text);window.alert('Le texte est repris dans ta Story ; le média devra être choisi depuis ton téléphone.')}}
 function mount(){var el=root(),u=user(),c=client();if(!u){stopRealtime(c);uidLoaded=null;return}if(!el||!c)return;if(uidLoaded!==u.id){stopRealtime(c);uidLoaded=u.id}startRealtime(u,c);if(el.dataset.malSocialMountedUid===u.id)return;el.dataset.malSocialMounted='1';el.dataset.malSocialMountedUid=u.id;load()}
 function watch(){var u=user();if(u&&new URLSearchParams(location.search).has('community_post')&&!root()&&typeof window.go==='function')window.go('home');mount();var observer=new MutationObserver(function(){var current=user();if(!current){stopRealtime();uidLoaded=null;return}mount()});observer.observe(document.body,{childList:true,subtree:true});}
 var css=document.createElement('link');css.rel='stylesheet';css.href='./malachite-social.css?v=20261228-social-feed-v5';document.head.appendChild(css);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch,{once:true});else watch();
 window.malSocialRefresh=load;
})();
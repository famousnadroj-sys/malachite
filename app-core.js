

var malCallPreviewHost=(window.location.hostname==='famousnadroj-sys.github.io'&&window.location.pathname.startsWith('/malachite/match-preview/'))||(window.location.hostname==='malachite-call-preview.vercel.app'||(window.location.hostname.startsWith('malachite-call-preview-')&&window.location.hostname.endsWith('.vercel.app')));
var malSupabaseUrl=malCallPreviewHost?'https://sbawknyxcjslvhknomkd.supabase.co':'https://tscsmemsvgacqioncash.supabase.co';
var malSupabaseAnonKey=malCallPreviewHost?'sb_publishable_rXT4ztk4NLX-PeK2spwzqg_UcKMnRD5':'sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0';
var sb=supabase.createClient(malSupabaseUrl,malSupabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage}});
var malReferralId=(function(){try{var v=new URLSearchParams(window.location.search).get('ref')||'';return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v)?v:null}catch(e){return null}})(),malReferralPreviewStarted=false;
var malSessionReadPromise=null,malStartupPending=true,malStartupMessage='',malAvatarTouched=false,malAvatar3dDraft=null,profilesLoadedAt=0,me=null,mine=null,profileDraft={},signupDraft={},signupStep=1,pendingSignupAvatar=null,pendingSignupPhoto=null,pendingSignupPreview='',pendingSignupEmail='',loginPrefillEmail='',phUrls=[],loadSeq=0,loadedUid=null,profileEditing=false,pendingProfileFile=null,pendingProfilePreview='',profileSaving=false,privLoadFailed=false,admSuspensions=[],malAdminAuthorized=false,malAdminCheckedFor=null,malAdminLastConfirmedFor=null,malAdminRetryAfter=0,malAdminCheckPromise=null,malAdminCheckFor=null,av2=null,mutual=false,ct=null,lastSig='',rdvFor=null,fresh=false,adm=[],admPage=0,admTotal=0,admSearch='',admPaymentStatus='attente',admPaymentPeriod='today',sigs=[],referralRows=[],blocked=[],blockedProfiles=[],profileListStatus='idle',matchNoticeChecked={},blockedCurrent=false,blockedCheckedFor=null,NUM='',ORANGE='',rdvs=[],pos='',priv={},profs=[],st={},tab='home',open=null,msgs=[],convs=[],chatCursor=null,chatCursorId=0,chatCursorFor=null,chatLoadBusy=false,chatLoadQueued=false,chatSending=false,chatBeforeId=0,chatHasOlder=false,chatOlderBusy=false,chatInitialLoading=false,chatListLoading=false,chatListLoadError=false,chatListCursorId='',chatListHasMore=false,chatListLoadMoreBusy=false,chatListLoadMoreError=false,chatListGeneration=0,chatLoadBusyKeys=Object.create(null),chatLoadQueuedKeys=Object.create(null),msgRealtimeReady=false,chatMediaUrlCache=Object.create(null),receiptByMessage=Object.create(null),msgChannel=null,subUserId=null,backgroundTimersStarted=false,presenceChannel=null,presenceUserId=null,presenceReady=false,presenceReconnectTimer=null,presenceReconnectAttempt=0,onlineIds=Object.create(null),typingChannel=null,typingTarget=null,typingStopTimer=null,typingHideTimer=null,typingActive=false,typingReconnectTimer=null,typingReconnectAttempt=0,ph=[],msg='',F={g:'',c:'',a:18,b:99},timer,mode='landing';
var $=function(i){return document.getElementById(i)};
if(malReferralId){mode='up';signupStep=1;}
function malTogglePassword(button){var input=button&&button.previousElementSibling;if(!input)return;var show=input.type==='password';input.type=show?'text':'password';button.textContent=show?'Masquer':'Afficher';button.setAttribute('aria-label',show?'Masquer le mot de passe':'Afficher le mot de passe')}
async function malLoadReferralPreview(){if(!malReferralId||malReferralPreviewStarted)return;malReferralPreviewStarted=true;try{var result=await malBoundedRequest(sb.rpc('get_malachite_referrer_preview',{p_referrer_id:malReferralId}),5000,'Aperçu du parrain');var el=$('malReferrerWelcome');if(el&&result.data){var p=Array.isArray(result.data)?result.data[0]:result.data;if(p)el.textContent='Tu as été invité par '+(p.prenom||'un membre de MALACHITE')+(p.username?' · @'+p.username:'')}}catch(e){console.warn('Aperçu du parrain indisponible',e)}}
var MAL_INSTALL_BANNER_HANDLED_KEY='mal-install-banner-handled:v1';
var malDeferredInstallPrompt=null;
function malInstallIsStandalone(){
 try{return navigator.standalone===true||!!(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)}catch(e){return false}
}
function malMarkInstallBannerHandled(){
 try{localStorage.setItem(MAL_INSTALL_BANNER_HANDLED_KEY,'1')}catch(e){}
}
function malHideInstallBannerIfHandled(){
 var handled=false;try{handled=localStorage.getItem(MAL_INSTALL_BANNER_HANDLED_KEY)==='1'}catch(e){}
 if(malInstallIsStandalone()||handled){var el=$('malInstallBanner');if(el)el.remove();return true}
 return false;
}
malHideInstallBannerIfHandled();
window.addEventListener('beforeinstallprompt',function(event){
 event.preventDefault();
 if(malInstallIsStandalone()||malHideInstallBannerIfHandled())return;
 malDeferredInstallPrompt=event;
});
window.addEventListener('appinstalled',function(){
 malMarkInstallBannerHandled();var el=$('malInstallBanner');if(el)el.remove();malDeferredInstallPrompt=null;
});
function malDismissInstall(){malMarkInstallBannerHandled();var el=$('malInstallBanner');if(el)el.remove()}
async function malInstallSite(){
 if(malInstallIsStandalone()){malMarkInstallBannerHandled();var standaloneBanner=$('malInstallBanner');if(standaloneBanner)standaloneBanner.remove();return}
 if(malDeferredInstallPrompt){
  try{
   await malDeferredInstallPrompt.prompt();
   var choice=await malDeferredInstallPrompt.userChoice;
   if(choice){malMarkInstallBannerHandled();var el=$('malInstallBanner');if(el)el.remove()}
   malDeferredInstallPrompt=null;return;
  }catch(e){}
 }
 // The member chose to view the installation instructions; do not repeat the banner.
 malMarkInstallBannerHandled();
 var banner=$('malInstallBanner');if(banner)banner.remove();
 var ua=navigator.userAgent||'';
 if(/iPhone|iPad|iPod/i.test(ua)){
  alert('Pour ajouter Malachite sur ton écran d’accueil : ouvre ce site dans Safari, touche le bouton Partager, puis « Sur l’écran d’accueil » et confirme.');
 }else{
  alert('Pour ajouter Malachite sur ton écran d’accueil : dans Chrome, touche le menu ⋮ en haut à droite, puis « Installer l’application » ou « Ajouter à l’écran d’accueil », et confirme. Aucun paiement ni téléchargement depuis un magasin n’est nécessaire.');
 }
}


function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function on(t){return t&&new Date(t)>new Date()}
function malLocationProvinceName(id){var c=window.MALACHITE_DRC_LOCATIONS;return c?c.provinceName(id):''}
function malLocationProvinceOptions(selected){var c=window.MALACHITE_DRC_LOCATIONS;if(!c)return '';return '<option value="">Choisis une province</option>'+c.provinces.map(function(p){return '<option value="'+esc(p.id)+'"'+(p.id===selected?' selected':'')+'>'+esc(p.name)+'</option>'}).join('')}
function malLocationAreaOptions(provinceId,selected){var c=window.MALACHITE_DRC_LOCATIONS;if(!c)return '';if(!provinceId)return '<option value="">Choisis d’abord une province</option>';return '<option value="">Choisis une ville ou un territoire</option>'+c.areasForProvince(provinceId).map(function(a){return '<option value="'+esc(a.id)+'"'+(a.id===selected?' selected':'')+'>'+esc(a.name)+'</option>'}).join('')+'<option value="__other__"'+(selected==='__other__'?' selected':'')+'>Autre ville / territoire</option>'}
function malLocationMarkup(prefix,provinceId,areaId,city){
 var c=window.MALACHITE_DRC_LOCATIONS,provinceSelect=prefix==='su'?'suProvince':'pProvince',provinceText=prefix==='su'?'suProvinceText':'pProvinceText',areaSelect=prefix==='su'?'suVille':'pville',otherInput=prefix==='su'?'suVilleOther':'pvilleOther',otherWrap=prefix==='su'?'suVilleOtherWrap':'pvilleOtherWrap',provinceHandler=prefix==='su'?'malSignupProvinceChanged':'malProfileProvinceChanged',areaHandler=prefix==='su'?'malSignupAreaChanged':'malProfileAreaChanged';
 if(!c)return '<div class="mal-location-fields"><label>Province<input id="'+provinceText+'" maxlength="80" value="" placeholder="Ex. : Haut-Katanga"></label><label>Ville / territoire<input id="'+areaSelect+'" maxlength="80" value="'+esc(city||'')+'" placeholder="Ex. : Lubumbashi"></label></div>';
 var found=areaId?c.areaById(areaId):null;if(found&&provinceId&&found.provinceId!==provinceId)found=null;if(!found&&city)found=c.findAreaByName(city,provinceId||null);if(found){provinceId=provinceId||found.provinceId;areaId=found.id}
 var selected=found?found.id:(city?'__other__':'');
 return '<div class="mal-location-fields"><label>Province *<select id="'+provinceSelect+'" required onchange="'+provinceHandler+'(this.value)">'+malLocationProvinceOptions(provinceId)+'</select></label><label>Ville ou territoire *<select id="'+areaSelect+'" required onchange="'+areaHandler+'(this.value)">'+malLocationAreaOptions(provinceId,selected)+'</select></label><label id="'+otherWrap+'" style="'+(selected==='__other__'?'':'display:none')+'">Autre ville / territoire<input id="'+otherInput+'" maxlength="80" value="'+esc(selected==='__other__'?city:'')+'" placeholder="Saisis le nom exact"></label></div>';
}
function malCollectLocation(prefix){
 var c=window.MALACHITE_DRC_LOCATIONS,provinceSelect=$(prefix==='su'?'suProvince':'pProvince'),provinceText=$(prefix==='su'?'suProvinceText':'pProvinceText'),areaSelect=$(prefix==='su'?'suVille':'pville'),other=$(prefix==='su'?'suVilleOther':'pvilleOther'),provinceId=provinceSelect?provinceSelect.value:'',city='',areaId=null;
 if(!provinceId&&c&&provinceText){var foundProvince=c.findProvinceByName(provinceText.value);if(foundProvince)provinceId=foundProvince.id}
 if(areaSelect&&areaSelect.tagName==='SELECT'){
  if(areaSelect.value==='__other__')city=other?other.value.trim():'';
  else{var area=c&&c.areaById(areaSelect.value);if(area){city=area.name;areaId=area.id;if(!provinceId)provinceId=area.provinceId}}
 }else if(areaSelect)city=areaSelect.value.trim();
 return {province_id:provinceId||null,location_area_id:areaId,ville:city};
}
function malToggleLocationOther(prefix,value){var wrap=$(prefix==='su'?'suVilleOtherWrap':'pvilleOtherWrap');if(wrap)wrap.style.display=value==='__other__'?'':'none'}
function malSignupProvinceChanged(value){var oldOther=$('suVilleOther'),typed=oldOther?oldOther.value.trim():'';signupDraft=signupDraft||{};signupDraft.province_id=value||'';signupDraft.location_area_id='';signupDraft.ville=typed;var area=$('suVille');if(area){area.innerHTML=malLocationAreaOptions(value,typed?'__other__':'');if(typed)area.value='__other__'}if(oldOther)oldOther.value=typed;malToggleLocationOther('su',typed?'__other__':'')}
function malSignupAreaChanged(value){var c=window.MALACHITE_DRC_LOCATIONS,a=c&&c.areaById(value);signupDraft=signupDraft||{};signupDraft.location_area_id=a?a.id:'';signupDraft.ville=a?a.name:((value==='__other__'&&$('suVilleOther'))?$('suVilleOther').value.trim():'');malToggleLocationOther('su',value)}
function malProfileProvinceChanged(value){var oldOther=$('pvilleOther'),typed=oldOther?oldOther.value.trim():'';var area=$('pville');if(area){area.innerHTML=malLocationAreaOptions(value,typed?'__other__':'');if(typed)area.value='__other__'}if(oldOther)oldOther.value=typed;malToggleLocationOther('p',typed?'__other__':'')}
function malProfileAreaChanged(value){malToggleLocationOther('p',value)}

function av(p){var privateProfile=!!(p&&p.profile_private),u=privateProfile?null:p&&p.photoUrls&&p.photoUrls[0],a=privateProfile?null:p&&p.avatar;if(a&&a.type==='humanforge-3d'&&a.imageUrl)return '<div class="av mal-human-avatar"><img src="'+esc(a.imageUrl)+'" alt="Avatar 3D de '+esc(p.prenom||'membre')+'" onerror="malRefreshAvatar(this,\''+esc(p.id)+'\')"></div>';if(u)return '<div class="av" style="background-image:url('+esc(u)+');background-size:cover;background-position:center"></div>';if(a&&a.emoji)return '<div class="av" style="background:'+esc(a.color||'#F7B7D0')+';display:grid;place-items:center;font-size:30px">'+esc(a.emoji)+'</div>';return '<div class="av">'+esc(p&&p.prenom?p.prenom[0]:'?')+'</div>'}function card(p){
 var s=st[p.id]||{},locked=!!p.profile_private,photos=locked?[]:(p.photoUrls||[]).filter(Boolean),first=photos[0],isOnline=online(p);
 var cover=!locked&&p.avatar&&p.avatar.type==='humanforge-3d'&&p.avatar.imageUrl?'<img src="'+esc(p.avatar.imageUrl)+'" alt="Avatar 3D de '+esc(p.prenom||'membre')+'" loading="lazy" onerror="malRefreshAvatar(this,\''+esc(p.id)+'\')">':first?'<img src="'+esc(first)+'" alt="Photo de profil de '+esc(p.prenom||'membre')+'" loading="lazy" onerror="malRefreshProfilePhoto(this,\''+esc(p.id)+'\',0)">':'<div class="mal-card-placeholder">'+esc((p.prenom||'?').slice(0,1))+'</div>'
 var title=esc(p.prenom||'Membre')+(locked?'':(p.age?', '+esc(p.age):''))+(locked?'':(s.verified_active?'<span class="tag">✔ Vérifié</span>':'')+(s.premium_active?'<span class="tag vip"><i class=mi-crown aria-hidden=true></i> Premium</span>':'')+(s.boost_active?'<span class="tag">🔥</span>':'' ));
 var details=locked?'<div class="sub">Profil privé</div>':'<div class="sub">'+[p.commune,p.ville,malLocationProvinceName(p.province_id),p.quartier,p.profession].filter(Boolean).map(esc).join(' · ')+'</div>';
 var more=locked?'<div class="mal-profile-private-note"><i class=mi-lock aria-hidden=true></i> Ce membre garde les détails de son profil privés.</div>':'<p class="mal-card-bio">'+(p.bio?esc(p.bio):'Ce membre n’a pas encore ajouté de biographie.')+'</p>'+qaHtml(p)+'<div class="mal-card-interests">'+(p.interets||[]).map(function(x){return '<span class="chip">'+esc(x)+'</span>'}).join('')+'</div>';
 return '<article class="card mal-profile-card" data-mal-profile="'+esc(p.id)+'"><div class="mal-card-cover" onclick="viewProf(\''+p.id+'\')">'+cover+(!locked&&isOnline?'<span class="mal-card-online">● En ligne</span>':'')+'</div><div class="mal-card-heading" onclick="viewProf(\''+p.id+'\')">'+av(p)+'<div><div class="nm">'+title+'</div>'+details+'</div></div>'+(!locked&&photos.length>1?'<div class="ph">'+photos.slice(1).map(function(u,i){return '<img alt="Autre photo de '+esc(p.prenom||'membre')+'" loading="lazy" src="'+esc(u)+'" onerror="malRefreshProfilePhoto(this,\''+esc(p.id)+'\','+(i+1)+')" onclick="viewProf(\''+p.id+'\')">'}).join('')+'</div>':'')+more+'<div class="acts"><button class="b1" onclick="talk(\''+p.id+'\')"><i class=mi-message aria-hidden=true></i> Écrire</button><button onclick="rep(\''+p.id+'\')">Signaler</button><button onclick="toggleBlock(\''+p.id+'\')">Bloquer</button></div></article>';
}
async function rep(id){var uid=me&&me.id;if(!uid)return;var motif=prompt('Pourquoi souhaites-tu signaler ce profil ?\n\nMotifs possibles : faux profil, harcèlement, contenu inapproprié, spam ou autre. Décris brièvement le problème :');if(motif===null)return;motif=motif.trim();if(!motif){alert('Le motif est obligatoire.');return}if(motif.length>300){alert('300 caractères maximum.');return}if(!me||me.id!==uid)return;try{var r=await malBoundedRequest(sb.from('signalements').insert({de:me.id,profil:id,motif:motif}),12000,'Envoi du signalement');if(!me||me.id!==uid)return;if(r.error)throw r.error;alert('Merci. Ton signalement a bien été transmis à la modération.')}catch(error){if(me&&me.id===uid)alert('Le signalement n’a pas été enregistré : '+(error&&error.message||'réessaie dans un instant.'))}}
function others(){return profs.filter(function(p){return p.id!=me.id&&blocked.indexOf(p.id)<0}).sort(function(a,b){return (!!(st[b.id]||{}).boost_active?1:0)-(!!(st[a.id]||{}).boost_active?1:0)})}
function storagePath(bucket,value){if(!value)return '';var marker='/storage/v1/object/public/'+bucket+'/';var i=String(value).indexOf(marker);if(i>=0)return decodeURIComponent(String(value).slice(i+marker.length).split('?')[0]);return String(value)}
async function signedUrl(bucket,path,download){if(!path)return '';var request=download?sb.storage.from(bucket).createSignedUrl(path,3600,{download:true}):sb.storage.from(bucket).createSignedUrl(path,3600);var r=await malBoundedRequest(request,10000,'Renouvellement du lien de la photo');return r.error?'':r.data.signedUrl}
async function malRefreshAvatar(img,userId){
 if(!img||!img.dataset||img.dataset.refreshing==='1')return;
 var failedUrl=img.src||'';
 if(img.dataset.malAvatarRefreshAttempt===failedUrl)return;
 img.dataset.refreshing='1';
 try{
  var p=mine&&mine.id===userId?mine:profs.find(function(x){return x&&x.id===userId});
  var path=p&&p.avatar&&p.avatar.imagePath;if(!path)return;
  var url=await signedUrl('profile-photos',path);
  if(img.src!==failedUrl)return;
  if(!url||url===failedUrl){img.dataset.malAvatarRefreshAttempt=failedUrl;return}
  var now=Date.now();malRememberProfilePhoto('profile-photos|'+path,url,now);
  p.avatar.imageUrl=url;
  img.dataset.malAvatarRefreshAttempt=url;
  img.onload=function(){if(this.dataset&&this.dataset.malAvatarRefreshAttempt===url)this.dataset.malAvatarRefreshAttempt='';this.onload=null};
  img.src=url;
 }catch(e){console.warn('Renouvellement du lien avatar différé.',e)}
 finally{img.dataset.refreshing='0'}
}
var profilePhotoSignedCache=Object.create(null);
var MAL_PROFILE_PHOTO_CACHE_PREFIX='malachite:profile-photo-url:v1:';
function malReadProfilePhotoCache(key,now){
 var cached=profilePhotoSignedCache[key];
 if(cached&&cached.expiresAt>now+30000)return cached;
 try{var raw=sessionStorage.getItem(MAL_PROFILE_PHOTO_CACHE_PREFIX+key);if(raw){cached=JSON.parse(raw);if(cached&&cached.url&&cached.expiresAt>now+30000){profilePhotoSignedCache[key]=cached;return cached}sessionStorage.removeItem(MAL_PROFILE_PHOTO_CACHE_PREFIX+key)}}catch(error){}
 return null;
}
function malRememberProfilePhoto(key,url,now){
 if(!key||!url)return;
 var cached={url:url,expiresAt:now+3300000};profilePhotoSignedCache[key]=cached;
 try{sessionStorage.setItem(MAL_PROFILE_PHOTO_CACHE_PREFIX+key,JSON.stringify(cached))}catch(error){}
}
function malClearProfilePhotoCache(){
 Object.keys(profilePhotoSignedCache).forEach(function(key){delete profilePhotoSignedCache[key]});
 try{Object.keys(sessionStorage).forEach(function(key){if(key.indexOf(MAL_PROFILE_PHOTO_CACHE_PREFIX)===0)sessionStorage.removeItem(key)})}catch(error){}
}
async function malRefreshProfilePhoto(img,userId,index){
 if(!img||!img.dataset||img.dataset.refreshing==='1')return;
 var failedUrl=img.src||'';
 if(img.dataset.malRefreshAttempt===failedUrl)return;
 var p=mine&&mine.id===userId?mine:profs.find(function(x){return x&&x.id===userId});
 if(!p)return;
 var rawPhotos=Array.isArray(p.photos)?p.photos.filter(Boolean):[],raw=rawPhotos[index];
 if(!raw)return;
 var value=String(raw),bucket=value.indexOf('/storage/v1/object/public/photos/')>=0?'photos':'profile-photos';
 if(value.indexOf('/storage/v1/object/public/profile-photos/')>=0)bucket='profile-photos';
 if(/^https?:\/\//i.test(value)&&value.indexOf('/storage/v1/object/')<0)return;
 var path=storagePath(bucket,value);
 if(!path)return;
 img.dataset.refreshing='1';
 try{
  var url=await signedUrl(bucket,path);
  if(img.src!==failedUrl)return;
  if(!url||url===failedUrl){img.dataset.malRefreshAttempt=failedUrl;return}
  var now=Date.now();
  malRememberProfilePhoto(bucket+'|'+path,url,now);
  if(Array.isArray(p.photoUrls))p.photoUrls[index]=url;
  if(typeof malProfileViewerPhotos!=='undefined'&&malProfileViewerUser&&malProfileViewerUser.id===userId&&Array.isArray(malProfileViewerPhotos))malProfileViewerPhotos[index]=url;
  img.dataset.malRefreshAttempt=url;
  img.onload=function(){if(this.dataset&&this.dataset.malRefreshAttempt===url)this.dataset.malRefreshAttempt='';this.onload=null};
  img.src=url;
 }catch(error){console.warn('Renouvellement de la photo de profil différé.',error)}
 finally{img.dataset.refreshing='0'}
}
async function resolveProfilePhotos(p){
 if(!p)return;
 var now=Date.now(),photos=Array.isArray(p.photos)?p.photos:[],resolved=new Array(photos.length),groups=Object.create(null),avatarPath=p.avatar&&p.avatar.type==='humanforge-3d'&&p.avatar.imagePath?String(p.avatar.imagePath):'';
 function add(bucket,path,index){
  var key=bucket+'|'+path,cached=malReadProfilePhotoCache(key,now);
  if(cached&&cached.expiresAt>now+30000){if(index==='avatar')p.avatar.imageUrl=cached.url;else resolved[index]=cached.url;return}
  if(!groups[bucket])groups[bucket]=Object.create(null);
  if(!groups[bucket][path])groups[bucket][path]=[];
  groups[bucket][path].push(index);
 }
 photos.forEach(function(raw,index){
  if(!raw)return;
  var str=String(raw),bucket=str.indexOf('/storage/v1/object/public/photos/')>=0?'photos':'profile-photos';
  if(str.indexOf('/storage/v1/object/public/profile-photos/')>=0)bucket='profile-photos';
  var path=storagePath(bucket,raw);
  if(/^https?:\/\//i.test(str)&&str.indexOf('/storage/v1/object/')<0){resolved[index]=str;return}
  add(bucket,path,index);
 });
 if(avatarPath)add('profile-photos',avatarPath,'avatar');
 await Promise.all(Object.keys(groups).map(async function(bucket){
  var paths=Object.keys(groups[bucket]);if(!paths.length)return;
  try{
   var result=await malBoundedRequest(sb.storage.from(bucket).createSignedUrls(paths,3600),10000,'Signature des photos de profil');
   if(result.error)throw result.error;
   (result.data||[]).forEach(function(item,index){
    var path=item.path||paths[index],url=item.signedUrl||'';
    if(!url)return;
    malRememberProfilePhoto(bucket+'|'+path,url,now);
    (groups[bucket][path]||[]).forEach(function(slot){
     if(slot==='avatar')p.avatar.imageUrl=url;else resolved[slot]=url;
    });
   });
  }catch(error){console.warn('Chargement groupé des photos de profil ('+bucket+')',error)}
 }));
 var currentPhotos=Array.isArray(p.photos)?p.photos:[];
 if(currentPhotos.length!==photos.length||photos.some(function(photo,index){return photo!==currentPhotos[index]}))return;
 p.photoUrls=resolved.filter(Boolean);p._photoGalleryResolved=true;
 if(avatarPath&&!p.avatar.imageUrl){
  var cachedAvatar=malReadProfilePhotoCache('profile-photos|'+avatarPath,now);
  if(cachedAvatar&&cachedAvatar.expiresAt>now+30000)p.avatar.imageUrl=cachedAvatar.url;
 }
}
async function resolveProfilePhotosBatch(profiles){
 var now=Date.now(),groups=Object.create(null),jobs=[];
 (profiles||[]).forEach(function(p){
  if(!p)return;
  var photos=Array.isArray(p.photos)?p.photos:[],resolved=new Array(photos.length),avatarPath=p.avatar&&p.avatar.type==='humanforge-3d'&&p.avatar.imagePath?String(p.avatar.imagePath):'';
  function add(bucket,path,slot){
   if(!path)return;
   var key=bucket+'|'+path,cached=malReadProfilePhotoCache(key,now);
   if(cached&&cached.expiresAt>now+30000){if(slot==='avatar')p.avatar.imageUrl=cached.url;else resolved[slot]=cached.url;return}
   if(!groups[bucket])groups[bucket]=Object.create(null);
   if(!groups[bucket][path])groups[bucket][path]=[];
   groups[bucket][path].push({profile:p,slot:slot,resolved:resolved});
  }
  photos.forEach(function(raw,index){
   if(index!==0||!raw)return;
   var str=String(raw),bucket=str.indexOf('/storage/v1/object/public/photos/')>=0?'photos':'profile-photos';
   if(str.indexOf('/storage/v1/object/public/profile-photos/')>=0)bucket='profile-photos';
   var path=storagePath(bucket,raw);
   if((str.indexOf('https://')===0||str.indexOf('http://')===0)&&str.indexOf('/storage/v1/object/')<0){resolved[index]=str;return}
   add(bucket,path,index);
  });
  if(avatarPath)add('profile-photos',avatarPath,'avatar');
  jobs.push({profile:p,resolved:resolved,avatarPath:avatarPath});
 });
 await Promise.all(Object.keys(groups).map(async function(bucket){
  var paths=Object.keys(groups[bucket]);if(!paths.length)return;
  try{
   var result=await malBoundedRequest(sb.storage.from(bucket).createSignedUrls(paths,3600),10000,'Signature des photos de découverte');
   if(result.error)throw result.error;
   (result.data||[]).forEach(function(item,index){
    var path=item.path||paths[index],url=item.signedUrl||'';
    if(!url)return;
    malRememberProfilePhoto(bucket+'|'+path,url,now);
    (groups[bucket][path]||[]).forEach(function(job){
     if(job.slot==='avatar')job.profile.avatar.imageUrl=url;else job.resolved[job.slot]=url;
    });
   });
  }catch(error){console.warn('Signature groupée des photos de profil ('+bucket+')',error)}
 }));
 jobs.forEach(function(job){
  job.profile.photoUrls=job.resolved.filter(Boolean);job.profile._photoGalleryResolved=false;
  if(job.avatarPath&&!job.profile.avatar.imageUrl){
   var cached=malReadProfilePhotoCache('profile-photos|'+job.avatarPath,now);
   if(cached&&cached.expiresAt>now+30000)job.profile.avatar.imageUrl=cached.url;
  }
 });
}
function messageMediaLocation(m){
 var raw=String(m.media_url||'').trim(),bucket='chat-media',path=raw;
 // Accept both stored object paths and Supabase public/signed object URLs.
 var match=raw.match(/\/storage\/v1\/object\/(?:public|sign)\/([^/?#]+)\/([^?#]+)/i);
 if(match){
  bucket=decodeURIComponent(match[1]);
  try{path=decodeURIComponent(match[2])}catch(e){path=match[2]}
 }else if(/^https?:\/\//i.test(raw)){
  // External media URLs are not Supabase object keys.
  return {bucket:'',path:raw,external:true};
 }
 return {bucket:bucket,path:path.replace(/^\/+/, '')};
}
function readChatMediaCache(key,now){
 var value=chatMediaUrlCache[key];
 if(value&&value.expiresAt>now+30000)return value;
 try{var raw=localStorage.getItem('mal_chat_media:'+key);if(raw){value=JSON.parse(raw);if(value&&value.url&&value.expiresAt>now+30000){chatMediaUrlCache[key]=value;return value}localStorage.removeItem('mal_chat_media:'+key)}}catch(e){}
 return null;
}
function writeChatMediaCache(key,value){
 chatMediaUrlCache[key]=value;
 try{localStorage.setItem('mal_chat_media:'+key,JSON.stringify(value))}catch(e){}
}
async function resolveMessagesMedia(rows){
 var groups=Object.create(null),docs=Object.create(null),now=Date.now();
 (rows||[]).forEach(function(m){
  if(!m||!m.media_url||m.media_type==='call'||(m.display_url&&/^blob:/.test(String(m.display_url))))return;
  var loc=messageMediaLocation(m);
  if(loc.external){m.display_url=loc.path;return}
  if(!loc.path)return;
  var key=loc.bucket+'|'+loc.path,cached=readChatMediaCache(key,now);
  if(cached&&cached.expiresAt>now+30000){m.display_url=cached.url;if(m.media_type==='document'&&cached.downloadUrl)m.download_url=cached.downloadUrl;return}
  if(!groups[loc.bucket])groups[loc.bucket]=Object.create(null);
  if(!groups[loc.bucket][loc.path])groups[loc.bucket][loc.path]=[];
  groups[loc.bucket][loc.path].push(m);
 });
 await Promise.all(Object.keys(groups).map(async function(bucket){
  var paths=Object.keys(groups[bucket]);if(!paths.length)return;
  var result=await malBoundedRequest(sb.storage.from(bucket).createSignedUrls(paths,3600),10000,'Signature des médias de la conversation');
  if(result.error)console.warn('Signature des médias de la conversation ('+bucket+')',result.error);
  var docPaths=paths.filter(function(path){return (groups[bucket][path]||[]).some(function(m){return m.media_type==='document'})});
  if(docPaths.length){
   try{
    var docResult=await malBoundedRequest(sb.storage.from(bucket).createSignedUrls(docPaths,3600,{download:true}),10000,'Préparation du téléchargement du document');
    (docResult.data||[]).forEach(function(item,index){var path=item.path||docPaths[index];if(item.signedUrl&&!item.error){var cache=chatMediaUrlCache[bucket+'|'+path]||{};cache.downloadUrl=item.signedUrl;cache.expiresAt=Math.max(cache.expiresAt||0,now+3500000);writeChatMediaCache(bucket+'|'+path,cache);(groups[bucket][path]||[]).forEach(function(m){if(m.media_type==='document')m.download_url=item.signedUrl})}});
   }catch(error){console.warn('Téléchargement groupé des documents indisponible',error)}
  }
  var returned=Object.create(null);
  (result.data||[]).forEach(function(item,index){
   var path=item.path||paths[index];
   if(item.signedUrl&&!item.error)returned[path]=item.signedUrl;
  });
  // Supabase may return per-object errors in a successful batch response; retry those paths individually.
  await Promise.all(paths.map(async function(path){
   var url=returned[path]||'';
   if(!url){
    try{
     var single=await malBoundedRequest(sb.storage.from(bucket).createSignedUrl(path,3600),10000,'Ouverture du média');
     if(!single.error&&single.data&&single.data.signedUrl)url=single.data.signedUrl;
     else if(single.error)console.warn('Média inaccessible',bucket,path,single.error);
    }catch(error){console.warn('Échec de signature du média',bucket,path,error)}
   }
   if(!url)return;
   var key=bucket+'|'+path,cache=chatMediaUrlCache[key]||{};
   cache.url=url;cache.expiresAt=now+3500000;
   writeChatMediaCache(key,cache);
   (groups[bucket][path]||[]).forEach(function(m){m.display_url=url});
   if((groups[bucket][path]||[]).some(function(m){return m.media_type==='document'})){
    try{
     var dl=await malBoundedRequest(sb.storage.from(bucket).createSignedUrl(path,3600,{download:true}),10000,'Préparation du téléchargement');
     if(!dl.error&&dl.data&&dl.data.signedUrl){
      cache.downloadUrl=dl.data.signedUrl;writeChatMediaCache(key,cache);
      (groups[bucket][path]||[]).forEach(function(m){if(m.media_type==='document')m.download_url=dl.data.signedUrl});
     }
    }catch(error){console.warn('Téléchargement du document indisponible',error)}
   }
  }));
 }));
 return rows;
}
function patchMessageMedia(rows){
 var box=$('msgs');if(!box)return;
 // Index the visible DOM and message positions once; avoid rescanning the whole chat for every image.
 var nodes=box.querySelectorAll('.m[data-message-id]'),nodeById=new Map();
 nodes.forEach(function(node){nodeById.set(String(node.dataset.messageId),node)});
 var indexById=new Map();
 msgs.forEach(function(item,index){if(item&&item.id!=null)indexById.set(String(item.id),index)});
 (rows||[]).forEach(function(m){
  if(!m||!m.display_url||m.id==null)return;
  var old=nodeById.get(String(m.id));if(!old)return;
  var index=indexById.has(String(m.id))?indexById.get(String(m.id)):-1;
  var holder=document.createElement('div');holder.innerHTML=bub(m,index);
  if(holder.firstElementChild)old.replaceWith(holder.firstElementChild);
 });
}
async function resolveMessageMedia(m){
 if(!m||!m.media_url||m.media_type==='call')return m;
 var localPreview=m.display_url&&String(m.display_url).indexOf('blob:')===0?m.display_url:'';
 if(m.display_url&&!localPreview)return m;
 if(localPreview)m.display_url='';
 try{await resolveMessagesMedia([m])}catch(error){if(localPreview)m.display_url=localPreview;throw error}
 if(!m.display_url&&localPreview)m.display_url=localPreview;
 return m;
}
function appendChatRows(rows){
 var box=$('msgs');if(!box){draw(true);return}
 var near=box.scrollHeight-box.scrollTop-box.clientHeight<140;
 if(!box.querySelector('.m')){box.querySelectorAll('.dsep,.ice').forEach(function(n){n.remove()})}
 var rendered=box.querySelectorAll('.m'),lastNode=rendered.length?rendered[rendered.length-1]:null;
 var lastRow=lastNode?msgs.find(function(m){return String(m.id)===String(lastNode.dataset.messageId)}):null;
 var day=lastRow?new Date(lastRow.created_at).toDateString():'';
 (rows||[]).forEach(function(m){
  if(box.querySelector('.m[data-message-id="'+String(m.id)+'"]'))return;
  var d=new Date(m.created_at),k=d.toDateString();
  if(k!==day){box.insertAdjacentHTML('beforeend','<div class="dsep">'+(k===new Date().toDateString()?'Aujourd’hui':d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))+'</div>');day=k}
  var holder=document.createElement('div');holder.innerHTML=bub(m,msgs.indexOf(m));
  if(holder.firstElementChild)box.appendChild(holder.firstElementChild);
 });
 if(near)box.scrollTop=box.scrollHeight;
}
function malBoundedRequest(query,timeoutMs,label){
 var controller=typeof AbortController!=='undefined'?new AbortController():null,timeoutId=null,pending=query;
 if(controller&&query&&typeof query.abortSignal==='function')pending=query.abortSignal(controller.signal);
 var timeout=new Promise(function(resolve,reject){
  timeoutId=window.setTimeout(function(){
   if(controller)controller.abort();
   reject(new Error((label||'La requête Malachite')+' a expiré. Réessaie.'));
  },timeoutMs||12000);
 });
 return Promise.race([Promise.resolve(pending),timeout]).finally(function(){if(timeoutId!==null)window.clearTimeout(timeoutId)});
}
function malBoundedFetch(url,timeoutMs,label){
 var controller=typeof AbortController!=='undefined'?new AbortController():null,timer=null;
 var request=fetch(url,controller?{signal:controller.signal}:{});
 var work=Promise.resolve(request).then(function(response){
  if(!response||!response.ok)throw new Error((label||'Le téléchargement')+' a échoué.');
  return response.blob();
 });
 var timeout=new Promise(function(resolve,reject){
  timer=window.setTimeout(function(){
   if(controller)controller.abort();
   reject(new Error((label||'Le téléchargement')+' a expiré. Réessaie.'));
  },timeoutMs||12000);
 });
 return Promise.race([work,timeout]).finally(function(){if(timer!==null)window.clearTimeout(timer)});
}
function malRequestResult(query,timeoutMs,label){
 return malBoundedRequest(query,timeoutMs,label).catch(function(error){return {data:null,error:error}});
}
function malChatRequest(query,timeoutMs){return malBoundedRequest(query,timeoutMs,'La requête de messagerie');}

async function loadOlderMessages(){
 if(chatOlderBusy||!chatHasOlder||!open||!me||!chatBeforeId||tab!=='chat')return;
 var uid=me.id,target=open,before=chatBeforeId,box=$('msgs');if(!box)return;
 chatOlderBusy=true;var oldHeight=box.scrollHeight,oldTop=box.scrollTop;
 try{
  var r=await malChatRequest(sb.from('messages').select('id,de,a,texte,created_at,media_type,media_url').or('and(de.eq.'+uid+',a.eq.'+target+'),and(de.eq.'+target+',a.eq.'+uid+')').lt('id',before).order('id',{ascending:false}).limit(50),12000);
  if(!me||me.id!==uid||open!==target||tab!=='chat')return;
  if(r.error)throw r.error;
  var older=(r.data||[]).reverse();
  if(!older.length){chatHasOlder=false;return}
  var known=Object.create(null);msgs.forEach(function(m){known[String(m.id)]=1});
  older=older.filter(function(m){return !known[String(m.id)]});
  if(!older.length){chatHasOlder=(r.data||[]).length===50;return}
  msgs=older.concat(msgs).sort(function(a,b){return Number(a.id)-Number(b.id)});
  chatBeforeId=Number(older[0].id)||chatBeforeId;
  chatHasOlder=(r.data||[]).length===50;
  var olderMedia=older.filter(function(m){return !!m.media_url});
  if(open!==target||tab!=='chat')return;
  draw(true);
  var next=$('msgs');if(next)next.scrollTop=oldTop+(next.scrollHeight-oldHeight);
  if(olderMedia.length)resolveMessagesMedia(olderMedia).then(function(){if(open===target&&tab==='chat')patchMessageMedia(olderMedia)}).catch(function(error){console.warn('Chargement des photos anciennes',error)});
 }catch(error){console.warn('Chargement des anciens messages Malachite',error)}
 finally{chatOlderBusy=false}
}

function malCanRecoverSignupProfileAfterReadError(user){
 var md=user&&user.user_metadata||{},age=Number(md.age);
 return md.malachite_consent===true&&typeof md.prenom==='string'&&!!md.prenom.trim()&&Number.isInteger(age)&&age>=18&&age<=100;
}
async function ensureSignupProfile(user,metadata){
 var md=metadata||user.user_metadata||{},age=Number(md.age),uid=user.id;
 if(!me||me.id!==uid)throw new Error('La session a changé pendant la création du profil.');
 if(!md.malachite_consent||!md.prenom||!Number.isInteger(age)||age<18||age>100)return null;
 var isPrivate=md.profile_visibility==='private',photos=[],uploaded='';
 try{
  var file=pendingSignupPhoto||pendingProfileFile;
  if(file){
   var ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'})[file.type];
   if(!ext)throw new Error('Format de photo non pris en charge.');
   uploaded=uid+'/profile-initial.'+ext;
   var up=await malBoundedRequest(sb.storage.from('profile-photos').upload(uploaded,file,{contentType:file.type,upsert:true}),20000,'Envoi de la photo initiale');
   if(up.error)throw up.error;
   if(!me||me.id!==uid)throw new Error('La session a changé pendant le transfert de la photo.');
   photos=[uploaded];
  }
  var initialPrompts=Array.isArray(md.prompts)?md.prompts.filter(function(x){return x&&typeof x.q==='string'&&typeof x.a==='string'&&x.q.trim().length>0&&x.a.trim().length>0&&x.q.length<=120&&x.a.trim().length<=120}).slice(0,1).map(function(x){return {q:x.q.trim(),a:x.a.trim()}}):[];
  var privateFields={age:age,genre:md.genre||'H',province_id:md.province_id||null,location_area_id:md.location_area_id||null,ville:md.ville||'',commune:md.commune||'',quartier:md.quartier||'',profession:md.profession||'',bio:md.bio||'',interets:[],photos:photos,prompts:initialPrompts};
  var prefs={profile_visibility:{mode:isPrivate?'private':'public'},profile_private:privateFields,relation_pref:md.relation_pref||'Amour'};
  var pub={id:uid,username:md.username||null,prenom:md.prenom,age:isPrivate?null:age,genre:isPrivate?null:(md.genre||'H'),province_id:isPrivate?null:(md.province_id||null),location_area_id:isPrivate?null:(md.location_area_id||null),ville:isPrivate?null:(md.ville||''),commune:isPrivate?null:(md.commune||''),quartier:isPrivate?null:(md.quartier||''),profession:isPrivate?null:(md.profession||''),bio:isPrivate?null:(md.bio||''),interets:[],photos:isPrivate?photos.slice(0,1):photos,prompts:isPrivate?[]:initialPrompts,profile_private:isPrivate};
  var privData={nom_complet:md.nom_complet||md.prenom,adresse:'',telephone:md.telephone||user.phone||'',profile_age:age,prefs:prefs};
  var saved=await malBoundedRequest(sb.rpc('save_my_profile',{p_profile:pub,p_private:privData}),12000,'Création du profil');
  if(!me||me.id!==uid)throw new Error('La session a changé pendant l’enregistrement du profil.');
  if(saved.error||!saved.data||saved.data.id!==uid)throw new Error(saved.error?saved.error.message:'La base n’a pas confirmé le profil.');
  pendingSignupPhoto=null;pendingProfileFile=null;pendingSignupEmail='';signupDraft={};
  return {profile:saved.data,privateData:privData};
 }catch(err){
  if(uploaded&&me&&me.id===uid){await malRequestResult(sb.storage.from('profile-photos').remove([uploaded]),5000,'Nettoyage de la photo initiale')}
  console.warn('Création initiale du profil Malachite non confirmée',err);
  throw err;
 }
}
var malProfileLoadPromise=null,malProfileLoadUid=null;
function load(force){
 var uid=me&&me.id;if(!uid)return Promise.resolve();
 if(!force&&loadedUid===uid&&profileListStatus==='ready'&&Date.now()-profilesLoadedAt<300000){sub();return Promise.resolve()}
 if(malProfileLoadPromise&&malProfileLoadUid===uid){
  if(!force)return malProfileLoadPromise;
  // A suspended tab may return with a request that never completed. Invalidate it
  // and start a new generation; late results from the old request are ignored.
  loadSeq++;malProfileLoadPromise=null;malProfileLoadUid=null;
 }
 malProfileLoadUid=uid;
 var task=loadInternal(!!force);
 malProfileLoadPromise=task;
 return task.finally(function(){if(malProfileLoadPromise===task){malProfileLoadPromise=null;malProfileLoadUid=null}});
}
var malDiscoveryExtrasPromise=null,malDiscoveryExtrasUid=null,malDiscoveryExtrasReadyFor=null,malDiscoveryPhotoRefreshPromise=null,malDiscoveryPhotoRefreshUid=null;
function malDiscoveryPhotosNeedRefresh(uid){
 var refreshBefore=Date.now()+30000;
 return profs.some(function(p){
  if(!p||p.id===uid)return false;
  var paths=[];
  var firstPhoto=Array.isArray(p.photos)?p.photos[0]:null;
  if(firstPhoto){
   var raw=String(firstPhoto),bucket=raw.indexOf('/storage/v1/object/public/photos/')>=0?'photos':'profile-photos';
   var path=storagePath(bucket,raw);
   if(!(/^https?:\/\//i.test(raw)&&raw.indexOf('/storage/v1/object/')<0))paths.push(bucket+'|'+path);
  }
  var avatarPath=p.avatar&&p.avatar.type==='humanforge-3d'&&p.avatar.imagePath?String(p.avatar.imagePath):'';
  if(avatarPath)paths.push('profile-photos|'+avatarPath);
  return paths.some(function(key){var cached=malReadProfilePhotoCache(key,Date.now());return !cached||cached.expiresAt<=refreshBefore});
 });
}
function malRefreshDiscoveryPhotos(uid){
 if(!uid||!me||me.id!==uid||loadedUid!==uid)return Promise.resolve();
 if(malDiscoveryPhotoRefreshPromise&&malDiscoveryPhotoRefreshUid===uid)return malDiscoveryPhotoRefreshPromise;
 var otherProfiles=profs.filter(function(p){return p&&p.id!==uid});
 var task=Promise.resolve().then(function(){return resolveProfilePhotosBatch(otherProfiles)}).then(function(){
  if(me&&me.id===uid&&loadedUid===uid&&(tab==='home'||tab==='search'))draw(true);
 }).catch(function(error){console.warn('Renouvellement différé des photos de découverte',error)});
 malDiscoveryPhotoRefreshUid=uid;malDiscoveryPhotoRefreshPromise=task;
 return task.finally(function(){if(malDiscoveryPhotoRefreshPromise===task){malDiscoveryPhotoRefreshPromise=null;malDiscoveryPhotoRefreshUid=null}});
}
function malLoadDiscoveryExtras(uid){
 if(!uid||!me||me.id!==uid)return Promise.resolve();
 if(malDiscoveryExtrasReadyFor===uid){
  if(!malDiscoveryPhotosNeedRefresh(uid))return Promise.resolve();
  return malRefreshDiscoveryPhotos(uid);
 }
 if(malDiscoveryExtrasPromise&&malDiscoveryExtrasUid===uid)return malDiscoveryExtrasPromise;
 malDiscoveryExtrasUid=uid;
 var task=(async function(){
  var othersPhotos=malRefreshDiscoveryPhotos(uid);
  var tasks=await Promise.all([
   malRequestResult(sb.rpc('blocked_user_ids'),8000,'Chargement des blocages'),
   malRequestResult(sb.rpc('my_blocked_profiles'),8000,'Chargement des profils bloqués'),
   malRequestResult(sb.rpc('public_status_badges'),8000,'Chargement des badges'),
   window.MAL_PAYMENTS_ENABLED===true?malRequestResult(sb.from('config').select('cle,valeur').in('cle',['airtel','orange']),8000,'Chargement de la configuration'):Promise.resolve({data:[],error:null})
  ]);
  if(!me||me.id!==uid||loadedUid!==uid)return;
  blocked=tasks[0].error?[]:(tasks[0].data||[]);
  blockedProfiles=tasks[1].error?[]:(tasks[1].data||[]);
  st={};(tasks[2].data||[]).forEach(function(x){st[x.user_id]=x});
  NUM='';ORANGE='';(tasks[3].data||[]).forEach(function(x){if(x.cle==='airtel')NUM=x.valeur||'';if(x.cle==='orange')ORANGE=x.valeur||''});
  if(tab==='home')malFastHomePending=false;
  if(tab==='home'||tab==='search')draw(true);
  if(!me||me.id!==uid||loadedUid!==uid)return;
  malDiscoveryExtrasReadyFor=uid;
  // Photo signing is non-critical and remains asynchronous; tab readiness never awaits this refresh.
  Promise.resolve(othersPhotos).catch(function(error){console.warn('Chargement différé des photos de découverte',error)});
 })();
 malDiscoveryExtrasPromise=task;
 return task.finally(function(){if(malDiscoveryExtrasPromise===task){malDiscoveryExtrasPromise=null;malDiscoveryExtrasUid=null}});
}
async function loadInternal(force){
 var uid=me&&me.id;if(!uid)return;var seq=++loadSeq;
 var keepWarmCache=!force&&loadedUid===uid&&profileListStatus==='ready'&&Date.now()-profilesLoadedAt<300000;
 if(keepWarmCache){sub();return;}
 var preserveCachedProfiles=loadedUid===uid&&profileListStatus==='ready';
 if(!preserveCachedProfiles){searchCursor=null;searchHasMore=false;searchLoadBusy=false;searchLoadError=false;searchLoadedUid=uid}
 if(!preserveCachedProfiles){
  mine=null;profileDraft={};ph=[];phUrls=[];priv={};privLoadFailed=false;profs=[];st={};blocked=[];blockedProfiles=[];
  profileListStatus='loading';loadedUid=null;profilesLoadedAt=0;
 }
 var profileColumns='id,username,prenom,age,genre,province_id,location_area_id,ville,commune,quartier,profession,bio,interets,photos,created_at,prompts,derniere_vue,avatar,profile_private';
 // Each critical profile read gets its own bounded retry instead of sharing a single startup deadline.
 async function retryProfileQuery(makeQuery,timeoutMs){
  var lastError=null,timeout=timeoutMs||5500;
  for(var attempt=0;attempt<2;attempt++){
   var timeoutId=null,controller=typeof AbortController!=='undefined'?new AbortController():null;
   try{
    var query=makeQuery();
    if(controller&&query&&typeof query.abortSignal==='function')query=query.abortSignal(controller.signal);
    var timeoutPromise=new Promise(function(resolve,reject){
     timeoutId=window.setTimeout(function(){
      if(controller)controller.abort();
      reject(new Error('Lecture Supabase interrompue après '+timeout+' ms.'));
     },timeout);
    });
    var result=await Promise.race([Promise.resolve(query),timeoutPromise]);
    if(timeoutId!==null){window.clearTimeout(timeoutId);timeoutId=null}
    if(!result.error)return result;
    lastError=result.error;
   }catch(error){
    if(timeoutId!==null)window.clearTimeout(timeoutId);
    if(controller&&!controller.signal.aborted)controller.abort();
    lastError=error;
   }
   if(attempt===0)await new Promise(function(resolve){window.setTimeout(resolve,250)});
  }
  return {data:null,error:lastError||new Error('Lecture du profil impossible après une nouvelle tentative.')};
 }
 // Read the member's own location once, then use it to rank the discovery feed at the database.
 var selfProfilePromise=retryProfileQuery(function(){return sb.from('profiles').select(profileColumns).eq('id',uid).maybeSingle()},5500);
 var discoveryListPromise=Promise.resolve(selfProfilePromise).then(async function(selfResult){
  if(seq!==loadSeq||!me||me.id!==uid)return {data:null,error:null,stale:true};
  var own=(selfResult&&!selfResult.error&&selfResult.data)||mine||(me.user_metadata||{});
  var provinceId=String(own.province_id||'').trim(),areaId=String(own.location_area_id||'').trim(),city=String(own.ville||'').trim(),commune=String(own.commune||'').trim();
  function safeLocation(value){return String(value||'').replace(/[,%()]/g,' ').replace(/\s+/g,' ').trim()}
  city=safeLocation(city);commune=safeLocation(commune);
  var jobs=[];
  function base(){return sb.from('profiles').select(profileColumns)}
  function ordered(query,pageLimit){return query.order('created_at',{ascending:false,nullsFirst:false}).order('id',{ascending:false}).limit(pageLimit||60)}
  if(areaId&&commune)jobs.push(function(limit){return retryProfileQuery(function(){return ordered(base().eq('location_area_id',areaId).eq('commune',commune),limit)},5500)});
  if(areaId)jobs.push(function(limit){return retryProfileQuery(function(){return ordered(base().eq('location_area_id',areaId),limit)},5500)});
  if(provinceId)jobs.push(function(limit){return retryProfileQuery(function(){return ordered(base().eq('province_id',provinceId),limit)},5500)});
  if(city&&commune)jobs.push(function(limit){return retryProfileQuery(function(){return ordered(base().eq('ville',city).eq('commune',commune),limit)},5500)});
  if(city)jobs.push(function(limit){return retryProfileQuery(function(){var q=base().eq('ville',city);if(commune)q=q.or('commune.neq.'+commune+',commune.is.null');return ordered(q,limit)},5500)});
  if(city)jobs.push(function(limit){return retryProfileQuery(function(){return ordered(base().or('ville.neq.'+city+',ville.is.null'),limit)},5500)});
  if(!jobs.length)jobs.push(function(limit){return retryProfileQuery(function(){return ordered(base(),limit)},5500)});
  var seen=Object.create(null),rows=[];
  for(var bucketIndex=0;bucketIndex<jobs.length&&rows.length<60;bucketIndex++){
   var bucket=await jobs[bucketIndex](60-rows.length);
   if(seq!==loadSeq||!me||me.id!==uid)return {data:null,error:null,stale:true};
   if(bucket&&bucket.error)return retryProfileQuery(function(){return ordered(base())},5500);
   (Array.isArray(bucket.data)?bucket.data:[]).forEach(function(profile){if(profile&&profile.id&&!seen[profile.id]){seen[profile.id]=1;rows.push(profile)}});
  }
  return {data:rows.slice(0,60),error:null};
 }).then(function(result){
  if(seq!==loadSeq||!me||me.id!==uid)return {data:null,error:null,stale:true};
  if(result.error){
   searchLoadError=true;if(!preserveCachedProfiles){searchCursor=null;searchHasMore=false;searchLoadedUid=uid}
   profileListStatus=preserveCachedProfiles?'ready':'error';
   if(!preserveCachedProfiles)profs=mine?[mine]:[];
   msg='Découverte momentanément indisponible. Ton profil personnel reste accessible.';
   console.warn('Liste de découverte indisponible',result.error);
  }else{
   var discoveryRows=Array.isArray(result.data)?result.data:[],discoveryTail=discoveryRows.length?discoveryRows[discoveryRows.length-1]:null;
   searchLoadedUid=uid;searchCursor=discoveryTail?{created_at:discoveryTail.created_at,id:discoveryTail.id}:null;searchHasMore=discoveryRows.length===60;searchLoadError=false;
   profs=discoveryRows.slice();
   profileListStatus='ready';
   if(mine&&!profs.some(function(p){return p&&p.id===uid}))profs.unshift(mine);
  }
  if(me&&me.id===uid)malFastHomePending=false;
  if(tab==='home'||tab==='search')draw(true);
  return result;
 }).catch(function(error){
  if(seq===loadSeq&&me&&me.id===uid){
   profileListStatus=preserveCachedProfiles?'ready':'error';
   if(!preserveCachedProfiles)profs=mine?[mine]:[];
   msg='Découverte momentanément indisponible. Ton profil personnel reste accessible.';
   console.warn('Chargement de la découverte interrompu',error);
   if(me&&me.id===uid)malFastHomePending=false;
   if(tab==='home'||tab==='search')draw(true);
  }
  return {data:null,error:error};
 });
 // The member profile is the critical path. Never make it wait for private metadata.
 var privateDataPromise=Promise.resolve().then(function(){return retryProfileQuery(function(){return sb.from('prives').select('nom_complet,adresse,telephone,prefs').eq('id',uid).maybeSingle()},5500)}).catch(function(error){return {data:null,error:error}});
 var self;
 try{self=await selfProfilePromise}
 catch(selfError){self={data:null,error:selfError}}
 if(seq!==loadSeq||!me||me.id!==uid)return;
 var q={data:priv||{},error:null};
 var cachedMine=mine,directMine=!self.error&&self.data?self.data:null;
 if(directMine)mine=directMine;
 else if(cachedMine)mine=cachedMine;
 else if(self.error){
  if(!malCanRecoverSignupProfileAfterReadError(me)){
   profileListStatus=preserveCachedProfiles?'ready':'error';
   msg='Impossible de charger ton profil pour le moment. Tes données enregistrées ne sont pas supprimées.';
   console.warn('Lecture du profil personnel impossible',self.error);
   if(tab==='me')draw(true);
   return;
  }
  // A transient read failure must not bypass the idempotent, owner-scoped
  // signup recovery below. save_my_profile validates auth.uid() and consent
  // metadata before creating only this member's missing profile.
  console.warn('Lecture du profil personnel impossible ; tentative de récupération sécurisée du profil initial',self.error);
 }
 // Reconcile the member's own row after the direct profile read settles.
 // The discovery request may finish first (or fail before mine is available).
 if(mine){
  var ownProfileIndex=profs.findIndex(function(p){return p&&p.id===uid});
  if(ownProfileIndex>=0)profs[ownProfileIndex]=mine;else profs.unshift(mine);
 }
 if(mine&&mine.avatar&&(mine.avatar.type==='pro-vector'||mine.avatar.type==='pro-photo')&&mine.avatar.config){var savedAvatar=Object.assign({},mine.avatar.config);if(savedAvatar.gender==='female')savedAvatar.gender='woman';if(savedAvatar.gender==='male')savedAvatar.gender='man';Object.keys(malAvatarState).forEach(function(k){if(savedAvatar[k]!==undefined)malAvatarState[k]=savedAvatar[k]})}malAvatarTouched=false;
 if(!mine){
  var signupMeta=me.user_metadata||{};
  if(pendingSignupPhoto&&pendingSignupEmail&&me.email===pendingSignupEmail)pendingProfileFile=pendingSignupPhoto;
  var created;
  try{
   created=await ensureSignupProfile(me,signupMeta);
  }catch(profileSetupError){
   if(seq!==loadSeq||!me||me.id!==uid)return;
   profileListStatus='error';
   msg='Impossible de finaliser ton profil pour le moment. Vérifie ta connexion puis réessaie.';
   console.warn('Création du profil après inscription interrompue',profileSetupError);
   if(tab==='home'||tab==='search'||tab==='me')draw(true);
   return;
  }
  if(seq!==loadSeq||!me||me.id!==uid)return;
  if(created){mine=created.profile;priv=created.privateData;profs.push(mine)}
 }
 if(q.error){msg='Impossible de charger tes informations privées : '+q.error.message;if(!preserveCachedProfiles)priv={};privLoadFailed=true}else{priv=q.data||{};privLoadFailed=false}if(typeof created!=='undefined'&&created)priv=created.privateData;
 if(mine){
  mine.prefs=priv.prefs||{};
  if(mine.profile_private){var pf=(priv.prefs&&priv.prefs.profile_private)||{};['age','genre','province_id','location_area_id','ville','commune','quartier','profession','bio','interets','prompts'].forEach(function(k){if(pf[k]!==undefined)mine[k]=pf[k]});if(Array.isArray(pf.photos))mine.photos=pf.photos.slice()}
  ph=(mine.photos||[]).slice();phUrls=(mine.photoUrls||[]).slice();profileEditing=false;
  var profileTarget=mine,profileUid=uid;Promise.resolve().then(function(){return resolveProfilePhotos(profileTarget)}).then(function(){if(seq===loadSeq&&me&&me.id===profileUid&&mine===profileTarget){ph=(mine.photos||[]).slice();phUrls=(mine.photoUrls||[]).slice();if(tab==='me')draw(true)}}).catch(function(e){console.warn('Chargement différé des photos du profil',e)});
 }else{
  profileEditing=true;
  var md=me.user_metadata||{};
  profileDraft={prenom:md.prenom||'',nom_complet:md.nom_complet||'',age:md.age||'',profession:md.profession||'',genre:md.genre||'H',province_id:md.province_id||null,location_area_id:md.location_area_id||null,ville:md.ville||'',commune:md.commune||'',quartier:md.quartier||'',bio:md.bio||'',interets:[],profile_visibility:md.profile_visibility||'public',relation_pref:md.relation_pref||'Amour'};
  if(pendingSignupPhoto&&pendingSignupEmail&&me.email===pendingSignupEmail){pendingProfileFile=pendingSignupPhoto;pendingProfilePreview=pendingSignupPreview}
 }
 loadedUid=uid;profilesLoadedAt=Date.now();if(tab==='me')draw(true);
 // Private metadata is optional for first paint; merge it after the profile is visible.
 privateDataPromise.then(function(result){
  if(seq!==loadSeq||!me||me.id!==uid)return;
  if(result&&result.error){msg='Certaines informations privées sont momentanément indisponibles.';privLoadFailed=true;console.warn('Lecture des informations privées différée impossible',result.error);if(tab==='me')draw(true);return}
  priv=result&&result.data||{};privLoadFailed=false;
  if(mine){
   mine.prefs=priv.prefs||{};
   if(mine.profile_private){
    var privateFields=(priv.prefs&&priv.prefs.profile_private)||{};
    var previousPhotos=Array.isArray(mine.photos)?mine.photos.slice():[];
    var privatePhotos=Array.isArray(privateFields.photos)?privateFields.photos.slice():null;
    var privatePhotosChanged=!!(privatePhotos&&(previousPhotos.length!==privatePhotos.length||previousPhotos.some(function(photo,index){return photo!==privatePhotos[index]})));
    ['age','genre','province_id','location_area_id','ville','commune','quartier','profession','bio','interets','prompts'].forEach(function(k){if(privateFields[k]!==undefined)mine[k]=privateFields[k]});
    if(privatePhotos){mine.photos=privatePhotos;if(privatePhotosChanged){mine.photoUrls=[];ph=privatePhotos.slice();phUrls=[];var privatePhotoTarget=mine,privatePhotoUid=uid;Promise.resolve().then(function(){return resolveProfilePhotos(privatePhotoTarget)}).then(function(){if(seq===loadSeq&&me&&me.id===privatePhotoUid&&mine===privatePhotoTarget){ph=(mine.photos||[]).slice();phUrls=(mine.photoUrls||[]).slice();if(tab==='me')draw(true)}}).catch(function(error){console.warn('Actualisation des photos privées du profil',error)})}}
   }
   if(tab==='me')draw(true);
  }
 }).catch(function(error){console.warn('Chargement différé des informations privées',error)});
 // Do not hold the profile screen while discovery, messages and secondary data load.
 var backgroundTimer=window.setTimeout(function(){
  if(seq!==loadSeq||!me||me.id!==uid||tab==='me')return;
  discoveryListPromise.then(function(){if(seq===loadSeq&&me&&me.id===uid&&tab!=='me')return malLoadDiscoveryExtras(uid)}).catch(function(err){if(seq===loadSeq)console.warn('Chargement secondaire Malachite',err)});
 },350);
 sub();
}
function malSignupChoiceFallback(){
  var couplePhoto="https://images.pexels.com/photos/32103487/pexels-photo-32103487/free-photo-of-happy-african-couple-enjoying-time-together-outdoors.jpeg?auto=compress&cs=tinysrgb&w=900";
  var professionalPhoto="https://images.pexels.com/photos/3869649/pexels-photo-3869649.jpeg?auto=compress&cs=tinysrgb&w=900";
 return `<main class="mb-page mb-choice-page"><nav class="mb-top"><button type="button" class="mb-back" onclick="mode='landing';draw(true)" aria-label="Retour">←</button><span class="mb-brand-mark">M</span><b>Malachite</b><span class="mb-top-spacer"></span><span class="mb-secure">✓ Inscription sécurisée</span></nav><section class="mb-choice-intro"><span class="mb-kicker">BIENVENUE SUR MALACHITE</span><h1>Deux espaces, deux univers.</h1><p>Choisis celui qui correspond à ta présence sur Malachite. Tes espaces personnel et professionnel restent séparés.</p></section><section class="mb-choice-grid"><article class="mb-choice-card mb-choice-personal"><div class="mb-choice-visual"><img src="${couplePhoto}" alt="Couple africain partageant un moment tendre" loading="eager" decoding="async" fetchpriority="high"><span class="mb-choice-photo-label">RENCONTRES · COMPLICITÉ · PARTAGE</span></div><div class="mb-choice-content"><span class="mb-kicker">AMOUR · AMITIÉ · RENCONTRES</span><h2>Crée ton compte de rencontre</h2><p>Rencontre de nouvelles personnes, trouve une belle complicité, fais-toi des amis et laisse place aux histoires sincères.</p><ul><li>Rencontres et affinités</li><li>Amour, amitié et échanges</li><li>Messages, appels et moments à partager</li></ul><button type="button" onclick="window.malContinuePersonalSignup?window.malContinuePersonalSignup():(window.malSignupChoiceResolved=true,mode='up',draw(true))">Créer mon compte de rencontre →</button></div></article><article class="mb-choice-card mb-choice-professional"><div class="mb-choice-visual"><img src="${professionalPhoto}" alt="Équipe de professionnelles africaines en réunion de travail" loading="eager" decoding="async" fetchpriority="high"><span class="mb-choice-photo-label">ENTREPRISES · COMMERCES · SERVICES</span></div><div class="mb-choice-content"><span class="mb-kicker">ENTREPRISE · COMMERCE · SERVICES</span><h2>Crée ton compte professionnel</h2><p>Donne de la visibilité à ton entreprise, présente tes produits ou services et trouve de nouveaux clients.</p><ul><li>Vitrine et catalogue de produits</li><li>Publications, photos et vidéos</li><li>Demandes clients et messagerie business</li></ul><div class="mb-choice-price"><b>ACCÈS DE DÉMONSTRATION</b><small> Gratuit pendant la phase de préparation · aucun paiement demandé.</small></div><button type="button" onclick="window.malBusinessBeginSignup?window.malBusinessBeginSignup():(window.malBusinessOpenAfterLogin=true,localStorage.setItem('malachite:business-signup-intent:v1','1'),window.malSignupChoiceResolved=true,mode='up',draw(true))">Créer mon compte professionnel →</button><button type="button" style="background:#fff;color:#174d3d;border-color:#cbd9cf;margin-top:8px" onclick="mode='business';draw(true)">Découvrir l’espace Business</button></div></article></section><p class="mb-choice-foot">Les deux espaces ont leurs propres fonctionnalités. Tu pourras découvrir les conditions professionnelles avant toute souscription.</p><div class="mb-choice-bottom-actions"><button type="button" class="mb-choice-return" onclick="mode='landing';draw(true)">⌂ Retour sur Malachite</button></div></main>`;
}
function authView(){
 if(mode==='signup-choice'||(mode==='up'&&!window.malSignupChoiceResolved))return window.malBusinessSignupChoice?window.malBusinessSignupChoice():malSignupChoiceFallback();
 if(mode==='business')return window.malBusinessLanding?window.malBusinessLanding():'<main class="mb-page"><section class="mb-review-state"><h2>Malachite Business</h2><p>La présentation professionnelle se charge…</p></section></main>';
 if(mode==='landing')return '<main class="ml-public-entry"><section class="ml-public-hero"><div class="ml-public-copy"><span class="ml-auth-kicker">MALACHITE · RDC</span><h1>Les rencontres sincères commencent <i>par une découverte.</i></h1><p>Rencontre de nouvelles personnes, partage des moments, rejoins des communautés et échange dans un univers unique. Explore Malachite avant de créer ton compte, à ton rythme.</p><div class="ml-public-actions"><button type="button" class="ml-public-primary" onclick="mode=\'in\';msg=\'\';draw()">J’ai déjà un compte <span>→</span></button><button type="button" class="ml-public-secondary" onclick="mode=\'up\';signupStep=1;signupDraft={};draw()">Créer mon compte</button></div><a class="ml-public-explore" href="#ml-public-features">Découvrir les fonctionnalités ↓</a></div><div class="ml-public-art ml-public-photo-stage" aria-hidden="true" style="position:relative;overflow:hidden;display:block"><img src="https://images.pexels.com/photos/32103487/pexels-photo-32103487/free-photo-of-happy-african-couple-enjoying-time-together-outdoors.jpeg?auto=compress&amp;cs=tinysrgb&amp;w=900" alt="" loading="eager" decoding="async" fetchpriority="high" style="position:absolute;left:14%;top:6%;width:72%;height:88%;object-fit:cover;object-position:center;border-radius:23px;box-shadow:0 14px 32px rgba(55,20,38,.2);z-index:1"><img src="https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=640&h=820&fit=crop&crop=faces&auto=format&q=75" alt="" loading="eager" decoding="async" style="position:absolute;left:2%;top:12%;width:29%;height:42%;object-fit:cover;border:4px solid #fff;border-radius:18px;transform:rotate(-7deg);box-shadow:0 12px 26px rgba(55,20,38,.2);z-index:2"><img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=640&h=820&fit=crop&crop=faces&auto=format&q=75" alt="" loading="eager" decoding="async" style="position:absolute;right:2%;bottom:10%;width:29%;height:42%;object-fit:cover;border:4px solid #fff;border-radius:18px;transform:rotate(7deg);box-shadow:0 12px 26px rgba(55,20,38,.2);z-index:3"></div></section><section id="ml-public-features" class="ml-public-features"><div class="ml-public-section-head"><span class="ml-auth-kicker">L’EXPÉRIENCE MALACHITE</span><h2>Un univers, plusieurs façons de se connecter.</h2><p>Rencontres, Stories, groupes, conversations et espace professionnel se retrouvent dans une seule expérience, pensée pour rester simple.</p></div><div class="ml-public-feature-grid"><article><span>01</span><b>Découvrir</b><p>Explore des profils, découvre de nouvelles personnes et ouvre la porte à une belle conversation.</p></article><article><span>02</span><b>Match</b><p>Quand l’intérêt est réciproque, une nouvelle connexion se crée naturellement.</p></article><article><span>03</span><b>Stories & moments</b><p>Partage des photos et vidéos de ton quotidien et découvre les moments des autres.</p></article><article><span>04</span><b>Communautés</b><p>Retrouve des groupes, échange des idées et partage tes centres d’intérêt.</p></article><article><span>05</span><b>Messages & appels</b><p>Écris directement depuis un profil, même sans Match. Commence par un premier message depuis un profil ; les appels audio et vidéo sont accessibles après un Match réciproque.</p></article><article><span>06</span><b>Business</b><p>Présente ton activité, tes produits ou tes services dans un espace professionnel dédié.</p></article></div></section><section class="ml-public-bottom"><div><span class="ml-auth-kicker">À TOI DE JOUER</span><h2>Prêt à faire connaissance&nbsp;?</h2><p>La création de compte est réservée aux personnes de 18 ans et plus.</p></div><button type="button" class="ml-public-primary" onclick="mode=\'up\';signupStep=1;signupDraft={};draw()">Rejoindre Malachite <span>→</span></button></section><section class="mal-business-public-entry"><div><span>VOUS ÊTES PROFESSIONNEL ?</span><b>Présentez votre activité, vos produits et vos services à de nouveaux clients.</b></div><button type="button" onclick="mode=\'business\';draw(true)">Découvrir Malachite Business →</button></section><p class="ml-public-foot">Respect · Confidentialité · Rencontres à ton rythme</p></main>';
 var up=mode==='up';
 var imgs=['https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=480&h=650&fit=crop&crop=faces&auto=format&q=65','https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=480&h=650&fit=crop&crop=faces&auto=format&q=65','https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=480&h=650&fit=crop&crop=faces&auto=format&q=65'];
 if(up){
  var step=signupStep||1,d=signupDraft||{},fields='';
  if(step===1)fields='<div class="mal-step-fields"><label>Nom affiché *<input id="suFirst" autocomplete="name" value="'+esc(d.prenom||'')+'" placeholder="Ex. Nadroj"></label><label>Nom d’utilisateur unique *<input id="suUsername" autocomplete="username" value="'+esc(d.username||'')+'" placeholder="Ex. nadroj_01"><small>3 à 24 caractères : lettres, chiffres et _</small></label><label>Adresse e-mail *<input id="suEmail" type="email" autocomplete="email" value="'+esc(d.email||'')+'" placeholder="exemple@email.com"></label><label>Mot de passe *<div style="display:flex;gap:6px;align-items:center"><input id="suPassword" type="password" autocomplete="new-password" value="'+esc(d.password||'')+'" placeholder="8 caractères minimum" style="flex:1;min-width:0"><button type="button" onclick="malTogglePassword(this)" aria-label="Afficher le mot de passe" style="white-space:nowrap;padding:9px 10px">Afficher</button></div></label><label>Confirmer le mot de passe *<div style="display:flex;gap:6px;align-items:center"><input id="suPasswordConfirm" type="password" autocomplete="new-password" value="'+esc(d.passwordConfirm||'')+'" placeholder="Répète ton mot de passe" style="flex:1;min-width:0"><button type="button" onclick="malTogglePassword(this)" aria-label="Afficher le mot de passe" style="white-space:nowrap;padding:9px 10px">Afficher</button></div></label></div>';
  if(step===2)fields='<div class="mal-step-fields"><div class="g2"><label>Âge *<input id="suAge" type="number" min="18" max="100" inputmode="numeric" value="'+esc(d.age||'')+'" placeholder="18 ans ou plus"></label><label>Je suis<select id="suGender"><option value="H" '+(d.genre!=='F'?'selected':'')+'>Un homme</option><option value="F" '+(d.genre==='F'?'selected':'')+'>Une femme</option></select></label></div><label>Téléphone <small>(facultatif, jamais utilisé pour se connecter)</small><input id="suPhone" type="tel" autocomplete="tel" inputmode="tel" value="'+esc(d.telephone||'')+'" placeholder="+243…"></label>'+malLocationMarkup('su',d.province_id,d.location_area_id,d.ville)+'<div class="g2"><label>Commune / secteur / chefferie<input id="suCommune" autocomplete="address-level3" maxlength="80" value="'+esc(d.commune||'')+'" placeholder="Ex. : Kampemba, secteur…"></label><label>Quartier / village (facultatif)<input id="suQuartier" maxlength="80" value="'+esc(d.quartier||'')+'" placeholder="Ex. : Bel-Air, village…"></label></div><small class="note">Choisis ta province et ta ville ou ton territoire. La commune, le secteur, la chefferie ou le quartier restent facultatifs. Aucune adresse précise ni position GPS n’est demandée.</small><label>Activité / profession<input id="suJob" autocomplete="organization-title" value="'+esc(d.profession||'')+'" placeholder="Étudiant, entrepreneur…"></label><label>Quelques mots sur toi<textarea id="suBio" rows="3" maxlength="300" placeholder="Ta personnalité, tes passions…">'+esc(d.bio||'')+'</textarea></label><div class="mal-relation"><b>Que recherches-tu ?</b><div class="mal-relation-grid">'+[['Amour','<i class=mi-heart aria-hidden=true></i>'],['Amitié','<i class=mi-users aria-hidden=true></i>'],['Rencontre','<i class=mi-sparkles aria-hidden=true></i>'],['Autre','<i class=mi-more aria-hidden=true></i>']].map(function(x){return '<label class="mal-relation-option"><input type="radio" name="suRelation" value="'+x[0]+'" '+((d.relation||'Amour')===x[0]?'checked':'')+'><span>'+x[1]+' '+x[0]+'</span></label>'}).join('')+'</div></div></div>';
  if(step===3)fields='<div class="mal-step-fields"><div class="mal-signup-photo"><div id="malSignupPreview" class="mal-signup-avatar" style="'+(pendingSignupPreview?'background-image:url('+pendingSignupPreview+')':'')+'">'+(pendingSignupPreview?'':(pendingSignupAvatar?'<i class=mi-user aria-hidden=true></i>':'<i class=mi-camera aria-hidden=true></i>'))+'</div><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center"><label class="btn">＋ Ajouter ma photo<input id="malSignupPhoto" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onchange="stageSignupPhoto(this)"></label><button type="button" class="btn" onclick="openMalAvatarBuilder(true)">'+(pendingSignupAvatar?'✦ Modifier mon avatar 3D':'✦ Créer un avatar 3D')+'</button></div><small id="malSignupPhotoHint">'+(pendingSignupAvatar?'Avatar 3D prêt · il sera affiché sur ton profil':(pendingSignupPhoto?'Photo prête à être enregistrée':'Photo facultative · ou crée un avatar 3D réaliste'))+'</small></div><div class="mal-signup-prompt" style="margin:14px 0"><label>Une question pour mieux te découvrir (facultatif)<select id="suPromptQuestion">'+PQ.map(function(q){return '<option'+(((Array.isArray(d.prompts)&&d.prompts[0]&&d.prompts[0].q)||PQ[0])===q?' selected':'')+'>'+esc(q)+'</option>'}).join('')+'</select><textarea id="suPromptAnswer" rows="2" maxlength="120" placeholder="Ta réponse en une phrase…">'+esc(Array.isArray(d.prompts)&&d.prompts[0]?d.prompts[0].a||'':'')+'</textarea></label><small class="note">Une réponse sincère aide les autres à engager la conversation.</small></div><div class="mal-welcome-copy"><span>BIENVENUE CHEZ MALACHITE</span><h2>Les belles histoires commencent par une rencontre.</h2><p>Découvre des personnes, échange avec respect et écris la suite. <i class=mi-heart aria-hidden=true></i></p><div class="mal-welcome-video"><video class="mal-welcome-video-player" poster="./assets/malachite-welcome-poster.svg" autoplay loop muted playsinline preload="metadata" aria-label="Animation de bienvenue MALACHITE"><source src="https://tscsmemsvgacqioncash.supabase.co/storage/v1/object/public/malachite-campaign-media/animation-accueil.mp4" type="video/mp4" media="'+(window.location.hostname==="famousnadroj-sys.github.io"?"all":"not all")+'">Ton navigateur ne peut pas lire cette vidéo.</video><button type="button" class="mal-welcome-video-sound" '+(window.location.hostname==="famousnadroj-sys.github.io"?"":"hidden")+' onclick="var v=this.parentNode.querySelector(&quot;video&quot;);v.muted=!v.muted;this.textContent=v.muted?&quot;Activer le son&quot;:&quot;Couper le son&quot;;">Activer le son</button></div></div><label class="mal-consent-row"><input id="malConsent" type="checkbox" '+(d.consent?'checked':'')+' onchange="signupConsentChanged(this)"><span>J’ai 18 ans ou plus et j’accepte les conditions d’utilisation et la politique de confidentialité.</span></label></div>';
  return '<main class="ml-auth-wrap mal-signup-shell"><section class="mal-signup-heading"><span class="ml-auth-kicker">'+(typeof malHasBusinessSignupIntent==='function'&&malHasBusinessSignupIntent()?'MALACHITE BUSINESS · COMPTE UNIQUE':'MALACHITE · RDC')+'</span><h1>'+(typeof malHasBusinessSignupIntent==='function'&&malHasBusinessSignupIntent()?'Créons ton accès professionnel.':'Une belle rencontre peut <i>tout changer.</i>')+'</h1><p id="malReferrerWelcome">'+(typeof malHasBusinessSignupIntent==='function'&&malHasBusinessSignupIntent()?'Tu crées d’abord ton identité Malachite habituelle. Après confirmation et connexion, ton espace professionnel s’ouvrira automatiquement. Aucun deuxième compte personnel ne sera créé.':(malReferralId?'Tu as été invité sur MALACHITE. Connecte-toi ou crée ton compte.':'Crée ton compte en trois étapes simples.'))+'</p><div class="mal-signup-photos"><img src="'+imgs[(step-1)%3]+'" alt="Portrait photographique"><img src="'+imgs[step%3]+'" alt="Portrait photographique"></div></section><section class="box ml-auth-card mal-step-card"><div class="seg"><button type="button" onclick="mode=\'in\';msg=\'\';draw()">Connexion</button><button type="button" class="sel">Inscription</button></div><div class="mal-step-progress"><span>ÉTAPE '+step+' SUR 3</span><b>'+['','Ton compte','Ton profil','Ta photo et bienvenue'][step]+'</b><div><i style="width:'+(step*33.333)+'%"></i></div></div><div class="mal-step-content">'+(typeof malHasBusinessSignupIntent==='function'&&malHasBusinessSignupIntent()?'<aside class="mal-business-signup-context" role="note" style="margin:0 0 14px;padding:13px 14px;border:1px solid #efc6d7;border-radius:14px;background:linear-gradient(135deg,#fff7fa,#fff);display:grid;gap:5px"><b style="font-size:11px;letter-spacing:.08em;color:#b52c62">ACCÈS PROFESSIONNEL · ÉTAPE 1/2</b><span style="font-size:14px;font-weight:700;color:#432637">Tu crées ton compte Malachite unique.</span><small style="font-size:12px;line-height:1.5;color:#76586a">Cette étape confirme ton identité et ta connexion. Ensuite, ton espace professionnel s’ouvrira automatiquement. Aucun deuxième compte personnel à créer.</small></aside>':'')+'<button type="button" class="ml-public-secondary" style="margin:0 0 14px;width:100%" onclick="mode=\'in\';msg=\'\';draw()">J’ai déjà un compte · Me connecter</button><div class="mal-step-kicker">0'+step+' · '+['','COMPTE','PROFIL','BIENVENUE'][step]+'</div><h2>'+['','Créons ton accès.','Faisons connaissance.','Bienvenue sur Malachite.'][step]+'</h2>'+fields+'<div class="mal-step-actions">'+(step>1?'<button type="button" onclick="signupBack()">← Retour</button>':'<button type="button" onclick="mode=\'in\';draw()">Annuler</button>')+(step<3?'<button type="button" class="b1" onclick="signupNext()">Continuer →</button>':'<button type="button" id="malFinishSignup" class="b1" onclick="auth()" '+(d.consent?'':'disabled')+'>Créer mon compte ♡</button>')+'</div><div class="err" id="ae">'+esc(msg)+'</div></div><p class="ml-auth-foot">Réservé aux personnes de 18 ans et plus. Tes coordonnées restent privées.</p></section></main>';
 }
 return '<main class="ml-auth-wrap"><section class="ml-auth-story"><span class="ml-auth-kicker">♡ MALACHITE · RDC</span><h1>Les belles rencontres commencent <i>ici.</i></h1><p>Une communauté pour faire des rencontres sincères, partout en République démocratique du Congo.</p><div class="ml-auth-promises"><span>♡ Rencontres sincères</span><span>⌕ Découvertes locales</span><span>✦ Respect &amp; confiance</span></div><div class="ml-portrait-scene"><div class="ml-portrait one"><img src="'+imgs[0]+'" alt="Portrait photographique"></div><div class="ml-portrait two"><img src="'+imgs[1]+'" alt="Portrait photographique"></div><div class="ml-portrait three"><img src="'+imgs[2]+'" alt="Portrait photographique"></div><div class="ml-portrait-note">Et si c’était le début de quelque chose ? <i class=mi-sparkles aria-hidden=true></i></div></div></section><section class="box list ml-auth-card"><div class="ml-auth-card-kicker">BIENVENUE À NOUVEAU</div><div><h2>Heureux de te revoir</h2><p class="ml-auth-sub">Connecte-toi avec ton e-mail ou ton nom d’utilisateur.</p></div><div class="seg"><button type="button" class="sel">Connexion</button><button type="button" onclick="mode=\'up\';signupStep=1;signupDraft={};msg=\'\';draw()">Inscription</button></div><label>E-mail ou nom d’utilisateur<input id="loginId" type="text" autocomplete="username" value="'+esc(loginPrefillEmail||'')+'" placeholder="ton@email.com ou ton_nom"></label><label>Mot de passe<div style="display:flex;gap:6px;align-items:center"><input id="pw" type="password" autocomplete="current-password" placeholder="Ton mot de passe" style="flex:1;min-width:0"><button type="button" onclick="malTogglePassword(this)" aria-label="Afficher le mot de passe" style="white-space:nowrap;padding:9px 10px">Afficher</button></div></label><button class="b1 big" onclick="auth()">Me connecter →</button><div class="err" id="ae">'+esc(msg)+'</div><p class="ml-auth-foot">Le téléphone est une information facultative de ton profil. Il ne sert pas à la connexion.</p></section></main>';
}
function clearFieldErrors(){
 document.querySelectorAll('.mal-field-error').forEach(function(x){x.remove()});
 document.querySelectorAll('[aria-invalid="true"]').forEach(function(x){x.removeAttribute('aria-invalid');x.style.borderColor=''});
}
function showFieldError(id,message){
 if(mode==='up'){var targetStep=/^(suFirst|suUsername|suEmail|suPassword|suPasswordConfirm)$/.test(id)?1:/^(suAge|suPhone)$/.test(id)?2:3;if(signupStep!==targetStep){signupStep=targetStep;draw()}}
 clearFieldErrors();var el=$(id);if(!el){msg=message;var ae=$('ae');if(ae)ae.textContent=message;return}
 el.setAttribute('aria-invalid','true');el.style.borderColor='#B42318';
 var host=el.closest('label')||el.parentElement,span=document.createElement('small');span.className='mal-field-error';span.textContent=message;host.appendChild(span);
 el.focus();el.scrollIntoView({behavior:'auto',block:'center'});
}
function signupCollect(){
 var d=signupDraft||{};
 if($('suFirst'))d.prenom=$('suFirst').value.trim();
 if($('suUsername'))d.username=$('suUsername').value.trim().toLowerCase();
 if($('suEmail'))d.email=$('suEmail').value.trim().toLowerCase();
 if($('suPhone'))d.telephone=$('suPhone').value.trim();
 if($('suPassword'))d.password=$('suPassword').value;
 if($('suPasswordConfirm'))d.passwordConfirm=$('suPasswordConfirm').value;
 if($('suAge'))d.age=$('suAge').value;
 if($('suGender'))d.genre=$('suGender').value;
 var signupLocation=malCollectLocation('su');d.province_id=signupLocation.province_id;d.location_area_id=signupLocation.location_area_id;d.ville=signupLocation.ville;
 if($('suCommune'))d.commune=$('suCommune').value.trim();
 if($('suQuartier'))d.quartier=$('suQuartier').value.trim();
 if($('suJob'))d.profession=$('suJob').value.trim();
 if($('suBio'))d.bio=$('suBio').value.trim();
 var promptQuestion=$('suPromptQuestion'),promptAnswer=$('suPromptAnswer');if(promptQuestion&&promptAnswer){var answer=promptAnswer.value.trim();d.prompts=answer?[{q:promptQuestion.value,a:answer}]:[]}
 var rel=document.querySelector('input[name="suRelation"]:checked');if(rel)d.relation=rel.value;
 if($('malConsent'))d.consent=$('malConsent').checked;
 signupDraft=d;
}
function signupConsentChanged(el){signupCollect();var b=$('malFinishSignup');if(b)b.disabled=!el.checked}
async function signupNext(){
 signupCollect();var d=signupDraft||{};clearFieldErrors();
 if(signupStep===1){
  if(!d.prenom)return showFieldError('suFirst','Indique le nom affiché sur ton profil.');
  if(!/^[a-z0-9_]{3,24}$/.test(d.username||''))return showFieldError('suUsername','3 à 24 caractères : lettres, chiffres ou _.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email||''))return showFieldError('suEmail','Saisis une adresse e-mail valide.');
  if((d.password||'').length<8)return showFieldError('suPassword','8 caractères minimum.');
  if(d.password!==d.passwordConfirm)return showFieldError('suPasswordConfirm','Les deux mots de passe ne correspondent pas.');
  var check=await malRequestResult(sb.functions.invoke('username-login',{body:{action:'check',username:d.username}}),10000,'Vérification du nom d’utilisateur');
  if(check.error||!check.data)return showFieldError('suUsername','Vérification impossible pour le moment. Réessaie.');
  if(!check.data.available)return showFieldError('suUsername','Ce nom est déjà utilisé. Choisis-en un autre.');
 }
 if(signupStep===2){
  var age=Number(d.age);
  if(!Number.isInteger(age)||age<18||age>100)return showFieldError('suAge','Malachite est réservé aux personnes de 18 ans et plus.');
  if(d.telephone&&!/^\+?[0-9\s().-]{7,20}$/.test(d.telephone))return showFieldError('suPhone','Vérifie le numéro ou laisse ce champ vide.');
  if(window.MALACHITE_DRC_LOCATIONS&&!d.province_id)return showFieldError('suProvince','Choisis ta province.');
  if(!d.ville)return showFieldError($('suVille')&&$('suVille').value==='__other__'?'suVilleOther':'suVille','Choisis ou indique ta ville ou ton territoire.');
 }
 signupStep=Math.min(3,signupStep+1);if(signupStep>=2)malWarmAvatarBuilder();msg='';draw();
}
function signupBack(){signupCollect();signupStep=Math.max(1,signupStep-1);msg='';draw()}
function stageSignupPhoto(el){var f=el.files&&el.files[0];if(!f)return;if(['image/jpeg','image/png','image/webp','image/gif'].indexOf(f.type)<0||f.size>5e6){var h=$('malSignupPhotoHint');if(h)h.textContent='Format non accepté ou fichier supérieur à 5 Mo.';el.value='';return}pendingSignupPhoto=f;if(pendingSignupPreview)URL.revokeObjectURL(pendingSignupPreview);pendingSignupPreview=URL.createObjectURL(f);var p=$('malSignupPreview');if(p){p.style.backgroundImage='url('+pendingSignupPreview+')';p.textContent=''}var hint=$('malSignupPhotoHint');if(hint)hint.textContent='Photo prête : elle sera ajoutée à ton profil après création du compte.'}
async function auth(){
 if(window.bz)return;window.bz=1;var unlock=function(){window.bz=0};msg='';clearFieldErrors();
 try{
  if(mode==='up'){
   signupCollect();var d=signupDraft||{},age=Number(d.age);
   if(signupStep!==3)throw new Error('Termine les trois étapes avant de créer ton compte.');
   if(!d.prenom)return showFieldError('suFirst','Indique ton nom affiché.');
   if(!d.username)return showFieldError('suUsername','Indique ton nom d’utilisateur.');
   if(!d.email)return showFieldError('suEmail','Indique ton adresse e-mail.');
   if(!Number.isInteger(age)||age<18||age>100)return showFieldError('suAge','Malachite est réservé aux personnes de 18 ans et plus.');
   if(!d.consent)return showFieldError('malConsent','Tu dois accepter les conditions pour créer ton compte.');
   pendingSignupEmail=d.email;pendingProfileFile=pendingSignupPhoto;pendingProfilePreview=pendingSignupPreview;
   var metadata={prenom:d.prenom,username:d.username,nom_complet:d.prenom,telephone:d.telephone||'',age:age,profession:d.profession||'',genre:d.genre||'H',province_id:d.province_id||null,location_area_id:d.location_area_id||null,ville:d.ville||'',commune:d.commune||'',quartier:d.quartier||'',bio:d.bio||'',prompts:d.prompts||[],profile_visibility:'public',relation_pref:d.relation||'Amour',malachite_consent:true,referrer_id:malReferralId||null};
   var r=await malBoundedRequest(sb.auth.signUp({email:d.email,password:d.password,options:{data:metadata}}),15000,'Création du compte');
   if(r.error)throw r.error;
   if(!r.data.session){
    loginPrefillEmail=d.email;mode='in';signupDraft={};msg='Compte créé. Vérifie ta boîte e-mail et clique sur le lien de confirmation. Ensuite, connecte-toi avec ton e-mail ou ton nom d’utilisateur.';
    draw();return;
   }
   me=r.data.user||me;signupDraft={};tab='home';msg='';if(pendingSignupAvatar){await load();await malAttachPendingSignupAvatar();pendingSignupAvatar=null;}
  }else{
   var ident=$('loginId')?$('loginId').value.trim():'',p=$('pw')?$('pw').value:'';
   if(!ident)return showFieldError('loginId','Saisis ton e-mail ou ton nom d’utilisateur.');
   if(!p)return showFieldError('pw','Saisis ton mot de passe.');
   if(ident.indexOf('@')>-1){
    var r=await malBoundedRequest(sb.auth.signInWithPassword({email:ident,password:p}),12000,'Connexion au compte');
    if(r.error)throw r.error;
   }else{
    var r=await malBoundedRequest(sb.functions.invoke('username-login',{body:{username:ident,password:p}}),12000,'Connexion avec le nom d’utilisateur');
    if(r.error||!r.data||!r.data.session)throw new Error(r.data&&r.data.error?r.data.error:(r.error&&r.error.message)||'Identifiants incorrects.');
    var set=await malBoundedRequest(sb.auth.setSession({access_token:r.data.session.access_token,refresh_token:r.data.session.refresh_token}),10000,'Ouverture de la session');
    if(set.error)throw set.error;
   }
   loginPrefillEmail='';tab='home';msg='';
  }
 }catch(err){
  var raw=err&&err.message?err.message:'Impossible de traiter cette demande.';
  if(/already registered|already exists|user already/i.test(raw))showFieldError('suEmail','Cette adresse e-mail est déjà utilisée. Connecte-toi ou utilise une autre adresse.');
  else if(/username|duplicate key|profiles_username/i.test(raw))showFieldError(mode==='up'?'suUsername':'loginId','Ce nom d’utilisateur est indisponible ou incorrect.');
  else if(mode==='in'&&malCallPreviewHost&&/invalid login credentials|invalid_credentials/i.test(raw))showFieldError('pw','Ton compte du site principal n’est pas présent dans cet environnement de test. Pour retrouver ton vrai compte, ouvre https://famousnadroj-sys.github.io/malachite/ . Pour tester cette préversion, crée un compte de test séparé.');
  else if(mode==='in')showFieldError('pw','E-mail/nom d’utilisateur ou mot de passe incorrect.');
  else{msg=raw;var ae=$('ae');if(ae)ae.textContent=msg}
 }finally{unlock()}
}
async function out(){try{var result=await malBoundedRequest(sb.auth.signOut(),8000,'Déconnexion');if(result&&result.error)throw result.error;if(window.malGroupsCleanup)window.malGroupsCleanup()}catch(error){console.warn('Déconnexion non confirmée',error);msg='Déconnexion impossible pour le moment. Réessaie.';draw(true)}}
function mascotHint(){return '<aside class="mascot-hint" aria-label="Conseil Malachite"><div class="mascot" role="img" aria-label="Mascotte Malachite"><i class="eyes"></i><i class="smile"></i><span class="heart"><i class=mi-heart aria-hidden=true></i></span></div><div><b>Un petit conseil de Malachite</b><div class="note">Prends le temps de découvrir les personnes et reste toi-même. Les belles rencontres commencent par une conversation sincère.</div></div></aside>'}
var malDiscoverVisibleCount=6;
function malDiscoverOrderedProfiles(){
 var rows=others().slice(),meta=(me&&me.user_metadata)||{};
 var ownCity=nz(malDiscoveryLaunchCity((mine&&mine.ville)||meta.ville||'')),ownCommune=nz((mine&&mine.commune)||meta.commune||'');
 function priority(p){
  var city=nz(p.ville||''),commune=nz(p.commune||'');
  if(ownCity&&ownCommune&&commune&&commune===ownCommune&&city===ownCity)return 0;
  if(ownCity&&city===ownCity)return 1;
  return 2;
 }
 rows.sort(function(a,b){
  var rank=priority(a)-priority(b);
  if(rank)return rank;
  var boost=(!!(st[b.id]||{}).boost_active?1:0)-(!!(st[a.id]||{}).boost_active?1:0);
  if(boost)return boost;
  return String(b.created_at||'').localeCompare(String(a.created_at||''));
 });
 return rows;
}
function malDiscoverShowMore(){
 malDiscoverVisibleCount+=24;
 draw(true);
}
function malDiscoverGroupedCards(rows){
 // Une seule rangée horizontale, limitée aux six profils choisis par home().
 return '<div class="mal-discover-swipe-hint" role="note"><span aria-hidden="true">↔</span> Fais défiler horizontalement pour découvrir d’autres profils</div><div class="mal-discover-preview-grid" aria-label="Six profils à découvrir">'+rows.slice(0,6).map(discoverCard).join('')+'</div>';
}
function discoverCard(p){
 var locked=!!p.profile_private,photos=locked?[]:(p.photoUrls||[]).filter(Boolean),avatarCover=!locked&&!!(p.avatar&&p.avatar.type==='humanforge-3d'&&p.avatar.imageUrl),cover=(avatarCover&&p.avatar.imageUrl)||photos[0]||'';
 var coverRecovery=avatarCover?' onerror="malRefreshAvatar(this,this.dataset.profileId)"':' onerror="malRefreshProfilePhoto(this,this.dataset.profileId,0)"';
 var coverContent=locked?'<span>'+esc((p.prenom||'M')[0])+'</span>':cover?'<img data-profile-id="'+esc(p.id)+'" class="mal-discover-cover" src="'+esc(cover)+'" alt="Photo de profil de '+esc(p.prenom||'membre')+'" loading="lazy" decoding="async"'+coverRecovery+'>':(p.avatar&&p.avatar.type==='pro-vector'?'<div class="mal-discover-avatar">'+malAvatarSvg(p.avatar.config)+'</div>':(p.avatar&&p.avatar.emoji?'<span>'+esc(p.avatar.emoji)+'</span>':'<span>'+esc((p.prenom||'M')[0])+'</span>'));
 return '<article class="mal-discover-card" onclick="viewProf(\''+p.id+'\')"><div class="mal-discover-photo">'+coverContent+(!locked&&online(p)?'<i>● En ligne</i>':'')+'</div><div class="mal-discover-info"><b>'+esc(p.prenom||'Membre')+(locked?'':(p.age?', '+esc(p.age):''))+'</b><small>'+(locked?'Profil privé':(p.profession?esc(p.profession)+' · ':'')+esc(p.commune||p.ville||'Localisation non précisée'))+'</small><div><button type="button" onclick="event.stopPropagation();viewProf(\''+p.id+'\')">Profil</button><button type="button" class="b1" onclick="event.stopPropagation();talk(\''+p.id+'\')">Écrire</button></div></div></article>';
}
window.malSocialBridge={client:function(){return sb},user:function(){return me}};
function malCommunityFeed(rows){
 var entries=(Array.isArray(rows)?rows:[]).filter(function(p){
  return p&&!p.profile_private&&Array.isArray(p.prompts)&&p.prompts.some(function(x){return x&&typeof x.q==='string'&&typeof x.a==='string'&&x.q.trim()&&x.a.trim()});
 }).sort(function(a,b){return String(b.created_at||'').localeCompare(String(a.created_at||''))}).slice(0,3);
 if(!entries.length)return '<section class="mal-community-feed"><div class="mal-community-feed-head"><span class="ml-auth-kicker">LE FIL MALACHITE</span><h2>Les premières histoires commencent ici.</h2><p>Les présentations partagées par les membres de la communauté apparaîtront ici.</p></div><div class="mal-community-feed-empty">Complète tes questions-réponses dans ton profil pour donner aux autres une belle occasion de venir te parler.</div><button type="button" class="mal-community-feed-cta" onclick="go(\'me\')">Compléter mon profil <span aria-hidden="true">→</span></button></section>';
 return '<section class="mal-community-feed" aria-label="Fil de la communauté"><div class="mal-community-feed-head"><div><span class="ml-auth-kicker">LE FIL MALACHITE</span><h2>Un peu de personnalité, beaucoup de possibilités.</h2><p>Des réponses et des présentations publiques pour engager une conversation autrement qu’avec un simple « salut ».</p></div><button type="button" class="mal-community-feed-more" onclick="qreset()">Explorer les profils →</button></div><div class="mal-community-feed-list">'+entries.map(function(p){
  var prompt=p.prompts.filter(function(x){return x&&typeof x.q==='string'&&typeof x.a==='string'&&x.q.trim()&&x.a.trim()})[0];
  var photo=Array.isArray(p.photoUrls)?p.photoUrls.filter(Boolean)[0]:'';
  var age=p.age?(', '+esc(p.age)):'';
  return '<article class="mal-community-post"><button type="button" class="mal-community-post-person" onclick="viewProf(\''+esc(p.id)+'\')">'+(photo?'<img src="'+esc(photo)+'" alt="" loading="lazy" decoding="async">':'<span>'+esc((p.prenom||'M').slice(0,1))+'</span>')+'<span><b>'+esc(p.prenom||'Membre')+age+'</b><small>'+esc(p.ville||'Membre de la communauté')+'</small></span></button><div class="mal-community-post-copy"><small>'+esc(prompt.q)+'</small><p>'+esc(prompt.a)+'</p></div><div class="mal-community-post-actions"><span>Une présentation de la communauté</span><button type="button" onclick="talk(\''+esc(p.id)+'\')">Engager la conversation <span aria-hidden="true">→</span></button></div></article>';
 }).join('')+'</div></section>';
}
function home(){
 var o=malDiscoverOrderedProfiles(),count=profileListStatus==='ready'?Math.min(o.length,6):'—';
 var visible=o.slice(0,6);
 var profileCards=profileListStatus==='error'?'<div class="box mal-empty-state"><b>Profils momentanément indisponibles</b><p class="note">Vérifie ta connexion puis réessaie.</p><button class="b1" type="button" onclick="load().then(function(){draw(true)})">Réessayer</button></div>':profileListStatus==='ready'?(o.length?malDiscoverGroupedCards(visible):'<div class="box mal-empty-state"><b>La communauté se développe.</b><p class="note">Il n’y a pas encore de profil disponible. Reviens bientôt ou élargis ta recherche.</p><button type="button" onclick="qreset()">Ouvrir la recherche</button></div>'):'<div class="box mal-empty-state"><b>Chargement des profils…</b><p class="note">Les membres disponibles apparaîtront ici.</p></div>';
 return '<section class="mal-discover-top"><div><span class="ml-auth-kicker">MALACHITE · RENCONTRES EN RDC</span><h1>Et si cette rencontre <i>changeait quelque chose ?</i></h1><p>Découvre des personnes près de toi, laisse parler ta personnalité et commence une conversation à ton rythme.</p><div class="mal-discover-hero-actions"><button type="button" class="b1" onclick="qreset()">Trouver une personne <span aria-hidden="true">→</span></button><button type="button" onclick="go(\'match\')">Voir mes Matchs</button></div></div><div class="mal-discover-count"><b>'+count+'</b><small>'+(profileListStatus==='ready'?'membres visibles':profileListStatus==='error'?'à recharger':'chargement')+'</small></div></section><button type="button" class="mal-discover-search-link" onclick="qreset()"><span aria-hidden="true">⌕</span><span>Une ville, une passion, un prénom…</span><b aria-hidden="true">→</b></button><section class="mal-discover-section"><div class="mal-discover-section-head"><div><span class="ml-auth-kicker">DES VISAGES, DE VRAIES PERSONNES</span><h2>Quelques profils à découvrir</h2><p>La sélection commence près de toi et s’ouvre à toute la communauté.</p></div></div>'+profileCards+'<div class="mal-discover-all"><div><b>Envie d’explorer davantage ?</b><small>Retrouve tous les profils accessibles et affine ta recherche.</small></div><button type="button" class="b1" onclick="qreset()">Voir tous les profils <span aria-hidden="true">→</span></button></div><div class="mal-discover-footer"><span>La sélection reste courte sur cette page.</span><span>La recherche complète parcourt les profils accessibles, par pages.</span></div></section><section class="mal-discover-gallery" aria-label="Photographies MALACHITE"><div class="mal-discover-gallery-intro"><span class="ml-auth-kicker">L’ESPRIT MALACHITE</span><p>Rencontres, complicité, amitié et famille.</p></div><div class="mal-discover-photo-strip" aria-label="Moments photographiés de la communauté"><img src="https://images.pexels.com/photos/32103487/pexels-photo-32103487/free-photo-of-happy-african-couple-enjoying-time-together-outdoors.jpeg?auto=compress&amp;cs=tinysrgb&amp;w=900" alt="Couple africain partageant un moment complice" loading="eager" decoding="async"><img src="https://images.pexels.com/photos/9705741/pexels-photo-9705741.jpeg?auto=compress&amp;cs=tinysrgb&amp;w=900" alt="Couple africain riant ensemble" loading="lazy" decoding="async"><img src="https://images.pexels.com/photos/3869649/pexels-photo-3869649.jpeg?auto=compress&cs=tinysrgb&w=900" alt="Amis réunis en plein air" loading="lazy" decoding="async"><img src="https://images.pexels.com/photos/9705732/pexels-photo-9705732.jpeg?auto=compress&amp;cs=tinysrgb&amp;w=900" alt="Famille partageant un moment chaleureux" loading="lazy" decoding="async"></div></section><div id="malSocialFeedMount"></div>'+malCommunityFeed(o)+'<section class="mal-discover-how"><div><span class="ml-auth-kicker">SIMPLE ET NATUREL</span><h2>La rencontre, sans pression.</h2><p>Tu peux aimer un profil, écrire directement ou attendre un choix réciproque pour créer un Match.</p></div><div class="mal-discover-how-actions"><button type="button" onclick="go(\'match\')">Comprendre Match →</button><button type="button" onclick="go(\'chat\')">Mes conversations</button></div></section><div class="mal-invite-row"><div><b>Une belle rencontre peut commencer par une invitation.</b><small>Fais découvrir Malachite à une personne de confiance.</small></div><button type="button" onclick="if(window.malShareOpen)window.malShareOpen()">Inviter</button></div>';
}
function matchPage(){return '<section class="mal-discover-top mal-match-page-head"><div><span class="ml-auth-kicker">MALACHITE · RENCONTRES</span><h1>Et si une belle rencontre <i>commençait ici ?</i></h1><p>Découvre des personnes qui partagent tes envies. Un Match apparaît lorsque chacun clique sur J’aime. Pour écrire sans attendre, ouvre un profil dans Découvrir et touche « Écrire ».</p></div></section>'+matchExperience()+'<p class="mal-match-privacy-note">Tes préférences et tes choix restent liés à ton compte.</p>';}
function prof(id){return profs.filter(function(p){return p.id==id})[0]}
async function loadChat(){
 var uid=me&&me.id;if(!uid)return;
 var current=open,key=current||'__conversation_list__';
 if(chatLoadBusyKeys[key]){chatLoadQueuedKeys[key]=true;return}
 chatLoadBusyKeys[key]=true;
 if(!current){chatListGeneration++;chatListCursorId='';chatListHasMore=false;chatListLoadMoreBusy=false;chatListLoadMoreError=false;chatListLoading=true;chatListLoadError=false;if(tab==='chat')draw(true);}
 var listGeneration=chatListGeneration,listNavGeneration=malNavigationGeneration;
 var firstLoad=!!current&&chatCursorFor!==current;
 try{
  if(tab!=='chat')return;
  if(current){
   if(current===me.id){open=null;chatCursorFor=null;chatCursorId=0;chatBeforeId=0;chatHasOlder=false;msgs=[];lastSig='';msg='Tu ne peux pas ouvrir une conversation avec ton propre compte.';draw(true);return}
   if(firstLoad){
    chatCursorFor=current;chatCursorId=0;chatBeforeId=0;chatHasOlder=false;msgs=[];lastSig='';blockedCheckedFor=null;blockedCurrent=false;chatInitialLoading=true;
   }
   var blockedTask=null;
   if(blockedCheckedFor!==current){
    blockedCheckedFor=current;
    blockedTask=malChatRequest(sb.rpc('is_blocked_with',{p_other:current}),8000).then(function(bx){
     if(!me||me.id!==uid||open!==current||tab!=='chat')return;
     blockedCurrent=!bx.error&&!!bx.data;
     document.querySelectorAll('.mal-chat-call-action').forEach(function(button){button.disabled=!mutual||blockedCurrent});
     if(blockedCurrent){var bar=document.querySelector('.sendbar');if(bar)bar.innerHTML='<div class="note"><i class=mi-ban aria-hidden=true></i> Envoi de messages et médias désactivé pour cette conversation.</div>'}
    }).catch(function(error){console.warn('Vérification du blocage',error)});
   }
   var query=sb.from('messages').select('id,de,a,texte,created_at,media_type,media_url').or('and(de.eq.'+uid+',a.eq.'+current+'),and(de.eq.'+current+',a.eq.'+uid+')');
   if(firstLoad)query=query.order('id',{ascending:false}).limit(60);
   else query=query.gt('id',chatCursorId).order('id',{ascending:true}).limit(100);
   var r=await malChatRequest(query,12000);
   if(!me||me.id!==uid||open!==current||tab!=='chat')return;
   if(r.error)throw r.error;
   var incoming=r.data||[];
   if(firstLoad)incoming.reverse();
   var known=Object.create(null);msgs.forEach(function(m){if(m.id!=null)known[String(m.id)]=1});
   var fresh=[],mediaRows=[];
   incoming.forEach(function(row){
    if(row.id!=null&&known[String(row.id)])return;
    var pendingIndex=msgs.findIndex(function(m){return m._pending&&m.media_url&&m.media_url===row.media_url&&m.de===row.de});
    if(pendingIndex>=0){
     var pending=msgs[pendingIndex];row.display_url=pending.display_url||'';row._local_preview=pending._local_preview||pending.display_url||'';msgs[pendingIndex]=row;
    }else fresh.push(row);
    if(row.id!=null)known[String(row.id)]=1;
    if(row.media_url)mediaRows.push(row);
   });
   if(firstLoad){
    msgs=msgs.concat(fresh).sort(function(a,b){return Number(a.id)-Number(b.id)});
    chatInitialLoading=false;
    chatCursorId=msgs.reduce(function(max,m){return Math.max(max,Number(m.id)||0)},0);
    chatBeforeId=msgs.length?(Number(msgs[0].id)||0):0;
    chatHasOlder=incoming.length===60;
    lastSig='';draw(true);
   }else if(fresh.length){
    msgs=msgs.concat(fresh).sort(function(a,b){return Number(a.id)-Number(b.id)});
    appendChatRows(fresh);
   }
   var maxId=chatCursorId;
   incoming.forEach(function(m){var n=Number(m.id);if(Number.isFinite(n)&&n>maxId)maxId=n});
   chatCursorId=maxId;
   if(mediaRows.length){
    // Priorité aux photos des messages les plus récents, visibles en bas du fil.
    var priorityMedia=firstLoad?mediaRows.slice(-12):mediaRows;
    var deferredMedia=firstLoad?mediaRows.slice(0,-12):[];
    resolveMessagesMedia(priorityMedia).then(function(){if(me&&me.id===uid&&open===current&&tab==='chat')patchMessageMedia(priorityMedia)}).catch(function(error){console.warn('Chargement prioritaire des médias',error)});
    if(deferredMedia.length)setTimeout(function(){if(me&&me.id===uid&&open===current&&tab==='chat')resolveMessagesMedia(deferredMedia).then(function(){if(me&&me.id===uid&&open===current&&tab==='chat')patchMessageMedia(deferredMedia)}).catch(function(error){console.warn('Chargement différé des médias',error)})},450);
   }
   if(firstLoad||fresh.length){markSeen(current);updNav();markIncomingReceipts(incoming,document.visibilityState==='visible').catch(function(e){console.warn('Statut de lecture',e)})}
   loadReceiptsForRows(fresh).catch(function(e){console.warn('Statut des messages envoyés',e)});
   
   if(firstLoad){
    Promise.all([malChatRequest(sb.from('avis_match').select('ok').eq('autre',current).maybeSingle(),8000),malChatRequest(sb.rpc('est_match',{p_autre:current}),8000)]).then(async function(checks){
     if(!me||me.id!==uid||open!==current||tab!=='chat')return;
     av2=checks[0].data?checks[0].data.ok:null;mutual=!!checks[1].data;ct=null;
     if(mutual){ensureMatchNotice(current).catch(function(){});var cc=await malChatRequest(sb.rpc('contact_de',{p_autre:current}),8000);if(!me||me.id!==uid||open!==current||tab!=='chat')return;ct=cc.data&&cc.data[0]?cc.data[0]:null}
     var match=$('chatMatchBox');if(match)match.innerHTML=matchBox();document.querySelectorAll('.mal-chat-call-action').forEach(function(button){button.disabled=!mutual||blockedCurrent});
    }).catch(function(error){console.warn('Chargement des informations de match',error)});
   }
  }else{
   chatCursorFor=null;chatCursorId=0;chatBeforeId=0;chatHasOlder=false;chatInitialLoading=false;
   var c=await malChatRequest(sb.from('messages').select('id,de,a,texte,created_at,media_type').or('de.eq.'+uid+',a.eq.'+uid).order('id',{ascending:false}).limit(200),12000);
   if(!me||me.id!==uid||tab!=='chat'||open||listGeneration!==chatListGeneration||listNavGeneration!==malNavigationGeneration)return;
   if(c.error)throw c.error;
   var messageRows=Array.isArray(c.data)?c.data:[];
   // Keep unread counts in sync even when Messages opens before background polling.
   malMergeInboxMessages(messageRows,uid);updNav();
   chatListCursorId=messageRows.length?String(messageRows[messageRows.length-1].id):'';chatListHasMore=messageRows.length===200;chatListLoadMoreError=false;
   chatListLoading=false;chatListLoadError=false;
   var seen=Object.create(null);convs=[];
   messageRows.forEach(function(m){var other=m.de===uid?m.a:m.de;if(!seen[other]){seen[other]=1;convs.push({o:other,t:m.texte,at:m.created_at,me:m.de===uid})}});
   var sig=JSON.stringify(convs.slice(0,100).map(function(x){return [x.o,x.at,x.t]}));
   if(sig!==lastSig)lastSig=sig;
   draw(true);
   if(convs.length)malHydrateChatProfiles(convs.map(function(x){return x.o}),uid,listGeneration,listNavGeneration);
  }
 }catch(error){
  console.warn('Chargement de conversation Malachite',error);
  if(me&&me.id===uid&&!current&&tab==='chat'&&!open&&listGeneration===chatListGeneration&&listNavGeneration===malNavigationGeneration){chatListLoading=false;chatListLoadError=true;draw(true)}
  if(me&&me.id===uid&&open===current&&tab==='chat'&&firstLoad){chatCursorFor=null;chatCursorId=0;chatBeforeId=0;chatHasOlder=false;chatInitialLoading=false;msg='Impossible de charger les messages pour le moment. Réessaie.';draw(true)}
 }finally{
  if(me&&me.id===uid&&!current&&listGeneration===chatListGeneration&&listNavGeneration===malNavigationGeneration)chatListLoading=false;
  delete chatLoadBusyKeys[key];
  if(chatLoadQueuedKeys[key]){delete chatLoadQueuedKeys[key];if(tab==='chat'&&open===current)loadChat()}
 }
}

async function malHydrateChatProfiles(ids,uid,listGeneration,navGeneration){
 var unique=[],seen=Object.create(null);
 (ids||[]).forEach(function(id){if(id&&!seen[id]){seen[id]=1;unique.push(id)}});
 if(!unique.length)return;
 var chunks=[];for(var i=0;i<unique.length;i+=40)chunks.push(unique.slice(i,i+40));
 var results=await Promise.allSettled(chunks.map(function(batch){return malChatRequest(sb.from('profiles').select('id,username,prenom,age,genre,province_id,location_area_id,ville,commune,quartier,profession,bio,interets,photos,created_at,prompts,derniere_vue,avatar,profile_private').in('id',batch),10000)}));
 if(!me||me.id!==uid||tab!=='chat'||open||listGeneration!==chatListGeneration||navGeneration!==malNavigationGeneration)return;
 var byId=Object.create(null),successful=Object.create(null),fresh=[];
 results.forEach(function(item,index){
  if(item.status!=='fulfilled'||item.value.error){console.warn('Profil de conversation indisponible',item.status==='fulfilled'?item.value.error:item.reason);return}
  chunks[index].forEach(function(id){successful[id]=1});
  (item.value.data||[]).forEach(function(p){if(p&&p.id)byId[p.id]=p});
 });
 var hidden=Object.create(null);
 Object.keys(successful).forEach(function(id){if(!byId[id])hidden[id]=1});
 profs=profs.filter(function(p){return !p||!hidden[p.id]});
 Object.keys(byId).forEach(function(id){
  var p=byId[id],index=profs.findIndex(function(existing){return existing&&existing.id===id});
  if(index>=0)profs[index]=p;else profs.push(p);
  fresh.push(p);
 });
 if(hidden&&Object.keys(hidden).length||fresh.length)draw(true);
 if(fresh.length)resolveProfilePhotosBatch(fresh).then(function(){if(me&&me.id===uid&&tab==='chat'&&!open&&listGeneration===chatListGeneration&&navGeneration===malNavigationGeneration)draw(true)}).catch(function(error){console.warn('Photos des correspondants',error)});
}
async function loadMoreChatList(){
 if(chatListLoadMoreBusy||!chatListHasMore||!chatListCursorId||!me||tab!=='chat'||open)return;
 var uid=me.id,cursor=chatListCursorId,listGeneration=chatListGeneration,navGeneration=malNavigationGeneration;
 chatListLoadMoreBusy=true;chatListLoadMoreError=false;draw(true);
 try{
  var result=await malChatRequest(sb.from('messages').select('id,de,a,texte,created_at,media_type').or('de.eq.'+uid+',a.eq.'+uid).lt('id',cursor).order('id',{ascending:false}).limit(200),12000);
  if(!me||me.id!==uid||tab!=='chat'||open||listGeneration!==chatListGeneration||navGeneration!==malNavigationGeneration)return;
  if(result.error)throw result.error;
  var incoming=Array.isArray(result.data)?result.data:[],seen=Object.create(null),fresh=[];
  malMergeInboxMessages(incoming,uid);updNav();
  convs.forEach(function(row){seen[row.o]=1});
  incoming.forEach(function(m){var other=m.de===uid?m.a:m.de;if(!seen[other]){seen[other]=1;var row={o:other,t:m.texte,at:m.created_at,me:m.de===uid};convs.push(row);fresh.push(row)}});
  if(incoming.length)chatListCursorId=String(incoming[incoming.length-1].id);
  chatListHasMore=incoming.length===200;chatListLoadMoreError=false;
  draw(true);
  if(fresh.length)malHydrateChatProfiles(fresh.map(function(x){return x.o}),uid,listGeneration,navGeneration);
 }catch(error){
  if(me&&me.id===uid&&tab==='chat'&&!open&&listGeneration===chatListGeneration&&navGeneration===malNavigationGeneration){chatListLoadMoreError=true;console.warn('Chargement des anciennes conversations',error)}
 }finally{
  if(me&&me.id===uid&&tab==='chat'&&!open&&listGeneration===chatListGeneration&&navGeneration===malNavigationGeneration){chatListLoadMoreBusy=false;draw(true)}
 }
}

async function insertChatMessage(payload,targetOverride){
 var target=targetOverride||open,uid=me&&me.id;
 if(!uid||!target)throw new Error('conversation_introuvable');
 if(target===uid)throw new Error('self_message_blocked');
 var safePayload=Object.assign({de:uid,a:target},payload||{});
 var temp={id:'pending-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),de:me.id,a:target,texte:safePayload.texte||'',media_type:safePayload.media_type||null,media_url:safePayload.media_url||null,created_at:new Date().toISOString(),_pending:true};
 if(open===target){msgs.push(temp);appendChatRows([temp])}
 try{
  var result=await malChatRequest(sb.from('messages').insert(safePayload).select('*').single(),15000);
  if(result.error)throw result.error;
  var row=result.data;
  if(!me||me.id!==uid||open!==target)return row;
  msgs=msgs.filter(function(m){return m.id!==temp.id&&(!row.id||String(m.id)!==String(row.id))});
  msgs.push(row);
  msgs.sort(function(a,b){return new Date(a.created_at)-new Date(b.created_at)||Number(a.id||0)-Number(b.id||0)});
  if(row.created_at&&(!chatCursor||new Date(row.created_at)>new Date(chatCursor)))chatCursor=row.created_at;
  chatCursorId=Math.max(chatCursorId,Number(row.id)||0);
  var pendingNode=document.querySelector('[data-message-id="'+temp.id+'"]');
  if(pendingNode){var holder=document.createElement('div');holder.innerHTML=bub(row,msgs.indexOf(row));if(holder.firstElementChild)pendingNode.replaceWith(holder.firstElementChild)}else appendChatRows([row]);
  if(row.media_url)resolveMessageMedia(row).then(function(){if(open===target)patchMessageMedia([row])}).catch(function(){});
  return row;
 }catch(error){
  if(me&&me.id===uid&&open===target){msgs=msgs.filter(function(m){return m.id!==temp.id});var pendingNode=document.querySelector('[data-message-id="'+temp.id+'"]');if(pendingNode)pendingNode.remove();}
  throw error;
 }
}
async function snd(){
 var input=$('mi'),raw=input?input.value.trim():'';
 if(!raw||!open||chatSending)return;
 var target=open,wasFocused=!!(input&&document.activeElement===input);
 if(target===me.id){msg='Tu ne peux pas envoyer un message à ton propre compte.';var err=$('chatSendError');if(err){err.textContent=msg;err.hidden=false}return}
 var t=replyDraft?'↪ '+replyDraft.name+' : '+replyDraft.text+'\n'+raw:raw;
 chatSending=true;msg='';
 if(input){input.value='';input.disabled=true}
 try{
  await insertChatMessage({de:me.id,a:target,texte:t});
  if(open===target){replyDraft=null;var preview=document.querySelector('.reply-preview');if(preview)preview.remove()}
 }catch(e){
  if(open===target){
   msg=e.message==='self_message_blocked'?'Tu ne peux pas t’envoyer un message à toi-même.':
    /limite_gratuite/.test(e.message)?'Tu as atteint la limite de 15 nouvelles conversations initiées aujourd’hui.':
    e.message==='conversation_bloquee'?'Cette conversation est bloquée.':
    /row-level security|42501|403/i.test(e.message)?'Envoi refusé : vérifie que tu as ouvert la conversation du bon membre.':
    'Message non envoyé : '+(e.message||'erreur inconnue');
   var err=$('chatSendError');if(err){err.textContent=msg;err.hidden=false}
   var restored=$('mi');
   if(restored){restored.value=raw;restored.focus();restored.setSelectionRange(raw.length,raw.length)}
  }
 }finally{
  chatSending=false;
  var now=$('mi');if(now){now.disabled=false;if(wasFocused&&!now.value)now.focus()}
 }
}
async function sendSticker(emoji){
 var uid=me&&me.id,target=open;if(!uid||!target)return;
 if(target===uid){msg='Tu ne peux pas envoyer un sticker à ton propre compte.';var err=$('chatSendError');if(err){err.textContent=msg;err.hidden=false}return}
 try{await insertChatMessage({de:uid,a:target,texte:emoji})}
 catch(e){if(!me||me.id!==uid||open!==target)return;msg='Sticker non envoyé : '+(e.message||'erreur inconnue');var err=$('chatSendError');if(err){err.textContent=msg;err.hidden=false}}
 if(me&&me.id===uid){var panel=$('chatEmojiPanel');if(panel)panel.hidden=true}
}
function talk(id){if(!id||!me)return;if(id===me.id){msg='Tu consultes ton propre profil : tu ne peux pas ouvrir une conversation avec toi-même.';return}if(blocked.indexOf(id)>-1){alert('Cette personne est bloquée. Débloque-la pour reprendre contact.');return}openConv(id)}
var ST={attente:'En attente',confirme:'Confirmé ✔',refuse:'Refusé'};
async function loadRdv(){var uid=me&&me.id;if(!uid)return;var query=sb.from('rendez_vous').select('id,de,a,quand,statut,lieu,lien_carte,message').or('de.eq.'+uid+',a.eq.'+uid).order('quand',{ascending:false}).limit(100);var r=await malBoundedRequest(query,15000,'Chargement des rendez-vous');if(!me||me.id!==uid)return;if(r.error){msg='Impossible de charger les rendez-vous : '+r.error.message;return}rdvs=r.data||[]}
function rdv(){var o=others();return '<h2>Mes rendez-vous</h2><div class="list">'+(rdvs.length?rdvs.map(function(x){var p=prof(x.de==me.id?x.a:x.de)||{},d=new Date(x.quand).toLocaleString('fr-FR',{dateStyle:'full',timeStyle:'short'});return '<div class="card"><div class="top">'+av(p)+'<div><div class="nm">'+esc(p.prenom||'Membre')+'</div><div class="sub">'+(x.de==me.id?'Tu as invité':'Invitation reçue')+' · '+ST[x.statut]+'</div></div></div><div><i class=mi-calendar aria-hidden=true></i> '+esc(d)+'</div><div><i class=mi-pin aria-hidden=true></i> '+esc(x.lieu)+(/^https:\/\/maps\.google\.com\//.test(x.lien_carte||'')?' · <a href="'+esc(x.lien_carte)+'" target="_blank" rel="noopener">Voir sur la carte</a>':'')+'</div>'+(x.message?'<div class="note">'+esc(x.message)+'</div>':'')+(x.statut=='confirme'?'<button onclick="ics('+x.id+')">📆 Ajouter à mon calendrier</button>':'')+(x.a==me.id&&x.statut=='attente'?'<div class="acts"><button class="b1" onclick="repRdv('+x.id+',\'confirme\')">Confirmer</button><button onclick="repRdv('+x.id+',\'refuse\')">Refuser</button></div>':'')+'</div>'}).join(''):'<p class="note">Aucun rendez-vous.</p>')+'</div><h2>Créer un rendez-vous</h2><div class="box list"><p class="note" style="margin:0">Pour une première rencontre, choisis toujours un lieu public (restaurant, café).</p><label>Avec qui ?<select id="ra">'+o.map(function(p){return '<option value="'+p.id+'"'+(p.id==rdvFor?' selected':'')+'>'+esc(p.prenom)+'</option>'}).join('')+'</select></label><label>Date et heure<input id="rd" type="datetime-local"></label><label>Lieu (nom et quartier)<input id="rl" placeholder="Ex. : un café public du centre-ville"></label><label>Message<textarea id="rm" rows="2" maxlength="300"></textarea></label><button onclick="gps()"><i class=mi-pin aria-hidden=true></i> Ajouter ma position</button><div class="note" style="color:var(--pink)" id="gp">'+esc(msg)+'</div><button class="b1" onclick="mkRdv()">Envoyer l’invitation</button></div>'}
function gps(){navigator.geolocation.getCurrentPosition(function(p){pos='https://maps.google.com/?q='+p.coords.latitude+','+p.coords.longitude;$('gp').textContent='Position ajoutée ✔'},function(){$('gp').textContent='Position refusée.'})}
async function mkRdv(){var uid=me&&me.id;if(!uid)return;var a=$('ra').value,q=$('rd').value,l=$('rl').value.trim();if(!a||!q||!l){msg='Choisis la personne, la date et le lieu.';return draw()}try{var r=await malBoundedRequest(sb.from('rendez_vous').insert({a:a,quand:new Date(q).toISOString(),lieu:l,message:$('rm').value.trim(),lien_carte:pos||null}),12000,'Envoi de l’invitation de rendez-vous');if(!me||me.id!==uid)return;if(r.error)throw r.error;msg='Invitation envoyée ✔';pos='';await loadRdv()}catch(error){if(!me||me.id!==uid)return;msg=/limite_rdv/.test(error&&error.message||'')?'Les membres gratuits ont 1 rendez-vous par semaine. Passe en Premium (onglet Offres).':'Rendez-vous non créé : '+(error&&error.message||'réessaie dans un instant.')}draw()}
async function repRdv(id,s){var uid=me&&me.id;if(!uid)return;try{var r=await malBoundedRequest(sb.from('rendez_vous').update({statut:s}).eq('id',id),12000,'Mise à jour du rendez-vous');if(!me||me.id!==uid)return;if(r.error)throw r.error;await loadRdv()}catch(error){if(!me||me.id!==uid)return;msg='Mise à jour du rendez-vous impossible : '+(error&&error.message||'réessaie.')}draw()}
var PRIX={'Premium':'Indisponible temporairement','Boost':'Indisponible temporairement'};
function hearts(){/* Celebration stays in the dialog; no floating DOM particles. */}
function welcome(){var d=document.createElement('div');d.className='wel';d.innerHTML='<div><div class="cup" style="font-size:54px"><span class="cb">😇🏹</span><span class="ar">➳</span><span class="ht">💗</span></div><h2>Bienvenue sur Malachite !</h2><p>Ton compte est créé. Crée ton profil, découvre les membres et fais le premier pas à ton rythme.</p><button class="b1" style="width:100%">C’est parti 💕</button></div>';d.onclick=function(){d.remove();go('me')};document.body.appendChild(d);hearts()}
function matchBox(){
 if(blockedCurrent)return '<div class="mrow"><i class=mi-ban aria-hidden=true></i> Cette conversation est bloquée.</div>';
 if(av2===null)return '<div class="mrow pop"><span>Vous avez bien discuté ?</span><button class="b1" onclick="avis(true)"><i class=mi-heart aria-hidden=true></i> Ça match</button><button onclick="avis(false)">Pas pour moi</button></div>';
 if(av2===false)return '<div class="mrow"><span class="note">Tu as répondu « Pas pour moi ».</span><button onclick="avis(true)">Changer d’avis</button></div>';
 if(!mutual)return '<div class="mrow pop"><span><i class=mi-heart aria-hidden=true></i> Ton « Ça match » est envoyé. On attend l’autre personne.</span></div>';
 var h='<div class="mrow pop"><b><i class=mi-sparkles aria-hidden=true></i> Match !</b><button class="b1" onclick="rdvFor=\''+open+'\';go(\'rdv\')"><i class=mi-calendar aria-hidden=true></i> Rendez-vous</button><span class="note">Continuez à discuter ici en toute simplicité.</span></div>';
 if(ct)h+='<div class="mrow">📞 <b>'+esc(ct.nom||'')+'</b> · <a href="tel:'+esc(ct.tel||'')+'">'+esc(ct.tel||'pas de numéro')+'</a></div>';
 return h
}
async function ensureMatchNotice(id){
 if(!id||matchNoticeChecked[id])return;
 var body='Match confirmé. Vous vous êtes choisis mutuellement. Vous pouvez maintenant apprendre à vous connaître et proposer un rendez-vous.';
 var uid=me&&me.id;if(!uid)return;var q=await malRequestResult(sb.from('messages').select('id').eq('de',uid).eq('a',id).eq('texte',body).limit(1),8000,'Vérification du message de match');if(!me||me.id!==uid||q.error)return;
 if(q.error)return;
 if(!q.data||!q.data.length){var w=await malRequestResult(sb.from('messages').insert({a:id,texte:body}),10000,'Envoi de la notification de match');if(!me||me.id!==uid||w.error)return}
 matchNoticeChecked[id]=true;
}
async function avis(ok){var uid=me&&me.id,target=open;if(!uid||!target)return;try{var result=await malBoundedRequest(sb.from('avis_match').upsert({autre:target,ok:ok}),10000,'Enregistrement du Match');if(!me||me.id!==uid||open!==target)return;if(result.error)throw result.error;ans[target]=ok;if(ok)hearts();lastSig='';loadChat()}catch(error){if(me&&me.id===uid&&open===target){console.warn('Enregistrement du Match',error);msg='Ta réponse n’a pas été enregistrée. Réessaie.';draw(true)}}}
async function compressChatImage(file){
 // Compacte les photos avant transfert, sans sacrifier la transparence PNG.
 if(!file||!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size<180*1024||!window.createImageBitmap)return {file:file,mime:file.type};
 var bitmap=null;
 try{
  bitmap=await createImageBitmap(file);
  var scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
  var canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  var ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return {file:file,mime:file.type};
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  var blob=await new Promise(function(resolve){canvas.toBlob(resolve,'image/webp',0.70)});
  if(blob&&blob.type==='image/webp'&&blob.size<file.size*0.96)return {file:blob,mime:'image/webp',ext:'webp'};
 }catch(e){}finally{if(bitmap&&bitmap.close)bitmap.close()}
 return {file:file,mime:file.type};
}
async function sendChatMediaFast(file,opts){
 var uid=me&&me.id,target=open;if(!uid||!target||!file)return;
 if(target===uid){setChatUploadStatus('Choisis une conversation avec un autre membre.');return}
 var localUrl='',temp=null,path=opts.path,uploaded=false,row=null;
 function discardPending(){if(temp)msgs=msgs.filter(function(m){return m.id!==temp.id});if(localUrl){URL.revokeObjectURL(localUrl);localUrl=''}}
 try{
  localUrl=URL.createObjectURL(file);
  temp={id:'pending-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),de:uid,a:target,texte:opts.text,media_type:opts.type,media_url:path,display_url:localUrl,_local_preview:localUrl,created_at:new Date().toISOString(),_pending:true};
  if(open===target){
   msgs.push(temp);
   var box=$('msgs'),near=!box||box.scrollHeight-box.scrollTop-box.clientHeight<140;
   if(box){var wrap=document.createElement('div');wrap.innerHTML=bub(temp,msgs.length-1);if(wrap.firstElementChild)box.appendChild(wrap.firstElementChild);if(near)box.scrollTop=box.scrollHeight}
   else draw(true);
  }
  setChatUploadStatus(opts.progressText||'Préparation de l’envoi…');
  var uploadFile=file,uploadMime=opts.mime;
  if(opts.optimizeImage){
   setChatUploadStatus('Optimisation de la photo…');
   var optimized=await compressChatImage(file);if(!me||me.id!==uid){discardPending();return null}uploadFile=optimized.file;uploadMime=optimized.mime||uploadMime;
   if(optimized.ext)path=path.replace(/\.[^.]+$/,'.'+optimized.ext);
   temp.media_url=path;
  }
  await uploadChatAsset(path,uploadFile,uploadMime,uid);uploaded=true;
  if(!me||me.id!==uid){discardPending();return null}
  setChatUploadStatus('Enregistrement du message…');
  if(target===uid)throw new Error('self_message_blocked');
  var result=await malChatRequest(sb.from('messages').insert({de:uid,a:target,texte:opts.text,media_url:path,media_type:opts.type}).select('*').single(),15000);
  if(result.error){
   if(!me||me.id!==uid){discardPending();return null}
   var recovery=await malChatRequest(sb.from('messages').select('*').eq('de',uid).eq('a',target).eq('media_url',path).order('id',{ascending:false}).limit(1).maybeSingle(),10000);
   if(!me||me.id!==uid){discardPending();return null}
   if(recovery.error||!recovery.data)throw result.error;
   row=recovery.data;
  }else row=result.data;
  if(!me||me.id!==uid||open!==target){discardPending();return row}
  row.display_url=localUrl;row._local_preview=localUrl;
  var existingIndex=msgs.findIndex(function(m){return m.id!=null&&String(m.id)===String(row.id)});
  var pendingIndex=msgs.findIndex(function(m){return temp&&m.id===temp.id});
  if(existingIndex>=0){
   if(pendingIndex>=0&&pendingIndex!==existingIndex){msgs.splice(pendingIndex,1);if(pendingIndex<existingIndex)existingIndex--}
   row=Object.assign({},msgs[existingIndex],row);msgs[existingIndex]=row;
  }else if(pendingIndex>=0)msgs[pendingIndex]=row;
  else msgs.push(row);
  msgs.sort(function(a,b){return new Date(a.created_at)-new Date(b.created_at)||Number(a.id||0)-Number(b.id||0)});
  var node=document.querySelector('[data-message-id="'+temp.id+'"]')||document.querySelector('[data-message-id="'+row.id+'"]');
  if(node){
   var holder=document.createElement('div');holder.innerHTML=bub(row,msgs.indexOf(row));
   var fresh=holder.firstElementChild;if(fresh)node.replaceWith(fresh);
  }else draw(true);
  setChatUploadStatus('Envoyé ✓');
  resolveMessageMedia(row).then(function(){
   if(!me||me.id!==uid||open!==target)return;
   var currentIndex=msgs.findIndex(function(m){return String(m.id)===String(row.id)});
   var oldNode=document.querySelector('[data-message-id="'+row.id+'"]');
   if(oldNode&&currentIndex>=0){var holder=document.createElement('div');holder.innerHTML=bub(row,currentIndex);var fresh=holder.firstElementChild;if(fresh)oldNode.replaceWith(fresh)}
   if(row._local_preview){URL.revokeObjectURL(row._local_preview);delete row._local_preview}
  }).catch(function(){});
  setTimeout(function(){if(me&&me.id===uid&&open===target)setChatUploadStatus('')},1800);
  return row;
 }catch(error){
  discardPending();
  if(!me||me.id!==uid)return null
  if(open===target){
   msgs=msgs.filter(function(m){return !temp||m.id!==temp.id});
   var node=temp?document.querySelector('[data-message-id="'+temp.id+'"]'):null;if(node)node.remove();
   setChatUploadStatus('Échec : '+(error&&error.message?error.message:'envoi impossible'));
  }
  if(uploaded&&path){await malRequestResult(sb.storage.from('chat-media').remove([path]),5000,'Nettoyage du média temporaire')}
  return null;
 }
}
var malTusLoadPromise=null;
function loadTusClient(){
 if(window.tus&&window.tus.Upload)return Promise.resolve();
 if(malTusLoadPromise)return malTusLoadPromise;
 malTusLoadPromise=new Promise(function(resolve,reject){
  var script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tus-js-client@4.3.1/dist/tus.min.js';script.async=true;
  script.onload=function(){if(window.tus&&window.tus.Upload)resolve();else reject(new Error('Le module de transfert vidéo est indisponible.'))};
  script.onerror=function(){malTusLoadPromise=null;reject(new Error('Impossible de charger le module de transfert vidéo.'))};
  document.head.appendChild(script);
 });
 return malTusLoadPromise;
}
async function uploadChatAsset(path,file,forcedType,expectedUid){
 var uid=expectedUid||me&&me.id;if(!uid||!me||me.id!==uid)throw new Error('La session a changé avant le transfert.');
 if(file.size<=6*1024*1024){
  var standard=await malRequestResult(sb.storage.from('chat-media').upload(path,file,{contentType:forcedType||file.type||'application/octet-stream',upsert:false,cacheControl:'31536000'}),20000,'Envoi du média');
  if(!me||me.id!==uid){await malRequestResult(sb.storage.from('chat-media').remove([path]),5000,'Nettoyage du média');throw new Error('La session a changé pendant le transfert.')}
  if(standard.error){await malRequestResult(sb.storage.from('chat-media').remove([path]),5000,'Nettoyage du média');throw standard.error}
  return standard.data;
 }
 await loadTusClient();if(!me||me.id!==uid)throw new Error('La session a changé pendant le chargement du module de transfert.');
 if(!window.tus||!window.tus.Upload)throw new Error('Le module de transfert vidéo fiable ne s’est pas chargé. Actualise la page et réessaie.');
 var sessionResult=await malReadSessionWithRetry(),session=sessionResult.data&&sessionResult.data.session;
 if(sessionResult.error||!session||!session.access_token||!session.user||session.user.id!==uid||!me||me.id!==uid)throw new Error('La session utilisateur a changé ou a expiré. Reconnecte-toi puis réessaie.');
 return await new Promise(function(resolve,reject){
  var upload,uploadTimer=0;
  upload=new window.tus.Upload(file,{
   endpoint:malSupabaseUrl.replace('.supabase.co','.storage.supabase.co')+'/storage/v1/upload/resumable',
   retryDelays:[0,1000,3000,5000,10000],
   headers:{authorization:'Bearer '+session.access_token,apikey:malSupabaseAnonKey},
   uploadDataDuringCreation:true,removeFingerprintOnSuccess:true,chunkSize:6*1024*1024,
   metadata:{bucketName:'chat-media',objectName:path,contentType:forcedType||file.type||'application/octet-stream',cacheControl:'31536000'},
   onError:function(error){if(uploadTimer)clearTimeout(uploadTimer);reject(error)},
   onProgress:function(sent,total){if(!me||me.id!==uid){if(uploadTimer)clearTimeout(uploadTimer);upload.abort(true);reject(new Error('La session a changé pendant le transfert.'));return}var el=$('chatUploadStatus');if(el)el.textContent='Transfert… '+Math.round(sent/total*100)+'%'},
   onSuccess:function(){if(uploadTimer)clearTimeout(uploadTimer);if(!me||me.id!==uid){reject(new Error('La session a changé pendant le transfert.'));return}resolve({path:path})}
  });
  uploadTimer=setTimeout(function(){try{upload.abort(true)}catch(_){}reject(new Error('Le transfert du média a dépassé le délai autorisé. Réessaie avec un fichier plus léger ou une meilleure connexion.'))},180000);
  try{upload.start()}catch(error){if(uploadTimer)clearTimeout(uploadTimer);reject(error)}
 });
}
function setChatUploadStatus(text){var el=$('chatUploadStatus');if(el)el.textContent=text||''}
function toggleChatAttach(){var el=$('chatAttachMenu');if(el)el.hidden=!el.hidden}
function toggleChatEmoji(){var el=$('chatEmojiPanel');if(el)el.hidden=!el.hidden}
function insertChatEmoji(value){var input=$('mi');if(!input)return;var start=input.selectionStart||input.value.length,end=input.selectionEnd||start;input.value=input.value.slice(0,start)+value+input.value.slice(end);input.focus();input.setSelectionRange(start+value.length,start+value.length)}

async function sendImg(el){
 var f=el&&el.files&&el.files[0];if(!f)return;
 var clear=function(){if(el)el.value=''},target=open;if(!target||!me){clear();return}
 var imgTypes={'jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','webp':'image/webp','gif':'image/gif'},imgExt=(f.name||'').split('.').pop().toLowerCase(),mime=imgTypes[imgExt]||f.type,allowed={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'};
 if(!allowed[mime]){setChatUploadStatus('Format photo non accepté.');clear();return}
 if(f.size>5*1024*1024){setChatUploadStatus('Photo trop lourde : 5 Mo maximum.');clear();return}
 var path=me.id+'/'+target+'/photo-'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'.'+allowed[mime];
 clear();sendChatMediaFast(f,{path:path,type:'image',mime:mime,text:'📷 Photo',progressText:'Envoi de la photo…',optimizeImage:true});
}
async function sendVideo(el){
 var f=el&&el.files&&el.files[0];if(!f)return;
 var clear=function(){if(el)el.value=''},target=open;if(!target||!me){clear();return}
 var ext=(f.name||'').split('.').pop().toLowerCase(),types={mp4:'video/mp4',m4v:'video/mp4',webm:'video/webm',mov:'video/quicktime','3gp':'video/3gpp',ogv:'video/ogg'};
 var mime=types[ext]||f.type;
 if(!/^video\//i.test(mime||'')){setChatUploadStatus('Format vidéo non pris en charge. Choisis MP4, WebM, MOV ou 3GP.');clear();return}
 if(f.size>50*1024*1024){setChatUploadStatus('Vidéo trop volumineuse : 50 Mo maximum.');clear();return}
 if(!/^(mp4|m4v|webm|mov|3gp|ogv)$/.test(ext))ext=({'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov','video/3gpp':'3gp','video/ogg':'ogv'})[mime]||'mp4';
 var path=me.id+'/'+target+'/video-'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'.'+ext;
 clear();sendChatMediaFast(f,{path:path,type:'video',mime:mime,text:'🎬 Vidéo',progressText:'Envoi de la vidéo…'});
}
function banner(){if(!me)return '';var nb=(tab=='home'&&'Notification' in window&&Notification.permission=='default')?'<div class="wall pop"><i class=mi-bell aria-hidden=true></i> <b>Active les notifications</b> pour ne rater aucun message ni rendez-vous.<button class="b1" style="width:100%;margin-top:8px" onclick="askNotif()">Activer</button></div>':'';var t=new Date().toDateString();return nb+rdvs.filter(function(x){return x.statut=='confirme'&&new Date(x.quand).toDateString()==t}).map(function(x){var p=prof(x.de==me.id?x.a:x.de)||{};return '<div class="wall pop"><i class=mi-bell aria-hidden=true></i> <b>Aujourd’hui</b> : rendez-vous avec '+esc(p.prenom||'ton match')+' à '+new Date(x.quand).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+' · '+esc(x.lieu)+'</div>'}).join('')}
function ics(id){var x=rdvs.filter(function(y){return y.id==id})[0];if(!x)return;var d=new Date(x.quand),e=new Date(+d+36e5),f=function(z){return z.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'};var t='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:malachite-'+id+'@malachite\r\nDTSTAMP:'+f(new Date())+'\r\nDTSTART:'+f(d)+'\r\nDTEND:'+f(e)+'\r\nSUMMARY:Rendez-vous Malachite\r\nLOCATION:'+String(x.lieu).replace(/[,;\r\n]/g,' ')+'\r\nBEGIN:VALARM\r\nTRIGGER:-PT2H\r\nACTION:DISPLAY\r\nDESCRIPTION:Rendez-vous Malachite\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR';var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/calendar'}));a.download='rendez-vous.ics';a.click()}
var admLoadPromise=null,admLoadQueued=false,admLoadedFor=null;
// UI hint only: the server must re-authorize every admin operation after restart.
function malAdminHintKey(uid){return 'malachite:admin-ui-hint:'+String(uid||'')}
function malHasAdminHint(uid){try{return !!uid&&localStorage.getItem(malAdminHintKey(uid))==='1'}catch(e){return false}}
function malSetAdminHint(uid,allowed){if(!allowed)return;try{if(uid)localStorage.setItem(malAdminHintKey(uid),'1')}catch(e){}}
async function malCheckAdminAccess(){
 if(!me)return false;
 var uid=me.id;
 if(malAdminCheckedFor===uid)return malAdminAuthorized;
 if(malAdminCheckPromise&&malAdminCheckFor===uid)return malAdminCheckPromise;
 malAdminCheckFor=uid;
 var pending=(async function(){
  var result=await malRequestResult(sb.rpc('malachite_ai_manager_is_admin'),10000,'Vérification des droits administrateur');if(result.error)throw result.error;
  if(result.error)throw result.error;
  var allowed=result.data===true;
  if(me&&me.id===uid){
   malAdminAuthorized=allowed;malAdminCheckedFor=uid;malAdminLastConfirmedFor=allowed?uid:null;malSetAdminHint(uid,allowed);
   if(!allowed&&(tab==='adm'||tab==='founder'))tab='home';
   if(!malStartupPending)draw(true);
  }
  return !!(me&&me.id===uid&&allowed);
 })().catch(function(error){
  if(me&&me.id===uid){malAdminAuthorized=malAdminLastConfirmedFor===uid;malAdminCheckedFor=null;malAdminRetryAfter=Date.now()+5000;console.warn('Vérification du rôle administrateur impossible',error);if(!malStartupPending)draw(true);setTimeout(function(){if(me&&me.id===uid){malAdminRetryAfter=0;draw(true)}},5100)}
  return !!(me&&me.id===uid&&malAdminAuthorized&&malAdminLastConfirmedFor===uid);
 }).finally(function(){if(malAdminCheckPromise===pending){malAdminCheckPromise=null;malAdminCheckFor=null}});
 malAdminCheckPromise=pending;return pending;
}
async function loadAdm(){
 if(!me||tab!=='adm'||document.hidden)return;
 if(!await malCheckAdminAccess())return;
 if(admLoadPromise){admLoadQueued=true;return admLoadPromise}
 var uid=me.id;
 admLoadPromise=(async function(){
  do{
   admLoadQueued=false;
   if(!me||me.id!==uid||!malAdminAuthorized||tab!=='adm')break;
   var results=await Promise.all([
    malRequestResult(sb.from('paiements').select('*').eq('statut','attente').order('created_at'),10000,'Chargement des paiements'),
    malRequestResult(sb.from('signalements').select('*').order('created_at',{ascending:false}).limit(100),10000,'Chargement des signalements'),
    malRequestResult(sb.from('suspensions').select('user_id,depuis,motif').order('depuis',{ascending:false}),10000,'Chargement des suspensions'),
    malRequestResult(sb.from('avis_site').select('*').order('created_at',{ascending:false}).limit(50),10000,'Chargement des avis'),
    malRequestResult(sb.rpc('admin_malachite_referrals'),10000,'Chargement des parrainages')
   ]);
   if(!me||me.id!==uid||!malAdminAuthorized||tab!=='adm')break;
   var labels=['paiements','signalements','suspensions','avis_site','parrainages'];
   results.forEach(function(r,i){if(r.error)console.warn('Chargement admin '+labels[i],r.error)});
   if(!results[0].error)adm=results[0].data||[];
   if(!results[1].error)sigs=results[1].data||[];
   if(!results[2].error)admSuspensions=results[2].data||[];
   if(!results[3].error)avs=results[3].data||[];
   if(!results[4].error)referralRows=results[4].data||[];
   admLoadedFor=uid;
   if(tab==='adm'&&me&&me.id===uid)draw(true);
  }while(admLoadQueued);
 })().catch(function(e){console.error('Chargement du tableau administrateur',e)})
 .finally(function(){var retryUid=me&&me.id,retry=!!(admLoadQueued&&retryUid&&tab==='adm'&&admLoadedFor!==retryUid);admLoadPromise=null;if(retry){admLoadQueued=false;window.setTimeout(function(){if(me&&me.id===retryUid&&tab==='adm')loadAdm()},0)}});
 return admLoadPromise;
}
async function trt(id,ok){
 var uid=me&&me.id;if(!uid||!await malCheckAdminAccess()||!me||me.id!==uid)return;
 var reason=null;
 if(ok&&!confirm('As-tu vérifié auprès de l’opérateur que l’argent est réellement arrivé ? Confirmer ce paiement et activer l’offre ?'))return;
 if(!ok){reason=prompt('Motif du refus :');if(reason===null)return;reason=reason.trim();if(!reason||reason.length>500){alert('Le motif est obligatoire (500 caractères maximum).');return}}
 var buttons=Array.from(document.querySelectorAll('[data-payment-action="'+id+'"]'));buttons.forEach(function(b){b.disabled=true});
 try{var args={pid:id,accepter:ok};if(!ok)args.raison=reason;var r=await malBoundedRequest(sb.rpc('traiter_paiement',args),12000,'Traitement du paiement');if(!me||me.id!==uid)return;if(r.error)throw r.error;
  if(r.data==='introuvable')alert('Ce paiement a déjà été traité ou n’est plus en attente.');
  else if(ok&&r.data!=='ok')alert('Paiement non confirmé : '+String(r.data));
  else if(ok){if(typeof toast==='function')toast('Paiement confirmé. Offre activée.');else alert('Paiement confirmé. Offre activée.')}
  else{if(typeof toast==='function')toast('Paiement refusé.');else alert('Paiement refusé.')}
  await loadAdm();
 }catch(e){if(!me||me.id!==uid)return;alert('Action non effectuée : '+(e.message||'erreur inconnue'));await loadAdm()}
}async function moderate(id,status){var uid=me&&me.id;if(!uid||!await malCheckAdminAccess()||!me||me.id!==uid)return;var r=await malRequestResult(sb.from('signalements').update({statut:status,traite_par:uid,traite_le:new Date().toISOString()}).eq('id',id),10000,'Traitement du signalement');if(!me||me.id!==uid)return;if(r.error){alert('Impossible de traiter le signalement : '+r.error.message);return}loadAdm()}
async function suspendMember(id){var uid=me&&me.id;if(!uid||!await malCheckAdminAccess()||!me||me.id!==uid)return;var reason=prompt('Motif de suspension (300 caractères maximum) :');if(reason===null)return;reason=reason.trim();if(!reason||reason.length>300){alert('Le motif est obligatoire et limité à 300 caractères.');return}if(!confirm('Confirmer la suspension de ce compte ?'))return;if(!me||me.id!==uid)return;var r=await malRequestResult(sb.functions.invoke('admin-user-moderation',{body:{user_id:id,action:'suspend',reason:reason}}),12000,'Suspension du compte');if(!me||me.id!==uid)return;if(r.error){alert('Suspension impossible : '+(r.data&&r.data.error?r.data.error:r.error.message));return}alert('Suspension enregistrée et transmise à Auth.');await loadAdm()}
async function toggleBlock(id){var uid=me&&me.id;if(!uid)return;var isBlocked=blocked.indexOf(id)>-1;if(!confirm(isBlocked?'Débloquer ce membre ?':'Bloquer ce membre ? Il ne pourra plus voir ton profil ni t’envoyer de messages.'))return;if(!me||me.id!==uid)return;var r=await malRequestResult(isBlocked?sb.from('blocages').delete().eq('user_id',uid).eq('cible',id):sb.from('blocages').insert({user_id:uid,cible:id}),10000,isBlocked?'Déblocage du membre':'Blocage du membre');if(!me||me.id!==uid)return;if(r.error){alert('Action impossible : '+r.error.message);return}await load();if(!me||me.id!==uid)return;if(!isBlocked&&open===id){open=null;go('home')}else{if(open===id){blockedCheckedFor=null;await loadChat();if(!me||me.id!==uid)return}draw(true)}}
var payOpen=false,subOn=false,msgReconnectTimer=null,msgReconnectAttempt=0;
function handleOwnMessageEvent(payload){
 var row=payload&&payload.new;if(!row||!me||(row.de!==me.id&&row.a!==me.id))return;
 var other=row.de===me.id?row.a:row.de,incoming=row.a===me.id&&row.de!==me.id;
 if(incoming){
  markIncomingReceipts([row],tab==='chat'&&open===other&&document.visibilityState==='visible').catch(function(e){console.warn('Statut de réception',e)});
  allMsgs=[row].concat((allMsgs||[]).filter(function(m){return String(m.id)!==String(row.id)})).slice(0,200);
  lastMsgId=Math.max(lastMsgId,Number(row.id)||0);
  // The durable inbox trigger announces this message once; avoid a second transient toast.
 }
 if(tab==='chat'){
  if(open===other&&incoming){
   if(!msgs.some(function(m){return String(m.id)===String(row.id)})){
    msgs.push(row);msgs.sort(function(a,b){return Number(a.id)-Number(b.id)});
    chatCursorId=Math.max(chatCursorId,Number(row.id)||0);
    if(!chatBeforeId)chatBeforeId=Number(row.id)||0;
    appendChatRows([row]);
    if(row.media_url)resolveMessageMedia(row).then(function(){if(open===other)patchMessageMedia([row])}).catch(function(e){console.warn('Média reçu',e)});
    loadReceiptsForRows([row]).catch(function(e){console.warn('Accusé du message reçu',e)});
    markSeen(other);updNav();
   }
  }else if(!open){loadChat()}
  else updNav();
 }else if(incoming)updNav();
}
function scheduleMessageChannelReconnect(){
 msgRealtimeReady=false;subOn=false;
 if(msgReconnectTimer)return;
 var delay=Math.min(30000,1000*Math.pow(2,Math.min(msgReconnectAttempt,5)));
 msgReconnectAttempt=Math.min(msgReconnectAttempt+1,5);
 msgReconnectTimer=setTimeout(function(){
  msgReconnectTimer=null;
  if(!me||me.id!==subUserId)return;
  if(document.hidden){scheduleMessageChannelReconnect();return}
  sub();
 },delay);
}
var backgroundTaskTimers={poll:null,match:null,beat:null};
function stopBackgroundTaskTimers(){
 Object.keys(backgroundTaskTimers).forEach(function(key){
  if(backgroundTaskTimers[key])clearTimeout(backgroundTaskTimers[key]);
  backgroundTaskTimers[key]=null;
 });
}
function scheduleBackgroundTask(key,task,delay){
 if(!me||document.hidden)return;
 if(backgroundTaskTimers[key])clearTimeout(backgroundTaskTimers[key]);
 backgroundTaskTimers[key]=setTimeout(function(){
  backgroundTaskTimers[key]=null;
  if(!me||document.hidden)return;
  Promise.resolve().then(task).catch(function(error){console.warn('Tâche de fond Malachite',key,error)}).finally(function(){
   if(me&&!document.hidden)scheduleBackgroundTask(key,task,delay);
  });
 },delay);
}
function startBackgroundTaskTimers(){
 stopBackgroundTaskTimers();
 if(!me||document.hidden)return;
 scheduleBackgroundTask('poll',poll,120000);
 scheduleBackgroundTask('match',function(){if(tab!=='chat')matchPoll()},300000);
 scheduleBackgroundTask('beat',beat,120000);
}
function sub(){
 if(!me)return;
 if(subOn&&subUserId===me.id)return;
 if(msgReconnectTimer){clearTimeout(msgReconnectTimer);msgReconnectTimer=null}
 if(msgChannel){var previousChannel=msgChannel;msgChannel=null;sb.removeChannel(previousChannel)}
 subOn=true;subUserId=me.id;msgRealtimeReady=false;
 if(!backgroundTimersStarted){
  backgroundTimersStarted=true;initSW();document.addEventListener('visibilitychange',function(){if(document.hidden){stopBackgroundTaskTimers();beat(true);if(presenceChannel)presenceChannel.untrack().catch(function(e){console.warn('Arrêt de présence',e)})}else{malResumeSession()}});window.addEventListener('pagehide',function(){stopBackgroundTaskTimers();beat(true)});window.addEventListener('online',function(){malResumeSession()});
 }
 startBackgroundTaskTimers();poll();beat();
 startPresence();
 var channel=sb.channel('msgs-'+me.id);
 msgChannel=channel;
 channel
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'a=eq.'+me.id},handleOwnMessageEvent)
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'de=eq.'+me.id},handleOwnMessageEvent)
  .on('postgres_changes',{event:'*',schema:'public',table:'message_receipts',filter:'sender_id=eq.'+me.id},handleReceiptEvent)
  .subscribe(function(status,error){
   if(msgChannel!==channel)return;
   if(status==='SUBSCRIBED'){
    msgRealtimeReady=true;msgReconnectAttempt=0;
    if(msgReconnectTimer){clearTimeout(msgReconnectTimer);msgReconnectTimer=null}
    if(tab==='chat'&&open)loadChat();
   }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
    msgRealtimeReady=false;console.warn('Canal de messagerie Realtime indisponible : '+status,error||'');
    scheduleMessageChannelReconnect();
   }
  });
 syncIncomingDeliveries().catch(function(e){console.warn('Synchronisation des accusés',e)});
}
var cel={};
function celebrate(id){var d=document.createElement('div');d.className='wel';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Nouveau Match');d.innerHTML='<div><div class="cup" style="font-size:60px"><span class="cb">😇🏹</span><span class="ar">➳</span><span class="ht">💘</span></div><h2><i class=mi-sparkles aria-hidden=true></i> C’est un match !</h2><p>Vous vous plaisez tous les deux. Vous pouvez maintenant commencer à discuter.</p><button type="button" class="b1" onclick="event.stopPropagation();this.closest(\'.wel\').remove();talk(\''+esc(id)+'\')">Envoyer un message <i class=mi-message aria-hidden=true></i></button><button type="button" onclick="event.stopPropagation();this.closest(\'.wel\').remove()">Plus tard</button></div>';d.onclick=function(){d.remove()};document.body.appendChild(d);hearts();setTimeout(function(){d.remove()},8000)}
var ans={},ICE=['Salut ! Tu viens de quelle province ou ville ? 😊','Rumba ou Ndombolo ? 🎶','Ton plat congolais préféré ?','Un week-end idéal dans ta ville, ça ressemble à quoi ?','Karibu ! Comment s’est passée ta journée ?'];
async function loadAns(){var uid=me&&me.id;if(!uid)return;var r=await malBoundedRequest(sb.from('avis_match').select('autre,ok'),8000,'Chargement des réponses Match');if(!me||me.id!==uid)return;if(r.error){console.warn('Réponses Match indisponibles',r.error);return}ans={};(r.data||[]).forEach(function(x){ans[x.autre]=x.ok})}
var matchQuota=null,receivedLikesData=null,matchCompatibleIds=null,matchCompatibilityReady=false,matchCompatibilityError=false,matchQuotaError=false,matchReceivedLikesError=false,matchLikesBusy=false,matchLikesGeneration=0;
function malResetMatchViewState(){ans={};cel={};matchQuota=null;receivedLikesData=null;matchCompatibleIds=null;matchCompatibilityReady=false;matchCompatibilityError=false;matchQuotaError=false;matchReceivedLikesError=false;matchLikesGeneration++;matchLikesBusy=false}
async function loadMatchData(){
 var uid=me&&me.id;if(!uid)return;
 try{
  var results=await Promise.all([
   malRequestResult(sb.rpc('match_like_quota'),8000,'Chargement du quota Match'),
   malRequestResult(sb.rpc('match_received_likes'),8000,'Chargement des likes reçus'),
   malRequestResult(sb.rpc('match_relation_compatible_ids'),8000,'Vérification des compatibilités')
  ]);
  if(!me||me.id!==uid)return;
  matchQuotaError=!!(results[0]&&results[0].error);matchReceivedLikesError=!!(results[1]&&results[1].error);
  matchQuota=results[0]&&!results[0].error?results[0].data:null;
  receivedLikesData=results[1]&&!results[1].error?results[1].data:null;
  matchCompatibilityReady=!!(results[2]&&!results[2].error&&Array.isArray(results[2].data));matchCompatibilityError=!matchCompatibilityReady;matchCompatibleIds=matchCompatibilityReady?results[2].data:null;
 }catch(e){if(!me||me.id!==uid)return;matchQuota=null;receivedLikesData=null;matchQuotaError=true;matchReceivedLikesError=true;matchCompatibleIds=null;matchCompatibilityReady=false;matchCompatibilityError=true;console.warn('Chargement des données Match',e)}
}
function matchQuotaMarkup(){
 if(matchQuotaError)return '<span class="note">Quota temporairement indisponible. La limite sera vérifiée lors du like.</span>';
 if(!matchQuota)return '<span class="note">Limite quotidienne vérifiée au moment du like.</span>';
 if(matchQuota.premium)return '<span class="chip"><i class=mi-crown aria-hidden=true></i> Premium · Likes illimités</span>';
 return '<span class="note">'+Number(matchQuota.remaining||0)+' likes gratuits restants aujourd’hui · 10 maximum</span>';
}
function matchExperience(){
 var total=Number(receivedLikesData&&receivedLikesData.total||0),visible=Number(receivedLikesData&&receivedLikesData.visible||0),locked=Number(receivedLikesData&&receivedLikesData.locked||0);
 return '<section class="mal-match-experience"><div class="mal-match-intro"><div><h2>Et si le courant passait ?</h2><p>Parcours les profils et aime ceux qui te plaisent. Le Match apparaît lorsque vous vous choisissez tous les deux. Tu peux aussi écrire directement depuis un profil, sans attendre le Match.</p></div><div class="mal-match-quota">'+matchQuotaMarkup()+'</div></div>'+(matchCompatibilityReady?deck():'<div class="box mal-match-loading" style="text-align:center;margin-top:12px">'+(matchCompatibilityError?'La vérification des préférences est momentanément indisponible. Aucun profil ne sera proposé avant sa réussite. <button type="button" onclick="loadMatchData().then(draw)">Réessayer</button>':'Nous préparons les profils qui te correspondent…')+'</div>')+'<button type="button" class="b1 mal-match-likes-button" onclick="openReceivedLikes()">Voir qui a aimé ton profil · '+(matchReceivedLikesError?'Actualiser':total)+(locked?' · '+locked+' masqués':'')+'</button>'+(locked?'<p class="note mal-match-premium-note">'+visible+' aperçu'+(visible>1?'s':'')+' gratuit'+(visible>1?'s':'')+' · Premium permet de voir toute la liste.</p>':'')+'</section>';
}
var malReceivedLikesModal=null;
function malCloseReceivedLikesModal(){var modal=malReceivedLikesModal;malReceivedLikesModal=null;if(modal&&document.body.contains(modal))modal.remove()}
async function openReceivedLikes(){
 if(matchLikesBusy)return;matchLikesBusy=true;var requestGeneration=++matchLikesGeneration,navigationGeneration=malNavigationGeneration;
 try{
  var uid=me&&me.id;
  var r=await malBoundedRequest(sb.rpc('match_received_likes'),10000,'Chargement des likes reçus');if(r.error)throw r.error;
  if(!me||me.id!==uid||tab!=='match'||requestGeneration!==matchLikesGeneration||navigationGeneration!==malNavigationGeneration)return;
  receivedLikesData=r.data||{};matchReceivedLikesError=false;
  var ids=Array.isArray(receivedLikesData.ids)?receivedLikesData.ids.filter(Boolean):[];
  var total=Number(receivedLikesData.total||0),visible=Number(receivedLikesData.visible||0),locked=Number(receivedLikesData.locked||0);
  var d=document.createElement('div');d.className='wel';d.style.zIndex='9999';
  d.innerHTML='<div class="box list" style="width:min(100%,520px);max-height:82vh;overflow:auto;text-align:left"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><span class="ml-auth-kicker">MALACHITE MATCH</span><h2 style="margin:4px 0">Les personnes intéressées <i class=mi-heart aria-hidden=true></i></h2></div><button type="button" aria-label="Fermer" data-close>✕</button></div><p class="note">'+(receivedLikesData.premium?'Voici toutes les personnes qui ont aimé ton profil.':'Voici un aperçu gratuit. Premium permet de consulter la liste complète.')+'</p><div class="list" data-received-like-rows></div><p class="note" data-received-like-status aria-live="polite"></p><button type="button" class="b1" style="width:100%" data-received-like-more hidden>Charger plus</button>'+(locked?'<div class="box" style="margin-top:12px"><b>'+locked+' autres personnes</b><p class="note">Passe à Premium pour découvrir toute la liste.</p><button class="b1" data-upgrade>Découvrir Premium</button></div>':'')+'<button type="button" style="width:100%;margin-top:12px" data-close>Fermer</button></div>';
  var rowsRoot=d.querySelector('[data-received-like-rows]'),status=d.querySelector('[data-received-like-status]'),moreButton=d.querySelector('[data-received-like-more]');
  var nextIndex=0,loading=false;
  async function loadNextBatch(){
   if(loading||nextIndex>=ids.length)return;
   loading=true;moreButton.disabled=true;moreButton.textContent='Chargement…';status.textContent='';
   var batch=ids.slice(nextIndex,nextIndex+40);
   try{
    var fetched=await malBoundedRequest(sb.from('profiles').select('id,username,prenom,age,genre,ville,commune,quartier,profession,bio,interets,photos,created_at,prompts,derniere_vue,avatar,profile_private').in('id',batch),10000,'Chargement des profils aimés');
    if(fetched.error)throw fetched.error;
    if(requestGeneration!==matchLikesGeneration||navigationGeneration!==malNavigationGeneration){if(document.body.contains(d))d.remove();return}
    if(!me||me.id!==uid||tab!=='match'){if(malReceivedLikesModal===d)malCloseReceivedLikesModal();else if(document.body.contains(d))d.remove();return}
    if(!document.body.contains(d))return;
    var byId=Object.create(null);
    (fetched.data||[]).forEach(function(p){
     if(!p||!p.id)return;byId[p.id]=p;
     if(Array.isArray(profs)){var index=profs.findIndex(function(existing){return existing&&existing.id===p.id});if(index>=0)profs[index]=p;else profs.push(p)}
    });
    var rows=batch.map(function(id){return byId[id]}).filter(Boolean);
    if(rows.length){
     rowsRoot.insertAdjacentHTML('beforeend',rows.map(function(p){return '<button type="button" class="conv" style="text-align:left" data-profile-id="'+esc(p.id)+'">'+av(p)+'<span style="margin-left:10px"><b>'+esc(p.prenom||'Membre')+(p.age?', '+esc(p.age):'')+'</b><small class="sub" style="display:block">'+esc(p.commune||'')+'</small></span><span style="margin-left:auto">Voir →</span></button>'}).join(''));
    }else if(nextIndex===0){status.textContent='Ces profils ne sont plus accessibles. Les paramètres de confidentialité restent appliqués.'}
    nextIndex+=batch.length;
    moreButton.hidden=nextIndex>=ids.length;
    if(nextIndex<ids.length)moreButton.textContent='Charger plus';
    if(nextIndex>=ids.length&&rows.length===0&&rowsRoot.childElementCount===0)status.textContent='Aucun profil accessible pour le moment.';
   }catch(error){
    if(requestGeneration!==matchLikesGeneration||navigationGeneration!==malNavigationGeneration||!document.body.contains(d))return;
    console.warn('Chargement des profils des likes reçus',error);
    status.textContent='Chargement impossible pour le moment. Réessaie.';
    moreButton.textContent='Réessayer';
    moreButton.hidden=false;
   }finally{
    loading=false;moreButton.disabled=false;
   }
  }
  rowsRoot.addEventListener('click',function(e){var button=e.target.closest('[data-profile-id]');if(!button)return;var id=button.getAttribute('data-profile-id');malCloseReceivedLikesModal();viewProf(id)});
  d.addEventListener('click',function(e){if(e.target===d||e.target.closest('[data-close]')){malCloseReceivedLikesModal();return}if(e.target.closest('[data-upgrade]')){malCloseReceivedLikesModal();go('offres')}});
  moreButton.addEventListener('click',loadNextBatch);
  document.body.appendChild(d);malReceivedLikesModal=d;
  if(!ids.length)status.textContent=total?'Les profils ne sont plus accessibles pour le moment.':'Aucun like reçu pour le moment. Quand quelqu’un aimera ton profil, tu le verras ici.';
  else await loadNextBatch();
 }catch(e){if(me&&me.id===uid&&requestGeneration===matchLikesGeneration)matchReceivedLikesError=true;if(requestGeneration===matchLikesGeneration){alert('Impossible de charger les likes reçus. Réessaie dans un instant.');console.warn('Likes reçus',e)}}
 finally{if(requestGeneration===matchLikesGeneration)matchLikesBusy=false}
}

function ice(i){var m=$('mi');if(m){m.value=ICE[i];m.focus()}}
function affs(p){if(!mine)return -1;var a=(mine.interets||[]).map(function(y){return y.toLowerCase()}),sh=(p.interets||[]).filter(function(x){return a.indexOf(x.toLowerCase())>-1}).length;return Math.min(98,50+Math.min(sh,4)*12+(mine.commune==p.commune?10:0))}
function meter(){var m=mine||{},n=[ph.length,m.bio,(m.interets||[]).length,m.profession,(m.prompts||[]).length].filter(Boolean).length,pc=n*20;return '<div class="meter"><div style="display:flex;justify-content:space-between"><b>Profil complété à '+pc+' %</b><span>'+(pc==100?'<i class=mi-star aria-hidden=true></i>':'<i class=mi-heart aria-hidden=true></i>')+'</span></div><div class="bar"><i style="width:'+pc+'%"></i></div>'+(pc<100?'<div class="note">Complète ton profil pour mieux te faire connaître.</div>':'')+'</div>'}
function cands(){if(!matchCompatibilityReady||!Array.isArray(matchCompatibleIds))return [];return others().filter(function(p){var score=fit(mine&&mine.prefs,p);return ans[p.id]===undefined&&score!==-1&&matchCompatibleIds.indexOf(p.id)>-1}).sort(function(a,b){return sc(b)-sc(a)})}
function deck(){var c=cands()[0];if(!c)return '<div class="box mal-match-empty" style="text-align:center;margin-top:12px"><b>Tu as vu tous les profils disponibles.</b><div class="note">De nouveaux profils arriveront bientôt. Tu peux revenir plus tard ou inviter tes amis.</div></div>';var locked=!!c.profile_private,f=locked?null:(c.photoUrls&&c.photoUrls[0]);return '<div class="dk"><div class="dcard'+(!!(st[c.id]||{}).premium_active?' vipc':'')+'" id="dc" data-id="'+c.id+'"><div class="dph" style="'+(f?'background-image:url('+esc(f)+')':'')+'">'+(f?'':'<span>'+esc((c.prenom||'?')[0])+'</span>')+'</div><div class="dinfo"><div class="nm" style="font-size:22px">'+esc(c.prenom)+(locked?'':(c.age?', '+esc(c.age):''))+'</div>'+(locked?'<div class="sub">Profil privé</div>':'<div class="sub">'+esc(c.commune||'')+(c.profession?' · '+esc(c.profession):'')+'</div>'+aff(c)+'<p style="margin:6px 0">'+esc(c.bio||'')+'</p>'+qaHtml(c)+'<div>'+(c.interets||[]).map(function(x){return '<span class="chip">'+esc(x)+'</span>'}).join('')+'</div>')+'</div></div><div class="dbtn"><button type="button" onclick="swipe(-1)" aria-label="Passer">✕ <span>Passer</span></button><button type="button" class="yes" onclick="swipe(1)" aria-label="J’aime">♥ <span>J’aime</span></button></div><p class="note mal-match-swipe-note">Ou fais glisser le profil pour choisir.</p></div>'}
async function swipe(d){
 var el=$('dc');if(!el||el.dataset.busy)return;
 var id=el.dataset.id,uid=me&&me.id;if(!uid)return;el.dataset.busy='1';
 try{
  try{navigator.vibrate&&navigator.vibrate(d>0?[20,40,20]:10)}catch(e){}
  var saved=await malBoundedRequest(sb.from('avis_match').upsert({autre:id,ok:d>0},{onConflict:'user_id,autre'}),10000,'Enregistrement du choix Match');
  if(!me||me.id!==uid)return;
  if(saved.error){
   el.dataset.busy='';await loadMatchData();
   if(!me||me.id!==uid)return;
   var message=/match_like_limit_reached/.test(saved.error.message)?'Tu as utilisé tes 10 likes gratuits du jour. Passe à Premium pour continuer.':'Ton choix n’a pas été enregistré. Vérifie ta connexion et réessaie.';
   alert(message);if(tab==='match')draw(true);return;
  }
  ans[id]=d>0;
  el.style.transition='transform .35s,opacity .35s';el.style.transform='translateX('+(d*130)+'vw) rotate('+(d*25)+'deg)';el.style.opacity=0;
  if(d>0){
   if(tab==='match')hearts();
   await loadMatchData();
   if(!me||me.id!==uid||tab!=='match')return;
   var m=await malRequestResult(sb.rpc('est_match',{p_autre:id}),8000,'Vérification du Match');
   if(!me||me.id!==uid||tab!=='match')return;
   if(!m.error&&m.data){cel[id]=1;celebrate(id)}
  }
  setTimeout(function(){if(me&&me.id===uid&&tab==='match')draw(true)},250);
 }catch(error){
  if(!me||me.id!==uid)return;
  el.dataset.busy='';console.warn('Action Match non terminée',error);
  alert('Ton choix n’a pas pu être enregistré. Vérifie ta connexion puis réessaie.');
  if(tab==='match')draw(true);
 }
}
function bindDrag(){var el=$('dc');if(!el)return;var x0=null;el.onpointerdown=function(e){x0=e.clientX;try{el.setPointerCapture(e.pointerId)}catch(z){}el.style.transition='none'};el.onpointermove=function(e){if(x0===null)return;var dx=e.clientX-x0;el.style.transform='perspective(900px) translateX('+dx+'px) rotate('+dx/18+'deg) rotateY('+dx/14+'deg)';el.classList.toggle('lk',dx>40);el.classList.toggle('ps',dx<-40)};el.onpointerup=function(e){if(x0===null)return;var dx=e.clientX-x0;x0=null;if(Math.abs(dx)>90)swipe(dx>0?1:-1);else{el.style.transition='transform .25s';el.style.transform='';el.classList.remove('lk','ps')}}}
var INT=['Musique','Cuisine','Voyage','Football','Église','Cinéma','Lecture','Business','Danse','Mode','Photo','Sport'],REL=['Relation sérieuse','Mariage','Amitié','On verra'],COM=['Kampemba','Katuba','Kenya','Ruashi','Annexe','Golf','Bel-Air'];
function toks(t){return (String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z]{5,}/g)||[]).map(function(w){return w.slice(0,5)})}
function fit(pr,p){if(!pr||!Object.keys(pr).length)return null;if(pr.genre&&p.genre!=pr.genre)return -1;if((pr.amin&&p.age<pr.amin)||(pr.amax&&p.age>pr.amax))return -1;var s=50;if((pr.communes||[]).length&&pr.communes.indexOf(p.commune)>-1)s+=15;var pi=(p.interets||[]).map(function(x){return x.toLowerCase()});s+=Math.min(4,(pr.ints||[]).filter(function(x){return pi.indexOf(x.toLowerCase())>-1}).length)*6;var T=toks([p.bio,(p.interets||[]).join(' '),p.profession].join(' ')),k=toks(pr.desc).filter(function(w,i,a){return a.indexOf(w)==i});s+=Math.min(3,k.filter(function(w){return T.indexOf(w)>-1}).length)*4;return Math.min(s,99)}
function sc(p){var r=fit(mine&&mine.prefs,p);return r===null?(mine?affs(p):0):r}
function recip(p){return false}
function pour(){var pr=mine&&mine.prefs;if(!mine)return '';if(!pr||!Object.keys(pr).length)return '<div class="wall pop" style="margin-top:14px"><b>🎯 Dis-nous qui tu cherches</b><p class="note">Le site classera les profils qui te correspondent.</p><button class="b1" style="width:100%" onclick="go(\'me\')"><i class=mi-heart aria-hidden=true></i> Mes préférences</button></div>';var l=others().filter(function(p){return fit(pr,p)>=60}).sort(function(a,b){return sc(b)-sc(a)}).slice(0,6);return '<h2>🎯 Faits pour toi</h2>'+(l.length?'<div class="scroller">'+l.map(card).join('')+'</div>':'<p class="note">Pas encore de profil qui te correspond. Invite tes amis, ou élargis tes critères.</p>')}
function chips(c,list,sel){var selected=Array.isArray(sel)?sel:[];return (Array.isArray(list)?list:[]).map(function(x){return '<label class="lg chp"><input type="checkbox" class="'+c+'" value="'+x+'"'+(selected.indexOf(x)>-1?' checked':'')+'><span>'+x+'</span></label>'}).join('')}
function vals(c){return [].slice.call(document.querySelectorAll('.'+c+':checked')).map(function(x){return x.value})}
function prefsBox(){if(!mine)return '<div class="box" style="margin-top:14px">Enregistre d’abord ton profil, puis dis-nous qui tu cherches <i class=mi-heart aria-hidden=true></i></div>';var r=mine.prefs&&typeof mine.prefs==='object'?mine.prefs:{};r=Object.assign({},r,{communes:Array.isArray(r.communes)?r.communes:[],ints:Array.isArray(r.ints)?r.ints:[],rel:Array.isArray(r.rel)?r.rel:[]});return '<h2><i class=mi-heart aria-hidden=true></i> Mes préférences</h2><div class="box list"><p class="note" style="margin:0">Dis qui tu cherches : le site classe automatiquement les profils qui te correspondent.</p><div class="g2"><label>Je cherche<select id="xg"><option value="">Peu importe</option><option value="F"'+(r.genre=='F'?' selected':'')+'>Une femme</option><option value="H"'+(r.genre=='H'?' selected':'')+'>Un homme</option></select></label><label>Âge (min – max)<span class="pw"><input id="xa" type="number" inputmode="numeric" value="'+esc(r.amin||18)+'"><input id="xb" type="number" inputmode="numeric" value="'+esc(r.amax||60)+'"></span></label></div><b style="font-size:14px">Communes</b><div>'+chips('xc',COM,r.communes)+'</div><b style="font-size:14px">Ce qu’elle ou il aime</b><div>'+chips('xi',INT,r.ints)+'</div><b style="font-size:14px">Type de relation</b><div>'+chips('xr',REL,r.rel)+'</div><label>Décris la personne idéale (avec tes mots)<textarea id="xd" rows="3" maxlength="300" placeholder="Ex. quelqu’un de sérieux, qui aime voyager et la musique">'+esc(r.desc)+'</textarea></label><button class="b1" onclick="savePrefs()">🔎 Trouver mes profils compatibles</button></div>'}
async function savePrefs(){var uid=me&&me.id;if(!uid)return;var pr={genre:$('xg').value,amin:+$('xa').value||18,amax:+$('xb').value||99,communes:vals('xc'),ints:vals('xi'),rel:vals('xr'),desc:$('xd').value.trim()};try{var r=await malBoundedRequest(sb.rpc('update_my_preferences',{p_preferences:pr}),12000,'Enregistrement des préférences');if(!me||me.id!==uid)return;if(r.error||!r.data)throw r.error||new Error('réponse non confirmée');priv.prefs=r.data;mine.prefs=r.data;await loadMatchData();if(!me||me.id!==uid)return;radar()}catch(error){if(!me||me.id!==uid)return;msg='Préférences non enregistrées : '+(error&&error.message||'réessaie.');draw()}}
function radar(){var n=others().filter(function(p){return fit(mine.prefs,p)>=60}).length,d=document.createElement('div');d.className='wel';d.innerHTML='<div><div class="rdr"><i></i><i></i><i></i><span><i class=mi-heart aria-hidden=true></i></span></div><h2 id="rt">Recherche de personnes compatibles…</h2></div>';document.body.appendChild(d);setTimeout(function(){var t=$('rt');if(!t)return;if(!n){t.textContent='Personne pour l’instant. Invite tes amis !';return}t.innerHTML='🎉 <b id="cn">0</b> personne'+(n>1?'s te correspondent':' te correspond')+' !';var i=0,iv=setInterval(function(){i++;var c=$('cn');if(c)c.textContent=i;if(i>=n)clearInterval(iv)},140);hearts()},1700);setTimeout(function(){d.remove();go('home')},4300)}
var allMsgs=[],lastMsgId=0,pollInit=false,rseen=null,mset=null,swr=null,seen={},notified={};try{seen=JSON.parse(localStorage.getItem('seen')||'{}')}catch(e){}
function malMergeInboxMessages(rows,uid){
 var known=Object.create(null),merged=[],incoming=Array.isArray(rows)?rows:[];
 incoming.concat(allMsgs||[]).forEach(function(m){
  if(!m||m.a!==uid||m.de===uid||m.id==null)return;
  var key=String(m.id);if(!known[key]){known[key]=1;merged.push(m)}
 });
 merged.sort(function(x,y){return (Number(y.id)||0)-(Number(x.id)||0)});
 allMsgs=merged.slice(0,200);
 incoming.forEach(function(m){lastMsgId=Math.max(lastMsgId,Number(m&&m.id)||0)});
 pollInit=true;
}
function markSeen(id){
 // Opening a conversation marks every currently synchronized incoming message as read,
 // not only the 60 rows rendered in the thread. The inbox cache can contain older
 // unread rows that are outside the visible message window.
 var latest=0;
 function includeLatest(rows){
  (rows||[]).forEach(function(m){
   if(m&&m.de==id&&m.a===me.id&&m.created_at){
    var stamp=new Date(m.created_at).getTime();
    if(Number.isFinite(stamp)&&stamp>latest)latest=stamp;
   }
  });
 }
 includeLatest(msgs);
 includeLatest(allMsgs);
 if(latest>(Number(seen[id])||0))seen[id]=latest;
 try{localStorage.setItem('seen',JSON.stringify(seen))}catch(e){}
}
function unr(o){return allMsgs.filter(function(m){return m.a===me.id&&m.de==o&&new Date(m.created_at).getTime()>(Number(seen[o])||0)}).length}
function bdg(k){var n=0;if(k=='chat')n=allMsgs.filter(function(m){return m.a===me.id&&m.de!==me.id&&new Date(m.created_at).getTime()>(Number(seen[m.de])||0)}).length;else if(k=='rdv')n=rdvs.filter(function(x){return x.a==me.id&&x.statut=='attente'}).length;return n?'<em class="bd" role="status" aria-label="'+n+' message'+(n>1?'s':'')+' non lu'+(n>1?'s':'')+'" title="'+n+' message'+(n>1?'s':'')+' non lu'+(n>1?'s':'')+'">'+(n>99?'99+':n)+'</em>':''}
function updNav(){document.querySelectorAll('nav button').forEach(function(el){var s=el.querySelector('span'),e=s&&s.querySelector('.bd');if(e)e.remove();if(s&&el.dataset.k&&me)s.insertAdjacentHTML('beforeend',bdg(el.dataset.k))})}
function beep(){try{var a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=880;g.gain.value=.04;o.start();o.stop(a.currentTime+.12)}catch(e){}}
function toast(t,b,dest,id){var d=document.createElement('div');d.className='toast';d.innerHTML='<b>'+esc(t)+'</b><span>'+esc(b)+'</span>';d.onclick=function(){d.remove();if(dest=='chat'){open=id||null;go('chat')}else go(dest)};document.body.appendChild(d);setTimeout(function(){d.remove()},5500)}
function notify(t,b,dest,id){toast(t,b,dest,id);try{if(navigator.vibrate)navigator.vibrate([100,50,100])}catch(e){}if(document.hidden&&'Notification' in window&&Notification.permission=='granted'&&swr)swr.showNotification(t,{body:b,tag:t+b,vibrate:[100,50,100]});beep()}
// Update progress is meaningful only when an installed app is being replaced, not on first install.
function malShouldShowUpdateProgress(){return !!(navigator.serviceWorker&&navigator.serviceWorker.controller)}
var malUpdateState=null;
function malUpdateProgressUI(percent,label,complete){
 var node=document.getElementById('malUpdateProgressNotice');
 if(!node){
  node=document.createElement('aside');node.id='malUpdateProgressNotice';node.setAttribute('role','status');node.setAttribute('aria-live','polite');
  node.style.cssText='position:fixed;z-index:2147483500;top:12px;left:50%;transform:translateX(-50%);width:min(92vw,420px);padding:13px 15px;border:1px solid #efd7e1;border-radius:14px;background:#fff;color:#321624;box-shadow:0 12px 36px rgba(45,12,27,.16);font:13px/1.4 system-ui,-apple-system,Segoe UI,sans-serif';
  var top=document.createElement('div');top.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px';
  var title=document.createElement('strong');title.textContent='Actualisation de Malachite';title.style.cssText='font-size:13px;font-weight:650';
  var value=document.createElement('span');value.id='malUpdateProgressPercent';value.style.cssText='font-variant-numeric:tabular-nums;font-weight:700;color:#b52c63';top.appendChild(title);top.appendChild(value);
  var track=document.createElement('div');track.style.cssText='height:5px;border-radius:99px;background:#f5e7ed;overflow:hidden';
  var bar=document.createElement('div');bar.id='malUpdateProgressBar';bar.style.cssText='height:100%;width:0%;border-radius:99px;background:#d81b60;transition:width .18s ease';track.appendChild(bar);
  var detail=document.createElement('div');detail.id='malUpdateProgressLabel';detail.style.cssText='margin-top:7px;color:#806372;font-size:12px';
  node.appendChild(top);node.appendChild(track);node.appendChild(detail);document.body.appendChild(node);
 }
 var n=Math.max(0,Math.min(100,Number(percent)||0)),v=document.getElementById('malUpdateProgressPercent'),bar=document.getElementById('malUpdateProgressBar'),d=document.getElementById('malUpdateProgressLabel');
 if(v)v.textContent=Math.round(n)+'%';if(bar)bar.style.width=n+'%';if(d)d.textContent=label||'Mise à jour en cours…';
 if(complete&&node)node.setAttribute('data-complete','true');
}
window.malUpdateProgressUI=malUpdateProgressUI;
function malUpdateProgressStep(percent,label){
 if(!malUpdateState)return;
 malUpdateState.percent=Math.max(malUpdateState.percent||0,Math.min(100,Math.max(0,percent)));
 malUpdateState.label=label||malUpdateState.label;
 if(window.malUpdateProgressUI)window.malUpdateProgressUI(malUpdateState.percent,malUpdateState.label,false);
}
function malUpdateProgressBegin(){
 malUpdateState={percent:0,label:'Préparation de la mise à jour…'};
 if(window.malUpdateProgressUI)window.malUpdateProgressUI(0,malUpdateState.label,false);
}
function malUpdateProgressComplete(label){
 if(!malUpdateState){var stale=document.getElementById('malUpdateProgressNotice');if(stale)stale.remove();return}
 malUpdateState.percent=100;malUpdateState.label=label||'Malachite est à jour';
 if(window.malUpdateProgressUI)window.malUpdateProgressUI(100,malUpdateState.label,true);
 malUpdateState=null;
 setTimeout(function(){var notice=document.getElementById('malUpdateProgressNotice');if(notice)notice.remove()},900);
}
function initSW(){
 if(!('serviceWorker' in navigator)||window.__malSwInitStarted)return;
 window.__malSwInitStarted=true;var applying=false,noticeShown=false,waitingRegistration=null;
 function isBusy(){
  var call=document.getElementById('malCallOverlay'),active=document.activeElement;
  return !!((call&&call.getClientRects().length>0)||(active&&/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)));
 }
 function applyWaitingUpdate(reg){
  if(applying||!reg||!reg.waiting)return false;
  if(isBusy())return false;
  applying=true;malUpdateProgressBegin();malUpdateProgressStep(92,'Nouvelle version téléchargée · activation…');
  var notice=document.getElementById('malSwUpdateNotice');if(notice)notice.remove();
  reg.waiting.postMessage({type:'SKIP_WAITING'});return true;
 }
 function offerUpdate(reg){
  if(!reg||!reg.waiting)return;
  waitingRegistration=reg;
  if(!noticeShown){
   noticeShown=true;var notice=document.createElement('aside');notice.id='malSwUpdateNotice';notice.className='toast mal-update-toast';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
   notice.innerHTML='<div class="mal-update-copy"><b>Nouvelle actualisation du site Malachite</b><span>Une version améliorée est prête. Appuie sur « Actualiser maintenant » pour l’installer.</span></div><button type="button" class="b1">Actualiser maintenant</button>';
   notice.querySelector('button').addEventListener('click',function(){if(!applyWaitingUpdate(reg)&&isBusy())alert('Termine ton appel avant d’actualiser Malachite ou ferme ton champ de saisie.');});
   document.body.insertBefore(notice,document.body.firstChild);
  }
  // Never activate or reload automatically: each member chooses when to refresh.
 }
 window.malCheckForServiceWorkerUpdate=function(){
  var registration=swr;
  if(registration)return registration.update().then(function(){offerUpdate(registration);return !!registration.waiting}).catch(function(error){console.warn('Vérification manuelle de la mise à jour indisponible',error);return false});
  return navigator.serviceWorker.getRegistration().then(function(registration){
   if(!registration)return false;swr=registration;
   return registration.update().then(function(){offerUpdate(registration);return !!registration.waiting});
  }).catch(function(error){console.warn('Vérification manuelle de la mise à jour indisponible',error);return false});
 };
 navigator.serviceWorker.addEventListener('message',function(event){
  var data=event.data||{};
  if(data.type==='MAL_UPDATE_FAILED'){malUpdateState=null;var failedNotice=document.getElementById('malUpdateProgressNotice');if(failedNotice)failedNotice.remove();return;}
  if(data.type!=='MAL_UPDATE_PROGRESS'||!malShouldShowUpdateProgress())return;
  if(!malUpdateState)malUpdateProgressBegin();
  malUpdateProgressStep(data.percent,data.label);
 });
 var hadController=!!navigator.serviceWorker.controller;
 function reloadAfterSwUpdate(){
  if(window.__malControllerReloadStarted)return;
  if(isBusy()){
   var notice=document.getElementById('malSwActivatedNotice');
   if(!notice){notice=document.createElement('aside');notice.id='malSwActivatedNotice';notice.className='toast mal-update-toast';notice.setAttribute('role','status');notice.innerHTML='<div class="mal-update-copy"><b>Mise à jour prête</b><span>Termine ton appel ou ton édition ; Malachite redémarrera ensuite.</span></div><button type="button" class="b1">Redémarrer</button>';notice.querySelector('button').addEventListener('click',function(){if(isBusy()){alert('Termine ton appel ou ferme ton champ de saisie avant de redémarrer.');return}window.__malControllerReloadStarted=true;malUpdateProgressComplete('Mise à jour terminée · redémarrage…');setTimeout(function(){window.location.reload()},450)});document.body.appendChild(notice)}
   return;
  }
  window.__malControllerReloadStarted=true;
  malUpdateProgressComplete('Mise à jour terminée · redémarrage…');
  setTimeout(function(){window.location.reload()},450);
 }
 navigator.serviceWorker.addEventListener('controllerchange',function(){
  if(!hadController){hadController=true;return}
  if(window.__malControllerReloadStarted)return;
  if(applying)malUpdateProgressStep(98,'Activation terminée · préparation du redémarrage…');
  setTimeout(reloadAfterSwUpdate,120);
 });
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(function(reg){
  swr=reg;offerUpdate(reg);
  reg.addEventListener('updatefound',function(){
   var worker=reg.installing;if(!worker)return;
   worker.addEventListener('statechange',function(){if(worker.state==='installed')offerUpdate(reg)});
  });
  reg.update().then(function(){offerUpdate(reg)}).catch(function(){});
  window.addEventListener('online',function(){runPeriodicUpdateCheck()});
  // A waiting update remains available until the member taps the refresh button.
  
  var updateCheckTimer=null,updateCheckBusy=false;
  function runPeriodicUpdateCheck(){
   if(document.hidden||updateCheckBusy)return;
   updateCheckBusy=true;
   reg.update().then(function(){offerUpdate(reg)}).catch(function(){}).finally(function(){
    updateCheckBusy=false;
    schedulePeriodicUpdateCheck();
   });
  }
  function schedulePeriodicUpdateCheck(){
   if(updateCheckTimer){clearTimeout(updateCheckTimer);updateCheckTimer=null}
   if(document.hidden)return;
   updateCheckTimer=window.setTimeout(function(){updateCheckTimer=null;runPeriodicUpdateCheck()},900000);
  }
  document.addEventListener('visibilitychange',function(){
   if(document.hidden){if(updateCheckTimer){clearTimeout(updateCheckTimer);updateCheckTimer=null}return}
   // Checking for updates is automatic; installing one always requires an explicit tap.
   runPeriodicUpdateCheck();
  });
  schedulePeriodicUpdateCheck();
 }).catch(function(error){console.warn('Mise à jour Malachite indisponible',error)});
}
initSW();

function askNotif(){if(!('Notification' in window)){alert('Ton navigateur ne gère pas les notifications.');return}Notification.requestPermission().then(function(){draw(true)})}
function rdvEvents(){var cur={},now=Date.now();rdvs.forEach(function(x){cur[x.id]=x.statut});if(rseen)rdvs.forEach(function(x){if(rseen[x.id]===undefined&&x.a==me.id)notify('📅 Invitation à un rendez-vous',((prof(x.de)||{}).prenom||'Quelqu’un')+' · '+x.lieu,'rdv','rdv-'+x.id);else if(rseen[x.id]==='attente'&&x.statut=='confirme'&&x.de==me.id)notify('✅ Rendez-vous confirmé',((prof(x.a)||{}).prenom||'Ton match')+' a confirmé','rdv','rdv-'+x.id)});rseen=cur;rdvs.forEach(function(x){var t=new Date(x.quand)-now;if(x.statut=='confirme'&&t>0&&t<3*36e5&&!notified['r'+x.id]){notified['r'+x.id]=1;notify('🔔 Rappel : rendez-vous bientôt','Dans '+Math.round(t/6e4)+' min · '+x.lieu,'rdv','reminder-rdv-'+x.id)}})}
var pollBusy=false,rdvPolledAt=0;
async function poll(){
 var uid=me&&me.id;
 if(!uid||document.hidden||pollBusy)return;
 pollBusy=true;
 try{
  var messageTask=null;
  if(tab!=='chat'){
   var query=sb.from('messages').select('id,de,a,texte,created_at,media_type').or('de.eq.'+uid+',a.eq.'+uid);
   query=pollInit?query.gt('id',lastMsgId).order('id',{ascending:true}).limit(100):query.order('id',{ascending:false}).limit(200);
   messageTask=malChatRequest(query,12000);
  }
  var shouldRefreshRdv=tab==='rdv'||Date.now()-rdvPolledAt>300000;
  var tasks=await Promise.all([messageTask||Promise.resolve(null),shouldRefreshRdv?loadRdv():Promise.resolve(null)]);
  if(!me||me.id!==uid||document.hidden)return;
  var r=tasks[0];
  if(r&&!r.error){
   var batch=r.data||[];
   // Persistent message notifications are created by the database trigger; no duplicate polling toast.
   var known=Object.create(null),merged=[];
   (batch.concat(allMsgs||[])).forEach(function(m){var key=String(m.id);if(!known[key]){known[key]=1;merged.push(m)}});
   allMsgs=merged.slice(0,200);
   var mx=batch.reduce(function(a,m){return Math.max(a,Number(m.id)||0)},lastMsgId);
   lastMsgId=Math.max(lastMsgId,mx);pollInit=true;
  }
  if(shouldRefreshRdv)rdvPolledAt=Date.now();
  rdvEvents();
  var ids=tab==='chat'?(open?[open]:convs.map(function(x){return x.o}).filter(Boolean)):profs.map(function(x){return x.id}).filter(Boolean);
  if(ids.length&&!presenceReady){
   var q=await malChatRequest(sb.from('profiles').select('id,derniere_vue').in('id',Array.from(new Set(ids)).slice(0,100)),8000);
   if(!me||me.id!==uid||document.hidden)return;
   (q.data||[]).forEach(function(x){var pp=prof(x.id);if(pp)pp.derniere_vue=x.derniere_vue});
  }
  var e=$('pst');if(e&&open)e.innerHTML=presence(prof(open));updNav();
 }catch(error){console.warn('Synchronisation périodique Malachite',error)}
 finally{pollBusy=false}
}
var matchPollBusy=false,matchPollCursor=0,matchPollKnown={};
function resetMatchPollState(){mset=null;matchPollKnown={};matchPollCursor=0}
async function matchPoll(){
 var uid=me&&me.id;
 if(!uid||document.hidden||matchPollBusy)return;
 matchPollBusy=true;
 try{
  var likedIds=Object.keys(ans).filter(function(k){return ans[k]===true});
  if(!likedIds.length){matchPollCursor=0;return}
  var count=Math.min(12,likedIds.length),start=matchPollCursor%likedIds.length,ids=[];
  for(var i=0;i<count;i++)ids.push(likedIds[(start+i)%likedIds.length]);
  matchPollCursor=(start+count)%likedIds.length;
  var results=await Promise.all(ids.map(function(id){return malChatRequest(sb.rpc('est_match',{p_autre:id}),8000)}));
  if(!me||me.id!==uid||document.hidden)return;
  var cur=Object.assign({},mset||{}),known=Object.assign({},matchPollKnown);
  results.forEach(function(result,index){
   if(result&&!result.error){
    var id=ids[index],now=!!result.data,previous=cur[id]===true;
    if(known[id]&&!previous&&now)notify('💘 C’est un match !',((prof(id)||{}).prenom||'Quelqu’un')+' t’aime aussi','chat',id);
    cur[id]=now;known[id]=true;
   }
  });
  mset=cur;matchPollKnown=known;
 }catch(error){console.warn('Vérification des matchs Malachite',error)}
 finally{matchPollBusy=false}
}
function ago(t){var d=new Date(t);if(!Number.isFinite(d.getTime()))return 'Date indisponible';return d.toDateString()==new Date().toDateString()?d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}
var chatListFilter='all',chatListQuery='';
function malResetChatListState(){chatListGeneration++;chatListCursorId='';chatListHasMore=false;chatListLoadMoreBusy=false;chatListLoadMoreError=false;chatListLoading=false;chatListLoadError=false;convs=[];msgs=[];open=null;chatCursor=null;chatCursorId=0;chatCursorFor=null;chatBeforeId=0;chatHasOlder=false;chatOlderBusy=false;chatInitialLoading=false;chatListQuery='';chatListFilter='all'}
function updateChatListVisibility(){
 var rows=document.querySelectorAll('.mal-conversation-row'),visible=0;
 rows.forEach(function(row){
  var matchesQuery=!chatListQuery||String(row.dataset.search||'').indexOf(chatListQuery)>=0;
  var matchesFilter=chatListFilter==='all'||row.dataset.unread==='true';
  var show=matchesQuery&&matchesFilter;row.hidden=!show;if(show)visible++;
 });
 var empty=$('malChatNoResults');if(empty)empty.hidden=visible>0||!rows.length;
 var chips=document.querySelectorAll('.mal-chat-list-filter');
 chips.forEach(function(button){var active=button.dataset.filter===chatListFilter;button.classList.toggle('active',active);button.setAttribute('aria-pressed',active?'true':'false')});
}
function filterChatList(value){chatListQuery=String(value||'').trim().toLocaleLowerCase('fr');updateChatListVisibility()}
function setChatListFilter(value){chatListFilter=value==='unread'?'unread':'all';updateChatListVisibility()}
function chat(){
 if(open)return thread();
 var rows=convs.length?convs.map(function(c){
  var p=prof(c.o)||{},u=unr(c.o),name=p.prenom||'Membre',preview=(c.me?'Toi : ':'')+(c.t||'').slice(0,90);
  var searchable=(name+' '+preview+' '+(p.username||'')).toLocaleLowerCase('fr');
  return '<button type="button" class="conv mal-conversation-row'+(u?' un':'')+'" data-unread="'+(u?'true':'false')+'" data-search="'+esc(searchable)+'" onclick="openConv(\''+c.o+'\')"><span class="conv-avatar" onclick="event.stopPropagation();viewProf(\''+c.o+'\')" role="button" aria-label="Voir le profil de '+esc(name)+'">'+av(p)+'</span><div class="cb2"><div class="cn"><b>'+esc(name)+(online(p)?'<i class="dot"></i>':'')+(u?'<i class="mal-unread-dot" aria-label="Messages non lus"></i>':'')+'</b><span class="ct">'+ago(c.at)+'</span></div><div class="cm">'+esc(preview)+(u?'<em class="bd2">'+u+'</em>':'')+'</div></div><span class="mal-conversation-chevron" aria-hidden="true">›</span></button>';
 }).join(''):chatListLoading?'<div class="mal-chat-empty" role="status"><span>♡</span><b>Chargement de tes conversations…</b><p>Nous vérifions tes messages.</p></div>':chatListLoadError?'<div class="mal-chat-empty" role="alert"><span>!</span><b>Impossible de charger tes conversations</b><p>Vérifie ta connexion puis réessaie.</p><button type="button" class="b1" onclick="loadChat()">Réessayer</button></div>':'<div class="mal-chat-empty mal-chat-welcome"><span class="mal-chat-welcome-icon">✦</span><small>TON ESPACE DE DISCUSSION</small><b>Et si on faisait connaissance ?</b><p>Tu peux écrire depuis un profil sans attendre un Match, ou découvrir les personnes qui t’ont aimé.</p><div class="mal-chat-welcome-actions"><button type="button" class="b1" onclick="go(\'home\')">Découvrir les membres <span>→</span></button><button type="button" onclick="go(\'match\')">Voir Match</button></div><em>Un premier message peut ouvrir une belle histoire.</em></div>';
 var loadMore=chatListHasMore?'<div class="mal-chat-list-more"><button type="button" class="b1" onclick="loadMoreChatList()" '+(chatListLoadMoreBusy?'disabled':'')+'>'+(chatListLoadMoreBusy?'Chargement…':chatListLoadMoreError?'Réessayer':'Charger plus de conversations')+'</button></div>':'';
 var loadError=chatListLoadError&&convs.length?'<div class="mal-chat-empty" role="alert" style="padding:12px">Impossible d’actualiser les conversations. <button type="button" class="b1" onclick="loadChat()">Réessayer</button></div>':'';
 var pushPrompt=(window.malMessagePushEnabledForCurrentUser&&window.malMessagePushEnabledForCurrentUser())||(window.malMessagePushPromptHandledForCurrentUser&&window.malMessagePushPromptHandledForCurrentUser())?'':'<section class="mal-chat-push-prompt" aria-label="Notifications des messages"><div><b>Ne manque aucun message</b><span>Reçois une alerte même lorsque Malachite est en arrière-plan.</span><small id="malChatPushPromptStatus" role="status" aria-live="polite"></small></div><button type="button" onclick="(async function(button){var ok=window.malActivateMessagePushFromChat?await window.malActivateMessagePushFromChat(button):false;if(ok){var prompt=button.closest(\".mal-chat-push-prompt\");if(prompt)prompt.remove()}})(this)">Activer les alertes</button><button type="button" aria-label="Plus tard" title="Plus tard" onclick="window.malDismissMessagePushPromptFromChat(this)">Plus tard</button></section>';
 return '<section class="mal-chat-list-page"><header class="mal-chat-list-head"><button type="button" class="mal-chat-site-back" onclick="go(\'home\')" aria-label="Retourner au site" title="Retourner au site"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18 9 12l6-6"/><path d="M9 12h12"/></svg></button><div><span class="ml-auth-kicker">MALACHITE · ÉCHANGES</span><h1>Messages</h1><p>Écris depuis un profil ou poursuis une conversation après un Match.</p></div><button type="button" class="mal-chat-new" onclick="go(\'home\')" aria-label="Découvrir des membres">＋</button></header><div id="malStoriesMount"><section class="mal-stories" aria-label="Stories"><div class="mal-stories-head"><b>Stories</b><small>Photos, vidéos et petits moments · 24 h</small></div><div class="mal-stories-row"><button type="button" class="mal-story-item" onclick="if(window.malStoriesOpenComposer)window.malStoriesOpenComposer();else alert(&quot;Les Stories sont en cours de chargement. Réessaie dans un instant.&quot;)" aria-label="Ajouter une Story"><span class="mal-story-ring seen"><span class="mal-story-avatar">＋</span><span class="mal-story-add">＋</span></span><strong>Ma Story</strong></button></div><div class="mal-stories-error" role="status" aria-live="polite"></div></section></div><div id="malGroupsMount"></div><label class="mal-chat-search"><span aria-hidden="true">⌕</span><input type="search" value="'+esc(chatListQuery)+'" placeholder="Rechercher une conversation" aria-label="Rechercher une conversation" oninput="filterChatList(this.value)"><button type="button" onclick="filterChatList(\'\');var input=this.parentNode.querySelector(\'input\');if(input)input.value=\'\'" aria-label="Effacer la recherche">×</button></label><div class="mal-chat-list-filters"><button type="button" class="mal-chat-list-filter" data-filter="all" aria-pressed="true" onclick="setChatListFilter(\'all\')">Toutes</button><button type="button" class="mal-chat-list-filter" data-filter="unread" aria-pressed="false" onclick="setChatListFilter(\'unread\')">Non lues</button></div>'+pushPrompt+'<div class="list mal-chat-conversations">'+rows+'</div>'+loadError+loadMore+'<div id="malChatNoResults" class="mal-chat-no-results" hidden>Aucune conversation ne correspond à cette recherche.</div></section>';
}

async function call(){alert('Les appels vidéo sont temporairement désactivés pour protéger la confidentialité.');}
var TH=[['Rose bonbon','linear-gradient(180deg,#FFF5F9,#FFD9E8)','#7A5566'],['Lavande','linear-gradient(180deg,#F6F0FF,#DCCBFF)','#5B4B7A'],['Ciel','linear-gradient(180deg,#EFF8FF,#BFE3FF)','#3F6280'],['Menthe','linear-gradient(180deg,#F0FFF7,#BDF1D6)','#3C6B55'],['Pêche','linear-gradient(180deg,#FFF6EE,#FFD3B5)','#7A5A45'],['Coucher de soleil','linear-gradient(180deg,#FFB199,#FF0844)','#fff'],['Océan','linear-gradient(180deg,#43C6AC,#191654)','#fff'],['Nuit étoilée','linear-gradient(180deg,#232526,#414345)','#ddd'],['Or','linear-gradient(180deg,#FFF8E1,#F5C451)','#6B4E10'],['Cerise','linear-gradient(180deg,#E6195E,#7A0A33)','#fff']],cth=0,thOpen=false;
try{cth=+localStorage.getItem('cth')||0}catch(e){}
function setTh(i){cth=i;try{localStorage.setItem('cth',i)}catch(e){}thOpen=false;draw(true)}
function openConv(id){if(!id||!me)return;if(id===me.id){msg='Conversation invalide : ton propre compte ne peut pas être destinataire.';return}closeTypingChannel();chatDetailsOpen=false;open=id;tab='chat';startTypingChannel(id);chatCursor=null;chatCursorId=0;chatBeforeId=0;chatHasOlder=false;chatCursorFor=null;chatInitialLoading=true;blockedCurrent=false;blockedCheckedFor=null;msgs=[];lastSig='';replyDraft=null;msg='';clearInterval(timer);persistMalView();draw(true);loadChat();timer=setInterval(function(){if(tab==='chat'&&open&&!document.hidden)loadChat()},15000)}
async function openLinkedMessage(userId,messageId){
 var uid=me&&me.id;if(!uid||!userId||!messageId)return;
 var target=String(userId),targetMessage=Number(messageId);
 if(!Number.isSafeInteger(targetMessage)||targetMessage<1){openConv(target);return}
 openConv(target);
 for(var attempt=0;attempt<80;attempt++){
  if(!me||me.id!==uid||open!==target||tab!=='chat')return;
  if(!chatLoadBusyKeys[target]&&chatCursorFor===target)break;
  await new Promise(function(resolve){setTimeout(resolve,40)});
 }
 if(!me||me.id!==uid||open!==target||tab!=='chat')return;
 try{
  var result=await malBoundedRequest(sb.from('messages').select('id,de,a,texte,created_at,media_type,media_url')
   .or('and(de.eq.'+uid+',a.eq.'+target+'),and(de.eq.'+target+',a.eq.'+uid+')')
   .lte('id',targetMessage).order('id',{ascending:false}).limit(60),12000,'Ouverture du message ciblé');
  if(!me||me.id!==uid)return;
  if(result.error)throw result.error;
  var rows=(result.data||[]);
  if(!rows.some(function(row){return Number(row.id)===targetMessage})){
   var exact=await malBoundedRequest(sb.from('messages').select('id,de,a,texte,created_at,media_type,media_url').eq('id',targetMessage).maybeSingle(),8000,'Vérification du message ciblé');
   if(!me||me.id!==uid)return;
   if(exact.error||!exact.data||!((exact.data.de===me.id&&exact.data.a===target)||(exact.data.de===target&&exact.data.a===me.id))){
    console.warn('Message lié introuvable ou inaccessible',exact.error||'not found');return;
   }
   rows.push(exact.data);rows.sort(function(a,b){return Number(a.id)-Number(b.id)});
  }else rows.reverse();
  if(!me||me.id!==uid||open!==target||tab!=='chat')return;
  msgs=rows;chatCursorFor=target;
  chatCursorId=rows.reduce(function(max,row){return Math.max(max,Number(row.id)||0)},0);
  chatBeforeId=rows.length?(Number(rows[0].id)||0):0;
  chatHasOlder=rows.length===60;chatInitialLoading=false;lastSig='';
  await resolveMessagesMedia(rows);
  if(!me||me.id!==uid||open!==target||tab!=='chat')return;
  draw(true);
  if(typeof loadReceiptsForRows==='function')loadReceiptsForRows(rows).catch(function(error){console.warn('Accusés du message ciblé',error)});
  requestAnimationFrame(function(){
   var node=document.querySelector('[data-message-id="'+targetMessage+'"]');
   if(node){node.scrollIntoView({behavior:'auto',block:'center'});node.classList.add('mal-notification-target-message');setTimeout(function(){node.classList.remove('mal-notification-target-message')},2400)}
  });
 }catch(error){console.warn('Ouverture du message depuis une notification',error)}
}
window.openLinkedMessage=openLinkedMessage;

function closeConv(){closeTypingChannel();chatDetailsOpen=false;open=null;chatCursor=null;chatCursorId=0;chatBeforeId=0;chatHasOlder=false;chatCursorFor=null;chatInitialLoading=false;msgs=[];lastSig='';go('chat')}
function malSyncNavigationState(){var nav=$('nav');if(!nav)return;Array.from(nav.querySelectorAll('button[data-k]')).forEach(function(button){var active=button.getAttribute('data-k')===tab;button.classList.toggle('on',active);button.setAttribute('aria-current',active?'page':'false');button.setAttribute('aria-pressed',active?'true':'false')})}
function goTab(k){if(!k||!me||malStartupPending)return;if(k==='chat'){open=null;chatCursor=null;chatCursorId=0;chatBeforeId=0;chatHasOlder=false;chatCursorFor=null;chatInitialLoading=false;msgs=[];lastSig=''}go(k);malSyncNavigationState()}
// One delegated click path only: native touch already produces a click.
// Avoid competing touchend/pointerup/click handlers that can trigger two renders.
function malNavigationButtonFromEvent(event){
 var path=event&&typeof event.composedPath==='function'?event.composedPath():[];
 for(var i=0;i<path.length;i++){
  var node=path[i];
  if(node&&node.matches&&node.matches('nav#nav button[data-k]'))return node;
 }
 var target=event&&event.target;
 if(target&&target.nodeType===3)target=target.parentElement;
 return target&&target.closest?target.closest('nav#nav button[data-k]'):null;
}
function malActivateNavigation(event){
 if(!event||event.type!=='click'||event.__malNavigationHandled)return;
 var button=malNavigationButtonFromEvent(event);
 if(!button)return;
 event.__malNavigationHandled=true;
 if(button.disabled||malStartupPending||!me)return;
 var key=button.getAttribute('data-k');if(!key)return;
 event.preventDefault();event.stopPropagation();
 goTab(key);
}
function malBindStableNavigation(){
 // Window capture survives nav replacement and catches SVG/text taps on Android WebView.
 if(!window.__malStableNavigationBound){
  window.__malStableNavigationBound=true;
  window.addEventListener('click',malActivateNavigation,true);
 }
 // Keep a second, local route on the live nav as a fallback if a host/WebView
 // drops the window-level click while restoring a page after service-worker reload.
 var nav=$('nav');
 if(nav&&!nav.__malLocalNavigationBound){
  nav.__malLocalNavigationBound=true;
  nav.addEventListener('click',malActivateNavigation,true);
 }
 var buttons=nav?nav.querySelectorAll('button[data-k]'):[];
 Array.prototype.forEach.call(buttons,function(button){
  if(button.__malDirectNavigationBound)return;
  button.__malDirectNavigationBound=true;
  button.addEventListener('click',malActivateNavigation,true);
 });
}
function online(p){if(!p||!p.id)return false;if(presenceReady)return !!onlineIds[p.id];return !!(p.derniere_vue&&Date.now()-new Date(p.derniere_vue)<120000)}
function presence(p){
 if(online(p))return '<span class="on2">🟢 En ligne</span>';
 var t=p&&p.derniere_vue?new Date(p.derniere_vue):null;if(!t||!Number.isFinite(t.getTime()))return '<span class="off">Hors ligne</span>';
 var diff=Math.max(0,Date.now()-t.getTime()),label;
 if(diff<60000)label='à l’instant';
 else if(diff<3600000)label='il y a '+Math.max(1,Math.floor(diff/60000))+' min';
 else if(diff<86400000)label='il y a '+Math.max(1,Math.floor(diff/3600000))+' h';
 else if(diff<172800000)label='hier à '+t.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 else label='le '+t.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})+' à '+t.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 return '<span class="off">Hors ligne · '+label+'</span>';
}
function refreshPresenceUI(){
 var state=presenceChannel&&presenceChannel.presenceState?presenceChannel.presenceState():{};
 onlineIds=Object.create(null);
 Object.keys(state||{}).forEach(function(key){(state[key]||[]).forEach(function(meta){var id=meta&&meta.user_id||key;if(id)onlineIds[id]=true})});
 presenceReady=true;
 var profileNode=document.querySelector('.mal-profile-presence');
 if(profileNode)profileNode.innerHTML=presence(malProfileViewerUser||prof(open)||{});
 if(tab==='chat'&&open){var node=$('pst');if(node)node.innerHTML=presence(prof(open)||{})}
 else if(tab==='chat')draw(true);
}
function trackPresence(){if(!presenceChannel||!me||document.hidden)return;presenceChannel.track({user_id:me.id,online:true}).catch(function(error){console.warn('Présence Malachite non publiée',error)})}
function schedulePresenceReconnect(){
 presenceReady=false;
 if(presenceReconnectTimer)return;
 var delay=Math.min(30000,1000*Math.pow(2,Math.min(presenceReconnectAttempt,5)));
 presenceReconnectAttempt=Math.min(presenceReconnectAttempt+1,5);
 presenceReconnectTimer=setTimeout(function(){
  presenceReconnectTimer=null;
  if(!me||me.id!==presenceUserId)return;
  if(document.hidden){schedulePresenceReconnect();return}
  restartPresence();
 },delay);
}
function restartPresence(){
 if(presenceReconnectTimer){clearTimeout(presenceReconnectTimer);presenceReconnectTimer=null}
 if(presenceChannel){var previousChannel=presenceChannel;presenceChannel=null;sb.removeChannel(previousChannel)}
 presenceUserId=null;
 startPresence();
}
function startPresence(){
 if(!me)return;
 if(presenceChannel&&presenceUserId===me.id)return;
 if(presenceChannel){var previousChannel=presenceChannel;presenceChannel=null;sb.removeChannel(previousChannel)}
 presenceUserId=me.id;presenceReady=false;onlineIds=Object.create(null);
 var channel=sb.channel('malachite-online-v1');presenceChannel=channel;
 channel.on('presence',{event:'sync'},function(){if(presenceChannel===channel)refreshPresenceUI()})
  .on('presence',{event:'join'},function(){if(presenceChannel===channel)refreshPresenceUI()})
  .on('presence',{event:'leave'},function(){if(presenceChannel===channel)refreshPresenceUI()})
  .subscribe(function(status,error){
   if(presenceChannel!==channel)return;
   if(status==='SUBSCRIBED'){
    presenceReconnectAttempt=0;
    if(presenceReconnectTimer){clearTimeout(presenceReconnectTimer);presenceReconnectTimer=null}
    refreshPresenceUI();trackPresence();
   }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
    presenceReady=false;console.warn('Canal de présence indisponible : '+status,error||'');schedulePresenceReconnect();
   }
  });
}
function stopPresence(){
 if(presenceReconnectTimer){clearTimeout(presenceReconnectTimer);presenceReconnectTimer=null}
 presenceReconnectAttempt=0;
 if(presenceChannel){var previousChannel=presenceChannel;presenceChannel=null;sb.removeChannel(previousChannel)}
 presenceUserId=null;presenceReady=false;onlineIds=Object.create(null);
}
function scheduleTypingReconnect(id){
 if(!me||!id||open!==id||typingTarget!==id||typingReconnectTimer)return;
 var delay=Math.min(30000,1000*Math.pow(2,Math.min(typingReconnectAttempt,5)));
 typingReconnectAttempt=Math.min(typingReconnectAttempt+1,5);
 typingReconnectTimer=setTimeout(function(){
  typingReconnectTimer=null;
  if(!me||open!==id||typingTarget!==id)return;
  if(document.hidden){scheduleTypingReconnect(id);return}
  startTypingChannel(id);
 },delay);
}
function startTypingChannel(id){
 if(!me||!id)return;
 if(typingReconnectTimer){clearTimeout(typingReconnectTimer);typingReconnectTimer=null}
 if(typingChannel){stopTyping();var previousChannel=typingChannel;typingChannel=null;sb.removeChannel(previousChannel)}
 typingTarget=id;var pair=[me.id,id].sort().join(':');
 var channel=sb.channel('malachite-typing-'+pair);typingChannel=channel;
 channel.on('broadcast',{event:'typing'},function(event){
  if(typingChannel!==channel)return;
  var payload=event&&event.payload||{};if(payload.user_id===me.id)return;var node=$('chatTyping');if(!node)return;node.hidden=!payload.typing;clearTimeout(typingHideTimer);if(payload.typing)typingHideTimer=setTimeout(function(){var current=$('chatTyping');if(current)current.hidden=true},2200);
 }).subscribe(function(status,error){
  if(typingChannel!==channel)return;
  if(status==='SUBSCRIBED'){
   typingReconnectAttempt=0;
   if(typingReconnectTimer){clearTimeout(typingReconnectTimer);typingReconnectTimer=null}
  }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
   console.warn('Canal de saisie indisponible',error||status);
   typingChannel=null;sb.removeChannel(channel);scheduleTypingReconnect(id);
  }
 });
}
function setTyping(){if(!typingChannel||!me||typingTarget!==open)return;var input=$('mi');if(!input||!input.value.trim()){stopTyping();return}if(!typingActive){typingActive=true;typingChannel.send({type:'broadcast',event:'typing',payload:{user_id:me.id,typing:true}})}clearTimeout(typingStopTimer);typingStopTimer=setTimeout(stopTyping,1400)}
function stopTyping(){clearTimeout(typingStopTimer);if(typingChannel&&typingActive&&me)typingChannel.send({type:'broadcast',event:'typing',payload:{user_id:me.id,typing:false}});typingActive=false}
function closeTypingChannel(){stopTyping();clearTimeout(typingHideTimer);if(typingReconnectTimer){clearTimeout(typingReconnectTimer);typingReconnectTimer=null}typingReconnectAttempt=0;if(typingChannel){var previousChannel=typingChannel;typingChannel=null;sb.removeChannel(previousChannel)}typingTarget=null}
function beat(force){if(!me||(!force&&document.hidden))return;sb.from('profiles').update({derniere_vue:new Date().toISOString()}).eq('id',me.id).then(function(r){if(r&&r.error)console.warn('Mise à jour de la dernière présence',r.error)})}
/* Decorative background particles removed: no recurring DOM insertion. */
function thread(){var p=prof(open)||{},day='',T=TH[cth],h=fxl()+'<div class="chtop"><div class="top"><button onclick="closeConv()" aria-label="Retour" style="padding:8px 12px">←</button>'+'<button class="mal-chat-profile" type="button" data-profile-id="'+esc(open)+'" onclick="window.malOpenProfile(this.dataset.profileId)" aria-label="Ouvrir le profil de '+esc(p.prenom||'ce membre')+'">'+av(p)+'<span><b>'+esc(p.prenom||'Membre')+'</b><small id="pst">'+presence(p)+'</small></span><i>Voir le profil ›</i></button><button type="button" class="mal-chat-call-action" '+(mutual&&!blockedCurrent?'':'disabled')+' onclick="window.call&&window.call(\'audio\')" aria-label="Appel audio" title="Appel audio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 11.2 19a19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg></button><button type="button" class="mal-chat-call-action" '+(mutual&&!blockedCurrent?'':'disabled')+' onclick="window.call&&window.call(\'video\')" aria-label="Appel vidéo" title="Appel vidéo"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3z"/></svg></button><button type="button" class="mal-chat-more" aria-label="Plus d&#39;options" aria-expanded="'+(chatDetailsOpen?'true':'false')+'" onclick="chatDetailsOpen=!chatDetailsOpen;draw(true)">⋮</button></div>'+(thOpen?'<div class="ths">'+TH.map(function(t,i){return '<button class="'+(i==cth?'sel':'')+'" title="'+t[0]+'" style="background:'+t[1]+'" onclick="setTh('+i+')"></button>'}).join('')+'</div><div class="note">Fond : '+esc(T[0])+'</div>':'')+(chatDetailsOpen?'<section class="mal-chat-details"><button type="button" onclick="window.malOpenProfile(\''+esc(open)+'\')"><i class=mi-user aria-hidden=true></i> Voir le profil</button><button type="button" onclick="thOpen=!thOpen;draw(true)"><i class=mi-palette aria-hidden=true></i> Fond de discussion</button><button type="button" onclick="toggleBlock(open)"><i class=mi-ban aria-hidden=true></i> Bloquer / débloquer</button><button type="button" onclick="window.malEnableCallNotifications&&window.malEnableCallNotifications()"><i class=mi-bell aria-hidden=true></i> Activer les alertes d’appel</button><div id="chatMatchBox">'+matchBox()+'</div></section>':'')+'</div><div id="chatTyping" class="chat-typing" aria-live="polite" hidden><span></span><span></span><span></span> '+esc(p.prenom||'Cette personne')+' écrit…</div><div class="chat" id="msgs" style="--cfg:'+T[2]+'">';
msgs.forEach(function(m,i){var d=new Date(m.created_at),k=d.toDateString();if(k!=day){day=k;h+='<div class="dsep">'+(k==new Date().toDateString()?'Aujourd’hui':d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))+'</div>'}h+=bub(m,i)});
if(!msgs.length){if(chatInitialLoading)h+='<div class="chat-loading"><span class="chat-loading-dot"></span> Ouverture de la conversation…</div>';else h+='<div class="dsep">Dis bonjour 👋</div><div class="ice">'+ICE.map(function(t,i){return '<button onclick="ice('+i+')">'+esc(t)+'</button>'}).join('')+'</div>'}
return h+'</div>'+(blockedCurrent?'<div class="sendbar"><div class="note"><i class=mi-ban aria-hidden=true></i> Envoi de messages et médias désactivé pour cette conversation.</div></div>':'<div class="sendbar">'+(replyDraft?'<div class="reply-preview"><div><b>Réponse à '+esc(replyDraft.name)+'</b><span>'+esc(replyDraft.text)+'</span></div><button type="button" onclick="cancelReply()" aria-label="Annuler la réponse">✕</button></div>':'')+'<div class="err" id="chatSendError"'+(msg?'':' hidden')+'>'+esc(msg)+'</div>' + (/Premium/.test(msg)?'<button style="margin:4px 0" onclick="go(\'offres\')"><i class=mi-star aria-hidden=true></i> Voir Premium</button>':'')+'<div class="chat-emoji-panel" id="chatEmojiPanel" hidden><button type="button" onclick="insertChatEmoji(this.textContent)">😊</button><button type="button" onclick="insertChatEmoji(this.textContent)">😂</button><button type="button" onclick="insertChatEmoji(this.textContent)">🥰</button><button type="button" onclick="insertChatEmoji(this.textContent)">😍</button><button type="button" onclick="insertChatEmoji(this.textContent)">😘</button><button type="button" onclick="insertChatEmoji(this.textContent)">❤️</button><button type="button" onclick="insertChatEmoji(this.textContent)">🌹</button><button type="button" onclick="insertChatEmoji(this.textContent)">🎉</button><button type="button" onclick="insertChatEmoji(this.textContent)">🤗</button><button type="button" onclick="insertChatEmoji(this.textContent)">👍</button><div class="chat-sticker-label" style="width:100%;font-weight:700;font-size:12px">Stickers · toucher pour envoyer</div><div class="chat-stickers" style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" style="font-size:26px" onclick="sendSticker(&quot;🥰&quot;)">🥰</button><button type="button" style="font-size:26px" onclick="sendSticker(&quot;😂&quot;)">😂</button><button type="button" style="font-size:26px" onclick="sendSticker(&quot;😍&quot;)">😍</button><button type="button" style="font-size:26px" onclick="sendSticker(&quot;😘&quot;)">😘</button><button type="button" style="font-size:26px" onclick="sendSticker(&quot;💖&quot;)">💖</button><button type="button" style="font-size:26px" onclick="sendSticker(&quot;🤗&quot;)">🤗</button><button type="button" style="font-size:26px" onclick="sendSticker(&quot;🎉&quot;)">🎉</button><button type="button" style="font-size:26px" onclick="sendSticker(&quot;🌹&quot;)">🌹</button></div></div><div class="chat-attach-menu" id="chatAttachMenu" hidden><button type="button" onclick="document.getElementById(this.dataset.target).click();toggleChatAttach()" data-target="chatCameraInput">📸 <span>Appareil photo</span></button><button type="button" onclick="document.getElementById(this.dataset.target).click();toggleChatAttach()" data-target="chatImageInput">🖼️ <span>Photos</span></button><button type="button" onclick="document.getElementById(this.dataset.target).click();toggleChatAttach()" data-target="chatVideoInput">🎬 <span>Vidéo</span></button><button type="button" onclick="document.getElementById(this.dataset.target).click();toggleChatAttach()" data-target="chatDocumentInput">📎 <span>Document</span></button></div><div class="send chat-composer"><input id="chatCameraInput" class="chat-hidden-file" type="file" accept="image/*" capture="environment" onchange="sendImg(this)"><input id="chatImageInput" class="chat-hidden-file" type="file" accept="image/*" onchange="sendImg(this)"><input id="chatVideoInput" class="chat-hidden-file" type="file" accept="video/*,.mp4,.mov,.webm,.3gp" onchange="sendVideo(this)"><input id="chatDocumentInput" class="chat-hidden-file" type="file" accept=".pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx" onchange="sendDocument(this)"><button type="button" class="chat-tool" onclick="toggleChatAttach()" aria-label="Joindre un fichier">＋</button><button type="button" class="chat-tool" onclick="toggleChatEmoji()" aria-label="Emojis et stickers">☺</button><input id="mi" placeholder="Écris un message…" aria-label="Message" autocomplete="off" oninput="setTyping()" onkeydown="if(event.key==\'Enter\')snd()"><button onclick="recStart()" aria-label="Message vocal" class="chat-tool mic" aria-label="Message vocal"><i class=mi-mic aria-hidden=true></i></button><button onclick="snd()" aria-label="Envoyer" class="chat-send">➤</button></div><div id="chatUploadStatus" class="chat-upload-status" aria-live="polite"></div></div>')}
var replyDraft=null, messageActionLayer=null, chatDetailsOpen=false;
function closeMessageActions(){if(messageActionLayer){messageActionLayer.remove();messageActionLayer=null}}
function openMessageActions(i,event){if(event&&event.target&&event.target.closest&&event.target.closest('audio,video,a,button')&&!event.target.closest('.msg-more'))return;var m=msgs[i];if(!m)return;closeMessageActions();var name=m.de==me.id?'Toi':((prof(m.de)||{}).prenom||'Membre'),txt=(m.texte|| (m.media_type=='image'?'Photo':m.media_type=='audio'?'Message vocal':'Message')).slice(0,220);var layer=document.createElement('div');layer.className='msg-action-backdrop';layer.innerHTML='<div class="msg-action-sheet" role="dialog" aria-label="Actions du message"><div class="msg-action-grip"></div><div class="msg-action-quote"><b>'+esc(name)+'</b><span>'+esc(txt)+'</span></div><div class="msg-action-buttons"><button type="button" onclick="replyToMessage('+i+')">↩️ Répondre</button><button type="button" onclick="copyMessage('+i+')">📋 Copier</button><button type="button" onclick="shareMessage('+i+')">↗️ Partager</button></div><button type="button" class="msg-action-cancel" onclick="closeMessageActions()">Annuler</button></div>';layer.addEventListener('click',function(e){if(e.target===layer)closeMessageActions()});document.body.appendChild(layer);messageActionLayer=layer}
function replyToMessage(i){var m=msgs[i];if(!m)return;replyDraft={name:m.de==me.id?'Toi':((prof(m.de)||{}).prenom||'Membre'),text:(m.texte|| (m.media_type=='image'?'📷 Photo':m.media_type=='audio'?'🎤 Message vocal':'Message')).slice(0,180)};closeMessageActions();draw(true);var input=$('mi');if(input)input.focus()}
function cancelReply(){replyDraft=null;draw(true)}
async function copyMessage(i){var m=msgs[i];if(!m)return;var t=m.texte|| (m.media_type=='image'?'📷 Photo':m.media_type=='audio'?'🎤 Message vocal':'Message');try{await navigator.clipboard.writeText(t);closeMessageActions();alert('Message copié dans le presse-papiers.')}catch(e){closeMessageActions();alert('Copie indisponible sur ce navigateur.')}}
async function shareMessage(i){var m=msgs[i];if(!m)return;var t=m.texte|| (m.media_type=='image'?'📷 Photo':m.media_type=='audio'?'🎤 Message vocal':'Message');try{if(navigator.share)await navigator.share({title:'Message Malachite',text:t});else{await navigator.clipboard.writeText(t);alert('Texte copié : tu peux le partager.')}}catch(e){}closeMessageActions()}
var mr=null,chunks=[],rt=0,rtm=null,rcancel=false,aud=null,audBtn=null,star=0,avs=[],STT=['Choisis une note','Décevant','Moyen','Bien','Très bien','Excellent !'];
async function recStart(){
 var uid=me&&me.id,target=open;if(!uid||!target)return;
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){msg='Ton navigateur ne prend pas en charge les messages vocaux.';return draw(true)}
 var stream;
 try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}
 catch(e){if(!me||me.id!==uid||open!==target)return;msg='Micro refusé ou indisponible. Autorise le micro dans les réglages du navigateur.';return draw(true)}
 if(!me||me.id!==uid||open!==target){stream.getTracks().forEach(function(t){t.stop()});return}
 var choices=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/ogg','audio/mp4'];
 var chosen='';for(var i=0;i<choices.length;i++){if(MediaRecorder.isTypeSupported(choices[i])){chosen=choices[i];break}}
 try{mr=new MediaRecorder(stream,chosen?{mimeType:chosen}:{});window.malVoiceRecordingUserId=uid;}
 catch(e){stream.getTracks().forEach(function(t){t.stop()});msg='Impossible de démarrer l’enregistrement sur cet appareil.';return draw(true)}
 chunks=[];rcancel=false;rt=0;
 mr.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};
 mr.onerror=function(){stream.getTracks().forEach(function(t){t.stop()});if(window.malVoiceRecordingUserId===uid)window.malVoiceRecordingUserId=null;if(!me||me.id!==uid)return;msg='Erreur pendant l’enregistrement vocal.';draw(true)};
 mr.onstop=function(){
  stream.getTracks().forEach(function(t){t.stop()});if(window.malVoiceRecordingUserId===uid)window.malVoiceRecordingUserId=null;clearInterval(rtm);
  var bar=$('recbar');if(bar)bar.remove();
  if(!rcancel&&chunks.length&&me&&me.id===uid&&open===target)sendAudio(new Blob(chunks,{type:mr.mimeType||chosen||'audio/webm'}),rt);
 };
 mr.start();
 var b=document.createElement('div');b.id='recbar';b.className='recbar pop';
 b.innerHTML='<button type="button" onclick="recStop(true)" aria-label="Annuler le vocal">🗑</button><span class="rdot"></span><b id="rtm">0:00</b><span class="wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><button type="button" class="b1" onclick="recStop(false)" aria-label="Envoyer le vocal">➤</button>';
 document.body.appendChild(b);
 rtm=setInterval(function(){rt++;var e=$('rtm');if(e)e.textContent=Math.floor(rt/60)+':'+('0'+rt%60).slice(-2);if(rt>=120)recStop(false)},1000);
}
function recStop(c){rcancel=!!c;if(mr&&mr.state!='inactive')mr.stop();else window.malVoiceRecordingUserId=null}
async function sendAudio(blob,sec){
 var target=open;if(!target||!me||!blob||!blob.size)return;
 if(blob.size>8*1024*1024){setChatUploadStatus('Vocal trop volumineux : 8 Mo maximum.');return}
 var raw=(blob.type||'audio/webm').split(';')[0].toLowerCase(),types={'audio/webm':'webm','audio/mp4':'m4a','audio/x-m4a':'m4a','audio/ogg':'ogg','audio/aac':'aac','audio/mpeg':'mp3'},ext=types[raw];
 if(!ext){setChatUploadStatus('Format audio non pris en charge.');return}
 var path=me.id+'/'+target+'/vocal-'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'.'+ext;
 sendChatMediaFast(blob,{path:path,type:'audio',mime:raw,text:'🎤 Message vocal ('+(sec||0)+' s)',progressText:'Envoi du message vocal…'});
}
async function sendDocument(el){
 var f=el&&el.files&&el.files[0];if(!f)return;
 var target=open,clear=function(){if(el)el.value=''};if(!target||!me){clear();return}
 var types={'application/pdf':'pdf','text/plain':'txt','text/csv':'csv','application/msword':'doc','application/vnd.openxmlformats-officedocument.wordprocessingml.document':'docx','application/vnd.ms-excel':'xls','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'xlsx','application/vnd.ms-powerpoint':'ppt','application/vnd.openxmlformats-officedocument.presentationml.presentation':'pptx'},mimeByExt={pdf:'application/pdf',txt:'text/plain',csv:'text/csv',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation'};
 var ext=types[f.type]||(f.name&&f.name.split('.').pop().toLowerCase()),mime=mimeByExt[ext]||f.type;
 if(!['pdf','txt','csv','doc','docx','xls','xlsx','ppt','pptx'].includes(ext)){setChatUploadStatus('Format de document non accepté.');clear();return}
 if(f.size>8*1024*1024){setChatUploadStatus('Document trop lourd : 8 Mo maximum.');clear();return}
 var path=me.id+'/'+target+'/document-'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'.'+ext;
 var label=f.name;clear();sendChatMediaFast(f,{path:path,type:'document',mime:mime,text:'📎 '+label,progressText:'Envoi du document…'});
}
function playV(b){if(aud){aud.pause();if(audBtn){audBtn.textContent='▶';audBtn.parentNode.classList.remove('pl')}if(audBtn===b){aud=null;audBtn=null;return}}aud=new Audio(b.dataset.src);audBtn=b;b.textContent='⏸';b.parentNode.classList.add('pl');aud.onended=function(){b.textContent='▶';b.parentNode.classList.remove('pl');aud=null;audBtn=null};aud.play().catch(function(){b.textContent='▶';b.parentNode.classList.remove('pl')})}
function setStar(i){star=i;document.querySelectorAll('#st button').forEach(function(b,k){b.classList.toggle('on',k<i);b.classList.remove('pp');if(k<i){void b.offsetWidth;b.style.animationDelay=(k*70)+'ms';b.classList.add('pp')}});$('stt').textContent=STT[i];if(i==5)hearts()}
function referralsAdmin(){return '<h2>🔗 Parrainages ('+referralRows.length+')</h2><p class="note">Chaque inscription confirmée est associée une seule fois au compte qui a partagé le lien.</p><div class="list">'+(referralRows.length?referralRows.map(function(x){return '<div class="card"><b>'+esc(x.referred_name||'Nouveau membre')+(x.referred_username?' · @'+esc(x.referred_username):'')+'</b><div class="sub">Invité par '+esc(x.referrer_name||'Membre')+(x.referrer_username?' · @'+esc(x.referrer_username):'')+'</div><div class="note">Inscription : '+new Date(x.joined_at).toLocaleString('fr-FR')+'</div></div>'}).join(''):'<p class="note">Aucun parrainage enregistré pour le moment.</p>')+'</div>'}
function avisList(){var avg=avs.length?(avs.reduce(function(a,x){return a+x.note},0)/avs.length).toFixed(1):'–';return '<h2><i class=mi-star aria-hidden=true></i> Avis des membres ('+avs.length+' · moyenne '+avg+'/5)</h2><div class="list">'+(avs.length?avs.map(function(x){var p=prof(x.user_id)||{};return '<div class="card"><div><b>'+esc(p.prenom||'Membre')+'</b> · '+'★'.repeat(x.note)+'☆'.repeat(5-x.note)+(x.categorie?' · '+esc(x.categorie):'')+'</div>'+(x.message?'<div>'+esc(x.message)+'</div>':'')+'<div class="note">'+ago(x.created_at)+'</div></div>'}).join(''):'<p class="note">Aucun avis pour l’instant.</p>')+'</div>'}
function reportsAdmin(){var n=sigs.filter(function(x){return x.statut==='nouveau'}).length;return '<h2>🚩 Signalements ('+n+' nouveaux)</h2><div class="list">'+(sigs.length?sigs.map(function(x){var reporter=prof(x.de)||{},target=prof(x.profil)||{};return '<div class="card"><b>'+esc(target.prenom||'Profil indisponible')+'</b><div class="sub">Signalé par '+esc(reporter.prenom||'Membre')+' · '+ago(x.created_at)+'</div><div>'+esc(x.motif||'Motif non précisé')+'</div><div class="sub">État : '+esc(x.statut||'nouveau')+'</div>'+(x.statut==='nouveau'?'<div class="acts"><button class="b1" onclick="moderate('+x.id+',\'examine\')">Examiner</button><button onclick="moderate('+x.id+',\'rejete\')">Classer sans suite</button></div>':'')+(x.profil&&x.profil!==me.id?'<button class="err" onclick="suspendMember(\''+esc(x.profil)+'\')"><i class=mi-ban aria-hidden=true></i> Suspendre ce compte</button>':'')+'</div>'}).join(''):'<p class="note">Aucun signalement.</p>')+'</div>'}
async function unsuspendMember(id){var uid=me&&me.id;if(!uid||!await malCheckAdminAccess()||!me||me.id!==uid||!confirm('Réactiver ce compte ?'))return;var r=await malRequestResult(sb.functions.invoke('admin-user-moderation',{body:{user_id:id,action:'unsuspend'}}),12000,'Réactivation du compte');if(!me||me.id!==uid)return;if(r.error){alert('Réactivation impossible : '+(r.data&&r.data.error?r.data.error:r.error.message));return}alert('Suspension levée.');await loadAdm()}
function suspensionsAdmin(){return '<h2>Comptes suspendus ('+admSuspensions.length+')</h2><div class="list">'+(admSuspensions.length?admSuspensions.map(function(x){var p=prof(x.user_id)||{};return '<div class="card"><b>'+esc(p.prenom||'Compte')+'</b><div class="sub">Depuis '+ago(x.depuis)+'</div><div>'+esc(x.motif||'Motif non précisé')+'</div><button class="b1" onclick="unsuspendMember(&quot;'+esc(x.user_id)+'&quot;)">Réactiver le compte</button></div>'}).join(''):'<p class="note">Aucun compte suspendu.</p>')+'</div>'}
var malAdminPage='payments',malSettingsPage='support';
function malSetAdminPage(page){if(['payments','members','copilots','settings'].indexOf(page)<0)return;malAdminPage=page;draw(true);if(page!=='copilots')loadAdm()}
function malSetSettingsPage(page){if(['support','avis','notifications','parrainages'].indexOf(page)<0)return;malSettingsPage=page;draw(true);loadAdm()}
function malSettings(){
 var nav='<div class="mal-settings-tabs"><button class="'+(malSettingsPage==='support'?'sel':'')+'" onclick="malSetSettingsPage(\'support\')">🛟 Support</button><button class="'+(malSettingsPage==='avis'?'sel':'')+'" onclick="malSetSettingsPage(\'avis\')"><i class=mi-star aria-hidden=true></i> Avis</button><button class="'+(malSettingsPage==='notifications'?'sel':'')+'" onclick="malSetSettingsPage(\'notifications\')"><i class=mi-bell aria-hidden=true></i> Appareils</button><button class="'+(malSettingsPage==='parrainages'?'sel':'')+'" onclick="malSetSettingsPage(\'parrainages\')">🔗 Parrainages</button></div>';
 var body=malSettingsPage==='support'?supportAdmin():malSettingsPage==='avis'?avisList():malSettingsPage==='parrainages'?referralsAdmin():'<h2>Notifications administrateur</h2><div class="card"><p class="note" id="malPushStatus">Active les alertes sur cet appareil pour recevoir les nouvelles demandes.</p><div id="malPushDevices" class="list"></div><div class="acts"><button class="b1" onclick="malEnableAdminPush()">Activer ici</button><button onclick="malTestAdminPush()">Tester</button><button onclick="malDisableAdminPush()">Désactiver ici</button></div></div>';
 return nav+body;
}
function receiptMarkup(m,pending){
 if(pending)return '<span class="msg-status pending" role="img" aria-label="En attente d’envoi"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7v5l3.2 2"></path></svg></span>';
 if(!m||m.de!==me.id)return '';
 var r=receiptByMessage[String(m.id)],kind=r&&r.read_at?'read':r&&r.delivered_at?'delivered':'sent';
 if(kind==='read')return '<span class="msg-status read" role="img" aria-label="Lu"><svg viewBox="0 0 28 18" aria-hidden="true"><path d="m1.5 9 5 5 10-10"></path><path d="m9 9 5 5L26 2"></path></svg></span>';
 if(kind==='delivered')return '<span class="msg-status delivered" role="img" aria-label="Reçu"><svg viewBox="0 0 28 18" aria-hidden="true"><path d="m1.5 9 5 5 10-10"></path><path d="m9 9 5 5L26 2"></path></svg></span>';
 return '<span class="msg-status sent" role="img" aria-label="Envoyé"><svg viewBox="0 0 24 18" aria-hidden="true"><path d="m3 9 5 5L21 2"></path></svg></span>';
}
function patchReceipt(messageId){
 var node=document.querySelector('.m[data-message-id="'+String(messageId)+'"]');
 if(!node)return;
 var m=msgs.find(function(x){return String(x.id)===String(messageId)});
 var status=node.querySelector('.msg-status');
 if(!m||m.de!==me.id)return;
 var html=receiptMarkup(m,!!m._pending);
 if(status){var holder=document.createElement('span');holder.innerHTML=html;var next=holder.firstElementChild;if(next)status.replaceWith(next)}
 else{var tm=node.querySelector('.tm');if(tm)tm.insertAdjacentHTML('beforeend',html)}
}
async function loadReceiptsForRows(rows){
 var uid=me&&me.id;if(!uid)return;
 var ids=(rows||[]).filter(function(m){return m&&m.de===uid&&m.id&&!m._pending}).map(function(m){return m.id});
 if(!ids.length)return;
 var r=await malRequestResult(sb.from('message_receipts').select('message_id,sender_id,recipient_id,delivered_at,read_at').in('message_id',ids),8000,'Chargement des confirmations');
 if(!me||me.id!==uid)return;
 if(r.error){console.warn('Chargement des confirmations',r.error);return}
 (r.data||[]).forEach(function(x){receiptByMessage[String(x.message_id)]=x;patchReceipt(x.message_id)});
}
async function markIncomingReceipts(rows,asRead){
 var uid=me&&me.id;if(!uid||!Array.isArray(rows))return;
 var incoming=rows.filter(function(m){return m&&m.id&&m.de!==uid&&m.a===uid});
 if(!incoming.length)return;
 var now=new Date().toISOString();
 var payload=incoming.map(function(m){return {message_id:m.id,sender_id:m.de,recipient_id:uid,delivered_at:now}});
 var ins=await malRequestResult(sb.from('message_receipts').upsert(payload,{onConflict:'message_id',ignoreDuplicates:true}),8000,'Confirmation de réception');
 if(!me||me.id!==uid)return;
 if(ins.error){console.warn('Confirmation de réception',ins.error);return}
 if(asRead&&document.visibilityState==='visible'){
  var ids=incoming.map(function(m){return m.id});
  var upd=await malRequestResult(sb.from('message_receipts').update({read_at:now}).in('message_id',ids).eq('recipient_id',uid).is('read_at',null),8000,'Confirmation de lecture');
  if(!me||me.id!==uid)return;
  if(upd.error)console.warn('Confirmation de lecture',upd.error);
 }
}
function handleReceiptEvent(payload){
 var row=payload&&payload.new;if(!row||!me||row.sender_id!==me.id)return;
 receiptByMessage[String(row.message_id)]=row;
 patchReceipt(row.message_id);
}
async function syncIncomingDeliveries(){
 var uid=me&&me.id;if(!uid)return;
 var r=await malRequestResult(sb.from('messages').select('id,de,a').eq('a',uid).neq('de',uid).order('id',{ascending:false}).limit(200),10000,'Synchronisation des réceptions');
 if(!me||me.id!==uid)return;
 if(r.error){console.warn('Synchronisation des réceptions',r.error);return}
 await markIncomingReceipts(r.data||[],false);
}

function bub(m,i){
 var pending=!!m._pending,u=!!m.display_url,j=m.media_type=='call'&&/^https:\/\/meet\.jit\.si\//.test(m.media_url||''),t=new Date(m.created_at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}),file=(m.media_url||'').split('/').pop()||'document',body='';
  var mediaClass=m.media_type=='image'?'media-image':m.media_type=='video'?'media-video':m.media_type=='audio'?'media-audio':m.media_type=='document'?'media-document':'';
 if(u&&m.media_type=='image')body='<img alt="photo" class="pic" loading="'+(window.MAL_DATA_SAVER?'lazy':(i>=Math.max(0,msgs.length-4)?'eager':'lazy'))+'" fetchpriority="'+(window.MAL_DATA_SAVER?'low':(i>=Math.max(0,msgs.length-2)?'high':'auto'))+'" decoding="async" onload="this.classList.add(&quot;is-loaded&quot;)" onerror="this.classList.add(&quot;is-broken&quot;)" onclick="viewImg(this.src,event)" src="'+esc(m.display_url)+'">';
 else if(m.media_type=='image')body='<div class="chat-loading" style="min-height:135px"><span class="chat-loading-dot"></span><span>Chargement de la photo…</span></div>';
 else if(u&&m.media_type=='video'){var vn='malachite-video-'+esc(m.id)+'.'+esc((m.media_url||'').split('.').pop()||'mp4');body='<div class="chat-video-card"><video class="chat-video" controls playsinline preload="metadata" aria-label="Vidéo reçue" src="'+esc(m.display_url)+'"></video><div class="chat-media-actions"><button type="button" data-media-url="'+esc(m.display_url)+'" onclick="viewVideo(this.dataset.mediaUrl,event)">⛶ Ouvrir</button><button type="button" data-media-url="'+esc(m.display_url)+'" data-media-name="'+vn+'" onclick="downloadChatMedia(this.dataset.mediaUrl,this.dataset.mediaName,event)">⬇ Télécharger</button></div></div>'}
 else if(u&&m.media_type=='audio'){var an='malachite-audio-'+esc(m.id)+'.'+esc((m.media_url||'').split('.').pop()||'audio');body='<div class="chat-audio-card"><audio class="aud" controls preload="metadata" playsinline src="'+esc(m.display_url)+'"></audio><div class="chat-media-actions"><button type="button" data-media-url="'+esc(m.display_url)+'" onclick="viewAudio(this.dataset.mediaUrl,event)">⛶ Ouvrir</button><button type="button" data-media-url="'+esc(m.display_url)+'" data-media-name="'+an+'" onclick="downloadChatMedia(this.dataset.mediaUrl,this.dataset.mediaName,event)">⬇ Télécharger</button></div></div>'}
 else if(u&&m.media_type=='document')body='<a class="chat-document" href="'+esc(m.display_url)+'" target="_blank" rel="noopener" download><b>📄 '+esc((m.texte||file).slice(2))+'</b><small>Télécharger le document</small></a>';
 else body=j?'📹 <b>Appel vidéo indisponible temporairement</b>':esc(m.texte);
 return '<div class="m '+(m.de==me.id?'out':'in')+(mediaClass?' '+mediaClass:'')+'" data-message-id="'+esc(m.id)+'" data-message-index="'+i+'" onclick="openMessageActions('+i+',event)" role="group" aria-label="Message">'+body+'<button type="button" class="msg-more" onclick="event.stopPropagation();openMessageActions('+i+',event)" aria-label="Options du message">⋯</button><span class="tm">'+(pending?'Envoi…':t)+receiptMarkup(m,pending)+'</span></div>';
}
function viewImg(u,event){if(event)event.stopPropagation();var d=document.createElement('div');d.className='lbx';d.innerHTML='<button class="lx" aria-label="Fermer">✕</button><img alt="photo" src="'+esc(u)+'"><div class="lbar"><button class="b1" id="lsv">⬇ Enregistrer</button><button id="lsh">↗ Partager</button></div>';d.onclick=function(e){if(e.target===d||e.target.className=='lx')d.remove()};document.body.appendChild(d);
$('lsv').onclick=async function(){try{var b=await malBoundedFetch(u,12000,'Téléchargement de la photo'),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='malachite-'+Date.now()+'.jpg';document.body.appendChild(a);a.click();a.remove()}catch(e){window.open(u,'_blank')}};
$('lsh').onclick=async function(){try{var b=await malBoundedFetch(u,12000,'Préparation du partage de la photo'),f=new File([b],'photo.jpg',{type:b.type||'image/jpeg'});if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});else if(navigator.share)await navigator.share({url:u});else{await navigator.clipboard.writeText(u);alert('Lien copié')}}catch(e){}}}
function viewVideo(u,event){if(event)event.stopPropagation();var d=document.createElement('div');d.className='lbx mal-video-viewer';d.innerHTML='<button class="lx" aria-label="Fermer">✕</button><video class="mal-video-full" controls autoplay playsinline preload="auto" src="'+esc(u)+'"></video><div class="lbar"><button class="b1" id="vsv">⬇ Télécharger</button><button id="vsh">↗ Partager</button></div>';d.onclick=function(e){if(e.target===d||e.target.className==='lx'){var v=d.querySelector('video');if(v)v.pause();d.remove()}};document.body.appendChild(d);var save=d.querySelector('#vsv');if(save)save.onclick=function(e){downloadChatMedia(u,'malachite-video-'+Date.now()+'.mp4',e)};var share=d.querySelector('#vsh');if(share)share.onclick=async function(){try{if(navigator.share)await navigator.share({url:u,title:'Vidéo Malachite'});else{await navigator.clipboard.writeText(u);alert('Lien vidéo copié')}}catch(e){}}}
function viewAudio(u,event){if(event)event.stopPropagation();var d=document.createElement('div');d.className='lbx mal-audio-viewer';d.innerHTML='<button class="lx" aria-label="Fermer">✕</button><div class="mal-audio-full"><span aria-hidden="true">🎧</span><b>Message vocal</b><audio controls autoplay preload="auto" playsinline src="'+esc(u)+'"></audio></div><div class="lbar"><button class="b1" id="asv">⬇ Télécharger</button><button id="ash">↗ Partager</button></div>';d.onclick=function(e){if(e.target===d||e.target.className==='lx'){var a=d.querySelector('audio');if(a)a.pause();d.remove()}};document.body.appendChild(d);var save=d.querySelector('#asv');if(save)save.onclick=function(e){downloadChatMedia(u,'malachite-audio-'+Date.now()+'.audio',e)};var share=d.querySelector('#ash');if(share)share.onclick=async function(){try{if(navigator.share)await navigator.share({url:u,title:'Message vocal Malachite'});else{await navigator.clipboard.writeText(u);alert('Lien audio copié')}}catch(e){}}}
async function downloadChatMedia(u,name,event){if(event)event.stopPropagation();try{var blob=await malBoundedFetch(u,30000,'Téléchargement du média');var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name||('malachite-media-'+Date.now());document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},60000)}catch(error){try{window.open(u,'_blank','noopener')}catch(e){alert('Téléchargement indisponible. Réessaie dans un instant.')}}}
function fxl(){return '<div class="fxl" style="background:'+TH[cth][1]+'"></div>'}
async function loadMyAvis(){
 var uid=me&&me.id;if(!uid)return;
 try{
  var query=sb.from('avis_site').select('*').eq('user_id',uid).order('created_at',{ascending:false});
  var r=await malBoundedRequest(query,7000,'Chargement des avis');
  if(!me||me.id!==uid)return;
  if(r.error)throw r.error;
  myAvis=Array.isArray(r.data)?r.data:[];
 }catch(error){if(!me||me.id!==uid)return;myAvis=[];console.warn('Avis personnels indisponibles pour le moment',error)}
}
function avisInner(){var rows=(Array.isArray(myAvis)?myAvis:[]).filter(function(x){return x&&typeof x==='object'&&!Array.isArray(x)});var l=rows.length?'<h3 style="margin:8px 0">Tes avis envoyés</h3><div class="list">'+rows.map(function(x){var note=Math.max(0,Math.min(5,Math.floor(Number(x&&x.note)||0)));return '<div class="card"><div style="color:#F5B301;font-size:18px">'+'★'.repeat(note)+'<span style="color:#E5D3DB">'+'★'.repeat(5-note)+'</span></div>'+(x.categorie?'<div><span class="chip">'+esc(x.categorie)+'</span></div>':'')+(x.message?'<div>'+esc(x.message)+'</div>':'')+'<div class="note">Envoyé '+ago(x.created_at)+'</div></div>'}).join('')+'</div>':'';return '<h2><i class=mi-star aria-hidden=true></i> Ton avis sur Malachite</h2>'+l+'<div class="box list fb" style="margin-top:10px"><p class="note" style="margin:0">'+(rows.length?'Tu peux envoyer un nouvel avis quand tu veux.':'Dis-nous ce que tu penses du site. Ton avis nous aide à l’améliorer !')+'</p><div class="stars" id="st">'+[1,2,3,4,5].map(function(i){return '<button class="'+(i<=star?'on':'')+'" onclick="setStar('+i+')" aria-label="'+i+' étoiles">★</button>'}).join('')+'</div><div class="note" id="stt" style="text-align:center">'+(STT[star]||'Partage ton ressenti.')+'</div><div>'+['🎨 Design','💬 Conversations','💘 Rencontres','⚡ Rapidité','Autre'].map(function(c){return '<label class="lg chp"><input type="radio" name="fc" class="fcat" value="'+c+'"><span>'+c+'</span></label>'}).join('')+'</div><textarea id="fm" rows="3" maxlength="500" placeholder="Ton message : ce que tu aimes, ce qu’on doit améliorer…"></textarea><button class="b1" onclick="sendAvis()">Envoyer mon avis <i class=mi-mail aria-hidden=true></i></button><div class="note" id="fbm"></div></div>'}
function avisBox(){return '<div id="avb">'+avisInner()+'</div>'}
async function sendAvis(){var uid=me&&me.id;if(!uid)return;if(!star){$('fbm').textContent='Choisis une note de 1 à 5 étoiles.';return}var c=document.querySelector('.fcat:checked'),row={note:star,categorie:c?c.value:null,message:$('fm').value.trim()};try{var r=await malBoundedRequest(sb.from('avis_site').insert(row),12000,'Envoi de ton avis');if(!me||me.id!==uid)return;if(r.error)throw r.error;row.created_at=new Date().toISOString();myAvis.unshift(row);star=0;hearts();$('avb').innerHTML=avisInner();var n=$('fbm');if(n)n.textContent='Merci pour ton avis ! 💌'}catch(error){if(!me||me.id!==uid)return;var n=$('fbm');if(n)n.textContent='Avis non envoyé : '+(error&&error.message||'réessaie.')}}
var IC={home:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',match:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/><path d="M18 2v4M16 4h4"/>',calls:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.14 4.18 2 2 0 0 1 4.13 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.79a2 2 0 0 1-.45 2.11L8.1 9.9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.89.34 1.83.58 2.79.7a2 2 0 0 1 1.73 2.04z"/>',chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',rdv:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',offres:'<path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7L12 17.8 5.7 21.3l1.6-7L2 9.6 9 9z"/>',me:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',adm:'<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/>'};
function ico(k){return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(IC[k]||'')+'</svg>'}
var Q={t:'',name:'',job:'',area:'',passion:'',city:'',province_id:'',location_area_id:'',g:'',c:'',a:18,b:99,ints:[],on:false,ver:false,ph:false,sort:'rel'};
var malSearchFiltersOpen=false;
var searchCursor=null,searchHasMore=false,searchLoadBusy=false,searchLoadError=false,searchLoadedUid=null,malSearchObserver=null;
var malSearchResults=[],malSearchCursor=null,malSearchHasMore=false,malSearchBusy=false,malSearchError=false,malSearchUid=null,malSearchKey='',malSearchSeq=0,malSearchDebounce=null;var malSearchPhase=2,malSearchPhaseCursors=[null,null,null];
function malResetSearchState(){searchCursor=null;searchHasMore=false;searchLoadBusy=false;searchLoadError=false;searchLoadedUid=null;malSearchSeq++;if(malSearchDebounce!==null)window.clearTimeout(malSearchDebounce);malSearchDebounce=null;malSearchResults=[];malSearchCursor=null;malSearchHasMore=false;malSearchBusy=false;malSearchError=false;malSearchUid=null;malSearchKey='';malSearchPhase=2;malSearchPhaseCursors=[null,null,null];malSearchFiltersOpen=false;Q={t:'',name:'',job:'',area:'',passion:'',city:'',province_id:'',location_area_id:'',g:'',c:'',a:18,b:99,ints:[],on:false,ver:false,ph:false,sort:'rel'}}
function nz(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
function malDiscoveryLaunchCity(value){var city=String(value||'').trim();var key=nz(city).replace(/[\s_-]+/g,'');return key==='katanga'||key==='hautkatanga'?'Lubumbashi':city}
function qp(l,o,fn){return '<button class="pill'+(o?' on':'')+'" onclick="'+fn+'">'+l+'</button>'}
function search(){return '<section class="ml-search-intro"><span class="ml-auth-kicker">MALACHITE · COMMUNAUTÉ</span><h2>Qui aimerais-tu découvrir ?</h2><p>Recherche par province, ville ou territoire, commune, secteur, métier ou passion. Ouvre un profil puis touche « Écrire » pour envoyer un premier message, même sans Match.</p></section><div class="ml-search-box"><div class="sbar"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input id="qt" placeholder="Nom, ville, commune, métier, passion…" value="'+esc(Q.t)+'" oninput="Q.t=this.value;res()" autocomplete="off" aria-label="Rechercher dans tous les profils"><button type="button" class="ml-search-clear" onclick="malClearSearchTerm()" aria-label="Effacer la recherche">×</button></div><button type="button" id="malSearchFiltersToggle" class="ml-search-filter-toggle" onclick="malToggleSearchFilters()" aria-expanded="'+(malSearchFiltersOpen?'true':'false')+'"><span>Affiner la recherche</span><span class="ml-search-filter-chevron" aria-hidden="true">'+(malSearchFiltersOpen?'−':'+')+'</span></button></div><div id="fq"></div><div id="rc" class="list ml-results-grid"></div>'}
function malClearSearchTerm(){Q.t='';var input=$('qt');if(input){input.value='';input.focus()}res()}
function malToggleSearchFilters(){malSearchFiltersOpen=!malSearchFiltersOpen;var panel=$('malSearchAdvanced'),toggle=$('malSearchFiltersToggle');if(panel)panel.hidden=!malSearchFiltersOpen;if(toggle){toggle.setAttribute('aria-expanded',malSearchFiltersOpen?'true':'false');var mark=toggle.querySelector('.ml-search-filter-chevron');if(mark)mark.textContent=malSearchFiltersOpen?'−':'+'}}
function malClearQuickFilters(){Q.g='';Q.on=false;Q.ph=false;Q.ver=false;fqr();res()}
function qsort(value){Q.sort=value;fqr();res()}
function fqr(){
 var quick='<div class="ml-search-quick" aria-label="Filtres rapides">'+qp('Tous',!Q.g&&!Q.on&&!Q.ph,"malClearQuickFilters()")+qp('Femmes',Q.g=='F',"qset('g','F')")+qp('Hommes',Q.g=='H',"qset('g','H')")+qp('En ligne',Q.on,"qtog('on')")+qp('Avec photo',Q.ph,"qtog('ph')")+'</div>';
 var advanced='<div id="malSearchAdvanced" class="ml-search-advanced"'+(malSearchFiltersOpen?'':' hidden')+'><div class="ml-search-fields"><label>Prénom ou nom<input id="qname" placeholder="Ex. : Nadine" value="'+esc(Q.name||'')+'" oninput="Q.name=this.value;res()"></label><label>Métier / profession<input id="qjob" placeholder="Ex. : entrepreneur" value="'+esc(Q.job||'')+'" oninput="Q.job=this.value;res()"></label><label>Province<select id="qprovince" onchange="malSearchProvinceChanged(this.value)">'+malLocationProvinceOptions(Q.province_id)+'</select></label><label>Ville ou territoire<select id="qLocationArea" onchange="malSearchAreaChanged(this.value)">'+malLocationAreaOptions(Q.province_id,Q.location_area_id)+'</select></label><label>Ville / territoire (recherche libre)<input id="qcity" placeholder="Si absent de la liste" value="'+esc(Q.city||'')+'" oninput="Q.city=this.value;res()"></label><label>Commune / secteur / chefferie / quartier<input id="qarea" placeholder="Ex. : Kampemba, secteur…" value="'+esc(Q.area||'')+'" oninput="Q.area=this.value;res()"></label><label>Centre d’intérêt<input id="qpassion" placeholder="Ex. : musique, voyage" value="'+esc(Q.passion||'')+'" oninput="Q.passion=this.value;res()"></label></div><div class="fx2"><input type="number" inputmode="numeric" value="'+Q.a+'" oninput="Q.a=+this.value||18;res()" aria-label="Âge minimum" placeholder="Âge min" style="width:82px"><input type="number" inputmode="numeric" value="'+Q.b+'" oninput="Q.b=+this.value||99;res()" aria-label="Âge maximum" placeholder="Âge max" style="width:82px"><select aria-label="Trier les profils" onchange="Q.sort=this.value;res()"><option value="rel"'+(Q.sort=='rel'?' selected':'')+'>Proches d’abord</option><option value="on"'+(Q.sort=='on'?' selected':'')+'>En ligne d’abord</option><option value="new"'+(Q.sort=='new'?' selected':'')+'>Plus récents</option></select></div><div class="fx2">'+qp('Profils vérifiés',Q.ver,"qtog('ver')")+INT.map(function(x){return qp(x,Q.ints.indexOf(x)>-1,"qint('"+x+"')")}).join('')+'</div><button type="button" class="ml-search-reset" onclick="qreset()">Effacer les critères</button></div>';
 var host=$('fq');if(host)host.innerHTML=quick+advanced;
}
function qset(k,v){Q[k]=v;fqr();res()}
function qtog(k){Q[k]=!Q[k];fqr();res()}
function qint(x){var i=Q.ints.indexOf(x);if(i>-1)Q.ints.splice(i,1);else Q.ints.push(x);fqr();res()}
function qreset(){malResetSearchState();go('search')}
function malSearchProvinceChanged(value){Q.province_id=value||'';Q.location_area_id='';fqr();res()}
function malSearchAreaChanged(value){Q.location_area_id=value==='__other__'?'':(value||'');res()}
function malSearchSafeTerm(value){
 return String(value||'').trim().replace(/[%(),{}"\\']/g,' ').replace(/\s+/g,' ').slice(0,64);
}
function malSearchOrLike(query,fields,value){
 var term=malSearchSafeTerm(value);if(!term)return query;
 return query.or(fields.map(function(field){return field+'.ilike.%'+term+'%'}).join(','));
}
function malSearchBuildQuery(cursor,phase,pageLimit){
 if(!me||!me.id)return null;
 var uid=me.id;
 var query=sb.from('profiles').select('id,username,prenom,age,genre,province_id,location_area_id,ville,commune,quartier,profession,bio,interets,photos,created_at,prompts,derniere_vue,avatar,profile_private').neq('id',uid);
 var provinceTerm=window.MALACHITE_DRC_LOCATIONS&&window.MALACHITE_DRC_LOCATIONS.findProvinceByName(Q.t);
 var words=provinceTerm?[]:malSearchSafeTerm(Q.t).split(/\s+/).filter(Boolean);
 words.forEach(function(word){
  query=query.or('username.ilike.%'+word+'%,prenom.ilike.%'+word+'%,profession.ilike.%'+word+'%,ville.ilike.%'+word+'%,commune.ilike.%'+word+'%,quartier.ilike.%'+word+'%,bio.ilike.%'+word+'%');
 });
 if(Q.name)query=malSearchOrLike(query,['prenom','username'],Q.name);
 if(Q.job)query=query.ilike('profession','%'+malSearchSafeTerm(Q.job)+'%');
 if(Q.province_id)query=query.eq('province_id',Q.province_id);
 if(Q.location_area_id)query=query.eq('location_area_id',Q.location_area_id);
 if(Q.city)query=query.ilike('ville','%'+malSearchSafeTerm(Q.city)+'%');
 if(provinceTerm)query=query.eq('province_id',provinceTerm.id);
 if(Q.area)query=malSearchOrLike(query,['commune','quartier'],Q.area);
 if(Q.passion){
  var passion=malSearchSafeTerm(Q.passion);
  if(passion)query=query.or('bio.ilike.%'+passion+'%,interets.cs.{"'+passion.replace(/"/g,'')+'"}');
 }
 if(Q.g)query=query.eq('genre',Q.g);
 if(Q.c)query=query.eq('commune',Q.c);
 query=query.gte('age',Number(Q.a)||18).lte('age',Number(Q.b)||99);
 if(Q.ints&&Q.ints.length)query=query.contains('interets',Q.ints);
 if(Q.ph)query=query.not('photos','eq','{}');
 if(Q.on){
  if(presenceReady){
   var liveIds=Object.keys(onlineIds||{});
   if(!liveIds.length)return null;
   query=query.in('id',liveIds);
  }else query=query.gte('derniere_vue',new Date(Date.now()-120000).toISOString());
 }
 if(Q.ver){
  var verifiedIds=Object.keys(st||{}).filter(function(id){return !!(st[id]&&st[id].verified_active)});
  if(!verifiedIds.length)return null;
  query=query.in('id',verifiedIds);
 }
 // Default discovery is province and local-area first; explicit filters take precedence.
 var ownProvince=String(mine&&mine.province_id||''),ownArea=String(mine&&mine.location_area_id||''),ownCity=malSearchSafeTerm(malDiscoveryLaunchCity(mine&&mine.ville||'')),ownCommune=malSearchSafeTerm(mine&&mine.commune||'');
 var localPriority=!!((ownProvince||ownCity)&&!Q.province_id&&!Q.location_area_id&&!Q.city&&!Q.area&&!Q.c);
 if(localPriority&&phase===0){if(ownArea){query=query.eq('location_area_id',ownArea);if(ownCommune)query=query.eq('commune',ownCommune)}else if(ownProvince)query=query.eq('province_id',ownProvince);else if(ownCity){query=query.eq('ville',ownCity);if(ownCommune)query=query.eq('commune',ownCommune)}}
 else if(localPriority&&phase===1){if(ownProvince&&ownArea)query=query.eq('province_id',ownProvince).or('location_area_id.neq.'+ownArea+',location_area_id.is.null');else if(ownCity&&ownCommune)query=query.eq('ville',ownCity).or('commune.neq.'+ownCommune+',commune.is.null');}
 else if(localPriority&&phase===2){if(ownProvince)query=query.or('province_id.neq.'+ownProvince+',province_id.is.null');else if(ownCity)query=query.or('ville.neq.'+ownCity+',ville.is.null');}
 if(cursor){
  if(cursor.created_at)query=query.or('created_at.lt.'+cursor.created_at+',and(created_at.eq.'+cursor.created_at+',id.lt.'+cursor.id+'),created_at.is.null');
  else query=query.is('created_at',null).lt('id',cursor.id);
 }
 return query.order('created_at',{ascending:false,nullsFirst:false}).order('id',{ascending:false}).limit(pageLimit||60);
}
function malRenderSearchResults(showLoading){
 var e=$('rc');if(!e)return;
 var L=malSearchResults.filter(function(p){return p&&!p.profile_private&&p.id!==me.id&&blocked.indexOf(p.id)<0});
 L.sort(function(a,b){
  if(Q.sort==='on')return (online(b)?1:0)-(online(a)?1:0);
  if(Q.sort==='new')return new Date(b.created_at||0)-new Date(a.created_at||0);
  var myProvince=mine&&mine.province_id||'',myArea=mine&&mine.location_area_id||'',myCity=nz(mine&&mine.ville||''),myCommune=nz(mine&&mine.commune||'');
  var rankA=myArea&&a.location_area_id===myArea?0:(myCommune&&nz(a.commune)===myCommune?1:(myProvince&&a.province_id===myProvince?2:(myCity&&nz(a.ville)===myCity?3:4)));
  var rankB=myArea&&b.location_area_id===myArea?0:(myCommune&&nz(b.commune)===myCommune?1:(myProvince&&b.province_id===myProvince?2:(myCity&&nz(b.ville)===myCity?3:4)));
  return rankA-rankB||sc(b)-sc(a);
 });
 var note=L.length+' résultat'+(L.length>1?'s':'')+' trouvé'+(L.length>1?'s':'');
 if(malSearchHasMore)note+=' · d’autres profils disponibles';
 if(malSearchBusy||showLoading)note+=' · recherche en cours…';
 var empty=malSearchBusy?'Recherche des profils dans toute la communauté…':(malSearchHasMore?'Aucun résultat sur cette page. Charge la suite pour continuer.':'Aucun profil trouvé. Essaie un autre nom ou élargis les filtres.');
 var more=malSearchHasMore?'<button type="button" class="b1" id="malSearchMore" style="width:100%;margin:12px 0" onclick="loadMoreSearchProfiles()" '+(malSearchBusy?'disabled':'')+'>'+(malSearchBusy?'Chargement…':malSearchError?'Réessayer':'Charger plus de profils')+'</button>':'';
 e.innerHTML='<div class="note">'+esc(note)+'</div>'+(L.length?L.map(row).join(''):'<div class="box" style="text-align:center">'+empty+(malSearchError?'<div class="err">La recherche a été interrompue. Réessaie.</div>':'')+'<div class="note">Les profils privés, bloqués ou suspendus ne sont pas proposés.</div></div>')+more;
 if(malSearchObserver){malSearchObserver.disconnect();malSearchObserver=null;}
 var moreNode=$('malSearchMore');
 if(moreNode&&malSearchHasMore&&!malSearchBusy&&typeof IntersectionObserver!=='undefined'){
  malSearchObserver=new IntersectionObserver(function(entries){if(entries.some(function(entry){return entry.isIntersecting})&&tab==='search')loadMoreSearchProfiles()},{rootMargin:'500px 0px'});
  malSearchObserver.observe(moreNode);
 }
}
function res(){
 var key=JSON.stringify({t:Q.t,name:Q.name,job:Q.job,area:Q.area,passion:Q.passion,city:Q.city,province_id:Q.province_id,location_area_id:Q.location_area_id,g:Q.g,c:Q.c,a:Q.a,b:Q.b,ints:Q.ints,on:Q.on,ver:Q.ver,ph:Q.ph,sort:Q.sort});
 if(key!==malSearchKey){
  malSearchKey=key;malSearchSeq++;
  if(malSearchDebounce!==null)window.clearTimeout(malSearchDebounce);
  malSearchDebounce=null;malSearchResults=[];malSearchCursor=null;malSearchHasMore=false;malSearchError=false;malSearchBusy=false;malSearchUid=me&&me.id||null;
  malRenderSearchResults(true);
  var seq=malSearchSeq,navGeneration=malNavigationGeneration;
  malSearchDebounce=window.setTimeout(function(){
   malSearchDebounce=null;
   if(seq===malSearchSeq&&tab==='search'&&me&&me.id===malSearchUid&&navGeneration===malNavigationGeneration)loadMoreSearchProfiles(true);
  },280);
  return;
 }
 malRenderSearchResults(false);
}
async function loadMoreSearchProfiles(reset){
 if(reset){
  if(malSearchBusy)return;
  malSearchPhase=2;
  if(mine&&(mine.province_id||malSearchSafeTerm(mine.ville))&&!Q.province_id&&!Q.location_area_id&&!Q.city&&!Q.area&&!Q.c)malSearchPhase=0;
  malSearchPhaseCursors=[null,null,null];malSearchCursor=null;malSearchHasMore=true;malSearchError=false;
 }else if(malSearchBusy||!malSearchHasMore||!malSearchUid)return;
 if(!me||me.id!==malSearchUid||tab!=='search')return;
 var uid=me.id,key=malSearchKey,seq=malSearchSeq,navGeneration=malNavigationGeneration;
 malSearchBusy=true;malSearchError=false;malRenderSearchResults(false);
 try{
  if(Q.ver&&malDiscoveryExtrasReadyFor!==uid)await malLoadDiscoveryExtras(uid);
  if(!me||me.id!==uid||tab!=='search'||navGeneration!==malNavigationGeneration||seq!==malSearchSeq||key!==malSearchKey)return;
  var fresh=[],known=Object.create(null),rounds=0;
  malSearchResults.forEach(function(p){if(p&&p.id)known[p.id]=1});
  while(rounds<3&&fresh.length<60&&malSearchPhase<=2){
   var phase=malSearchPhase;
   if(phase===1&&!malSearchSafeTerm(mine&&mine.commune)&&!(mine&&mine.province_id&&mine.location_area_id)){malSearchPhase++;continue}
   var cursor=malSearchPhaseCursors[phase],pageLimit=60-fresh.length;
   var query=malSearchBuildQuery(cursor,phase,pageLimit);
   if(!query){malSearchHasMore=false;break}
   var result=await malRequestResult(query,10000,'Recherche des profils');
   if(!me||me.id!==uid||tab!=='search'||navGeneration!==malNavigationGeneration||seq!==malSearchSeq||key!==malSearchKey)return;
   if(result.error)throw result.error;
   var incoming=Array.isArray(result.data)?result.data:[];
   incoming.forEach(function(p){if(!p||!p.id||known[p.id])return;known[p.id]=1;malSearchResults.push(p);fresh.push(p)});
   var last=incoming.length?incoming[incoming.length-1]:null;
   if(last){malSearchPhaseCursors[phase]={created_at:last.created_at,id:last.id};malSearchCursor=malSearchPhaseCursors[phase]}
   rounds++;
   if(incoming.length<pageLimit){malSearchPhase++;if(malSearchPhase>2)malSearchHasMore=false}
   else{malSearchHasMore=true;break}
  }
  malSearchError=false;
  if(fresh.length)await resolveProfilePhotosBatch(fresh);
 }catch(error){
  if(me&&me.id===uid&&tab==='search'&&navGeneration===malNavigationGeneration&&seq===malSearchSeq){malSearchError=true;console.warn('Recherche serveur interrompue',error)}
 }finally{
  if(me&&me.id===uid&&tab==='search'&&navGeneration===malNavigationGeneration&&seq===malSearchSeq){malSearchBusy=false;malRenderSearchResults(false)}
 }
}

function row(p){return card(p)}
var malProfileViewerUser=null,malProfileViewerPhotos=[],malProfileViewerIndex=0;
function malProfilePhoto(index){
 if(!malProfileViewerPhotos.length)return;
 malProfileViewerIndex=(index+malProfileViewerPhotos.length)%malProfileViewerPhotos.length;
 var img=$('malProfileHeroImage'),count=$('malProfilePhotoCount');
 if(img){img.onerror=function(){if(malProfileViewerUser&&malProfileViewerUser.id)malRefreshProfilePhoto(this,malProfileViewerUser.id,malProfileViewerIndex)};img.src=malProfileViewerPhotos[malProfileViewerIndex]}
 if(count)count.textContent=(malProfileViewerIndex+1)+' / '+malProfileViewerPhotos.length;
 document.querySelectorAll('.mal-profile-thumb').forEach(function(x,i){x.classList.toggle('active',i===malProfileViewerIndex)});
}
async function viewProf(id,startIndex){
  if(typeof window!=='undefined'&&typeof window.malOpenProfile==='function')return window.malOpenProfile(id,startIndex);
  console.warn('Lecteur de profil Malachite pas encore initialisé');
}
window.malOpenProfile=async function(id,startIndex){
 var uid=me&&me.id;if(!uid)return;
 var p=prof(id);
 try{
  if(!p){
   var profileQuery=sb.from('profiles').select('id,username,prenom,age,genre,ville,commune,quartier,profession,bio,interets,photos,created_at,prompts,derniere_vue,avatar,profile_private').eq('id',id).maybeSingle();
   if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function'&&profileQuery&&typeof profileQuery.abortSignal==='function')profileQuery=profileQuery.abortSignal(AbortSignal.timeout(8000));
   var q=await profileQuery;
   if(!me||me.id!==uid)return;
   if(q.error||!q.data){alert('Ce profil est momentanément indisponible. Vérifie ta connexion puis réessaie.');return}
   p=q.data;profs.push(p);
  }
  if(!p._photoGalleryResolved){
   // Show profile details even when signed-photo resolution is slow.
   var photoTask=resolveProfilePhotos(p);
   await Promise.race([photoTask,new Promise(function(resolve){window.setTimeout(resolve,2500)})]);if(!me||me.id!==uid)return;
  }
 }catch(profileError){
  if(!me||me.id!==uid)return;
  console.warn('Ouverture du profil interrompue',profileError);
  if(!p){alert('Ce profil est momentanément indisponible. Vérifie ta connexion puis réessaie.');return}
 }
 if(!me||me.id!==uid)return;
 var owner=p.id===uid,locked=!!p.profile_private&&!owner,photos=locked?[]:(p.photoUrls||[]).filter(Boolean),a=p.avatar||{},avatar=(a.type==='humanforge-3d'&&a.imageUrl)?'<img class="mal-profile-3d-image" src="'+esc(a.imageUrl)+'" alt="Avatar 3D">':a.emoji?'<span class="mal-legacy-avatar">'+esc(a.emoji)+'</span>':'<span>'+esc((p.prenom||'M')[0])+'</span>',hero=a.type==='humanforge-3d'&&a.imageUrl?'<img class="mal-profile-3d-image" src="'+esc(a.imageUrl)+'" alt="Avatar 3D de '+esc(p.prenom||'membre')+'" loading="eager" fetchpriority="high" decoding="async" onerror="malRefreshAvatar(this,\''+esc(p.id)+'\')">':photos.length&&!(a&&(a.type==='pro-vector'||a.type==='pro-photo')&&a.config&&a.config.useAsProfilePhoto!==false)?'<img id="malProfileHeroImage" src="'+esc(photos[0])+'" alt="Photo de '+esc(p.prenom||'membre')+'" onerror="malRefreshProfilePhoto(this,\''+esc(p.id)+'\',malProfileViewerIndex)">':'<div class="mal-profile-no-photo mal-profile-avatar-hero">'+avatar+'</div>',facts=locked?'<div class="mal-profile-section"><p>Ce membre a choisi de garder les informations de son profil privées.</p></div>':'<div class="mal-profile-facts">'+(p.age?'<div><small>ÂGE</small><b>'+esc(p.age)+' ans</b></div>':'')+(p.commune?'<div><small>COMMUNE</small><b>'+esc(p.commune)+'</b></div>':'')+(p.ville?'<div><small>VILLE / TERRITOIRE</small><b>'+esc(p.ville)+'</b></div>':'')+(malLocationProvinceName(p.province_id)?'<div><small>PROVINCE</small><b>'+esc(malLocationProvinceName(p.province_id))+'</b></div>':'')+(p.profession?'<div><small>ACTIVITÉ</small><b>'+esc(p.profession)+'</b></div>':'')+(p.genre?'<div><small>PROFIL</small><b>'+(p.genre==='H'?'Homme':'Femme')+'</b></div>':'')+'</div>'+(p.bio?'<section class="mal-profile-section"><small>À PROPOS</small><p>'+esc(p.bio)+'</p></section>':'')+((p.interets||[]).length?'<section class="mal-profile-section"><small>CENTRES D’INTÉRÊT</small><div class="mal-profile-tags">'+p.interets.map(function(x){return '<span>'+esc(x)+'</span>'}).join('')+'</div></section>':'')+qaHtml(p);malProfileViewerUser=p;malProfileViewerPhotos=photos;malProfileViewerIndex=0;var html='<section id="malProfileOverlay" class="mal-profile-overlay" role="dialog" aria-modal="true" aria-label="Profil de '+esc(p.prenom||'membre')+'"><button class="mal-profile-close" type="button" onclick="closeMalProfile()" aria-label="Fermer">×</button><div class="mal-profile-hero">'+hero+'<div class="mal-profile-hero-shade"></div><div class="mal-profile-hero-caption"><span>MALACHITE · PROFIL</span><h1>'+esc(p.prenom||'Membre')+(locked?'':(p.age?', '+esc(p.age):''))+'</h1><p>'+esc(locked?'Profil privé':([p.commune,p.ville,malLocationProvinceName(p.province_id)].filter(Boolean).join(' · ')||'Membre Malachite'))+'</p></div>'+(photos.length>1?'<button class="mal-profile-arrow prev" type="button" onclick="malProfilePhoto(malProfileViewerIndex-1)" aria-label="Photo précédente">‹</button><button class="mal-profile-arrow next" type="button" onclick="malProfilePhoto(malProfileViewerIndex+1)" aria-label="Photo suivante">›</button><span id="malProfilePhotoCount" class="mal-profile-photo-count">1 / '+photos.length+'</span>':'')+'</div><div class="mal-profile-body"><div class="mal-profile-presence">'+(online(p)?'● En ligne':'Membre Malachite')+'</div>'+(photos.length>1?'<div class="mal-profile-thumbs">'+photos.map(function(u,i){return '<button type="button" class="mal-profile-thumb '+(i===0?'active':'')+'" onclick="malProfilePhoto('+i+')"><img src="'+esc(u)+'" alt="Photo '+(i+1)+'" onerror="malRefreshProfilePhoto(this,\''+esc(p.id)+'\','+i+')"></button>'}).join('')+'</div>':'')+facts+'<div class="mal-profile-actions">'+(owner?'<button type="button" class="b1" onclick="closeMalProfile();goTab(\'me\')">Modifier mon profil</button>':(!locked?'<button type="button" class="b1" onclick="closeMalProfile();talk(\''+p.id+'\')">Écrire à '+esc(p.prenom||'ce membre')+'</button>':'') )+'<button type="button" onclick="closeMalProfile()">Fermer</button></div></div></section>';var old=$('malProfileOverlay');if(old)old.remove();document.body.insertAdjacentHTML('beforeend',html);var layer=$('malProfileOverlay');if(layer){layer.className='mal-profile-viewer';layer.classList.add('mal-profile-overlay')}document.body.classList.add('mal-profile-open');document.body.style.overflow='hidden';if(photos.length)malProfilePhoto(Math.max(0,Math.min(photos.length-1,Number(startIndex)||0)));};
function closeMalProfile(){var el=$('malProfileOverlay');if(el)el.remove();document.body.classList.remove('mal-profile-open');document.body.style.overflow='';}
var HP='M20 35C8 26 4 19 4 13.5 4 9 7.5 6 11.5 6c3.5 0 6.5 2 8.5 5 2-3 5-5 8.5-5C32.5 6 36 9 36 13.5 36 19 32 26 20 35z',FC='M11.5 6 20 11 28.5 6M4 13.5h32M4 13.5 20 35 36 13.5M13 13.5 20 11 27 13.5 20 35z';
function logo(z){return '<svg class="logo" viewBox="0 0 40 40" width="'+z+'" height="'+z+'" aria-hidden="true"><path d="'+HP+'" fill="url(#lg)"/><path d="'+FC+'" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".9" stroke-linejoin="round"/><path d="M33 1v6M30 4h6" stroke="#C9A227" stroke-width="1.1" stroke-linecap="round"/></svg>'}
/* Startup splash removed: it could cover the entry screen on slow or stalled devices. */
function aff(p){if(!mine)return '';var r=fit(mine.prefs,p);if(r!==null&&r<0)return '';var s=r===null?affs(p):r;return '<div class="aff"><span class="ring" style="--p:'+s+'"><b>'+s+'%</b></span><span>'+(r===null?'Affinités (intérêts, commune)':'Selon tes préférences')+(recip(p)?'<span class="tag">Réciproque</span>':'')+'</span></div>'}
var PQ=['Mon coin préféré dans ma ville…','Le plat que je cuisine (ou mange) le mieux…','Rumba, Ndombolo ou Amapiano ? Ma réponse…','Un week-end parfait, c’est…','Ce que je recherche vraiment…','Mon rêve le plus fou…','Je ne peux pas vivre sans…'];
function pq(){var cur=(mine&&mine.prompts)||[];return '<h3 style="margin:6px 0 0">Mes questions-réponses</h3><p class="note" style="margin:0">Montre ta personnalité : choisis une question et réponds en une phrase.</p>'+[0,1,2].map(function(i){var c=cur[i]||{};return '<div class="qa"><select class="pqs">'+PQ.map(function(q,k){return '<option'+((c.q==q||(!c.q&&k==i))?' selected':'')+'>'+esc(q)+'</option>'}).join('')+'</select><input class="pqa" maxlength="120" placeholder="Ta réponse" value="'+esc(c.a)+'"></div>'}).join('')}
function pqv(){var q=document.querySelectorAll('.pqs'),a=document.querySelectorAll('.pqa'),o=[];for(var i=0;i<q.length;i++)if(a[i].value.trim())o.push({q:q[i].value,a:a[i].value.trim()});return o}
function qaHtml(p){return (p.prompts||[]).map(function(x){return '<div class="qa2"><small>'+esc(x.q)+'</small><div>'+esc(x.a)+'</div></div>'}).join('')}
function blockedPanel(){var rows=(Array.isArray(blockedProfiles)?blockedProfiles:[]).filter(function(p){return p&&typeof p==='object'&&!Array.isArray(p)&&p.id});return '<section class="mal-blocked-panel"><h2><i class=mi-ban aria-hidden=true></i> Membres bloqués</h2>'+(rows.length?'<div class="list">'+rows.map(function(p){return '<div class="row"><div class="ri"><b>'+esc(p.prenom||'Membre')+'</b><div class="rs">'+esc(p.commune||'')+'</div></div><button type="button" data-user-id="'+esc(p.id)+'" onclick="toggleBlock(this.dataset.userId)">Débloquer</button></div>'}).join('')+'</div>':'<p class="note">Tu n’as bloqué aucun membre.</p>')+'</section>'}
function profilePrivacyControl(){var mode=priv.prefs&&priv.prefs.profile_visibility&&priv.prefs.profile_visibility.mode||(profileDraft&&profileDraft.profile_visibility)||'public';return '<section class="mal-privacy-box"><b>🔐 Confidentialité de mon profil</b><p>En mode public, les membres voient les informations que tu as ajoutées. En mode privé, ils voient uniquement ton prénom et ta photo principale. Ton âge, ta localisation, ton métier, ta biographie, tes passions et tes autres photos restent privés.</p><label>Qui peut voir mes informations ?<select id="profileVisibility"><option value="public"'+(mode==='public'?' selected':'')+'>🌍 Profil public</option><option value="private"'+(mode==='private'?' selected':'')+'>🔒 Profil privé</option></select></label></section>'}
function accountIdentityCard(){
 var username=(mine&&mine.username)||(me&&me.user_metadata&&me.user_metadata.username)||'';
 return '<section class="mal-account-identity"><div><small>COMPTE ACTUELLEMENT CONNECTÉ</small><b>'+esc(me&&me.email||'Adresse e-mail indisponible')+'</b><span>'+(username?'@'+esc(username):'Nom d’utilisateur non défini')+'</span></div><div><small>TÉLÉPHONE (FACULTATIF)</small><b>'+esc(priv&&priv.telephone||'Non renseigné')+'</b></div><p>Tu es connecté à ce compte Malachite. Ton e-mail et ton téléphone ne sont pas affichés aux autres membres.</p></section>';
}
function malSafeProfilePart(label,renderer){try{return renderer()}catch(error){console.error('Section du profil indisponible : '+label,error&&error.stack||error);return '<section class="card" role="status"><p>Cette rubrique est momentanément indisponible.</p><button type="button" onclick="go(\'me\',true)">Réessayer</button></section>'}}
function moi(){try{var m=mine||profileDraft||{};function o(a,v){return a.map(function(x){return '<option'+(x==v?' selected':'')+'>'+x+'</option>'}).join('')}
 if(mine&&!profileEditing){
  var photos=(Array.isArray(mine.photoUrls)?mine.photoUrls:(Array.isArray(phUrls)?phUrls:[])).filter(Boolean),interests=Array.isArray(m.interets)?m.interets:[],prompts=Array.isArray(m.prompts)?m.prompts:[],ownAvatar=mine.avatar&&mine.avatar.type==='humanforge-3d'&&mine.avatar.imageUrl?'<div class="mal-own-avatar-preview"><img src="'+esc(mine.avatar.imageUrl)+'" alt="Mon avatar 3D" onerror="malRefreshAvatar(this,\''+esc(mine.id)+'\')"><span>MON AVATAR 3D</span></div>':'',cover=(mine.avatar&&mine.avatar.type==='humanforge-3d'&&mine.avatar.imageUrl)||photos[0]||'';
  return accountIdentityCard()+'<section class="mal-own-profile"><div class="mal-own-cover">'+(cover?'<img class="mal-own-cover-image" src="'+esc(cover)+'" alt="" fetchpriority="high" decoding="async" onerror="this.remove()">':'<span><i class=mi-heart aria-hidden=true></i></span>')+'<div class="mal-own-cover-label">MALACHITE · MON ESPACE</div><div class="mal-own-cover-shade"></div><div class="mal-own-cover-caption"><b>'+esc(m.prenom||'Mon profil')+(m.age?', '+esc(m.age):'')+'</b><span>'+esc(m.commune||'')+(m.ville?' · '+esc(m.ville):'')+(malLocationProvinceName(m.province_id)?' · '+esc(malLocationProvinceName(m.province_id)):'')+(m.profession?' · '+esc(m.profession):'')+'</span></div></div><div class="mal-own-main"><div class="mal-own-heading"><div class="mal-own-avatar-large">'+av(m)+'</div><div><h2>'+esc(m.prenom||'Mon profil')+(m.age?', '+esc(m.age):'')+'</h2><p>'+[m.commune,m.ville,malLocationProvinceName(m.province_id),m.quartier,m.profession].filter(Boolean).map(esc).join(' · ')+'</p>'+(m.genre?'<small class="mal-own-meta">'+(m.genre==='H'?'Homme':'Femme')+'</small>':'')+'</div><span class="mal-own-status">Profil actif</span></div>'+ownAvatar+(m.bio?'<p class="mal-own-bio">'+esc(m.bio)+'</p>':'<p class="mal-own-empty">Ajoute une biographie pour permettre aux autres de mieux te connaître.</p>')+'<div class="mal-own-section"><b>Ce qui me passionne</b><div class="mal-own-chips">'+interests.map(function(x){return '<span>'+esc(x)+'</span>'}).join('')+'</div></div>'+(prompts.filter(function(x){return x&&x.q&&x.a}).length?'<div class="mal-own-section"><b>Quelques réponses personnelles</b>'+prompts.filter(function(x){return x&&x.q&&x.a}).map(function(x){return '<div class="mal-own-prompt"><small>'+esc(x.q)+'</small><p>'+esc(x.a)+'</p></div>'}).join('')+'</div>':'')+'<div class="mal-own-gallery">'+photos.map(function(u,i){return '<img src="'+esc(u)+'" alt="Ma photo '+(i+1)+'" loading="'+(i===0?'eager':'lazy')+'" decoding="async"'+(i===0?' fetchpriority="high"':'')+' onclick="viewProf(me.id,'+i+')">'}).join('')+'</div><div class="mal-own-actions"><label class="btn mal-own-secondary"><i class=mi-camera aria-hidden=true></i> '+(photos.length?'Ajouter une photo':'Ajouter ma photo')+'<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" style="position:absolute;width:1px;height:1px;opacity:0" onchange="up(this)"></label>'+(profileSaving?'<button class="b1" disabled>Enregistrement…</button>':'<button class="b1" onclick="profileEditing=true;draw()">✎ Modifier mon profil</button><button class="btn mal-own-secondary" onclick="profileEditing=true;draw()"><i class=mi-palette aria-hidden=true></i> Modifier mon avatar</button>')+'</div><div class="note mal-own-note" style="margin-top:10px">'+esc(msg)+'</div></div></section>'+malSafeProfilePart('membres bloqués',blockedPanel)+malSafeProfilePart('préférences',prefsBox)+malSafeProfilePart('avis',avisBox)+'<button style="width:100%;margin-top:14px" onclick="out()">Me déconnecter</button>';
 }
 var m=mine||{};
 return accountIdentityCard()+'<h2>Construisons ton profil</h2><p class="note">Tes informations sont enregistrées sur ton compte. Tu pourras les modifier quand tu veux.</p>'+malSafeProfilePart('avatar',malAvatarPanel)+malSafeProfilePart('membres bloqués',blockedPanel)+'<div class="box list"><div style="text-align:center"><div class="av" id="malProfilePhotoPreview" style="width:110px;height:110px;margin:0 auto 10px;font-size:40px;'+((pendingProfilePreview||phUrls[0])?'background-image:url('+esc(pendingProfilePreview||phUrls[0])+')':'')+'">'+((pendingProfilePreview||phUrls[0])?'':'<i class=mi-camera aria-hidden=true></i>')+'</div><label class="btn b1" style="position:relative;overflow:hidden"><i class=mi-camera aria-hidden=true></i> '+(pendingProfileFile?'Photo prête à enregistrer':(ph.length?'Ajouter une autre photo':'Ajouter ma photo de profil'))+'<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" style="position:absolute;inset:0;opacity:0;width:100%;height:100%" onchange="stageProfilePhoto(this)"></label><div class="ph" style="justify-content:center;margin-top:8px">'+phUrls.map(function(u,i){return '<div><img alt="" src="'+esc(u)+'"><br><button style="padding:3px 8px;font-size:12px" onclick="rm('+i+')">Retirer</button></div>'}).join('')+'</div><div id="malProfileMsg" class="note" style="color:var(--pink)">'+esc(msg)+'</div></div><label>Prénom<input id="pn" value="'+esc(m.prenom)+'"></label><label>Nom d’utilisateur de connexion<input id="pu" autocomplete="username" value="'+esc(m.username||((me.user_metadata&&me.user_metadata.username)||''))+'" placeholder="ex. nadroj_01"><small>Unique · 3 à 24 lettres, chiffres ou _ · facultatif</small></label><div class="g2"><label>Âge<input id="pa" type="number" inputmode="numeric" value="'+esc(m.age)+'"></label><label>Profession<input id="pj" value="'+esc(m.profession)+'"></label></div><label>Je suis<select id="pg"><option value="H"'+(m.genre=='H'?' selected':'')+'>Un homme</option><option value="F"'+(m.genre=='F'?' selected':'')+'>Une femme</option></select></label>'+malLocationMarkup('p',m.province_id,m.location_area_id,m.ville)+'<label>Commune / secteur / chefferie<input id="pc" maxlength="80" value="'+esc(m.commune||'')+'" placeholder="Ex. : Kampemba, Katuba…"></label><label>Quartier / avenue<input id="pqtr" value="'+esc(m.quartier)+'" placeholder="Ex. Golf, Bel-Air, quartier..."></label><label>Centres d’intérêt (sépare par des virgules)<input id="pi" value="'+esc((Array.isArray(m.interets)?m.interets:[]).filter(function(x){return typeof x==='string'&&x.indexOf('🗣')<0}).join(', '))+'"></label><div><b style="font-size:14px">Langues parlées</b><div style="margin-top:4px">'+['Français','Swahili','Lingala','Kikongo','Tshiluba','Anglais'].map(function(l){return '<label class="lg"><input type="checkbox" class="lgc" value="'+l+'"'+((Array.isArray(m.interets)?m.interets:[]).indexOf('🗣 '+l)>-1?' checked':'')+'> '+l+'</label>'}).join('')+'</div></div><label>Ma biographie<textarea id="pb" rows="4" maxlength="300">'+esc(m.bio)+'</textarea></label>'+pq()+profilePrivacyControl()+'<h3 style="margin:6px 0 0">Informations privées</h3><p class="note" style="margin:0">Visibles par toi seulement.</p><label>Nom complet<input id="pnm" value="'+esc(priv.nom_complet||m.nom_complet)+'"></label><label>Adresse<input id="pad" value="'+esc(priv.adresse)+'"></label><label>Téléphone<input id="ptl" type="tel" value="'+esc(priv.telephone)+'"></label><label style="display:flex;gap:8px;font-weight:400"><input type="checkbox" id="pok" style="width:auto"'+((mine||(me&&me.user_metadata&&me.user_metadata.malachite_consent))?' checked':'')+'> Je confirme avoir 18 ans ou plus et accepte les règles de respect.</label><button class="b1" onclick="save()">Enregistrer mon profil</button>'+(mine?'<button onclick="profileEditing=false;draw()">Annuler les modifications</button>':'')+'<button onclick="out()">Me déconnecter</button></div>'+malSafeProfilePart('préférences',prefsBox)+malSafeProfilePart('avis',avisBox);
}catch(renderError){console.error('Rendu de l’espace personnel isolé',renderError&&renderError.stack||renderError);var identity='';try{identity=accountIdentityCard()}catch(identityError){console.error('Carte du compte indisponible',identityError)}var safeName='Mon profil';try{safeName=esc((mine&&mine.prenom)||(profileDraft&&profileDraft.prenom)||'Mon profil')}catch(_){}return identity+'<section class="card" role="alert"><h2>Mon espace</h2><p>Ton profil est conservé. Une rubrique a rencontré un problème ; ton compte reste accessible.</p><b>'+safeName+'</b><button class="b1" type="button" onclick="go(\'me\',true)">Recharger mon espace</button></section>';}
}
async function persistProfilePhotoList(next,expectedUid){
 var uid=expectedUid||me&&me.id,profile=mine;if(!uid||!me||me.id!==uid||!profile||profile.id!==uid)throw new Error('La session du profil a changé.');
 var isPrivate=!!profile.profile_private,basePrefs=Object.assign({},priv.prefs||mine.prefs||{}),hidden=Object.assign({},basePrefs.profile_private||{});
 hidden.age=mine.age;hidden.genre=mine.genre;hidden.province_id=mine.province_id||null;hidden.location_area_id=mine.location_area_id||null;hidden.ville=mine.ville||'';hidden.commune=mine.commune;hidden.quartier=mine.quartier;hidden.profession=mine.profession;hidden.bio=mine.bio;hidden.interets=mine.interets||[];hidden.prompts=mine.prompts||[];hidden.photos=next.slice();
 var prefs=Object.assign({},basePrefs,{profile_visibility:{mode:isPrivate?'private':'public'},profile_private:hidden});
 var pub={id:uid,prenom:profile.prenom,age:isPrivate?null:profile.age,genre:isPrivate?null:profile.genre,province_id:isPrivate?null:profile.province_id,location_area_id:isPrivate?null:profile.location_area_id,ville:isPrivate?null:profile.ville,commune:isPrivate?null:profile.commune,quartier:isPrivate?null:profile.quartier,profession:isPrivate?null:profile.profession,bio:isPrivate?null:profile.bio,interets:isPrivate?[]:(profile.interets||[]),photos:isPrivate?next.slice(0,1):next,prompts:isPrivate?[]:(profile.prompts||[]),profile_private:isPrivate};
 var privRow={nom_complet:priv.nom_complet||'',adresse:priv.adresse||'',telephone:priv.telephone||'',profile_age:profile.age,prefs:prefs};
 var r=await malBoundedRequest(sb.rpc('save_my_profile',{p_profile:pub,p_private:privRow}),12000,'Enregistrement des photos du profil');if(!me||me.id!==uid)throw new Error('La session a changé pendant la sauvegarde des photos.');if(r.error||!r.data)throw new Error(r.error?r.error.message:'Sauvegarde non confirmée');
 priv.prefs=prefs;mine=Object.assign({},r.data,hidden,{id:uid,photos:next.slice(),prefs:prefs,profile_private:isPrivate});await resolveProfilePhotos(mine);if(!me||me.id!==uid)return;ph=next.slice();phUrls=(mine.photoUrls||[]).slice();
 var ix=profs.findIndex(function(x){return x.id===uid});if(ix>=0)profs[ix]=mine;else profs.push(mine);
}
async function up(el){
 var uid=me&&me.id,profile=mine,f=el.files&&el.files[0];if(!f)return;
 if(!uid||!me||!profile||profile.id!==uid){msg='Enregistre d’abord ton profil.';return draw()}
 if(ph.length>=3){msg='3 photos maximum.';return draw()}
 if(['image/jpeg','image/png','image/webp','image/gif'].indexOf(f.type)<0||f.size>5e6){msg='Choisis une image JPEG, PNG, WebP ou GIF de 5 Mo maximum.';return draw()}
 var ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'})[f.type],path=uid+'/'+Date.now()+'.'+ext;
 var upload;try{upload=await malBoundedRequest(sb.storage.from('profile-photos').upload(path,f,{contentType:f.type,upsert:false}),20000,'Envoi de la photo de profil')}catch(error){if(!me||me.id!==uid)return;msg='Photo non envoyée : '+(error&&error.message||'réessaie.');return draw()}
 if(!me||me.id!==uid)return;
 if(upload.error){msg='Photo non envoyée : '+upload.error.message;return draw()}
 var next=ph.concat([path]);
 try{await persistProfilePhotoList(next,uid);if(!me||me.id!==uid)return;msg='Photo ajoutée à ton profil ✔';draw()}
 catch(e){if(!me||me.id!==uid)return;await malRequestResult(sb.storage.from('profile-photos').remove([path]),5000,'Nettoyage de la photo non associée');if(!me||me.id!==uid)return;msg='Photo non associée : '+e.message;draw()}
}
async function rm(i){
 var uid=me&&me.id,path=ph[i];if(!uid||!path)return;if(ph.length<=1){msg='Garde au moins une photo de profil visible.';return draw()}
 var next=ph.filter(function(x,k){return k!==i});
 try{await persistProfilePhotoList(next,uid);if(!me||me.id!==uid)return;var bucket=String(path).indexOf('/storage/v1/object/public/photos/')>=0?'photos':'profile-photos',stored=storagePath(bucket,path);if(bucket==='profile-photos'){var removed=await malRequestResult(sb.storage.from(bucket).remove([stored]),8000,'Suppression de l’ancienne photo');if(removed.error)console.warn('Ancienne photo non supprimée',removed.error)}if(!me||me.id!==uid)return;msg='Photo retirée du profil.';draw()}
 catch(e){if(!me||me.id!==uid)return;msg='Mise à jour impossible : '+e.message;draw()}
}
function profileSaveFeedback(t){msg=t;var e=$('malProfileMsg')||document.querySelector('.mal-own-note');if(e)e.textContent=t;}
function stageProfilePhoto(el){var f=el.files&&el.files[0];if(!f)return;if(['image/jpeg','image/png','image/webp','image/gif'].indexOf(f.type)<0||f.size>5e6){profileSaveFeedback('Choisis une photo JPEG, PNG, WebP ou GIF de 5 Mo maximum.');el.value='';return}pendingProfileFile=f;if(pendingProfilePreview)URL.revokeObjectURL(pendingProfilePreview);pendingProfilePreview=URL.createObjectURL(f);var p=$('malProfilePhotoPreview');if(p){p.style.backgroundImage='url('+pendingProfilePreview+')';p.textContent=''}profileSaveFeedback('Photo prête. Appuie sur « Enregistrer mon profil » pour enregistrer ensemble tes informations et ta photo.')}
async function save(){
 var uid=me&&me.id;if(profileSaving)return;
 if(privLoadFailed){profileSaveFeedback('Chargement de tes informations privées impossible. Recharge la page avant de sauvegarder : rien ne sera écrasé.');return}
 if(!uid){profileSaveFeedback('Ta session a expiré. Reconnecte-toi avant d’enregistrer.');return}
 var name=$('pn').value.trim(),age=+$('pa').value,username=$('pu')?$('pu').value.trim().toLowerCase():((mine&&mine.username)||'');
 if(!name||age<18||(!(mine||(me.user_metadata&&me.user_metadata.malachite_consent))&&!$('pok').checked)){profileSaveFeedback('Prénom, âge (18 ans ou plus) et accord obligatoires.');return}
 if(username&&!/^[a-z0-9_]{3,24}$/.test(username)){profileSaveFeedback('Le nom d’utilisateur doit contenir 3 à 24 lettres, chiffres ou _.');$('pu').focus();return}
 if(username){var usernameCheck=await malRequestResult(sb.functions.invoke('username-login',{body:{action:'check',username:username}}),10000,'Vérification du nom d’utilisateur');if(!me||me.id!==uid)return;if(usernameCheck.error||!usernameCheck.data||!usernameCheck.data.available){profileSaveFeedback('Ce nom d’utilisateur est déjà utilisé ou ne peut pas être vérifié.');$('pu').focus();return}}
 var mode=$('profileVisibility')?$('profileVisibility').value:'public',isPrivate=mode==='private';
 var profileLocation=malCollectLocation('p');
 if(profileLocation.province_id&&!profileLocation.ville){profileSaveFeedback('Choisis une ville ou un territoire pour cette province.');$('pville').focus();return}
 var raw={prenom:name,username:username||((mine&&mine.username)||null),age:age,genre:$('pg').value,province_id:profileLocation.province_id,location_area_id:profileLocation.location_area_id,ville:profileLocation.ville,commune:$('pc').value.trim(),quartier:$('pqtr').value.trim(),profession:$('pj').value.trim(),bio:$('pb').value.trim(),interets:$('pi').value.split(',').map(function(x){return x.trim()}).filter(Boolean).slice(0,6).concat([].slice.call(document.querySelectorAll('.lgc:checked')).map(function(x){return '🗣 '+x.value})),prompts:pqv()};
 var previewPhotos=pendingProfilePreview?[pendingProfilePreview].concat(phUrls||[]).slice(0,3):(phUrls||[]).slice(0,3);
 var oldPrefs=Object.assign({},priv.prefs||(mine&&mine.prefs)||{});
 var avatarForSave=malAvatarForStorage(malAvatar3dDraft||(mine&&mine.avatar&&Object.keys(mine.avatar).length&&!malAvatarTouched?mine.avatar:{}));
 mine=Object.assign({},mine||{},raw,{id:uid,photos:ph.slice(),photoUrls:previewPhotos,profile_private:isPrivate,prefs:oldPrefs,avatar:avatarForSave});
 phUrls=previewPhotos;profileEditing=false;profileSaving=true;tab='me';msg='Ton profil s’affiche maintenant. Enregistrement sécurisé en cours…';
 var idx=profs.findIndex(function(x){return x.id===uid});if(idx>=0)profs[idx]=mine;else profs.push(mine);malAvatar3dDraft=null;
 draw();var own=document.querySelector('.mal-own-profile');if(own){own.classList.remove('mal-profile-reveal');void own.offsetWidth;own.classList.add('mal-profile-reveal')}
 var uploadedPath='';
 try{
  var allPhotos=ph.slice();
  if(pendingProfileFile){
   var file=pendingProfileFile,ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'})[file.type];
   uploadedPath=uid+'/profile-'+Date.now()+'.'+ext;
   var upload=await malBoundedRequest(sb.storage.from('profile-photos').upload(uploadedPath,file,{contentType:file.type,upsert:false}),20000,'Envoi de la photo du profil');
   if(!me||me.id!==uid){profileSaving=false;return}
   if(upload.error)throw new Error('Photo non enregistrée : '+upload.error.message);
   allPhotos=[uploadedPath].concat(allPhotos).slice(0,3);
  }
  var privateFields={age:raw.age,genre:raw.genre,province_id:raw.province_id,location_area_id:raw.location_area_id,ville:raw.ville,commune:raw.commune,quartier:raw.quartier,profession:raw.profession,bio:raw.bio,interets:raw.interets,photos:allPhotos,prompts:raw.prompts};
  var nextPrefs=Object.assign({},oldPrefs,{profile_visibility:{mode:mode},profile_private:privateFields});
  var publicProfile={id:uid,username:raw.username||(me.user_metadata&&me.user_metadata.username)||null,prenom:raw.prenom,age:isPrivate?null:raw.age,genre:isPrivate?null:raw.genre,province_id:isPrivate?null:raw.province_id,location_area_id:isPrivate?null:raw.location_area_id,ville:isPrivate?null:raw.ville,commune:isPrivate?null:raw.commune,quartier:isPrivate?null:raw.quartier,profession:isPrivate?null:raw.profession,bio:isPrivate?null:raw.bio,interets:isPrivate?[]:raw.interets,photos:isPrivate?allPhotos.slice(0,1):allPhotos,prompts:isPrivate?[]:raw.prompts,profile_private:isPrivate,avatar:avatarForSave};
  var privateProfile={nom_complet:$('pnm').value.trim()||raw.prenom,adresse:$('pad').value.trim(),telephone:$('ptl').value.trim(),profile_age:raw.age,prefs:nextPrefs};
  var result=await malBoundedRequest(sb.rpc('save_my_profile',{p_profile:publicProfile,p_private:privateProfile}),12000,'Enregistrement sécurisé du profil');
  if(!me||me.id!==uid){profileSaving=false;return}
  if(result.error||!result.data||result.data.id!==uid)throw new Error(result.error?result.error.message:'La base n’a pas confirmé la sauvegarde.');
  priv=Object.assign({},priv,{nom_complet:privateProfile.nom_complet,adresse:privateProfile.adresse,telephone:privateProfile.telephone,prefs:nextPrefs});
  mine=Object.assign({},result.data,privateFields,{id:uid,prenom:raw.prenom,photos:allPhotos,prefs:nextPrefs,profile_private:isPrivate});profileDraft={};
  await resolveProfilePhotos(mine);if(!me||me.id!==uid){profileSaving=false;return}ph=allPhotos.slice();phUrls=(mine.photoUrls||[]).slice();
  malAvatarTouched=false;pendingProfileFile=null;if(pendingProfilePreview)URL.revokeObjectURL(pendingProfilePreview);pendingProfilePreview='';pendingSignupPhoto=null;pendingSignupPreview='';pendingSignupEmail='';
  idx=profs.findIndex(function(x){return x.id===uid});if(idx>=0)profs[idx]=mine;else profs.push(mine);
  profileSaving=false;msg='Profil enregistré durablement. Tu peux le modifier quand tu veux.';draw();profileSaveFeedback(msg);
 }catch(error){
  if(!me||me.id!==uid){profileSaving=false;return}
  if(uploadedPath){await malRequestResult(sb.storage.from('profile-photos').remove([uploadedPath]),5000,'Nettoyage de la photo non associée')}
  if(!me||me.id!==uid){profileSaving=false;return}
  profileSaving=false;profileSaveFeedback('Le profil est affiché, mais sa sauvegarde n’est pas confirmée : '+(error&&error.message?error.message:'erreur inconnue')+'. Ouvre « Modifier mon profil » et réessaie.');
 }
}
var MAL_FAST_HOME_VERSION='20261211-nav-stability-v3',malFastHomeSnapshot=null,malFastHomePending=false;
function malReadFastHome(){try{var raw=sessionStorage.getItem('malachite:fast-home:v2');if(!raw)return null;var snap=JSON.parse(raw);if(!snap||snap.version!==MAL_FAST_HOME_VERSION||!snap.uid||!snap.html||snap.html.length>350000||Date.now()-snap.at>43200000)return null;return snap}catch(e){return null}}
function malSaveFastHome(html){if(!me||tab!=='home'||!html||html.length>350000)return;try{var snap={version:MAL_FAST_HOME_VERSION,uid:me.id,at:Date.now(),html:html};sessionStorage.setItem('malachite:fast-home:v2',JSON.stringify(snap));malFastHomeSnapshot=snap}catch(e){}}
function malStartupNav(){return ''}
function malRenderNavigation(){
 var nav=$('nav');if(!nav)return;
 nav.setAttribute('aria-label','Navigation principale');
 if(malStartupPending||!me){if(nav.querySelectorAll('button[data-k]').length)nav.innerHTML='';return}
 var items=[['home','Découvrir'],['match','Match'],['search','Recherche'],['chat','Messages'],['calls','Appels'],['rdv','RDV'],['offres','Offres'],['me','Moi']];
 var malAdminPending=!malAdminAuthorized&&(tab==='adm'||malHasAdminHint(me.id));
 if(malAdminAuthorized||malAdminPending)items.push(['adm','Administration']);
 // Keep the same button nodes between page renders. Replacing the whole nav on
 // every data refresh caused mobile tap/focus jitter even with delegated clicks.
 var existing=Array.from(nav.querySelectorAll('button[data-k]'));
 var same=existing.length===items.length&&items.every(function(item,index){
  var button=existing[index],pending=item[0]==='adm'&&!malAdminAuthorized;
  return button&&button.getAttribute('data-k')===item[0]&&button.disabled===pending;
 });
 if(!same){
  nav.innerHTML=items.map(function(x){var pending=x[0]==='adm'&&!malAdminAuthorized,active=tab===x[0];return '<button type="button" data-k="'+x[0]+'" class="'+(active?'on':'')+'" '+(pending?'disabled aria-disabled="true" title="Vérification des droits en cours" ':'')+'aria-current="'+(active?'page':'false')+'" aria-pressed="'+(active?'true':'false')+'"><span aria-hidden="true">'+ico(x[0]==='payment'?'offres':x[0])+bdg(x[0])+'</span><small>'+x[1]+'</small></button>'}).join('');
 }
 malBindStableNavigation();
 malSyncNavigationState();
}
var MAL_BUSINESS_SIGNUP_INTENT_KEY='malachite:business-signup-intent:v1';
function malHasBusinessSignupIntent(){
 var pending=window.malBusinessOpenAfterLogin===true;
 try{pending=pending||localStorage.getItem(MAL_BUSINESS_SIGNUP_INTENT_KEY)==='1'}catch(e){}
 return pending;
}
function malClearBusinessSignupIntent(){
 window.malBusinessOpenAfterLogin=false;
 try{localStorage.removeItem(MAL_BUSINESS_SIGNUP_INTENT_KEY)}catch(e){}
}
var MAL_VIEW_STATE_KEY='malachite:view:v1';
function persistMalView(){
 if(!me)return;
 var allowed=['home','match','search','chat','calls','rdv','offres','me','adm','business'];
 var savedTab=allowed.indexOf(tab)>=0?tab:'home';
 var savedOpen=savedTab==='chat'&&open&&open!==me.id&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(open))?String(open):null;
 var snapshot={uid:me.id,tab:savedTab,open:savedOpen,at:Date.now()};
 // localStorage survives closing/reopening Chrome and installed PWA; only a tab
 // identifier and a conversation UUID are stored, never message content.
 try{localStorage.setItem(MAL_VIEW_STATE_KEY,JSON.stringify(snapshot))}catch(e){}
 try{sessionStorage.setItem(MAL_VIEW_STATE_KEY,JSON.stringify(snapshot))}catch(e){}
}
function restoreMalView(){
 var allowed=['home','match','search','chat','calls','rdv','offres','me','adm','business'];
 // Restore a conversation opened from a system push notification after authentication.
 try{
  var params=new URLSearchParams(window.location.search||'');
  var requestedChat=params.get('open_chat');
  if(me&&requestedChat&&requestedChat!==me.id&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestedChat)){
   tab='chat';open=requestedChat;
   var pushView={uid:me.id,tab:'chat',open:requestedChat,at:Date.now()};
   try{localStorage.setItem(MAL_VIEW_STATE_KEY,JSON.stringify(pushView))}catch(e){}
   try{sessionStorage.setItem(MAL_VIEW_STATE_KEY,JSON.stringify(pushView))}catch(e){}
   try{params.delete('open_chat');var cleanUrl=window.location.pathname+(params.toString()?'?'+params.toString():'')+window.location.hash;window.history.replaceState(window.history.state,'',cleanUrl)}catch(e){}
   return true;
  }
 }catch(e){}
 try{
  var raw=null;
  try{raw=localStorage.getItem(MAL_VIEW_STATE_KEY)}catch(e){}
  if(!raw){try{raw=sessionStorage.getItem(MAL_VIEW_STATE_KEY)}catch(e){}}
  var saved=raw?JSON.parse(raw):null;
  if(saved&&me&&saved.uid===me.id&&allowed.indexOf(saved.tab)>=0){
   tab=saved.tab;
   open=tab==='chat'&&saved.open&&saved.open!==me.id&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(saved.open))?String(saved.open):null;
   try{localStorage.setItem(MAL_VIEW_STATE_KEY,JSON.stringify(saved))}catch(e){}
   return true;
  }
 }catch(e){}
 if(allowed.indexOf(tab)<0)tab='home';
 if(!me||tab!=='chat'||!open||open===me.id)open=null;
 return false;
}
window.addEventListener('pagehide',persistMalView);
document.addEventListener('visibilitychange',function(){if(document.hidden)persistMalView()});
async function malReadSessionWithRetry(){
 if(malSessionReadPromise)return malSessionReadPromise;
 var task=(async function(){
  var lastError=null;
  for(var attempt=0;attempt<2;attempt++){
   var timeoutId=null;
   try{
    var sessionPromise=sb.auth.getSession();
    var timeoutPromise=new Promise(function(resolve,reject){timeoutId=window.setTimeout(function(){reject(new Error('La vérification de la session Supabase dépasse le délai autorisé.'))},3500)});
    var result=await Promise.race([sessionPromise,timeoutPromise]);
    if(timeoutId!==null)window.clearTimeout(timeoutId);
    if(!result.error)return result;
    lastError=result.error;
   }catch(error){
    if(timeoutId!==null)window.clearTimeout(timeoutId);
    lastError=error;
   }
   if(attempt===0)await new Promise(function(resolve){setTimeout(resolve,150)});
  }
  throw lastError||new Error('La session Supabase n’a pas pu être vérifiée.');
 })();
 malSessionReadPromise=task;
 try{return await task}finally{if(malSessionReadPromise===task)malSessionReadPromise=null}
}
function malRecoverInitialSession(session){
 if(!malStartupPending)return false;
 var revision=malAuthRevision,sessionUid=session&&session.user?session.user.id:null;
 function isCurrentInitialSession(){return revision===malAuthRevision&&(me?me.id:null)===sessionUid}
 if(window.__malStartupWatchdogTimer){window.clearTimeout(window.__malStartupWatchdogTimer);window.__malStartupWatchdogTimer=null;}
 // Supabase invokes auth-state listeners while its internal auth lock is held.
 // Defer rendering and all Supabase queries until this callback has returned.
 me=session&&session.user?session.user:null;
 malStartupPending=false;malStartupMessage='';malAuthBooted=true;
 
 
 window.setTimeout(function(){
  if(!isCurrentInitialSession())return;
  if(!me){mode='landing';draw();return}
  if(typeof window.malSyncMessagePushForCurrentUser==='function')window.malSyncMessagePushForCurrentUser();
  restoreMalView();if(typeof malHasBusinessSignupIntent==='function'&&malHasBusinessSignupIntent())tab='business';malRenderNavigation();draw(true);
  var profileLoad;try{profileLoad=load()}catch(error){profileLoad=Promise.reject(error)}
  Promise.resolve(profileLoad).then(async function(){
   if(!isCurrentInitialSession())return;
   try{await malAttachPendingSignupAvatar()}catch(error){if(isCurrentInitialSession())console.warn('Pending signup avatar could not be attached',error)}
   if(!isCurrentInitialSession())return;
   if(typeof malHasBusinessSignupIntent==='function'&&malHasBusinessSignupIntent()){window.malBusinessOpenAfterLogin=true;if(typeof window.malBusinessBeginSignup==='function'){await window.malBusinessBeginSignup();return}}
   if(tab==='chat')try{await loadChat()}catch(error){if(isCurrentInitialSession())console.warn('Chargement initial des messages différé',error)}
   if(!isCurrentInitialSession())return;
   try{draw(true)}catch(error){console.warn('Restauration visuelle Malachite différée',error)}
   if(fresh)fresh=false;
  }).catch(function(error){if(!isCurrentInitialSession())return;console.warn('Malachite profile load failed',error);try{draw(true)}catch(renderError){console.warn('Rendu de secours Malachite différé',renderError)}});
 },0);
 return true;
}
function malStartupView(){var failed=malStartupMessage==='Connexion non vérifiée. Vérifie Internet puis réessaie.'||malStartupMessage==='La vérification de la session prend trop de temps.';var snap=failed?null:malReadFastHome();if(snap&&snap.html)return '<div class="mal-fast-refresh-note" role="status" style="padding:12px 12px 10px;text-align:center;font:12px system-ui;color:#8b6075;background:linear-gradient(180deg,#fff7fa,#fff);border-bottom:1px solid #f1d2df"><img src="icons/malachite.svg" alt="Logo Malachite" style="display:block;width:38px;height:38px;margin:0 auto 5px;object-fit:contain"><div style="font:800 17px/1.1 system-ui,-apple-system,sans-serif;letter-spacing:.14em;color:#c91558">MALACHITE</div><div style="margin-top:5px;font:600 12px/1.35 system-ui;color:#8b3154">Des rencontres sincères</div><div style="margin-top:2px;font:italic 500 15px/1.1 cursive;color:#b77b45">by Famous</div><div style="margin-top:7px;font:11px/1.3 system-ui;color:#9b7b89">Actualisation rapide · restauration de ton interface…</div></div>'+snap.html;var status=malStartupMessage||'Restauration de ton interface…';return '<section class="mal-startup-screen" aria-label="Chargement de Malachite" style="position:relative;min-height:100svh;min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:32px 24px;overflow:hidden;background:radial-gradient(ellipse at 50% 38%,#ff8fb8 0%,#ed3978 43%,#c91558 100%);color:#fff;text-align:center"><img class="mal-startup-logo" src="icons/malachite.svg" alt="Logo Malachite" style="display:block;width:clamp(88px,24vw,116px);height:auto;max-height:116px;object-fit:contain;filter:drop-shadow(0 10px 22px rgba(80,0,35,.22))"><div class="mal-startup-brand" style="margin-top:18px;font:800 clamp(29px,8vw,38px)/1.05 system-ui,-apple-system,sans-serif;letter-spacing:.12em;color:#fff;text-shadow:0 3px 16px rgba(90,0,35,.2)">MALACHITE</div><div class="mal-startup-tagline" style="margin-top:12px;font:700 15px/1.4 system-ui;letter-spacing:.045em;color:#fff;text-shadow:0 2px 12px rgba(85,0,35,.24)">Des rencontres sincères<div style="margin-top:7px;font:italic 500 17px/1.1 cursive;letter-spacing:.015em;text-transform:none;color:#ffe2b5;text-shadow:0 2px 10px rgba(85,0,35,.28)">by Famous</div></div><p class="mal-startup-status" style="margin:18px 0 0;color:#fff1f6;font:500 13px/1.5 system-ui;max-width:280px">'+status+'</p></section>'}
function malFailStartup(message){
 if(!malStartupPending)return;
 malStartupMessage=message||'Connexion non vérifiée. Vérifie Internet puis réessaie.';
 if(!me&&mode==='landing'){
  malStartupPending=false;malAuthBooted=true;
  if(window.__malStartupWatchdogTimer){window.clearTimeout(window.__malStartupWatchdogTimer);window.__malStartupWatchdogTimer=null;}
  draw();
  var entry=document.querySelector('.ml-public-entry');
  if(entry&&!document.getElementById('mal-startup-recovery-note')){
   var note=document.createElement('section');note.id='mal-startup-recovery-note';note.setAttribute('role','alert');
   note.style.cssText='margin:0 0 18px;padding:14px;border:1px solid #f0b7c9;border-radius:14px;background:#fff5f8;color:#7a3150;text-align:center;font:13px/1.5 system-ui';
   var copy=document.createElement('p');copy.textContent=malStartupMessage;copy.style.margin='0 0 10px';
   var retry=document.createElement('button');retry.type='button';retry.className='b1';retry.textContent='Réessayer';retry.onclick=function(){window.location.reload()};
   note.append(copy,retry);entry.insertBefore(note,entry.firstChild);
  }
  return;
 }
 malStartupPending=true;malAuthBooted=false;
 if(window.__malStartupWatchdogTimer){window.clearTimeout(window.__malStartupWatchdogTimer);window.__malStartupWatchdogTimer=null;}
 // Dismiss the update overlay before touching the app root: rendering can be the blocked step.
 
 if(typeof window.malShowStartupRecovery==='function'){
  window.malShowStartupRecovery(malStartupMessage,true);
  return;
 }
 var root=$('v');
 if(root){
  root.innerHTML='<section role="alert" style="max-width:520px;margin:12vh auto;padding:26px 20px;text-align:center;font:15px/1.55 system-ui;color:#3A1224;background:#fff;border:1px solid #F3CCDA;border-radius:20px"><h2>MALACHITE ne démarre pas</h2><p style="color:#7A5566">'+esc(malStartupMessage)+'</p><button type="button" class="b1" onclick="window.location.reload()">Réessayer</button></section>';
 }
}
async function malRetrySession(){malStartupMessage='Vérification de ta session…';draw();try{var r=await malReadSessionWithRetry();if(r.error)throw r.error;me=r.data&&r.data.session?r.data.session.user:null;if(!me){malStartupPending=false;malStartupMessage='';malAuthBooted=true;malRenderNavigation();draw();return}restoreMalView();malStartupPending=false;malStartupMessage='';malAuthBooted=true;malRenderNavigation();await load();if(tab==='chat')await loadChat();draw(true)}catch(e){malStartupPending=true;malStartupMessage='Connexion non vérifiée. Vérifie Internet puis réessaie.';draw()}}
function founderDashboard(){
 if(!me||!malAdminAuthorized)return '<section class="card"><h2>Accès réservé</h2><p class="note">Cet espace est privé.</p></section>';
 return '<section class="ml-search-intro"><span class="ml-auth-kicker">ESPACE FONDATEUR · PRIVÉ</span><h2>Suivi du projet MALACHITE</h2><p>État opérationnel vérifié le 1 décembre 2026. Les tests automatisés et les essais réels sont distingués.</p></section>'+
 '<h2>Match · état de production</h2><div class="list">'+
 '<article class="card"><b>✓ Backend Match présent en production</b><p class="note">Vérification Supabase en lecture seule : table avis_match, déclencheur serveur de quota, journal privé match_daily_like_events et quatre RPC Match présents. Les RPC sont exécutables par authenticated et refusés à anon. Le moteur vérifie les profils privés, les blocages, les suspensions et la compatibilité des intentions relationnelles.</p></article>'+
 '<article class="card"><b>✓ Interface Match intégrée au site</b><p class="note">L’onglet Match est présent dans le code publié : likes, quota gratuit de 10 par jour, Premium illimité, aperçu des likes reçus et détection du match réciproque. Le test PostgreSQL isolé couvre aussi les changements de cible, les unlike/re-like et les filtres de sécurité.</p></article>'+
 '<article class="card"><b>À faire : essais réels avec deux comptes</b><p class="note">Les tests PostgreSQL ne remplacent pas un parcours complet dans deux navigateurs ou deux téléphones. Il reste à vérifier l’inscription, les profils, le like réciproque, l’ouverture de conversation, les limites quotidiennes et les blocages sur appareils réels.</p></article>'+
 '</div><h2>Prévisualisation isolée</h2><div class="card"><b>Environnement de test séparé</b><p class="note">Une prévisualisation distincte reste disponible pour les essais Match. Elle ne doit pas être confondue avec la version publique, dont le backend Match est déjà présent.</p><a class="btn b1" href="https://famousnadroj-sys.github.io/malachite/match-preview/" target="_blank" rel="noopener" style="display:block;text-decoration:none">Ouvrir la prévisualisation Match ↗</a></div>'+
 '<h2>Agent IA · état vérifié</h2><div class="list"><article class="card"><b>✓ AI Manager actif et authentifié</b><p class="note">La fonction de gestion exige une session valide puis confirme le rôle via la RPC d’administration. Les appels au worker automatique utilisent une signature HMAC vérifiée côté serveur.</p></article><article class="card"><b>✓ Worker automatique actif</b><p class="note">Un déclencheur planifié est présent. Instantané du 1 décembre 2026 à 13:30 UTC : 355 exécutions sur 7 jours, dernière exécution réussie à 13:30 UTC, dernier briefing Gemini réussi à 13:15 UTC. Aucune alerte ouverte ; une tâche attend une validation humaine.</p></article><article class="card"><b>Confidentialité et limites</b><p class="note">Le code du Manager et du Worker ne lit ni les messages privés ni les préférences privées. Le worker prépare des recommandations et des brouillons ; les décisions sensibles restent sous contrôle humain. Un briefing IA réussi ne constitue pas une vérification de paiement.</p></article></div>'+
 '<h2>Appels · sécurité et fonctionnement</h2><div class="list"><article class="card"><b>✓ Accès JaaS authentifié côté serveur</b><p class="note">Chaque participant reçoit un JWT signé par le serveur uniquement pour une session acceptée. Le contrôle vérifie le match réciproque, l’accès Premium ou Pass Appels, les blocages et les suspensions. Les salles ne reposent pas sur un nom aléatoire public.</p></article><article class="card"><b>✓ Durée des appels corrigée</b><p class="note">L’invitation expire après 90 secondes sans réponse. Dès acceptation, la session et le jeton JaaS sont valides jusqu’à 2 heures, puis la session expire automatiquement.</p></article><article class="card"><b>À confirmer sur deux téléphones</b><p class="note">Les validations de code et PostgreSQL sont réussies. Le son dans les deux sens, le microphone, le haut-parleur et la notification en arrière-plan doivent encore être confirmés par un appel réel sur Android. Les nouvelles souscriptions sont temporairement fermées tant que les paiements restent désactivés ; les avantages Premium déjà actifs restent valables jusqu’à expiration.</p></article></div>'+
 '<h2>Sauvegarde et restauration</h2><div class="card"><b>À valider avant lancement</b><p class="note">Une sauvegarde complète suivie d’une restauration réellement testée n’est pas encore confirmée. Une procédure écrite ne prouve pas qu’une restauration fonctionne.</p></div>'+
 '<h2>Décision actuelle</h2><div class="card"><b>Le site est publié, mais il n’est pas encore certifié prêt au lancement.</b><p class="note">Les contrôles CI et les vérifications de ressources publiées sont utiles, mais les essais réels à deux comptes, la restauration et l’activation du garde-fou d’expiration en production restent des points distincts.</p></div>'+
 '<p class="note" style="text-align:center;margin:16px 0">Dernier état vérifié : 1 décembre 2026 · Les données privées des membres ne sont pas affichées dans ce tableau.</p>';
}
window.dispatchEvent(new Event("malachite:founder-dashboard-ready"));
var malLastRenderedHTML=null,malLastRenderedTab=null;
function malSectionIntro(key){
 var content={
  home:['DÉCOUVRIR','Explore les profils : tu peux écrire directement depuis une fiche ou rejoindre Match.'],
  match:['MATCH','Un Match naît lorsque chacun clique sur J’aime. Tu peux aussi écrire depuis un profil sans attendre.'],
  search:['RECHERCHE','Affines tes critères pour trouver des profils qui te ressemblent.'],
  chat:['MESSAGES','Commence par un premier message depuis un profil ou poursuis une conversation après un Match.'],
  calls:['APPELS','Échange de vive voix lorsque vous êtes tous les deux disponibles.'],
  rdv:['RENDEZ-VOUS','Organise une rencontre avec clarté et en toute sécurité.'],
  offres:['OFFRES','Découvre les services et avantages disponibles sur MALACHITE.'],
  me:['MON ESPACE','Gère ton profil, tes préférences et la façon dont tu apparais.'],
  adm:['ADMINISTRATION','Outils de suivi réservés aux personnes autorisées.'],
  founder:['ESPACE FONDATEUR','Vue privée de suivi et de pilotage du projet.']
 }[key];
 if(!content)return '';
 return '<section class="mal-section-intro" aria-label="'+content[0]+'"><span>'+content[0]+'</span><p>'+content[1]+'</p></section>';
}
var malDiscoverAutoStrip=null,malDiscoverProfileGrid=null,malDiscoverAutoFrame=0,malDiscoverAutoLast=0,malDiscoverAutoPauseUntil=0;
function malStopDiscoverPhotoAuto(){
 if(malDiscoverAutoFrame)cancelAnimationFrame(malDiscoverAutoFrame);
 malDiscoverAutoFrame=0;malDiscoverAutoLast=0;
}
function malInitDiscoverPhotoAuto(){
 var strip=document.querySelector('#v .mal-discover-photo-strip');
 var profiles=Array.prototype.slice.call(document.querySelectorAll('#v .mal-discover-preview-grid'));
 if((!strip&&!profiles.length)||tab!=='home'||!me){malStopDiscoverPhotoAuto();malDiscoverAutoStrip=null;malDiscoverProfileGrid=null;return}
 if(malDiscoverAutoStrip!==strip||!malDiscoverProfileGrid||profiles.some(function(grid,i){return malDiscoverProfileGrid[i]!==grid})||malDiscoverProfileGrid.length!==profiles.length){
  malStopDiscoverPhotoAuto();malDiscoverAutoStrip=strip;malDiscoverProfileGrid=profiles;
  [strip].concat(profiles).filter(Boolean).forEach(function(el){
   el.style.scrollSnapType='none';el.querySelectorAll('img').forEach(function(img){img.draggable=false});
   if(!el.dataset.malAutoPauseBound){
    var pause=function(){malDiscoverAutoPauseUntil=Date.now()+3000;malDiscoverAutoLast=0};
    el.addEventListener('pointerdown',pause,{passive:true});el.addEventListener('touchstart',pause,{passive:true});
    el.addEventListener('wheel',pause,{passive:true});el.addEventListener('mouseenter',pause,{passive:true});
    el.addEventListener('focusin',pause);el.dataset.malAutoPauseBound='1';
   }
  });
  if(strip)strip.scrollLeft=0;
  profiles.forEach(function(grid){grid.scrollLeft=Math.max(0,grid.scrollWidth-grid.clientWidth)});
 }
 if(malDiscoverAutoFrame)return;
 var step=function(now){
  if((!malDiscoverAutoStrip||!malDiscoverAutoStrip.isConnected)&&!(malDiscoverProfileGrid||[]).some(function(grid){return grid.isConnected})||tab!=='home'||document.hidden){malStopDiscoverPhotoAuto();return}
  if(!malDiscoverAutoLast)malDiscoverAutoLast=now;
  var delta=Math.min(48,now-malDiscoverAutoLast);malDiscoverAutoLast=now;
  if(Date.now()>=malDiscoverAutoPauseUntil){
   /* Illustrations move very slowly left-to-right, independently. */
   if(malDiscoverAutoStrip&&malDiscoverAutoStrip.isConnected){
    var illustrationMax=malDiscoverAutoStrip.scrollWidth-malDiscoverAutoStrip.clientWidth;
    if(illustrationMax>2){malDiscoverAutoStrip.scrollLeft+=delta*0.012;if(malDiscoverAutoStrip.scrollLeft>=illustrationMax-1)malDiscoverAutoStrip.scrollLeft=0}
   }
   /* Profile cards keep their separate, faster right-to-left movement. */
   (malDiscoverProfileGrid||[]).forEach(function(grid){
    if(!grid.isConnected)return;var max=grid.scrollWidth-grid.clientWidth;
    if(max>2){grid.scrollLeft-=delta*0.045;if(grid.scrollLeft<=1)grid.scrollLeft=max}
   });
  }
  malDiscoverAutoFrame=requestAnimationFrame(step);
 };
 malDiscoverAutoFrame=requestAnimationFrame(step);
}
document.addEventListener('visibilitychange',function(){
 if(document.hidden)malStopDiscoverPhotoAuto();
 else if(tab==='home'&&me)requestAnimationFrame(malInitDiscoverPhotoAuto);
});
window.addEventListener('pageshow',function(){
 if(!document.hidden&&tab==='home'&&me)requestAnimationFrame(malInitDiscoverPhotoAuto);
});
function draw(keep){if(me&&window.malBusinessSyncAccount&&window.malBusinessLoadedUid!==me.id&&window.malBusinessSyncPendingFor!==me.id){var mbUid=me.id;window.malBusinessSyncPendingFor=mbUid;window.malBusinessSyncAccount(mbUid).then(function(){if(window.me&&window.me.id===mbUid){window.malBusinessSyncPendingFor=null;draw(true)}})}if(!me){malAdminAuthorized=false;malAdminCheckedFor=null;malAdminLastConfirmedFor=null;}else if(malAdminCheckedFor!==me.id&&Date.now()>=malAdminRetryAfter){if(malAdminLastConfirmedFor!==me.id)malAdminAuthorized=false;if(!malAdminCheckPromise||malAdminCheckFor!==me.id)malCheckAdminAccess()}if(!me&&malReferralId)malLoadReferralPreview();if(malStartupPending){document.body.classList.remove('mal-chat-mode');var root=$('v');if(root)root.innerHTML=malStartupView();malRenderNavigation();return}malRenderNavigation();var oldMsgs=$('msgs'),nearBottom=!oldMsgs||oldMsgs.scrollHeight-oldMsgs.scrollTop-oldMsgs.clientHeight<140,oldTop=oldMsgs?oldMsgs.scrollTop:0;document.body.classList.toggle('mal-chat-mode',!!(me&&tab==='chat'));document.body.classList.toggle('mal-chat-inbox-mode',!!(me&&tab==='chat'&&!open));var y=scrollY,tv=$('mi')?$('mi').value:'';var malFastHomeUse=!!(malFastHomePending&&me&&tab==='home'&&malFastHomeSnapshot&&malFastHomeSnapshot.uid===me.id);
var malPageHTML;
if(!me)malPageHTML=authView();
else if(malFastHomeUse)malPageHTML=banner()+malFastHomeSnapshot.html;
else{
 var malPageFn={home:home,match:matchPage,search:search,chat:chat,calls:function(){return window.malRenderCallCenter?window.malRenderCallCenter():'<section class="card"><h2>Appels</h2><p>Le centre d’appels se charge…</p></section>'},rdv:rdv,payment:offres,offres:offres,me:moi,adm:admin,founder:founderDashboard,business:function(){return window.malBusinessAccount&&window.malRenderBusinessWorkspace?window.malRenderBusinessWorkspace():(window.malBusinessLanding?window.malBusinessLanding():'<section class="card"><h2>Malachite Business</h2><p>Chargement de l’espace professionnel…</p></section>')}}[tab];
 var malPageContent;
 try{malPageContent=malPageFn()}catch(renderError){
  console.error('Rendu de la page Malachite impossible',tab,renderError);
  var failedTab=tab;
  var failedLabel=({home:'Découvrir',match:'Match',search:'Recherche',chat:'Messages',calls:'Appels',rdv:'Rendez-vous',offres:'Offres',me:'Mon espace',adm:'Administration',business:'Espace professionnel'})[failedTab]||'Cette rubrique';
  malPageContent='<section class="card" role="alert"><h2>'+esc(failedLabel)+'</h2><p>Cette interface a rencontré une erreur pendant son affichage. Les autres rubriques restent accessibles.</p><button class="b1" type="button" onclick="go(\''+esc(failedTab)+'\',true)">Réessayer</button></section>';
 }
 malPageHTML=((tab==='chat'&&open)?'':banner()+malSectionIntro(tab))+malPageContent;
 if(tab==='home')malSaveFastHome(malPageContent);
}
var pageRoot=$('v'),pageChanged=!!(pageRoot&&(malLastRenderedTab!==tab||malLastRenderedHTML!==malPageHTML));if(pageChanged){pageRoot.innerHTML=malPageHTML;malLastRenderedHTML=malPageHTML;malLastRenderedTab=tab}var malSignupChoiceActive=!!(pageRoot&&pageRoot.querySelector('.mb-choice-page'));document.body.classList.toggle('mal-signup-choice-screen',malSignupChoiceActive);if(me&&tab==='chat'&&!open&&window.malStoriesMount)window.malStoriesMount();if(me&&tab==='chat'&&!open&&window.malGroupsMount)window.malGroupsMount();if(me&&tab=='search'){if(pageChanged)fqr();res()}if(me&&tab==='chat'&&!open)updateChatListVisibility();if(tv&&$('mi'))$('mi').value=tv;if(me&&tab=='home')bindDrag();if(me&&tab==='home')malInitDiscoverPhotoAuto();else malStopDiscoverPhotoAuto();if(tab=='chat'&&open&&$('msgs'))$('msgs').scrollTop=nearBottom?$('msgs').scrollHeight:oldTop;if(pageChanged&&!(tab=='chat'&&open))scrollTo(0,keep?y:0)}
var malNavigationGeneration=0;
function go(t,forceRefresh){
 searchLoadBusy=false;
 if(t!=='chat')closeTypingChannel();
 if(t!=='match')malCloseReceivedLikesModal();
 document.querySelectorAll('.sheetbg,.viewer,.lbx').forEach(function(e){e.remove()});
 tab=t;
 var generation=++malNavigationGeneration;
 persistMalView();msg='';lastSig='';clearInterval(timer);
 var refreshTask=null;
 function renderIfCurrent(){if(tab===t&&generation===malNavigationGeneration)draw(true)}
 // Les photos personnelles sont déjà résolues une seule fois par load().
 // Chat failures are contained so they cannot interrupt the navigation lifecycle.
 // Coalesce rapid network-driven paints, but never let a slow request lock navigation.
 var coalesceRender=['home','search','me','match','rdv','adm','business'].indexOf(t)>=0;
 if(coalesceRender)draw(true);
 if(t==='chat'){
  refreshTask=Promise.resolve(loadChat());
  timer=setInterval(function(){if(tab==='chat'&&!document.hidden)loadChat()},20000);
  if(open)refreshTask=refreshTask.catch(function(error){console.warn('Chargement de la conversation impossible',error);if(tab==='chat')draw(true)});
 }else if(t==='home'||t==='search'||t==='me'){
  refreshTask=load(!!forceRefresh).then(function(){
   if(tab!==t||generation!==malNavigationGeneration)return;
   if(t==='me'){
    var profileUid=me.id;
    var personalTask=Promise.allSettled([loadMyAvis(),sb.rpc('my_blocked_profiles').then(function(r){if(me&&me.id===profileUid&&!r.error)blockedProfiles=Array.isArray(r.data)?r.data:[];else if(r.error)console.warn('Liste des membres bloqués indisponible',r.error)})]);
    personalTask.then(renderIfCurrent);
    return Promise.race([personalTask,new Promise(function(resolve){window.setTimeout(resolve,3500)})]);
   }
   return malLoadDiscoveryExtras(me.id);
  }).then(renderIfCurrent);
 }else if(t==='match'){
  refreshTask=load(!!forceRefresh).then(function(){
   if(tab!==t||generation!==malNavigationGeneration)return;
   var extrasTask=malLoadDiscoveryExtras(me.id).then(renderIfCurrent).catch(function(error){console.warn('Chargement des compléments Match différé',error)});
   return Promise.allSettled([loadAns(),loadMatchData()]).then(renderIfCurrent).then(function(){return extrasTask});
  });
 }else if(t==='calls'){
  refreshTask=Promise.resolve().then(function(){if(tab==='calls'&&generation===malNavigationGeneration&&window.malRefreshCallCenter)return window.malRefreshCallCenter()});
 }else if(t==='rdv'){
  refreshTask=loadRdv().then(renderIfCurrent);
 }else if(t==='adm'){
  refreshTask=Promise.resolve(loadAdm()).then(renderIfCurrent);
 }
 if(!coalesceRender)draw();
 var safeRefresh=Promise.resolve(refreshTask||undefined).catch(function(error){
  console.warn('Chargement de la rubrique Malachite interrompu ('+t+')',error);
  if(tab===t&&generation===malNavigationGeneration){msg='Certaines données ne sont pas encore disponibles. Tu peux continuer à utiliser Malachite.';draw(true)}
 }).finally(function(){
  // Refresh only the still-active tab; never hold navigation while data is loading.
  if(tab===t&&generation===malNavigationGeneration)draw(true);
 });
 return safeRefresh;
}
// Release member-scoped realtime channels, timers and subscription state on sign-out.
function malTeardownMemberRuntime(){
 if(typeof malClearProfilePhotoCache==='function')malClearProfilePhotoCache();
 stopBackgroundTaskTimers();
 stopPresence();
 closeTypingChannel();
 if(timer){clearInterval(timer);timer=null}
 if(msgReconnectTimer){clearTimeout(msgReconnectTimer);msgReconnectTimer=null}
 if(msgChannel){var staleChannel=msgChannel;msgChannel=null;try{sb.removeChannel(staleChannel)}catch(error){console.warn('Fermeture du canal de messages',error)}}
 subOn=false;subUserId=null;msgRealtimeReady=false;msgReconnectAttempt=0;
}
// A signed Storage URL is only valid for minutes. Resolving the avatar adds it to the in-memory
// profile (avatar.imageUrl); persisting it would leave every other member's browser requesting an
// expired URL (HTTP 400 on /storage/v1/object/sign). Store only the durable fields (imagePath, config...).
function malAvatarForStorage(avatar){
 if(!avatar||typeof avatar!=='object'||Array.isArray(avatar))return {};
 var clean={};Object.keys(avatar).forEach(function(key){if(key!=='imageUrl')clean[key]=avatar[key]});
 return clean;
}
var malAuthRevision=0;
sb.auth.onAuthStateChange(function(e,s){if(e==='INITIAL_SESSION'){if(malStartupPending)malRecoverInitialSession(s);return;}var authRevision=++malAuthRevision;/* Supabase peut garder son verrou Auth pendant le callback : tout rendu, nettoyage et chargement est différé. */window.setTimeout(function(){if(authRevision!==malAuthRevision)return;var previousId=me&&me.id,nextUser=s?s.user:null;if(previousId&&nextUser&&previousId!==nextUser.id){stopPresence();closeTypingChannel()}if(previousId!==(nextUser&&nextUser.id)){resetMatchPollState();malResetMatchViewState();malResetSearchState();malResetChatListState();malAdminAuthorized=false;malAdminCheckedFor=null;malAdminLastConfirmedFor=null;malCloseReceivedLikesModal()}me=nextUser;if(!me){if(e==='SIGNED_OUT'||!s){malTeardownMemberRuntime();mode='landing';malStartupPending=false;malAuthBooted=true;open=null;msgs=[];chatCursor=null;chatCursorId=0;chatCursorFor=null;lastSig='';draw()}return}var identityChanged=previousId!==me.id;if(identityChanged&&typeof window.malSyncMessagePushForCurrentUser==='function')window.malSyncMessagePushForCurrentUser();if(e==='SIGNED_IN'&&identityChanged){malStartupPending=false;malAuthBooted=true;restoreMalView();if(typeof malHasBusinessSignupIntent==='function'&&malHasBusinessSignupIntent())tab='business';malRenderNavigation();if(loadedUid===me.id&&profileListStatus==='ready'&&Date.now()-profilesLoadedAt<300000)draw(true);load().then(async function(){try{await malAttachPendingSignupAvatar()}catch(e){console.warn('Pending signup avatar could not be attached',e)}if(typeof malHasBusinessSignupIntent==='function'&&malHasBusinessSignupIntent()){window.malBusinessOpenAfterLogin=true;if(typeof window.malBusinessBeginSignup==='function'){await window.malBusinessBeginSignup();return}}if(tab==='chat')loadChat();else draw(true);if(fresh)fresh=false}).catch(function(error){console.warn('Malachite sign-in profile load failed',error);draw(true)});return}if(identityChanged||e==='USER_UPDATED'){load().then(function(){if(tab==='chat')loadChat();else draw(true)})}},0)});
var malResumeBusy=false,malResumeAt=0;
async function malResumeSession(){
 if(malResumeBusy||!malAuthBooted||document.hidden||Date.now()-malResumeAt<1500)return;
 malResumeBusy=true;malResumeAt=Date.now();var revision=malAuthRevision;
 try{
  var r=await malReadSessionWithRetry();if(revision!==malAuthRevision)return;if(r.error)throw r.error;
  var next=r.data&&r.data.session?r.data.session.user:null,previousId=me&&me.id;
  if(previousId!==(next&&next.id))resetMatchPollState();if(previousId!==(next&&next.id)){malResetMatchViewState();malResetSearchState();malResetChatListState();malCloseReceivedLikesModal()}
  if(!next){
   stopBackgroundTaskTimers();stopPresence();closeTypingChannel();
   if(msgReconnectTimer){clearTimeout(msgReconnectTimer);msgReconnectTimer=null}
   if(msgChannel){var oldChannel=msgChannel;msgChannel=null;sb.removeChannel(oldChannel)}
   me=null;subOn=false;subUserId=null;msgRealtimeReady=false;open=null;msgs=[];draw(true);return;
  }
  me=next;if(previousId!==next.id&&typeof window.malSyncMessagePushForCurrentUser==='function')window.malSyncMessagePushForCurrentUser();restoreMalView();
  // Mobile browsers can freeze a tab while its socket still looks SUBSCRIBED.
  // Always rebuild transports and refresh the member data when the page returns.
  subOn=false;msgRealtimeReady=false;
  restartPresence();sub();startBackgroundTaskTimers();
  if(tab==='chat'&&open)startTypingChannel(open);
  if(previousId!==next.id){malAdminAuthorized=false;malAdminCheckedFor=null;malAdminLastConfirmedFor=null}
  draw(true);
  await load(true);if(revision!==malAuthRevision||!me||me.id!==next.id)return;
  if(tab==='chat'&&open){await loadChat();if(revision!==malAuthRevision||!me||me.id!==next.id)return}
  draw(true);
 }catch(e){console.warn('Malachite session refresh failed',e);draw(true)}
 finally{malResumeBusy=false}
}
document.addEventListener('visibilitychange',function(){if(!document.hidden)malResumeSession()});
window.addEventListener('focus',function(){malResumeSession()});
window.addEventListener('pageshow',function(e){malResumeSession();window.setTimeout(function(){if(!malStartupPending&&me){malBindStableNavigation();malRenderNavigation();malSyncNavigationState()}},0)});
draw();
window.__malStartupWatchdogTimer=window.setTimeout(function(){
 if(!malStartupPending)return;
 malFailStartup('La vérification de ta session prend trop de temps. Vérifie ta connexion puis réessaie.');
},12000);
malReadSessionWithRetry().then(function(r){
 if(!malStartupPending)return;
 if(window.__malStartupWatchdogTimer){window.clearTimeout(window.__malStartupWatchdogTimer);window.__malStartupWatchdogTimer=null;}
 if(r.error)throw r.error;me=r.data&&r.data.session?r.data.session.user:null;malStartupPending=false;malStartupMessage='';malAuthBooted=true;malRenderNavigation();
 if(me){restoreMalView();var fastHome=malReadFastHome();if(tab==='home'&&fastHome&&fastHome.uid===me.id){malFastHomeSnapshot=fastHome;malFastHomePending=true}
  // Paint completion before synchronous draw(): a blocked main thread prevents
  // timers scheduled after draw() from ever clearing the visible 76% overlay.
  
  var initialProfileLoad;
  try{initialProfileLoad=load()}catch(startError){initialProfileLoad=Promise.reject(startError)}
  window.requestAnimationFrame(function(){window.setTimeout(function(){try{draw(true)}catch(renderError){console.warn('Restauration visuelle Malachite différée',renderError)}},0)});
  Promise.resolve(initialProfileLoad).then(async function(){
   // Optional avatar/chat work must never keep the startup overlay open.
   try{await malAttachPendingSignupAvatar()}catch(e){console.warn('Pending signup avatar could not be attached',e)}
   if(tab==='chat')try{await loadChat()}catch(chatError){console.warn('Chargement initial des messages différé',chatError)}
   try{draw(true)}catch(renderError){console.warn('Rendu secondaire Malachite différé',renderError)}
   if(fresh)fresh=false;
  }).catch(function(error){
   console.warn('Malachite profile load failed',error);
   try{draw(true)}catch(renderError){console.warn('Rendu de secours Malachite différé',renderError)}
  });
 }else{draw();}
}).catch(function(error){if(!malStartupPending)return;if(window.__malStartupWatchdogTimer){window.clearTimeout(window.__malStartupWatchdogTimer);window.__malStartupWatchdogTimer=null;}console.warn('Malachite session restore failed',error);malFailStartup('Connexion non vérifiée. Vérifie Internet puis réessaie.');});

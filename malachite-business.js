(function(){
  "use strict";
  var photos={
    shop:"https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000&h=680&fit=crop&auto=format&q=78",
    service:"https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=1000&h=680&fit=crop&auto=format&q=78",
    customer:"https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1000&h=680&fit=crop&auto=format&q=78",
    product:"https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=900&h=620&fit=crop&auto=format&q=78",
    workspace:"https://images.unsplash.com/photo-1556761175-b413da4baf72?w=900&h=620&fit=crop&auto=format&q=78"
  };
  function icon(name){
    var paths={
      store:'<path d="M3 10h18l-2-7H5l-2 7Z"/><path d="M5 10v10h14V10M9 20v-6h6v6"/><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>',
      briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2"/>',
      chart:'<path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 6-7"/>',
      message:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3H13a8.5 8.5 0 0 1 8 8v.5Z"/>',
      camera:'<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10H2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/>',
      shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
      arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||paths.store)+'</svg>';
  }
  function panel(key){
    var data={
      home:'<div class="mb-preview-welcome"><div><span class="mb-kicker">VOTRE ACTIVITÉ, EN UN COUP D’ŒIL</span><h3>Bonjour, Maison Émeraude</h3><p>Voici un aperçu de votre espace professionnel.</p></div><img src="'+photos.shop+'" alt="Boutique accueillante" loading="lazy"></div><div class="mb-stat-grid"><article><small>Visites de la vitrine</small><b>—</b><span>Données réelles après activation</span></article><article><small>Demandes clients</small><b>—</b><span>Vos nouveaux contacts</span></article><article><small>Abonnés</small><b>—</b><span>Votre communauté</span></article></div><div class="mb-preview-note">Aperçu illustratif · aucune statistique fictive n’est présentée comme réelle.</div>',
      shop:'<div class="mb-preview-welcome"><div><span class="mb-kicker">VOTRE VITRINE</span><h3>Une boutique qui donne envie de découvrir.</h3><p>Présentez votre activité, vos horaires, votre localisation publique et vos moyens de contact.</p></div><img src="'+photos.product+'" alt="Produits présentés dans une boutique" loading="lazy"></div><div class="mb-catalog-showcase"><div class="mb-catalog-heading"><div><b>Catalogue de démonstration</b><small>Exemples visuels · remplaçables par vos propres articles</small></div><span>Tout voir →</span></div><div class="mb-catalog-grid"><article><img src="'+photos.product+'" alt="Article de mode"><div><small>MODE & ACCESSOIRES</small><b>Collection élégance</b><strong>Prix sur demande</strong></div></article><article><img src="'+photos.shop+'" alt="Boutique et sélection de produits"><div><small>BOUTIQUE</small><b>Sélection du moment</b><strong>Disponible en magasin</strong></div></article><article><img src="'+photos.service+'" alt="Service professionnel"><div><small>PRESTATION</small><b>Service personnalisé</b><strong>Demander un devis</strong></div></article></div></div><div class="mb-mini-list"><span>✓ Produits et services illustrés</span><span>✓ Prix ou devis affichés clairement</span><span>✓ Disponibilité et détails</span></div>',
      posts:'<div class="mb-preview-welcome"><div><span class="mb-kicker">PUBLICATIONS & STORIES</span><h3>Faites vivre votre activité.</h3><p>Publiez des photos, vidéos et actualités. Vos clients peuvent réagir, commenter et partager.</p></div><img src="'+photos.service+'" alt="Professionnels préparant un projet ensemble" loading="lazy"></div><div class="mb-mini-list"><span>◷ Stories éphémères de 24 h</span><span>♡ J’aime et réactions</span><span>↗ Commentaires et partages</span></div>',
      messages:'<div class="mb-preview-welcome"><div><span class="mb-kicker">MESSAGES PROFESSIONNELS</span><h3>Des échanges clairs et soignés.</h3><p>Centralisez les demandes, répondez aux clients et gardez le fil de vos échanges professionnels.</p></div><img src="'+photos.customer+'" alt="Client utilisant son téléphone" loading="lazy"></div><div class="mb-message-demo"><div class="mb-message-in">Bonjour, ce produit est-il disponible ? <small>Client · 09:42</small></div><div class="mb-message-out">Bonjour ! Merci pour votre intérêt. Nous vous répondons avec plaisir. <small>Entreprise · 09:44</small></div></div>',
      stats:'<div class="mb-preview-welcome"><div><span class="mb-kicker">STATISTIQUES</span><h3>Comprenez ce qui intéresse vos clients.</h3><p>Suivez les visites, les vues produits, les clics et les demandes reçues.</p></div><img src="'+photos.workspace+'" alt="Équipe consultant un tableau de bord" loading="lazy"></div><div class="mb-mini-list"><span>Visites de vitrine</span><span>Consultations du catalogue</span><span>Demandes et contacts</span></div>'
    };
    return data[key]||data.home;
  }
  window.malBusinessTab=function(key){
    var host=document.getElementById("mbPreviewPanel");
    if(!host)return;
    host.innerHTML=panel(key);
    document.querySelectorAll(".mb-tab").forEach(function(btn){var active=btn.getAttribute("data-tab")===key;btn.classList.toggle("is-active",active);btn.setAttribute("aria-selected",active?"true":"false")});
  };
  window.malBusinessLanding=function(){
    if(window.me&&mbState.loadedUid===window.me.id&&mbState.account)return window.malRenderBusinessWorkspace();
    if(mbSignupOpen)return mbRenderSignup();
    return '<main class="mb-page"><nav class="mb-top"><button type="button" class="mb-back" onclick="malBusinessBackOnce()" aria-label="Revenir à l’écran précédent">←</button><span class="mb-brand-mark">M</span><b>Malachite <i>Business</i></b><span class="mb-top-spacer"></span><span class="mb-secure">'+icon("shield")+' Espace professionnel</span></nav>'+
    '<section class="mb-hero"><div class="mb-hero-copy"><span class="mb-kicker">POUR LES COMMERÇANTS · ENTREPRISES · PRESTATAIRES</span><h1>Votre activité mérite <em>sa place.</em></h1><p>Présentez vos produits et services, publiez vos actualités et échangez avec vos clients dans un espace professionnel à part entière.</p><div class="mb-hero-actions"><a href="#mb-plans" class="mb-primary">Voir les forfaits '+icon("arrow")+'</a><a href="#mb-preview" class="mb-secondary">Explorer l’espace</a></div><div class="mb-trust-line">'+icon("shield")+' Paiement et vérification séparés · Aucun achat Premium requis</div></div><div class="mb-hero-image"><img src="'+photos.shop+'" alt="Commerce moderne accueillant ses clients" fetchpriority="high"><div class="mb-image-caption"><span class="mb-image-dot"></span> Une vitrine qui vous ressemble</div></div></section>'+
    '<section class="mb-benefits"><article><span class="mb-icon">'+icon("store")+'</span><b>Votre vitrine</b><p>Une présentation claire, vos produits, vos services et vos prix.</p></article><article><span class="mb-icon">'+icon("camera")+'</span><b>Vos actualités</b><p>Stories, photos, vidéos et publications à partager.</p></article><article><span class="mb-icon">'+icon("message")+'</span><b>Vos clients</b><p>Demandes et conversations dans une messagerie dédiée.</p></article><article><span class="mb-icon">'+icon("chart")+'</span><b>Votre évolution</b><p>Des statistiques utiles pour suivre votre activité.</p></article></section>'+
    '<section id="mb-preview" class="mb-preview-section"><div class="mb-section-head"><span class="mb-kicker">UN ESPACE À VOUS</span><h2>Tout votre quotidien professionnel, au même endroit.</h2><p>Explorez cette maquette de l’interface Business.</p></div><div class="mb-app-preview"><aside class="mb-preview-side"><div class="mb-preview-logo"><span class="mb-brand-mark">M</span><span><b>Malachite</b><small>Business</small></span></div><button class="mb-tab is-active" data-tab="home" aria-selected="true" onclick="malBusinessTab(\'home\')">'+icon("chart")+'<span>Accueil</span></button><button class="mb-tab" data-tab="shop" aria-selected="false" onclick="malBusinessTab(\'shop\')">'+icon("store")+'<span>Ma vitrine</span></button><button class="mb-tab" data-tab="posts" aria-selected="false" onclick="malBusinessTab(\'posts\')">'+icon("camera")+'<span>Publications</span></button><button class="mb-tab" data-tab="messages" aria-selected="false" onclick="malBusinessTab(\'messages\')">'+icon("message")+'<span>Messages</span></button><button class="mb-tab" data-tab="stats" aria-selected="false" onclick="malBusinessTab(\'stats\')">'+icon("chart")+'<span>Statistiques</span></button></aside><section class="mb-preview-main"><div class="mb-preview-bar"><span>APERÇU DE L’ESPACE PROFESSIONNEL</span><span class="mb-demo-pill">DÉMONSTRATION</span></div><div id="mbPreviewPanel">'+panel("home")+'</div></section></div></section>'+
    '<section class="mb-catalog-feature"><div class="mb-section-head"><span class="mb-kicker">VOTRE CATALOGUE, EN IMAGES</span><h2>Montrez ce que vos clients peuvent découvrir.</h2><p>Une présentation visuelle des articles et prestations, avec photos, descriptions, prix ou demande de devis.</p></div><div class="mb-catalog-feature-grid"><article><img src="'+photos.product+'" alt="Collection de produits"><div><span>PRODUITS</span><h3>Des articles bien présentés</h3><p>Photo, nom, description, prix et disponibilité.</p></div></article><article><img src="'+photos.shop+'" alt="Espace commercial"><div><span>BOUTIQUE</span><h3>Une vitrine accueillante</h3><p>Catégories, nouveautés et sélection du moment.</p></div></article><article><img src="'+photos.service+'" alt="Équipe de professionnels"><div><span>SERVICES</span><h3>Vos prestations en détail</h3><p>Expliquez votre offre et recevez des demandes.</p></div></article></div></section>'+
    '<section class="mb-how"><div class="mb-section-head"><span class="mb-kicker">SIMPLE ET SÉRIEUX</span><h2>Comment rejoindre Malachite Business ?</h2><p>Un parcours court, avec les contrôles nécessaires pour protéger les clients.</p></div><div class="mb-how-grid"><article><b>01</b><h3>Choisissez votre forfait</h3><p>Essentiel ou Croissance, selon la taille de votre activité.</p></article><article><b>02</b><h3>Présentez votre activité</h3><p>Quelques informations professionnelles et les justificatifs adaptés.</p></article><article><b>03</b><h3>Payez en sécurité</h3><p>Le paiement sera confirmé par le système avant la création du compte.</p></article><article><b>04</b><h3>Validation et activation</h3><p>Votre activité est contrôlée avant l’activation et l’attribution du sceau vérifié.</p></article></div></section>'+
    '<section id="mb-plans" class="mb-plans"><div class="mb-section-head"><span class="mb-kicker">TARIFS SIMPLES</span><h2>Deux forfaits. Les outils essentiels inclus.</h2><p>30 jours · Renouvellement manuel · Aucun abonnement Premium personnel nécessaire.</p></div><div class="mb-plan-grid"><article class="mb-plan"><span class="mb-plan-label">POUR DÉMARRER</span><h3>Essentiel</h3><div class="mb-price">$3 <small>/ 30 jours</small></div><p>Tout le nécessaire pour présenter et développer votre activité.</p><ul><li>Vitrine et catalogue</li><li>Stories, photos et vidéos</li><li>Publications, réactions et commentaires</li><li>Messages et demandes clients</li><li>QR code, promotions et statistiques de base</li></ul></article><article class="mb-plan mb-plan-featured"><span class="mb-plan-label">POUR GRANDIR</span><h3>Croissance</h3><div class="mb-price">$5 <small>/ 30 jours</small></div><p>Tous les outils Essentiel, avec davantage de capacité.</p><ul><li>Toutes les fonctions Essentiel</li><li>Catalogue et médias étendus</li><li>Statistiques plus détaillées</li><li>Outils de promotion élargis</li><li>Gestion d’équipe lorsqu’elle sera disponible</li></ul></article></div><p class="mb-plan-foot">La vérification est gratuite et indépendante du forfait. Le paiement ne garantit pas la validation. Les paiements professionnels ne sont pas encore ouverts : aucun montant ne sera demandé depuis cette page tant que le dispositif marchand sécurisé ne sera pas prêt.</p></section>'+
    '<section class="mb-final"><div><span class="mb-kicker">MALACHITE BUSINESS</span><h2>Une présence professionnelle, sans compliquer votre quotidien.</h2><p>Le compte Business reste séparé de votre espace personnel. Créez un espace de démonstration sans paiement pour parcourir les fonctions.</p></div><div class="mb-final-actions"><button type="button" onclick="malBusinessBeginSignup()" class="mb-primary">Créer mon compte professionnel</button><button type="button" onclick="malBusinessLoginExisting()" class="mb-secondary">J’ai déjà un compte Malachite</button></div></section><footer class="mb-footer">Malachite Business · Respect · Transparence · Confiance</footer></main>';
  };

  var mbSignupOpen=false;
  var mbFounderDemo=false;
  var mbState={account:null,profile:null,posts:[],stories:[],catalogItems:[],catalogMediaUrls:{},profileMediaUrls:{logo:"",cover:""},storyViewCounts:{},conversations:[],messages:[],selectedConversation:null,tab:"discover",loadedUid:null,busy:false,error:"",reactionMap:{},commentCounts:{},postMediaUrls:{},storyMediaUrls:{}};
  var mbAccountLoadRevision=0,mbAccountLoadingUid=null,mbBusinessDataRevision=0;
  function mbOpenFounderDemo(uid){
    mbFounderDemo=true;mbSignupOpen=false;
    mbState.account={id:"00000000-0000-4000-8000-000000000001",owner_id:uid,business_type:"company",plan:"essential",account_status:"active",verification_status:"pending",subscription_status:"active",subscription_ends_at:"2099-12-31T23:59:59.000Z",created_at:new Date().toISOString()};
    mbState.profile={business_id:mbState.account.id,display_name:"Malachite",category:"Plateforme numérique et communauté",description:"Espace fondateur de démonstration. Parcourez les fonctionnalités sans créer de commerce ni enregistrer de compte professionnel.",city:"Lubumbashi",commune:"",logo_path:null,cover_path:null};
    mbState.profileMediaUrls={logo:"",cover:""};mbState.posts=[];mbState.stories=[];mbState.catalogItems=[];mbState.conversations=[];mbState.messages=[];mbState.error="";mbState.loadedUid=uid;window.malBusinessLoadedUid=uid;window.malBusinessAccount=mbState.account;mbState.tab="discover";window.tab="business";
    if(window.draw)window.draw(true);
  }
  function mbRenderSignup(){
    return '<main class="mb-page"><nav class="mb-top"><button type="button" class="mb-back" onclick="malBusinessCancelSignup()">←</button><span class="mb-brand-mark">M</span><b>Malachite <i>Business</i></b><span class="mb-top-spacer"></span><span class="mb-secure">Compte Malachite</span></nav><section class="mb-signup-card"><span class="mb-kicker">CRÉATION DU COMPTE PROFESSIONNEL</span><h1>Présentons votre activité.</h1><p>Ton compte Malachite existant est utilisé. Ton espace professionnel est distinct de ton profil personnel et ne nécessite pas d’abonnement Premium.</p><form onsubmit="return malBusinessCreateTestAccount(event)"><label>Type d’activité<select id="mbSignupType" required><option value="merchant">Commerçant</option><option value="company">Entreprise</option><option value="service_provider">Prestataire de services</option></select></label><label>Nom commercial<input id="mbSignupName" maxlength="100" required placeholder="Ex. : Maison Émeraude"></label><label>Catégorie<input id="mbSignupCategory" maxlength="80" required placeholder="Ex. : Mode, restauration, beauté, réparation…"></label><div class="mb-trial-note"><b>Accès fondateur · Malachite Business</b><span>Accès direct aux fonctions professionnelles · sans paiement</span></div><button class="mb-publish-button" id="mbCreateBusinessButton" type="submit">Créer mon espace professionnel</button><p id="mbSignupFeedback" class="mb-inline-feedback" role="status"></p></form></section></main>';
  }
  window.malBusinessCancelSignup=function(){mbSignupOpen=false;if(window.malClearBusinessSignupIntent)window.malClearBusinessSignupIntent();else{window.malBusinessOpenAfterLogin=false;try{window.localStorage.removeItem('malachite:business-signup-intent:v1')}catch(error){}}if(window.draw)window.draw(true)};
  window.malBusinessLoginExisting=function(){
    if(window.me){window.malBusinessBeginSignup();return;}
    window.malBusinessOpenAfterLogin=true;
    try{window.localStorage.setItem("malachite:business-signup-intent:v1","1")}catch(error){}
    window.mode="in";window.msg="Connecte-toi à ton compte Malachite. Ton espace professionnel s’ouvrira ensuite.";
    if(window.draw)window.draw(true);
  };
  
  window.malBusinessBeginSignup=async function(){
    if(!window.me){
      window.malBusinessOpenAfterLogin=true;
      try{window.localStorage.setItem("malachite:business-signup-intent:v1","1")}catch(error){}
      window.mode="up";window.malSignupChoiceResolved=true;window.signupStep=1;window.signupDraft={};
      window.msg="Crée d’abord ton identité Malachite. Tu pourras ensuite ouvrir ton espace professionnel sans créer un deuxième compte.";
      if(window.draw)window.draw(true);return;
    }
    var isBusinessPreview=window.location.pathname.indexOf("/business-preview/")>=0;
    if(!isBusinessPreview){
      var client=mbClient();
      if(client){
        try{
          var access=await client.rpc("malachite_ai_manager_is_admin");
          if(!access.error&&access.data===true){mbOpenFounderDemo(window.me.id);return;}
          if(access.error)console.warn("Vérification de l’accès fondateur impossible.",access.error);
        }catch(error){console.warn("Vérification de l’accès fondateur impossible.",error);}
      }
    }
    if(mbState.loadedUid!==window.me.id)await window.malBusinessSyncAccount(window.me.id,true);
    if(mbState.account){if(window.malClearBusinessSignupIntent)window.malClearBusinessSignupIntent();window.tab="business";if(window.draw)window.draw(true);return;}
    mbSignupOpen=true;window.tab="business";if(window.draw)window.draw(true);
  };
  window.malBusinessCreateTestAccount=async function(event){
    if(event&&event.preventDefault)event.preventDefault();
    var c=mbClient(),uid=window.me&&window.me.id,button=document.getElementById("mbCreateBusinessButton"),feedback=document.getElementById("mbSignupFeedback");
    if(!c||!uid){if(feedback)feedback.textContent="Votre session a expiré. Reconnectez-vous puis recommencez.";return false;}
    var type=(document.getElementById("mbSignupType")||{}).value||"",name=((document.getElementById("mbSignupName")||{}).value||"").trim(),category=((document.getElementById("mbSignupCategory")||{}).value||"").trim();
    if(name.length<2||name.length>100||category.length<2||category.length>80){if(feedback)feedback.textContent="Vérifiez le nom commercial et la catégorie.";return false;}
    if(button){button.disabled=true;button.textContent="Création de votre espace…";}
    if(feedback)feedback.textContent="Initialisation sécurisée de votre espace de démonstration…";
    try{
      var rpcName=window.location.pathname.indexOf("/business-preview/")>=0?"mal_business_create_test_account":"mal_business_create_founder_account";var result=await c.rpc(rpcName,{p_business_type:type,p_display_name:name,p_category:category});
      if(result.error)throw result.error;
      await window.malBusinessSyncAccount(uid,true);
      if(!mbState.account)throw new Error(mbState.error||"Le compte a été créé mais son chargement a échoué. Actualisez la page.");
      await window.malBusinessRefresh();
      if(window.malClearBusinessSignupIntent)window.malClearBusinessSignupIntent();
      mbState.tab="feed";mbSignupOpen=false;window.tab="business";
      if(window.draw)window.draw(true);
    }catch(error){
      if(feedback)feedback.textContent=error&&error.message?error.message:"La création du compte a échoué. Réessayez.";
      if(button){button.disabled=false;button.textContent="Réessayer la création";}
    }
    return false;
  };

  window.malBusinessAccount=null;
  function mbEsc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function mbClient(){return window.sb||null}
  function mbAccountActive(){return !!(!mbFounderDemo&&mbState.account&&mbState.account.account_status==="active"&&mbState.account.subscription_status==="active"&&new Date(mbState.account.subscription_ends_at).getTime()>Date.now())}
  window.malBusinessSyncAccount=async function(uid,force){
    var client=mbClient();if(!client||!uid)return null;
    var sameLoadedUser=mbState.loadedUid===uid;
    var sameLoadingUser=mbState.busy&&mbAccountLoadingUid===uid;
    if(!sameLoadedUser&&!sameLoadingUser){
      mbFounderDemo=false;
      mbAccountLoadRevision++;mbBusinessDataRevision++;
      mbAccountLoadingUid=null;mbState.busy=false;mbState.loadedUid=null;
      mbState.account=null;mbState.profile=null;mbState.profileMediaUrls={logo:"",cover:""};
      mbState.posts=[];mbState.stories=[];mbState.catalogItems=[];mbState.catalogMediaUrls={};
      mbState.storyViewCounts={};mbState.conversations=[];mbState.messages=[];mbState.selectedConversation=null;
      mbState.reactionMap={};mbState.commentCounts={};mbState.postMediaUrls={};mbState.storyMediaUrls={};
      window.malBusinessLoadedUid=null;window.malBusinessAccount=null;
    }
    if(!force&&mbState.loadedUid===uid)return mbState.account;
    if(mbState.busy&&mbAccountLoadingUid===uid)return mbState.account;
    var revision=++mbAccountLoadRevision;
    mbAccountLoadingUid=uid;mbState.busy=true;mbState.error="";
    try{
      var r=await client.from("business_accounts").select("id,business_type,plan,account_status,verification_status,subscription_status,subscription_ends_at,created_at").eq("owner_id",uid).maybeSingle();
      if(revision!==mbAccountLoadRevision||!window.me||window.me.id!==uid)return null;
      if(r.error)throw r.error;
      var account=r.data||null,profile=null,mediaUrls={logo:"",cover:""};
      if(account){
        var p=await client.from("business_profiles").select("*").eq("business_id",account.id).maybeSingle();
        if(revision!==mbAccountLoadRevision||!window.me||window.me.id!==uid)return null;
        if(p.error)throw p.error;
        profile=p.data||null;
        var urls=await Promise.all([
          profile&&profile.logo_path?mbSigned(profile.logo_path):Promise.resolve(""),
          profile&&profile.cover_path?mbSigned(profile.cover_path):Promise.resolve("")
        ]);
        if(revision!==mbAccountLoadRevision||!window.me||window.me.id!==uid)return null;
        mediaUrls={logo:urls[0],cover:urls[1]};
      }
      if(revision!==mbAccountLoadRevision||!window.me||window.me.id!==uid)return null;
      mbState.account=account;mbState.profile=profile;mbState.profileMediaUrls=mediaUrls;
      mbState.loadedUid=uid;window.malBusinessLoadedUid=uid;window.malBusinessAccount=account;
      return account;
    }catch(e){
      if(revision===mbAccountLoadRevision){
        mbState.loadedUid=null;mbState.account=null;mbState.profile=null;mbState.profileMediaUrls={logo:"",cover:""};
        window.malBusinessLoadedUid=null;window.malBusinessAccount=null;
        mbState.error=e.message||"Espace professionnel indisponible";
        console.warn("Malachite Business account lookup",e);
      }
      return null;
    }finally{
      if(revision===mbAccountLoadRevision){mbState.busy=false;mbAccountLoadingUid=null;}
    }
  };
  async function mbSigned(path){
    if(!path)return "";
    var c=mbClient();if(!c)return "";
    try{var r=await c.storage.from("business-media").createSignedUrl(path,3600);return r.error?"":r.data.signedUrl}catch(e){return ""}
  }
  window.malBusinessRefresh=async function(){
    var c=mbClient(),a=mbState.account,ownerUid=mbState.loadedUid;
    if(mbFounderDemo){mbState.error="Mode démonstration : aucune donnée professionnelle réelle n’est modifiée.";return;}
    if(!c||!a||!ownerUid||!window.me||window.me.id!==ownerUid)return;
    var revision=++mbBusinessDataRevision;
    var isCurrent=function(){return revision===mbBusinessDataRevision&&mbState.loadedUid===ownerUid&&mbState.account&&mbState.account.id===a.id&&window.me&&window.me.id===ownerUid;};
    mbState.error="";
    var results=await Promise.all([
      c.from("business_posts").select("id,business_id,body,media_type,media_path,status,published_at,created_at").eq("business_id",a.id).order("created_at",{ascending:false}).limit(30),
      c.from("business_stories").select("id,business_id,media_type,media_path,caption,created_at,expires_at").eq("business_id",a.id).gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(20),
      c.from("business_conversations").select("id,business_id,customer_id,created_at,updated_at").eq("business_id",a.id).order("updated_at",{ascending:false}).limit(50),
      c.from("business_catalog_items").select("id,business_id,item_type,name,description,price_amount,currency,price_label,image_path,is_available,created_at").eq("business_id",a.id).order("created_at",{ascending:false}).limit(150)
    ]);
    if(!isCurrent())return;
    if(results[0].error)throw results[0].error;
    var posts=results[0].data||[],stories=results[1].error?[]:(results[1].data||[]);
    var conversations=results[2].error?[]:(results[2].data||[]),catalogItems=results[3].error?[]:(results[3].data||[]);
    var storyViewCounts={},reactionMap={},commentCounts={},postMediaUrls={},storyMediaUrls={},catalogMediaUrls={};
    if(stories.length){
      var sv=await c.from("business_story_views").select("story_id").in("story_id",stories.map(function(x){return x.id}));
      if(!isCurrent())return;
      if(!sv.error)(sv.data||[]).forEach(function(x){storyViewCounts[x.story_id]=(storyViewCounts[x.story_id]||0)+1});
    }
    var postIds=posts.map(function(x){return x.id});
    if(postIds.length){
      var extras=await Promise.all([
        c.from("business_post_reactions").select("post_id,user_id,reaction").in("post_id",postIds),
        c.from("business_post_comments").select("post_id").in("post_id",postIds)
      ]);
      if(!isCurrent())return;
      (extras[0].data||[]).forEach(function(x){if(!reactionMap[x.post_id])reactionMap[x.post_id]=[];reactionMap[x.post_id].push(x)});
      (extras[1].data||[]).forEach(function(x){commentCounts[x.post_id]=(commentCounts[x.post_id]||0)+1});
    }
    var media=posts.filter(function(x){return x.media_path}).map(function(x){return [x.id,x.media_path,"post"]})
      .concat(stories.map(function(x){return [x.id,x.media_path,"story"]}),catalogItems.filter(function(x){return x.image_path}).map(function(x){return [x.id,x.image_path,"catalog"]}));
    await Promise.all(media.map(async function(x){
      var url=await mbSigned(x[1]);
      if(x[2]==="post")postMediaUrls[x[0]]=url;
      else if(x[2]==="story")storyMediaUrls[x[0]]=url;
      else catalogMediaUrls[x[0]]=url;
    }));
    if(!isCurrent())return;
    mbState.posts=posts;mbState.stories=stories;mbState.conversations=conversations;mbState.catalogItems=catalogItems;
    mbState.storyViewCounts=storyViewCounts;mbState.reactionMap=reactionMap;mbState.commentCounts=commentCounts;
    mbState.postMediaUrls=postMediaUrls;mbState.storyMediaUrls=storyMediaUrls;mbState.catalogMediaUrls=catalogMediaUrls;
  };
  function mbStatusLabel(){
    var a=mbState.account;if(!a)return "";
    if(a.account_status==="pending_verification")return "Vérification en cours";
    if(a.account_status==="rejected")return "Demande refusée";
    if(a.account_status==="suspended")return "Espace suspendu";
    if(a.subscription_status!=="active"||new Date(a.subscription_ends_at).getTime()<=Date.now())return "Forfait expiré";
    return "Espace actif";
  }
  function mbCategoryBadge(){
    var a=mbState.account;if(!a)return "";
    var map={merchant:["Commerçant","merchant"],company:["Entreprise","company"],service_provider:["Prestataire","service"]};
    var item=map[a.business_type]||["Professionnel","merchant"];
    return '<span class="mb-category-badge mb-badge-'+item[1]+'">'+item[0]+'</span>';
  }
  function mbWorkspaceNav(){
    var tabs=[["discover","Découvrir","store"],["catalog","Catalogue","briefcase"],["stories","Stories","camera"],["inbox","Messages","message"],["profile","Profil","user"],["stats","Stats","chart"]];
    return '<nav class="mb-business-bottom-nav" role="tablist" aria-label="Navigation professionnelle">'+tabs.map(function(x){var active=mbState.tab===x[0];return '<button type="button" role="tab" aria-selected="'+(active?'true':'false')+'" aria-current="'+(active?'page':'false')+'" class="'+(active?'active':'')+'" onclick="malBusinessSelectTab(&quot;'+x[0]+'&quot;)"><span class="mb-business-nav-icon">'+icon(x[2])+'</span><small>'+x[1]+'</small></button>'}).join("")+'</nav>';
  }
  function mbPostCard(p){
    var reactions=mbState.reactionMap[p.id]||[],mine=window.me&&reactions.find(function(x){return x.user_id===window.me.id}),url=mbState.postMediaUrls[p.id]||"";
    var media=url?(p.media_type==="video"?'<video controls playsinline preload="metadata" src="'+mbEsc(url)+'"></video>':'<img loading="lazy" src="'+mbEsc(url)+'" alt="Publication professionnelle">'):'';
    return '<article class="mb-post-card"><div class="mb-post-head"><span class="mb-post-mark">'+mbEsc((mbState.profile&&mbState.profile.display_name||"M")[0])+'</span><div><b>'+mbEsc(mbState.profile&&mbState.profile.display_name||"Votre entreprise")+'</b><small>'+new Date(p.created_at).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"})+'</small></div><span class="mb-post-state">'+(p.status==="published"?"Publié":"Brouillon")+'</span></div>'+(p.body?'<p class="mb-post-body">'+mbEsc(p.body)+'</p>':"")+(media?'<div class="mb-post-media">'+media+'</div>':"")+'<div class="mb-post-actions"><button type="button" class="'+(mine?'liked':'')+'" onclick="malBusinessReact(\''+p.id+'\')">♡ '+reactions.length+' J’aime</button><button type="button" onclick="malBusinessComment(\''+p.id+'\')">Commenter · '+(mbState.commentCounts[p.id]||0)+'</button><button type="button" onclick="malBusinessSharePost(\''+p.id+'\')">Partager</button><button type="button" onclick="malBusinessDeletePost(\''+p.id+'\')">Supprimer</button></div></article>';
  }

  function mbRenderDiscover(){
    return '<section class="mb-workspace-panel mb-discover-panel"><div class="mb-section-illustration"><div class="mb-section-illustration-copy"><span class="mb-kicker">BIENVENUE DANS VOTRE ESPACE</span><h2>Découvrez votre activité sous son meilleur jour.</h2><p>Présentez votre savoir-faire, mettez vos offres en avant et restez proche de vos clients.</p></div><img src="'+photos.shop+'" alt="Commerce professionnel accueillant ses clients" loading="lazy"></div>'+
      '<div class="mb-discover-shortcuts"><button type="button" onclick="malBusinessSelectTab(\'catalog\')"><span>▦</span><b>Mon catalogue</b><small>Produits et services</small></button><button type="button" onclick="malBusinessSelectTab(\'stories\')"><span>◉</span><b>Mes Stories</b><small>Actualités en images</small></button><button type="button" onclick="malBusinessSelectTab(\'inbox\')"><span>✉</span><b>Messages clients</b><small>Vos échanges</small></button></div>'+
      '<div class="mb-discover-section-head"><div><span class="mb-kicker">FAITES CONNAÎTRE VOTRE ACTIVITÉ</span><h3>Partagez vos actualités</h3><p>Une photo, une vidéo ou quelques mots pour donner envie de vous découvrir.</p></div><img src="'+photos.customer+'" alt="Client consultant une offre sur son téléphone" loading="lazy"></div>'+
      '<div class="mb-composer"><textarea id="mbPostBody" rows="3" maxlength="3000" placeholder="Quoi de neuf dans votre activité ?"></textarea><div class="mb-composer-actions"><label class="mb-upload-control">＋ Photo / vidéo<input id="mbPostMedia" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"></label><button type="button" class="mb-publish-button" onclick="malBusinessPublishPost()">Publier</button></div><small>Vos publications apparaîtront dans votre espace professionnel.</small></div>'+
      '<div class="mb-post-list">'+(mbState.posts.length?mbState.posts.slice(0,3).map(mbPostCard).join(""):'<div class="mb-empty"><img class="mb-empty-illustration" src="'+photos.service+'" alt="Professionnels préparant une prestation"><b>Votre espace est prêt à prendre vie.</b><p>Ajoutez une première actualité pour présenter votre activité à vos futurs clients.</p></div>')+'</div></section>';
  }
  function mbBusinessSectionVisual(kind,title,alt){var source=photos[kind]||photos.service;return '<div class="mb-section-illustration mb-section-illustration-compact"><div class="mb-section-illustration-copy"><span class="mb-kicker">MALACHITE BUSINESS</span><h3>'+title+'</h3></div><img src="'+source+'" alt="'+alt+'" loading="lazy"></div>';}
  function mbRenderFeed(){
    return '<section class="mb-workspace-panel">'+mbBusinessSectionVisual('customer','Votre activité en mouvement','Client découvrant une activité professionnelle')+'<div class="mb-panel-heading"><div><span class="mb-kicker">VOTRE COMMUNAUTÉ</span><h2>Publications</h2><p>Partagez une actualité, une photo ou une vidéo avec vos abonnés.</p></div></div><div class="mb-composer"><textarea id="mbPostBody" rows="3" maxlength="3000" placeholder="Quoi de neuf dans votre activité ?"></textarea><div class="mb-composer-actions"><label class="mb-upload-control">＋ Photo / vidéo<input id="mbPostMedia" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"></label><button type="button" class="mb-publish-button" onclick="malBusinessPublishPost()">Publier</button></div><small>Photos et vidéos · publication professionnelle</small></div><div class="mb-post-list">'+(mbState.posts.length?mbState.posts.map(mbPostCard).join(""):'<div class="mb-empty"><img class="mb-empty-illustration" src="'+photos.customer+'" alt="Client découvrant une activité"><b>Votre première publication vous attend.</b><p>Présentez un produit, partagez une nouveauté ou racontez votre savoir-faire.</p></div>')+'</div></section>';
  }
  function mbRenderStories(){
    return '<section class="mb-workspace-panel">'+mbBusinessSectionVisual('service','Vos actualités en images','Professionnels préparant une actualité')+'<div class="mb-panel-heading"><div><span class="mb-kicker">ACTUALITÉS ÉPHÉMÈRES</span><h2>Stories</h2><p>Publiez une photo ou une vidéo visible pendant 24 heures.</p></div></div><div class="mb-story-create"><div class="mb-story-create-actions"><label class="mb-story-upload">＋ Choisir une photo / vidéo<input id="mbStoryMedia" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"></label><button type="button" class="mb-publish-button" onclick="malBusinessPublishStory()">Publier la Story</button></div><small>Une Story disparaît automatiquement après 24 heures.</small></div><div class="mb-story-grid">'+(mbState.stories.length?mbState.stories.map(function(x){var u=mbState.storyMediaUrls[x.id]||"",media=u?(x.media_type==="video"?'<video controls playsinline preload="metadata" src="'+mbEsc(u)+'"></video>':'<img loading="lazy" src="'+mbEsc(u)+'" alt="Story professionnelle">'):'<span>⌛</span>';return '<article class="mb-story-card">'+media+'<div><b>'+mbEsc(x.caption||"Votre Story")+'</b><small>Expire le '+new Date(x.expires_at).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})+' · '+(mbState.storyViewCounts[x.id]||0)+' vues</small><button type="button" onclick="malBusinessDeleteStory(\''+x.id+'\')">Supprimer</button></div></article>'}).join(""):'<div class="mb-empty"><img class="mb-empty-illustration" src="'+photos.service+'" alt="Professionnels préparant une actualité"><b>Votre première Story</b><p>Montrez les coulisses de votre activité ou une nouveauté.</p></div>')+'</div></section>';
  }
  function mbRenderInbox(){
    var active=mbState.selectedConversation;
    if(active){
      var c=mbState.conversations.find(function(x){return x.id===active});
      return '<section class="mb-workspace-panel">'+mbBusinessSectionVisual('customer','Au plus près de vos clients','Client échangeant avec une entreprise')+'<button type="button" class="mb-back-inbox" onclick="malBusinessOpenConversation(null)">← Toutes les conversations</button><div class="mb-panel-heading"><div><span class="mb-kicker">MESSAGERIE PROFESSIONNELLE</span><h2>Conversation client</h2><p>Échangez uniquement dans le cadre de votre activité.</p></div></div><div id="mbThread" class="mb-thread">'+(mbState.messages.length?mbState.messages.map(function(m){var own=window.me&&m.sender_id===window.me.id;return '<div class="mb-thread-message '+(own?'own':'')+'"><p>'+mbEsc(m.body)+'</p><small>'+new Date(m.created_at).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})+'</small></div>'}).join(""):'<div class="mb-empty"><b>Début de la conversation</b><p>Répondez avec professionnalisme et bienveillance.</p></div>')+'</div><div class="mb-thread-compose"><input id="mbMessageBody" maxlength="3000" placeholder="Écrire un message…"><button type="button" onclick="malBusinessSendMessage()">Envoyer</button></div></section>';
    }
    return '<section class="mb-workspace-panel"><div class="mb-panel-heading"><div><span class="mb-kicker">RELATION CLIENT</span><h2>Messages</h2><p>Les demandes des clients restent séparées de vos conversations personnelles.</p></div></div><div class="mb-conversation-list">'+(mbState.conversations.length?mbState.conversations.map(function(x){return '<button type="button" class="mb-conversation-row" onclick="malBusinessOpenConversation(\''+x.id+'\')"><span class="mb-conversation-avatar">●</span><span><b>Client Malachite</b><small>Conversation professionnelle</small></span><span>→</span></button>'}).join(""):'<div class="mb-empty"><img class="mb-empty-illustration" src="'+photos.customer+'" alt="Échange entre un client et un professionnel"><b>Aucun message pour le moment.</b><p>Les demandes envoyées depuis votre vitrine apparaîtront ici.</p></div>')+'</div></section>';
  }
  function mbRenderProfile(){
    var p=mbState.profile||{},media=mbState.profileMediaUrls||{};
    return '<section class="mb-workspace-panel">'+mbBusinessSectionVisual('shop','Votre vitrine professionnelle','Vitrine d’un commerce professionnel')+'<div class="mb-panel-heading"><div><span class="mb-kicker">VOTRE PRÉSENCE PUBLIQUE</span><h2>Ma vitrine</h2><p>Présentez votre activité avec une identité visuelle claire. Vous choisissez les coordonnées visibles par les clients.</p></div></div><form class="mb-profile-form" onsubmit="return malBusinessSaveProfile(event)"><div class="mb-profile-media-edit"><label class="mb-profile-image-field"><span>Logo professionnel</span>'+(media.logo?'<img src="'+mbEsc(media.logo)+'" alt="Logo actuel">':'<span class="mb-profile-image-empty">Ajouter un logo</span>')+'<input id="mbProfileLogo" type="file" accept="image/jpeg,image/png,image/webp"></label><label class="mb-profile-image-field cover"><span>Photo de couverture</span>'+(media.cover?'<img src="'+mbEsc(media.cover)+'" alt="Couverture actuelle">':'<span class="mb-profile-image-empty">Ajouter une couverture</span>')+'<input id="mbProfileCover" type="file" accept="image/jpeg,image/png,image/webp"></label></div><div class="mb-form-two"><label>Nom commercial<input id="mbProfileName" maxlength="100" required value="'+mbEsc(p.display_name||"")+'"></label><label>Catégorie<input id="mbProfileCategory" maxlength="80" required value="'+mbEsc(p.category||"")+'"></label></div><label>Présentation<textarea id="mbProfileDescription" rows="4" maxlength="600">'+mbEsc(p.description||"")+'</textarea></label><div class="mb-form-two"><label>Ville<input id="mbProfileCity" maxlength="80" value="'+mbEsc(p.city||"Lubumbashi")+'"></label><label>Commune<input id="mbProfileCommune" maxlength="80" value="'+mbEsc(p.commune||"")+'"></label></div><label>Téléphone public (facultatif)<input id="mbProfilePhone" maxlength="30" value="'+mbEsc(p.public_phone||"")+'"></label><label>E-mail public (facultatif)<input id="mbProfileEmail" type="email" maxlength="160" value="'+mbEsc(p.public_email||"")+'"></label><label>Site web (facultatif)<input id="mbProfileWebsite" type="url" value="'+mbEsc(p.website_url||"")+'"></label><button type="submit" class="mb-publish-button">Enregistrer la vitrine</button><p id="mbProfileFeedback" class="mb-inline-feedback"></p></form></section>';
  }
  function mbRenderCatalog(){
    var rows=mbState.catalogItems.map(function(x){
      var url=mbState.catalogMediaUrls[x.id]||"",price=x.price_amount===null?"Sur devis":new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2}).format(Number(x.price_amount))+" "+x.currency;
      return '<article class="mb-catalog-card">'+(url?'<img src="'+mbEsc(url)+'" alt="'+mbEsc(x.name)+'" loading="lazy">':'<div class="mb-catalog-placeholder">✦</div>')+'<div class="mb-catalog-card-body"><div class="mb-directory-tags"><span class="mb-category-badge">'+(x.item_type==="service"?"Service":"Produit")+'</span><span class="mb-catalog-state">'+(x.is_available?"Disponible":"Masqué")+'</span></div><h3>'+mbEsc(x.name)+'</h3><p>'+mbEsc(x.description||"")+'</p><b class="mb-catalog-price">'+mbEsc(x.price_label?x.price_label+" ":"")+mbEsc(price)+'</b><div class="mb-catalog-actions"><button type="button" onclick="malBusinessCatalogToggle(\''+x.id+'\','+(!x.is_available)+')">'+(x.is_available?"Masquer":"Afficher")+'</button><button type="button" class="danger" onclick="malBusinessCatalogDelete(\''+x.id+'\')">Supprimer</button></div></div></article>';
    }).join("");
    return '<section class="mb-workspace-panel">'+mbBusinessSectionVisual('shop','Vos produits et services','Présentation de produits et services')+'<div class="mb-panel-heading"><div><span class="mb-kicker">VOTRE OFFRE</span><h2>Catalogue</h2><p>Présentez vos produits et services avec leurs prix. Les clients pourront les découvrir dans votre vitrine.</p></div></div><form class="mb-catalog-form" onsubmit="return malBusinessCatalogCreate(event)"><div class="mb-form-two"><label>Type<select id="mbCatalogType"><option value="product">Produit</option><option value="service">Service</option></select></label><label>Nom<input id="mbCatalogName" maxlength="120" required placeholder="Ex. : Robe de soirée"></label></div><label>Description<textarea id="mbCatalogDescription" maxlength="1200" rows="3" placeholder="Décrivez votre produit ou service…"></textarea></label><div class="mb-form-two"><label>Prix (facultatif)<input id="mbCatalogPrice" type="number" min="0" step="0.01" placeholder="Ex. : 25"></label><label>Devise<select id="mbCatalogCurrency"><option value="USD">USD ($)</option><option value="CDF">CDF (FC)</option></select></label></div><label>Précision sur le prix<input id="mbCatalogPriceLabel" maxlength="50" placeholder="Ex. : À partir de"></label><label class="mb-upload-control">＋ Ajouter une photo<input id="mbCatalogImage" type="file" accept="image/jpeg,image/png,image/webp"></label><button type="submit" class="mb-publish-button">Ajouter au catalogue</button><p id="mbCatalogFeedback" class="mb-inline-feedback"></p></form><div class="mb-catalog-grid">'+(rows||'<div class="mb-empty"><img class="mb-empty-illustration" src="'+photos.product+'" alt="Produit présenté dans un catalogue"><b>Votre catalogue est encore vide.</b><p>Ajoutez votre premier produit ou service pour aider les clients à faire leur choix.</p></div>')+'</div></section>';
  }
  window.malBusinessCatalogCreate=async function(event){
    if(event&&event.preventDefault)event.preventDefault();
    var c=mbClient(),a=mbState.account;if(!c||!a||!mbAccountActive())return false;
    var name=(document.getElementById("mbCatalogName")||{}).value||"",type=(document.getElementById("mbCatalogType")||{}).value||"product",desc=(document.getElementById("mbCatalogDescription")||{}).value||"",priceText=(document.getElementById("mbCatalogPrice")||{}).value||"",currency=(document.getElementById("mbCatalogCurrency")||{}).value||"USD",label=(document.getElementById("mbCatalogPriceLabel")||{}).value||"",input=document.getElementById("mbCatalogImage"),file=input&&input.files&&input.files[0],price=priceText.trim()===""?null:Number(priceText);
    if(!name.trim()||name.trim().length>120||desc.length>1200||price!==null&&(!Number.isFinite(price)||price<0))return alert("Vérifiez le nom, la description et le prix.");
    var path=null;if(file){if(file.size>8*1024*1024)return alert("La photo ne peut pas dépasser 8 Mo.");path=a.id+"/catalog/"+Date.now()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");var up=await c.storage.from("business-media").upload(path,file,{upsert:false,contentType:file.type});if(up.error)return alert("Photo non envoyée : "+up.error.message)}
    var r=await c.from("business_catalog_items").insert({business_id:a.id,item_type:type,name:name.trim(),description:desc.trim(),price_amount:price,currency:currency,price_label:label.trim(),image_path:path,is_available:true});
    if(r.error){if(path)await c.storage.from("business-media").remove([path]);return alert("Ajout impossible : "+r.error.message)}
    await window.malBusinessRefresh();if(window.draw)window.draw(true);return false;
  };
  window.malBusinessCatalogToggle=async function(id,value){
    var r=await mbClient().from("business_catalog_items").update({is_available:!!value,updated_at:new Date().toISOString()}).eq("id",id).eq("business_id",mbState.account.id);
    if(r.error)return alert("Mise à jour impossible : "+r.error.message);await window.malBusinessRefresh();if(window.draw)window.draw(true);
  };
  window.malBusinessCatalogDelete=async function(id){
    if(!confirm("Supprimer définitivement cet élément du catalogue ?"))return;
    var item=mbState.catalogItems.find(function(x){return x.id===id});var r=await mbClient().from("business_catalog_items").delete().eq("id",id).eq("business_id",mbState.account.id);
    if(r.error)return alert("Suppression impossible : "+r.error.message);
    if(item&&item.image_path)await mbClient().storage.from("business-media").remove([item.image_path]);
    await window.malBusinessRefresh();if(window.draw)window.draw(true);
  };

  function mbRenderStats(){
    var followers=0;return '<section class="mb-workspace-panel">'+mbBusinessSectionVisual('service','La progression de votre activité','Professionnel suivant son activité')+'<div class="mb-panel-heading"><div><span class="mb-kicker">VOTRE ACTIVITÉ</span><h2>Statistiques</h2><p>Suivez les contenus et demandes de votre activité.</p></div></div><div class="mb-stat-grid"><article><small>Publications</small><b>'+mbState.posts.filter(function(x){return x.status==="published"}).length+'</b><span>Contenus publiés</span></article><article><small>Stories actives</small><b>'+mbState.stories.length+'</b><span>Visibles actuellement</span></article><article><small>Catalogue</small><b>'+mbState.catalogItems.length+'</b><span>Produits et services</span></article><article><small>Conversations</small><b>'+mbState.conversations.length+'</b><span>Demandes reçues</span></article></div><p class="mb-preview-note">Les vues, la portée et les conversions seront affichées après activation du suivi analytique vérifié.</p></section>';
  }
  window.malBusinessSelectTab=function(tab){mbState.tab=tab;mbState.selectedConversation=null;mbState.messages=[];if(tab==="discover"||tab==="stories"||tab==="catalog"||tab==="inbox"||tab==="stats")window.malBusinessRefresh().then(function(){if(window.draw)window.draw(true)}).catch(function(e){mbState.error=e.message||"Chargement impossible"});if(window.draw)window.draw(true)};
  window.malRenderBusinessWorkspace=function(){
    var a=mbState.account,p=mbState.profile;if(!a)return '<section class="card"><h2>Malachite Business</h2><p>Aucun compte professionnel actif n’est associé à ce profil.</p><button class="b1" type="button" onclick="mode=\'business\';draw()">Découvrir Business</button></section>';
    var plan=mbFounderDemo?"Accès fondateur · démonstration sans compte commercial":(/\/business-preview\//.test(window.location.pathname)?"Essentiel · accès de test gratuit (30 jours)":(a.plan==="growth"?"Croissance · $5 / 30 jours":"Essentiel · $3 / 30 jours"));
    if(a.account_status!=="active"||a.subscription_status!=="active"||new Date(a.subscription_ends_at).getTime()<=Date.now()){
      return '<section class="mb-workspace"><header class="mb-workspace-header"><div><span class="mb-kicker">MALACHITE BUSINESS</span><h1>'+mbEsc(p&&p.display_name||"Votre activité")+'</h1><p>'+mbEsc(plan)+'</p></div>'+mbCategoryBadge()+'</header><button type="button" class="mb-return-personal" onclick="go(\'me\')">← Retour à mon espace</button><div class="mb-review-state"><span class="mb-review-icon">◷</span><h2>'+mbEsc(mbStatusLabel())+'</h2><p>'+(a.account_status==="pending_verification"?"Votre paiement est enregistré. Notre équipe vérifie les informations professionnelles avant l’ouverture de la vitrine et des publications.":a.account_status==="rejected"?"La demande nécessite une révision. Contactez l’assistance pour connaître les prochaines étapes.":a.account_status==="suspended"?"Votre espace est temporairement suspendu. Contactez l’assistance.":"Votre forfait est arrivé à échéance. Le renouvellement sera disponible lorsque le paiement professionnel sera activé.")+'</p><small>La vérification ne s’achète pas et reste indépendante du forfait.</small></div></section>';
    }
    if(!p)return '<section class="mb-workspace"><div class="mb-review-state"><h2>Votre vitrine se prépare</h2><p>Le profil professionnel n’est pas encore initialisé. Contactez le support pour finaliser la configuration.</p></div></section>';
    var panel=mbState.tab==="stories"?mbRenderStories():mbState.tab==="catalog"?mbRenderCatalog():mbState.tab==="inbox"?mbRenderInbox():mbState.tab==="profile"?mbRenderProfile():mbState.tab==="stats"?mbRenderStats():mbRenderDiscover();
    return '<main class="mb-workspace">'+(mbFounderDemo?'<div class="mb-preview-note" role="status">MODE FONDATEUR · DÉMONSTRATION — navigation libre, sans création de commerce, paiement ni modification de données réelles.</div>':'')+'<header class="mb-workspace-header"><div><span class="mb-kicker">VOTRE ESPACE PROFESSIONNEL</span><h1>'+mbEsc(p.display_name)+'</h1><p>'+mbEsc(p.category)+' · '+mbEsc(p.city||"")+(p.commune?" · "+mbEsc(p.commune):"")+'</p><div class="mb-workspace-badges">'+mbCategoryBadge()+(a.verification_status==="verified"&&!mbFounderDemo?'<span class="mb-verified-seal">✓ Vérifié</span>':'')+'<span class="mb-plan-chip">'+mbEsc(plan)+'</span></div></div><div class="mb-workspace-cover">'+(mbState.profileMediaUrls&&mbState.profileMediaUrls.cover?'<img src="'+mbEsc(mbState.profileMediaUrls.cover)+'" alt="Couverture de votre vitrine">':'<img src="'+photos.workspace+'" alt="Illustration d’un espace professionnel">')+'</div><button type="button" class="mb-return-personal" onclick="go(\'me\')">← Mon espace</button></header>'+mbWorkspaceNav()+(mbState.error?'<p class="mb-inline-feedback" role="alert">'+mbEsc(mbState.error)+'</p>':'')+panel+'</main>';
  };

  window.malBusinessSharePost=async function(postId){
    var url=window.location.href,title="Malachite Business",text="Découvrez cette publication professionnelle sur Malachite.";
    try{
      if(navigator.share){await navigator.share({title:title,text:text,url:url});return}
      if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(url);alert("Lien copié. Vous pouvez le partager.");return}
      prompt("Copiez ce lien pour partager :",url);
    }catch(e){if(e&&e.name!=="AbortError")alert("Partage indisponible sur cet appareil.");}
  };
  window.malBusinessPublishPost=async function(){
    var c=mbClient(),a=mbState.account;if(!c||!a||!mbAccountActive())return alert("Votre espace doit être actif pour publier.");
    var body=(document.getElementById("mbPostBody")||{}).value||"",input=document.getElementById("mbPostMedia"),file=input&&input.files&&input.files[0],path=null,type="none";
    if(!body.trim()&&!file)return alert("Ajoutez un texte, une photo ou une vidéo.");
    if(file){
      var video=file.type.indexOf("video/")===0;if((video&&file.size>80*1024*1024)||(!video&&file.size>12*1024*1024))return alert("Vidéo : 80 Mo maximum. Photo : 12 Mo maximum.");
      type=video?"video":"image";path=a.id+"/"+window.me.id+"/"+Date.now()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
      var up=await c.storage.from("business-media").upload(path,file,{upsert:false,contentType:file.type});if(up.error)return alert("Envoi du média impossible : "+up.error.message);
    }
    var r=await c.from("business_posts").insert({business_id:a.id,body:body.trim(),media_type:type,media_path:path,status:"published",published_at:new Date().toISOString()});
    if(r.error){if(path)await c.storage.from("business-media").remove([path]);return alert("Publication impossible : "+r.error.message)}
    await window.malBusinessRefresh();if(window.draw)window.draw(true);
  };
  window.malBusinessPublishStory=async function(){
    var c=mbClient(),a=mbState.account,input=document.getElementById("mbStoryMedia"),file=input&&input.files&&input.files[0];if(!c||!a||!mbAccountActive())return alert("Votre espace doit être actif pour publier une Story.");if(!file)return alert("Choisissez une photo ou une vidéo.");
    var video=file.type.indexOf("video/")===0;if((video&&file.size>80*1024*1024)||(!video&&file.size>12*1024*1024))return alert("Vidéo : 80 Mo maximum. Photo : 12 Mo maximum.");
    var path=a.id+"/"+window.me.id+"/"+Date.now()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_"),up=await c.storage.from("business-media").upload(path,file,{upsert:false,contentType:file.type});if(up.error)return alert("Envoi impossible : "+up.error.message);
    var r=await c.from("business_stories").insert({business_id:a.id,media_type:video?"video":"image",media_path:path,expires_at:new Date(Date.now()+24*60*60*1000).toISOString()});
    if(r.error){await c.storage.from("business-media").remove([path]);return alert("Story impossible : "+r.error.message)}
    await window.malBusinessRefresh();if(window.draw)window.draw(true);
  };
  window.malBusinessReact=async function(postId){
    var c=mbClient(),uid=window.me&&window.me.id;if(!c||!uid)return;
    var existing=(mbState.reactionMap[postId]||[]).find(function(x){return x.user_id===uid});
    var r=existing?await c.from("business_post_reactions").delete().eq("post_id",postId).eq("user_id",uid):await c.from("business_post_reactions").insert({post_id:postId,user_id:uid,reaction:"like"});
    if(r.error)return alert("Réaction non enregistrée : "+r.error.message);await window.malBusinessRefresh();if(window.draw)window.draw(true);
  };
  window.malBusinessComment=async function(postId){
    var body=prompt("Votre commentaire :");if(body===null)return;body=body.trim();if(!body||body.length>1200)return alert("Le commentaire doit contenir entre 1 et 1 200 caractères.");
    var r=await mbClient().from("business_post_comments").insert({post_id:postId,author_id:window.me.id,body:body});if(r.error)return alert("Commentaire non envoyé : "+r.error.message);await window.malBusinessRefresh();if(window.draw)window.draw(true);
  };
  window.malBusinessDeletePost=async function(id){
    if(!confirm("Supprimer cette publication ?"))return;var p=mbState.posts.find(function(x){return x.id===id});var r=await mbClient().from("business_posts").delete().eq("id",id);if(r.error)return alert("Suppression impossible : "+r.error.message);if(p&&p.media_path)await mbClient().storage.from("business-media").remove([p.media_path]);await window.malBusinessRefresh();if(window.draw)window.draw(true);
  };
  window.malBusinessDeleteStory=async function(id){
    if(!confirm("Supprimer cette Story ?"))return;var p=mbState.stories.find(function(x){return x.id===id});var r=await mbClient().from("business_stories").delete().eq("id",id);if(r.error)return alert("Suppression impossible : "+r.error.message);if(p&&p.media_path)await mbClient().storage.from("business-media").remove([p.media_path]);await window.malBusinessRefresh();if(window.draw)window.draw(true);
  };
  window.malBusinessOpenConversation=async function(id){
    mbState.selectedConversation=id;mbState.messages=[];
    if(id){var r=await mbClient().from("business_messages").select("id,conversation_id,sender_id,body,created_at,read_at").eq("conversation_id",id).order("created_at",{ascending:true}).limit(150);if(r.error)mbState.error=r.error.message;else mbState.messages=r.data||[]}
    if(window.draw)window.draw(true);
  };
  window.malBusinessSendMessage=async function(){
    var input=document.getElementById("mbMessageBody"),body=input?input.value.trim():"",id=mbState.selectedConversation;if(!body||!id)return;
    var r=await mbClient().from("business_messages").insert({conversation_id:id,sender_id:window.me.id,body:body});if(r.error)return alert("Message non envoyé : "+r.error.message);await mbClient().from("business_conversations").update({updated_at:new Date().toISOString()}).eq("id",id);
    await window.malBusinessOpenConversation(id);
  };
  window.malBusinessSaveProfile=async function(ev){
    if(ev)ev.preventDefault();var c=mbClient(),a=mbState.account,p=mbState.profile||{},feedback=document.getElementById("mbProfileFeedback");
    if(!c||!a||!mbAccountActive())return false;
    var patch={display_name:document.getElementById("mbProfileName").value.trim(),category:document.getElementById("mbProfileCategory").value.trim(),description:document.getElementById("mbProfileDescription").value.trim(),city:document.getElementById("mbProfileCity").value.trim(),commune:document.getElementById("mbProfileCommune").value.trim()||null,public_phone:document.getElementById("mbProfilePhone").value.trim()||null,public_email:document.getElementById("mbProfileEmail").value.trim()||null,website_url:document.getElementById("mbProfileWebsite").value.trim()||null,updated_at:new Date().toISOString()};
    var inputs=[["logo","mbProfileLogo"],["cover","mbProfileCover"]],uploaded=[],oldPaths=[];
    for(var i=0;i<inputs.length;i++){
      var key=inputs[i][0],el=document.getElementById(inputs[i][1]),file=el&&el.files&&el.files[0];
      if(!file)continue;
      if(["image/jpeg","image/png","image/webp"].indexOf(file.type)<0||file.size>8*1024*1024){if(feedback)feedback.textContent="Choisissez une image JPG, PNG ou WebP de 8 Mo maximum.";return false}
      var path=a.id+"/profile/"+key+"-"+Date.now()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
      var up=await c.storage.from("business-media").upload(path,file,{upsert:false,contentType:file.type});
      if(up.error){if(uploaded.length)await c.storage.from("business-media").remove(uploaded);if(feedback)feedback.textContent="Image non envoyée : "+up.error.message;return false}
      uploaded.push(path);patch[key+"_path"]=path;if(p[key+"_path"])oldPaths.push(p[key+"_path"]);
    }
    var r=await c.from("business_profiles").update(patch).eq("business_id",a.id);
    if(r.error){if(uploaded.length)await c.storage.from("business-media").remove(uploaded);if(feedback)feedback.textContent="Enregistrement impossible : "+r.error.message;return false}
    mbState.profile=Object.assign({},p,patch);mbState.profileMediaUrls=mbState.profileMediaUrls||{};
    if(patch.logo_path)mbState.profileMediaUrls.logo=await mbSigned(patch.logo_path);
    if(patch.cover_path)mbState.profileMediaUrls.cover=await mbSigned(patch.cover_path);
    if(oldPaths.length)await c.storage.from("business-media").remove(oldPaths);
    if(feedback)feedback.textContent="Votre vitrine a été mise à jour.";
    if(window.draw)window.draw(true);return false;
  };
  window.malBusinessOpenConversationList=async function(){mbState.selectedConversation=null;mbState.messages=[];await window.malBusinessRefresh();if(window.draw)window.draw(true)};


  var mbDirectoryState={items:[],followed:{},query:"",type:"all",key:"",loading:false,error:"",timer:null,directoryUid:null,clientUid:null,clientConversations:[],clientProfiles:{},clientMessages:[],clientSelected:null,inboxLoaded:false,inboxLoading:false,selectedBusiness:null,publicPosts:[],publicStories:[],publicCatalog:[],publicCatalogMedia:{},publicReactions:{},publicComments:{},publicCommentItems:{},publicMedia:{},publicStoryMedia:{},selectedStory:null,publicLoading:false};
  function mbDirectoryKey(){return (window.me&&window.me.id||"guest")+"|"+mbDirectoryState.type+"|"+mbDirectoryState.query.trim().toLowerCase()}
  window.malBusinessEnsureDirectory=function(){
    if(mbDirectoryState.loading)return;
    if(mbDirectoryState.key!==mbDirectoryKey()||!mbDirectoryState.key)window.malBusinessLoadDirectory(true).then(function(){if(window.draw&&window.me&&window.tab==="search"&&window.malSearchMode==="business")window.draw(true)});
  };
  window.malBusinessLoadDirectory=async function(force){
    var c=mbClient(),uid=window.me&&window.me.id;if(!c)return;
    var key=mbDirectoryKey();if(mbDirectoryState.loading)return;mbDirectoryState.directoryUid=uid;
    if(!force&&mbDirectoryState.key===key)return;
    mbDirectoryState.loading=true;mbDirectoryState.error="";
    try{
      var q=c.from("business_profiles").select("business_id,display_name,category,description,logo_path,cover_path,city,commune,public_phone,public_email,website_url,business_accounts!inner(business_type,verification_status,subscription_ends_at,account_status,subscription_status)")
        .eq("business_accounts.account_status","active").eq("business_accounts.subscription_status","active").gt("business_accounts.subscription_ends_at",new Date().toISOString()).order("display_name").limit(60);
      if(mbDirectoryState.type!=="all")q=q.eq("business_accounts.business_type",mbDirectoryState.type);
      var term=mbDirectoryState.query.trim().replace(/[^\p{L}\p{N}\s-]/gu,"").slice(0,60);
      if(term)q=q.or("display_name.ilike.%"+term+"%,category.ilike.%"+term+"%,description.ilike.%"+term+"%,city.ilike.%"+term+"%");
      var r=await q;if(r.error)throw r.error;
      mbDirectoryState.items=r.data||[];
      if(term){var found=await c.from("business_catalog_items").select("business_id").or("name.ilike.%"+term+"%,description.ilike.%"+term+"%").limit(100);if(!found.error){var extraIds=[...new Set((found.data||[]).map(function(x){return x.business_id}))].filter(function(id){return !mbDirectoryState.items.some(function(x){return x.business_id===id})});if(extraIds.length){var extra=await c.from("business_profiles").select("business_id,display_name,category,description,logo_path,cover_path,city,commune,public_phone,public_email,website_url,business_accounts!inner(business_type,verification_status,subscription_ends_at,account_status,subscription_status)").in("business_id",extraIds).eq("business_accounts.account_status","active").eq("business_accounts.subscription_status","active").gt("business_accounts.subscription_ends_at",new Date().toISOString()).limit(60);if(!extra.error)mbDirectoryState.items=mbDirectoryState.items.concat(extra.data||[])}}}
      mbDirectoryState.key=key;mbDirectoryState.followed={};
      if(uid&&mbDirectoryState.items.length){
        var ids=mbDirectoryState.items.map(function(x){return x.business_id});
        var f=await c.from("business_follows").select("business_id").eq("follower_id",uid).in("business_id",ids);
        if(!f.error)(f.data||[]).forEach(function(x){mbDirectoryState.followed[x.business_id]=true});
      }
      await Promise.all(mbDirectoryState.items.map(async function(x){x._image=await mbSigned(x.cover_path||x.logo_path)}));
    }catch(e){mbDirectoryState.error=e.message||"Le répertoire est momentanément indisponible"}
    finally{mbDirectoryState.loading=false}
  };
  window.malBusinessDirectorySearch=function(value){
    mbDirectoryState.query=String(value||"");
    if(mbDirectoryState.timer)clearTimeout(mbDirectoryState.timer);
    mbDirectoryState.timer=setTimeout(function(){window.malBusinessLoadDirectory(true).then(function(){if(window.draw&&window.me&&window.tab==="search"&&window.malSearchMode==="business")window.draw(true)})},320);
  };
  window.malBusinessDirectoryType=function(value){
    mbDirectoryState.type=value||"all";
    window.malBusinessLoadDirectory(true).then(function(){if(window.draw)window.draw(true)});
  };
  function mbDirectoryBadge(type){
    var map={merchant:["Commerçant","merchant"],company:["Entreprise","company"],service_provider:["Prestataire","service"]},x=map[type]||["Professionnel","merchant"];
    return '<span class="mb-category-badge mb-badge-'+x[1]+'">'+x[0]+'</span>';
  }
  function mbRenderDirectory(){
    var cards=mbDirectoryState.items.map(function(x){
      var account=Array.isArray(x.business_accounts)?x.business_accounts[0]:x.business_accounts||{},image=x._image|| (account.business_type==="service_provider"?photos.service:account.business_type==="company"?photos.workspace:photos.shop);
      return '<article class="mb-directory-card"><img src="'+mbEsc(image)+'" alt="Vitrine de '+mbEsc(x.display_name)+'" loading="lazy"><div class="mb-directory-info"><div class="mb-directory-tags">'+mbDirectoryBadge(account.business_type)+(account.verification_status==="verified"?'<span class="mb-verified-seal">✓ Vérifié</span>':'')+'</div><h3>'+mbEsc(x.display_name)+'</h3><b>'+mbEsc(x.category)+'</b><p>'+mbEsc(x.description||"Découvrez les produits et services de cette activité.")+'</p><small>'+mbEsc(x.city||"")+(x.commune?" · "+mbEsc(x.commune):"")+'</small><div class="mb-directory-actions"><button type="button" class="'+(mbDirectoryState.followed[x.business_id]?"following":"")+'" onclick="malBusinessToggleFollow(\''+x.business_id+'\')">'+(mbDirectoryState.followed[x.business_id]?"✓ Suivi":"＋ Suivre")+'</button><button type="button" onclick="malBusinessOpenPublicProfile(\''+x.business_id+'\')">Voir la vitrine</button><button type="button" class="primary" onclick="malBusinessStartConversation(\''+x.business_id+'\')">Contacter</button></div></div></article>';
    }).join("");
    return '<section class="mb-directory"><div class="mb-directory-heading"><div><span class="mb-kicker">MALACHITE · PROFESSIONNELS</span><h2>Découvrir les professionnels</h2><p>Commerces, entreprises et prestataires près de chez vous.</p></div><button type="button" onclick="malSetSearchMode(\'business-inbox\')">Messages pro</button></div><div class="mb-directory-filters"><input type="search" value="'+mbEsc(mbDirectoryState.query)+'" placeholder="Nom, produit, service, catégorie…" oninput="malBusinessDirectorySearch(this.value)"><select onchange="malBusinessDirectoryType(this.value)"><option value="all" '+(mbDirectoryState.type==="all"?"selected":"")+'>Toutes les activités</option><option value="merchant" '+(mbDirectoryState.type==="merchant"?"selected":"")+'>Commerçants</option><option value="company" '+(mbDirectoryState.type==="company"?"selected":"")+'>Entreprises</option><option value="service_provider" '+(mbDirectoryState.type==="service_provider"?"selected":"")+'>Prestataires</option></select></div>'+(mbDirectoryState.loading?'<div class="mb-directory-empty">Recherche des professionnels…</div>':mbDirectoryState.error?'<div class="mb-directory-empty">'+mbEsc(mbDirectoryState.error)+' <button type="button" onclick="malBusinessLoadDirectory(true)">Réessayer</button></div>':cards?'<div class="mb-directory-grid">'+cards+'</div>':'<div class="mb-directory-empty"><b>Aucun professionnel trouvé pour le moment.</b><p>Essayez une autre catégorie ou un autre mot-clé.</p></div>')+'</section>';
  }
  window.malBusinessEnsureClientInbox=function(){
    var uid=window.me&&window.me.id;if(mbDirectoryState.clientUid!==uid){mbDirectoryState.clientUid=uid;mbDirectoryState.clientConversations=[];mbDirectoryState.clientProfiles={};mbDirectoryState.clientMessages=[];mbDirectoryState.clientSelected=null;mbDirectoryState.inboxLoaded=false}
    if(!mbDirectoryState.inboxLoaded&&!mbDirectoryState.inboxLoading)window.malBusinessLoadClientInbox().then(function(){if(window.draw&&window.me&&window.tab==="search"&&window.malSearchMode==="business-inbox")window.draw(true)});
  };
  window.malBusinessLoadClientInbox=async function(){
    var c=mbClient(),uid=window.me&&window.me.id;if(!c||!uid)return;
    if(mbDirectoryState.clientUid!==uid){mbDirectoryState.clientUid=uid;mbDirectoryState.clientConversations=[];mbDirectoryState.clientProfiles={};mbDirectoryState.clientMessages=[];mbDirectoryState.clientSelected=null;mbDirectoryState.inboxLoaded=false}
    if(mbDirectoryState.inboxLoading)return;
    mbDirectoryState.inboxLoading=true;
    try{
      var r=await c.from("business_conversations").select("id,business_id,customer_id,created_at,updated_at").eq("customer_id",uid).order("updated_at",{ascending:false}).limit(60);
      if(r.error)throw r.error;
      mbDirectoryState.clientConversations=r.data||[];mbDirectoryState.clientProfiles={};
      var ids=mbDirectoryState.clientConversations.map(function(x){return x.business_id});
      if(ids.length){var p=await c.from("business_profiles").select("business_id,display_name,category").in("business_id",ids);if(!p.error)(p.data||[]).forEach(function(x){mbDirectoryState.clientProfiles[x.business_id]=x})}
      mbDirectoryState.inboxLoaded=true;
    }catch(e){mbDirectoryState.error=e.message||"Impossible de charger les messages professionnels"}
    finally{mbDirectoryState.inboxLoading=false}
  };
  window.malBusinessStartConversation=async function(businessId){
    var c=mbClient(),uid=window.me&&window.me.id;if(!c||!uid)return;
    var r=await c.from("business_conversations").insert({business_id:businessId,customer_id:uid}).select("id").single();
    var id=r.data&&r.data.id;
    if(r.error){
      if(r.error.code==="23505"){
        var existing=await c.from("business_conversations").select("id").eq("business_id",businessId).eq("customer_id",uid).maybeSingle();
        if(existing.error||!existing.data)return alert("Conversation indisponible : "+r.error.message);
        id=existing.data.id;
      }else return alert("Impossible de contacter ce professionnel : "+r.error.message);
    }
    mbDirectoryState.clientSelected=id;mbDirectoryState.selectedBusiness=null;await window.malBusinessLoadClientInbox();await window.malBusinessOpenClientConversation(id);if(window.malSetSearchMode)window.malSetSearchMode("business-inbox");
  };
  window.malBusinessOpenClientConversation=async function(id){
    mbDirectoryState.clientSelected=id;mbDirectoryState.clientMessages=[];
    if(id){var r=await mbClient().from("business_messages").select("id,conversation_id,sender_id,body,created_at").eq("conversation_id",id).order("created_at",{ascending:true}).limit(150);if(r.error)mbDirectoryState.error=r.error.message;else mbDirectoryState.clientMessages=r.data||[]}
    if(window.draw)window.draw(true);
  };
  window.malBusinessClientSendMessage=async function(){
    var input=document.getElementById("mbClientMessageBody"),body=input?input.value.trim():"",id=mbDirectoryState.clientSelected;if(!body||!id)return;
    var r=await mbClient().from("business_messages").insert({conversation_id:id,sender_id:window.me.id,body:body});
    if(r.error)return alert("Message non envoyé : "+r.error.message);
    await mbClient().from("business_conversations").update({updated_at:new Date().toISOString()}).eq("id",id);
    await window.malBusinessOpenClientConversation(id);
  };
  window.malBusinessToggleFollow=async function(businessId){
    var c=mbClient(),uid=window.me&&window.me.id;if(!c||!uid){alert("Connectez-vous pour suivre un professionnel.");return}
    var exists=!!mbDirectoryState.followed[businessId];
    var r=exists?await c.from("business_follows").delete().eq("business_id",businessId).eq("follower_id",uid):await c.from("business_follows").insert({business_id:businessId,follower_id:uid});
    if(r.error)return alert("Action impossible : "+r.error.message);
    await window.malBusinessLoadDirectory(true);if(window.draw)window.draw(true);
  };
  function mbRenderClientInbox(){
    var selected=mbDirectoryState.clientSelected;
    if(selected){
      var conv=mbDirectoryState.clientConversations.find(function(x){return x.id===selected}),profile=conv&&mbDirectoryState.clientProfiles[conv.business_id];
      return '<section class="mb-directory"><button type="button" class="mb-back-inbox" onclick="malBusinessOpenClientConversation(null)">← Toutes mes conversations</button><div class="mb-panel-heading"><div><span class="mb-kicker">MESSAGES PROFESSIONNELS</span><h2>'+mbEsc(profile&&profile.display_name||"Professionnel")+'</h2><p>Conversation dédiée à votre demande professionnelle.</p></div></div><div class="mb-thread">'+(mbDirectoryState.clientMessages.length?mbDirectoryState.clientMessages.map(function(m){var own=window.me&&m.sender_id===window.me.id;return '<div class="mb-thread-message '+(own?'own':'')+'"><p>'+mbEsc(m.body)+'</p><small>'+new Date(m.created_at).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})+'</small></div>'}).join(""):'<div class="mb-empty"><b>Votre conversation commence ici.</b><p>Posez votre question au professionnel.</p></div>')+'</div><div class="mb-thread-compose"><input id="mbClientMessageBody" maxlength="3000" placeholder="Écrire un message…"><button type="button" onclick="malBusinessClientSendMessage()">Envoyer</button></div></section>';
    }
    var rows=mbDirectoryState.clientConversations.map(function(x){var p=mbDirectoryState.clientProfiles[x.business_id]||{};return '<button type="button" class="mb-conversation-row" onclick="malBusinessOpenClientConversation(\''+x.id+'\')"><span class="mb-conversation-avatar">●</span><span><b>'+mbEsc(p.display_name||"Professionnel")+'</b><small>'+mbEsc(p.category||"Conversation professionnelle")+'</small></span><span>→</span></button>'}).join("");
    return '<section class="mb-directory"><div class="mb-directory-heading"><div><span class="mb-kicker">VOS ÉCHANGES</span><h2>Messages professionnels</h2><p>Vos demandes aux entreprises restent séparées des conversations personnelles.</p></div><button type="button" onclick="malSetSearchMode(\'business\')">Découvrir</button></div><div class="mb-conversation-list">'+(mbDirectoryState.inboxLoading?"Chargement…":rows||'<div class="mb-empty"><b>Aucune conversation pour le moment.</b><p>Découvrez un professionnel et contactez-le directement.</p></div>')+'</div></section>';
  }
  window.malBusinessDiscoveryView=function(){
    if(window.malSearchMode==="business-inbox")return mbRenderClientInbox();
    if(mbDirectoryState.selectedBusiness)return mbRenderPublicBusinessProfile()+(mbDirectoryState.selectedStory?mbRenderPublicStoryViewer():"");
    return mbRenderDirectory();
  };


  window.malBusinessOpenPublicProfile=async function(id){
    var c=mbClient();if(!c)return;
    mbDirectoryState.selectedBusiness=id;mbDirectoryState.selectedStory=null;mbDirectoryState.publicLoading=true;
    if(window.draw)window.draw(true);
    try{
      var profile=mbDirectoryState.items.find(function(x){return x.business_id===id});
      if(!profile){var pr=await c.from("business_profiles").select("business_id,display_name,category,description,logo_path,cover_path,city,commune,public_phone,public_email,website_url,business_accounts!inner(business_type,verification_status,account_status,subscription_status,subscription_ends_at)").eq("business_id",id).maybeSingle();if(pr.error)throw pr.error;profile=pr.data}
      mbDirectoryState.selectedProfile=profile;profile._image=profile._image||await mbSigned(profile.cover_path||profile.logo_path);profile._logo=profile.logo_path?await mbSigned(profile.logo_path):"";
      var results=await Promise.all([
        c.from("business_posts").select("id,business_id,body,media_type,media_path,published_at,created_at").eq("business_id",id).eq("status","published").order("published_at",{ascending:false}).limit(30),
        c.from("business_stories").select("id,business_id,media_type,media_path,caption,created_at,expires_at").eq("business_id",id).gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(20),
        c.from("business_catalog_items").select("id,business_id,item_type,name,description,price_amount,currency,price_label,image_path,is_available,created_at").eq("business_id",id).eq("is_available",true).order("created_at",{ascending:false}).limit(100)
      ]);
      if(results[0].error)throw results[0].error;
      mbDirectoryState.publicPosts=results[0].data||[];mbDirectoryState.publicStories=results[1].error?[]:(results[1].data||[]);mbDirectoryState.publicCatalog=results[2].error?[]:(results[2].data||[]);
      var ids=mbDirectoryState.publicPosts.map(function(x){return x.id});
      mbDirectoryState.publicReactions={};mbDirectoryState.publicComments={};mbDirectoryState.publicCommentItems={};mbDirectoryState.publicMedia={};mbDirectoryState.publicStoryMedia={};mbDirectoryState.publicCatalogMedia={};
      if(ids.length){
        var reactionSelect=window.me&&window.me.id?"post_id,user_id,reaction":"post_id,reaction";
        var extras=await Promise.all([
          c.from("business_post_reactions").select(reactionSelect).in("post_id",ids),
          c.from("business_post_comments").select("id,post_id,body,created_at").in("post_id",ids)
        ]);
        (extras[0].data||[]).forEach(function(x){if(!mbDirectoryState.publicReactions[x.post_id])mbDirectoryState.publicReactions[x.post_id]=[];mbDirectoryState.publicReactions[x.post_id].push(x)});
        (extras[1].data||[]).forEach(function(x){mbDirectoryState.publicComments[x.post_id]=(mbDirectoryState.publicComments[x.post_id]||0)+1;if(!mbDirectoryState.publicCommentItems[x.post_id])mbDirectoryState.publicCommentItems[x.post_id]=[];mbDirectoryState.publicCommentItems[x.post_id].push(x)});
      }
      await Promise.all(mbDirectoryState.publicPosts.filter(function(x){return x.media_path}).map(async function(x){mbDirectoryState.publicMedia[x.id]=await mbSigned(x.media_path)}));
      await Promise.all(mbDirectoryState.publicStories.map(async function(x){mbDirectoryState.publicStoryMedia[x.id]=await mbSigned(x.media_path)}));
      await Promise.all(mbDirectoryState.publicCatalog.filter(function(x){return x.image_path}).map(async function(x){mbDirectoryState.publicCatalogMedia[x.id]=await mbSigned(x.image_path)}));
    }catch(e){mbDirectoryState.error=e.message||"Vitrine indisponible"}
    finally{mbDirectoryState.publicLoading=false;if(window.draw)window.draw(true)}
  };
  window.malBusinessBackToDirectory=function(){mbDirectoryState.selectedBusiness=null;mbDirectoryState.selectedStory=null;mbDirectoryState.error="";if(window.draw)window.draw(true)};
  window.malBusinessPublicReact=async function(postId){
    var uid=window.me&&window.me.id,c=mbClient();if(!uid||!c){alert("Connectez-vous pour aimer cette publication.");return}
    var rows=mbDirectoryState.publicReactions[postId]||[],mine=rows.find(function(x){return x.user_id===uid});
    var r=mine?await c.from("business_post_reactions").delete().eq("post_id",postId).eq("user_id",uid):await c.from("business_post_reactions").insert({post_id:postId,user_id:uid,reaction:"like"});
    if(r.error)return alert("Réaction impossible : "+r.error.message);
    await window.malBusinessOpenPublicProfile(mbDirectoryState.selectedBusiness);
  };
  window.malBusinessPublicComment=async function(postId){
    if(!window.me||!window.me.id){alert("Connectez-vous pour commenter.");return}
    var body=prompt("Votre commentaire :");if(body===null)return;body=body.trim();if(!body||body.length>1200)return alert("Le commentaire doit contenir entre 1 et 1 200 caractères.");
    var r=await mbClient().from("business_post_comments").insert({post_id:postId,author_id:window.me.id,body:body});
    if(r.error)return alert("Commentaire impossible : "+r.error.message);
    await window.malBusinessOpenPublicProfile(mbDirectoryState.selectedBusiness);
  };
  window.malBusinessOpenPublicStory=async function(id){
    var story=mbDirectoryState.publicStories.find(function(x){return x.id===id});if(!story)return;
    mbDirectoryState.selectedStory=id;
    if(window.me&&window.me.id){try{var r=await mbClient().from("business_story_views").insert({story_id:id,viewer_id:window.me.id});if(r.error&&r.error.code!=="23505")console.warn("Story view not recorded",r.error)}catch(e){}}
    if(window.draw)window.draw(true);
  };
  window.malBusinessClosePublicStory=function(){mbDirectoryState.selectedStory=null;if(window.draw)window.draw(true)};
  window.malBusinessReactPublicStory=async function(id){
    if(!window.me||!window.me.id){alert("Connectez-vous pour aimer cette Story.");return}
    var existing=await mbClient().from("business_story_reactions").select("story_id").eq("story_id",id).eq("user_id",window.me.id).maybeSingle();
    var r=existing.data?await mbClient().from("business_story_reactions").delete().eq("story_id",id).eq("user_id",window.me.id):await mbClient().from("business_story_reactions").insert({story_id:id,user_id:window.me.id,reaction:"love"});
    if(r.error)return alert("Réaction non enregistrée : "+r.error.message);
    if(window.draw)window.draw(true);
  };
  function mbRenderPublicBusinessProfile(){
    var p=mbDirectoryState.selectedProfile,a=p&&(Array.isArray(p.business_accounts)?p.business_accounts[0]:p.business_accounts)||{};
    if(!p)return '<div class="mb-directory-empty">Chargement de la vitrine…</div>';
    if(mbDirectoryState.publicLoading)return '<div class="mb-directory-empty">Ouverture de la vitrine…</div>';
    var cover=mbDirectoryState.publicMedia.cover||p._image||photos.shop;
    var stories=mbDirectoryState.publicStories.map(function(x){var u=mbDirectoryState.publicStoryMedia[x.id]||photos.service;return '<button type="button" class="mb-public-story" onclick="malBusinessOpenPublicStory(\''+x.id+'\')"><img src="'+mbEsc(u)+'" alt="Story de '+mbEsc(p.display_name)+'"><span>'+mbEsc(x.caption||"Story")+'</span></button>'}).join("");
    var catalog=mbDirectoryState.publicCatalog.map(function(x){var u=mbDirectoryState.publicCatalogMedia[x.id]||"",price=x.price_amount===null?"Sur devis":new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2}).format(Number(x.price_amount))+" "+x.currency;return '<article class="mb-public-catalog-card">'+(u?'<img src="'+mbEsc(u)+'" alt="'+mbEsc(x.name)+'" loading="lazy">':'<div class="mb-public-catalog-placeholder">✦</div>')+'<div><span>'+(x.item_type==="service"?"Service":"Produit")+'</span><h3>'+mbEsc(x.name)+'</h3><p>'+mbEsc(x.description||"")+"</p><b>"+mbEsc(x.price_label?x.price_label+" ":"")+mbEsc(price)+"</b><button type=\"button\" onclick=\"malBusinessStartConversation(\''+p.business_id+'\')\">Demander des informations</button></div></article>"}).join("");
    var posts=mbDirectoryState.publicPosts.map(function(x){
      var rows=mbDirectoryState.publicReactions[x.id]||[],mine=window.me&&rows.find(function(y){return y.user_id===window.me.id}),u=mbDirectoryState.publicMedia[x.id]||"",comments=(mbDirectoryState.publicCommentItems[x.id]||[]).slice(-3).map(function(c){return '<div class="mb-public-comment"><p>'+mbEsc(c.body)+'</p><small>'+new Date(c.created_at).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"})+'</small></div>'}).join("");
      var media=u?(x.media_type==="video"?'<video controls playsinline preload="metadata" src="'+mbEsc(u)+'"></video>':'<img loading="lazy" src="'+mbEsc(u)+'" alt="Publication de '+mbEsc(p.display_name)+'">'):"";
      return '<article class="mb-post-card"><div class="mb-post-head"><span class="mb-post-mark">'+mbEsc((p.display_name||"M")[0])+'</span><div><b>'+mbEsc(p.display_name)+'</b><small>'+new Date(x.published_at||x.created_at).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"})+'</small></div></div>'+(x.body?'<p class="mb-post-body">'+mbEsc(x.body)+'</p>':"")+(media?'<div class="mb-post-media">'+media+'</div>':"")+'<div class="mb-post-actions"><button type="button" class="'+(mine?'liked':'')+'" onclick="malBusinessPublicReact(\''+x.id+'\')">♡ '+rows.length+' J’aime</button><button type="button" onclick="malBusinessPublicComment(\''+x.id+'\')">Commenter · '+(mbDirectoryState.publicComments[x.id]||0)+'</button><button type="button" onclick="malBusinessSharePost(\''+x.id+'\')">Partager</button></div></article>';
    }).join("");
    return '<section class="mb-public-profile"><button type="button" class="mb-back-inbox" onclick="malBusinessBackToDirectory()">← Retour aux professionnels</button><div class="mb-public-cover"><img src="'+mbEsc(cover)+'" alt="Vitrine de '+mbEsc(p.display_name)+'"></div><div class="mb-public-profile-head"><div>'+(p._logo?'<img class="mb-public-logo" src="'+mbEsc(p._logo)+'" alt="Logo de '+mbEsc(p.display_name)+'">':'')+'<div class="mb-directory-tags">'+mbDirectoryBadge(a.business_type)+(a.verification_status==="verified"?'<span class="mb-verified-seal">✓ Vérifié</span>':'')+'</div><h2>'+mbEsc(p.display_name)+'</h2><b>'+mbEsc(p.category)+'</b><p>'+mbEsc(p.description||"")+'</p><small>'+mbEsc(p.city||"")+(p.commune?" · "+mbEsc(p.commune):"")+'</small></div><div class="mb-public-profile-actions"><button type="button" onclick="malBusinessToggleFollow(\''+p.business_id+'\')">'+(mbDirectoryState.followed[p.business_id]?"✓ Suivi":"＋ Suivre")+'</button><button type="button" class="primary" onclick="malBusinessStartConversation(\''+p.business_id+'\')">Contacter</button></div></div>'+(stories?'<section class="mb-public-stories"><span class="mb-kicker">STORIES · 24 H</span><div>'+stories+'</div></section>':'')+(catalog?'<section class="mb-public-catalog"><div class="mb-panel-heading"><div><span class="mb-kicker">PRODUITS & SERVICES</span><h2>Catalogue</h2></div></div><div class="mb-public-catalog-grid">'+catalog+'</div></section>':'')+'<section class="mb-public-posts"><div class="mb-panel-heading"><div><span class="mb-kicker">ACTUALITÉS</span><h2>Publications</h2></div></div>'+(posts||'<div class="mb-empty"><b>Pas encore de publication.</b><p>Revenez bientôt découvrir les actualités de cette activité.</p></div>')+'</section></section>';
  }
  function mbRenderPublicStoryViewer(){
    var story=mbDirectoryState.publicStories.find(function(x){return x.id===mbDirectoryState.selectedStory});if(!story)return "";
    var p=mbDirectoryState.selectedProfile||{},u=mbDirectoryState.publicStoryMedia[story.id]||"",media=u?(story.media_type==="video"?'<video autoplay controls playsinline src="'+mbEsc(u)+'"></video>':'<img src="'+mbEsc(u)+'" alt="Story professionnelle">'):"";
    return '<div class="mb-public-story-viewer" role="dialog" aria-modal="true"><button type="button" class="mb-public-story-close" onclick="malBusinessClosePublicStory()">×</button><div class="mb-public-story-brand"><b>'+mbEsc(p.display_name||"Professionnel")+'</b><small>Story · '+new Date(story.created_at).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})+'</small></div><div class="mb-public-story-media">'+media+'</div><div class="mb-public-story-bottom"><span>'+mbEsc(story.caption||"")+'</span><button type="button" onclick="malBusinessReactPublicStory(\''+story.id+'\')">♡ J’aime</button></div></div>';
  }


  window.malBusinessBackUsed=false;
  window.malBusinessBackOnce=function(){
    if(window.malBusinessBackUsed)return;
    window.malBusinessBackUsed=true;
    var sameSite=false;
    try{sameSite=!!(document.referrer&&new URL(document.referrer).origin===window.location.origin)}catch(e){}
    if(sameSite&&window.history&&window.history.length>1){window.history.back();return;}
    window.mode="landing";if(window.draw)window.draw(true);
  };
  window.malContinuePersonalSignup=function(){window.malSignupChoiceResolved=true;window.mode="up";if(window.draw)window.draw(true)};
  window.malBusinessSignupChoice=function(){
  var couplePhoto="https://images.pexels.com/photos/32103487/pexels-photo-32103487/free-photo-of-happy-african-couple-enjoying-time-together-outdoors.jpeg?auto=compress&cs=tinysrgb&w=900";
  var professionalPhoto="https://images.pexels.com/photos/3869649/pexels-photo-3869649.jpeg?auto=compress&cs=tinysrgb&w=900";
    return '<main class="mb-page mb-choice-page"><nav class="mb-top"><button type="button" class="mb-back" onclick="malBusinessBackOnce()" aria-label="Revenir à l’écran précédent">←</button><span class="mb-brand-mark">M</span><b>Malachite</b><span class="mb-top-spacer"></span><span class="mb-secure">'+icon("shield")+' Inscription sécurisée</span></nav><section class="mb-choice-intro"><span class="mb-kicker">BIENVENUE SUR MALACHITE</span><h1>Deux espaces, deux univers.</h1><p>Choisis celui qui correspond à ta présence sur Malachite. Tes espaces personnel et professionnel restent séparés.</p></section><section class="mb-choice-grid"><article class="mb-choice-card mb-choice-personal"><div class="mb-choice-visual"><img src="'+couplePhoto+'" alt="Couple africain partageant un moment tendre" loading="eager" decoding="async" fetchpriority="high"><span class="mb-choice-photo-label">RENCONTRES · COMPLICITÉ · PARTAGE</span></div><div class="mb-choice-content"><span class="mb-kicker">AMOUR · AMITIÉ · RENCONTRES</span><h2>Crée ton compte de rencontre</h2><p>Rencontre de nouvelles personnes, trouve une belle complicité, fais-toi des amis et laisse place aux histoires sincères.</p><ul><li>Rencontres et affinités</li><li>Amour, amitié et échanges</li><li>Messages, appels et moments à partager</li></ul><button type="button" onclick="malContinuePersonalSignup()">Créer mon compte de rencontre →</button></div></article><article class="mb-choice-card mb-choice-professional"><div class="mb-choice-visual"><img src="'+professionalPhoto+'" alt="Équipe de professionnelles africaines en réunion de travail" loading="eager" decoding="async" fetchpriority="high"><span class="mb-choice-photo-label">ENTREPRISES · COMMERCES · SERVICES</span></div><div class="mb-choice-content"><span class="mb-kicker">ENTREPRISE · COMMERCE · SERVICES</span><h2>Crée ton compte professionnel</h2><p>Donne de la visibilité à ton entreprise, présente tes produits ou services et trouve de nouveaux clients.</p><ul><li>Vitrine et catalogue de produits</li><li>Publications, photos et vidéos</li><li>Demandes clients et messagerie business</li></ul><div class="mb-choice-price"><b>À partir de $3</b><small> / 30 jours · sans Premium personnel</small></div><button type="button" onclick="malBusinessBeginSignup()">Créer mon compte professionnel →</button><button type="button" style="background:#fff;color:#174d3d;border-color:#cbd9cf;margin-top:8px" onclick="mode=\'business\';draw()">Découvrir l’espace Business</button></div></article></section><p class="mb-choice-foot">Les deux espaces ont leurs propres fonctionnalités. Tu pourras découvrir les conditions professionnelles avant toute souscription.</p><div class="mb-choice-bottom-actions" role="group" aria-label="Navigation"><button type="button" class="mb-choice-return" onclick="mode=\'landing\';draw(true)"><span aria-hidden="true">⌂</span> Retour sur Malachite</button><button type="button" class="mb-choice-back" onclick="malBusinessBackOnce()"><span aria-hidden="true">←</span><span>Retour en arrière <small>(une seule fois)</small></span></button></div></main>';
  };

})();
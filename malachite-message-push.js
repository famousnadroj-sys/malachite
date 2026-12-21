(function () {
  'use strict';
  function currentUserId() { return window.me && window.me.id || null; }
  function sameUser(id) { return !!id && currentUserId() === id; }
  function bounded(promise, timeoutMs, label) {
    var timer;
    return Promise.race([
      Promise.resolve(promise),
      new Promise(function (_, reject) {
        timer = window.setTimeout(function () { reject(new Error((label || 'La requête') + ' a expiré.')); }, timeoutMs || 10000);
      })
    ]).finally(function () { if (timer) window.clearTimeout(timer); });
  }
  function decodeVapid(value) {
    var padding = '='.repeat((4 - value.length % 4) % 4);
    var raw = atob((value + padding).replace(/-/g, '+').replace(/_/g, '/'));
    var bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }
  var syncPromises = Object.create(null);
  window.malSyncMessagePushForCurrentUser = async function () {
    var userId = currentUserId();
    if (!userId || !window.sb || !window.Notification || Notification.permission !== 'granted') return false;
    if (syncPromises[userId]) return syncPromises[userId];
    syncPromises[userId] = (async function () {
      try {
        var result = await bounded(window.sb.rpc('get_my_app_settings'), 10000, 'Lecture des réglages push');
        if (!sameUser(userId) || result.error || !result.data || result.data.message_push_enabled !== true) return false;
        return await window.malEnableMessagePush(true);
      } catch (error) {
        if (sameUser(userId)) console.warn('Synchronisation silencieuse des notifications push différée', error);
        return false;
      }
    })();
    try { return await syncPromises[userId]; }
    finally { delete syncPromises[userId]; }
  };
  window.malEnableMessagePush = async function (silent) {
    var userId = currentUserId();
    if (!userId || !window.sb || !window.sb.functions) {
      if (!silent) alert('Connecte-toi à Malachite avant d’activer les notifications.');
      return false;
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      if (!silent) alert('Ce navigateur ne prend pas en charge les notifications push. Sur Android, essaie Chrome ; sur iPhone, installe Malachite sur l’écran d’accueil et autorise les notifications.');
      return false;
    }
    try {
      var permission = Notification.permission;
      if (permission !== 'granted') permission = await bounded(Notification.requestPermission(), 12000, 'Autorisation des notifications');
      if (!sameUser(userId)) return false;
      if (permission !== 'granted') {
        if (!silent) alert('Autorise les notifications Malachite dans les paramètres de ton navigateur.');
        return false;
      }
      var registration = await bounded(navigator.serviceWorker.register('./sw.js'), 12000, 'Enregistrement du Service Worker');
      if (!sameUser(userId)) return false;
      await bounded(navigator.serviceWorker.ready, 12000, 'Initialisation du Service Worker');
      if (!sameUser(userId)) return false;
      var keyResult = await bounded(window.sb.functions.invoke('malachite-message-push', { body: { action: 'public-key' } }), 10000, 'Lecture de la clé push');
      if (!sameUser(userId)) return false;
      if (keyResult.error || !keyResult.data || !keyResult.data.publicKey) throw new Error('Clé de notification indisponible.');
      var subscription = await bounded(registration.pushManager.getSubscription(), 8000, 'Lecture de l’abonnement push');
      if (!sameUser(userId)) return false;
      if (!subscription) subscription = await bounded(registration.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: decodeVapid(keyResult.data.publicKey)
      }), 15000, 'Activation des notifications push');
      if (!sameUser(userId)) return false;
      var saved = await bounded(window.sb.functions.invoke('malachite-message-push', {
        body: { action: 'subscribe', subscription: subscription.toJSON(), device_label: (navigator.userAgent || 'Appareil').slice(0, 80) }
      }), 12000, 'Enregistrement de cet appareil');
      if (!sameUser(userId)) return false;
      if (saved.error || !saved.data || !saved.data.ok) throw new Error((saved.data && saved.data.error) || 'Enregistrement de l’appareil impossible.');
      window.__malMessagePushReadyUserId = userId;
      return true;
    } catch (error) {
      if (!sameUser(userId)) return false;
      if (window.__malMessagePushReadyUserId === userId) window.__malMessagePushReadyUserId = null;
      console.error('Activation des notifications de messages Malachite', error);
      if (!silent) alert('Activation impossible : ' + (error && error.message ? error.message : 'erreur temporaire') + '. Réessaie après avoir vérifié les autorisations.');
      return false;
    }
  };
})();
/* Malachite member experience: compact offers, durable notification inbox and mobile chat viewport. */
(function () {
  'use strict';
  if (window.__malachiteMemberExperienceV1) return;

  // Storage can throw in private browsing, embedded webviews, or restricted Android contexts.
  var safeLocalStorage = {
    getItem: function (key) { try { return window.localStorage.getItem(key); } catch (_) { return null; } },
    setItem: function (key, value) { try { window.localStorage.setItem(key, value); return true; } catch (_) { return false; } },
    removeItem: function (key) { try { window.localStorage.removeItem(key); return true; } catch (_) { return false; } }
  };
  window.__malachiteMemberExperienceV1 = true;

  var inbox = { rows: [], unread: 0, tab: 'notifications', filter: 'all', drawer: null, loading: false, error: null, loadedUserId: null, loadedAt: 0 };
  var offerPage = 1;
  var toastSeen = Object.create(null);
  var soundEnabled = safeLocalStorage.getItem('mal-notif-sound') !== 'off';
  var vibrationEnabled = safeLocalStorage.getItem('mal-notif-vibration') !== 'off';
  var messagePushEnabled = false;
  var messagePushOwnerId = null;
  var messagePushRevision = 0;
  var reducedEffects = safeLocalStorage.getItem('mal-reduced-effects') === 'on';
  var dataSaverEnabled = safeLocalStorage.getItem('mal-data-saver') === 'on';
  window.MAL_DATA_SAVER = dataSaverEnabled;
  var displaySettings = {
    text: Number(safeLocalStorage.getItem('mal-display-text')) || 95,
    photos: Number(safeLocalStorage.getItem('mal-display-photos')) || 75,
    density: Number(safeLocalStorage.getItem('mal-display-density')) || 90
  };
  var appSettingsSyncTimer = null;
  var appSettingsLoading = false;
  var appSettingsLoadingUserId = null;
  var appSettingsQueuedUserId = null;
  // Changes made while account preferences are loading must win over the remote snapshot.
  var appSettingsRevision = 0;
  function collectAppSettings() {
    return {
      text_scale: displaySettings.text, photo_scale: displaySettings.photos,
      density_scale: displaySettings.density,
      theme_index: Math.max(0, Math.min(9, Number(safeLocalStorage.getItem('cth')) || 0)),
      notif_sound: soundEnabled, notif_vibration: vibrationEnabled,
      message_push_enabled: messagePushEnabled,
      reduced_effects: reducedEffects, data_saver: dataSaverEnabled
    };
  }
  function setSettingsSyncStatus(message) {
    var node = document.getElementById('malSettingsSyncStatus');
    if (node) node.textContent = message;
  }
  window.malMessagePushEnabledForCurrentUser = function () {
    var user = currentUser();
    return !!(user && messagePushOwnerId === user.id && messagePushEnabled && window.__malMessagePushReadyUserId === user.id);
  };
  window.malMessagePushPromptHandledForCurrentUser = function () {
    var user = currentUser();
    return !!(user && safeLocalStorage.getItem('mal-message-push-prompt-handled:' + user.id) === '1');
  };
  window.malDismissMessagePushPromptFromChat = function (button) {
    var user = currentUser();
    if (!user) return false;
    safeLocalStorage.setItem('mal-message-push-prompt-handled:' + user.id, '1');
    var prompt = button && button.closest ? button.closest('.mal-chat-push-prompt') : document.querySelector('.mal-chat-push-prompt');
    if (prompt) prompt.remove();
    return true;
  };
  window.malActivateMessagePushFromChat = async function (button) {
    var user = currentUser();
    if (!user || typeof window.malEnableMessagePush !== 'function') return false;
    var status = document.getElementById('malChatPushPromptStatus');
    if (button) { button.disabled = true; button.textContent = 'Activation…'; }
    if (status) status.textContent = 'Autorisation du navigateur en cours…';
    var enabled = false;
    try { enabled = await window.malEnableMessagePush(false); }
    catch (error) { if (status) status.textContent = error && error.message ? error.message : 'Activation impossible.'; }
    if (!currentUser() || currentUser().id !== user.id) return false;
    messagePushOwnerId = user.id;
    messagePushEnabled = enabled === true;
    // Remember the member's choice on this device, including a browser refusal;
    // settings remain the place to retry or change the preference later.
    safeLocalStorage.setItem('mal-message-push-prompt-handled:' + user.id, '1');
    safeLocalStorage.setItem('mal-message-push:' + user.id, messagePushEnabled ? 'on' : 'off');
    if (messagePushEnabled) {
      persistAppSettings();
      var prompt = button && button.closest ? button.closest('.mal-chat-push-prompt') : document.querySelector('.mal-chat-push-prompt');
      if (prompt) prompt.remove();
    } else {
      if (status) status.textContent = 'Activation non terminée. Vérifie les autorisations du navigateur puis réessaie.';
      if (button) { button.textContent = 'Réessayer'; button.disabled = false; }
    }
    return messagePushEnabled;
  };
  function persistAppSettings() {
    var user = currentUser();
    appSettingsRevision++;
    if (!user || !window.sb) return;
    if (appSettingsLoading) {
      setSettingsSyncStatus('Modification conservée sur cet appareil…');
      return;
    }
    if (appSettingsSyncTimer) window.clearTimeout(appSettingsSyncTimer);
    var userId = user.id;
    setSettingsSyncStatus('Enregistrement des réglages…');
    appSettingsSyncTimer = window.setTimeout(async function () {
      appSettingsSyncTimer = null;
      // A delayed write must never land in the next account after a fast sign-out/sign-in.
      if (!currentUser() || currentUser().id !== userId) return;
      var snapshot = collectAppSettings();
      try {
        var result = await malBoundedRequest(window.sb.rpc('update_my_app_settings', { p_settings: snapshot }),10000,'Synchronisation des réglages');
        if (result && result.error) throw result.error;
        if (!currentUser() || currentUser().id !== userId) return;
        setSettingsSyncStatus('Réglages synchronisés avec ton compte.');
      } catch (error) {
        if (!currentUser() || currentUser().id !== userId) return;
        console.warn('Synchronisation des réglages Malachite', error);
        setSettingsSyncStatus('Réglages conservés sur cet appareil · synchronisation momentanément indisponible.');
      }
    }, 500);
  }
  async function loadRemoteAppSettings() {
    var user = currentUser();
    if (!user || !window.sb) return;
    if (appSettingsLoading) {
      if (appSettingsLoadingUserId !== user.id) appSettingsQueuedUserId = user.id;
      return;
    }
    appSettingsLoading = true;
    appSettingsLoadingUserId = user.id;
    var revisionAtStart = appSettingsRevision;
    var messagePushRevisionAtStart = messagePushRevision;
    setSettingsSyncStatus('Chargement des réglages du compte…');
    try {
      var result = await malBoundedRequest(window.sb.rpc('get_my_app_settings'),10000,'Chargement des réglages');
      if (result && result.error) throw result.error;
      if (!currentUser() || currentUser().id !== user.id) return;
      var settings = result && result.data && typeof result.data === 'object' ? result.data : {};
      // Keep the push preference account-scoped, even if another setting changed during this read.
      if (messagePushRevision === messagePushRevisionAtStart) {
        messagePushOwnerId = user.id;
        messagePushEnabled = settings.message_push_enabled === true;
        safeLocalStorage.setItem('mal-message-push:' + user.id, messagePushEnabled ? 'on' : 'off');
      }
      // Never overwrite other slider/toggle changes made after this request began.
      if (appSettingsRevision !== revisionAtStart) return;
      if (Number.isFinite(Number(settings.text_scale))) displaySettings.text = Number(settings.text_scale);
      if (Number.isFinite(Number(settings.photo_scale))) displaySettings.photos = Number(settings.photo_scale);
      if (Number.isFinite(Number(settings.density_scale))) displaySettings.density = Number(settings.density_scale);
      if (typeof settings.notif_sound === 'boolean') soundEnabled = settings.notif_sound;
      if (typeof settings.notif_vibration === 'boolean') vibrationEnabled = settings.notif_vibration;
      if (typeof settings.reduced_effects === 'boolean') reducedEffects = settings.reduced_effects;
      if (typeof settings.data_saver === 'boolean') dataSaverEnabled = settings.data_saver;
      if (Number.isInteger(Number(settings.theme_index))) {
        safeLocalStorage.setItem('cth', String(Math.max(0, Math.min(9, Number(settings.theme_index)))));
        if (typeof window.setTh === 'function') window.setTh(Number(settings.theme_index));
      }
      safeLocalStorage.setItem('mal-display-text', String(displaySettings.text));
      safeLocalStorage.setItem('mal-display-photos', String(displaySettings.photos));
      safeLocalStorage.setItem('mal-display-density', String(displaySettings.density));
      safeLocalStorage.setItem('mal-notif-sound', soundEnabled ? 'on' : 'off');
      safeLocalStorage.setItem('mal-notif-vibration', vibrationEnabled ? 'on' : 'off');
      safeLocalStorage.setItem('mal-message-push:' + user.id, messagePushEnabled ? 'on' : 'off');
      safeLocalStorage.setItem('mal-reduced-effects', reducedEffects ? 'on' : 'off');
      safeLocalStorage.setItem('mal-data-saver', dataSaverEnabled ? 'on' : 'off');
      applyDisplaySettings();
      if (inbox.drawer && inbox.tab === 'settings') renderInbox();
      // If this account already opted in, reclaim this browser subscription after an account switch.
      if (messagePushEnabled && window.Notification && Notification.permission === 'granted' &&
          typeof window.malEnableMessagePush === 'function') {
        window.malSyncMessagePushForCurrentUser();
      }
      setSettingsSyncStatus('Réglages synchronisés avec ton compte.');
    } catch (error) {
      console.warn('Chargement des réglages synchronisés', error);
      setSettingsSyncStatus('Réglages locaux conservés · synchronisation indisponible.');
    } finally {
      appSettingsLoading = false;
      appSettingsLoadingUserId = null;
      // If the account changed during the read, load its own preferences immediately.
      var activeUser = currentUser();
      var queuedUserId = appSettingsQueuedUserId;
      appSettingsQueuedUserId = null;
      if (activeUser && activeUser.id !== user.id && (!queuedUserId || queuedUserId === activeUser.id)) {
        window.setTimeout(loadRemoteAppSettings, 0);
      } else if (appSettingsRevision !== revisionAtStart && activeUser && activeUser.id === user.id) {
        persistAppSettings();
      }
    }
  }

  function applyDisplaySettings() {
    var root = document.documentElement;
    root.classList.toggle('mal-settings-reduced-effects', reducedEffects);
    window.MAL_DATA_SAVER = dataSaverEnabled;
    var textScale = Math.max(85, Math.min(120, displaySettings.text)) / 100;
    var photoScale = Math.max(65, Math.min(100, displaySettings.photos)) / 100;
    var densityScale = Math.max(80, Math.min(110, displaySettings.density)) / 100;
    var width = window.innerWidth || 360;
    root.style.setProperty('--mal-text-scale', textScale);
    root.style.setProperty('--mal-density-scale', densityScale);
    root.style.setProperty('--mal-body-font-size', (15 * textScale).toFixed(1) + 'px');
    root.style.setProperty('--mal-chat-font-size', (14 * textScale).toFixed(1) + 'px');
    root.style.setProperty('--mal-chat-meta-font-size', (10 * textScale).toFixed(1) + 'px');
    root.style.setProperty('--mal-photo-scale', photoScale);
    root.style.setProperty('--mal-profile-photo-height', Math.max(220, Math.min(320, Math.round(width * .72 * photoScale))) + 'px');
    root.style.setProperty('--mal-discovery-photo-height', Math.max(220, Math.min(360, Math.round(width * .78 * photoScale))) + 'px');
    root.style.setProperty('--mal-profile-card-padding', (12 * densityScale).toFixed(1) + 'px');
    root.style.setProperty('--mal-profile-card-gap', (10 * densityScale).toFixed(1) + 'px');
    root.style.setProperty('--mal-control-height', (42 * densityScale).toFixed(1) + 'px');
  }

  function currentUser() { return window.me && window.me.id ? window.me : null; }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function isAdmin() {
    var user = currentUser();
    return !!(user && (user.email === window.ADM || user.email === 'famousnadroj@gmail.com'));
  }
  function dateLabel(value) {
    var date = new Date(value);
    if (!Number.isFinite(date.getTime())) return '';
    return date.toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function updateBell() {
    var button = document.getElementById('malUserMenuTrigger');
    if (!button) return;
    var badge = button.querySelector('.mal-notif-badge');
    if (!badge) return;
    badge.textContent = String(inbox.unread);
    badge.hidden = inbox.unread < 1;
    button.setAttribute('aria-label', inbox.unread ? 'Ouvrir les réglages, ' + inbox.unread + ' notification(s) non lue(s)' : 'Ouvrir les réglages et notifications');
  }

  function ensureRefreshButton(header) {
    if (!header) return;
    var button = document.getElementById('malRefreshTrigger');
    if (!button) {
      button = document.createElement('button');
      button.id = 'malRefreshTrigger';
      button.type = 'button';
      button.className = 'mal-refresh-trigger';
      button.setAttribute('aria-label', 'Actualiser la page');
      button.title = 'Actualiser';
      button.textContent = '↻';
      button.addEventListener('click', function () {
        if (button.disabled) return;
        button.disabled = true;
        button.classList.add('is-refreshing');
                // Check the web app's service worker before refreshing data.
        try {
          if (typeof window.malCheckForServiceWorkerUpdate === 'function') {
            window.malCheckForServiceWorkerUpdate();
          }
        } catch (webUpdateError) {
          console.warn('Vérification de la mise à jour web indisponible', webUpdateError);
        }
        // In the native Android app, also request a signed APK update check.
        try {
          if (window.MalachiteAudio && typeof window.MalachiteAudio.postMessage === 'function') {
            window.MalachiteAudio.postMessage(JSON.stringify({
              id: 'mal-manual-update-' + Date.now(),
              action: 'checkForUpdates'
            }));
          }
        } catch (nativeUpdateError) {
          console.warn('Vérification de la mise à jour Android indisponible', nativeUpdateError);
        }
if (!currentUser() || typeof window.go !== 'function') {
          window.location.reload();
          return;
        }
        var navigationTask;
        try {
          navigationTask = Promise.resolve(window.go(window.tab || 'home', true));
        } catch (error) {
          navigationTask = Promise.reject(error);
        }
        Promise.all([navigationTask, refreshInbox(true)]).catch(function (error) {
          console.warn('Actualisation manuelle de Malachite interrompue', error);
        }).finally(function () {
          button.disabled = false;
          button.classList.remove('is-refreshing');
        });
      });
      header.appendChild(button);
    } else if (button.parentNode !== header) {
      header.appendChild(button);
    }
  }

  function ensureBell() {
    var header = document.querySelector('body > header');
    var user = currentUser();
    if (!header) return;
    ensureRefreshButton(header);
    if (!user) {
      var old = document.getElementById('malUserMenuTrigger');
      if (old) old.remove();
      return;
    }
    var button = document.getElementById('malUserMenuTrigger');
    if (!button) {
      button = document.createElement('button');
      button.id = 'malUserMenuTrigger';
      button.type = 'button';
      button.className = 'mal-user-menu-trigger';
      button.innerHTML = '<span class="mal-user-menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.9.1l-.2.1-3.3-1.1-.1-.2a1.7 1.7 0 0 0-1.5-1h-.2l-3.3 1.1-.1-.2a1.7 1.7 0 0 0-1.9-.1l-.2.1-1.7-2.9.1-.1A1.7 1.7 0 0 0 4 15l-.1-.2v-3.4L4 11.2a1.7 1.7 0 0 0-.3-1.9l-.1-.1 1.7-2.9.2.1a1.7 1.7 0 0 0 1.9-.1l.2-.1 3.3 1.1.1.2a1.7 1.7 0 0 0 1.5 1h.2l3.3-1.1.1.2a1.7 1.7 0 0 0 1.9.1l.2-.1 1.7 2.9-.1.1A1.7 1.7 0 0 0 19.4 11l.1.2v3.4z"/></svg></span><span class="mal-user-menu-label">Réglages</span><span class="mal-notif-badge" hidden>0</span>';
      button.addEventListener('click', function () { openInbox('settings'); });
      header.appendChild(button);
    } else if (button.parentNode !== header) {
      // Keep the settings control attached to the live header after a refresh or shell rebuild.
      header.appendChild(button);
    }
    if (!button.querySelector('.mal-user-menu-icon svg')) {
      button.innerHTML = '<span class="mal-user-menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.9.1l-.2.1-3.3-1.1-.1-.2a1.7 1.7 0 0 0-1.5-1h-.2l-3.3 1.1-.1-.2a1.7 1.7 0 0 0-1.9-.1l-.2.1-1.7-2.9.1-.1A1.7 1.7 0 0 0 4 15l-.1-.2v-3.4L4 11.2a1.7 1.7 0 0 0-.3-1.9l-.1-.1 1.7-2.9.2.1a1.7 1.7 0 0 0 1.9-.1l.2-.1 3.3 1.1.1.2a1.7 1.7 0 0 0 1.5 1h.2l3.3-1.1.1.2a1.7 1.7 0 0 0 1.9.1l.2-.1 1.7 2.9-.1.1A1.7 1.7 0 0 0 19.4 11l.1.2v3.4z"/></svg></span><span class="mal-user-menu-label">Réglages</span><span class="mal-notif-badge" hidden>0</span>';
    }
    updateBell();
  }

  async function refreshInbox(force) {
    var user = currentUser();
    if (!user || !window.sb) return;
    if (inbox.loadedUserId && inbox.loadedUserId !== user.id) {
      inbox.rows = [];
      inbox.unread = 0;
      inbox.loadedUserId = null;
      inbox.loadedAt = 0;
      updateBell();
    }
    if (inbox.loading) return;
    if (!force && inbox.loadedUserId === user.id && Date.now() - inbox.loadedAt < 45000) return;
    inbox.loading = true;
    inbox.error = null;
    if (inbox.drawer) renderInbox();
    try {
      var results = await Promise.all([
        malBoundedRequest(window.sb.from('user_notifications')
          .select('id,kind,category,title,body,created_at,read_at,related_message_id,related_user_id,action_type,action_id')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(100),15000,'Chargement des notifications'),
        malBoundedRequest(window.sb.from('user_notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .is('read_at', null),15000,'Comptage des notifications')
      ]);
      if (!currentUser() || currentUser().id !== user.id) return;
      if (results[0].error) throw results[0].error;
      inbox.rows = results[0].data || [];
      inbox.loadedUserId = user.id;
      inbox.loadedAt = Date.now();
      if (!results[1].error && typeof results[1].count === 'number') {
        inbox.unread = results[1].count;
      } else {
        inbox.unread = inbox.rows.filter(function (row) { return !row.read_at; }).length;
      }
      inbox.error = null;
      updateBell();
      if (inbox.drawer) renderInbox();
    } catch (error) {
      console.warn('Chargement des notifications Malachite', error);
      if (currentUser() && currentUser().id === user.id) {
        inbox.error = error && error.message ? error.message : 'Connexion impossible.';
        if (inbox.drawer) renderInbox();
      }
    } finally {
      inbox.loading = false;
      if (inbox.drawer) renderInbox();
      var activeUser = currentUser();
      if (activeUser && activeUser.id !== user.id) window.setTimeout(function () { refreshInbox(true); }, 0);
    }
  }

  function playNotice() {
    if (vibrationEnabled && navigator.vibrate) {
      try { navigator.vibrate([90, 45, 90]); } catch (_) {}
    }
    if (soundEnabled && typeof window.beep === 'function') {
      try { window.beep(); } catch (_) {}
    }
  }

  function showNoticeToast(row) {
    var old = document.getElementById('malUserNoticeToast');
    if (old) old.remove();
    var toast = document.createElement('button');
    toast.type = 'button';
    toast.id = 'malUserNoticeToast';
    toast.className = 'mal-user-notice-toast';
    toast.innerHTML = '<span class="mal-user-notice-icon">●</span><span class="mal-user-notice-copy"><b>' +
      esc(row.title || 'Nouvelle notification') + '</b><small>' + esc(row.body || 'Ouvre ton menu pour consulter.') +
      '</small></span><span class="mal-user-notice-action">Voir</span>';
    toast.addEventListener('click', function () { openNotification(row.id); });
    document.body.appendChild(toast);
    window.setTimeout(function () { if (toast.isConnected) toast.remove(); }, 6500);
  }

  function announceNotification(row) {
    if (!row || !row.id) return;
    var key = String(row.id);
    var exists = inbox.rows.some(function (item) { return String(item.id) === key; });
    if (!exists) inbox.rows.unshift(row);
    if (!row.read_at && !exists) inbox.unread += 1;
    updateBell();
    if (!row.read_at && !toastSeen[key]) {
      toastSeen[key] = true;
      playNotice();
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
        navigator.serviceWorker.ready.then(function (registration) {
          return registration.showNotification(row.title || 'Malachite', {
            body: row.body || 'Tu as une nouvelle notification.',
            icon: './icons/malachite.svg',
            badge: './icons/malachite.svg',
            tag: 'malachite-user-' + key,
            renotify: false,
            data: { url: './?openNotification=' + encodeURIComponent(key) }
          });
        }).catch(function () {});
      } else {
        showNoticeToast(row);
      }
    }
    if (inbox.drawer) renderInbox();
  }

  function notificationDedupeKey(title, body, destination, id) {
    var source = String(destination || 'system') + '|' + String(id || '') + '|' + String(title || '') + '|' + String(body || '').replace(/[0-9]+/g, '#');
    var a = 2166136261, b = 2246822519;
    for (var i = 0; i < source.length; i++) {
      var code = source.charCodeAt(i);
      a = Math.imul(a ^ code, 16777619);
      b = Math.imul(b + code, 3266489917);
    }
    return 'toast:' + (a >>> 0).toString(36) + (b >>> 0).toString(36);
  }

  var originalNotify = window.notify;
  if (typeof originalNotify === 'function') {
    window.notify = function (title, body, destination, id) {
      var user = currentUser();
      if (!user || !window.sb) return originalNotify.apply(this, arguments);
      var textTitle = String(title || 'Information Malachite').slice(0, 90);
      var textBody = String(body || 'Ouvre ton menu pour consulter cette information.').slice(0, 500);
      var lower = textTitle.toLowerCase();
      var category = lower.indexOf('publicit') >= 0 || lower.indexOf('promotion') >= 0 ? 'promotion' :
        (lower.indexOf('alerte') >= 0 || lower.indexOf('rappel') >= 0 ? 'alert' :
        (lower.indexOf('actualité') >= 0 ? 'news' : 'system'));
      var key = notificationDedupeKey(textTitle, textBody, destination, id);
      var actionType = ['chat','rdv','adm','offres'].indexOf(String(destination || '')) >= 0 ? String(destination) : null;
      var relatedUserId = null;
      if (destination === 'chat' && lower.indexOf('match') >= 0 && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(id || ''))) {
        actionType = 'match';
        relatedUserId = String(id);
      }
      malBoundedRequest(window.sb.rpc('create_my_action_notification', {
        p_category: category,
        p_title: textTitle,
        p_body: textBody,
        p_dedupe_key: key,
        p_action_type: actionType,
        p_action_id: id == null ? null : String(id),
        p_related_user_id: relatedUserId
      }),8000,'Création de la notification').then(async function (result) {
        if (result.error) {
          originalNotify.call(window, title, body, destination, id);
          return;
        }
        if (result.data) {
          var row = await malRequestResult(window.sb.from('user_notifications')
            .select('id,kind,category,title,body,created_at,read_at,related_message_id,related_user_id,action_type,action_id')
            .eq('id', result.data).maybeSingle(),8000,'Lecture de la notification créée');
          if (!row.error && row.data) announceNotification(row.data);
        }
      }).catch(function () {
        originalNotify.call(window, title, body, destination, id);
      });
    };
  }

  window.malAnnounceUserNotification = announceNotification;
  window.malRefreshNotificationState = refreshInbox;
  window.malOpenNotifications = function () { openInbox('notifications'); };

  async function markRead(id) {
    var user = currentUser();
    if (!user) return;
    var row = inbox.rows.find(function (item) { return String(item.id) === String(id); });
    if (!row || row.read_at) return;
    var stamp = new Date().toISOString();
    row.read_at = stamp;
    inbox.unread = Math.max(0, inbox.unread - 1);
    updateBell();
    if (inbox.drawer) renderInbox();
    var result = await malRequestResult(window.sb.from('user_notifications')
      .update({ read_at: stamp })
      .eq('id', row.id)
      .eq('user_id', user.id)
      .is('read_at', null),8000,'Marquage de la notification');
    // A late response from the previous account must never roll back the new inbox.
    if (!currentUser() || currentUser().id !== user.id) return;
    if (result.error) {
      row.read_at = null;
      inbox.unread += 1;
      updateBell();
      if (inbox.drawer) renderInbox();
      console.warn('Marquage notification non confirmé', result.error);
    }
  }

  async function openNotification(id) {
    var user = currentUser();
    if (!user || !window.sb) return;
    var row = inbox.loadedUserId === user.id
      ? inbox.rows.find(function (item) { return String(item.id) === String(id); })
      : null;
    if (!row) {
      var fetched = await malRequestResult(window.sb.from('user_notifications')
        .select('id,kind,category,title,body,created_at,read_at,related_message_id,related_user_id,action_type,action_id')
        .eq('id', id).eq('user_id', user.id).maybeSingle(),8000,'Ouverture de la notification');
      // Do not execute a notification action after the initiating account changed.
      if (!currentUser() || currentUser().id !== user.id) return;
      if (!fetched.error && fetched.data) {
        row = fetched.data;
        if (inbox.loadedUserId === user.id) inbox.rows.unshift(row);
      }
    }
    if (!currentUser() || currentUser().id !== user.id || !row) return;
    markRead(id);
    closeInbox();
    if (row.category === 'payment') {
      openInbox('payments');
      return;
    }
    if (row.action_type === 'group' && row.action_id) {
      if (typeof window.malGroupsOpenGroupById === 'function') {
        var groupOpened = await window.malGroupsOpenGroupById(row.action_id);
        if (groupOpened) return;
      }
      if (typeof window.go === 'function') window.go('messages');
      return;
    }
    if (row.action_type === 'story' && row.action_id) {
      if (typeof window.malStoriesOpenStoryById === 'function') {
        var storyOpened = await window.malStoriesOpenStoryById(row.action_id);
        if (storyOpened) return;
      }
      if (typeof window.go === 'function') window.go('messages');
      return;
    }
    if (row.category === 'message' && row.related_user_id && row.related_message_id && typeof window.openLinkedMessage === 'function') {
      window.openLinkedMessage(row.related_user_id, row.related_message_id);
      return;
    }
    if (row.category === 'message' && row.related_user_id && typeof window.openConv === 'function') {
      window.openConv(row.related_user_id);
      return;
    }
    if (row.action_type === 'match' && row.related_user_id && typeof window.openConv === 'function') {
      window.openConv(row.related_user_id);
      return;
    }
    if (row.action_type === 'chat' && row.related_user_id && typeof window.openConv === 'function') {
      window.openConv(row.related_user_id);
      return;
    }
    if (row.action_type === 'rdv' && typeof window.go === 'function') {
      window.go('rdv');
      return;
    }
    if (row.action_type === 'offres' && typeof window.go === 'function') {
      window.go('offres');
      return;
    }
    if (row.action_type === 'adm' && isAdmin() && typeof window.go === 'function') {
      window.go('adm');
      return;
    }
    openInbox('notifications');
  }

  function notificationCard(row) {
    var unread = !row.read_at;
    var icon = row.category === 'message' ? '✉' : row.category === 'news' ? '✦' :
      row.category === 'alert' ? '!' : row.category === 'promotion' ? '◈' : '•';
    return '<button type="button" class="mal-notification-item' + (unread ? ' unread' : '') +
      '" data-notification-id="' + esc(row.id) + '"><span class="mal-notification-symbol">' + icon +
      '</span><span class="mal-notification-text"><b>' + esc(row.title) + '</b><span>' +
      esc(row.body) + '</span><small>' + esc(dateLabel(row.created_at)) + '</small></span>' +
      (unread ? '<i class="mal-notification-unread-dot" aria-label="Non lu"></i>' : '') + '</button>';
  }

  function renderNotificationList() {
    var user = currentUser();
    var rows = inbox.rows.filter(function (row) {
      if (row.category === 'payment') return false;
      return inbox.filter === 'all' || row.category === inbox.filter;
    });
    if (!rows.length && user && inbox.loadedUserId !== user.id) {
      if (inbox.loading) return '<div class="mal-notification-empty"><span>◌</span><b>Chargement des notifications…</b><small>Ton historique reste en cours de synchronisation.</small></div>';
      if (inbox.error) return '<div class="mal-notification-empty"><span>!</span><b>Notifications indisponibles</b><small>Vérifie ta connexion puis réessaie.</small><button type="button" data-action="retry-notifications">Réessayer</button></div>';
      return '<div class="mal-notification-empty"><span>◌</span><b>Chargement des notifications…</b><small>Ton historique va apparaître ici.</small></div>';
    }
    if (!rows.length) return '<div class="mal-notification-empty"><span>♧</span><b>Aucune notification ici</b><small>Les nouveaux messages, actualités et alertes apparaîtront ici.</small></div>';
    return '<div class="mal-notification-list">' + rows.map(notificationCard).join('') + '</div>';
  }

  function renderPaymentList() {
    var rows = inbox.rows.filter(function (row) { return row.category === 'payment'; });
    return '<div class="mal-notification-list">' +
      (rows.length ? rows.map(notificationCard).join('') : '<div class="mal-notification-empty"><span>◇</span><b>Aucune alerte de paiement</b><small>Les validations et refus apparaîtront ici.</small></div>') +
      '</div><section class="mal-payment-history-wrap"><h3>Mes demandes</h3><div id="malPaymentHistory"><p class="note">Chargement du suivi…</p></div></section>';
  }

  function renderSettings() {
    var activeSettingsUser = currentUser();
    if (!activeSettingsUser || messagePushOwnerId !== activeSettingsUser.id) {
      messagePushOwnerId = activeSettingsUser ? activeSettingsUser.id : null;
      messagePushEnabled = activeSettingsUser ? safeLocalStorage.getItem('mal-message-push:' + activeSettingsUser.id) === 'on' : false;
    }
    var themes = Array.isArray(window.TH) ? window.TH : [];
    var selectedTheme = Number(window.cth) || 0;
    var themeOptions = themes.map(function (theme, index) {
      return '<option value="' + index + '"' + (index === selectedTheme ? ' selected' : '') + '>' + esc(theme[0]) + '</option>';
    }).join('');
    var html = '<section class="mal-settings-intro"><span class="ml-auth-kicker">MALACHITE · PERSONNALISATION</span><h3>Réglages</h3><p>Organise ton compte et adapte Malachite à ta façon d’utiliser l’application.</p></section>' +
      '<section class="mal-settings-group"><h3>Compte</h3><p>Modifie les informations de ton profil et retrouve tes réglages de compte.</p><button type="button" data-action="open-profile">Ouvrir mon profil <span>›</span></button></section>' +
      '<section class="mal-settings-group"><h3>Confidentialité</h3><p>Gère la visibilité de ton profil et les membres que tu as bloqués.</p><button type="button" data-action="open-privacy">Confidentialité du profil <span>›</span></button><button type="button" data-action="open-blocked">Membres bloqués <span>›</span></button></section>' +
      '<section class="mal-settings-group"><h3>Discussions</h3><label for="malChatTheme">Fond des conversations</label><select id="malChatTheme">' + themeOptions + '</select><p class="note">Le fond choisi est conservé sur cet appareil.</p></section>' +
      '<section class="mal-settings-group"><h3>Stockage et données</h3><label class="mal-reduced-effects-toggle"><input id="malDataSaver" type="checkbox"' + (dataSaverEnabled ? ' checked' : '') + '> Économiser les données mobiles</label><p class="note">Les photos restent chargées à la demande et les vidéos ne préchargent plus leur contenu.</p></section>' +
      '<section class="mal-notification-settings mal-settings-group"><h3>Notifications</h3>' +
      '<label><input id="malNotifSound" type="checkbox"' + (soundEnabled ? ' checked' : '') + '> Son des notifications</label>' +
      '<label><input id="malNotifVibration" type="checkbox"' + (vibrationEnabled ? ' checked' : '') + '> Vibration sur cet appareil</label>' +
      '<label class="mal-message-push-toggle"><input id="malMessagePushEnabled" type="checkbox"' + (messagePushEnabled ? ' checked' : '') + '> Notifications push des nouveaux messages</label>' +
      '<p class="note">Reçois une alerte même lorsque Malachite est fermé. Autorisation du navigateur requise ; sur iPhone, Malachite doit être ajouté à l’écran d’accueil.</p>' +
      '<p id="malMessagePushStatus" class="note" role="status" aria-live="polite"></p>' +
      '<p class="note">Les notifications restent dans ton historique jusqu’à ce que tu les consultes.</p></section>' +
      '<section class="mal-display-settings mal-settings-group"><h3>Apparence et accessibilité</h3>' +
      '<label for="malDisplayText">Taille des textes et messages <b id="malDisplayTextValue">' + displaySettings.text + '%</b></label>' +
      '<input id="malDisplayText" type="range" min="85" max="120" step="5" value="' + displaySettings.text + '">' +
      '<label for="malDisplayPhotos">Taille des photos de profils <b id="malDisplayPhotosValue">' + displaySettings.photos + '%</b></label>' +
      '<input id="malDisplayPhotos" type="range" min="65" max="100" step="5" value="' + displaySettings.photos + '">' +
      '<label for="malDisplayDensity">Densité des éléments de l’interface <b id="malDisplayDensityValue">' + displaySettings.density + '%</b></label>' +
      '<input id="malDisplayDensity" type="range" min="80" max="110" step="5" value="' + displaySettings.density + '">' +
      '<label class="mal-reduced-effects-toggle"><input id="malReducedEffects" type="checkbox"' + (reducedEffects ? ' checked' : '') + '> Mode léger : réduire les animations et effets visuels</label>' +
      '<p class="note">Tes préférences sont conservées sur ton compte et sur cet appareil.</p><p id="malSettingsSyncStatus" class="note" role="status" aria-live="polite">Synchronisation en attente…</p>' +
      '<button type="button" data-action="reset-display">Réinitialiser l’affichage</button></section>' +
      '<section class="mal-settings-group"><h3>Aide et informations</h3><p>Consulte les conditions d’utilisation et les informations de confidentialité de Malachite.</p><button type="button" data-action="open-legal">Conditions et confidentialité <span>›</span></button></section>';
    if (isAdmin()) {
      html += '<section class="mal-announcement-composer"><h3>Publier une annonce</h3>' +
        '<label>Type<select id="malAnnouncementCategory"><option value="news">Actualité</option><option value="alert">Alerte importante</option><option value="system">Information générale</option></select></label>' +
        '<label>Titre<input id="malAnnouncementTitle" maxlength="90" placeholder="Titre court"></label>' +
        '<label>Message<textarea id="malAnnouncementBody" maxlength="500" rows="3" placeholder="Un message clair et utile pour les membres…"></textarea></label>' +
        '<button type="button" class="mal-announcement-publish" data-action="publish">Publier aux membres</button><p id="malAnnouncementStatus" class="note" aria-live="polite"></p></section>';
    }
    return html;
  }

  function renderInbox() {
    if (!inbox.drawer) return;
    var tabs = '<div class="mal-notif-tabs">' +
      '<button type="button" data-tab="notifications" class="' + (inbox.tab === 'notifications' ? 'active' : '') + '">Notifications</button>' +
      '<button type="button" data-tab="payments" class="' + (inbox.tab === 'payments' ? 'active' : '') + '">Paiements</button>' +
      '<button type="button" data-tab="settings" class="' + (inbox.tab === 'settings' ? 'active' : '') + '">Réglages</button></div>';
    var body = '';
    if (inbox.tab === 'notifications') {
      body = '<div class="mal-notif-filters">' +
        [['all','Toutes'],['message','Messages'],['news','Actualités'],['alert','Alertes'],['system','Infos']].map(function (item) {
          return '<button type="button" data-filter="' + item[0] + '" class="' + (inbox.filter === item[0] ? 'active' : '') + '">' + item[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="mal-notif-toolbar"><span>' + inbox.unread + ' non lue(s)' + (inbox.error && currentUser() && inbox.loadedUserId === currentUser().id ? ' · actualisation impossible, historique précédent conservé' : '') + '</span><button type="button" data-action="mark-all" ' + (inbox.unread ? '' : 'disabled') + '>Tout marquer comme lu</button></div>' +
        renderNotificationList();
    } else if (inbox.tab === 'payments') {
      body = renderPaymentList();
    } else {
      body = renderSettings();
    }
    inbox.drawer.innerHTML = '<section class="mal-notif-panel" role="dialog" aria-modal="true" aria-label="Menu utilisateur">' +
      '<header class="mal-notif-panel-head"><div><small>MALACHITE · ESPACE MEMBRE</small><h2>' +
      (inbox.tab === 'notifications' ? 'Notifications' : inbox.tab === 'payments' ? 'Paiements' : 'Réglages et aide') +
      '</h2></div><button type="button" data-action="close" aria-label="Fermer">×</button></header>' +
      tabs + '<div class="mal-notif-panel-body">' + body + '</div>' +
      '<footer class="mal-notif-panel-foot"><button type="button" data-action="back-to-site">← Retour au site</button></footer></section>';
    if (inbox.tab === 'payments' && typeof window.loadMyPayments === 'function') {
      window.setTimeout(function () {
        if (inbox.drawer && inbox.tab === 'payments') window.loadMyPayments();
      }, 0);
    }
  }

  function openInbox(tab) {
    if (!currentUser()) return;
    inbox.tab = tab || 'notifications';
    if (!inbox.drawer) {
      var backdrop = document.createElement('div');
      backdrop.className = 'mal-notif-backdrop';
      backdrop.addEventListener('click', function (event) {
        if (event.target === backdrop) closeInbox();
      });
      backdrop.addEventListener('click', function (event) {
        var tabButton = event.target.closest('[data-tab]');
        if (tabButton) {
          inbox.tab = tabButton.dataset.tab;
          renderInbox();
          if (inbox.tab === 'settings') loadRemoteAppSettings();
          return;
        }
        var filterButton = event.target.closest('[data-filter]');
        if (filterButton) {
          inbox.filter = filterButton.dataset.filter;
          renderInbox();
          return;
        }
        var action = event.target.closest('[data-action]');
        if (action) {
          if (action.dataset.action === 'close') closeInbox();
          if (action.dataset.action === 'back-to-site') { closeInbox(); if (typeof window.go === 'function') window.go('home'); }
          if (action.dataset.action === 'mark-all') markAllRead();
          if (action.dataset.action === 'retry-notifications') refreshInbox(true);
          if (action.dataset.action === 'publish') publishAnnouncement();
          if (action.dataset.action === 'open-profile' || action.dataset.action === 'open-privacy' || action.dataset.action === 'open-blocked') {
            var destination = action.dataset.action === 'open-profile' ? '.mal-account-identity' : action.dataset.action === 'open-blocked' ? '.mal-blocked-panel' : '.mal-privacy-box';
            closeInbox();
            if (typeof window.go === 'function') window.go('me');
            window.setTimeout(function () {
              var target = document.querySelector(destination) || document.querySelector('.mal-profile-editor') || document.getElementById('v');
              if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'auto', block: 'start' });
            }, 180);
          }
          if (action.dataset.action === 'open-legal') {
            closeInbox();
            if (typeof window.malShowLegal === 'function') window.malShowLegal();
          }
          if (action.dataset.action === 'reset-display') {
            displaySettings = { text: 95, photos: 75, density: 90 };
            reducedEffects = false;
            safeLocalStorage.removeItem('mal-reduced-effects');
            safeLocalStorage.removeItem('mal-display-text');
            safeLocalStorage.removeItem('mal-display-photos');
            safeLocalStorage.removeItem('mal-display-density');
            applyDisplaySettings();
            renderInbox();
            persistAppSettings();
          }
          return;
        }
        var item = event.target.closest('[data-notification-id]');
        if (item) openNotification(item.dataset.notificationId);
      });
      backdrop.addEventListener('change', function (event) {
        if (event.target.id === 'malDataSaver') {
          dataSaverEnabled = !!event.target.checked;
          safeLocalStorage.setItem('mal-data-saver', dataSaverEnabled ? 'on' : 'off');
          applyDisplaySettings();
          persistAppSettings();
          if (typeof window.draw === 'function' && window.tab === 'chat' && window.open) window.draw(true);
          return;
        }
        if (event.target.id === 'malReducedEffects') {
          reducedEffects = !!event.target.checked;
          safeLocalStorage.setItem('mal-reduced-effects', reducedEffects ? 'on' : 'off');
          applyDisplaySettings();
          persistAppSettings();
          return;
        }
        if (event.target.id === 'malChatTheme' && typeof window.setTh === 'function') {
          window.setTh(Number(event.target.value) || 0);
          persistAppSettings();
          return;
        }
        if (event.target.id === 'malNotifSound') {
          soundEnabled = !!event.target.checked;
          safeLocalStorage.setItem('mal-notif-sound', soundEnabled ? 'on' : 'off');
          persistAppSettings();
        }
        if (event.target.id === 'malNotifVibration') {
          vibrationEnabled = !!event.target.checked;
          safeLocalStorage.setItem('mal-notif-vibration', vibrationEnabled ? 'on' : 'off');
          persistAppSettings();
          return;
        }
        if (event.target.id === 'malMessagePushEnabled') {
          var requested = !!event.target.checked;
          var pushUser = currentUser();
          var toggle = event.target;
          var status = document.getElementById('malMessagePushStatus');
          if (!pushUser) { toggle.checked = false; return; }
          messagePushOwnerId = pushUser.id;
          messagePushRevision++;
          if (!requested) {
            messagePushEnabled = false;
            safeLocalStorage.setItem('mal-message-push:' + pushUser.id, 'off');
            if (status) status.textContent = 'Notifications push des messages désactivées sur ce compte.';
            persistAppSettings();
            return;
          }
          toggle.disabled = true;
          if (status) status.textContent = 'Activation des notifications sur cet appareil…';
          Promise.resolve(typeof window.malEnableMessagePush === 'function' ? window.malEnableMessagePush() : false).then(function (enabled) {
            if (!currentUser() || currentUser().id !== pushUser.id) return;
            messagePushEnabled = enabled === true;
            toggle.checked = messagePushEnabled;
            safeLocalStorage.setItem('mal-message-push:' + pushUser.id, messagePushEnabled ? 'on' : 'off');
            if (status) status.textContent = messagePushEnabled ? 'Notifications push activées sur cet appareil.' : 'Activation non terminée. Vérifie les autorisations puis réessaie.';
            if (messagePushEnabled) persistAppSettings();
          }).catch(function (error) {
            if (!currentUser() || currentUser().id !== pushUser.id) return;
            messagePushEnabled = false;
            toggle.checked = false;
            safeLocalStorage.setItem('mal-message-push:' + pushUser.id, 'off');
            if (status) status.textContent = 'Activation impossible : ' + (error && error.message ? error.message : 'réessaie.');
          }).finally(function () {
            if (currentUser() && currentUser().id === pushUser.id) toggle.disabled = false;
          });
          return;
        }
      });
      backdrop.addEventListener('input', function (event) {
        var id = event.target && event.target.id;
        if (id === 'malDisplayText') displaySettings.text = Number(event.target.value);
        else if (id === 'malDisplayPhotos') displaySettings.photos = Number(event.target.value);
        else if (id === 'malDisplayDensity') displaySettings.density = Number(event.target.value);
        else return;
        safeLocalStorage.setItem(id === 'malDisplayText' ? 'mal-display-text' : id === 'malDisplayPhotos' ? 'mal-display-photos' : 'mal-display-density', String(Number(event.target.value)));
        applyDisplaySettings();
        var output = document.getElementById(id + 'Value');
        if (output) output.textContent = event.target.value + '%';
        persistAppSettings();
      });
      document.body.appendChild(backdrop);
      inbox.drawer = backdrop;
    }
    renderInbox();
    if (inbox.tab === 'settings') loadRemoteAppSettings();
    refreshInbox(false);
  }

  function closeInbox() {
    if (inbox.drawer) inbox.drawer.remove();
    inbox.drawer = null;
  }

  async function markAllRead() {
    var user = currentUser();
    if (!user || !inbox.unread) return;
    var stamp = new Date().toISOString();
    var result = await malRequestResult(window.sb.from('user_notifications')
      .update({ read_at: stamp })
      .eq('user_id', user.id)
      .is('read_at', null),10000,'Marquage des notifications');
    // The server update is scoped to the initiating UID; keep local UI equally scoped.
    if (!currentUser() || currentUser().id !== user.id) return;
    if (result.error) {
      alert('Impossible de mettre à jour les notifications : ' + result.error.message);
      return;
    }
    inbox.rows.forEach(function (row) { if (!row.read_at) row.read_at = stamp; });
    inbox.unread = 0;
    updateBell();
    renderInbox();
  }

  async function publishAnnouncement() {
    var category = document.getElementById('malAnnouncementCategory');
    var title = document.getElementById('malAnnouncementTitle');
    var body = document.getElementById('malAnnouncementBody');
    var status = document.getElementById('malAnnouncementStatus');
    if (!category || !title || !body || !status) return;
    var t = title.value.trim(), b = body.value.trim();
    if (t.length < 3 || b.length < 5) {
      status.textContent = 'Ajoute un titre et un message un peu plus précis.';
      return;
    }
    var button = inbox.drawer.querySelector('[data-action="publish"]');
    if (button) { button.disabled = true; button.textContent = 'Publication…'; }
    try {
      var key = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : 'notice-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9);
      var result = await malBoundedRequest(window.sb.rpc('publish_user_announcement', {
        p_category: category.value,
        p_title: t,
        p_body: b,
        p_dedupe_key: key
      }),15000,'Publication de l’annonce');
      if (result.error) throw result.error;
      status.textContent = (Number(result.data) || 0) + ' membre(s) notifié(s).';
      title.value = '';
      body.value = '';
    } catch (error) {
      status.textContent = 'Publication impossible : ' + (error && error.message ? error.message : 'erreur inconnue');
    } finally {
      if (button) { button.disabled = false; button.textContent = 'Publier aux membres'; }
    }
  }

  function syncChatViewport() {
    var root = document.querySelector('body.mal-chat-mode main#v');
    if (!root) return;
    var viewport = window.visualViewport;
    var height = viewport && viewport.height ? viewport.height : window.innerHeight;
    var top = viewport && Number.isFinite(viewport.offsetTop) ? viewport.offsetTop : 0;
    root.style.setProperty('--mal-chat-vh', Math.max(260, Math.round(height)) + 'px');
    root.style.setProperty('--mal-chat-top', Math.max(0, Math.round(top)) + 'px');
    root.style.paddingBottom = 'env(safe-area-inset-bottom,0px)';
  }

  function enhancePortraits() {
    // Galerie éditoriale MALACHITE : rencontres, complicité, amitié et famille.
    // Ces photos illustrent l'esprit du site ; elles ne représentent pas de faux membres.
    var visuals = [
      {
        url: 'https://images.pexels.com/photos/32103487/pexels-photo-32103487/free-photo-of-happy-african-couple-enjoying-time-together-outdoors.jpeg?auto=compress&cs=tinysrgb&w=720&q=75',
        alt: 'Couple africain échangeant un sourire et regardant ensemble un téléphone dans un café à Accra',
        title: 'Rencontres',
        subtitle: 'Les belles histoires commencent ici'
      },
      {
        url: 'https://images.pexels.com/photos/9705741/pexels-photo-9705741.jpeg?auto=compress&cs=tinysrgb&w=720&q=75',
        alt: 'Jeune couple africain riant ensemble dans un moment naturel de complicité',
        title: 'Complicité',
        subtitle: 'Apprendre à se connaître'
      },
      {
        url: 'https://images.pexels.com/photos/35752214/pexels-photo-35752214/free-photo-of-group-of-happy-african-people-outdoors.png?auto=compress&cs=tinysrgb&w=720&q=75',
        alt: 'Groupe d’amis africains réunis dehors, souriants et proches les uns des autres',
        title: 'Amitié',
        subtitle: 'Créer de nouvelles connexions'
      },
      {
        url: 'https://images.pexels.com/photos/9705732/pexels-photo-9705732.jpeg?auto=compress&cs=tinysrgb&w=720&q=75',
        alt: 'Famille africaine partageant un moment chaleureux à la maison',
        title: 'Famille',
        subtitle: 'Les liens qui comptent'
      }
    ];

    function fillVisualStrip(container, items) {
      if (!container || container.dataset.malUxExpanded === '1') return;
      // Remplace les anciennes vignettes et prépare un vrai carrousel horizontal.
      container.innerHTML = '';
      container.setAttribute('aria-label', 'Galerie animée des rencontres et de l’amitié');
      container.setAttribute('tabindex', '0');
      items.forEach(function (item, index) {
        var figure = document.createElement('figure');
        figure.className = 'mal-social-visual';
        figure.setAttribute('aria-label', item.title + ' : ' + item.subtitle);

        var img = document.createElement('img');
        img.src = item.url;
        img.alt = item.alt;
        img.loading = index === 0 ? 'eager' : 'lazy';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        img.addEventListener('error', function () {
          figure.classList.add('is-unavailable');
          img.alt = 'Photo temporairement indisponible — ' + item.title;
        });

        var caption = document.createElement('figcaption');
        var title = document.createElement('b');
        var subtitle = document.createElement('span');
        title.textContent = item.title;
        subtitle.textContent = item.subtitle;
        caption.appendChild(title);
        caption.appendChild(subtitle);
        figure.appendChild(img);
        figure.appendChild(caption);
        container.appendChild(figure);
      });
      container.dataset.malUxExpanded = '1';

      // Galerie manuelle : le défilement est contrôlé par le membre, sans minuterie en arrière-plan.
      container.style.scrollBehavior = 'smooth';

      // Accroche éditoriale à rotation lente, assortie aux couleurs du site.
      var message = container.parentNode.querySelector('.mal-gallery-message');
      if (!message) {
        message = document.createElement('div');
        message.className = 'mal-gallery-message';
        message.setAttribute('aria-live', 'polite');
        message.innerHTML = '<span class="mal-gallery-sparkle" aria-hidden="true">✦</span><span class="mal-gallery-message-text"></span>';
        container.parentNode.insertBefore(message, container.nextSibling);
      }
      var phraseText = message.querySelector('.mal-gallery-message-text');
      if (phraseText) phraseText.textContent = 'Les belles rencontres commencent parfois par un simple « Bonjour ».';

    }

    fillVisualStrip(document.querySelector('.mal-discover-photo-strip'), visuals);
    fillVisualStrip(document.querySelector('.mal-signup-photos'), visuals.slice(0, 2));
  }

  function injectStyles() {
    if (document.getElementById('mal-member-experience-style')) return;
    var style = document.createElement('style');
    style.id = 'mal-member-experience-style';
    style.textContent = [
      'body:not(.mal-chat-mode)>header{position:relative!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;padding:10px 12px!important;min-height:64px!important;box-sizing:border-box!important}body:not(.mal-chat-mode)>header .lg0{flex:1 1 auto!important;min-width:0!important;gap:7px!important}body:not(.mal-chat-mode)>header .brand{display:block!important;white-space:nowrap!important;color:#fff!important;-webkit-text-fill-color:#fff!important}body:not(.mal-chat-mode)>header .tag2{display:block!important;flex:0 0 auto!important}body:not(.mal-chat-mode)>header #malRefreshTrigger,body:not(.mal-chat-mode)>header #malUserMenuTrigger{position:static!important;left:auto!important;right:auto!important;top:auto!important;transform:none!important;flex:0 0 42px!important;width:42px!important;min-width:42px!important;height:42px!important;min-height:42px!important;margin:0!important;padding:0!important;z-index:3!important;box-sizing:border-box!important}@media(max-width:600px){body:not(.mal-chat-mode)>header .tag2{display:none!important}body:not(.mal-chat-mode)>header .brand{font-size:clamp(21px,6vw,25px)!important}}.mal-refresh-trigger{display:grid;place-items:center;width:42px;height:42px;padding:0;border:1px solid #f0c9d8;border-radius:50%;background:#fff4f8;color:#9b315e;font-size:25px;font-weight:500;box-shadow:0 2px 8px #d81b6018}.mal-refresh-trigger.is-refreshing{animation:malRefreshSpin .8s linear infinite;opacity:.7}@keyframes malRefreshSpin{to{transform:rotate(360deg)}}.mal-user-menu-trigger{display:flex;align-items:center;justify-content:center;width:42px;height:42px;padding:0;border:1px solid #f0c9d8;border-radius:50%;background:#fff4f8;color:#d81b60;font-size:12px;font-weight:750;box-shadow:0 2px 8px #d81b6018}.mal-user-menu-label{display:none!important}',
      '.mal-user-menu-icon{display:grid;place-items:center;width:22px;height:22px;line-height:1}.mal-user-menu-icon svg{display:block;width:21px;height:21px}.mal-notif-badge{min-width:19px;height:19px;padding:0 5px;border-radius:99px;background:#fff;color:#d81b60;font-size:11px;font-weight:850;display:inline-flex;align-items:center;justify-content:center}.mal-notif-badge[hidden]{display:none}',
      '.mal-call-icon{display:inline-block;width:17px;height:17px;vertical-align:-3px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;margin-right:5px}.mal-call-entry button,.mal-chat-call-action{display:inline-flex;align-items:center;justify-content:center;gap:5px}',
      '.mal-notif-backdrop{position:fixed;inset:0;z-index:100000;background:#17091480;display:flex;justify-content:flex-end;align-items:stretch;padding:0}',
      '.mal-notif-panel{width:min(100%,470px);height:100%;background:#fff;color:#3a1224;display:flex;flex-direction:column;box-shadow:-12px 0 40px #260b1830;animation:malPanelIn .22s ease-out}',
      '@keyframes malPanelIn{from{transform:translateX(22px);opacity:.65}to{transform:none;opacity:1}}',
      '.mal-notif-panel-head{display:flex;align-items:center;justify-content:space-between;padding:calc(18px + env(safe-area-inset-top,0px)) 18px 13px;background:linear-gradient(135deg,#e6195e,#ff4f8b);color:#fff}',
      '.mal-notif-panel-head small{font-size:9px;letter-spacing:.15em;font-weight:800;opacity:.85}.mal-notif-panel-head h2{font:600 25px Fraunces,Georgia,serif;margin:4px 0 0}.mal-notif-panel-head button{width:38px;height:38px;border-radius:50%;background:#ffffff25;color:#fff;font-size:25px;padding:0}',
      '.mal-notif-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;padding:10px 12px;border-bottom:1px solid #f2d9e2}.mal-notif-tabs button{padding:10px 5px;border-radius:12px;background:#fff5f8;color:#80566a;font-size:12px;font-weight:750}.mal-notif-tabs button.active{background:#e6195e;color:#fff}',
      '.mal-notif-panel-body{flex:1;min-height:0;overflow:auto;padding:12px 14px calc(24px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain}',
      '.mal-notif-panel-foot{padding:10px 14px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid #f2d9e2;background:#fff}.mal-notif-panel-foot button{width:100%;padding:12px 14px;border-radius:12px;background:#fff3f7;color:#9b315e;font-weight:800;border:1px solid #f2c8d8}',
      '.mal-notification-target-message{outline:3px solid #e6195e!important;box-shadow:0 0 0 6px #e6195e22!important;transition:outline .2s ease}',
      '.mal-notif-filters{display:flex;gap:6px;overflow:auto;padding:2px 0 9px;scrollbar-width:none}.mal-notif-filters button{white-space:nowrap;border:1px solid #f1d4df;border-radius:99px;padding:7px 10px;background:#fff;color:#765265;font-size:11px}.mal-notif-filters button.active{background:#ffe3ee;border-color:#e6195e;color:#a51349;font-weight:800}',
      '.mal-notif-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 0 10px;color:#806574;font-size:12px}.mal-notif-toolbar button{background:none;color:#c2185b;font-size:11px;padding:5px}',
      '.mal-notification-list{display:grid;gap:8px}.mal-notification-item{width:100%;display:flex;align-items:flex-start;gap:10px;text-align:left;padding:12px;border:1px solid #f0d9e2;border-radius:15px;background:#fff;color:#3a1224}.mal-notification-item.unread{background:#fff7fa;border-color:#eeb9cc}.mal-notification-symbol{width:31px;height:31px;flex:none;border-radius:11px;background:#ffe3ee;color:#d81b60;display:grid;place-items:center;font-weight:850}.mal-notification-text{min-width:0;flex:1;display:grid;gap:4px}.mal-notification-text b{font-size:13px}.mal-notification-text span{font-size:12px;line-height:1.4;color:#725263}.mal-notification-text small{font-size:10px;color:#9b7c8a}.mal-notification-unread-dot{width:8px;height:8px;flex:none;margin-top:5px;border-radius:50%;background:#e6195e}',
      '.mal-notification-empty{min-height:190px;display:grid;align-content:center;justify-items:center;gap:7px;text-align:center;color:#79576a}.mal-notification-empty>span{font-size:32px;color:#e6195e}.mal-notification-empty b{font-size:14px}.mal-notification-empty small{font-size:12px;max-width:250px}',
      '.mal-payment-history-wrap{margin-top:18px;padding-top:12px;border-top:1px solid #f0d9e2}.mal-payment-history-wrap h3{font-size:15px;margin:0 0 8px}',
      '.mal-notification-settings,.mal-announcement-composer{display:grid;gap:12px;padding:14px;border:1px solid #f0d9e2;border-radius:16px;margin-bottom:12px}.mal-notification-settings h3,.mal-announcement-composer h3{font-size:15px;margin:0}.mal-notification-settings label{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:600}.mal-notification-settings input{width:18px;height:18px;accent-color:#e6195e}.mal-announcement-composer label{display:grid;gap:5px;font-size:12px;font-weight:700}.mal-announcement-composer input,.mal-announcement-composer textarea,.mal-announcement-composer select{width:100%;border:1px solid #ecd2dc;border-radius:11px;padding:11px;background:#fff;color:#3a1224}.mal-announcement-publish{background:#e6195e;color:#fff;border-radius:12px;padding:12px;font-weight:800}',
      '.mal-user-notice-toast{position:fixed;z-index:100001;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:10px;text-align:left;padding:13px;border:1px solid #edbfd0;border-radius:16px;background:#fff;color:#3a1224;box-shadow:0 12px 35px #3b0d2025;animation:malPanelIn .2s ease-out}.mal-user-notice-icon{color:#e6195e}.mal-user-notice-copy{flex:1;min-width:0;display:grid;gap:3px}.mal-user-notice-copy b{font-size:13px}.mal-user-notice-copy small{font-size:11px;color:#79576a;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.mal-user-notice-action{color:#c2185b;font-size:12px;font-weight:800}',
      '.mal-offer-wizard{display:grid;gap:12px}.mal-offer-intro{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}.mal-offer-intro h2{margin:4px 0;font-size:21px}.mal-offer-intro p{font-size:12px;color:#805f70;margin:0}.mal-offer-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.mal-offer-steps button{border-radius:10px;padding:9px 5px;background:#fff3f7;color:#82566b;font-size:11px;font-weight:750}.mal-offer-steps button.active{background:#e6195e;color:#fff}.mal-offer-grid{display:grid;gap:9px}.mal-offer-card{border:1px solid #f0d4df;border-radius:16px;padding:13px;background:#fff}.mal-offer-card.featured{border:2px solid #e6195e;background:linear-gradient(140deg,#fff,#fff5f8)}.mal-offer-card h3{display:flex;justify-content:space-between;gap:8px;margin:0;font-size:15px}.mal-offer-card p{margin:5px 0 0;font-size:12px;color:#78586a;line-height:1.4}.mal-offer-card .price{white-space:nowrap;color:#c2185b;font-weight:850}.mal-offer-next{width:100%;background:#e6195e;color:#fff;padding:13px;border-radius:13px;font-weight:800}.mal-offer-back{background:#fff0f5;color:#9f2453;padding:10px 14px;border-radius:12px}.mal-offer-table{width:100%;border-collapse:collapse;font-size:12px}.mal-offer-table th,.mal-offer-table td{padding:9px 6px;border-bottom:1px solid #f2dce4;text-align:left}.mal-offer-table th{color:#87596f;font-size:11px}.mal-offer-table td:last-child{text-align:center;font-weight:800}.mal-offer-table .yes{color:#15945d}.mal-offer-table .no{color:#b7a4ad}.mal-offer-pay{display:grid;gap:11px}.mal-offer-pay h3{margin:0;font-size:15px}.mal-offer-pay .note{font-size:11px}.mal-offer-pay .wall{margin:0}',
      '.mal-social-visual{position:relative;isolation:isolate;overflow:hidden;flex:none;margin:0;border:1px solid #F3C6D8;border-radius:18px;background:linear-gradient(135deg,#FFE3EE,#fff);box-shadow:0 10px 24px rgba(126,30,68,.14);animation:malSocialEnter .65s cubic-bezier(.2,.8,.2,1) both}.mal-discover-photo-strip .mal-social-visual{flex:0 0 min(68%,245px);height:138px;scroll-snap-align:start}.mal-signup-photos .mal-social-visual{width:108px;height:132px;border-radius:24px}.mal-social-visual img{display:block;width:100%!important;height:100%!important;object-fit:cover;object-position:center;animation:malSocialDrift 15s ease-in-out infinite alternate;will-change:transform}.mal-social-visual figcaption{position:absolute;inset:auto 0 0;z-index:2;display:grid;gap:2px;padding:22px 11px 10px;color:#fff;background:linear-gradient(180deg,transparent,rgba(43,12,27,.78));text-shadow:0 1px 5px rgba(0,0,0,.35)}.mal-social-visual figcaption b{font-size:13px;line-height:1.15}.mal-social-visual figcaption span{font-size:10px;line-height:1.25;opacity:.94}.mal-social-visual.is-unavailable{background:linear-gradient(135deg,#FCE4ED,#fff)}@keyframes malSocialEnter{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}@keyframes malSocialDrift{from{transform:scale(1)}to{transform:scale(1.075) translateY(-2px)}}@media(hover:hover){.mal-social-visual{transition:transform .35s,box-shadow .35s}.mal-social-visual:hover{transform:translateY(-5px);box-shadow:0 16px 32px rgba(126,30,68,.2)}}@media(prefers-reduced-motion:reduce){.mal-social-visual,.mal-social-visual img{animation:none!important;transition:none!important}}',
      '.mal-discover-photo-strip img.mal-portrait-motion,.mal-signup-photos img.mal-portrait-motion{animation:malPortraitDrift 13s ease-in-out infinite alternate;will-change:transform}.mal-discover-photo-strip img.mal-portrait-motion:nth-child(2n){animation-duration:16s}.mal-discover-photo-strip img.mal-portrait-motion:nth-child(3n){animation-delay:-4s}@keyframes malPortraitDrift{from{transform:scale(1) translateY(0)}to{transform:scale(1.08) translateY(-3px)}}.mal-signup-photos-expanded{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}.mal-signup-photos-expanded img{width:100%;height:82px;object-fit:cover;border-radius:12px}',
      'html.mal-low-power .mal-discover-photo-strip{scroll-behavior:smooth!important}html.mal-low-power .mal-social-visual{animation:malSocialEnter .65s cubic-bezier(.2,.8,.2,1) both!important;transition:transform .35s,box-shadow .35s!important;box-shadow:0 10px 24px rgba(126,30,68,.14)!important}html.mal-low-power .mal-social-visual img{animation:malSocialDrift 15s ease-in-out infinite alternate!important;transition:transform .35s!important}html.mal-low-power .mal-gallery-sparkle{animation:malSparkle 2.6s ease-in-out infinite!important}html.mal-low-power .mal-gallery-message-text{transition:opacity .26s ease,transform .26s ease!important}',
      '.mal-discover-photo-strip{display:flex!important;gap:12px!important;overflow-x:auto!important;overflow-y:hidden!important;padding:7px 3px 15px!important;scroll-snap-type:x mandatory;scroll-behavior:smooth;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}.mal-discover-photo-strip::-webkit-scrollbar{display:none}.mal-discover-photo-strip .mal-social-visual{flex:0 0 min(76vw,285px)!important;height:190px!important;scroll-snap-align:start}.mal-discover-photo-strip .mal-social-visual img{height:100%!important}.mal-gallery-message{display:flex;align-items:center;justify-content:center;gap:9px;min-height:44px;margin:0 2px 9px;padding:10px 14px;border:1px solid #f5d4e0;border-radius:14px;background:linear-gradient(110deg,#fff7fa,#fff);color:#9e315b;text-align:center;font:600 13px/1.45 Georgia,serif;box-shadow:0 5px 16px rgba(126,30,68,.06)}.mal-gallery-sparkle{color:#e6195e;font-size:16px;animation:malSparkle 2.6s ease-in-out infinite}.mal-gallery-message-text{opacity:1;transform:translateY(0);transition:opacity .26s ease,transform .26s ease}.mal-gallery-message-text.is-changing{opacity:0;transform:translateY(5px)}@keyframes malSparkle{0%,100%{transform:scale(1) rotate(0);opacity:.75}50%{transform:scale(1.2) rotate(12deg);opacity:1}}@media(min-width:700px){.mal-discover-photo-strip .mal-social-visual{flex-basis:245px;height:210px!important}}@media(prefers-reduced-motion:reduce){.mal-discover-photo-strip{scroll-behavior:auto}.mal-gallery-sparkle{animation:none!important}.mal-gallery-message-text{transition:none!important}}',
      'body.mal-chat-mode{overflow:hidden!important}body.mal-chat-mode>header,body.mal-chat-mode>nav#nav{display:none!important}body.mal-chat-mode main#v{position:fixed!important;top:var(--mal-chat-top,0px)!important;left:0!important;right:0!important;bottom:auto!important;z-index:40!important;display:flex!important;flex-direction:column!important;width:100%!important;height:var(--mal-chat-vh,100dvh)!important;max-height:var(--mal-chat-vh,100dvh)!important;min-height:0!important;margin:0!important;padding:0 0 env(safe-area-inset-bottom,0px)!important;overflow:hidden!important;box-sizing:border-box!important;background:#faf7f9!important}body.mal-chat-mode .chtop{position:relative!important;z-index:5!important;flex:0 0 auto!important;padding:calc(5px + env(safe-area-inset-top,0px)) 10px 7px!important}body.mal-chat-mode .chtop .top{display:flex!important;align-items:center!important;gap:7px!important;min-height:50px!important}body.mal-chat-mode .mal-chat-profile{flex:1 1 auto!important;min-width:0!important;display:flex!important;align-items:center!important;gap:9px!important;padding:3px 4px!important;border:0!important;background:transparent!important;box-shadow:none!important;text-align:left!important}body.mal-chat-mode .mal-chat-profile .av{width:42px!important;height:42px!important;flex:0 0 42px!important}body.mal-chat-mode .mal-chat-profile i{display:none!important}body.mal-chat-mode .chtop .mal-chat-call-action,body.mal-chat-mode .chtop .mal-chat-more{flex:0 0 38px!important;width:38px!important;min-width:38px!important;height:38px!important;min-height:38px!important;padding:0!important;border-radius:50%!important;background:#f9edf2!important;color:#a83b68!important;font-size:19px!important;box-shadow:none!important}body.mal-chat-mode .chtop .mal-chat-call-action:disabled{opacity:.35!important}body.mal-chat-mode .mal-chat-details{display:grid;gap:7px;padding:8px 10px 10px;background:#fff;border-top:1px solid #f1e5eb;max-height:34dvh;overflow:auto}body.mal-chat-mode .mal-chat-details>button{padding:9px 11px;border:1px solid #f0e3e9;border-radius:11px;background:#fff8fb;color:#795b6b;text-align:left;font-weight:650}body.mal-chat-mode .mal-chat-details .mrow{display:flex;flex-wrap:wrap;align-items:center;gap:7px;padding:9px 11px!important;margin:0!important}body.mal-chat-mode .chat{flex:1 1 0!important;min-height:0!important;max-height:none!important;overflow-y:auto!important;overscroll-behavior:contain!important;padding:10px 12px 14px!important}body.mal-chat-mode .sendbar{position:relative!important;bottom:auto!important;left:auto!important;right:auto!important;flex:0 0 auto!important;min-height:58px!important;margin-top:0!important;padding:7px 8px calc(7px + env(safe-area-inset-bottom,0px))!important;z-index:20!important}body.mal-chat-mode .send.chat-composer{display:flex!important;align-items:center!important;gap:5px!important;min-height:46px!important;padding:4px!important;border:1px solid #eadde5!important;border-radius:25px!important;background:#fff!important;box-shadow:0 2px 12px rgba(55,25,42,.06)!important}body.mal-chat-mode .send.chat-composer .chat-tool{flex:0 0 36px!important;width:36px!important;min-width:36px!important;height:36px!important;min-height:36px!important;padding:0!important;border:0!important;border-radius:50%!important;background:transparent!important;color:#98657d!important;box-shadow:none!important;font-size:19px!important}body.mal-chat-mode .send.chat-composer #mi{flex:1 1 auto!important;min-width:0!important;height:38px!important;padding:0 9px!important;border:0!important;border-radius:18px!important;background:transparent!important;box-shadow:none!important;color:#382b32!important;font-size:14px!important}body.mal-chat-mode .send.chat-composer .chat-send{flex:0 0 38px!important;width:38px!important;height:38px!important;min-height:38px!important;padding:0!important;border-radius:50%!important}',
      'body.mal-chat-mode .chat{flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important}',
      'body.mal-chat-mode .sendbar{position:relative!important;bottom:auto!important;left:auto!important;right:auto!important;flex:0 0 auto!important;margin-top:0!important;padding:8px 8px calc(8px + env(safe-area-inset-bottom,0px))!important;z-index:20!important}',
      '.mal-reduced-effects-toggle{display:flex;align-items:center;gap:10px;color:#654b59;font-size:13px;font-weight:650}.mal-reduced-effects-toggle input{width:18px;height:18px;accent-color:#b64c79}html.mal-settings-reduced-effects *{animation:none!important;transition:none!important;box-shadow:none!important;filter:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;scroll-behavior:auto!important}',
      '@media(max-width:420px){.mal-user-menu-trigger{right:10px;top:10px;padding:8px 10px}.mal-user-menu-label{display:none}.mal-notif-panel-head h2{font-size:22px}.mal-signup-photos-expanded img{height:68px}}',
      '@media(prefers-reduced-motion:reduce){.mal-portrait-motion,.mal-notif-panel,.mal-user-notice-toast{animation:none!important;transition:none!important}}',
      '.mal-display-settings{display:grid;gap:9px;padding:14px;border:1px solid #f0d9e2;border-radius:16px;margin-bottom:12px;background:#fff}.mal-display-settings h3{margin:0 0 3px;font-size:15px}.mal-display-settings label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;color:#68495a}.mal-display-settings label b{color:#c2185b;font-size:12px}.mal-display-settings input[type=range]{width:100%;height:26px;accent-color:#d81b60}.mal-display-settings button{padding:9px 12px;border:1px solid #eed5df;border-radius:11px;background:#fff5f8;color:#9b315e;font-size:12px;font-weight:800}',
      'body{font-size:var(--mal-body-font-size,15px)!important}body:not(.mal-chat-mode) main#v p,body:not(.mal-chat-mode) main#v label,body:not(.mal-chat-mode) main#v input,body:not(.mal-chat-mode) main#v select,body:not(.mal-chat-mode) main#v textarea,body:not(.mal-chat-mode) main#v .note,body:not(.mal-chat-mode) main#v .sub{font-size:calc(14px * var(--mal-text-scale,1))!important}body:not(.mal-chat-mode) main#v button{font-size:calc(13px * var(--mal-text-scale,1))}body:not(.mal-chat-mode) main#v .card,body:not(.mal-chat-mode) main#v .box,body:not(.mal-chat-mode) main#v .plan,body:not(.mal-chat-mode) main#v .mal-offer-card{padding:calc(12px * var(--mal-density-scale,1))!important}body.mal-chat-mode .chtop,body.mal-chat-mode .mal-chat-details,body.mal-chat-mode .sendbar,body.mal-chat-mode .mrow{font-size:var(--mal-body-font-size,15px)!important}body.mal-chat-mode .chat .m{font-size:var(--mal-chat-font-size,14px)!important}body.mal-chat-mode .chat .m .tm{font-size:var(--mal-chat-meta-font-size,10px)!important}.mal-profile-card .mal-card-bio,.mal-view-bio{font-size:var(--mal-chat-font-size,14px)!important}.mal-card-cover{height:var(--mal-profile-photo-height,288px)!important}.dph{height:var(--mal-discovery-photo-height,312px)!important}.mal-profile-card{padding:var(--mal-profile-card-padding,10.8px)!important}.mal-profile-card .mal-card-heading{gap:var(--mal-profile-card-gap,9px)!important}.mal-profile-card .acts button{min-height:var(--mal-control-height,37.8px)!important}',
          "/* MALACHITE CHAT — premium rose editorial layer; injected last so it wins over legacy rules */\nbody.mal-chat-mode{--mc-ink:#30232b;--mc-muted:#907c86;--mc-line:#eee3e9;--mc-rose:#a83b68;--mc-rose-deep:#84294f;background:#faf7f9!important;color:var(--mc-ink)!important;font-family:Inter,\"Segoe UI\",system-ui,sans-serif!important;-webkit-font-smoothing:antialiased}\nbody.mal-chat-mode main#v{background:#faf7f9!important}\nbody.mal-chat-mode .chtop{background:rgba(255,255,255,.97)!important;color:var(--mc-ink)!important;border:0!important;border-bottom:1px solid #eee4e9!important;border-radius:0!important;box-shadow:0 5px 22px rgba(54,25,40,.045)!important;backdrop-filter:blur(18px)!important}\nbody.mal-chat-mode .chtop .top>button:not(.mal-chat-profile){background:#fff!important;color:#775b69!important;border:1px solid #eee2e9!important;border-radius:13px!important;box-shadow:0 2px 8px rgba(50,20,38,.04)!important}\nbody.mal-chat-mode .mal-chat-profile .av{border:3px solid #fff!important;box-shadow:0 0 0 1px #e8cbd8,0 3px 10px rgba(65,24,45,.08)!important}\nbody.mal-chat-mode .mal-chat-profile b{color:#30232b!important;font-size:15px!important;font-weight:700!important;letter-spacing:-.035em!important}\nbody.mal-chat-mode .mal-chat-profile small{color:#927e88!important;font-size:11px!important}\nbody.mal-chat-mode .mal-chat-profile small .on2{color:#927e88!important}\nbody.mal-chat-mode .mal-chat-profile small .on2:before{background:#b77b96!important;box-shadow:0 0 0 3px #f7edf2!important}\nbody.mal-chat-mode .chtop .mrow{background:#fff7fa!important;border:1px solid #efdee6!important;border-radius:12px!important;color:#795b6b!important}\nbody.mal-chat-mode .chtop .mrow button{background:#a83b68!important;color:#fff!important;border-radius:9px!important}\nbody.mal-chat-mode .chat{background-color:#faf7f9!important;background-image:radial-gradient(rgba(155,105,130,.12) .65px,transparent .65px)!important;background-size:24px 24px!important;scrollbar-color:#dec8d3 transparent}\nbody.mal-chat-mode .dsep{background:#fff!important;color:#9a8290!important;border:1px solid #eee4e9!important;border-radius:99px!important;padding:6px 13px!important;font-size:10px!important;font-weight:650!important;letter-spacing:.055em!important;box-shadow:0 2px 8px rgba(50,20,38,.035)!important}\nbody.mal-chat-mode .chat .m{padding:12px 15px 9px!important;border:1px solid #eee5ea!important;border-radius:17px!important;background:#fff!important;color:#382b32!important;font-size:14px!important;line-height:1.58!important;font-weight:430!important;box-shadow:0 4px 15px rgba(55,25,42,.05)!important}\nbody.mal-chat-mode .chat .m.in{background:#fff!important;border-color:#eee5ea!important;border-top-left-radius:6px!important}\nbody.mal-chat-mode .chat .m.out{background:linear-gradient(145deg,#f8eaf0,#f1dfe8)!important;border-color:#ead3df!important;color:#382b32!important;border-top-right-radius:6px!important;box-shadow:0 4px 15px rgba(140,50,90,.06)!important}\nbody.mal-chat-mode .chat .m .tm{color:#a08b96!important;font-size:10px!important}\nbody.mal-chat-mode .chat .m.out .msg-status.read{color:#a83b68!important}\nbody.mal-chat-mode .chat .m .pic{display:block;width:min(100%,360px)!important;max-height:420px!important;object-fit:contain!important;background:#f5eef2!important;border:1px solid #eadde5!important;border-radius:12px!important}\nbody.mal-chat-mode .chat .m:has(.pic){padding:7px!important;overflow:hidden!important}\nbody.mal-chat-mode .chat .m video{display:block;width:100%!important;max-width:390px!important;max-height:340px!important;object-fit:contain!important;background:#211a1e!important;border-radius:12px!important}\nbody.mal-chat-mode .chat .m:has(video){padding:7px!important;overflow:hidden!important}\nbody.mal-chat-mode .chat .m .aud{width:min(280px,70vw)!important;height:42px!important}\nbody.mal-chat-mode .chat .m .chat-document{background:#fff9fc!important;border:1px solid #eadde5!important;border-radius:12px!important}\nbody.mal-chat-mode .ice button{background:#fff!important;color:#91375d!important;border:1px solid #ead6e0!important;border-radius:22px!important;font-weight:650!important;box-shadow:0 2px 8px rgba(55,25,42,.04)!important}\nbody.mal-chat-mode .sendbar{background:rgba(255,255,255,.98)!important;border:0!important;border-top:1px solid #eee4e9!important;box-shadow:0 -7px 24px rgba(55,25,42,.04)!important;backdrop-filter:blur(16px)!important}\nbody.mal-chat-mode .sendbar .send>label.btn{background:#fbf5f8!important;color:#92677b!important;border:1px solid #f0e3e9!important;border-radius:14px!important}\nbody.mal-chat-mode .sendbar .send>input{background:#fcfafb!important;color:#382b32!important;border:1px solid #ece1e7!important;border-radius:15px!important}\nbody.mal-chat-mode .sendbar .send>input:focus{background:#fff!important;border-color:#d7a4ba!important;box-shadow:0 0 0 3px rgba(168,59,104,.09)!important}\nbody.mal-chat-mode .sendbar .send>input::placeholder{color:#ad9aa4!important}\nbody.mal-chat-mode .sendbar .send>button,body.mal-chat-mode .sendbar .send>button.chat-send{background:linear-gradient(145deg,#b64c79,#91345f)!important;color:#fff!important;border-radius:15px!important;box-shadow:0 5px 14px rgba(150,48,90,.22)!important}\nbody.mal-chat-mode .reply-preview{background:#fff!important;border:1px solid #eee1e8!important;border-left:3px solid #a83b68!important;border-radius:12px!important}\nbody.mal-chat-mode .reply-preview b{color:#91345f!important}\nbody.mal-chat-mode .recbar{background:#fff!important;border-top:1px solid #eee4e9!important}\nbody.mal-chat-mode .msg-action-backdrop{background:rgba(38,22,32,.36)!important;backdrop-filter:blur(5px)!important}\nbody.mal-chat-mode .msg-action-sheet{background:#fff!important;border:1px solid #eee1e8!important;border-radius:22px 22px 0 0!important;box-shadow:0 -15px 45px rgba(42,20,32,.15)!important}\nbody.mal-chat-mode .msg-action-grip{background:#dfcbd5!important}\nbody.mal-chat-mode .msg-action-quote{background:#fcf6f9!important;border:1px solid #f0e3e9!important;border-radius:12px!important}\nbody.mal-chat-mode .msg-action-buttons button,body.mal-chat-mode .chat-attach-menu button{background:#fcf8fa!important;color:#715363!important;border:1px solid #eee2e9!important;border-radius:12px!important}\nbody.mal-chat-mode .chat-attach-menu{background:#fff!important;border:1px solid #eee2e9!important;border-radius:17px!important;box-shadow:0 14px 38px rgba(54,25,39,.12)!important}\nbody.mal-chat-mode .chat-emoji-panel{background:#fff!important;border:1px solid #eee2e9!important;border-radius:16px!important}\nbody.mal-chat-mode .callbtn{background:#fff!important;color:#a43d68!important;border:1px solid #ead6e0!important;border-radius:11px!important}\n@media(max-width:420px){body.mal-chat-mode .chat .m{max-width:89%!important;padding:10px 12px 8px!important;font-size:13.5px!important}body.mal-chat-mode .chat .m .pic{max-height:340px!important}body.mal-chat-mode .chat .m video{max-height:270px!important}}\n@media(prefers-reduced-motion:reduce){body.mal-chat-mode *{animation:none!important;transition:none!important}}",
      '.mal-social-visual,.mal-social-visual img,.mal-gallery-sparkle,.mal-gallery-message-text{animation:none!important;transition:none!important;will-change:auto!important;transform:none!important}.mal-social-visual{box-shadow:0 4px 14px rgba(60,30,45,.07)!important;border-color:#eee1e8!important}.mal-social-visual:hover{transform:none!important;box-shadow:0 4px 14px rgba(60,30,45,.07)!important}.mal-settings-group{padding:12px!important;border-radius:14px!important;margin-bottom:10px!important}.mal-settings-group h3{font-size:14px!important}.mal-settings-group p,.mal-settings-group label{font-size:12px!important;line-height:1.5!important}.mal-settings-group>button{min-height:40px!important;padding:9px 11px!important;font-size:12px!important}.mal-notif-panel-head h2{font-size:22px!important}.mal-notif-tabs button{font-size:11px!important;padding:9px 4px!important}',
      'body{font-size:var(--mal-body-font-size,15px)!important}body.mal-chat-mode .chtop,body.mal-chat-mode .mal-chat-details,body.mal-chat-mode .sendbar,body.mal-chat-mode .mrow{font-size:var(--mal-body-font-size,15px)!important}body.mal-chat-mode .chat .m{font-size:var(--mal-chat-font-size,14px)!important}body.mal-chat-mode .chat .m .tm{font-size:var(--mal-chat-meta-font-size,10px)!important}body.mal-chat-mode .sendbar .send>input{font-size:var(--mal-chat-font-size,14px)!important}body:not(.mal-chat-mode)>header #malRefreshTrigger,body:not(.mal-chat-mode)>header #malUserMenuTrigger{position:static!important;left:auto!important;right:auto!important;top:auto!important;transform:none!important;margin:0!important}.mal-card-cover{height:var(--mal-profile-photo-height,288px)!important}.dph{height:var(--mal-discovery-photo-height,312px)!important}',
].join('');
    document.head.appendChild(style);
    var chatStyle = document.createElement('style');
    chatStyle.textContent = [
      '.mal-chat-list-page{display:grid;gap:14px;padding:4px 0 18px}',
      '.mal-chat-list-head{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:10px 2px 2px}',
      '.mal-chat-list-head h1{margin:3px 0 4px;font-size:clamp(25px,7vw,32px);letter-spacing:-.045em;color:#351d2a}',
      '.mal-chat-list-head p{margin:0;color:#907b86;font-size:13px}',
      '.mal-chat-new{width:44px;height:44px;border:0;border-radius:15px;background:linear-gradient(145deg,#d81b60,#ef5b91);color:#fff;font-size:28px;box-shadow:0 7px 18px #d81b6030}',
      '.mal-chat-search{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 13px;border:1px solid #eee0e7;border-radius:16px;background:#fff;color:#9c8491}',
      '.mal-chat-search>span{font-size:22px}.mal-chat-search input{flex:1;min-width:0;border:0!important;outline:0!important;background:transparent!important;box-shadow:none!important;color:#382a32!important;font-size:14px!important}.mal-chat-search button{border:0;background:transparent;color:#a58d99;font-size:20px}',
      '.mal-chat-list-filters{display:flex;gap:8px}.mal-chat-list-filter{padding:8px 15px;border:1px solid #eadbe3;border-radius:99px;background:#fff;color:#826b78;font-size:12px;font-weight:700}.mal-chat-list-filter.active{background:#f8e8ef;border-color:#e5bfd0;color:#96395f}',
      '.mal-chat-conversations{display:grid;gap:0;margin:0!important;border-top:1px solid #f0e6eb}',
      '.mal-conversation-row{display:flex!important;align-items:center;gap:12px;width:100%;min-height:78px;padding:12px 5px!important;border:0!important;border-bottom:1px solid #f0e6eb!important;border-radius:0!important;background:transparent!important;text-align:left;box-shadow:none!important;color:#362630!important}',
      '.mal-conversation-row[hidden]{display:none!important}.mal-conversation-row .conv-avatar{flex:0 0 54px;width:54px;height:54px}.mal-conversation-row .av{width:54px;height:54px;border-radius:50%;overflow:hidden}',
      '.mal-conversation-row .cb2{flex:1;min-width:0}.mal-conversation-row .cn{display:flex;align-items:center;justify-content:space-between;gap:10px}.mal-conversation-row .cn b{font-size:14px;font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mal-conversation-row .ct{flex:0 0 auto;color:#9b8791;font-size:11px}.mal-conversation-row .cm{display:flex;align-items:center;gap:7px;margin-top:5px;color:#8e7b85;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mal-conversation-row.un .cn b{color:#321b29}.mal-conversation-row.un .cm{color:#5e4854;font-weight:650}.mal-conversation-row .bd2{margin-left:auto;flex:0 0 auto}',
      '.mal-conversation-chevron{color:#c3aab7;font-size:24px}.mal-chat-empty,.mal-chat-no-results{padding:38px 18px;text-align:center;color:#8f7a85}.mal-chat-empty>span{display:grid;place-items:center;width:54px;height:54px;margin:0 auto 12px;border-radius:18px;background:#f8eaf0;color:#b64c79;font-size:30px}.mal-chat-empty b{display:block;color:#432c38;font-size:16px}.mal-chat-empty p{font-size:13px;line-height:1.5}.mal-chat-empty .b1{margin-top:8px}',
      'body.mal-chat-mode .chtop .mal-chat-call-action{min-width:38px;min-height:38px;padding:0 9px!important;border-radius:12px!important;background:#f9edf2!important;color:#a83b68!important;font-size:18px!important}.mal-chat-mode .chtop .mal-chat-call-action:disabled{opacity:.38;cursor:not-allowed}.mal-chat-mode .chtop .mal-chat-call-action:not(:disabled){box-shadow:0 3px 9px rgba(168,59,104,.12)!important}',
      'body.mal-chat-mode .chat .m{position:relative;padding-right:38px!important}.msg-more{position:absolute;top:5px;right:5px;display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:#ffffffb8;color:#9a7b8b;font-size:20px;line-height:1;opacity:.82;cursor:pointer}.chat .m.out .msg-more{background:#f7e9ef;color:#8d4866}.msg-more:focus-visible{outline:2px solid #b64c79;outline-offset:2px}',
      '.mal-settings-intro{padding:4px 2px 8px}.mal-settings-intro h3{margin:5px 0;font-size:22px;color:#382330}.mal-settings-intro p{margin:0;color:#8d7783;font-size:13px;line-height:1.5}.mal-settings-group{display:grid;gap:9px;padding:14px;margin:0 0 10px;border:1px solid #f0e2e9;border-radius:16px;background:#fff}.mal-settings-group h3{margin:0;color:#543445;font-size:14px}.mal-settings-group p{margin:0;color:#907b86;font-size:12px;line-height:1.5}.mal-settings-group>button{display:flex;align-items:center;justify-content:space-between;width:100%;padding:10px 12px;border:1px solid #f0e2e9;border-radius:12px;background:#fff9fc;color:#75485e;text-align:left;font-size:13px;font-weight:700}.mal-settings-group>button span{font-size:20px;color:#c18da6}.mal-settings-group select{width:100%;padding:11px 12px;border:1px solid #eadbe3;border-radius:12px;background:#fff;color:#543445;font-size:13px}',
      '@media(max-width:420px){.mal-chat-list-head h1{font-size:27px}.mal-conversation-row{min-height:72px}.mal-conversation-row .conv-avatar,.mal-conversation-row .av{width:50px;height:50px;flex-basis:50px}}',
      '@media(prefers-reduced-motion:reduce){.mal-chat-list-page *,.msg-more{transition:none!important;animation:none!important}}'
    ].join('');
    document.head.appendChild(chatStyle);
  }

  window.malSetPaymentNumber = function () {
    var selector = document.getElementById('malOperator');
    var target = document.getElementById('malPayNumber');
    if (!selector || !target) return;
    var orange = selector.value === 'orange';
    var number = orange ? (window.ORANGE || '') : (window.NUM || '');
    target.textContent = (orange ? 'Orange Money : ' : 'Airtel Money : ') + (number || 'Numéro non configuré');
  };

  window.malSetOfferPage = function (page) {
    if (Number(page) === 3 && window.MAL_PAYMENTS_ENABLED !== true) page = 2;
    offerPage = Math.max(1, Math.min(3, Number(page) || 1));
    if (typeof window.draw === 'function') window.draw(true);
    if (offerPage === 3 && typeof window.loadMyPayments === 'function') window.setTimeout(window.loadMyPayments, 0);
  };

  function renderOffers() {
    var paymentsEnabled = window.MAL_PAYMENTS_ENABLED === true;
    if (typeof window.refreshOfferPremiumStatus === 'function') window.refreshOfferPremiumStatus();
    var user = currentUser();
    var status = window.st && user && window.st[user.id] ? window.st[user.id] : {};
    var premiumActive = !!(status.premium_until && new Date(status.premium_until).getTime() > Date.now());
    var airtel = window.NUM || '';
    var orange = window.ORANGE || '';
    var steps = '<div class="mal-offer-steps">' +
      [1, 2, 3].map(function (page) {
        var label = page === 1 ? 'Découvrir' : page === 2 ? 'Comparer' : paymentsEnabled ? 'Souscrire' : 'Fermé';
        var disabled = page === 3 && !paymentsEnabled;
        return '<button type="button" ' + (disabled ? 'disabled ' : '') + 'class="' + (offerPage === page ? 'active' : '') + '" onclick="malSetOfferPage(' + page + ')">' + page + '. ' + label + '</button>';
      }).join('') + '</div>';
    var intro = '<div class="mal-offer-intro"><div><span class="ml-auth-kicker">MALACHITE · OFFRES</span><h2>' +
      (offerPage === 1 ? 'Choisis ton expérience.' : offerPage === 2 ? 'Compare en un coup d’œil.' : paymentsEnabled ? 'Finalise ton paiement.' : 'Les paiements sont temporairement suspendus.') +
      '</h2><p>' + (offerPage === 1 ? 'Des avantages simples, sans texte inutile.' : offerPage === 2 ? 'Les différences essentielles entre les offres.' : 'Envoie ton paiement et conserve ta référence.') + '</p></div></div>';
    var body = '';
    if (offerPage === 1) {
      var premiumPriceLabel = premiumActive ? 'Déjà actif' : paymentsEnabled ? '2 USD / 30 jours' : 'Souscription suspendue';
      var premiumCopy = paymentsEnabled ? 'Tout inclus pendant 30 jours : messages sans quota, rendez-vous illimités, appels audio et vidéo illimités, Boost, Malachite Rencontre et Spotlight, sans achat supplémentaire.' : 'Les nouvelles souscriptions et les renouvellements sont temporairement fermés. Les avantages déjà actifs restent valables jusqu’à leur expiration. Ne transfère aucun argent.';
      var boostPriceLabel = paymentsEnabled ? '0,40 USD / 30 jours' : 'Indisponible temporairement';
      var boostCopy = paymentsEnabled ? 'Ton profil remonte en priorité dans Découvrir.' : 'Option temporairement suspendue. Incluse avec Premium actif. Ne transfère aucun argent.';
      var callPassCard = premiumActive
        ? '<article class="mal-offer-card"><h3>Appels audio et vidéo</h3><p>Déjà inclus dans ton Premium actif.</p></article>'
        : paymentsEnabled
          ? '<article class="mal-offer-card"><h3>Pass Appels <span class="price">1 USD / 7 jours</span></h3><p>Appels audio et vidéo avec tes matchs pendant 7 jours.</p></article>'
          : '<article class="mal-offer-card"><h3>Pass Appels indisponible</h3><p>Les appels sont inclus sans limite avec Premium actif. Aucun Pass Appels ne peut être acheté pour le moment.</p></article>';
      body = '<div class="mal-offer-grid">' +
        '<article class="mal-offer-card"><h3>Gratuit <span class="price">0 USD</span></h3><p>Découvrir, aimer et discuter avec tes matchs.</p></article>' +
        '<article class="mal-offer-card featured"><h3>Premium <span class="price">' + premiumPriceLabel + '</span></h3><p>' + premiumCopy + '</p></article>' +
        '<article class="mal-offer-card"><h3>Boost <span class="price">' + boostPriceLabel + '</span></h3><p>' + boostCopy + '</p></article>' +
        callPassCard +
        '</div><button type="button" class="mal-offer-next" onclick="malSetOfferPage(2)">Comparer les avantages →</button>';
    } else if (offerPage === 2) {
      body = '<div class="mal-offer-card"><table class="mal-offer-table"><thead><tr><th>Avantage</th><th>Gratuit</th><th>Premium</th></tr></thead><tbody>' +
        '<tr><td>Découvrir et aimer</td><td class="yes">✓</td><td class="yes">✓</td></tr>' +
        '<tr><td>Nouvelles conversations</td><td>15 / jour</td><td class="yes">Illimitées</td></tr>' +
        '<tr><td>Rendez-vous</td><td>1 / semaine</td><td class="yes">Illimités</td></tr>' +
        '<tr><td>Appels audio et vidéo</td><td class="no">Pass séparé</td><td class="yes">Inclus</td></tr>' +
        '<tr><td>Boost de visibilité</td><td>Option payante</td><td class="yes">Inclus</td></tr>' +
        '<tr><td>Malachite Rencontre</td><td>Option payante</td><td class="yes">Inclus</td></tr>' +
        '<tr><td>Spotlight</td><td>Non inclus</td><td class="yes">Inclus</td></tr>' +
        '</tbody></table></div><div class="mal-offer-card"><h3>Options à la carte</h3><p>' + (paymentsEnabled ? 'Boost : 0,40 USD / 30 jours · Malachite Rencontre : 0,75 USD / 7 jours, 2 USD / 30 jours ou 5 USD / 90 jours · Spotlight inclus dans Premium · Pass Appels : 1 USD / 7 jours.' : 'Les options payantes sont temporairement indisponibles. Les coordonnées des matchs restent incluses avec un Premium déjà actif. Ne transfère aucun argent.') + '</p></div>' +
        (paymentsEnabled ? '<button type="button" class="mal-offer-next" onclick="malSetOfferPage(3)">Choisir et payer →</button>' : '<button type="button" class="mal-offer-next" disabled>Paiements temporairement suspendus</button>');
    } else if (window.MAL_PAYMENTS_ENABLED !== true) {
      body = '<div class="mal-offer-card"><h3>Paiements temporairement désactivés</h3><p>Ne transfère aucun argent. Les numéros de réception et les modalités seront confirmés avant l’ouverture.</p></div>';
    } else {
      var callOption = premiumActive || !paymentsEnabled ? '' : '<option value="Appels">Pass Appels — 1 USD / 7 jours</option>';
      body = '<div class="mal-offer-pay"><div class="mal-offer-card"><h3>Numéro destinataire</h3>' +
        '<p id="malPayNumber">Airtel Money : ' + (airtel ? esc(airtel) : 'Numéro non configuré') + '</p>' +
        '<p class="note">Le numéro change selon le réseau choisi.</p>' +
        '</div><div class="box list"><label>Offre<select id="of"><option value="Premium">Premium — 2 USD / 30 jours</option>' + callOption +
        '<option value="Boost">Boost — 0,40 USD / 30 jours</option></select></label>' +
        '<label>Moyen de paiement<select id="malOperator" onchange="malSetPaymentNumber()"><option value="airtel">Airtel Money</option><option value="orange">Orange Money</option></select></label>' +
        '<p class="note">Effectue le transfert au numéro affiché, puis saisis la référence exacte du SMS et joins le reçu.</p>' +
        '<label>Référence du transfert<input id="cd" maxlength="100" autocomplete="off" placeholder="Référence exacte du SMS"></label>' +
        '<label>Capture du SMS de confirmation de paiement<input id="malReceipt" type="file" accept="image/jpeg,image/png,image/webp"></label><p class="note">Après le paiement : ouvre le SMS de confirmation et fais une capture d’écran où l’on voit clairement le paiement, le montant et la référence. Image JPEG, PNG ou WebP, 5 Mo maximum.</p>' +
        '<button class="b1 big" id="malSubmitPayment" type="button" onclick="pay()">Soumettre ma demande</button>' +
        '<div class="note" id="pm" aria-live="polite">Activation après vérification du paiement.</div></div>' +
        '<section id="malPaymentHistory"><h3>Suivi de mes demandes</h3><p class="note">Chargement…</p></section></div>';
    }
    return '<section class="mal-offer-wizard">' + intro + steps + body +
      (offerPage > 1 ? '<button type="button" class="mal-offer-back" onclick="malSetOfferPage(' + (offerPage - 1) + ')">← Retour</button>' : '') +
      '</section>';
  }
  window.offres = renderOffers;

  var oldDraw = window.draw;
  if (typeof oldDraw === 'function') {
    window.draw = function () {
      var result = oldDraw.apply(this, arguments);
      ensureBell();
      injectStyles();
      enhancePortraits();
      if (document.body.classList.contains('mal-chat-mode')) syncChatViewport();
      else {
        var root = document.querySelector('main#v');
        if (root) { root.style.removeProperty('height'); root.style.removeProperty('max-height'); root.style.removeProperty('padding-bottom'); }
      }
      return result;
    };
  }

  var oldGo = window.go;
  if (typeof oldGo === 'function') {
    window.go = function (tab) {
      if (tab === 'offres') offerPage = 1;
      return oldGo.apply(this, arguments);
    };
  }

  var oldSub = window.sub;
  if (typeof oldSub === 'function') {
    window.sub = function () {
      var result = oldSub.apply(this, arguments);
      window.setTimeout(function () { refreshInbox(false); if (pendingNotificationId || pendingNotificationsPanel) processNotificationDeepLink(); }, 0);
      return result;
    };
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncChatViewport);
    window.visualViewport.addEventListener('scroll', syncChatViewport);
  }
  window.addEventListener('resize', syncChatViewport);
  window.addEventListener('resize', applyDisplaySettings);
  document.addEventListener('focusin', function (event) {
    if (event.target && event.target.id === 'mi') window.setTimeout(syncChatViewport, 80);
  });
  document.addEventListener('focusout', function (event) {
    if (event.target && event.target.id === 'mi') window.setTimeout(syncChatViewport, 120);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeInbox();
  });

  applyDisplaySettings();
  injectStyles();
  ensureBell();
  enhancePortraits();
  // Le contenu Découvrir est recréé après connexion et lors des changements d’écran.
  // Observer ces rendus permet d’activer le carrousel même si la galerie n’existait pas au premier chargement.
  if (document.body && typeof MutationObserver !== 'undefined') {
    var gallerySelector = '.mal-discover-photo-strip:not([data-mal-ux-expanded="1"]),.mal-signup-photos:not([data-mal-ux-expanded="1"])';
    var galleryScanScheduled = false;
    var galleryObserver = new MutationObserver(function (records) {
      var found = false;
      for (var i = 0; i < records.length && !found; i++) {
        var nodes = records[i].addedNodes;
        for (var j = 0; j < nodes.length; j++) {
          var node = nodes[j];
          if (node.nodeType !== 1) continue;
          if ((node.matches && node.matches(gallerySelector)) ||
              (node.querySelector && node.querySelector(gallerySelector))) {
            found = true;
            break;
          }
        }
      }
      if (found && !galleryScanScheduled) {
        galleryScanScheduled = true;
        var schedule = window.requestAnimationFrame || function (callback) { window.setTimeout(callback, 16); };
        schedule(function () {
          galleryScanScheduled = false;
          enhancePortraits();
        });
      }
    });
    galleryObserver.observe(document.body, { childList: true, subtree: true });
  }
  if (currentUser()) refreshInbox(true);
  // Respect the inbox cache: the 30s wake-up must not force two database reads each time.
  window.setInterval(function () { if (!document.hidden && currentUser()) refreshInbox(false); }, 30000);
  window.addEventListener('pageshow', function () { if (currentUser()) ensureBell(); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && currentUser()) { ensureBell(); refreshInbox(true); }
  });
  var pendingNotificationId = new URLSearchParams(window.location.search).get('openNotification');
  var pendingNotificationsPanel = new URLSearchParams(window.location.search).has('openNotifications');
  async function processNotificationDeepLink() {
    if (!currentUser()) return;
    if (pendingNotificationId) {
      await refreshInbox(true);
      await openNotification(pendingNotificationId);
      pendingNotificationId = null;
      try { var clean = new URL(window.location.href); clean.searchParams.delete('openNotification'); window.history.replaceState({}, '', clean.pathname + clean.search + clean.hash); } catch (_) {}
    } else if (pendingNotificationsPanel) {
      openInbox('notifications');
      pendingNotificationsPanel = false;
    }
  }
  window.malProcessNotificationDeepLink = processNotificationDeepLink;
  if (currentUser()) window.setTimeout(processNotificationDeepLink, 250);
})();
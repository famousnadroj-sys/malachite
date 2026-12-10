(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MalCallRuntime=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  function chooseAlternateAudioOutput(devices,currentDeviceId){
    var outputs=(Array.isArray(devices)?devices:[]).filter(function(device){
      return device&&typeof device.deviceId==='string'&&device.deviceId&&device.deviceId!=='default';
    });
    if(outputs.length<2)return null;
    var current=outputs.find(function(device){return device.deviceId===currentDeviceId})||null;
    var speaker=outputs.find(function(device){return /speaker|loudspeaker|haut.?parleur/i.test(String(device.label||''))})||null;
    var earpiece=outputs.find(function(device){return /earpiece|receiver|écouteur interne/i.test(String(device.label||''))})||null;
    if(current&&speaker&&current.deviceId===speaker.deviceId&&earpiece)return earpiece;
    if(current&&earpiece&&current.deviceId===earpiece.deviceId&&speaker)return speaker;
    if(!current&&speaker)return speaker;
    var index=outputs.findIndex(function(device){return device.deviceId===currentDeviceId});
    return outputs[(index+1+outputs.length)%outputs.length];
  }
  function jaasAppIdFromRoomName(roomName){
    if(typeof roomName!=='string')throw new TypeError('JaaS roomName must be a string');
    var parts=roomName.split('/');
    if(parts.length!==2||!/^vpaas-magic-cookie-[a-f0-9]{32}$/i.test(parts[0])||!/^Malachite-[a-f0-9]{32}$/i.test(parts[1])){
      throw new Error('Invalid Malachite JaaS roomName');
    }
    return parts[0];
  }
  function jaasApiScriptUrl(appId){
    if(typeof appId!=='string'||!/^vpaas-magic-cookie-[a-f0-9]{32}$/i.test(appId)){
      throw new Error('Invalid JaaS AppID');
    }
    return 'https://8x8.vc/'+appId+'/external_api.js';
  }
  function classifyMediaState(permission,available,muted){
    if(permission==='denied')return 'permission-denied';
    if(available===false&&permission==='granted')return 'device-unavailable';
    if(available===false)return 'permission-pending-or-initializing';
    if(muted===true)return 'muted';
    return 'ready';
  }
  function classifyLocalTransport(muted,available,uploadBitrate){
    if(muted===true)return 'muted';
    if(available!==true)return 'unavailable';
    if(typeof uploadBitrate==='number'&&Number.isFinite(uploadBitrate)&&uploadBitrate>0)return 'sending';
    return 'awaiting-rtp';
  }
  function classifyRemoteTransport(downloadBitrate,decodedFrames){
    if((typeof downloadBitrate==='number'&&Number.isFinite(downloadBitrate)&&downloadBitrate>0)||(typeof decodedFrames==='number'&&Number.isFinite(decodedFrames)&&decodedFrames>0))return 'received';
    return 'awaiting-rtp';
  }
  function isMediaStatsFresh(updatedAt,now,maxAgeMs){
    if(typeof updatedAt!=='number'||!Number.isFinite(updatedAt)||updatedAt<=0)return false;
    now=typeof now==='number'&&Number.isFinite(now)?now:Date.now();
    maxAgeMs=typeof maxAgeMs==='number'&&Number.isFinite(maxAgeMs)&&maxAgeMs>=0?maxAgeMs:7000;
    var age=now-updatedAt;
    return age>=0&&age<=maxAgeMs;
  }
  function withTimeout(operation,timeoutMs,message){
    timeoutMs=typeof timeoutMs==='number'&&Number.isFinite(timeoutMs)&&timeoutMs>0?timeoutMs:3000;
    return new Promise(function(resolve,reject){
      var settled=false,timer=setTimeout(function(){
        if(settled)return;
        settled=true;
        reject(new Error(message||'Operation timed out'));
      },timeoutMs);
      Promise.resolve().then(function(){
        return typeof operation==='function'?operation():operation;
      }).then(function(value){
        if(settled)return;
        settled=true;clearTimeout(timer);resolve(value);
      },function(error){
        if(settled)return;
        settled=true;clearTimeout(timer);reject(error);
      });
    });
  }
  async function ensureMediaUnmuted(readMuted,unmute,waitForUnmuted,shouldProceed,timeoutMs){
    timeoutMs=typeof timeoutMs==='number'&&Number.isFinite(timeoutMs)&&timeoutMs>0?timeoutMs:3000;
    if(typeof shouldProceed==='function'&&!shouldProceed())return 'manual-change';
    var muted=await withTimeout(readMuted,timeoutMs,'Microphone state read timed out');
    if(muted===false)return 'already-unmuted';
    if(muted!==true)throw new Error('Microphone mute state is unavailable');
    if(typeof shouldProceed==='function'&&!shouldProceed())return 'manual-change';
    await withTimeout(unmute,timeoutMs,'Microphone unmute command timed out');
    if(typeof shouldProceed==='function'&&!shouldProceed())return 'manual-change';
    var confirmed=await withTimeout(waitForUnmuted,timeoutMs,'Microphone unmute confirmation timed out');
    if(confirmed!==true)throw new Error('Microphone unmute state was not confirmed');
    return 'unmuted';
  }
  function waitForMediaMuteState(readState,subscribe,desired,timeoutMs,pollMs){
    if(typeof readState!=='function')return Promise.resolve(false);
    timeoutMs=typeof timeoutMs==='number'&&Number.isFinite(timeoutMs)&&timeoutMs>0?timeoutMs:3000;
    pollMs=typeof pollMs==='number'&&Number.isFinite(pollMs)&&pollMs>0?pollMs:120;
    return new Promise(function(resolve){
      var settled=false,checking=false,interval=null,timeout=null,unsubscribe=null;
      function finish(confirmed){
        if(settled)return;
        settled=true;
        if(interval!==null)clearInterval(interval);
        if(timeout!==null)clearTimeout(timeout);
        if(typeof unsubscribe==='function'){try{unsubscribe()}catch(error){}}
        resolve(confirmed);
      }
      function check(){
        if(settled||checking)return;
        checking=true;
        Promise.resolve().then(readState).then(function(state){
          if(state===desired)finish(true);
        }).catch(function(){}).finally(function(){checking=false});
      }
      if(typeof subscribe==='function'){try{unsubscribe=subscribe(check)}catch(error){}}
      interval=setInterval(check,pollMs);
      timeout=setTimeout(function(){finish(false)},timeoutMs);
      check();
    });
  }

  return {chooseAlternateAudioOutput:chooseAlternateAudioOutput,jaasAppIdFromRoomName:jaasAppIdFromRoomName,jaasApiScriptUrl:jaasApiScriptUrl,classifyMediaState:classifyMediaState,classifyLocalTransport:classifyLocalTransport,classifyRemoteTransport:classifyRemoteTransport,isMediaStatsFresh:isMediaStatsFresh,withTimeout:withTimeout,waitForMediaMuteState:waitForMediaMuteState,ensureMediaUnmuted:ensureMediaUnmuted};
});

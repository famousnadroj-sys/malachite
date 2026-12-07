(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MalCallRuntime=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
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
  return {jaasAppIdFromRoomName:jaasAppIdFromRoomName,jaasApiScriptUrl:jaasApiScriptUrl,classifyMediaState:classifyMediaState,classifyLocalTransport:classifyLocalTransport,classifyRemoteTransport:classifyRemoteTransport,isMediaStatsFresh:isMediaStatsFresh};
});

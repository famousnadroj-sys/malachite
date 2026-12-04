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
  return {jaasAppIdFromRoomName:jaasAppIdFromRoomName,jaasApiScriptUrl:jaasApiScriptUrl,classifyMediaState:classifyMediaState};
});

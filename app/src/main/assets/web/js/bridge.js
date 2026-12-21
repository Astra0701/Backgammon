/* Kotlin contract.
   Register: webView.addJavascriptInterface(obj, "AndroidNard") with @JavascriptInterface methods
   matching the names below; all args are Strings. Load only bundled assets (WebViewAssetLoader).
   Kotlin -> JS: evaluateJavascript("window.onNardEvent(<json>)")
     {type:"state", state:{points:[24 x null|{c:"w"|"b",n}], bar:{w,b}, off:{w,b}, turn:"w"|"b",
       dice:[..remaining], legal:{"<from>":[to,..]}}}      from: 0-23|"bar", to: 0-23|"off"
     {type:"dice", values:[a,b]}  {type:"room", code}  {type:"status", target:"host"|"join", text} */
(function(){
  const native = () => window.AndroidNard;
  function call(name, ...args){
    try{
      if(native() && typeof native()[name]==='function'){ native()[name](...args.map(String)); return true; }
    }catch(e){ console.warn('Bridge', name, e); }
    return false;
  }
  window.onNardEvent = d => {
    try{ window.dispatchEvent(new CustomEvent('nard',{detail: typeof d==='string'?JSON.parse(d):d})); }
    catch(e){ console.warn(e); }
  };
  window.NardBridge = {
    get isNative(){ return !!native(); },
    /** mode: ai|local|lan */ startGame:(mode,difficulty='') => call('startGame',mode,difficulty),
    /** Result arrives as a "dice" event. */ rollDice:() => call('rollDice'),
    /** Kotlin validates, then sends "state". */ requestMove:(from,to) => call('requestMove',from,to),
    requestUndo:() => call('requestUndo'),
    /** Returns parsed state, or null without Kotlin. */
    getGameState(){ try{ return native()?JSON.parse(native().getGameState()):null; }catch(e){ return null; } },
    createRoom:() => call('createRoom'),
    joinRoom:code => call('joinRoom',code),
    sendGameAction:action => call('sendGameAction',JSON.stringify(action))
  };
})();

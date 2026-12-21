import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const match=/<script id="malachite-dependency-loader">([\s\S]*?)<\/script>/.exec(html);
assert.ok(match,"dependency loader must exist");
const source=match[1];
function run(readyState){const appended=[],listeners=[],timers=[];const document={readyState,head:{appendChild:n=>appended.push(n)},createElement:()=>({set src(v){this._src=v},get src(){return this._src}}),addEventListener:(type,fn)=>{if(type==="DOMContentLoaded")listeners.push(fn)}};const window={supabase:{createClient(){}},addEventListener(){},setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length},clearTimeout(){},malShowStartupRecovery(){}};window.window=window;vm.runInNewContext(source,{document,window,console});return {appended,listeners,timers};}
const cores=a=>a.filter(n=>/app-core\.js/.test(n.src));
test("app-core waits until deferred scripts have completed DOM parsing",()=>{const c=run("loading");assert.equal(c.timers.some(t=>t.ms===6000),true);assert.equal(cores(c.appended).length,0);c.listeners[0]();});
test("the 6-second failsafe can release startup if DOMContentLoaded never fires",()=>{const c=run("loading");assert.equal(cores(c.appended).length,0);const t=c.timers.find(x=>x.ms===6000);assert.ok(t);t.fn();});
test("already parsed documents do not wait for a DOM event",()=>{const c=run("complete");assert.equal(c.timers.length,0);});

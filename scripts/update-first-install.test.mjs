import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const app=readFileSync(new URL("../app-core.js",import.meta.url),"utf8");
function extract(source,signature){const start=source.indexOf(signature);assert.ok(start>=0,signature+" must exist");let depth=0,seen=false;for(let i=start;i<source.length;i++){if(source[i]==="{"){depth++;seen=true;}else if(source[i]==="}"){depth--;if(seen&&depth===0)return source.slice(start,i+1);}}throw new Error("unterminated function");}
const decide=navigator=>vm.runInNewContext("("+extract(app,"function malShouldShowUpdateProgress()")+")()",{navigator});
test("first visit without a controlling service worker suppresses update progress",()=>assert.equal(decide({serviceWorker:{controller:null}}),false));
test("an installed controlled client may show update progress",()=>assert.equal(decide({serviceWorker:{controller:{state:"activated"}}}),true));
test("browsers without service workers suppress update progress safely",()=>assert.equal(decide({}),false));
test("progress messages are gated by the first-install decision",()=>assert.match(app,/data.type!=='MAL_UPDATE_PROGRESS'\|\|!malShouldShowUpdateProgress\(\)\)return;/));

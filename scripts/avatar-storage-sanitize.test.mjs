import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const app=readFileSync(new URL("../app-core.js",import.meta.url),"utf8");
function extract(source,signature){const start=source.indexOf(signature);assert.ok(start>=0,signature+" must exist");let depth=0,seen=false;for(let i=start;i<source.length;i++){if(source[i]==="{"){depth++;seen=true;}else if(source[i]==="}"){depth--;if(seen&&depth===0)return source.slice(start,i+1);}}throw new Error("unterminated function");}
const sanitize=vm.runInNewContext("("+extract(app,"function malAvatarForStorage(avatar)")+")");
test("signed runtime imageUrl is excluded from persisted avatar data",()=>{const live={type:"humanforge-3d",imagePath:"uid/avatar.png",imageUrl:"https://example.invalid/signed?token=secret",config:{skin:2}};assert.deepEqual(JSON.parse(JSON.stringify(sanitize(live))),{type:"humanforge-3d",imagePath:"uid/avatar.png",config:{skin:2}});assert.ok(live.imageUrl);});
test("invalid avatar values become an empty object",()=>{for(const value of [null,undefined,"x",7,[]])assert.deepEqual(JSON.parse(JSON.stringify(sanitize(value))),{});});
test("profile save uses the sanitized avatar payload",()=>{assert.match(app,/var avatarForSave=malAvatarForStorage\(/);assert.match(app,/avatar:avatarForSave/);});

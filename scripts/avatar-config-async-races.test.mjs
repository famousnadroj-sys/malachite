import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('avatar-builder.html', 'utf8');
const start = source.indexOf('const host=useRef(null),stage=useRef(null)');
const end = source.indexOf(' useEffect(()=>{const s=stage.current;if(!s)return;s.scene.background', start);
assert.ok(start >= 0 && end > start, 'AvatarCanvas configuration lifecycle must exist');
const block = source.slice(start, end);

test('avatar configuration updates are serialized to prevent stale writes winning', () => {
  assert.ok(block.includes('configQueue=useRef(Promise.resolve())'));
  assert.ok(block.includes('configQueue.current.catch(()=>{}).then(async()=>'));
  assert.ok(block.includes('await s.avatar.setConfig(config)'));
});

test('stale or unmounted avatar configuration results cannot mark the viewer ready', () => {
  assert.ok(block.includes('configGeneration=useRef(0)'));
  assert.ok(block.includes('const generation=++configGeneration.current;let live=true;'));
  assert.ok(block.includes('if(!live||generation!==configGeneration.current||stage.current!==s)return;'));
  assert.ok(block.includes('return()=>{live=false}'));
  assert.ok(block.includes('task.catch(e=>{if(live&&generation===configGeneration.current&&stage.current===s)errorCallback.current?.(e)})'));
});

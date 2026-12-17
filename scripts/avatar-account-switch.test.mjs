import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync('malachite-avatar-ui.js', 'utf8');
const persist = source.slice(source.indexOf('async function malPersistAvatar3d'), source.indexOf('var malPendingAvatarAttachBusy'));
const attach = source.slice(source.indexOf('async function malAttachPendingSignupAvatar'), source.indexOf("window.addEventListener('message'"));
const saveHandler = source.slice(source.indexOf("if(event.data.type==='save')"), source.indexOf('\n});', source.indexOf("if(event.data.type==='save')")));

test('3D avatar upload stays bound to the account that initiated it', () => {
  assert.match(persist, /var userId=me\.id/);
  assert.match(persist, /if\(!me\|\|me\.id!==userId\)throw new Error/);
  assert.match(persist, /var path=userId\+'/);
  assert.match(persist, /if\(mine&&mine\.id===userId\)/);
  assert.match(persist, /if\(!me\|\|me\.id!==userId\)return/);
});

test('pending signup avatar attach checks account identity after async boundaries', () => {
  assert.match(attach, /var userId=me\.id,email=/);
  assert.match(attach, /if\(!me\|\|me\.id!==userId\)throw new Error/);
  assert.match(attach, /var path=userId\+'/);
  assert.match(attach, /if\(!me\|\|me\.id!==userId\)return/);
});

test('avatar save completion and rollback cannot repaint a different account', () => {
  assert.match(saveHandler, /var avatarSaveUserId=me&&me\.id/);
  assert.match(saveHandler, /if\(!me\|\|me\.id!==avatarSaveUserId\)return/g);
  assert.match(saveHandler, /mine\.id===avatarSaveUserId/);
  assert.match(saveHandler, /findIndex\(function\(p\){return p\.id===avatarSaveUserId}\)/);
});

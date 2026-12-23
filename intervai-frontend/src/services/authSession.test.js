import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRefreshCoordinator, formatApiDebugEvent } from './authSession.js';

function deferred() {
  let resolve;
  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

test('concurrent unauthorized requests share one refresh and rotate both tokens', async () => {
  let accessToken = 'old-access';
  let refreshToken = 'old-refresh';
  let refreshCalls = 0;
  const refreshResponse = deferred();
  const refresh = createRefreshCoordinator({
    getAccess: () => accessToken,
    getRefresh: () => refreshToken,
    setTokens: (access, refreshValue) => {
      accessToken = access;
      refreshToken = refreshValue;
    },
    requestRefresh: (token) => {
      assert.equal(token, 'old-refresh');
      refreshCalls += 1;
      return refreshResponse.promise;
    },
    onFailure: () => assert.fail('valid refresh should not fail'),
  });

  const pending = [
    refresh('old-access'),
    refresh('old-access'),
    refresh('old-access'),
  ];
  await Promise.resolve();
  assert.equal(refreshCalls, 1);

  refreshResponse.resolve({ access_token: 'new-access', refresh_token: 'new-refresh' });
  assert.deepEqual(await Promise.all(pending), ['new-access', 'new-access', 'new-access']);
  assert.equal(accessToken, 'new-access');
  assert.equal(refreshToken, 'new-refresh');
});

test('a delayed unauthorized response reuses the newer access token', async () => {
  let accessToken = 'new-access';
  let refreshCalls = 0;
  const refresh = createRefreshCoordinator({
    getAccess: () => accessToken,
    getRefresh: () => 'rotated-refresh',
    setTokens: () => assert.fail('a refresh was not needed'),
    requestRefresh: async () => {
      refreshCalls += 1;
      return { access_token: 'unexpected', refresh_token: 'unexpected' };
    },
    onFailure: () => assert.fail('refresh should not fail'),
  });

  assert.equal(await refresh('expired-access'), 'new-access');
  assert.equal(refreshCalls, 0);
});

test('failed refresh clears the session through the failure handler', async () => {
  let accessToken = 'access';
  let refreshToken = 'refresh';
  let failureCount = 0;
  const refresh = createRefreshCoordinator({
    getAccess: () => accessToken,
    getRefresh: () => refreshToken,
    setTokens: () => assert.fail('failed refresh cannot store tokens'),
    requestRefresh: async () => {
      throw new Error('rejected');
    },
    onFailure: () => {
      failureCount += 1;
      accessToken = null;
      refreshToken = null;
    },
  });

  await assert.rejects(refresh('access'), /rejected/);
  assert.equal(accessToken, null);
  assert.equal(refreshToken, null);
  assert.equal(failureCount, 1);
});

test('debug event formatting excludes credentials, payloads and query strings', () => {
  const debugLine = formatApiDebugEvent({
    kind: 'API request',
    method: 'post',
    url: '/auth/login?password=private',
    body: { password: 'private', id_token: 'google-secret' },
    authorization: 'Bearer access-secret',
    refreshToken: 'refresh-secret',
  });

  assert.equal(debugLine, 'API request POST /auth/login');
  for (const secret of ['private', 'google-secret', 'access-secret', 'refresh-secret']) {
    assert.equal(debugLine.includes(secret), false);
  }
});

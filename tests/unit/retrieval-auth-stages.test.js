import test from 'node:test';
import assert from 'node:assert/strict';
import {steamSession} from '../../tools/arena-retrieval-session.js';
import {errorDetails} from '../../tools/retrieval-files.js';

const matchId = '6ae1f5c80f32d77c5ebeecb1';
const identity = {id: '60ce13d2df54262f119a12d8', username: 'offline'};
const secret = 'do-not-expose-ticket-cookie-native-error';
function fixture(fail) {
    const calls = [], ticket = {getBytes: () => at('encoding', Buffer.from(secret)), cancel: () => {
        calls.push('cancel'); if (fail === 'response-and-cleanup') throw Error(secret);
    }};
    function at(stage, result) {
        calls.push(stage);
        if (stage === fail) throw Error(secret);
        return result;
    }
    const binding = {init: () => at('init'), runCallbacks() {},
        utils: {getAppId: () => at('app-id', fail === 'wrong-app' ? 0 : 1137320)},
        auth: {getSessionTicketWithSteamId: async () => at('ticket', ticket)}};
    const session = steamSession({matchId, account: identity.username,
        loadBinding: () => at('load', binding), delay: async ms => {assert.equal(ms, 1500); at('settle');},
        fetchImpl: async (url, options) => {
            at('fetch'); assert(url.endsWith('/api/auth/login')); assert.equal(options.redirect, 'error');
            const body = fail === 'response' || fail === 'response-and-cleanup' ? secret
                : JSON.stringify({_id: identity.id, username: fail === 'wrong-account' ? 'other' : identity.username});
            const response = new Response(body, {status: fail === 'http' ? 403 : 200,
                headers: fail === 'empty-cookie' ? {} : {'Set-Cookie': `sid=${secret}; HttpOnly`}});
            if (fail === 'cookie') response.headers.getSetCookie = () => {throw Error(secret);};
            return response;
        }});
    return {session, calls};
}

for (const [stage, reason, cancelCount, fetchCount] of [
    ['load', 'steam-binding-load-failed', 0, 0],
    ['init', 'steam-initialization-failed', 0, 0],
    ['app-id', 'steam-app-id-read-failed', 0, 0],
    ['ticket', 'steam-ticket-acquisition-failed', 0, 0],
    ['settle', 'steam-ticket-settle-failed', 1, 0],
    ['encoding', 'steam-ticket-encoding-failed', 1, 0],
    ['fetch', 'transport-failed', 1, 1],
    ['http', 'authentication-failed', 1, 1],
    ['response', 'authentication-response-invalid', 1, 1],
    ['cookie', 'authentication-cookie-read-failed', 1, 1],
    ['wrong-app', 'steam-app-mismatch', 0, 0],
    ['wrong-account', 'authenticated-account-mismatch', 1, 1],
    ['empty-cookie', 'authentication-cookie-missing', 1, 1],
]) test(`authentication reports ${stage} boundary without secrets or retry`, async () => {
    const {session, calls} = fixture(stage);
    await assert.rejects(session.login(), error => {
        assert.equal(error.code, reason);
        assert(!JSON.stringify(errorDetails(error)).includes(secret));
        assert(!error.message.includes(secret)); return true;
    });
    session.close(); session.close();
    assert.equal(calls.filter(c => c === 'cancel').length, cancelCount);
    assert.equal(calls.filter(c => c === 'fetch').length, fetchCount);
});

test('stage failure and cancellation failure remain separately redacted', async () => {
    const {session, calls} = fixture('response-and-cleanup');
    await assert.rejects(session.login(), error => {
        assert.deepEqual(errorDetails(error), {reason: 'authentication-response-invalid',
            cleanupFailures: [{reason: 'ticket-release-failed'}]}); return true;
    });
    assert.throws(() => session.close(), /ticket-release-failed/);
    assert.equal(calls.filter(c => c === 'cancel').length, 1);
});

test('successful authentication preserves identity, ordering and single cancellation', async () => {
    const {session, calls} = fixture();
    assert.deepEqual(await session.login(), identity); session.close(); session.close();
    assert.deepEqual(calls, ['load', 'init', 'app-id', 'ticket', 'settle', 'encoding', 'fetch', 'cancel']);
});

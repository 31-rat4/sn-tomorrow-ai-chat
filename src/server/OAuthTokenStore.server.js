/**
 * OAuthTokenStore — scoped helper for x_tmr_chat.
 *
 * Exchanges an OAuth authorization code (or a refresh token) for access tokens
 * via the registered OAuth client, persists them per-user in
 * x_tmr_chat_oauth_token, and returns a currently-valid access token for the
 * logged-in user (refreshing on the fly when near expiry).
 *
 * The OAuth Application Registry entry is named "Tomorrow AI Chat";
 * sn_auth.GlideOAuthClient references its client_id/secret internally, so the
 * secret never appears in this code.
 */
var OAuthTokenStore = (function () {
    var OAUTH_PROFILE = 'Tomorrow AI Chat'; // OAuth entity (Application Registry) name
    var TABLE = 'x_tmr_chat_oauth_token';
    var REFRESH_WINDOW_MS = 60000; // refresh when <60s of validity remains

    function _persist(userId, accessToken, refreshToken, expiresInSec) {
        var gr = new GlideRecord(TABLE);
        gr.addQuery('user', userId);
        gr.query();
        var isUpdate = gr.next();
        if (!isUpdate) {
            gr.initialize();
            gr.setValue('user', userId);
        }
        gr.setValue('access_token', accessToken);
        if (refreshToken) {
            gr.setValue('refresh_token', refreshToken);
        }
        var exp = new GlideDateTime();
        exp.addSeconds(parseInt(expiresInSec, 10) || 1800);
        gr.setValue('expires_at', exp.getDisplayValueInternal());
        if (isUpdate) {
            gr.update();
        } else {
            gr.insert();
        }
    }

    function _requestToken(params) {
        // VERIFY: sn_auth.GlideOAuthClient + requestTokenByRequest(name, jsonParams)
        // is the documented Madrid+ API; confirm method names against the instance.
        var client = new sn_auth.GlideOAuthClient();
        // requestTokenByRequest expects a JSON string of the OAuth params.
        // VERIFY: JSON.stringify is the in-scope serializer (the docs sometimes
        // show new global.JSON().encode(params); both produce equivalent JSON).
        var resp = client.requestTokenByRequest(OAUTH_PROFILE, JSON.stringify(params));
        if (!resp) {
            throw new Error('no token response');
        }
        // VERIFY: getErrorMessage() exists on the GlideOAuthClientResponse.
        var err = resp.getErrorMessage && resp.getErrorMessage();
        if (err) {
            throw new Error('token request failed: ' + err);
        }
        // VERIFY: resp.getToken() returns a GlideOAuthToken with
        // getAccessToken()/getRefreshToken()/getExpiresIn().
        var token = resp.getToken();
        if (!token) {
            throw new Error('token request returned no token');
        }
        return token;
    }

    function exchangeCode(code) {
        var token = _requestToken({ grant_type: 'authorization_code', code: code });
        _persist(
            gs.getUserID(),
            token.getAccessToken(),
            token.getRefreshToken(),
            token.getExpiresIn()
        );
        return token.getAccessToken();
    }

    function _refresh(gr) {
        var token = _requestToken({
            grant_type: 'refresh_token',
            refresh_token: gr.getValue('refresh_token'),
        });
        _persist(
            gr.getValue('user'),
            token.getAccessToken(),
            token.getRefreshToken(),
            token.getExpiresIn()
        );
        return token.getAccessToken();
    }

    function getValidAccessToken() {
        var gr = new GlideRecord(TABLE);
        gr.addQuery('user', gs.getUserID());
        gr.query();
        if (!gr.next()) {
            return null; // no stored token → user must authorize
        }
        var exp = new GlideDateTime(gr.getValue('expires_at'));
        var now = new GlideDateTime();
        if (exp.getNumericValue() - now.getNumericValue() > REFRESH_WINDOW_MS) {
            return gr.getValue('access_token'); // still valid (>60s left)
        }
        // expired / near-expiry → try a refresh
        try {
            return _refresh(gr);
        } catch (e) {
            return null; // refresh failed → re-authorize
        }
    }

    return {
        exchangeCode: exchangeCode,
        getValidAccessToken: getValidAccessToken,
    };
})();

// Jest: enable `require(...)` in unit tests.
if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
    module.exports = OAuthTokenStore;
}

(function () {
  /* global data, input, gs, OAuthTokenStore */
  // eslint-disable-next-line no-undef
  data.litellmUrl = gs.getProperty('x_tmr_chat.litellm_url');
  // eslint-disable-next-line no-undef
  data.clientId = gs.getProperty('x_tmr_chat.oauth_client_id');
  // eslint-disable-next-line no-undef
  data.redirectUri = gs.getProperty('x_tmr_chat.oauth_redirect_uri');

  // The Script Include lives in the SAME scope (x_tmr_chat) as this widget, so
  // its classless `OAuthTokenStore` object is referenced directly (no scope
  // prefix). VERIFY: same-scope Script Include reference resolves at runtime;
  // if the SDK requires the fully-qualified form, use x_tmr_chat.OAuthTokenStore.

  if (input && input.action === 'exchange_code' && input.code) {
    // Code exchange posted from the client after the OAuth redirect.
    try {
      // eslint-disable-next-line no-undef
      data.accessToken = OAuthTokenStore.exchangeCode(input.code);
      data.needsAuth = false;
    } catch (e) {
      data.authError = String(e);
      data.needsAuth = true;
    }
  } else if (input && input.action === 'save_virtual_key' && input.virtual_key) {
    // Save the LiteLLM virtual key as a user preference (same instance as R1).
    // eslint-disable-next-line no-undef
    gs.getUser().savePreference('x_tmr_dev_assist.llm_virtual_key', input.virtual_key);
    data.needsSetup = false;
  } else {
    // Normal render: resolve a token if we have one.
    // eslint-disable-next-line no-undef
    data.accessToken = OAuthTokenStore.getValidAccessToken();
    data.needsAuth = !data.accessToken;
  }

  // Build the authorize URL when we still need the user to authorize.
  if (data.needsAuth && data.clientId && data.redirectUri) {
    // eslint-disable-next-line no-undef
    data.authorizeUrl = gs.getProperty('glide.servlet.uri').replace(/\/$/, '')
      + '/oauth_auth.do?response_type=code'
      + '&client_id=' + encodeURIComponent(data.clientId)
      + '&redirect_uri=' + encodeURIComponent(data.redirectUri)
      + '&state=tmrchat';
  }

  // Virtual-key setup state: needed when the user has no stored virtual key.
  if (typeof data.needsSetup === 'undefined') {
    // eslint-disable-next-line no-undef
    data.needsSetup = !gs.getUser().getPreference('x_tmr_dev_assist.llm_virtual_key');
  }
})();

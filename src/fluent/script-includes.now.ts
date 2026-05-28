import { ScriptInclude } from '@servicenow/sdk/core'

ScriptInclude({
    $id: Now.ID['oauth-token-store'],
    name: 'OAuthTokenStore',
    apiName: 'x_tmr_chat.OAuthTokenStore',
    description: 'Per-user OAuth auth-code/refresh token store for the chat widget.',
    script: Now.include('../server/OAuthTokenStore.server.js'),
    accessibleFrom: 'package_private',
    active: true,
})

import { Property } from '@servicenow/sdk/core'

Property({
    $id: Now.ID['prop-litellm-url'],
    name: 'x_tmr_chat.litellm_url',
    type: 'string',
    value: 'http://localhost:4000',
    description: 'Base URL of the Tomorrow AI control-tower (LiteLLM) gateway.',
})

Property({
    $id: Now.ID['prop-oauth-client-id'],
    name: 'x_tmr_chat.oauth_client_id',
    type: 'string',
    value: '',
    description: 'OAuth Application Registry client_id used for the per-user auth-code flow.',
})

Property({
    $id: Now.ID['prop-oauth-redirect-uri'],
    name: 'x_tmr_chat.oauth_redirect_uri',
    type: 'string',
    value: '',
    description: 'Redirect URI registered on the OAuth client; the portal page hosting the chat widget.',
})

import { SPWidget } from '@servicenow/sdk/core'

SPWidget({
    $id: Now.ID['widget-chat'],
    name: 'Tomorrow AI Chat',
    clientScript: Now.include('../../widget/chat.client.js'),
    serverScript: Now.include('../../widget/chat.server.js'),
    htmlTemplate: Now.include('../../widget/chat.template.html'),
    roles: ['x_tmr_dev_assist.user'],
    public: false,
})

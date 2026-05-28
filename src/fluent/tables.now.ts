import {
    Table,
    ReferenceColumn,
    StringColumn,
    Password2Column,
    DateTimeColumn,
} from '@servicenow/sdk/core'

export const x_tmr_chat_oauth_token = Table({
    name: 'x_tmr_chat_oauth_token',
    label: 'Chat OAuth Token',
    schema: {
        user: ReferenceColumn({ label: 'User', referenceTable: 'sys_user', mandatory: true }),
        access_token: StringColumn({ label: 'Access Token', maxLength: 4000 }),
        refresh_token: Password2Column({ label: 'Refresh Token' }),
        expires_at: DateTimeColumn({ label: 'Expires At' }),
    },
    index: [{ name: 'idx_user', element: 'user', unique: true }],
})

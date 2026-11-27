// regenerates postman_collection.json:  node docs/make-postman.js
const J = (o) => ({ mode: 'raw', raw: JSON.stringify(o, null, 2), options: { raw: { language: 'json' } } });
const save = (v, expr) => ({ listen: 'test', script: { exec: [`pm.collectionVariables.set('${v}', ${expr});`] } });
const R = (name, method, path, body, extra = {}) => ({
  name,
  request: {
    method,
    header: body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
    url: `{{baseUrl}}${path}`,
    ...(body ? { body: J(body) } : {}),
  },
  ...extra,
});
const folder = (name, item, auth) => ({ name, item, ...(auth ? { auth: { type: 'bearer', bearer: [{ key: 'token', value: auth, type: 'string' }] } } : {}) });

const collection = {
  info: { name: 'Helpdesk API', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  variable: [
    { key: 'baseUrl', value: 'http://localhost:4000/api' },
    { key: 'userToken', value: '' }, { key: 'adminToken', value: '' }, { key: 'ticketId', value: '' }, { key: 'notificationId', value: '' },
  ],
  item: [
    folder('Auth', [
      R('Register user', 'POST', '/auth/register', { name: 'Asha', email: 'asha@example.com', password: 'password123' }, save('userToken', 'pm.response.json().token')),
      R('Login user', 'POST', '/auth/login', { email: 'asha@example.com', password: 'password123' }, save('userToken', 'pm.response.json().token')),
      R('Login admin (after seed:admin)', 'POST', '/auth/login', { email: 'admin@example.com', password: 'ChangeMe123!' }, save('adminToken', 'pm.response.json().token')),
    ]),
    folder('Tickets (user)', [
      R('Create ticket', 'POST', '/tickets', { title: 'Cannot reset my password', description: 'The reset email never arrives.', category: 'account', priority: 'high' }, save('ticketId', 'pm.response.json().ticket.id')),
      R('List my tickets', 'GET', '/tickets?status=open&sort=newest&page=1&limit=10'),
      R('Get ticket', 'GET', '/tickets/{{ticketId}}'),
      R('Edit ticket', 'PATCH', '/tickets/{{ticketId}}', { description: 'Reset email never arrives, tried 3 times.' }),
      R('Add comment', 'POST', '/tickets/{{ticketId}}/comments', { body: 'Any update on this?' }),
      R('List comments', 'GET', '/tickets/{{ticketId}}/comments'),
      R('Ticket activity', 'GET', '/tickets/{{ticketId}}/activity'),
      R('Delete ticket', 'DELETE', '/tickets/{{ticketId}}'),
    ], '{{userToken}}'),
    folder('Admin', [
      R('All tickets (filtered)', 'GET', '/admin/tickets?status=open&priority=high&search=password'),
      R('Update status / priority', 'PATCH', '/admin/tickets/{{ticketId}}', { status: 'resolved', priority: 'medium' }),
      R('Admin reply (comment)', 'POST', '/tickets/{{ticketId}}/comments', { body: 'Fixed on our side, please retry.' }),
      R('Stats', 'GET', '/admin/stats'),
      R('Global activity feed', 'GET', '/admin/activity'),
    ], '{{adminToken}}'),
    folder('Notifications (user)', [
      R('List', 'GET', '/notifications?unread=true', null, save('notificationId', "(pm.response.json().items[0] || {}).id")),
      R('Mark one read', 'PATCH', '/notifications/{{notificationId}}/read'),
      R('Mark all read', 'POST', '/notifications/read-all'),
    ], '{{userToken}}'),
  ],
};
require('fs').writeFileSync(__dirname + '/postman_collection.json', JSON.stringify(collection, null, 2));

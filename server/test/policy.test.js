const policy = require('../src/policy');

const alice = { id: 'a1', role: 'user' };
const bob = { id: 'b2', role: 'user' };
const root = { id: 'r0', role: 'admin' };
const ticket = (status = 'open') => ({ author: 'a1', status });

describe('ticket policy', () => {
  test('only owner and admins can view', () => {
    expect(policy.canView(alice, ticket())).toBe(true);
    expect(policy.canView(root, ticket())).toBe(true);
    expect(policy.canView(bob, ticket())).toBe(false);
  });

  test('works with a populated author', () => {
    const populated = { author: { _id: 'a1', name: 'Alice' }, status: 'open' };
    expect(policy.canView(alice, populated)).toBe(true);
    expect(policy.canView(bob, populated)).toBe(false);
  });

  test('owner can edit only while open; admins never edit content', () => {
    expect(policy.canEditContent(alice, ticket('open'))).toBe(true);
    expect(policy.canEditContent(alice, ticket('in_progress'))).toBe(false);
    expect(policy.canEditContent(root, ticket('open'))).toBe(false);
  });

  test('delete rules', () => {
    expect(policy.canDelete(alice, ticket('open'))).toBe(true);
    expect(policy.canDelete(alice, ticket('resolved'))).toBe(false);
    expect(policy.canDelete(root, ticket('resolved'))).toBe(true);
    expect(policy.canDelete(bob, ticket('open'))).toBe(false);
  });

  test('closed tickets reject comments', () => {
    expect(policy.canComment(alice, ticket('resolved'))).toBe(true);
    expect(policy.canComment(alice, ticket('closed'))).toBe(false);
    expect(policy.canComment(bob, ticket('open'))).toBe(false);
  });
});

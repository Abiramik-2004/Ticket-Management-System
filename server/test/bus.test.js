const bus = require('../src/events/bus');

beforeEach(() => bus.reset());

test('every subscriber for an event receives it', async () => {
  const seen = [];
  bus.subscribe(bus.EVENTS.TICKET_CREATED, (e) => seen.push(['a', e.ticket.id]));
  bus.subscribe(bus.EVENTS.TICKET_CREATED, (e) => seen.push(['b', e.ticket.id]));
  await bus.publish(bus.EVENTS.TICKET_CREATED, { ticket: { id: 't1' } });
  expect(seen).toEqual([['a', 't1'], ['b', 't1']]);
});

test('a throwing handler does not stop the others or reject publish', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const ran = jest.fn();
  bus.subscribe(bus.EVENTS.COMMENT_ADDED, () => { throw new Error('boom'); });
  bus.subscribe(bus.EVENTS.COMMENT_ADDED, ran);
  await expect(bus.publish(bus.EVENTS.COMMENT_ADDED, {})).resolves.toBeUndefined();
  expect(ran).toHaveBeenCalledTimes(1);
  spy.mockRestore();
});

test('events without subscribers are a no-op', async () => {
  await expect(bus.publish('nobody.listens')).resolves.toBeUndefined();
});

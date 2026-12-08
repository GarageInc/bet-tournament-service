import { createHash } from 'crypto';
import type { ConsumeMessage } from 'amqplib';
import {
  isKnownRoutingKey,
  messageIdFromConsume,
  rollbackMessageId,
  settleMessageId,
} from './message-id';

describe('message-id', () => {
  it('builds stable settle/rollback ids without timestamps', () => {
    const betId = '00000000-0000-4000-8000-000000000099';
    expect(settleMessageId(betId)).toBe(`settle:${betId}`);
    expect(rollbackMessageId(betId)).toBe(`rollback:${betId}`);
    expect(rollbackMessageId(betId)).toBe(rollbackMessageId(betId));
  });

  it('prefers broker messageId when present', () => {
    const msg = {
      properties: { messageId: 'settle:abc' },
      content: Buffer.from('{}'),
    } as ConsumeMessage;
    expect(messageIdFromConsume(msg, 'bet.settled')).toBe('settle:abc');
  });

  it('hashes content when messageId is missing', () => {
    const content = Buffer.from('{"betId":"x"}');
    const msg = {
      properties: {},
      content,
    } as ConsumeMessage;
    const expected = createHash('sha256')
      .update('bet.settled')
      .update(content)
      .digest('hex')
      .slice(0, 64);
    expect(messageIdFromConsume(msg, 'bet.settled')).toBe(expected);
  });

  it('recognizes known routing keys only', () => {
    expect(isKnownRoutingKey('bet.settled')).toBe(true);
    expect(isKnownRoutingKey('bet.rollback')).toBe(true);
    expect(isKnownRoutingKey('bet.other')).toBe(false);
  });
});

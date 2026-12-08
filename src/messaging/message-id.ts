import { createHash } from 'crypto';
import type { ConsumeMessage } from 'amqplib';
import { ROUTING_ROLLBACK, ROUTING_SETTLED } from '../scoring/events';

const MAX_PROP_ID_LENGTH = 128;

/** Stable broker idempotency key for a settle event. */
export function settleMessageId(betId: string): string {
  return `settle:${betId}`;
}

/** Stable broker idempotency key for a rollback event (no timestamp). */
export function rollbackMessageId(betId: string): string {
  return `rollback:${betId}`;
}

export function messageIdFromConsume(
  msg: ConsumeMessage,
  routingKey: string,
): string {
  const propId = msg.properties.messageId as string | undefined;
  if (propId && propId.length > 0 && propId.length <= MAX_PROP_ID_LENGTH) {
    return propId;
  }
  return createHash('sha256')
    .update(routingKey)
    .update(msg.content)
    .digest('hex')
    .slice(0, 64);
}

export function isKnownRoutingKey(routingKey: string): boolean {
  return routingKey === ROUTING_SETTLED || routingKey === ROUTING_ROLLBACK;
}

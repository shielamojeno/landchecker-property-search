import { createConsumer } from '@rails/actioncable';

/** Creates an ActionCable consumer; the JWT goes in the query string because browsers can't set WS headers. */
export function createCableConsumer(token) {
  const url = token ? `/cable?token=${encodeURIComponent(token)}` : '/cable';
  return createConsumer(url);
}

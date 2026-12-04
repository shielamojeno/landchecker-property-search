import { useEffect, useRef, useState } from 'react';
import { createCableConsumer } from '../api/cable';

/**
 * Subscribes to PropertyUpdatesChannel. Reconnects when the token changes (login/logout)
 * so the server can attach the personal watchlist stream. Returns the connection state.
 */
export function usePropertyUpdates(token, onMessage) {
  const [connected, setConnected] = useState(false);
  const handlerRef = useRef(onMessage);
  handlerRef.current = onMessage;

  useEffect(() => {
    const consumer = createCableConsumer(token);
    const subscription = consumer.subscriptions.create(
      { channel: 'PropertyUpdatesChannel' },
      {
        connected: () => setConnected(true),
        disconnected: () => setConnected(false),
        received: (message) => handlerRef.current(message),
      },
    );

    return () => {
      subscription.unsubscribe();
      consumer.disconnect();
      setConnected(false);
    };
  }, [token]);

  return connected;
}

export function createEventBus() {
  const listeners = new Map();

  function on(event, handler) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(handler);
    return () => off(event, handler);
  }

  function off(event, handler) {
    listeners.get(event)?.delete(handler);
  }

  function once(event, handler) {
    const unsub = on(event, (payload) => {
      unsub();
      handler(payload);
    });
    return unsub;
  }

  function emit(event, payload) {
    const set = listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }

  return { on, off, once, emit };
}

export const eventBus = createEventBus();
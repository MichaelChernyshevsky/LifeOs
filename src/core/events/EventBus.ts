export type EventHandler<T = unknown> = (payload: T) => void | Promise<void>;

export interface EventBus {
  on<T>(event: string, handler: EventHandler<T>): () => void;
  emit<T>(event: string, payload: T): Promise<void>;
}

/** A small typed event bus shared by core services and extensions. */
class LifeOSEventBus implements EventBus {
  private handlers = new Map<string, Set<EventHandler>>();

  on<T>(event: string, handler: EventHandler<T>): () => void {
    const bucket = this.handlers.get(event) ?? new Set<EventHandler>();
    bucket.add(handler as EventHandler);
    this.handlers.set(event, bucket);
    return () => {
      bucket.delete(handler as EventHandler);
      if (bucket.size === 0) this.handlers.delete(event);
    };
  }

  async emit<T>(event: string, payload: T): Promise<void> {
    const handlers = [...(this.handlers.get(event) ?? [])];
    await Promise.all(handlers.map((handler) => Promise.resolve(handler(payload))));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("lifeos:core-event", { detail: { event, payload } }));
    }
  }
}

export const lifeosEvents: EventBus = new LifeOSEventBus();

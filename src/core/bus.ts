// The event bus (TECHNICAL_ARCHITECTURE, section 6): systems tell each other what happened ("object analysed",
// "insight gained") instead of calling each other. Synchronous and typed; no DOM, no Three.js.

export class Bus<E extends object> {
  private handlers = new Map<keyof E, ((payload: never) => void)[]>();

  on<K extends keyof E>(type: K, fn: (payload: E[K]) => void): () => void {
    const list = this.handlers.get(type) ?? [];
    list.push(fn as (payload: never) => void);
    this.handlers.set(type, list);
    return () => {
      const l = this.handlers.get(type);
      if (l) l.splice(l.indexOf(fn as (payload: never) => void), 1);
    };
  }

  emit<K extends keyof E>(type: K, payload: E[K]) {
    for (const fn of [...(this.handlers.get(type) ?? [])]) (fn as (p: E[K]) => void)(payload);
  }
}

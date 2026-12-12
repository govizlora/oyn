export const flush = Symbol.for("@oyn/core/flush");

/** A fixed-layout block of f32 parameters. Updates never involve React or layout. */
export interface ParameterView {
  readonly length: number;
  get(index: number): number;
  snapshot(): Float32Array<ArrayBuffer>;
  subscribe(listener: () => void): () => void;
  [flush](initial: boolean): Float32Array<ArrayBuffer> | undefined;
}

export type Parameters = ReturnType<typeof createParameters>;

export function createParameters(initial: readonly number[]) {
  if (
    !initial.length ||
    initial.length % 4 ||
    !initial.every(
      (value) => Number.isFinite(value) && Number.isFinite(Math.fround(value)),
    )
  )
    throw Error('Parameters must be finite f32 values in groups of four.');
  const values = new Float32Array(initial);
  const listeners = new Set<() => void>();
  let first = values.length, end = 0;
  function write(index: number, value: number) {
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= values.length ||
      !Number.isFinite(value) ||
      !Number.isFinite(Math.fround(value))
    )
      throw Error('Invalid parameter update.');
    if (values[index] === Math.fround(value)) return false;
    values[index] = value;
    first = Math.min(first, index);
    end = Math.max(end, index + 1);
    return true;
  }
  const view: ParameterView = {
    /** One target per instance. A fresh GPU buffer needs the full block. */
    [flush](initial: boolean) {
      if (!initial && first >= end) return;
      const range = initial ? values : values.subarray(first, end);
      first = values.length;
      end = 0;
      return range;
    },
    length: values.length,
    get(index: number) {
      return values[index];
    },
    snapshot() {
      return values.slice();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return {
    view,
    get: view.get,
    /** During measure/frame the current submission already consumes these writes. */
    writeSample: write,
    set(index: number, value: number) {
      if (!write(index, value)) return;
      listeners.forEach((listener) => listener());
    },
  };
}

/**
 * @packageDocumentation
 * The resolve flow for one Cairn: mark it resolved in a single store write.
 */

import type { CairnStore } from './store/cairnStore';
import { CairnNotFoundError } from './store/errors';

/**
 * What the resolve flow needs from its surroundings. Injected so tests control
 * the clock and capture warnings.
 */
export interface ResolveFlowDeps {
  /** Store to read the Cairn from and patch it in. */
  store: CairnStore;
  /** Current time, used for `resolvedAt`. */
  now: () => Date;
  /** Shows a warning to the user. */
  warn: (message: string) => void;
}

/**
 * Marks a Cairn resolved: `resolved: true` and `resolvedAt` (ISO 8601 UTC) in
 * one patch. Resolve is one-way, so an already resolved Cairn is left as it is
 * and keeps its original `resolvedAt`. Every failure becomes a warning; this
 * function never throws.
 *
 * @param id - Id of the Cairn to resolve.
 * @param deps - See {@link ResolveFlowDeps}.
 */
export async function resolveCairnFlow(id: string, deps: ResolveFlowDeps): Promise<void> {
  try {
    const cairn = (await deps.store.list()).find((c) => c.id === id);
    if (cairn === undefined) {
      deps.warn('Scarce: that cairn no longer exists.');
      return;
    }
    if (cairn.resolved === true) {
      return;
    }
    await deps.store.update(id, { resolved: true, resolvedAt: deps.now().toISOString() });
  } catch (error) {
    if (error instanceof CairnNotFoundError) {
      deps.warn('Scarce: that cairn no longer exists.');
      return;
    }
    const reason = error instanceof Error ? error.message : String(error);
    deps.warn(`Scarce: could not resolve the cairn. ${reason}`);
  }
}

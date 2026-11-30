/**
 * @packageDocumentation
 * The delete flow for one Cairn: look it up, ask for confirmation, delete it.
 */

import type { Cairn } from '../models/cairn';
import type { CairnStore } from './store/cairnStore';
import { CairnNotFoundError } from './store/errors';

/**
 * What the delete flow needs from its surroundings. Injected so tests do not
 * need a real modal or toast.
 */
export interface DeleteFlowDeps {
  /** Store to read the Cairn from and delete it in. */
  store: CairnStore;
  /** Asks the user to confirm; resolves `true` only if they agree. */
  confirm: (cairn: Cairn) => Promise<boolean>;
  /** Shows a warning to the user. */
  warn: (message: string) => void;
}

/**
 * Deletes a Cairn after the user confirms. Nothing is deleted if the Cairn is
 * already gone or the user declines. Every failure becomes a warning; this
 * function never throws.
 *
 * @param id - Id of the Cairn to delete.
 * @param deps - See {@link DeleteFlowDeps}.
 */
export async function deleteCairnFlow(id: string, deps: DeleteFlowDeps): Promise<void> {
  try {
    const cairn = (await deps.store.list()).find((c) => c.id === id);
    if (cairn === undefined) {
      deps.warn('Scarce: that cairn no longer exists.');
      return;
    }
    if (!(await deps.confirm(cairn))) {
      return;
    }
    await deps.store.delete(id);
  } catch (error) {
    if (error instanceof CairnNotFoundError) {
      deps.warn('Scarce: that cairn no longer exists.');
      return;
    }
    const reason = error instanceof Error ? error.message : String(error);
    deps.warn(`Scarce: could not delete the cairn. ${reason}`);
  }
}

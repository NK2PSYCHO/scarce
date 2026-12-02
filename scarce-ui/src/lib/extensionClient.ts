/**
 * @packageDocumentation
 * Typed wrapper around the VS Code webview API for webview-to-extension messages.
 */

import type { CairnInput, CairnUpdate, WebviewToExtensionMessage } from '@models/messages';

/**
 * Subset of the VS Code webview API used by the client.
 */
export interface VsCodeApi {
  /** Posts a message to the extension host. */
  postMessage(message: WebviewToExtensionMessage): void;
}

/**
 * Client interface for sending messages from the webview to the extension.
 */
export interface ExtensionClient {
  /** Asks the extension to save a cairn built from the submitted form. */
  saveCairn(input: CairnInput): void;
  /** Tells the extension the user cancelled the form. */
  cancel(): void;
  /** Tells the extension the app has mounted and can receive messages. */
  ready(): void;
  /** Asks the extension to open the folder picker for a new root. */
  changeRoot(): void;
  /** Asks the extension to open the Cairn's file and select its lines. */
  navigateToCairn(id: string): void;
  /** Asks the extension to save the edited comment and severity of a Cairn. */
  updateCairn(id: string, update: CairnUpdate): void;
  /** Asks the extension to delete a Cairn after the user confirms. */
  deleteCairn(id: string): void;
  /** Asks the extension to mark a Cairn resolved. */
  resolveCairn(id: string): void;
}

/**
 * Creates an extension client that wraps VS Code's postMessage API.
 *
 * @param api - VS Code webview API instance.
 * @returns An {@link ExtensionClient} that posts `saveCairn`, `cancel`, `ready`, `changeRoot`, `navigateToCairn`, `updateCairn`, `deleteCairn` and `resolveCairn` messages.
 */
export function createExtensionClient(api: VsCodeApi): ExtensionClient {
  return {
    saveCairn(input: CairnInput) {
      api.postMessage({ type: 'saveCairn', input });
    },
    cancel() {
      api.postMessage({ type: 'cancel' });
    },
    changeRoot() {
      api.postMessage({ type: 'changeRoot' });
    },
    ready() {
      api.postMessage({ type: 'ready' });
    },
    navigateToCairn(id: string) {
      api.postMessage({ type: 'navigateToCairn', id });
    },
    updateCairn(id: string, update: CairnUpdate) {
      api.postMessage({ type: 'updateCairn', id, update });
    },
    deleteCairn(id: string) {
      api.postMessage({ type: 'deleteCairn', id });
    },
    resolveCairn(id: string) {
      api.postMessage({ type: 'resolveCairn', id });
    },
  };
}

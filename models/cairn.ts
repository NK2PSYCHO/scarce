/**
 * @packageDocumentation
 * Core domain model for Cairns: severity tiers and the persisted Cairn shape.
 */

/**
 * Severity tiers for Cairns, affecting sorting behavior and, in Beta,
 * notification behavior.
 *
 * - `normal`: Standard behavior. Added to the file's Cairn list with no special
 *   sorting or notifications.
 * - `high`: Added to the file's Cairn list and sorted above normal Cairns.
 *   In Beta, triggers a toast notification for the active file, subject to
 *   the notification frequency setting. The notification warns that the
 *   active file contains a high-severity Cairn and displays the counts of
 *   high and normal Cairns.
 * - `critical`: Added to the file's Cairn list and sorted above both high and
 *   normal Cairns. In Beta, triggers a modal warning for the active file,
 *   subject to the notification frequency setting. The warning states that
 *   the active file contains a critical Cairn and displays the counts of
 *   critical, high, and normal Cairns.
 */
export type CairnSeverity = 'normal' | 'high' | 'critical';

/**
 * Represents a flagged code snippet (Cairn) with associated metadata,
 * location, and severity.
 */
export interface Cairn {
  /**
   * Auto-generated unique identifier for the Cairn.
   */
  id: string;

  /**
   * Absolute path of the root folder that `filePath` is relative to. Stored so
   * the original file can be recovered even when two roots share a relative path.
   */
  rootPath: string;

  /**
   * Path to the file containing the Cairn, relative to `rootPath`, with
   * forward slashes.
   */
  filePath: string;

  /**
   * Exact text snippet selected when the Cairn was created.
   */
  codeSnippet: string;

  /**
   * Line range [start, end] of the code snippet in the file (0-indexed).
   */
  lineRange: [number, number];

  /**
   * User-provided notes explaining why the code snippet was flagged.
   */
  comment: string;

  /**
   * Assigned severity level determining sorting and notification behavior.
   */
  severity: CairnSeverity;

  /**
   * Whether the Cairn has been resolved. Absent on records written before
   * resolve existed, so absent means `false`. One-way: never set back to `false`.
   */
  resolved?: boolean;

  /**
   * When the Cairn was resolved, as an ISO 8601 UTC timestamp. Present only
   * when `resolved` is `true`.
   */
  resolvedAt?: string;
}

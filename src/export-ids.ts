import { scriptEntryId } from './model/script-document.js';
import type { CharacterEntry, ScriptEntry, ScriptFile } from './types.js';

/**
 * Rewrite character objects from base IDs to export IDs, and jinx targets to match.
 *
 * botc.app ignores custom fields on objects using official IDs, so changed characters
 * are exported under a distinct ID. String references are left as base IDs.
 */
export function assignExportIds(
	script: Readonly<ScriptFile>,
	exportIdFor: (baseId: string) => string | undefined,
): ScriptFile {
	const [meta, ...entries] = script;
	const renamed = new Map<string, string>();
	const exported: ScriptEntry[] = entries.map((entry) => {
		if (typeof entry === 'string') return entry;
		const character = structuredClone(entry as CharacterEntry);
		const exportId = exportIdFor(character.id);
		if (exportId !== undefined && exportId !== character.id) {
			renamed.set(character.id, exportId);
			character.id = exportId;
		}
		return character;
	});

	const seen = new Set<string>();
	for (const entry of exported) {
		const id = scriptEntryId(entry);
		if (seen.has(id)) {
			throw new Error(`Export ID collision: "${id}" appears more than once.`);
		}
		seen.add(id);
		if (typeof entry !== 'string' && entry.jinxes) {
			entry.jinxes = entry.jinxes.map((jinx) => ({ ...jinx, id: renamed.get(jinx.id) ?? jinx.id }));
		}
	}

	return [structuredClone(meta), ...exported];
}

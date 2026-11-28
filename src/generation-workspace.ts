import type { Catalog } from './data/catalog.js';
import { assignExportIds } from './export-ids.js';
import type { CharacterEntry, ScriptFile, ScriptEntry, MetaEntry } from './types.js';

/**
 * Mutable workspace for a single generation run.
 * Entries use base IDs throughout; export IDs are only assigned by toScriptFile.
 */
export class GenerationWorkspace {
	readonly catalog: Catalog;
	readonly meta: MetaEntry;
	readonly entries: ScriptEntry[];

	constructor(catalog: Catalog) {
		this.catalog = catalog;
		const { meta, entries } = catalog.baseScript;
		this.meta = structuredClone(meta);
		this.entries = structuredClone(entries) as ScriptEntry[];
	}

	toScriptFile(): ScriptFile {
		return assignExportIds([this.meta, ...this.entries], (id) => this.catalog.exportIdFor(id));
	}
}

/**
 * Find a character object in the script, expanding a string reference to a full
 * official role object in place if needed. Returns null if neither is present.
 */
export function findOrExpandCharacter(
	id: string,
	entries: ScriptFile,
	catalog: Catalog,
): CharacterEntry | null {
	const existing = entries.find(
		(entry): entry is CharacterEntry => typeof entry === 'object' && entry !== null && entry.id === id,
	);
	if (existing) {
		return existing;
	}

	const index = entries.indexOf(id);
	const role = catalog.rolesById.get(id);
	if (index === -1 || !role) {
		return null;
	}

	const clone = structuredClone(role.entry);
	clone.firstNight ??= catalog.firstNightOrder(id);
	clone.otherNight ??= catalog.otherNightOrder(id);
	clone.image ??= role.scriptImageUrls();
	entries[index] = clone;
	return clone;
}

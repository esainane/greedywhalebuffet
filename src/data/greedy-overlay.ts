/**
 * Materializes the Greedy script from the overlay, official roles and nightsheet.
 */

import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import overlaySchema from '../../schemas/greedy-overlay-schema.json';
import exceptionalCharactersSchema from '../../schemas/exceptional-characters-schema.json';
import scriptSchema from '../../schemas/script-schema.json';
import { CatalogEntry } from './catalog-entry.js';
import { getCoreTeamRank, SYNTHETIC_CHARACTER_IDS } from '../constants.js';
import { nightOrderCollator, nightOrderReferenceNames, resolveNightOrderReference } from '../night-order-reference.js';
import { formatNaturalList } from '../text-helpers.js';
import type { CharacterEntry, MetaEntry, NightsheetFile, ScriptFile } from '../types.js';

type NightPosition = number | string | null;
type Override = {
	why: 'clean' | 'balance' | 'fun' | 'quote' | 'qol';
	changes: Partial<Record<keyof CharacterEntry | 'firstNight' | 'otherNight', unknown>> & {
		name?: string;
		ability?: string;
		firstNight?: NightPosition;
		otherNight?: NightPosition;
	};
};
export type GreedyOverlay = {
	meta: MetaEntry;
	synthetic: CharacterEntry[];
	overrides: Record<string, Override>;
};
/** The Greedy script using base IDs, and the export ID of each overridden character. */
export type MaterializedGreedy = {
	script: ScriptFile;
	exportIds: ReadonlyMap<string, string>;
};

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
ajv.addSchema(scriptSchema, 'script-schema.json');
const validateOverlay = ajv.compile<GreedyOverlay>(overlaySchema);
const validateExceptionalCharacters = ajv.compile<readonly string[]>(exceptionalCharactersSchema);

export function assertGreedyOverlay(value: unknown, sourceName: string): asserts value is GreedyOverlay {
	if (!validateOverlay(value)) throw new Error(`${sourceName}: ${ajv.errorsText(validateOverlay.errors)}`);
}

export function materializeGreedy(
	overlay: GreedyOverlay,
	roles: readonly CharacterEntry[],
	nightsheet: NightsheetFile,
	exceptionalNames: readonly string[],
	version: string,
): MaterializedGreedy {
	const byId = new Map(roles.map((role) => [role.id, role]));
	if (byId.size !== roles.length) throw new Error('roles.json contains duplicate IDs.');
	const roleIds = new Set(byId.keys());
	const namesById = nightOrderReferenceNames(roles.map((role) => {
		const changes = overlay.overrides[role.id]?.changes;
		const abilityChanged = changes?.ability !== undefined && changes.ability !== role.ability;
		return { id: role.id, name: changes?.name ?? `${role.name}${abilityChanged ? ' Ω' : ''}` };
	}));
	if (!validateExceptionalCharacters(exceptionalNames)) {
		throw new Error(`exceptional-characters.json: ${ajv.errorsText(validateExceptionalCharacters.errors)}`);
	}
	const placeholder = '{exceptionalCharacters}';
	const lines = overlay.meta.bootlegger ?? [];
	if (lines.reduce((count, line) => count + line.split(placeholder).length - 1, 0) !== 1) {
		throw new Error('Exactly one bootlegger line must contain {exceptionalCharacters}.');
	}
	if (overlay.meta.name.split('{version}').length !== 2) {
		throw new Error('The overlay name must contain {version} exactly once.');
	}
	const meta = {
		...overlay.meta,
		name: overlay.meta.name.replace('{version}', version),
		bootlegger: lines.map((line) => line.replace(placeholder, formatNaturalList(exceptionalNames, 'or'))),
	};
	const syntheticById = new Map(overlay.synthetic.map((entry) => [entry.id, entry]));
	const syntheticIds = SYNTHETIC_CHARACTER_IDS;
	if (syntheticById.size !== syntheticIds.length || syntheticIds.some((id) => !syntheticById.has(id) || roleIds.has(id))) {
		throw new Error('Overlay must define the four distinct synthetic characters without colliding with official roles.');
	}

	const exportIds = new Map<string, string>();
	const exported = new Set<string>();
	for (const [id, override] of Object.entries(overlay.overrides)) {
		if (!byId.has(id) || getCoreTeamRank(byId.get(id)!.team) === Number.MAX_SAFE_INTEGER) {
			throw new Error(`Override "${id}" is not a core-team role.`);
		}
		const exportId = id + override.why;
		if (roleIds.has(exportId) || syntheticById.has(exportId) || exported.has(exportId)) {
			throw new Error(`Override ID "${exportId}" collides with another character.`);
		}
		exportIds.set(id, exportId);
		exported.add(exportId);
	}
	for (const role of roles.filter((entry) => getCoreTeamRank(entry.team) !== Number.MAX_SAFE_INTEGER)) {
		const customId = `${role.id}custom`;
		if (roleIds.has(customId) || syntheticById.has(customId) || exported.has(customId)) {
			throw new Error(`Automatic expansion ID "${customId}" collides with another character.`);
		}
	}

	const entries: ScriptFile = [meta, syntheticById.get('choosechars')!];
	const sorted = roles.filter((role) => getCoreTeamRank(role.team) !== Number.MAX_SAFE_INTEGER)
		.sort((a, b) => getCoreTeamRank(a.team)
			- getCoreTeamRank(b.team)
			|| nightOrderCollator.compare(a.name, b.name));
	for (const role of sorted) {
		const override = overlay.overrides[role.id];
		if (!override) {
			entries.push(role.id);
			continue;
		}
		const copy: Record<string, unknown> = structuredClone(role);
		const name = namesById.get(role.id)!;
		copy.name = name;
		delete copy.edition;
		if (copy.setup === false) delete copy.setup;
		if (Array.isArray(copy.reminders) && copy.reminders.length === 0) delete copy.reminders;
		if (Array.isArray(copy.remindersGlobal) && copy.remindersGlobal.length === 0) delete copy.remindersGlobal;
		copy.image = new CatalogEntry(role).scriptImageUrls();
		for (const night of ['firstNight', 'otherNight'] as const) {
			const index = nightsheet[night].indexOf(role.id);
			if (index !== -1) copy[night] = index + 1;
		}
		for (const [key, value] of Object.entries(override.changes)) {
			if (key === 'firstNight' || key === 'otherNight') {
				const position = value as NightPosition;
				if (position === null) delete copy[key];
				else copy[key] = typeof position === 'number'
					? position
					: resolveNightOrderReference(position, nightsheet[key], name, namesById, `${role.id}.${key}`);
			} else if (value === null) {
				delete copy[key];
			} else {
				copy[key] = structuredClone(value);
			}
		}
		entries.push(copy as CharacterEntry);
	}
	if (!byId.has('gardener')) throw new Error('roles.json is missing gardener.');
	entries.push(syntheticById.get('choosetravs')!, 'gardener', syntheticById.get('dealerschoice')!, syntheticById.get('choosecharsdummy')!);
	return { script: entries, exportIds };
}

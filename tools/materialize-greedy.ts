import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import overlaySchema from '../schemas/greedy-overlay-schema.json';
import exceptionalCharactersSchema from '../schemas/exceptional-characters-schema.json';
import scriptSchema from '../schemas/script-schema.json';
import rolesSchema from '../schemas/roles-schema.json';
import exceptionalCharacters from '../static/exceptional-characters.json';
import { CatalogEntry } from '../src/data/catalog-entry.js';
import { NIGHT_ORDER_SPECIAL_NAMES } from '../src/legacy-night-order.js';
import { formatNaturalList } from '../src/text-helpers.js';
import type { CharacterEntry, MappingFile, MetaEntry, NightsheetFile, ScriptFile } from '../src/types.js';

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

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
ajv.addSchema(scriptSchema, 'script-schema.json');
const validateExceptionalCharacters = ajv.compile<readonly string[]>(exceptionalCharactersSchema);

const teams = ['townsfolk', 'outsider', 'minion', 'demon'];
const collator = new Intl.Collator('en', { sensitivity: 'base' });

function nightPosition(
	position: NightPosition,
	night: readonly string[],
	label: string,
	name: string,
	namesById: ReadonlyMap<string, string>,
): number | undefined {
	if (position === null) return undefined;
	if (typeof position === 'number') return position;
	const match = /^([a-z0-9]+)([+-]?)$/.exec(position);
	const referenceName = match ? namesById.get(match[1]) : undefined;
	if (!match || referenceName === undefined) {
		throw new Error(`${label}: invalid night-order reference "${position}".`);
	}
	const index = night.indexOf(match[1]);
	if (index === -1) throw new Error(`${label}: "${match[1]}" is not in this night order.`);
	const comparison = collator.compare(name, referenceName);
	const offset = match[2] === '-' && comparison >= 0 ? -1 : match[2] === '+' && comparison <= 0 ? 1 : 0;
	return index + 1 + offset;
}

export function materializeGreedy(
	overlay: GreedyOverlay,
	roles: readonly CharacterEntry[],
	nightsheet: NightsheetFile,
	exceptionalNames: readonly string[],
): { script: ScriptFile; mappings: MappingFile } {
	const byId = new Map(roles.map((role) => [role.id, role]));
	if (byId.size !== roles.length) throw new Error('roles.json contains duplicate IDs.');
	const roleIds = new Set(byId.keys());
	const namesById = new Map(Object.entries(NIGHT_ORDER_SPECIAL_NAMES));
	for (const role of roles) {
		const changes = overlay.overrides[role.id]?.changes;
		const abilityChanged = changes?.ability !== undefined && changes.ability !== role.ability;
		namesById.set(role.id, changes?.name ?? `${role.name}${abilityChanged ? ' Ω' : ''}`);
	}
	if (!validateExceptionalCharacters(exceptionalNames)) {
		throw new Error(`exceptional-characters.json: ${ajv.errorsText(validateExceptionalCharacters.errors)}`);
	}
	const placeholder = '{exceptionalCharacters}';
	const lines = overlay.meta.bootlegger ?? [];
	if (lines.reduce((count, line) => count + line.split(placeholder).length - 1, 0) !== 1) {
		throw new Error('Exactly one bootlegger line must contain {exceptionalCharacters}.');
	}
	const meta = {
		...overlay.meta,
		bootlegger: lines.map((line) => line.replace(placeholder, formatNaturalList(exceptionalNames, 'or'))),
	};
	const syntheticById = new Map(overlay.synthetic.map((entry) => [entry.id, entry]));
	const syntheticIds = ['choosechars', 'choosetravs', 'dealerschoice', 'choosecharsdummy'];
	if (syntheticById.size !== syntheticIds.length || syntheticIds.some((id) => !syntheticById.has(id) || roleIds.has(id))) {
		throw new Error('Overlay must define the four distinct synthetic characters without colliding with official roles.');
	}

	const mappings: MappingFile = {};
	for (const [id, override] of Object.entries(overlay.overrides)) {
		if (!byId.has(id) || !teams.includes(byId.get(id)!.team)) {
			throw new Error(`Override "${id}" is not a core-team role.`);
		}
		const customId = id + override.why;
		if (roleIds.has(customId) || syntheticById.has(customId) || Object.hasOwn(mappings, customId)) {
			throw new Error(`Override ID "${customId}" collides with another character.`);
		}
		mappings[customId] = id;
	}
	for (const role of roles.filter((entry) => teams.includes(entry.team))) {
		const customId = `${role.id}custom`;
		if (roleIds.has(customId) || syntheticById.has(customId) || Object.hasOwn(mappings, customId)) {
			throw new Error(`Automatic expansion ID "${customId}" collides with another character.`);
		}
	}

	const entries: ScriptFile = [meta, syntheticById.get('choosechars')!];
	const sorted = roles.filter((role) => teams.includes(role.team))
		.sort((a, b) => teams.indexOf(a.team) - teams.indexOf(b.team) || collator.compare(a.name, b.name));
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
		copy.id = role.id + override.why;
		copy.image = new CatalogEntry(role, role.id, role.id).scriptImageUrls();
		for (const night of ['firstNight', 'otherNight'] as const) {
			const index = nightsheet[night].indexOf(role.id);
			if (index !== -1) copy[night] = index + 1;
		}
		for (const [key, value] of Object.entries(override.changes)) {
			if (key === 'firstNight' || key === 'otherNight') {
				const result = nightPosition(value as NightPosition, nightsheet[key], `${role.id}.${key}`, name, namesById);
				if (result === undefined) delete copy[key];
				else copy[key] = result;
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
	return { script: entries, mappings };
}

export async function materializeGreedyFiles(root: string): Promise<void> {
	const staticRoot = path.join(root, 'static');
	const [overlayRaw, rolesRaw, nightsRaw] = await Promise.all(
		['greedy-overlay.json', 'roles.json', 'nightsheet.json'].map(async (file) =>
			JSON.parse(await readFile(path.join(staticRoot, file), 'utf8')) as unknown),
	);
	const validateOverlay = ajv.compile<GreedyOverlay>(overlaySchema);
	if (!validateOverlay(overlayRaw)) throw new Error(`greedy-overlay.json: ${ajv.errorsText(validateOverlay.errors)}`);
	const validateRoles = ajv.compile<CharacterEntry[]>(rolesSchema);
	if (!validateRoles(rolesRaw)) throw new Error(`roles.json: ${ajv.errorsText(validateRoles.errors)}`);
	if (typeof nightsRaw !== 'object' || nightsRaw === null || !('firstNight' in nightsRaw) || !('otherNight' in nightsRaw)
		|| !Array.isArray(nightsRaw.firstNight) || !Array.isArray(nightsRaw.otherNight)
		|| !nightsRaw.firstNight.every((id: unknown) => typeof id === 'string')
		|| !nightsRaw.otherNight.every((id: unknown) => typeof id === 'string')
		|| new Set(nightsRaw.firstNight).size !== nightsRaw.firstNight.length
		|| new Set(nightsRaw.otherNight).size !== nightsRaw.otherNight.length) {
		throw new Error('nightsheet.json must contain firstNight and otherNight arrays.');
	}
	const { script, mappings } = materializeGreedy(overlayRaw, rolesRaw, nightsRaw as NightsheetFile, exceptionalCharacters);
	const validateScript = ajv.compile(scriptSchema);
	if (!validateScript(script)) throw new Error(`Materialized greedy.json: ${ajv.errorsText(validateScript.errors)}`);
	await Promise.all([
		writeFile(path.join(staticRoot, 'greedy.json'), `${JSON.stringify(script, null, 2)}\n`),
		writeFile(path.join(staticRoot, 'id_mappings.json'), `${JSON.stringify(mappings, null, 2)}\n`),
	]);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	await materializeGreedyFiles(root);
}

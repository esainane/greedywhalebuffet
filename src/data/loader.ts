/**
 * Data loading utilities for fetching JSON resources.
 */

import type {
	ScriptFile,
	CharacterEntry,
	CatalogCharacter,
	JinxFile,
	NightsheetFile,
	MappingFile,
} from '../types.js';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import {
	FILTERABLE_TEAMS,
} from '../constants.js';
import {
	DATA_SOURCES_MANIFEST_URL,
	getCoreSourceByName,
	parseDataSourcesManifest,
	type DataSourcesManifest,
} from './manifest.js';
import scriptSchema from '../../schemas/script-schema.json';
import greedierSchema from '../../schemas/greedier-schema.json';
import jinxSchema from '../../schemas/jinx-schema.json';
import { parseScriptFile } from '../model/script-document.js';
import { nightOrderReferenceNames, resolveNightOrderReference } from '../night-order-reference.js';
import { Catalog, NightOrderIndex } from './catalog.js';

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

const validateScriptFile = ajv.compile<ScriptFile>(scriptSchema);
const validateGreedierData = ajv.compile<ScriptFile>(greedierSchema);
const validateJinxData = ajv.compile<JinxFile>(jinxSchema);

type GreedierCharacterSource = Omit<CharacterEntry, 'firstNight' | 'otherNight'> & {
	firstNight?: number | string;
	otherNight?: number | string;
};

function assertSchemaValid(data: unknown, validate: ValidateFunction, sourceName: string): void {
	if (validate(data)) {
		return;
	}

	const details = ajv.errorsText(validate.errors, { separator: '; ' });
	throw new Error(`${sourceName} failed schema validation: ${details}`);
}

function isStringArray(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

function isMappingFile(value: unknown): value is MappingFile {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return false;
	}

	return Object.values(value).every((entry) => typeof entry === 'string');
}

/** Rewrite exported Greedy IDs back to base IDs, returning the export IDs by base ID. */
function toBaseIds(
	script: ScriptFile,
	mappingFile: Readonly<MappingFile>,
	sourceName: string,
): { script: ScriptFile; exportIds: Map<string, string> } {
	const exportIds = new Map<string, string>();
	const rewritten = script.map((entry) => {
		if (!isCharacterEntry(entry) || !Object.hasOwn(mappingFile, entry.id)) {
			return entry;
		}
		const baseId = mappingFile[entry.id];
		if (exportIds.has(baseId)) {
			throw new Error(`${sourceName} is not one-to-one: "${exportIds.get(baseId)}" and "${entry.id}" both map to "${baseId}".`);
		}
		exportIds.set(baseId, entry.id);
		return { ...entry, id: baseId };
	});
	return { script: rewritten, exportIds };
}

function isNightsheetFile(value: unknown): value is NightsheetFile {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return false;
	}

	const record = value as Record<string, unknown>;
	return isStringArray(record.firstNight) && isStringArray(record.otherNight);
}

function isCharacterEntryArray(value: unknown): value is CharacterEntry[] {
	return (
		Array.isArray(value) &&
		value.every(
			(entry) =>
				typeof entry === 'object' &&
				entry !== null &&
				!Array.isArray(entry) &&
				typeof (entry as { id?: unknown }).id === 'string' &&
				(entry as { id: string }).id !== '_meta',
		)
	);
}

function isCharacterEntry(value: unknown): value is CharacterEntry {
	return (
		typeof value === 'object' &&
		value !== null &&
		!Array.isArray(value) &&
		typeof (value as { id?: unknown }).id === 'string' &&
		(value as { id: string }).id !== '_meta'
	);
}

function extractFilterableCharactersFromScriptFile(data: ScriptFile): CharacterEntry[] {
	const extracted: CharacterEntry[] = [];
	for (const entry of data) {
		if (!isCharacterEntry(entry)) {
			continue;
		}

		if (!entry.team || !FILTERABLE_TEAMS.has(entry.team)) {
			continue;
		}

		extracted.push(entry);
	}

	return extracted;
}

/** Resolves night-order references in a Greedier character to integer positions. */
export function resolveGreedierNightOrder(
	character: GreedierCharacterSource,
	nightsheet: Readonly<NightsheetFile>,
	referenceNames: ReadonlyMap<string, string>,
	sourceName: string,
): CharacterEntry {
	const { firstNight, otherNight, ...rest } = character;
	const resolved: CharacterEntry = rest;
	for (const [night, position] of [['firstNight', firstNight], ['otherNight', otherNight]] as const) {
		if (position === undefined) continue;
		resolved[night] = typeof position === 'number'
			? position
			: resolveNightOrderReference(
				position,
				nightsheet[night],
				character.name,
				referenceNames,
				`${sourceName}: ${character.id}.${night}`,
			);
	}
	return resolved;
}

async function fetchJsonSource(path: string, signal?: AbortSignal): Promise<unknown> {
	const response = await fetch(path, { cache: 'no-store', signal });
	if (!response.ok) {
		throw new Error(`${path} fetch failed (${response.status}).`);
	}

	const content = await response.text();
	try {
		return JSON.parse(content) as unknown;
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		throw new Error(`${path} contains invalid JSON: ${message}`, {
			cause: error,
		});
	}
}

export type JsonSourceLoader = (path: string, signal?: AbortSignal) => Promise<unknown>;

async function fetchJsonSourcesInParallel(
	paths: readonly string[],
	signal?: AbortSignal,
	loadJsonSource: JsonSourceLoader = fetchJsonSource,
): Promise<Map<string, unknown>> {
	const entries = await Promise.all(
		paths.map(async (path) => [path, await loadJsonSource(path, signal)] as const),
	);

	return new Map(entries);
}

function parseManifest(rawManifest: unknown): DataSourcesManifest {
	return parseDataSourcesManifest(rawManifest, 'data_sources_manifest.json');
}

/**
 * Load all JSON data sources in parallel.
 * Constructs and returns an immutable Catalog.
 */
export async function loadLatestJson(options: {
	signal?: AbortSignal;
	loadJsonSource?: JsonSourceLoader;
} = {}): Promise<{ catalog: Catalog }> {
	const loadJsonSource = options.loadJsonSource ?? fetchJsonSource;
	const rawManifest = await loadJsonSource(DATA_SOURCES_MANIFEST_URL, options.signal);
	const manifest = parseManifest(rawManifest);

	const allSourcePaths = [
		...manifest.coreSources.map((source) => source.path),
		...manifest.greedierScripts.map((source) => source.path),
	];
	const parsedByPath = await fetchJsonSourcesInParallel(allSourcePaths, options.signal, loadJsonSource);

	const greedyPath = getCoreSourceByName(manifest, 'greedyScript').path;
	const greedyJinxPath = getCoreSourceByName(manifest, 'greedyJinxes').path;
	const greedierJinxPath = getCoreSourceByName(manifest, 'greedierJinxes').path;
	const mappingPath = getCoreSourceByName(manifest, 'idMappings').path;
	const rolesPath = getCoreSourceByName(manifest, 'rolesScript').path;
	const nightsheetPath = getCoreSourceByName(manifest, 'nightsheet').path;
	const jinxPath = getCoreSourceByName(manifest, 'officialJinxes').path;

	const greedyParsed = parsedByPath.get(greedyPath);
	const greedyJinxParsed = parsedByPath.get(greedyJinxPath);
	const greedierJinxParsed = parsedByPath.get(greedierJinxPath);
	const mappingFileParsed = parsedByPath.get(mappingPath);
	const rolesParsed = parsedByPath.get(rolesPath);
	const nightsheetParsed = parsedByPath.get(nightsheetPath);
	const jinxParsed = parsedByPath.get(jinxPath);

	assertSchemaValid(greedyParsed, validateScriptFile, greedyPath);
	assertSchemaValid(greedyJinxParsed, validateJinxData, greedyJinxPath);
	assertSchemaValid(greedierJinxParsed, validateJinxData, greedierJinxPath);
	assertSchemaValid(rolesParsed, validateScriptFile, rolesPath);
	assertSchemaValid(jinxParsed, validateJinxData, jinxPath);

	for (const source of manifest.greedierScripts) {
		const parsed = parsedByPath.get(source.path);
		assertSchemaValid(parsed, validateGreedierData, source.path);
	}

	if (!isMappingFile(mappingFileParsed)) {
		throw new Error(`${mappingPath} has an unexpected shape.`);
	}

	const { script: greedyScript, exportIds } = toBaseIds(greedyParsed as ScriptFile, mappingFileParsed, mappingPath);
	const greedyDocument = parseScriptFile(greedyScript, greedyPath);

	if (!isNightsheetFile(nightsheetParsed)) {
		throw new Error(`${nightsheetPath} has an unexpected shape.`);
	}

	if (!isCharacterEntryArray(rolesParsed)) {
		throw new Error(`${rolesPath} must be an array of character objects.`);
	}
	const importedBaseRoles = rolesParsed.filter(
		(entry) => entry.team !== 'loric' && entry.team !== 'traveller',
	);
	// Greedier references sort against the names exported in the Greedy script.
	const nightOrderNames = nightOrderReferenceNames(
		rolesParsed,
		greedyScript.filter(isCharacterEntry),
	);

	const greedierCharactersById = new Map<string, CatalogCharacter>();
	const greedierCharacterSourceById = new Map<string, string>();
	for (const source of manifest.greedierScripts) {
		const greedierData = parsedByPath.get(source.path);
		if (!Array.isArray(greedierData)) {
			continue;
		}

		const scriptEntries = greedierData as ScriptFile;
		const sourceSet = source.sourceSet;
		for (const extracted of extractFilterableCharactersFromScriptFile(scriptEntries)) {
			const character = resolveGreedierNightOrder(extracted, nightsheetParsed, nightOrderNames, source.path);
			const existingSourcePath = greedierCharacterSourceById.get(character.id);
			if (existingSourcePath) {
				throw new Error(
					`Duplicate Greedier character id "${character.id}" found in ${existingSourcePath} and ${source.path}.`,
				);
			}

			greedierCharactersById.set(character.id, {
				entry: {
					...character,
				},
				sourceSet,
			});
			greedierCharacterSourceById.set(character.id, source.path);
		}
	}

	const greedierCharactersData = [...greedierCharactersById.values()];

	const catalog = Catalog.create({
		baseScript: greedyDocument,
		roles: importedBaseRoles,
		greedierCharacters: greedierCharactersData,
		exportIds,
		nightOrder: new NightOrderIndex(nightsheetParsed),
		officialJinxes: jinxParsed as JinxFile,
		greedyJinxes: greedyJinxParsed as JinxFile,
		greedierJinxes: greedierJinxParsed as JinxFile,
	});

	return { catalog };
}

import {
	defaultGenerationOptions,
	isGenerationOptionName,
} from '../options.js';
import type { GenerationOptions } from '../types.js';
import legacyCharacterIds from './preferences-v4-id-mappings.json';

export type Preferences = {
	options: GenerationOptions;
	bannedCharacterIds: string[];
	greedierSortBySet: boolean;
	greedierLoricDefaultsApplied: boolean;
};

type StoredPreferencesV4 = {
	version: 4;
	options?: unknown;
	bannedCharacterIds?: unknown;
	greedierSortBySet?: unknown;
	greedierLoricDefaultsApplied?: unknown;
};

type StoredPreferencesV5 = Omit<StoredPreferencesV4, 'version'> & { version: 5 };

type StoredPreferencesV6 = Omit<StoredPreferencesV5, 'version'> & { version: 6 };

type StoredPreferencesV3 = {
	version: 3;
	options?: unknown;
	bannedCharacterIds?: unknown;
	greedierSortBySet?: unknown;
	greedierLoricDefaultsApplied?: unknown;
};

type StoredPreferencesV2 = {
	version: 2;
	options?: unknown;
	bannedCharacterIds?: unknown;
	greedierSortBySet?: unknown;
};

type StoredPreferencesLegacy = {
	options?: unknown;
	bannedCharacterIds?: unknown;
	greedierSortBySet?: unknown;
};

type StoredPreferencesV1 = {
	version: 1;
	options?: unknown;
	bannedCharacterIds?: unknown;
	greedierSortBySet?: unknown;
};

export const CURRENT_PREFERENCES_VERSION = 6;

export function defaultPreferences(): Preferences {
	return {
		options: defaultGenerationOptions(),
		bannedCharacterIds: [],
		greedierSortBySet: true,
		greedierLoricDefaultsApplied: false,
	};
}

function normalizeOptions(rawOptions: unknown): GenerationOptions {
	const options = defaultGenerationOptions();
	if (!rawOptions || typeof rawOptions !== 'object') {
		return options;
	}

	for (const [key, value] of Object.entries(rawOptions)) {
		if (!isGenerationOptionName(key) || typeof value !== 'boolean') {
			continue;
		}
		options[key] = value;
	}

	return options;
}

function normalizeBannedCharacterIds(rawValue: unknown): string[] {
	if (!Array.isArray(rawValue)) {
		return [];
	}

	const uniqueIds = new Set<string>();
	for (const value of rawValue) {
		if (typeof value === 'string') {
			uniqueIds.add(value);
		}
	}

	return [...uniqueIds];
}

function normalizeGreedierSortBySet(rawValue: unknown): boolean {
	return typeof rawValue === 'boolean' ? rawValue : true;
}

function normalizeGreedierLoricDefaultsApplied(rawValue: unknown): boolean {
	return rawValue === true;
}

function normalizeStoredPreferences(
	raw:
		| StoredPreferencesLegacy
		| StoredPreferencesV1
		| StoredPreferencesV2
		| StoredPreferencesV3
		| StoredPreferencesV4
		| StoredPreferencesV5
		| StoredPreferencesV6,
): Preferences {
	return {
		options: normalizeOptions(raw.options),
		bannedCharacterIds: normalizeBannedCharacterIds(raw.bannedCharacterIds),
		greedierSortBySet: normalizeGreedierSortBySet(raw.greedierSortBySet),
		greedierLoricDefaultsApplied: normalizeGreedierLoricDefaultsApplied(
			'greedierLoricDefaultsApplied' in raw ? raw.greedierLoricDefaultsApplied : undefined,
		),
	};
}

const V2_EXCEPTIONAL_CHARACTER_ID_RENAMES = new Map<string, string>([
	['choose_your_chars', 'choosechars'],
	['choose_your_chars_dummy', 'choosecharsdummy'],
	['choose_a_own_trv', 'choosetravs'],
	['mayor_mayor', 'mayorbalance'],
	['vortox_poppppp', 'vortoxclean'],
	['yaggababble_poppppp', 'yaggababbleclean'],
]);

function migrateCharacterIdToV2(id: string): string {
	const exceptionalRename = V2_EXCEPTIONAL_CHARACTER_ID_RENAMES.get(id);
	if (exceptionalRename !== undefined) {
		return exceptionalRename;
	}
	if (id.endsWith('_popppp')) {
		return `${id.slice(0, -'_popppp'.length)}clean`;
	}
	if (id.endsWith('_ultimate')) {
		return `${id.slice(0, -'_ultimate'.length)}balance`;
	}
	if (id.endsWith('_wewew')) {
		return `${id.slice(0, -'_wewew'.length)}fun`;
	}
	if (id.endsWith('_winningclub')) {
		return id.slice(0, -'_winningclub'.length);
	}
	if (id.endsWith('_custom')) {
		return `${id.slice(0, -'_custom'.length)}custom`;
	}
	return id;
}

function migratePreferencesToV2(
	raw: StoredPreferencesLegacy | StoredPreferencesV1,
): Preferences {
	const preferences = normalizeStoredPreferences(raw);
	preferences.bannedCharacterIds = [
		...new Set(preferences.bannedCharacterIds.map(migrateCharacterIdToV2)),
	];
	return preferences;
}

function migratePreferencesToV3(
	raw: StoredPreferencesLegacy | StoredPreferencesV1 | StoredPreferencesV2,
): Preferences {
	return normalizeStoredPreferences(raw);
}

const V4_CHARACTER_ID_RENAMES = new Map<string, string>([
	['damsel', 'damselquote'],
	['goblin', 'goblinquote'],
	['organgrinder', 'organgrinderqol'],
]);

function migrateCharacterIdToV4(id: string): string {
	return V4_CHARACTER_ID_RENAMES.get(id) ?? id;
}

function migratePreferencesToV4(
	raw: StoredPreferencesLegacy | StoredPreferencesV1 | StoredPreferencesV2 | StoredPreferencesV3,
): Preferences {
	const preferences = normalizeStoredPreferences(raw);
	preferences.bannedCharacterIds = [
		...new Set(preferences.bannedCharacterIds.map(migrateCharacterIdToV4)),
	];
	return preferences;
}

function migratePreferencesToV5(preferences: Preferences): Preferences {
	// This snapshot must remain fixed even when future export suffixes change.
	const legacyIds: Readonly<Record<string, string>> = legacyCharacterIds;
	return {
		...preferences,
		bannedCharacterIds: [...new Set(preferences.bannedCharacterIds.map((id) =>
			Object.hasOwn(legacyIds, id) ? legacyIds[id] : id))],
	};
}

const V6_INVERTED_OPTION_RENAMES = new Map<string, string>([
	['addSpiritOfIvory', 'allowMultipleExtraEvil'],
	['noDemonBluffs', 'giveDemonBluffs'],
]);

/**
 * Rename the options whose meaning was reversed in v6, inverting their stored values.
 * This must run on the raw options, as normalization drops names which are no longer defined.
 */
function migrateRawOptionsToV6(rawOptions: unknown): unknown {
	if (!rawOptions || typeof rawOptions !== 'object') {
		return rawOptions;
	}

	return Object.fromEntries(Object.entries(rawOptions).map(([name, value]: [string, unknown]) => {
		const invertedName = V6_INVERTED_OPTION_RENAMES.get(name);
		return invertedName !== undefined && typeof value === 'boolean'
			? [invertedName, !value]
			: [name, value];
	}));
}

export type ParsedPreferences = {
	preferences: Preferences;
	migrated: boolean;
	parseError: boolean;
};

export function parseStoredPreferences(serialized: string | null): ParsedPreferences {
	if (!serialized) {
		return {
			preferences: defaultPreferences(),
			migrated: false,
			parseError: false,
		};
	}

	let parsedUnknown: unknown;
	try {
		parsedUnknown = JSON.parse(serialized) as unknown;
	} catch {
		return {
			preferences: defaultPreferences(),
			migrated: false,
			parseError: true,
		};
	}

	if (!parsedUnknown || typeof parsedUnknown !== 'object' || Array.isArray(parsedUnknown)) {
		return {
			preferences: defaultPreferences(),
			migrated: false,
			parseError: true,
		};
	}

	const parsedRecord = parsedUnknown as Record<string, unknown>;
	const hasVersion = 'version' in parsedRecord;
	const version = hasVersion ? parsedRecord.version : undefined;

	if (version === CURRENT_PREFERENCES_VERSION) {
		return {
			preferences: normalizeStoredPreferences(parsedRecord),
			migrated: false,
			parseError: false,
		};
	}

	const olderRecord = {
		...parsedRecord,
		options: migrateRawOptionsToV6(parsedRecord.options),
	};

	if (version === 5) {
		return {
			preferences: normalizeStoredPreferences(olderRecord),
			migrated: true,
			parseError: false,
		};
	}

	if (version === 4) {
		return {
			preferences: migratePreferencesToV5(normalizeStoredPreferences(olderRecord)),
			migrated: true,
			parseError: false,
		};
	}

	if (version === 3) {
		return {
			preferences: migratePreferencesToV5(migratePreferencesToV4(olderRecord)),
			migrated: true,
			parseError: false,
		};
	}

	if (version === 2) {
		return {
			preferences: migratePreferencesToV5(migratePreferencesToV4(
				migratePreferencesToV3(olderRecord),
			)),
			migrated: true,
			parseError: false,
		};
	}

	if (version === 1 || !hasVersion) {
		return {
			preferences: migratePreferencesToV5(migratePreferencesToV4(
				migratePreferencesToV3(
					migratePreferencesToV2(olderRecord),
				),
			)),
			migrated: true,
			parseError: false,
		};
	}

	return {
		preferences: defaultPreferences(),
		migrated: false,
		parseError: true,
	};
}

export function serializePreferences(preferences: Preferences): string {
	return JSON.stringify({
		version: CURRENT_PREFERENCES_VERSION,
		options: preferences.options,
		bannedCharacterIds: preferences.bannedCharacterIds,
		greedierSortBySet: preferences.greedierSortBySet,
		greedierLoricDefaultsApplied: preferences.greedierLoricDefaultsApplied,
	});
}

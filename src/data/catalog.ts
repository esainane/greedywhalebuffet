import type {
	ScriptDocument,
	CharacterEntry,
	JinxFile,
	NightsheetFile,
	CatalogCharacter,
	SelectableCharacter,
	ScriptEntry,
	RichCharacterReference,
} from '../types.js';
import { CatalogEntry } from './catalog-entry.js';
import { CUSTOM_CHARACTER_ID_SUFFIX, FILTERABLE_TEAMS, NON_SELECTABLE_BASE_SCRIPT_IDS } from '../constants.js';
import { scriptEntryId } from '../model/script-document.js';

export type CatalogParams = {
	baseScript: ScriptDocument;
	roles: CharacterEntry[];
	greedierCharacters: CatalogCharacter[];
	/** Export IDs for characters the base script changes, by base ID. */
	exportIds: ReadonlyMap<string, string>;
	nightOrder: NightOrderIndex;
	officialJinxes: JinxFile;
	greedyJinxes: JinxFile;
	greedierJinxes: JinxFile;
};

/** Night-order index with O(1) position lookups. */
export class NightOrderIndex {
	private readonly firstNightByBaseId: ReadonlyMap<string, number>;
	private readonly otherNightByBaseId: ReadonlyMap<string, number>;
	private readonly firstNightOrdered: readonly string[];
	private readonly otherNightOrdered: readonly string[];

	constructor(nightsheet: Readonly<NightsheetFile>) {
		this.firstNightOrdered = nightsheet.firstNight;
		this.otherNightOrdered = nightsheet.otherNight;
		this.firstNightByBaseId = new Map(nightsheet.firstNight.map((id, i) => [id, i + 1]));
		this.otherNightByBaseId = new Map(nightsheet.otherNight.map((id, i) => [id, i + 1]));
	}

	firstNight(baseId: string): number | undefined {
		return this.firstNightByBaseId.get(baseId);
	}

	otherNight(baseId: string): number | undefined {
		return this.otherNightByBaseId.get(baseId);
	}

	toNightsheetFile(): NightsheetFile {
		return {
			firstNight: [...this.firstNightOrdered],
			otherNight: [...this.otherNightOrdered],
		};
	}
}

/**
 * Immutable catalog of all application data, constructed once per load.
 * All lookups are O(1). No mutation after construction.
 */
export class Catalog {
	readonly baseScript: ScriptDocument;
	private readonly exportIds: ReadonlyMap<string, string>;
	readonly nightOrder: NightOrderIndex;
	readonly officialJinxes: Readonly<JinxFile>;
	readonly greedyJinxes: Readonly<JinxFile>;
	readonly greedierJinxes: Readonly<JinxFile>;

	/** Base roles indexed by base ID. */
	readonly rolesById: ReadonlyMap<string, CatalogEntry>;

	/** Flat human readable name to team. */
	readonly textNameTeams: readonly RichCharacterReference[];

	/** Greedier characters indexed by their ID. */
	readonly greedierById: ReadonlyMap<string, CatalogEntry>;

	/**
	 * Lookup precedence is Greedier entry, then official role, then inline base-script entry.
	 * Greedy overrides keep their base ID and therefore do not replace the official role here.
	 */
	private readonly allEntriesById: Map<string, CatalogEntry>;

	private constructor(params: CatalogParams) {
		this.baseScript = params.baseScript;
		this.exportIds = params.exportIds;
		this.nightOrder = params.nightOrder;
		this.officialJinxes = params.officialJinxes;
		this.greedyJinxes = params.greedyJinxes;
		this.greedierJinxes = params.greedierJinxes;

		const allEntries = new Map<string, CatalogEntry>();

		const rolesById = new Map<string, CatalogEntry>();
		for (const role of params.roles) {
			const catalogEntry = new CatalogEntry({ ...role });
			rolesById.set(role.id, catalogEntry);
			allEntries.set(role.id, catalogEntry);
		}
		this.rolesById = rolesById;

		const greedierById = new Map<string, CatalogEntry>();
		for (const { entry, sourceSet } of params.greedierCharacters) {
			const cloned: CharacterEntry = { ...entry, edition: 'greedier' };
			const catalogEntry = new CatalogEntry(cloned, sourceSet);
			greedierById.set(entry.id, catalogEntry);
			allEntries.set(entry.id, catalogEntry);
		}
		this.greedierById = greedierById;

		this.textNameTeams = [...rolesById.values(), ...greedierById.values()].map((character) => ({
			name: character.name,
			team: character.team,
		}));

		// Index any inline character objects from the base script that aren't in roles.
		for (const entry of params.baseScript.entries) {
			if (typeof entry === 'string') continue;
			if (allEntries.has(entry.id)) continue;
			const catalogEntry = new CatalogEntry({ ...entry });
			allEntries.set(entry.id, catalogEntry);
		}

		this.allEntriesById = allEntries;
	}

	static create(params: CatalogParams): Catalog {
		return new Catalog(params);
	}

	/**
	 * Resolve a character ID to its CatalogEntry.
	 * Returns null if the ID is not known to this catalog.
	 */
	lookupById(id: string): CatalogEntry | null {
		return this.allEntriesById.get(id) ?? null;
	}

	/**
	 * The ID a character object is exported under, if it differs from its base ID.
	 * Official roles must not be exported as objects under their official ID.
	 */
	exportIdFor(id: string): string | undefined {
		return this.exportIds.get(id)
			?? (this.rolesById.has(id) ? `${id}${CUSTOM_CHARACTER_ID_SUFFIX}` : undefined);
	}

	/**
	 * Create a SelectableCharacter from a raw CharacterEntry.
	 * Uses the entry's own image data when present; falls back to catalog image resolution.
	 * Attaches sourceSet from greedierById when the entry is a Greedier character.
	 */
	selectableFor(entry: CharacterEntry): SelectableCharacter {
		return {
			...new CatalogEntry(entry).toSelectable(),
			sourceSet: this.greedierById.get(entry.id)?.sourceSet,
		};
	}

	/**
	 * Resolve the nightsheet first-night order for a character ID.
	 */
	firstNightOrder(id: string): number | undefined {
		return this.nightOrder.firstNight(id);
	}

	/**
	 * Resolve the nightsheet other-night order for a character ID.
	 */
	otherNightOrder(id: string): number | undefined {
		return this.nightOrder.otherNight(id);
	}

	/**
	 * Return selectable base-script characters in script order.
	 * Uses inline entry image data when present and skips non-selectable and non-filterable entries.
	 */
	baseSelectableCharacters(): SelectableCharacter[] {
		const characters: SelectableCharacter[] = [];

		for (const entry of this.baseScript.entries) {
			const id = scriptEntryId(entry);
			if (id === 'choosechars') continue;
			if (NON_SELECTABLE_BASE_SCRIPT_IDS.has(id)) continue;

			const catalogEntry = this.lookupById(id);
			if (!catalogEntry || !FILTERABLE_TEAMS.has(catalogEntry.team)) continue;

			characters.push(this.toSelectableCharacter(entry, catalogEntry));
		}

		return characters;
	}

	private toSelectableCharacter(entry: ScriptEntry, catalogEntry: CatalogEntry): SelectableCharacter {
		return typeof entry === 'string' ? catalogEntry.toSelectable() : this.selectableFor(entry);
	}
}

import type { CharacterEntry, SelectableCharacter } from '../types.js';
import { FILTERABLE_TEAMS } from '../constants.js';

const GREEDY_HOST_PREFIX = 'https://greedy.antihype.space/';

function normalizeImageUrl(url: string): string {
	return url.startsWith(GREEDY_HOST_PREFIX) ? url.slice(GREEDY_HOST_PREFIX.length) : url;
}

function fallbackUrls(baseId: string, edition: string, team: string): string[] {
	const [teamId, otherId] = ['townsfolk', 'outsider'].includes(team) ? ['g', 'e'] : ['e', 'g'];
	return [
		`${GREEDY_HOST_PREFIX}icons/${edition}/${baseId}_${teamId}.webp`,
		`${GREEDY_HOST_PREFIX}icons/${edition}/${baseId}_${otherId}.webp`,
	];
}

function fallbackDisplayUrl(team: string): string {
	const basename = FILTERABLE_TEAMS.has(team) ? team : 'custom';
	return `${GREEDY_HOST_PREFIX}icons/generic/${basename}.webp`;
}

/**
 * A character entry enriched with catalog-level identity and image helpers.
 * Owns image computation for one character.
 */
export class CatalogEntry {
	readonly entry: CharacterEntry;
	readonly sourceSet: number | undefined;

	constructor(entry: CharacterEntry, sourceSet?: number) {
		this.entry = entry;
		this.sourceSet = sourceSet;
	}

	get id(): string { return this.entry.id; }
	get name(): string { return this.entry.name; }
	get team(): string { return this.entry.team; }
	get edition(): string | undefined { return this.entry.edition; }

	/** Absolute URLs for use in exported script payloads. */
	scriptImageUrls(): string[] {
		const image = this.entry.image;
		if (!FILTERABLE_TEAMS.has(this.team)) {
			throw new Error(`Cannot resolve image for non-filterable team: ${this.id}`);
		}
		if (typeof image === 'string') return [image];
		if (Array.isArray(image)) return image;
		return fallbackUrls(this.id, this.entry.edition ?? 'carousel', this.team);
	}

	/** Primary image URL, with generic fallback. */
	primaryImageUrl(): string {
		if (!FILTERABLE_TEAMS.has(this.team)) return fallbackDisplayUrl(this.team);
		if (this.sourceSet !== undefined && this.entry.image === undefined) {
			return fallbackDisplayUrl(this.team);
		}
		return this.scriptImageUrls()[0] ?? fallbackDisplayUrl(this.team);
	}

	/** Build the SelectableCharacter view model from this entry. */
	toSelectable(): SelectableCharacter {
		return {
			id: this.entry.id,
			name: this.entry.name,
			team: this.entry.team,
			edition: this.entry.edition,
			imageUrl: normalizeImageUrl(this.primaryImageUrl()),
			sourceSet: this.sourceSet,
		};
	}
}

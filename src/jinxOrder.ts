import type { CharacterEntry } from './types.js';
import { getCoreTeamRank } from './constants.js';
import { nightOrderCollator } from './night-order-reference.js';

export type JinxSortCharacter = {
	id: string;
	name?: string;
	team?: string;
};

type CanonicalJinxOrderEntry = {
	source: JinxSortCharacter;
	target: JinxSortCharacter;
	originalOrder?: number;
};

export function getTeamSortRank(team: string | undefined): number {
	return getCoreTeamRank(team);
}

function getDisplayName(character: JinxSortCharacter): string {
	return character.name ?? character.id;
}

function compareDisplayNames(a: JinxSortCharacter, b: JinxSortCharacter): number {
	return nightOrderCollator.compare(getDisplayName(a), getDisplayName(b));
}

export function compareCanonicalCharacterOrder(
	a: JinxSortCharacter,
	b: JinxSortCharacter,
): number {
	const teamRankDifference = getTeamSortRank(a.team) - getTeamSortRank(b.team);
	if (teamRankDifference !== 0) {
		return teamRankDifference;
	}

	const nameCompare = compareDisplayNames(a, b);
	if (nameCompare !== 0) {
		return nameCompare;
	}

	return a.id.localeCompare(b.id, 'en');
}

export function compareCanonicalJinxOrder(
	a: CanonicalJinxOrderEntry,
	b: CanonicalJinxOrderEntry,
): number {
	const sourceNameCompare = compareCanonicalCharacterOrder(a.source, b.source);
	if (sourceNameCompare !== 0) {
		return sourceNameCompare;
	}

	const targetNameCompare = compareCanonicalCharacterOrder(a.target, b.target);
	if (targetNameCompare !== 0) {
		return targetNameCompare;
	}

	return (a.originalOrder ?? 0) - (b.originalOrder ?? 0);
}

export function characterToSortCharacter(entry: CharacterEntry): JinxSortCharacter {
	return {
		id: entry.id,
		name: entry.name,
		team: entry.team,
	};
}

export function scriptEntryToSortCharacter(entry: unknown): JinxSortCharacter | null {
	if (typeof entry !== 'object' || entry === null || !('id' in entry)) {
		return null;
	}

	const maybeCharacter = entry as { id?: unknown; name?: unknown; team?: unknown };
	if (typeof maybeCharacter.id !== 'string') {
		return null;
	}

	return {
		id: maybeCharacter.id,
		name: typeof maybeCharacter.name === 'string' ? maybeCharacter.name : maybeCharacter.id,
		team: typeof maybeCharacter.team === 'string' ? maybeCharacter.team : undefined,
	};
}

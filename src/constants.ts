/**
 * Application-wide constants.
 */

import scriptSchema from '../schemas/script-schema.json';

// Message constants
export const DUPLICATE_LINE = 'Duplicate characters might be in play.';
export const REMOVED_CHARACTERS_PREFIX = 'The following characters are not available: ';

// Character filtering
export const CORE_TEAM_ORDER = ['townsfolk', 'outsider', 'minion', 'demon'] as const;

export function getCoreTeamRank(team: string | undefined): number {
	const rank = CORE_TEAM_ORDER.findIndex((coreTeam) => coreTeam === team);
	return rank === -1 ? Number.MAX_SAFE_INTEGER : rank;
}

export const FILTERABLE_TEAMS = new Set([
	...CORE_TEAM_ORDER,
	'loric',
	'traveller',
]);

export const SYNTHETIC_CHARACTER_IDS = [
	'choosechars',
	'choosetravs',
	'dealerschoice',
	'choosecharsdummy',
] as const;

export const NON_SELECTABLE_BASE_SCRIPT_IDS = new Set([
	'choosetravs',
	'choosecharsdummy',
]);

/** Maximum number of entries accepted by the upstream BotC script schema. */
export const BOTC_SCRIPT_ENTRY_LIMIT = scriptSchema.maxItems;

// Character ID suffix for custom characters
export const CUSTOM_CHARACTER_ID_SUFFIX = 'custom';

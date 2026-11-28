export const COMMON_BANNED_CHARACTER_IDS: readonly string[] = [
	'alchemist',
	'atheist',
	'bountyhunter',
	'cultleader',
	'philosopher',
	'poppygrower',
	'snakecharmer',
	'heretic',
	'goon',
	'pithag',
	'wizard',
	'legion',
	'leviathan',
	'riot',
	'zombuul',
] as const;

export const COMMON_BANNED_CHARACTER_ID_SET = new Set(COMMON_BANNED_CHARACTER_IDS) as ReadonlySet<string>;

export const POPULAR_GREEDIER_CHARACTER_IDS: readonly string[] = [
	'secretary',
	'hopeful',
	'buffetsgourmet',
	'archivist',
	'crux'
] as const;

export const POPULAR_GREEDIER_CHARACTER_ID_SET = new Set(POPULAR_GREEDIER_CHARACTER_IDS) as ReadonlySet<string>;

export const CHARACTER_DEPENDENCY_REQUIREMENTS: Readonly<Record<string, readonly string[]>> = {
	choirboy: ['king'],
	daki: ['gyutaro'],
	gyutaro: ['daki'],
	ash: ['bidoofswheel'],
	bidoofswheel: ['ash'],
};

export const NO_DEATH_AT_NIGHT_DEMON_IDS: readonly string[] = ['leviathan', 'riot', 'armageddon'] as const;
export const NO_DEATH_AT_NIGHT_ROLE_IDS: readonly string[] = [
	'banshee',
	'exorcist',
	'farmer',
	'grandmother',
	'innkeeper',
	'monk',
	'ravenkeeper',
	'sage',
	'soldier',
	'journalist',
	'pathologist',
] as const;

const noDeathAtNightDemonIdsSet = new Set(NO_DEATH_AT_NIGHT_DEMON_IDS) as ReadonlySet<string>;
const noDeathAtNightRoleIdsSet = new Set(NO_DEATH_AT_NIGHT_ROLE_IDS) as ReadonlySet<string>;

export type DependencyDiagnostic = {
	readonly characterId: string;
	readonly missingDependencyIds: readonly string[];
};

export function isNoDeathAtNightJinxPair(
	sourceId: string,
	targetId: string,
): boolean {
	return (
		(noDeathAtNightDemonIdsSet.has(sourceId) && noDeathAtNightRoleIdsSet.has(targetId)) ||
		(noDeathAtNightRoleIdsSet.has(sourceId) && noDeathAtNightDemonIdsSet.has(targetId))
	);
}

export function evaluateDependencyDiagnostics(
	selectedCharacterIds: ReadonlySet<string>,
): DependencyDiagnostic[] {
	const diagnostics: DependencyDiagnostic[] = [];
	for (const characterId of selectedCharacterIds) {
		const requiredCharacterIds = CHARACTER_DEPENDENCY_REQUIREMENTS[characterId] ?? [];
		const missingDependencyIds = requiredCharacterIds.filter(
			(requiredId) => !selectedCharacterIds.has(requiredId),
		);

		if (missingDependencyIds.length > 0) {
			diagnostics.push({ characterId, missingDependencyIds });
		}
	}

	return diagnostics;
}

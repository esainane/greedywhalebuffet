import {
	CHARACTER_DEPENDENCY_REQUIREMENTS,
	evaluateDependencyDiagnostics,
} from './character-policy.js';


export const CHARACTER_DEPENDENCIES = CHARACTER_DEPENDENCY_REQUIREMENTS;

export const getDependencyDiagnostics = evaluateDependencyDiagnostics;

/**
 * Returns selected character IDs that are missing one or more required dependencies.
 */
export function getUnsatisfiedDependencyCharacterIds(
	selectedCharacterIds: ReadonlySet<string>,
): Set<string> {
	return new Set(
		evaluateDependencyDiagnostics(selectedCharacterIds).map((diagnostic) => diagnostic.characterId),
	);
}

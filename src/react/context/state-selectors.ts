import { catalogToViewModel, generateScript } from '../../application/services.js';
import type { Catalog } from '../../data/catalog.js';
import type { GenerationDiagnostic, GenerationOptions, GenerationResult, SelectableCharacter } from '../../types.js';
import type { AppSourceState, StatusTone } from './AppContext.js';

export type GenerationProjection = {
	generationResult: GenerationResult | null;
	dependencyDiagnostics: readonly GenerationDiagnostic[];
	unsatisfiedDependencyCharacterIds: Set<string>;
	displayScriptName: string;
};

export function selectCatalog(state: Pick<AppSourceState, 'catalogLoad'>): Catalog | null {
	if (state.catalogLoad.kind === 'ready' || state.catalogLoad.kind === 'stale') {
		return state.catalogLoad.catalog;
	}

	return null;
}

export function selectIsLoading(state: AppSourceState): boolean {
	return state.catalogLoad.kind === 'loading';
}

export function selectStatus(state: AppSourceState): { message: string; tone: StatusTone } {
	return {
		message: state.notification?.message ?? '',
		tone: state.notification?.tone ?? 'info',
	};
}

export function selectCharacterView(state: Pick<AppSourceState, 'catalogLoad' | 'preferences'>): {
	baseCharacters: SelectableCharacter[];
	greedierCharacters: SelectableCharacter[];
	visibleCharacters: SelectableCharacter[];
} {
	const catalog = selectCatalog(state);
	if (!catalog) {
		return {
			baseCharacters: [],
			greedierCharacters: [],
			visibleCharacters: [],
		};
	}

	const { baseCharacters, greedierCharacters } = catalogToViewModel(catalog);
	const visibleCharacters = state.preferences.options.addGreedierHomebrew
		? [...baseCharacters, ...greedierCharacters]
		: baseCharacters;

	return {
		baseCharacters,
		greedierCharacters,
		visibleCharacters,
	};
}

export function selectGenerationProjection(
	state: AppSourceState,
	generationResult: GenerationResult | null = selectGenerationResult(state),
): GenerationProjection {
	const catalog = selectCatalog(state);
	const dependencyDiagnostics = generationResult?.diagnostics ?? [];

	return {
		generationResult,
		dependencyDiagnostics,
		unsatisfiedDependencyCharacterIds: new Set(
			dependencyDiagnostics.map((diagnostic) => diagnostic.characterId),
		),
		displayScriptName: generationResult?.scriptName
			?? catalog?.baseScript.meta.name
			?? (state.catalogLoad.kind === 'error' ? 'Unavailable' : 'Loading...'),
	};
}

export function selectGenerationResult(
	state: Pick<AppSourceState, 'catalogLoad' | 'preferences' | 'selectedCharacterIds'>,
): GenerationResult | null {
	const catalog = selectCatalog(state);
	if (!catalog) {
		return null;
	}

	const generated = generateScript(
		{ selectedCharacterIds: state.selectedCharacterIds, options: state.preferences.options },
		catalog,
	);

	return generated.kind === 'success' ? generated.result : null;
}

export function selectDependencyDiagnostics(state: AppSourceState): readonly GenerationDiagnostic[] {
	return selectGenerationProjection(state).dependencyDiagnostics;
}

export function selectUnsatisfiedDependencyCharacterIds(state: AppSourceState): Set<string> {
	return selectGenerationProjection(state).unsatisfiedDependencyCharacterIds;
}

export function selectDisplayScriptName(state: AppSourceState): string {
	return selectGenerationProjection(state).displayScriptName;
}

export function selectGenerationOptions(state: AppSourceState): GenerationOptions {
	return state.preferences.options;
}

export function selectGreedierSortBySet(state: AppSourceState): boolean {
	return state.preferences.greedierSortBySet;
}

export function selectSelectedCharacterIds(state: AppSourceState): Set<string> {
	return state.selectedCharacterIds;
}

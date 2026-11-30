import { useMemo } from 'react';
import {
	useCatalogLoadState,
	useGenerationResultState,
	useNotificationState,
	usePreferencesState,
	useSelectedCharacterIdsState,
} from './AppContext.js';
import type { GenerationOptions, SelectableCharacter } from '../../types.js';
import type { Catalog } from '../../data/catalog.js';
import type { AppSourceState, CatalogLoadState, StatusTone } from './AppContext.js';
import type { Preferences } from '../../application/preferences.js';
import {
	selectCharacterView,
	selectGenerationProjection,
} from './state-selectors.js';
import type { GenerationProjection } from './state-selectors.js';

const EMPTY_SELECTED_CHARACTER_IDS = new Set<string>();

type CharacterView = {
	baseCharacters: SelectableCharacter[];
	greedierCharacters: SelectableCharacter[];
	visibleCharacters: SelectableCharacter[];
};

type PreferencesView = {
	options: GenerationOptions;
	greedierSortBySet: boolean;
};

function buildState(
	catalogLoad: CatalogLoadState,
	preferences: Preferences,
	selectedCharacterIds: Set<string>,
): AppSourceState {
	return {
		catalogLoad,
		preferences,
		selectedCharacterIds,
		notification: null,
	};
}

export function useGenerationDerivedState(): GenerationProjection {
	const catalogLoad = useCatalogLoadState();
	const preferences = usePreferencesState();
	const selectedCharacterIds = useSelectedCharacterIdsState();
	const generationResult = useGenerationResultState();

	return useMemo(() => {
		const state = buildState(catalogLoad, preferences, selectedCharacterIds);
		return selectGenerationProjection(state, generationResult);
	}, [catalogLoad, generationResult, preferences, selectedCharacterIds]);
}

export function useCharacterView(): CharacterView {
	const catalogLoad = useCatalogLoadState();
	const preferences = usePreferencesState();

	return useMemo(() => {
		const state = buildState(catalogLoad, preferences, EMPTY_SELECTED_CHARACTER_IDS);
		return selectCharacterView(state);
	}, [catalogLoad, preferences]);
}

export function usePreferencesView(): PreferencesView {
	const preferences = usePreferencesState();

	return useMemo(
		() => ({
			options: preferences.options,
			greedierSortBySet: preferences.greedierSortBySet,
		}),
		[preferences],
	);
}

export function useCatalog(): Catalog | null {
	const catalogLoad = useCatalogLoadState();
	return useMemo(() => {
		if (catalogLoad.kind === 'ready' || catalogLoad.kind === 'stale') {
			return catalogLoad.catalog;
		}

		return null;
	}, [catalogLoad]);
}

export function useIsLoading(): boolean {
	const catalogLoad = useCatalogLoadState();
	return useMemo(() => catalogLoad.kind === 'loading', [catalogLoad]);
}

export function useStatus(): { message: string; tone: StatusTone } {
	const notification = useNotificationState();
	return useMemo(
		() => ({
			message: notification?.message ?? '',
			tone: notification?.tone ?? 'info',
		}),
		[notification],
	);
}

export function useSelectedCharacterIds(): Set<string> {
	const selectedCharacterIds = useSelectedCharacterIdsState();
	return useMemo(() => selectedCharacterIds, [selectedCharacterIds]);
}

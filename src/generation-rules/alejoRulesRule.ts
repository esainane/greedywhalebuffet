import { findOrExpandCharacter } from '../generation-workspace.js';
import type { GenerationRule } from './types.js';

export const alejoRulesRule: GenerationRule = {
	name: 'alejoRules',
	apply({ workspace, options }) {
		if (!options.alejoRules) {
			return;
		}

		const snakeCharmer = findOrExpandCharacter('snakecharmer', workspace.entries, workspace.catalog);
		if (snakeCharmer) {
			snakeCharmer.firstNight = workspace.catalog.firstNightOrder('philosopher');
		}
	},
};

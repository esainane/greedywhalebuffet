import type { GenerationRule } from './types.js';

const NO_DEMON_BLUFFS = 'The Demon receives no bluffs.';
const SUMMONER_PREFIX = 'You get 3 bluffs. ';

export const noDemonBluffsRule: GenerationRule = {
	name: 'demonReceivesNoBluffs',
	apply({ workspace, options }) {
		if (options.noDemonBluffs || !workspace.meta.bootlegger) {
			return;
		}

		workspace.meta.bootlegger = workspace.meta.bootlegger.filter(
			(line) => line !== NO_DEMON_BLUFFS,
		);

		for (const entry of workspace.entries) {
			if (typeof entry === 'string') {
				continue;
			}

			if (entry.id !== 'summoner') {
				continue;
			}
			if (entry.ability.startsWith(SUMMONER_PREFIX)) {
				continue;
			}
			entry.ability = SUMMONER_PREFIX + entry.ability;
		}
	},
};

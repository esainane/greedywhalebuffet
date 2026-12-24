import { hasScriptEntry } from '../model/script-document.js';
import type { GenerationRule } from './types.js';

const SPIRIT_OF_IVORY_ID = 'spiritofivory';

export const addSpiritOfIvoryRule: GenerationRule = {
	name: 'addSpiritOfIvory',
	apply({ workspace, options }) {
		if (options.allowMultipleExtraEvil) {
			return;
		}

		if (!hasScriptEntry(workspace.entries, SPIRIT_OF_IVORY_ID)) {
			workspace.entries.push(SPIRIT_OF_IVORY_ID);
		}
	},
};

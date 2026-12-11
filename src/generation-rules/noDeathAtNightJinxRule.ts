import { NO_DEATH_AT_NIGHT_DEMON_IDS } from '../character-policy.js';
import { findOrExpandCharacter } from '../generation-workspace.js';
import type { GenerationRule } from './types.js';

export const noDeathAtNightJinxRule: GenerationRule = {
	name: 'useNoDeathAtNightJinxes',
	apply({ workspace, options }) {
		if (options.useNoDeathAtNightJinxes) {
			const promptOrder =
				workspace.catalog.otherNightOrder('riot')
				?? workspace.catalog.otherNightOrder('leviathan');
			if (promptOrder === undefined) {
				throw new Error('No Death At Night jinxes require a night-order position for Riot or Leviathan.');
			}
			for (const sourceId of NO_DEATH_AT_NIGHT_DEMON_IDS) {
				const entry = findOrExpandCharacter(sourceId, workspace.entries, workspace.catalog);
				if (entry) {
					entry.otherNight ??= promptOrder;
				}
			}
			return;
		}

		for (const entry of workspace.entries) {
			if (typeof entry === 'string') {
				continue;
			}

			const baseId = entry.id;
			if (baseId !== 'leviathan' && baseId !== 'riot') {
				continue;
			}

			const upstream = workspace.catalog.rolesById.get(baseId);
			if (!upstream) {
				continue;
			}

			const upstreamEntry = upstream.entry;
			const firstNight = workspace.catalog.firstNightOrder(baseId);
			if (firstNight === undefined) {
				delete entry.firstNight;
			} else {
				entry.firstNight = firstNight;
			}

			const otherNight = workspace.catalog.otherNightOrder(baseId);
			if (otherNight === undefined) {
				delete entry.otherNight;
			} else {
				entry.otherNight = otherNight;
			}

			if (typeof upstreamEntry.firstNightReminder === 'string') {
				entry.firstNightReminder = upstreamEntry.firstNightReminder;
			} else {
				delete entry.firstNightReminder;
			}

			if (typeof upstreamEntry.otherNightReminder === 'string') {
				entry.otherNightReminder = upstreamEntry.otherNightReminder;
			} else {
				delete entry.otherNightReminder;
			}

			if (Array.isArray(upstreamEntry.reminders)) {
				entry.reminders = [...upstreamEntry.reminders];
			} else {
				delete entry.reminders;
			}
		}
	},
};

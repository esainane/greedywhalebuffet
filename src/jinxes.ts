/**
 * Jinx processing utilities.
 */

import type { ScriptFile, JinxFile } from './types.js';
import type { Catalog } from './data/catalog.js';
import { findOrExpandCharacter } from './generation-workspace.js';
import { isNoDeathAtNightJinxPair } from './character-policy.js';
import {
	compareCanonicalJinxOrder,
	characterToSortCharacter,
	scriptEntryToSortCharacter,
	type JinxSortCharacter,
} from './jinxOrder.js';

function expandJinxSources(
	data: ScriptFile,
	jinxEntries: Readonly<JinxFile>,
	catalog: Catalog,
): void {
	for (const source of jinxEntries) {
		if (!source?.id) {
			continue;
		}

		findOrExpandCharacter(source.id, data, catalog);
	}
}

function filterNoDeathAtNightJinxEntries(
	jinxEntries: Readonly<JinxFile>,
	includeNoDeathAtNight: boolean,
): JinxFile {
	if (includeNoDeathAtNight) {
		return jinxEntries.map((entry) => ({
			id: entry.id,
			jinx: entry.jinx.map((jinx) => ({ ...jinx })),
		}));
	}

	const filtered: JinxFile = [];

	for (const sourceEntry of jinxEntries) {
		if (!Array.isArray(sourceEntry.jinx)) {
			continue;
		}

		const filteredJinxes = sourceEntry.jinx.filter(
			(jinx) =>
				jinx?.id &&
				typeof jinx.reason === 'string' &&
				!isNoDeathAtNightJinxPair(sourceEntry.id, jinx.id),
		);

		if (filteredJinxes.length === 0) {
			continue;
		}

		filtered.push({
			id: sourceEntry.id,
			jinx: filteredJinxes,
		});
	}

	return filtered;
}

function getSortCharacterById(
	id: string,
	data: ScriptFile,
	catalog: Catalog,
): JinxSortCharacter {
	const expandedCharacter = data.find(
		(entry) =>
			typeof entry === 'object' &&
			entry !== null &&
			'id' in entry &&
			typeof entry.id === 'string' &&
			entry.id === id,
	);
	const expandedSortCharacter = scriptEntryToSortCharacter(expandedCharacter);
	if (expandedSortCharacter) {
		return expandedSortCharacter;
	}

	const catalogEntry = catalog.lookupById(id);
	if (catalogEntry) {
		return characterToSortCharacter(catalogEntry.entry);
	}

	return { id, name: id, team: undefined };
}

function toSortedJinxes(
	sourceId: string,
	mergedByTargetId: ReadonlyMap<string, string>,
	data: ScriptFile,
	catalog: Catalog,
): { id: string; reason: string }[] {
	const sourceCharacter = getSortCharacterById(sourceId, data, catalog);
	const sortable = Array.from(mergedByTargetId, ([targetId, reason], index) => ({
		targetId,
		reason,
		originalOrder: index,
		targetCharacter: getSortCharacterById(targetId, data, catalog),
	}));

	sortable.sort((a, b) =>
		compareCanonicalJinxOrder(
			{
				source: sourceCharacter,
				target: a.targetCharacter,
				originalOrder: a.originalOrder,
			},
			{
				source: sourceCharacter,
				target: b.targetCharacter,
				originalOrder: b.originalOrder,
			},
		),
	);

	return sortable.map(({ targetId, reason }) => ({ id: targetId, reason }));
}

export function mergeJinxes(
	data: ScriptFile,
	jinxEntries: Readonly<JinxFile>,
	catalog: Catalog,
	options?: { emptyReasonIsTombstone?: boolean },
): void {
	const emptyReasonIsTombstone = options?.emptyReasonIsTombstone === true;

	for (const source of jinxEntries) {
		if (!source?.id || !Array.isArray(source.jinx) || source.jinx.length === 0) {
			continue;
		}

		const sourceEntry = findOrExpandCharacter(source.id, data, catalog);
		if (!sourceEntry) {
			continue;
		}

		const existingJinxes = Array.isArray(sourceEntry.jinxes) ? sourceEntry.jinxes : [];
		const mergedByTargetId = new Map(existingJinxes.map((jinx) => [jinx.id, jinx.reason]));

		for (const jinx of source.jinx) {
			if (!jinx?.id || typeof jinx.reason !== 'string') {
				continue;
			}

			const isBlankReason = jinx.reason.trim().length === 0;

			if (isBlankReason) {
				if (emptyReasonIsTombstone) {
					mergedByTargetId.delete(jinx.id);
				}

				continue;
			}

			mergedByTargetId.set(jinx.id, jinx.reason);
		}

		sourceEntry.jinxes = toSortedJinxes(sourceEntry.id, mergedByTargetId, data, catalog);
	}
}

export function applySelectedJinxes(
	data: ScriptFile,
	catalog: Catalog,
	options: {
		includeOfficial: boolean;
		includeGreedy: boolean;
		includeGreedier: boolean;
		includeNoDeathAtNight: boolean;
	},
): void {
	const officialSource = options.includeOfficial ? catalog.officialJinxes : [];
	const greedySource = options.includeGreedy ? catalog.greedyJinxes : [];
	const greedierSource = options.includeGreedier ? catalog.greedierJinxes : [];
	const official = filterNoDeathAtNightJinxEntries(officialSource, options.includeNoDeathAtNight);
	const greedy = filterNoDeathAtNightJinxEntries(greedySource, options.includeNoDeathAtNight);
	const greedier = filterNoDeathAtNightJinxEntries(greedierSource, options.includeNoDeathAtNight);

	if (official.length === 0 && greedy.length === 0 && greedier.length === 0) {
		return;
	}

	expandJinxSources(data, official, catalog);
	expandJinxSources(data, greedy, catalog);
	expandJinxSources(data, greedier, catalog);

	mergeJinxes(data, official, catalog);
	mergeJinxes(data, greedy, catalog, { emptyReasonIsTombstone: true });
	mergeJinxes(data, greedier, catalog, { emptyReasonIsTombstone: true });
}

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { FILTERABLE_TEAMS, REMOVED_CHARACTERS_PREFIX } from './constants.js';
import { Catalog } from './data/catalog.js';
import { getUnsatisfiedDependencyCharacterIds } from './dependencies.js';
import { buildExportedScript, generate } from './generation.js';
import { defaultGenerationOptions } from './options.js';
import type {
	CharacterEntry,
	ScriptFile,
	MetaEntry,
} from './types.js';
import { buildTestOptions, createStaticFetch, createTestCatalog } from './test-helpers.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const staticRoot = path.join(repoRoot, 'static');

async function loadFixtureData(): Promise<Catalog> {
	const { loadLatestJson } = await import('./data/loader.js');
	const originalFetch = globalThis.fetch;
	globalThis.fetch = createStaticFetch(staticRoot);

	try {
		return (await loadLatestJson()).catalog;
	} finally {
		globalThis.fetch = originalFetch;
	}
}

function getMetaEntry(data: ScriptFile): { name: string; bootlegger: string[] } {
	const meta = data[0];
	if (
		typeof meta !== 'object' ||
		meta?.id !== '_meta' ||
		typeof meta.name !== 'string'
	) {
		throw new Error('Missing _meta entry');
	}

	const typedMeta = meta as MetaEntry;

	return {
		name: typedMeta.name,
		bootlegger: Array.isArray(typedMeta.bootlegger) ? typedMeta.bootlegger : [],
	};
}

function getRoleTeamByBaseId(catalog: Catalog): Map<string, string> {
	return new Map([...catalog.rolesById.values()].map((ce) => [ce.id, ce.entry.team] as const));
}

function getBaseIdByExportId(catalog: Catalog): Map<string, string> {
	return new Map([...catalog.rolesById.keys()].flatMap((id) => [[id, id], [catalog.exportIdFor(id) ?? id, id]] as const));
}

function getFilterableBaseSelectionFromGreedy(catalog: Catalog): string[] {
	return catalog.baseSelectableCharacters().map((c) => c.id).sort();
}

function getFilterableIdsFromPayload(payload: ScriptFile): string[] {
	const ids: string[] = [];

	for (const entry of payload) {
		if (typeof entry === 'string') {
			ids.push(entry);
			continue;
		}

		if (
			typeof entry === 'object' &&
			entry !== null &&
			'id' in entry &&
			typeof entry.id === 'string' &&
			'team' in entry &&
			typeof entry.team === 'string' &&
			FILTERABLE_TEAMS.has(entry.team)
		) {
			ids.push(entry.id);
		}
	}

	return ids;
}

function hasCharacter(payload: ScriptFile, id: string): boolean {
	return payload.some((entry) => {
		if (typeof entry === 'string') {
			return entry === id;
		}

		return typeof entry === 'object' && entry !== null && 'id' in entry && entry.id === id;
	});
}

function findCharacter(payload: ScriptFile, ids: readonly string[]): CharacterEntry | undefined {
	for (const entry of payload) {
		if (
			typeof entry === 'object' &&
			entry !== null &&
			'id' in entry &&
			typeof entry.id === 'string' &&
			ids.includes(entry.id)
		) {
			return entry as CharacterEntry;
		}
	}

	return undefined;
}

function getTeamRank(team: string | undefined): number {
	switch (team) {
		case 'townsfolk':
			return 0;
		case 'outsider':
			return 1;
		case 'minion':
			return 2;
		case 'demon':
			return 3;
		default:
			return Number.MAX_SAFE_INTEGER;
	}
}

describe('generation characterization fixtures', () => {
	it('selects and deselects modified roles by base ID with or without Alejo rules', async () => {
		const catalog = await loadFixtureData();
		const selectableIds = new Set(catalog.baseSelectableCharacters().map((character) => character.id));
		expect(selectableIds.has('alchemist')).toBe(true);
		expect(selectableIds.has('alchemistclean')).toBe(false);
		for (const alejoRules of [false, true]) {
			const options = buildTestOptions({ alejoRules });
			const selected = generate({ selectedCharacterIds: new Set(['alchemist', 'snakecharmer']), options }, catalog).script;
			expect(hasCharacter(selected, 'alchemistclean')).toBe(true);
			expect(hasCharacter(selected, alejoRules ? 'snakecharmercustom' : 'snakecharmer')).toBe(true);
			const deselected = generate({ selectedCharacterIds: new Set(), options }, catalog).script;
			expect(hasCharacter(deselected, 'alchemistclean')).toBe(false);
			expect(hasCharacter(deselected, 'snakecharmer')).toBe(false);
			expect(hasCharacter(deselected, 'snakecharmercustom')).toBe(false);
		}
	});

	it('keeps Banshee and Pixie as official IDs across jinx and homebrew options', async () => {
		const catalog = await loadFixtureData();
		const ids = new Set([
			...catalog.baseSelectableCharacters().map((character) => character.id),
			...catalog.greedierById.keys(),
		]);
		for (const addGreedierHomebrew of [false, true]) {
			for (const listOfficialJinxes of [false, true]) {
				for (const listGreedyJinxes of [false, true]) {
					for (const useNoDeathAtNightJinxes of [false, true]) {
						const script = generate({ selectedCharacterIds: ids, options: buildTestOptions({
							addGreedierHomebrew, listOfficialJinxes, listGreedyJinxes, useNoDeathAtNightJinxes,
						}) }, catalog).script;
						expect(script).toContain('banshee');
						expect(script).toContain('pixie');
					}
				}
			}
		}
	});

	it('fixture: substantial base deselection records removals and excludes unselected filterable characters', async () => {
		const catalog = await loadFixtureData();
		const allFilterable = getFilterableBaseSelectionFromGreedy(catalog);
		expect(allFilterable.length).toBeGreaterThan(40);

		const selectedList = allFilterable.slice(0, 8);
		const selectedCharacterIds = new Set(selectedList);
		const blocked = getUnsatisfiedDependencyCharacterIds(selectedCharacterIds);
		const expectedExportableSelected = selectedList.filter((id) => !blocked.has(id));

		const payload = generate(
			{ selectedCharacterIds, options: buildTestOptions() },
			catalog,
		).script;
		const exportedFilterableIds = getFilterableIdsFromPayload(payload);
		const baseIdByExportId = getBaseIdByExportId(catalog);
		const exportedIdSet = new Set(exportedFilterableIds.map((id) => baseIdByExportId.get(id) ?? id));
		const { bootlegger } = getMetaEntry(payload);

		for (const selectedId of expectedExportableSelected) {
			expect(exportedIdSet.has(selectedId)).toBe(true);
		}

		const alwaysIncludedIds = new Set(['choosechars']);
		const unselectedIds = allFilterable.filter(
			(id) => !selectedCharacterIds.has(id) && !alwaysIncludedIds.has(id),
		);
		expect(unselectedIds.length).toBeGreaterThan(allFilterable.length / 2);
		for (const unselectedId of unselectedIds) {
			expect(exportedIdSet.has(unselectedId)).toBe(false);
		}

		expect(
			bootlegger.some((line) => line.startsWith(REMOVED_CHARACTERS_PREFIX)),
		).toBe(true);
		expect(
			bootlegger
				.filter((line) => line.startsWith(REMOVED_CHARACTERS_PREFIX))
				.every((line) => !line.includes('Ω')),
		).toBe(true);
	});

	it('fixture: small selection with unsatisfied dependency excludes dependent role and records it in metadata', async () => {
		const catalog = await loadFixtureData();
		const selectedCharacterIds = new Set(['choirboy', 'chef']);

			const result = generate({ selectedCharacterIds, options: buildTestOptions() }, catalog);
		const payload = result.script;
		const { bootlegger } = getMetaEntry(payload);

		expect(hasCharacter(payload, 'choirboy')).toBe(false);
		expect(hasCharacter(payload, 'choirboycustom')).toBe(false);
		expect(bootlegger.join(' ')).toContain('Choirboy');
	});

	it('fixture: greedier-enabled generation renames script and can emit Greedier addition metadata', async () => {
		const catalog = await loadFixtureData();
		const allBase = getFilterableBaseSelectionFromGreedy(catalog);
		const greedierCharacter = [...catalog.greedierById.values()][0].entry;
		expect(greedierCharacter).toBeDefined();

		const selectedCharacterIds = new Set([...allBase, greedierCharacter.id]);
		const result = generate(
				{ selectedCharacterIds, options: buildTestOptions({ addGreedierHomebrew: true }) },
			catalog,
		);
		const payload = result.script;
		const name = result.scriptName;

		expect(name).toContain('Greedier');
		expect(hasCharacter(payload, greedierCharacter.id)).toBe(true);
		const { bootlegger } = getMetaEntry(payload);
		expect(
			bootlegger.some((line) => line.startsWith('The following Greedier characters have been added:')),
		).toBe(true);
	});

	it('fixture: Greedier Lorics and Travellers are available and only exported when selected', async () => {
		const catalog = await loadFixtureData();
		const excludedBaseTeams = new Set(['loric', 'traveller']);
		expect(
			[...catalog.rolesById.values()].some((character) => excludedBaseTeams.has(character.team)),
		).toBe(false);
		const baseSelectableIds = new Set(catalog.baseSelectableCharacters().map((character) => character.id));
		expect(baseSelectableIds.has('choosetravs')).toBe(false);
		expect(baseSelectableIds.has('choosecharsdummy')).toBe(false);
		const greedierTeams = ['loric', 'traveller'];
		const specialGreedierCharacters = greedierTeams.map((team) => {
			const character = [...catalog.greedierById.values()].find((entry) => entry.team === team);
			expect(character, `Expected at least one Greedier ${team}`).toBeDefined();
			if (!character) {
				throw new Error(`Expected at least one Greedier ${team}`);
			}
			return character;
		});

		const options = buildTestOptions({ addGreedierHomebrew: true });
		const deselectedPayload = generate({ selectedCharacterIds: new Set(), options }, catalog).script;
		expect(hasCharacter(deselectedPayload, 'choosetravs')).toBe(true);
		expect(hasCharacter(deselectedPayload, 'choosecharsdummy')).toBe(true);

		for (const character of specialGreedierCharacters) {
			const selectedPayload = generate(
				{ selectedCharacterIds: new Set([character.id]), options },
				catalog,
			).script;

			expect(hasCharacter(deselectedPayload, character.id)).toBe(false);
			expect(hasCharacter(selectedPayload, character.id)).toBe(true);
		}
	});

	it('fixture: independent options remain behaviorally observable on a minimal script', () => {
		const catalog = createTestCatalog({
			greedyJson: [{ id: '_meta', name: 'Greedy Mini' }, 'snakecharmer', 'philosopher'],
			rolesData: [
				{ id: 'snakecharmer', name: 'Snake Charmer', team: 'outsider', ability: 'SC' },
				{ id: 'philosopher', name: 'Philosopher', team: 'townsfolk', ability: 'Philo' },
				{ id: 'spiritofivory', name: 'Spirit of Ivory', team: 'fabled', ability: 'SOI' },
			],
			nightsheetFile: {
				firstNight: ['philosopher'],
				otherNight: [],
			},
		});
		const selected = new Set(['snakecharmer', 'philosopher']);

		const defaultPayload = JSON.parse(buildExportedScript(selected, buildTestOptions(), catalog)) as ScriptFile;
		expect(getMetaEntry(defaultPayload).bootlegger.some((line) => line.includes('Duplicate characters'))).toBe(false);

		const duplicatePayload = JSON.parse(
			buildExportedScript(selected, buildTestOptions({ permitDuplicateCharacters: true }), catalog),
		) as ScriptFile;
		expect(getMetaEntry(duplicatePayload).bootlegger.some((line) => line.includes('Duplicate characters might be in play.'))).toBe(true);

		const extraEvilPayload = JSON.parse(
			buildExportedScript(selected, buildTestOptions({ allowMultipleExtraEvil: true }), catalog),
		) as ScriptFile;
		expect(hasCharacter(defaultPayload, 'spiritofivory')).toBe(true);
		expect(hasCharacter(extraEvilPayload, 'spiritofivory')).toBe(false);

		const alejoPayload = JSON.parse(
			buildExportedScript(selected, buildTestOptions({ alejoRules: true }), catalog),
		) as ScriptFile;
		const snake = findCharacter(alejoPayload, ['snakecharmercustom', 'snakecharmer']);
		expect(snake?.firstNight).toBe(1);
	});

	it('fixture: the Demon receives no bluffs by default and can be given them', async () => {
		const catalog = await loadFixtureData();
		const selectedCharacterIds = new Set(['chef']);

		const defaultPayload = generate(
			{ selectedCharacterIds, options: defaultGenerationOptions() },
			catalog,
		).script;
		const bluffsPayload = generate(
			{ selectedCharacterIds, options: buildTestOptions({ giveDemonBluffs: true }) },
			catalog,
		).script;

		expect(getMetaEntry(defaultPayload).bootlegger).toContain('The Demon receives no bluffs.');
		expect(getMetaEntry(bluffsPayload).bootlegger).not.toContain('The Demon receives no bluffs.');
	});

	it('fixture: official -> greedy -> greedier precedence with blank tombstones and off-script target retention', () => {
		const catalog = createTestCatalog({
			greedyJson: [{ id: '_meta', name: 'Test Script' }, 'heretic'],
			rolesData: [
				{ id: 'heretic', name: 'Heretic', team: 'outsider', ability: 'Heretic' },
				{ id: 'baron', name: 'Baron', team: 'minion', ability: 'Baron' },
			],
			greedierCharactersData: [
				{
					entry: {
						id: 'journalist',
						name: 'Journalist',
						team: 'townsfolk',
						ability: 'Journalist',
						edition: 'greedier',
					},
				},
			],
			jinxData: [{ id: 'heretic', jinx: [{ id: 'baron', reason: 'Official reason' }] }],
			greedyJinxData: [
				{
					id: 'heretic',
					jinx: [
						{ id: 'baron', reason: '' },
						{ id: 'kazali', reason: 'Greedy reason retained off-script' },
					],
				},
			],
			greedierJinxData: [
				{
					id: 'heretic',
					jinx: [{ id: 'journalist', reason: 'Greedier reason' }],
				},
			],
		});

		const payload = JSON.parse(
			buildExportedScript(
				new Set(['heretic', 'journalist']),
				buildTestOptions({
					listOfficialJinxes: true,
					listGreedyJinxes: true,
					addGreedierHomebrew: true,
				}),
					catalog,
			),
		) as ScriptFile;
		const source = findCharacter(payload, ['hereticcustom', 'heretic']);

		expect(source?.jinxes ?? []).not.toContainEqual({ id: 'baron', reason: 'Official reason' });
		expect(source?.jinxes ?? []).toContainEqual({
			id: 'kazali',
			reason: 'Greedy reason retained off-script',
		});
		expect(source?.jinxes ?? []).toContainEqual({
			id: 'journalist',
			reason: 'Greedier reason',
		});
		// Current contract: absent jinx targets are retained as IDs even when not selected.
		expect(hasCharacter(payload, 'kazali')).toBe(false);
	});

	it('fixture: no-death-at-night jinxes are excluded by default and included when explicitly enabled', async () => {
		const catalog = await loadFixtureData();
		const selectedCharacterIds = new Set(['leviathan']);

		const excludedPayload = generate(
			{ selectedCharacterIds, options: buildTestOptions({ listOfficialJinxes: true, useNoDeathAtNightJinxes: false }) },
			catalog,
		).script;
		const includedPayload = generate(
			{ selectedCharacterIds, options: buildTestOptions({ listOfficialJinxes: true, useNoDeathAtNightJinxes: true }) },
			catalog,
		).script;

		const excludedLeviathan = findCharacter(excludedPayload, ['leviathanclean', 'leviathancustom']);
		const includedLeviathan = findCharacter(includedPayload, ['leviathanclean', 'leviathancustom']);
		const excludedTargetIds = new Set((excludedLeviathan?.jinxes ?? []).map((entry) => entry.id));
		const includedTargetIds = new Set((includedLeviathan?.jinxes ?? []).map((entry) => entry.id));

		expect(excludedTargetIds.has('soldier')).toBe(false);
		expect(includedTargetIds.has('soldier')).toBe(true);
	});

	it('fixture: repeated generation is stable with equal inputs and jinx order follows locale-independent team ranking', async () => {
		const catalog = await loadFixtureData();
		const allBase = getFilterableBaseSelectionFromGreedy(catalog);
		const selectedCharacterIds = new Set(allBase.slice(0, 30));
		const options = buildTestOptions({
			listOfficialJinxes: true,
			listGreedyJinxes: true,
			useNoDeathAtNightJinxes: false,
		});

		const first = JSON.stringify(generate({ selectedCharacterIds, options }, catalog).script, null, 2);
		const second = JSON.stringify(generate({ selectedCharacterIds, options }, catalog).script, null, 2);
		const third = JSON.stringify(generate({ selectedCharacterIds, options }, catalog).script, null, 2);

		expect(second).toBe(first);
		expect(third).toBe(first);

		const parsed = JSON.parse(first) as ScriptFile;
		const teamByBaseId = getRoleTeamByBaseId(catalog);
		const baseIdByExportId = getBaseIdByExportId(catalog);
		const sourceWithJinxes = parsed.find(
			(entry) =>
				typeof entry === 'object' &&
				entry !== null &&
				'id' in entry &&
				Array.isArray((entry as CharacterEntry).jinxes) &&
				((entry as CharacterEntry).jinxes?.length ?? 0) >= 2,
		) as CharacterEntry | undefined;
		expect(sourceWithJinxes).toBeDefined();

		const ranks = (sourceWithJinxes?.jinxes ?? []).map((jinx) => {
			return getTeamRank(teamByBaseId.get(baseIdByExportId.get(jinx.id) ?? jinx.id));
		});

		for (let i = 1; i < ranks.length; i++) {
			expect(ranks[i]).toBeGreaterThanOrEqual(ranks[i - 1]);
		}
	});
});

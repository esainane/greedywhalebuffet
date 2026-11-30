import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';
import { SYNTHETIC_CHARACTER_IDS } from './constants.js';
import { assertNoIssues, readJson } from './test-helpers.js';
import type {
	CharacterBase,
	CharacterEntry,
	JinxFile,
	NightsheetFile,
	ScriptFile,
} from './types.js';
import type { GreedyOverlay } from './data/greedy-overlay.js';
import type { DataSourcesManifest } from './data/manifest.js';

const CHARACTER_TEAM_ORDER = ['townsfolk', 'outsider', 'minion', 'demon', 'traveller', 'fabled', 'loric'];
const CHARACTER_TEAM_RANK = new Map(CHARACTER_TEAM_ORDER.map((team, index) => [team, index]));
const GREEDY_EXCEPTIONS = new Set([...SYNTHETIC_CHARACTER_IDS, '_meta']);
const NIGHTSHEET_EXCEPTIONS = new Set([
	'dusk',
	'dawn',
	'minioninfo',
	'demoninfo',
]);

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const staticRoot = path.join(repoRoot, 'static');

function suggestSimilar(id: string, allowedIds: Set<string>): string {
	const prefixes = [...allowedIds.values()].filter((allowedId) => allowedId.startsWith(id));
	const extensions = [...allowedIds.values()].filter((allowedId) => id.startsWith(allowedId));
	if (prefixes.length > 0) {
		return ` (did you mean: ${prefixes.join(', ')})`;
	} else if (extensions.length > 0) {
		return ` (did you mean: ${extensions.join(', ')})`;
	}
	return '';
}

function collectInvalidJinxIds(
	entries: JinxFile,
	allowedIds: Set<string>,
	label: string,
): string[] {
	const issues: string[] = [];

	for (const entry of entries) {
		if (!allowedIds.has(entry.id)) {
			const suggestion = suggestSimilar(entry.id, allowedIds);
			issues.push(`${label}: entry id "${entry.id}" is not allowed${suggestion}`);
		}

		for (const jinxFileEntry of entry.jinx) {
			if (!allowedIds.has(jinxFileEntry.id)) {
				const suggestion = suggestSimilar(jinxFileEntry.id, allowedIds);
				issues.push(
					`${label}: jinx id "${jinxFileEntry.id}" (paired with "${entry.id}") is not allowed${suggestion}`,
				);
			}
		}
	}

	return issues;
}

async function collectGreedierDefinedIds(): Promise<Set<string>> {
	const greedierFileNames = await readdir(path.join(staticRoot, 'greedier'));
	const greedierDefinedIds = new Set<string>();

	for (const fileName of greedierFileNames) {
		if (!fileName.endsWith('.json')) {
			continue;
		}

		const script = await readJson<CharacterEntry[]>(path.join(staticRoot, 'greedier', fileName));
		for (const entry of script) {
			if (typeof entry === 'object' && entry.id) {
				greedierDefinedIds.add(entry.id);
			}
		}
	}

	return greedierDefinedIds;
}

describe('static data ID consistency', () => {
	it('orders extra source characters by team and alphabetically within teams', async () => {
		const [roles, manifest] = await Promise.all([
			readJson<CharacterBase[]>(path.join(staticRoot, 'roles.json')),
			readJson<DataSourcesManifest>(path.join(staticRoot, 'data_sources_manifest.json')),
		]);

		const rolesById = new Map(roles.map((role) => [role.id, role]));
		const sourcePaths = [
			'./greedy.json',
			...manifest.greedierScripts.map((source) => source.path),
		];
		const collator = new Intl.Collator('en', { sensitivity: 'base' });
		const issues: string[] = [];

		for (const sourcePath of sourcePaths) {
			const entries = await readJson<ScriptFile>(path.join(staticRoot, sourcePath));
			let previousCharacter: CharacterBase | undefined;

			for (const entry of entries) {
				let character: CharacterBase | undefined;
				if (typeof entry === 'string' && !GREEDY_EXCEPTIONS.has(entry)) {
					character = rolesById.get(entry);
				} else if (typeof entry !== 'string' && !GREEDY_EXCEPTIONS.has(entry.id) && 'team' in entry) {
					character = entry;
				}

				if (!character || !CHARACTER_TEAM_RANK.has(character.team)) {
					continue;
				}

				if (previousCharacter) {
					const previousTeamRank = CHARACTER_TEAM_RANK.get(previousCharacter.team);
					const characterTeamRank = CHARACTER_TEAM_RANK.get(character.team);
					if (previousTeamRank === undefined || characterTeamRank === undefined) {
						continue;
					}

					const teamOrder = previousTeamRank - characterTeamRank;
					const nameOrder = collator.compare(previousCharacter.name, character.name);
					if (teamOrder > 0 || (teamOrder === 0 && nameOrder > 0)) {
						issues.push(
							`${sourcePath}: "${character.name}" (${character.team}) should appear before "${previousCharacter.name}" (${previousCharacter.team})`,
						);
					}
				}

				previousCharacter = character;
			}
		}

		assertNoIssues(issues, 'extra source files have characters out of order:');
	});

	it('keeps jinxes.json using only base role IDs', async () => {
		const [roles, jinxes] = await Promise.all([
			readJson<CharacterBase[]>(path.join(staticRoot, 'roles.json')),
			readJson<JinxFile>(path.join(staticRoot, 'jinxes.json')),
		]);

		const baseRoleIds = new Set(roles.map((role) => role.id));
		const issues = collectInvalidJinxIds(jinxes, baseRoleIds, 'jinxes.json');
		assertNoIssues(issues, 'jinxes.json has invalid IDs:');
	});

	it('keeps nightsheet.json using only base role IDs', async () => {
		const [roles, nightsheet] = await Promise.all([
			readJson<CharacterBase[]>(path.join(staticRoot, 'roles.json')),
			readJson<NightsheetFile>(path.join(staticRoot, 'nightsheet.json')),
		]);

		const baseRoleIds = new Set(roles.map((role) => role.id));
		const issues: string[] = [];

		for (const id of nightsheet.firstNight) {
			if (!baseRoleIds.has(id) && !NIGHTSHEET_EXCEPTIONS.has(id)) {
				issues.push(`nightsheet.json: firstNight contains "${id}" not found in roles.json`);
			}
		}

		for (const id of nightsheet.otherNight) {
			if (!baseRoleIds.has(id) && !NIGHTSHEET_EXCEPTIONS.has(id)) {
				issues.push(`nightsheet.json: otherNight contains "${id}" not found in roles.json`);
			}
		}

		assertNoIssues(issues, 'nightsheet.json has invalid IDs:');
	});

	it('keeps greedy_jinxes.json using only base role IDs', async () => {
		const [roles, greedyJinxes] = await Promise.all([
			readJson<CharacterBase[]>(path.join(staticRoot, 'roles.json')),
			readJson<JinxFile>(path.join(staticRoot, 'greedy_jinxes.json')),
		]);

		const baseRoleIds = new Set(roles.map((role) => role.id));
		const issues = collectInvalidJinxIds(greedyJinxes, baseRoleIds, 'greedy_jinxes.json');
		assertNoIssues(issues, 'greedy_jinxes.json has invalid IDs:');
	});

	it('keeps greedier_jinxes.json using only base or greedier-defined IDs', async () => {
		const [roles, greedierJinxes, greedierDefinedIds] = await Promise.all([
			readJson<CharacterBase[]>(path.join(staticRoot, 'roles.json')),
			readJson<JinxFile>(path.join(staticRoot, 'greedier_jinxes.json')),
			collectGreedierDefinedIds(),
		]);

		const baseRoleIds = new Set(roles.map((role) => role.id));

		const allowedIds = new Set<string>([...baseRoleIds, ...greedierDefinedIds]);
		const issues = collectInvalidJinxIds(greedierJinxes, allowedIds, 'greedier_jinxes.json');
		assertNoIssues(issues, 'greedier_jinxes.json has invalid IDs:');
	});

	it('ensures greedier-defined IDs do not overlap base or export IDs', async () => {
		const [roles, overlay, greedierDefinedIds] = await Promise.all([
			readJson<CharacterBase[]>(path.join(staticRoot, 'roles.json')),
			readJson<GreedyOverlay>(path.join(staticRoot, 'greedy-overlay.json')),
			collectGreedierDefinedIds(),
		]);

		const baseRoleIds = new Set(roles.map((role) => role.id));
		const overrideExportIds = new Set(Object.entries(overlay.overrides).map(([id, { why }]) => id + why));
		const issues: string[] = [];

		for (const id of greedierDefinedIds) {
			if (baseRoleIds.has(id)) {
				issues.push(`greedier/*.json: defined id "${id}" overlaps roles.json base ID`);
			}

			if (overrideExportIds.has(id)) {
				issues.push(`greedier/*.json: defined id "${id}" overlaps a Greedy override export ID`);
			}
			if (id.endsWith('custom') && baseRoleIds.has(id.slice(0, -'custom'.length))) {
				issues.push(`greedier/*.json: defined id "${id}" overlaps an automatic expansion ID`);
			}
		}

		assertNoIssues(issues, 'greedier script extras define overlapping IDs:');
	});
});

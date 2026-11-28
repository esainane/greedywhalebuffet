import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';
import {
	COMMON_BANNED_CHARACTER_IDS,
	POPULAR_GREEDIER_CHARACTER_IDS,
	CHARACTER_DEPENDENCY_REQUIREMENTS,
	NO_DEATH_AT_NIGHT_DEMON_IDS,
	NO_DEATH_AT_NIGHT_ROLE_IDS,
} from './character-policy.js';
import { assertNoIssues, readJson } from './test-helpers.js';
import type { GreedyOverlay } from './data/greedy-overlay.js';
import type { CharacterBase, ScriptFile } from './types.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const staticRoot = path.join(repoRoot, 'static');

describe('policy ID consistency', () => {
	it('keeps common-ban and popular-greedier policy IDs present in known catalog/static IDs', async () => {
		const [roles, syntheticIds, greedierIds] = await Promise.all([
			readJson<CharacterBase[]>(path.join(staticRoot, 'roles.json')),
			readSyntheticIds(),
			collectGreedierDefinedIds(),
		]);

		const knownIds = new Set<string>([
			...roles.map((role) => role.id),
			...syntheticIds,
			...greedierIds,
		]);

		const issues: string[] = [];
		for (const id of COMMON_BANNED_CHARACTER_IDS) {
			if (!knownIds.has(id)) {
				issues.push(`common ban id "${id}" is not resolvable`);
			}
		}

		for (const id of POPULAR_GREEDIER_CHARACTER_IDS) {
			if (!knownIds.has(id)) {
				issues.push(`popular greedier id "${id}" is not resolvable`);
			}
		}

		assertNoIssues(issues, 'selection policy contains stale IDs:');
	});

	it('keeps dependency policy IDs resolvable against known catalog/static IDs', async () => {
		const [roles, greedierIds] = await Promise.all([
			readJson<CharacterBase[]>(path.join(staticRoot, 'roles.json')),
			collectGreedierDefinedIds(),
		]);
		const knownIds = new Set<string>([
			...roles.map((role) => role.id),
			...greedierIds,
		]);
		const issues: string[] = [];

		for (const [sourceId, requiredIds] of Object.entries(CHARACTER_DEPENDENCY_REQUIREMENTS)) {
			if (!knownIds.has(sourceId)) {
				issues.push(`dependency source id "${sourceId}" is not a known policy ID`);
			}

			for (const requiredId of requiredIds) {
				if (!knownIds.has(requiredId)) {
					issues.push(`dependency required id "${requiredId}" (for "${sourceId}") is not a known policy ID`);
				}
			}
		}

		assertNoIssues(issues, 'dependency policy contains stale IDs:');
	});

	it('keeps no-death-at-night policy IDs valid', async () => {
		const [roles, greedierIds] = await Promise.all([
			readJson<CharacterBase[]>(path.join(staticRoot, 'roles.json')),
			collectGreedierDefinedIds(),
		]);
		const knownIds = new Set<string>([
			...roles.map((role) => role.id),
			...greedierIds,
		]);
		const issues: string[] = [];

		for (const id of NO_DEATH_AT_NIGHT_DEMON_IDS) {
			if (!knownIds.has(id)) {
				issues.push(`NDAN demon id "${id}" is not a known policy ID`);
			}
		}

		for (const id of NO_DEATH_AT_NIGHT_ROLE_IDS) {
			if (!knownIds.has(id)) {
				issues.push(`NDAN role id "${id}" is not a known policy ID`);
			}
		}

		assertNoIssues(issues, 'no-death-at-night policy contains stale IDs:');
	});
});

async function readSyntheticIds(): Promise<Set<string>> {
	const overlay = await readJson<GreedyOverlay>(path.join(staticRoot, 'greedy-overlay.json'));
	return new Set(overlay.synthetic.map((entry) => entry.id));
}

async function collectGreedierDefinedIds(): Promise<Set<string>> {
	const greedierDirectory = path.join(staticRoot, 'greedier');
	const fileNames = await readdir(greedierDirectory);
	const ids = new Set<string>();

	for (const fileName of fileNames) {
		if (!fileName.endsWith('.json')) {
			continue;
		}

		const script = await readJson<ScriptFile>(path.join(greedierDirectory, fileName));
		for (const entry of script) {
			if (typeof entry === 'object' && entry !== null && 'id' in entry && typeof entry.id === 'string') {
				ids.add(entry.id);
			}
		}
	}

	return ids;
}

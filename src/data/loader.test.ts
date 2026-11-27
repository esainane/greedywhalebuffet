import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { NightsheetFile, ScriptFile } from '../types.js';
import { loadLatestJson } from './loader.js';

const staticRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../static');

async function readStatic<T>(file: string): Promise<T> {
	return JSON.parse(await readFile(path.join(staticRoot, file), 'utf8')) as T;
}

async function loadWithGreedierReference(firstNight: string) {
	const manifest = await readStatic<{ greedierScripts: { path: string }[] }>('data_sources_manifest.json');
	const nightsheet = await readStatic<NightsheetFile>('nightsheet.json');
	const mappings = await readStatic<Record<string, string>>('id_mappings.json');
	const greedy = await readStatic<ScriptFile>('greedy.json');
	const referenced = greedy.find((entry) => typeof entry === 'object' && 'team' in entry
		&& nightsheet.firstNight.includes(mappings[entry.id] ?? entry.id));
	if (typeof referenced !== 'object' || !('team' in referenced)) throw new Error('No Greedy character wakes on the first night.');
	referenced.name = 'Zzz';
	const baseId = mappings[referenced.id] ?? referenced.id;
	const slot = nightsheet.firstNight.indexOf(baseId) + 1;
	const greedierPath = manifest.greedierScripts[0].path;

	const loading = loadLatestJson({
		loadJsonSource: async (file) => {
			if (file.endsWith('/greedy.json')) return structuredClone(greedy);
			const data = await readStatic<unknown[]>(file);
			if (file !== greedierPath) return data;
			return [...data, {
				id: 'nightreferencetest',
				name: 'Zz',
				team: 'townsfolk',
				ability: 'Test.',
				firstNight: firstNight.replace('{id}', baseId),
			}];
		},
	});
	return { loading, slot, greedierPath };
}

describe('Greedier night-order references', () => {
	it.each([
		{ suffix: '-', offset: 0 },
		{ suffix: '+', offset: 1 },
		{ suffix: '', offset: 0 },
	])('resolves "{id}$suffix" against the Greedy display name', async ({ suffix, offset }) => {
		const { loading, slot } = await loadWithGreedierReference(`{id}${suffix}`);
		const { catalog } = await loading;
		expect(catalog.greedierById.get('nightreferencetest')?.entry.firstNight).toBe(slot + offset);
	});

	it('reports invalid references with their source file', async () => {
		const { loading, greedierPath } = await loadWithGreedierReference('notacharacter');
		await expect(loading).rejects.toThrow(`${greedierPath}: nightreferencetest.firstNight: invalid night-order reference`);
	});
});

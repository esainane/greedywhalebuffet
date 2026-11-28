import { describe, expect, it } from 'vitest';
import { assignExportIds } from './export-ids.js';
import type { ScriptFile } from './types.js';

describe('assignExportIds', () => {
	const exportIdFor = (id: string) => ({ riot: 'riotclean', baron: 'baroncustom' })[id];

	it('renames character objects and rewrites jinx targets to match, leaving string references as base IDs', () => {
		const script: ScriptFile = [
			{ id: '_meta', name: 'Test' },
			{ id: 'riot', name: 'Riot', team: 'demon', ability: '', jinxes: [{ id: 'baron', reason: 'A' }, { id: 'imp', reason: 'B' }] },
			{ id: 'baron', name: 'Baron', team: 'minion', ability: '' },
			'imp',
		];

		expect(assignExportIds(script, exportIdFor)).toEqual([
			{ id: '_meta', name: 'Test' },
			{ id: 'riotclean', name: 'Riot', team: 'demon', ability: '', jinxes: [{ id: 'baroncustom', reason: 'A' }, { id: 'imp', reason: 'B' }] },
			{ id: 'baroncustom', name: 'Baron', team: 'minion', ability: '' },
			'imp',
		]);
		expect(script[1]).toMatchObject({ id: 'riot' });
	});

	it('rejects scripts where an export ID collides with another entry', () => {
		const script: ScriptFile = [
			{ id: '_meta', name: 'Test' },
			{ id: 'riot', name: 'Riot', team: 'demon', ability: '' },
			'riotclean',
		];

		expect(() => assignExportIds(script, exportIdFor)).toThrow('"riotclean"');
	});
});

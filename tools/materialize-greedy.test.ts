import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import exceptionalCharacters from '../static/exceptional-characters.json';
import { formatNaturalList } from '../src/text-helpers.js';
import type { CharacterEntry, NightsheetFile, ScriptFile } from '../src/types.js';
import { materializeGreedy, type GreedyOverlay } from '../src/data/greedy-overlay.js';
import { materializeGreedyFiles } from './materialize-greedy.js';

const role = (id: string, team = 'townsfolk'): CharacterEntry => ({
	id, name: id, team, ability: 'Original ability', edition: 'tb', setup: false, reminders: [],
});
const synthetic = ['choosechars', 'choosetravs', 'dealerschoice', 'choosecharsdummy'].map((id) => role(id));
const roles = [role('alpha'), role('beta'), role('gardener', 'loric')];
const nightsheet: NightsheetFile = { firstNight: ['dusk', 'alpha', 'beta'], otherNight: ['dusk', 'beta'] };
const exceptionalNames = ['alpha', 'beta'];

function overlay(): GreedyOverlay {
	return {
		meta: { id: '_meta', name: 'Test {version}', bootlegger: ['Exceptional: {exceptionalCharacters}.'] },
		synthetic,
		overrides: { alpha: { why: 'balance', changes: { ability: 'Changed ability', firstNight: 'beta-', otherNight: null } } },
	};
}

describe('materialize greedy script', () => {
	it('derives IDs, names, images and relative night order while leaving unchanged roles as IDs', () => {
		const result = materializeGreedy(overlay(), roles, nightsheet, exceptionalNames, 'v1.0');
		expect(result.script[0]).toMatchObject({ name: 'Test v1.0', bootlegger: ['Exceptional: alpha or beta.'] });
		expect(result.script).toContain('beta');
		expect(result.script).toContainEqual(expect.objectContaining({
			id: 'alpha', name: 'alpha Ω', ability: 'Changed ability', firstNight: 3,
			image: ['https://greedy.antihype.space/icons/tb/alpha_g.webp', 'https://greedy.antihype.space/icons/tb/alpha_e.webp'],
		}));
		const alpha = result.script.find((entry) => typeof entry === 'object' && entry.id === 'alpha');
		expect(alpha).not.toHaveProperty('otherNight');
		expect(result.exportIds).toEqual(new Map([['alpha', 'alphabalance']]));
	});

	it('uses the supplied names without resolving them through official roles', () => {
		const result = materializeGreedy(overlay(), roles, nightsheet, ['alpha', 'Another character'], 'v1.0');
		expect(result.script[0]).toMatchObject({ bootlegger: ['Exceptional: alpha or Another character.'] });
	});

	it('omits empty inherited global reminders while preserving non-empty reminders and overrides', () => {
		const data = overlay();
		data.overrides.beta = { why: 'qol', changes: {} };
		const sourceRoles = [
			{ ...roles[0], remindersGlobal: [] },
			{ ...roles[1], remindersGlobal: ['Original'] },
			roles[2],
		];
		const result = materializeGreedy(data, sourceRoles, nightsheet, exceptionalNames, 'v1.0');
		const alpha = result.script.find((entry) => typeof entry === 'object' && entry.id === 'alpha');
		expect(alpha).not.toHaveProperty('remindersGlobal');
		expect(result.script).toContainEqual(expect.objectContaining({ id: 'beta', remindersGlobal: ['Original'] }));

		data.overrides.alpha.changes.remindersGlobal = ['Added'];
		const overridden = materializeGreedy(data, sourceRoles, nightsheet, exceptionalNames, 'v1.0');
		expect(overridden.script).toContainEqual(expect.objectContaining({ id: 'alpha', remindersGlobal: ['Added'] }));
	});

	it('rejects empty, blank or duplicate exceptional names', () => {
		for (const names of [[], [' '], ['alpha', 'alpha']]) {
			expect(() => materializeGreedy(overlay(), roles, nightsheet, names, 'v1.0')).toThrow('exceptional-characters.json');
		}
	});

	it('rejects unknown night references and collisions with official IDs', () => {
		const data = overlay();
		data.overrides.alpha.changes.firstNight = 'missing+';
		expect(() => materializeGreedy(data, roles, nightsheet, exceptionalNames, 'v1.0')).toThrow('invalid night-order reference');
		data.overrides.alpha.changes.firstNight = 'beta+';
		expect(() => materializeGreedy(data, [...roles, role('alphabalance')], nightsheet, exceptionalNames, 'v1.0')).toThrow('collides');
	});

	it('rejects references absent from that night', () => {
		const data = overlay();
		data.overrides.alpha.changes.otherNight = 'alpha';
		expect(() => materializeGreedy(data, roles, nightsheet, exceptionalNames, 'v1.0')).toThrow('not in this night order');
	});

	it('supports pseudo-ID references and numeric night positions', () => {
		const data = overlay();
		data.overrides.alpha.changes.firstNight = 'dusk+';
		data.overrides.alpha.changes.otherNight = 7;
		const result = materializeGreedy(data, roles, nightsheet, exceptionalNames, 'v1.0');
		expect(result.script).toContainEqual(expect.objectContaining({
			id: 'alpha', firstNight: 2, otherNight: 7,
		}));
	});

	it.each([
		{ name: 'Alpha', reference: 'beta-', expected: 3 },
		{ name: 'Zulu', reference: 'beta-', expected: 2 },
		{ name: 'Zulu', reference: 'beta+', expected: 3 },
		{ name: 'Alpha', reference: 'beta+', expected: 4 },
		{ name: 'beta', reference: 'beta-', expected: 2 },
		{ name: 'beta', reference: 'beta+', expected: 4 },
		{ name: 'Zulu', reference: 'beta', expected: 3 },
	])('places $name at $reference using integer slot $expected', ({ name, reference, expected }) => {
		const data = overlay();
		data.overrides.alpha.changes.firstNight = reference;
		data.overrides.alpha.changes.name = name;
		const result = materializeGreedy(data, roles, nightsheet, exceptionalNames, 'v1.0');
		expect(result.script).toContainEqual(expect.objectContaining({
			id: 'alpha', firstNight: expected,
		}));
	});

	it('uses overridden reference names for alphabetical ties', () => {
		const data = overlay();
		data.overrides.beta = { why: 'qol', changes: { name: 'Zulu' } };
		data.overrides.alpha.changes.name = 'Middle';
		const result = materializeGreedy(data, roles, nightsheet, exceptionalNames, 'v1.0');
		expect(result.script).toContainEqual(expect.objectContaining({
			id: 'alpha', firstNight: 3,
		}));
	});

	it('uses the checked-in source for the bootlegger without overwriting it', async () => {
		const root = await mkdtemp(path.join(tmpdir(), 'gwb-materialize-'));
		try {
			const staticRoot = path.join(root, 'static');
			const sourceRoot = fileURLToPath(new URL('../static/', import.meta.url));
			await mkdir(staticRoot);
			await Promise.all(['greedy-overlay.json', 'roles.json', 'nightsheet.json'].map((file) =>
				copyFile(path.join(sourceRoot, file), path.join(staticRoot, file)),
			));
			await writeFile(path.join(root, 'CHANGELOG.md'), '# Changelog\n\n## [v1.0.0] 2026-01-01\n\n- Released.\n');
			const sourceFile = path.join(staticRoot, 'exceptional-characters.json');
			const sourceText = JSON.stringify(exceptionalCharacters);
			await writeFile(sourceFile, sourceText);

			await materializeGreedyFiles(root);

			expect(await readFile(sourceFile, 'utf8')).toBe(sourceText);
			const script = JSON.parse(await readFile(path.join(staticRoot, 'greedy.json'), 'utf8')) as ScriptFile;
			expect(script[0]).toMatchObject({
				name: expect.stringContaining(' v1.0.0 '),
				bootlegger: expect.arrayContaining([
					expect.stringContaining(formatNaturalList(exceptionalCharacters, 'or')),
				]),
			});
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});
});

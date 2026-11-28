import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import scriptSchema from '../schemas/script-schema.json';
import rolesSchema from '../schemas/roles-schema.json';
import exceptionalCharacters from '../static/exceptional-characters.json';
import { scriptVersion } from '../src/changelog.js';
import { assertGreedyOverlay, materializeGreedy } from '../src/data/greedy-overlay.js';
import { assignExportIds } from '../src/export-ids.js';
import type { CharacterEntry, MappingFile, NightsheetFile } from '../src/types.js';
import { parseChangelog } from './materialize-changelog.js';

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

export async function materializeGreedyFiles(root: string): Promise<void> {
	const staticRoot = path.join(root, 'static');
	const [overlayRaw, rolesRaw, nightsRaw] = await Promise.all(
		['greedy-overlay.json', 'roles.json', 'nightsheet.json'].map(async (file) =>
			JSON.parse(await readFile(path.join(staticRoot, file), 'utf8')) as unknown),
	);
	const version = scriptVersion(parseChangelog(await readFile(path.join(root, 'CHANGELOG.md'), 'utf8')));
	assertGreedyOverlay(overlayRaw, 'greedy-overlay.json');
	const validateRoles = ajv.compile<CharacterEntry[]>(rolesSchema);
	if (!validateRoles(rolesRaw)) throw new Error(`roles.json: ${ajv.errorsText(validateRoles.errors)}`);
	if (typeof nightsRaw !== 'object' || nightsRaw === null || !('firstNight' in nightsRaw) || !('otherNight' in nightsRaw)
		|| !Array.isArray(nightsRaw.firstNight) || !Array.isArray(nightsRaw.otherNight)
		|| !nightsRaw.firstNight.every((id: unknown) => typeof id === 'string')
		|| !nightsRaw.otherNight.every((id: unknown) => typeof id === 'string')
		|| new Set(nightsRaw.firstNight).size !== nightsRaw.firstNight.length
		|| new Set(nightsRaw.otherNight).size !== nightsRaw.otherNight.length) {
		throw new Error('nightsheet.json must contain firstNight and otherNight arrays.');
	}
	const materialized = materializeGreedy(overlayRaw, rolesRaw, nightsRaw as NightsheetFile, exceptionalCharacters, version);
	const script = assignExportIds(materialized.script, (id) => materialized.exportIds.get(id));
	const mappings: MappingFile = Object.fromEntries([...materialized.exportIds].map(([baseId, exportId]) => [exportId, baseId]));
	const validateScript = ajv.compile(scriptSchema);
	if (!validateScript(script)) throw new Error(`Materialized greedy.json: ${ajv.errorsText(validateScript.errors)}`);
	await Promise.all([
		writeFile(path.join(staticRoot, 'greedy.json'), `${JSON.stringify(script, null, 2)}\n`),
		writeFile(path.join(staticRoot, 'id_mappings.json'), `${JSON.stringify(mappings, null, 2)}\n`),
	]);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	await materializeGreedyFiles(root);
}

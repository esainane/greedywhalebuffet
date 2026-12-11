import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { materializeChangelog } from './materialize-changelog.js';
import { materializeGreedyFiles } from './materialize-greedy.js';

export async function materialize(root: string): Promise<void> {
	await Promise.all([materializeChangelog(root), materializeGreedyFiles(root)]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	await materialize(fileURLToPath(new URL('..', import.meta.url)));
}

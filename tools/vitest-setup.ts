import { fileURLToPath } from 'node:url';
import { materialize } from './materialize.js';

export default async function setup(): Promise<void> {
	await materialize(fileURLToPath(new URL('..', import.meta.url)));
}

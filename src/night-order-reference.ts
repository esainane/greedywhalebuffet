export const NIGHT_ORDER_SPECIAL_NAMES: Readonly<Record<string, string>> = {
	dusk: 'Dusk',
	dawn: 'Dawn',
	minioninfo: 'Minion Info',
	demoninfo: 'Demon Info',
};

export const nightOrderCollator = new Intl.Collator('en', { sensitivity: 'base' });

/**
 * Display names of every referenceable night-order ID: pseudo IDs and official roles, with
 * later entries (e.g. Greedy overrides) replacing earlier ones.
 */
export function nightOrderReferenceNames(
	...sources: Iterable<{ readonly id: string; readonly name: string }>[]
): Map<string, string> {
	const names = new Map(Object.entries(NIGHT_ORDER_SPECIAL_NAMES));
	for (const source of sources) {
		for (const { id, name } of source) names.set(id, name);
	}
	return names;
}

/**
 * Resolves `id`, `id-` or `id+` to the referenced character's integer nightsheet slot. The app
 * breaks ties alphabetically by display name, so `-`/`+` only move one slot when that tie-break
 * would not already place `name` before/after the reference.
 */
export function resolveNightOrderReference(
	reference: string,
	night: readonly string[],
	name: string,
	referenceNames: ReadonlyMap<string, string>,
	label: string,
): number {
	const match = /^([a-z0-9]+)([+-]?)$/.exec(reference);
	const referenceName = match ? referenceNames.get(match[1]) : undefined;
	if (!match || referenceName === undefined) {
		throw new Error(`${label}: invalid night-order reference "${reference}".`);
	}
	const index = night.indexOf(match[1]);
	if (index === -1) throw new Error(`${label}: "${match[1]}" is not in this night order.`);
	const comparison = nightOrderCollator.compare(name, referenceName);
	const offset = match[2] === '-' && comparison >= 0 ? -1 : match[2] === '+' && comparison <= 0 ? 1 : 0;
	return index + 1 + offset;
}

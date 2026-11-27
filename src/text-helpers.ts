export function normalizeCharacterName(name: string): string {
	return name.replace(/ Ω$/u, '');
}

export function formatNaturalList(names: readonly string[], conjunction: 'and' | 'or'): string {
	if (names.length <= 1) return names.join('');
	if (names.length === 2) return names.join(` ${conjunction} `);
	return `${names.slice(0, -1).join(', ')}, ${conjunction} ${names[names.length - 1]}`;
}

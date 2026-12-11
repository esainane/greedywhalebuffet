/** Structured changelog, materialized from CHANGELOG.md into static/changelog.json. */

export type ChangelogSection = {
	title: string;
	changes: string[];
};

export type ChangelogRelease = {
	version: string;
	status: 'released' | 'unreleased';
	date?: string;
	title?: string;
	sections: ChangelogSection[];
};

export type Changelog = {
	schemaVersion: 1;
	releases: ChangelogRelease[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function isChangelog(value: unknown): value is Changelog {
	return isRecord(value)
		&& value.schemaVersion === 1
		&& Array.isArray(value.releases)
		&& value.releases.length > 0
		&& value.releases.every((release) => {
			if (!isRecord(release) || typeof release.version !== 'string') {
				return false;
			}
			if (release.status !== 'released' && release.status !== 'unreleased') {
				return false;
			}
			if (release.date !== undefined && typeof release.date !== 'string') {
				return false;
			}
			if (release.title !== undefined && typeof release.title !== 'string') {
				return false;
			}
			return Array.isArray(release.sections)
				&& release.sections.every(
					(section) =>
						isRecord(section)
						&& typeof section.title === 'string'
						&& isStringArray(section.changes),
				);
		});
}

/** The Greedy script version: the latest release, marked `-pre` while unreleased. */
export function scriptVersion(changelog: Changelog): string {
	const [latest] = changelog.releases;
	return `v${latest.version}${latest.status === 'unreleased' ? '-pre' : ''}`;
}

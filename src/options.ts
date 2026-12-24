/**
 * Single source of truth for generation options configuration.
 * This configuration drives form generation and option processing.
 */

type OptionDefinition<Name extends string = string> = {
	id: string;
	label: string;
	defaultValue: boolean;
	helpText: string;
	dependsOn?: readonly Name[];
};

function defineOptionDefinitions<T extends Record<string, OptionDefinition<Extract<keyof T, string>>>>(
	definitions: T,
): T {
	return definitions;
}

export const OPTION_DEFINITIONS = defineOptionDefinitions({
	permitDuplicateCharacters: {
		id: 'add-duplicate-characters-line',
		label: 'Duplicate characters',
		defaultValue: false,
		helpText: 'Duplicate characters might be added, even without setup abilities.',
	},
	allowMultipleExtraEvil: {
		id: 'allow-multiple-extra-evil',
		label: 'Multiple extra Evil',
		defaultValue: false,
		helpText:
			'Lets the Evil team exceed its base size by more than one player. When off, Spirit of Ivory is added.',
	},
	giveDemonBluffs: {
		id: 'give-demon-bluffs',
		label: 'Demon bluffs',
		defaultValue: false,
		helpText:
			'The Demon receives bluffs as normal. When off, the Storyteller can still ask evil players for mechanical bluffs and warn if those bluffs are unlikely to work.',
	},
	alejoRules: {
		id: 'alejo-rules',
		label: 'Alejo rules',
		defaultValue: true,
		helpText:
			'On the first night, Snake Charmer acts before Minion and Demon information.',
	},
	listOfficialJinxes: {
		id: 'list-official-jinxes',
		label: 'List base jinxes',
		defaultValue: true,
		helpText:
			'Lists all vanilla Blood on the Clocktower jinxes on the script.',
	},
	listGreedyJinxes: {
		id: 'list-greedy-jinxes',
		label: 'List Greedy jinxes',
		defaultValue: true,
		helpText:
			'Lists all Greedy-specific jinxes on the script.',
	},
	useNoDeathAtNightJinxes: {
		id: 'use-no-death-at-night-jinxes',
		label: 'No Death At Night jinxes',
		defaultValue: false,
		helpText:
			'Leviathan, Riot, and the homebrew Armageddon are all Demons which do not cause regular deaths until their deadline, and have jinxes with roles which would otherwise have no interaction (Banshee, Exorcist, Farmer, Grandmother, Innkeeper, Monk, Ravenkeeper, Sage, Soldier, and the homebrew Journalist and Pathologist): Each night*, the Demon chooses a different living player they believe is Good, which may trigger demonbanes, and if the Demon nominates and executes protected or vulnerable players, a team wins. Enabling sets a night order position for the Demons to prompt for a Jinx choice. This makes more role combinations meaningful, but adds significant clutter to the jinx list, as a jinx is added for the full cartesian product of combinations. Disabling removes the rarely used jinxes, Greedy or official, from any on-script listing.',
	},
	addGreedierHomebrew: {
		id: 'add-greedier-homebrew',
		label: 'Greedier homebrew',
		defaultValue: false,
		helpText:
			'Adds Greedier homebrew competition characters.',
	},
});

export type GenerationOptionName = Extract<keyof typeof OPTION_DEFINITIONS, string>;
export type GenerationOptions = Record<GenerationOptionName, boolean>;

export type OptionConfig = {
	id: string;
	name: GenerationOptionName;
	label: string;
	defaultChecked: boolean;
	helpText: string;
	dependsOn?: readonly GenerationOptionName[];
};

export const GENERATION_OPTION_NAMES = Object.keys(OPTION_DEFINITIONS) as readonly GenerationOptionName[];

function optionDefinitionFor(name: GenerationOptionName): OptionDefinition<GenerationOptionName> {
	return OPTION_DEFINITIONS[name];
}

export const GENERATION_OPTIONS: readonly OptionConfig[] = GENERATION_OPTION_NAMES.map((name) => {
	const def = optionDefinitionFor(name);
	return {
		id: def.id,
		name,
		label: def.label,
		defaultChecked: def.defaultValue,
		helpText: def.helpText,
		dependsOn: def.dependsOn,
	};
});

const OPTION_BY_NAME: Readonly<Record<GenerationOptionName, OptionConfig>> = Object.fromEntries(
	GENERATION_OPTIONS.map((opt) => [opt.name, opt]),
) as Readonly<Record<GenerationOptionName, OptionConfig>>;

export function isGenerationOptionName(value: string): value is GenerationOptionName {
	return value in OPTION_DEFINITIONS;
}

export function defaultGenerationOptions(): GenerationOptions {
	const options = {} as GenerationOptions;
	for (const optionName of GENERATION_OPTION_NAMES) {
		options[optionName] = OPTION_DEFINITIONS[optionName].defaultValue;
	}
	return options;
}

/**
 * Get option names that depend on a specific option.
 */
export function getDependentOptionNames(optionName: GenerationOptionName): readonly GenerationOptionName[] {
	return GENERATION_OPTIONS
		.filter((opt) => opt.dependsOn?.includes(optionName))
		.map((opt) => opt.name);
}

/**
 * Get all option names that a specific option depends on.
 */
export function getOptionDependencies(optionName: GenerationOptionName): readonly GenerationOptionName[] {
	return OPTION_BY_NAME[optionName]?.dependsOn ?? [];
}

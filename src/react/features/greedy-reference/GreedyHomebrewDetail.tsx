import React from 'react';
import type { GreedyHomebrewDetail } from '../../../application/reference-queries.js';
import { splitAbilityText } from './abilityText.js';
import { ReferenceField } from './ReferenceField.js';
import { CharacterHeader } from './CharacterHeader.js';
import { DetailListState } from './DetailListState.js';
import { ReferenceCard } from './ReferenceCard.js';
import { Switch } from '../../components/Switch.js';

type GreedyHomebrewDetailProps = {
	items: GreedyHomebrewDetail[];
	loading: boolean;
	sortBySet: boolean;
	onSortBySetChange: (checked: boolean) => void;
};

export function GreedyHomebrewDetail(props: GreedyHomebrewDetailProps): React.JSX.Element {
	const { items, loading, sortBySet, onSortBySetChange } = props;

	return (
		<DetailListState
			loading={loading}
			isEmpty={items.length === 0}
			loadingText="Loading Greedier homebrew details..."
			emptyText="No Greedier homebrew characters were found."
		>
			<div className="reference-toolbar">
				<div className="inline-switch-control">
					<span id="greedier-sort-by-set-detail-label" className="inline-switch-label">Sort by set</span>
					<Switch
						id="greedier-sort-by-set-detail"
						name="greedier-sort-by-set-detail"
						ariaLabelledBy="greedier-sort-by-set-detail-label"
						checked={sortBySet}
						onChange={(event) => {
							onSortBySetChange(event.currentTarget.checked);
						}}
					/>
				</div>
			</div>
			<div className="reference-list">
				{items.map((item) => {
					const abilityParts = splitAbilityText(item.ability);
					const hasMainText = abilityParts.mainText.length > 0;
					const hasSetupText = abilityParts.setupText.length > 0;

					return (
						<ReferenceCard
							key={item.character.id}
							team={item.character.team}
							header={<CharacterHeader character={item.character} />}
						>
							<ReferenceField label="Ability">
								{hasMainText || hasSetupText ? (
									<p>
										{hasMainText ? abilityParts.mainText : null}
										{hasSetupText ? (
											<span className="setup-ability">{abilityParts.setupText}</span>
										) : null}
									</p>
								) : (
									<p>No ability text available.</p>
								)}
							</ReferenceField>
						</ReferenceCard>
					);
				})}
			</div>
		</DetailListState>
	);
}

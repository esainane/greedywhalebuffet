import React from 'react';
import { ReferenceFields } from './ReferenceField.js';

type ReferenceCardProps = {
	header: React.ReactNode;
	team?: string;
	statusClassName?: string;
	children: React.ReactNode;
};

export function ReferenceCard(props: ReferenceCardProps): React.JSX.Element {
	const { header, team, statusClassName, children } = props;

	return (
		<article className={statusClassName ? `reference-card ${statusClassName}` : 'reference-card'} data-team={team}>
			<header className="reference-header">{header}</header>
			<ReferenceFields>{children}</ReferenceFields>
		</article>
	);
}

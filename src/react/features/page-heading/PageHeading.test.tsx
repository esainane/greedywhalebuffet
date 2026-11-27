import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import exceptionalCharacters from '../../../../static/exceptional-characters.json';
import { formatNaturalList } from '../../../text-helpers.js';
import { PageHeading } from './PageHeading.js';

vi.mock('../../context/selectors.js', () => ({ useCatalog: () => null }));
afterEach(cleanup);

it('shows the source exceptional character list in its help bubble', () => {
	render(<PageHeading />);
	fireEvent.click(screen.getByRole('button', { name: 'Help for Explicitly exceptional' }));
	expect(screen.getByRole('tooltip').textContent).toContain(formatNaturalList(exceptionalCharacters, 'and'));
});

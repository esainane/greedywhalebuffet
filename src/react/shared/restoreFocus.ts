import type React from 'react';

/** Focus the first still-mounted ref target at close time, falling back to the previously focused element. */
export function restoreFocus(
	candidates: readonly React.RefObject<HTMLElement | null>[],
	previousFocus: HTMLElement | null,
): void {
	const target = candidates.map((ref) => ref.current).find((element) => element?.isConnected);
	(target ?? previousFocus)?.focus();
}

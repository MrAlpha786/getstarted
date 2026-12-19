import type { RegisteredCommand } from './define';

/**
 * How well a typed word matches a command's id, `namespace:name`, from 0 (the best) up, or null
 * for no match. In order: the name itself; the start of the name; the start of the id, which is
 * the namespace; somewhere in the id; the letters in order, anchored as below and closer together the better.
 */
export function score(word: string, command: RegisteredCommand): number | null {
	const typed = word.toLowerCase();
	if (!typed) return 0;
	const { id, name } = command;
	if (typed === name || typed === id) return 0;
	if (name.startsWith(typed)) return 1;
	if (id.startsWith(typed)) return 2;
	if (id.includes(typed)) return 3;
	// The letters in order, the first of them starting the namespace or the name (or a part of
	// either, after a hyphen), so that scattered letters do not match everything.
	let best: number | null = null;
	for (let start = 0; start < id.length; start++) {
		if (id[start] !== typed[0] || !(start === 0 || ':-'.includes(id[start - 1]!))) continue;
		let at = start;
		for (const letter of typed.slice(1)) {
			at = id.indexOf(letter, at + 1);
			if (at < 0) break;
		}
		if (at < 0) continue;
		const loose = (at - start + 1 - typed.length) / id.length;
		if (best === null || loose < best) best = loose;
	}
	return best === null ? null : 4 + best;
}

/** The commands that match the word, the best first, and by id among equals. */
export function searchCommands(word: string, commands: RegisteredCommand[]) {
	return commands
		.flatMap((command) => {
			const found = score(word, command);
			return found === null ? [] : [{ command, found }];
		})
		.sort((a, b) => a.found - b.found || a.command.id.localeCompare(b.command.id))
		.map(({ command }) => command);
}

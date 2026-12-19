import { validCommandName } from './define';

/** What a line typed into the command line asks for. */
export type Input =
	| { kind: 'empty' }
	| { kind: 'search'; query: string }
	| { kind: 'command'; name: string; args: string };

const word = validCommandName.source.slice(1, -1);
/** `name` or `namespace:name`; a colon with nothing after it is a command not yet known. */
const commandWord = new RegExp(`^${word}(:[a-z0-9-]*)?$`);

/**
 * A line starting with `/` and a command's word is a command; `name` is the word as typed,
 * lower-cased. Anything else is a search, also what only looks like a path, such as `/usr/bin`.
 */
export function parseInput(line: string): Input {
	const text = line.trim();
	if (!text) return { kind: 'empty' };
	const match = /^\/(\S*)\s*([\s\S]*)$/.exec(text);
	const name = match?.[1]?.toLowerCase();
	if (!match || !name || !commandWord.test(name)) return { kind: 'search', query: text };
	return { kind: 'command', name, args: match[2]! };
}

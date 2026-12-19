import { resolve } from './commands';
import type { RegisteredCommand } from './define';
import { searchCommands } from './fuzzy';

/** What to show under the line as it is typed. */
export type Suggestions =
	{ kind: 'names'; commands: RegisteredCommand[] } | { kind: 'usage'; command: RegisteredCommand };

/**
 * While a command is being typed: the commands it could be, found by fuzzy search on their
 * `namespace:name`, the best first. Once it is followed by a space and is one command: how that
 * one is used. Otherwise nothing, as that is a search.
 */
export function suggest(line: string, commands: RegisteredCommand[]): Suggestions | null {
	const text = line.trimStart();
	const typing = /^\/([a-z0-9:-]*)$/i.exec(text);
	if (typing) {
		const found = searchCommands(typing[1]!, commands);
		return found.length > 0 ? { kind: 'names', commands: found } : null;
	}
	const using = /^\/([a-z0-9:-]+)\s/i.exec(text);
	const resolved = using && resolve(using[1]!, commands);
	return resolved?.kind === 'found' ? { kind: 'usage', command: resolved.command } : null;
}

/** The line once a suggestion is taken: ready for the arguments. */
export const complete = (command: RegisteredCommand) => `/${command.id} `;

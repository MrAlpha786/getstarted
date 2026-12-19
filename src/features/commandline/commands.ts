import { validCommandName, type Command, type RegisteredCommand } from './define';
import { searchCommands } from './fuzzy';
import { parseInput } from './parse';

/** What the command line needs to know of a widget. */
export interface CommandSource {
	id: string;
	commands?: Command[];
}

/**
 * The commands of the widgets given, each in its widget's namespace. Only the widgets that are on
 * should be given. Two widgets may use the same name; one widget may not.
 */
export function collectCommands(sources: CommandSource[]) {
	const commands: RegisteredCommand[] = [];
	const errors: string[] = [];
	const taken = new Set<string>();
	for (const { id: namespace, commands: offered } of sources) {
		for (const command of offered ?? []) {
			const id = `${namespace}:${command.name}`;
			const reason = !validCommandName.test(namespace)
				? 'ids of widgets with commands start with a letter'
				: !validCommandName.test(command.name)
					? 'names use a-z, 0-9 and -, and start with a letter'
					: taken.has(id)
						? 'the widget has it already'
						: '';
			if (reason) errors.push(`Command "${id}" was left out: ${reason}.`);
			else {
				taken.add(id);
				commands.push({ ...command, namespace, id });
			}
		}
	}
	return { commands, errors };
}

export type Resolved =
	| { kind: 'found'; command: RegisteredCommand }
	| { kind: 'ambiguous'; commands: RegisteredCommand[] }
	| { kind: 'none' };

/**
 * `namespace:name` finds one command. A bare `name` does too, as long as no other widget has a
 * command of that name; otherwise the namespace is needed to tell them apart.
 */
export function resolve(word: string, commands: RegisteredCommand[]): Resolved {
	const typed = word.toLowerCase();
	const found = commands.filter((command) =>
		typed.includes(':') ? command.id === typed : command.name === typed
	);
	if (found.length === 1) return { kind: 'found', command: found[0]! };
	return found.length > 1 ? { kind: 'ambiguous', commands: found } : { kind: 'none' };
}

export type Outcome =
	| { kind: 'search'; query: string }
	| { kind: 'done'; message?: string }
	| { kind: 'failed'; message: string };

const list = (commands: RegisteredCommand[]) => commands.map((c) => `/${c.id}`).join(', ');

/**
 * Carries out one line. A search is not run here, as how to search depends on the platform: it is
 * handed back. A command that fails is reported with a message, never thrown.
 */
export async function execute(line: string, commands: RegisteredCommand[]): Promise<Outcome> {
	const input = parseInput(line);
	if (input.kind === 'empty') return { kind: 'done' };
	if (input.kind === 'search') return input;
	const resolved = resolve(input.name, commands);
	if (resolved.kind === 'ambiguous') {
		return {
			kind: 'failed',
			message: `/${input.name} is in several widgets: use ${list(resolved.commands)}`
		};
	}
	if (resolved.kind === 'none') {
		const similar = searchCommands(input.name.replace(/:$/, ''), commands).slice(0, 3);
		const hint = similar.length > 0 ? `. Did you mean ${list(similar)}?` : '';
		return { kind: 'failed', message: `Unknown command /${input.name}${hint}` };
	}
	const { command } = resolved;
	try {
		const message = await command.run(input.args);
		return { kind: 'done', message: message || undefined };
	} catch (error) {
		return {
			kind: 'failed',
			message: error instanceof Error && error.message ? error.message : `/${command.id} failed`
		};
	}
}

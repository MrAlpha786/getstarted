/**
 * A command a widget offers to the command line. It is typed as `/widget:name arguments`: the
 * widget's id is its namespace, so that two widgets may both have a `locale`. Widgets list their
 * commands as `commands` in `widget.ts`; see docs/WIDGETS.md.
 */
export interface Command {
	/** Lower case, a-z, 0-9 and -, starting with a letter. The widget's id is added in front. */
	name: string;
	/** One line on what it does. */
	description: string;
	/** What follows the name, for a reminder and for the message when it is misused: `<task>`. */
	args?: string;
	/**
	 * Runs with what follows the name, trimmed (possibly empty). Resolves to a message to show, or
	 * nothing. Rejects with an `Error` whose message is shown to the user; the line is then kept.
	 * Loaded code should be `import()`ed inside, so that a widget costs nothing until it is used.
	 */
	run: (args: string) => Promise<string | void>;
}

/** A command as the command line knows it, in its widget's namespace. */
export interface RegisteredCommand extends Command {
	/** The widget's id. */
	namespace: string;
	/** What is typed to reach it: `namespace:name`. */
	id: string;
}

export const validCommandName = /^[a-z][a-z0-9-]*$/;

export const defineCommands = (commands: Command[]) => commands;

/** How a command is written, with its arguments: `/todo:new <text>`. */
export const usage = (command: Pick<RegisteredCommand, 'id' | 'args'>) =>
	`/${command.id}${command.args ? ` ${command.args}` : ''}`;

/**
 * The widget that hosts the command line: commands can be typed only while it is on. It is a
 * core widget (`core: true`), so the settings say what depends on it.
 */
export const COMMANDLINE_WIDGET = 'search';

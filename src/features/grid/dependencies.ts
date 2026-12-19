import { COMMANDLINE_WIDGET, usage, type Command } from '@/features/commandline/define';
import type { WidgetDefinition } from './define';

type Related = Pick<WidgetDefinition, 'id' | 'name' | 'requires'> & { commands?: Command[] };

/** The widgets that go quiet, or off, when this one is switched off. */
export function dependents(id: string, widgets: Related[]) {
	return widgets.filter(
		(widget) =>
			widget.id !== id &&
			(widget.requires?.includes(id) || (id === COMMANDLINE_WIDGET && !!widget.commands?.length))
	);
}

/**
 * What Settings shows of a widget beyond its own settings, as read-only sections at the end of
 * its page. Every list is empty when there is nothing to say.
 */
export function dependencyInfo(widget: Related, widgets: Related[], isOn: (id: string) => boolean) {
	const name = (id: string) => widgets.find((other) => other.id === id)?.name ?? id;
	const needing = dependents(widget.id, widgets);
	return {
		/** What can be typed, and whether it can be while the command line is off. */
		commands: (widget.commands ?? []).map((command) => ({
			usage: usage({ id: `${widget.id}:${command.name}`, args: command.args }),
			description: command.description
		})),
		commandLine: { name: name(COMMANDLINE_WIDGET), on: isOn(COMMANDLINE_WIDGET) },
		/** Widgets this one cannot do without, and whether each is on. */
		requires: (widget.requires ?? []).map((id) => ({ name: name(id), on: isOn(id) })),
		/** Widgets that go off, or lose their commands, with this one. */
		neededBy: needing.map((other) => ({
			name: other.name,
			// A widget that needs this one is off without it; others only lose their commands.
			effect: other.requires?.includes(widget.id) ? ('off' as const) : ('commands' as const)
		}))
	};
}

export type DependencyInfo = ReturnType<typeof dependencyInfo>;

/** Whether there is anything to show, so that a widget with no settings of its own still has a page. */
export const hasInfo = ({ commands, requires, neededBy }: DependencyInfo) =>
	commands.length + requires.length + neededBy.length > 0;

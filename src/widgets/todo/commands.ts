import { widgetState } from '@/core/widget-state.svelte';
import * as actions from './actions';
import config from './config';
import { LONGEST, numbered, parseDue, type Task } from './list';
import { getTasks } from './store';

/*
 * The `/todo:` commands only read what was typed and say what happened. What they do to the list
 * is in actions.ts, which the widget's own buttons use as well. A message that an action has
 * already shown, such as the one that offers to undo a delete, is not returned a second time.
 */

/** The task a number names, as the widget shows it. */
async function find(number: string, usage: string): Promise<Task> {
	if (!/^\d+$/.test(number)) throw new Error(`Give the number of a task: ${usage}`);
	const { doneLast, sort } = widgetState(config).value;
	const tasks = numbered(await getTasks(), doneLast, sort);
	const task = tasks[Number(number) - 1];
	if (!task) throw new Error(`There is no task ${Number(number)}`);
	return task;
}

/** The first word, and the rest. */
const split = (args: string) => {
	const [first = '', ...rest] = args.trim().split(/\s+/);
	return [first, rest.join(' ')] as const;
};

const checkLength = (text: string) => {
	if (text.length > LONGEST) throw new Error(`A task is at most ${LONGEST} characters`);
};

/** `/todo:new <text>` */
export async function add(args: string) {
	const text = args.trim();
	if (!text) throw new Error('Say what to do: /todo:new <text>');
	checkLength(text);
	await actions.add(text);
	return `Added: ${text}`;
}

/** `/todo:check <id>` */
export async function check(args: string) {
	const task = await find(args.trim(), '/todo:check <id>');
	if (task.done) return `Already finished: ${task.text}`;
	await actions.update(task.id, { done: true });
	return `Finished: ${task.text}`;
}

/** `/todo:uncheck <id>` */
export async function uncheck(args: string) {
	const task = await find(args.trim(), '/todo:uncheck <id>');
	if (!task.done) return `Not finished yet: ${task.text}`;
	await actions.update(task.id, { done: false });
	return `Reopened: ${task.text}`;
}

/** `/todo:star <id>` */
export async function star(args: string) {
	const task = await find(args.trim(), '/todo:star <id>');
	await actions.update(task.id, { important: !task.important });
	return `${task.important ? 'Unstarred' : 'Starred'}: ${task.text}`;
}

/** `/todo:del <id>`: the action offers the undo. */
export async function del(args: string) {
	const task = await find(args.trim(), '/todo:del <id>');
	await actions.remove(task.id);
}

/** `/todo:edit <id> <text>` */
export async function edit(args: string) {
	const [number, text] = split(args);
	const task = await find(number, '/todo:edit <id> <text>');
	if (!text) throw new Error('Give the new text: /todo:edit <id> <text>');
	checkLength(text);
	await actions.update(task.id, { text });
	return `Changed to: ${text}`;
}

/** `/todo:due <id> <when>` */
export async function due(args: string) {
	const usage = '/todo:due <id> <today|tomorrow|YYYY-MM-DD|none>';
	const [number, when] = split(args);
	const task = await find(number, usage);
	const day = parseDue(when);
	if (day === undefined) {
		throw new Error(`Give a day, as today, tomorrow, 2026-01-31 or none: ${usage}`);
	}
	await actions.update(task.id, { due: day ?? undefined });
	return day ? `Due ${day}: ${task.text}` : `No due date: ${task.text}`;
}

/** `/todo:clear`: the action offers the undo. */
export async function clear(args: string) {
	if (args.trim()) throw new Error('/todo:clear takes no arguments');
	if ((await actions.clearFinished()) === 0) return 'No finished tasks';
}

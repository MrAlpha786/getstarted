import * as actions from './actions';
import { isTodo, MOST_ITEM, MOST_TITLE, TODO, type Note } from './list';
import { getNotes } from './store';

/*
 * The `/productivity:` commands only read what was typed and say what happened. What they do to
 * the notes is in actions.ts, which the app's own buttons use as well. A message that an action
 * has already shown, such as the one that offers to undo a delete, is not returned a second time.
 *
 * Most are for the checklist called To-do, which `todo` starts if there is none. Its items are
 * numbered from 1, as they are in the app.
 */

const todoList = async (): Promise<Note | undefined> => (await getNotes()).find(isTodo);

/** The item a number names. */
async function find(number: string, usage: string) {
	if (!/^\d+$/.test(number)) throw new Error(`Give the number of a task: ${usage}`);
	const list = await todoList();
	const item = list?.items[Number(number) - 1];
	if (!list || !item) throw new Error(`There is no task ${Number(number)}`);
	return { list, item };
}

const length = (text: string, most: number, what: string) => {
	if (text.length > most) throw new Error(`${what} is at most ${most} characters`);
};

/** `/productivity:todo <text>` */
export async function add(args: string) {
	const text = args.trim();
	if (!text) throw new Error('Say what to do: /productivity:todo <text>');
	length(text, MOST_ITEM, 'A task');
	await actions.addTodo(text);
	return `Added: ${text}`;
}

/** `/productivity:note <title>`: a note to write in later, in the app. */
export async function note(args: string) {
	const title = args.trim();
	if (!title) throw new Error('Give the note a title: /productivity:note <title>');
	length(title, MOST_TITLE, 'A title');
	await actions.create('text', title);
	return `Added note: ${title}`;
}

/** `/productivity:check <id>` */
export async function check(args: string) {
	const { list, item } = await find(args.trim(), '/productivity:check <id>');
	if (item.done) return `Already finished: ${item.text}`;
	await actions.changeItems(list.id, (items) =>
		items.map((other) => (other.id === item.id ? { ...other, done: true } : other))
	);
	return `Finished: ${item.text}`;
}

/** `/productivity:uncheck <id>` */
export async function uncheck(args: string) {
	const { list, item } = await find(args.trim(), '/productivity:uncheck <id>');
	if (!item.done) return `Not finished yet: ${item.text}`;
	await actions.changeItems(list.id, (items) =>
		items.map((other) => (other.id === item.id ? { ...other, done: false } : other))
	);
	return `Reopened: ${item.text}`;
}

/** `/productivity:del <id>`: the action offers the undo. */
export async function del(args: string) {
	const { list, item } = await find(args.trim(), '/productivity:del <id>');
	await actions.removeItems(
		list.id,
		(other) => other.id === item.id,
		([gone]) => `Deleted ${gone!.text}`
	);
}

/** `/productivity:clear`: the action offers the undo. */
export async function clear(args: string) {
	if (args.trim()) throw new Error('/productivity:clear takes no arguments');
	const list = await todoList();
	if (!list || (await actions.clearTicked(list.id)) === 0) return `No finished tasks in ${TODO}`;
}

import { defineConfig, text } from '@/core/widget-config';
import { z } from '@/core/zod';

/** The settings are synced, so they stay small. */
export const MOST_MESSAGES = 20;
export const LONGEST_MESSAGE = 80;

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

const message = z.object({
	/** `{name}` stands for the name. */
	text: z.string().min(1).max(LONGEST_MESSAGE),
	/** Days of the week, 0 for Sunday. None means every day. */
	days: z.array(z.number().int().min(0).max(6)).catch([]),
	/** From and until, such as `22:00` to `05:00`. Without both, all day. */
	from: time.optional().catch(undefined),
	to: time.optional().catch(undefined)
});

const schema = z.object({
	name: z.string().min(1, 'Username is required'),
	/** "Good morning" and the like, in place of "Hi,". */
	byTime: z.boolean().catch(true),
	/** "Happy Friday" and "Happy weekend". */
	byDay: z.boolean().catch(true),
	messages: z.array(message).max(MOST_MESSAGES).catch([])
});

export default defineConfig({
	id: 'greeting',
	schema,
	defaults: schema.parse({ name: 'Faizan' }),
	read: (stored) => {
		// One unreadable message must not lose the others.
		const messages = (Array.isArray(stored.messages) ? (stored.messages as unknown[]) : [])
			.flatMap((item) => {
				const read = message.safeParse(item);
				return read.success ? [read.data] : [];
			})
			.slice(0, MOST_MESSAGES);
		return { config: schema.parse({ ...stored, name: text(stored.name) || 'User', messages }) };
	},
	legacy: (settings) => ({ name: settings.userName })
});

export type Greeting = z.infer<typeof schema>;
export type Message = z.infer<typeof message>;

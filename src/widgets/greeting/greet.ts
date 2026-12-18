import type { Greeting, Message } from './config';

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const timed = (m: Message) => !!m.from && !!m.to && m.from !== m.to;

/** Whether the message is meant for this moment. A span past midnight belongs to the day it began. */
export function isDue(m: Message, now: Date) {
	let day = now.getDay();
	if (timed(m)) {
		const at = now.getHours() * 60 + now.getMinutes();
		const from = minutes(m.from!);
		const to = minutes(m.to!);
		const overnight = from > to;
		if (overnight ? at < from && at >= to : at < from || at >= to) return false;
		if (overnight && at < to) day = (day + 6) % 7;
	}
	return m.days.length === 0 || m.days.includes(day);
}

function byTime(hour: number) {
	if (hour >= 5 && hour < 12) return 'Good morning,';
	if (hour >= 12 && hour < 17) return 'Good afternoon,';
	if (hour >= 17 && hour < 22) return 'Good evening,';
	return 'Good night,';
}

function byDay(day: number) {
	if (day === 5) return 'Happy Friday,';
	if (day === 0 || day === 6) return 'Happy weekend,';
}

/**
 * What to say now. One's own messages come first, the most particular of them (a time counts for
 * more than days), and equally particular ones take turns, a day each.
 */
export function greeting(config: Greeting, now: Date) {
	const rank = (m: Message) => (timed(m) ? 2 : 0) + (m.days.length > 0 ? 1 : 0);
	const due = config.messages.filter((m) => isDue(m, now));
	const best = Math.max(-1, ...due.map(rank));
	const first = due.filter((m) => rank(m) === best);
	const dayNumber = Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
	const own = first[dayNumber % first.length];
	if (own) return own.text;
	const words =
		(config.byDay && byDay(now.getDay())) || (config.byTime ? byTime(now.getHours()) : 'Hi,');
	return `${words} {name}`;
}

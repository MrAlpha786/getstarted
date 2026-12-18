import type { Clock } from './config';

const two = (n: number) => String(n).padStart(2, '0');

export function uses12Hours(hours: Clock['hours']) {
	if (hours !== 'auto') return hours === '12';
	return !!new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12;
}

export function parts(time: Date, hours: Clock['hours']) {
	const twelve = uses12Hours(hours);
	const h = time.getHours();
	return {
		hour: twelve ? String(h % 12 || 12) : two(h),
		minute: two(time.getMinutes()),
		second: two(time.getSeconds()),
		period: twelve ? (h < 12 ? 'AM' : 'PM') : ''
	};
}

export const dateText = (time: Date) =>
	time.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

const numbers = [
	'twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
	'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen',
	'nineteen', 'twenty'
]; // prettier-ignore

const spoken = (n: number) => numbers[n] ?? `twenty-${numbers[n - 20]}`;

/** The time as it is said in English, to the minute. */
export function inWords(time: Date) {
	const minute = time.getMinutes();
	const hour = spoken((time.getHours() + (minute > 30 ? 1 : 0)) % 12);
	if (minute === 0) return `${hour} o’clock`;
	const gap = minute > 30 ? 60 - minute : minute;
	const amount =
		gap === 15 ? 'quarter' : gap === 30 ? 'half' : `${spoken(gap)} minute${gap === 1 ? '' : 's'}`;
	return `${amount} ${minute > 30 ? 'to' : 'past'} ${hour}`;
}

/** Calls back now, and then as each second or minute begins. Rests while the tab is hidden. */
export function tick(everySecond: boolean, callback: (time: Date) => void) {
	const step = everySecond ? 1000 : 60_000;
	let timer: ReturnType<typeof setTimeout>;
	const run = () => {
		clearTimeout(timer);
		if (document.hidden) return;
		callback(new Date());
		timer = setTimeout(run, step - (Date.now() % step));
	};
	run();
	document.addEventListener('visibilitychange', run);
	return () => {
		clearTimeout(timer);
		document.removeEventListener('visibilitychange', run);
	};
}

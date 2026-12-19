import type { Clock } from './config';
import { localZone } from './zones';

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

/** The time in another zone, in the hours the clock is set to: `22:08` or `10:08 PM`. */
export function zoneTime(time: Date, zone: string, hours: Clock['hours']) {
	return new Intl.DateTimeFormat(undefined, {
		hour: hours === '24' ? '2-digit' : 'numeric',
		minute: '2-digit',
		...(hours !== 'auto' && { hourCycle: hours === '24' ? 'h23' : 'h12' }),
		timeZone: zone
	}).format(time);
}

const dayIn = (time: Date, zone: string) => {
	const [year, month, day] = new Intl.DateTimeFormat('en-CA', { timeZone: zone })
		.format(time)
		.split('-')
		.map(Number);
	return Date.UTC(year!, month! - 1, day!) / 86_400_000;
};

/** How many days ahead (or, below zero, behind) the date is in that zone, compared with here. */
export const daysAhead = (time: Date, zone: string) => dayIn(time, zone) - dayIn(time, localZone());

export function dayWord(days: number) {
	return days === 0 ? '' : days === 1 ? 'Tomorrow' : days === -1 ? 'Yesterday' : '';
}

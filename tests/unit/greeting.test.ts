import { describe, expect, it } from 'vitest';
import config from '@/widgets/greeting/config';
import { greeting, isDue } from '@/widgets/greeting/greet';

// 5 January 2026 is a Monday.
const at = (day: number, hour: number, minute = 0) => new Date(2026, 0, day, hour, minute);
const plain = config.defaults;
const say = (text: string, days: number[] = [], from?: string, to?: string) => ({
	text,
	days,
	from,
	to
});

describe('greeting', () => {
	it('follows the time of day, and the day', () => {
		expect(greeting(plain, at(5, 8))).toBe('Good morning, {name}');
		expect(greeting(plain, at(5, 13))).toBe('Good afternoon, {name}');
		expect(greeting(plain, at(5, 18))).toBe('Good evening, {name}');
		expect(greeting(plain, at(5, 2))).toBe('Good night, {name}');
		expect(greeting(plain, at(9, 8))).toBe('Happy Friday, {name}');
		expect(greeting(plain, at(10, 8))).toBe('Happy weekend, {name}');
		expect(greeting({ ...plain, byDay: false, byTime: false }, at(9, 8))).toBe('Hi, {name}');
	});

	it('puts one’s own messages first, the most particular one winning', () => {
		const messages = [say('always'), say('mondays', [1]), say('lunch', [], '12:00', '14:00')];
		expect(greeting({ ...plain, messages }, at(6, 8))).toBe('always');
		expect(greeting({ ...plain, messages }, at(5, 8))).toBe('mondays');
		expect(greeting({ ...plain, messages }, at(5, 12, 30))).toBe('lunch');
	});

	it('gives equally particular messages a day each', () => {
		const messages = [say('one'), say('two')];
		const seen = [6, 7].map((day) => greeting({ ...plain, messages }, at(day, 8)));
		expect(seen.sort()).toEqual(['one', 'two']);
	});

	it('counts a night that runs past midnight as the day it began', () => {
		const late = say('friday night', [5], '22:00', '03:00');
		expect(isDue(late, at(9, 23))).toBe(true);
		expect(isDue(late, at(10, 2))).toBe(true);
		expect(isDue(late, at(10, 4))).toBe(false);
		expect(isDue(late, at(9, 2))).toBe(false);
	});

	it('keeps the good messages beside a bad one, and reads older settings', () => {
		const stored = { name: 'Ada', messages: [say('hello'), { text: '' }, 5] };
		expect(config.read!(stored).config).toMatchObject({
			name: 'Ada',
			byTime: true,
			messages: [{ text: 'hello', days: [] }]
		});
	});
});

import { describe, expect, it, vi } from 'vitest';
import { tick } from '@/core/tick';
import config from '@/widgets/clock/config';
import { inWords, parts } from '@/widgets/clock/time';

const at = (h: number, m: number) => new Date(2026, 0, 5, h, m, 0);

describe('clock', () => {
	it('writes the hour as asked', () => {
		expect(parts(at(0, 5), '12')).toMatchObject({ hour: '12', minute: '05', period: 'AM' });
		expect(parts(at(15, 5), '12')).toMatchObject({ hour: '3', period: 'PM' });
		expect(parts(at(5, 5), '24')).toMatchObject({ hour: '05', period: '' });
	});

	it('says the time in words', () => {
		expect(inWords(at(10, 0))).toBe('ten o’clock');
		expect(inWords(at(10, 1))).toBe('one minute past ten');
		expect(inWords(at(10, 15))).toBe('quarter past ten');
		expect(inWords(at(22, 30))).toBe('half past ten');
		expect(inWords(at(11, 45))).toBe('quarter to twelve');
		expect(inWords(at(23, 38))).toBe('twenty-two minutes to twelve');
	});

	it('ticks on the minute, until stopped', () => {
		vi.useFakeTimers({ now: new Date(2026, 0, 5, 10, 8, 30) });
		const seen: number[] = [];
		const stop = tick(false, (time) => seen.push(time.getMinutes()));
		vi.advanceTimersByTime(90_000);
		stop();
		vi.advanceTimersByTime(600_000);
		expect(seen).toEqual([8, 9, 10]);
		vi.useRealTimers();
	});

	it('keeps the good settings beside a bad one', () => {
		const stored = { face: 'sundial', font: 'mono', seconds: true };
		expect(config.read!(stored).config).toMatchObject({
			face: 'digital',
			font: 'mono',
			seconds: true
		});
	});
});

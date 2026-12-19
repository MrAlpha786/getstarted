import { describe, expect, it, vi } from 'vitest';
import { tick } from '@/core/tick';
import config from '@/widgets/clock/config';
import { dayWord, daysAhead, inWords, parts, zoneTime } from '@/widgets/clock/time';
import {
	allZones,
	cityOf,
	findZones,
	isZone,
	localZone,
	MOST_ON_PAGE,
	MOST_ZONES,
	regionOf,
	validZones
} from '@/widgets/clock/zones';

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

describe('world clocks', () => {
	const utc = new Date(Date.UTC(2026, 0, 5, 22, 8));

	it('knows a real time zone from anything else', () => {
		expect(isZone('Asia/Tokyo')).toBe(true);
		expect(isZone('UTC')).toBe(true);
		for (const bad of ['Mars/Olympus', '', 'tokyo time', 5, null, undefined]) {
			expect(isZone(bad)).toBe(false);
		}
	});

	it('keeps each real zone once, and no more than can be kept', () => {
		expect(validZones(['Asia/Tokyo', 'nope', 'Asia/Tokyo', 'Europe/Paris', 7])).toEqual([
			'Asia/Tokyo',
			'Europe/Paris'
		]);
		expect(validZones('Asia/Tokyo')).toEqual([]);
		const many = allZones().slice(0, MOST_ZONES + 5);
		expect(validZones(many)).toHaveLength(MOST_ZONES);
		expect(MOST_ON_PAGE).toBe(3);
	});

	it('names a place from its zone', () => {
		expect(cityOf('America/New_York')).toBe('New York');
		expect(cityOf('UTC')).toBe('UTC');
		expect(regionOf('America/Argentina/Buenos_Aires')).toBe('America / Argentina');
		expect(regionOf('UTC')).toBe('');
		expect(localZone()).toEqual(expect.any(String));
	});

	it('finds zones by part of a city, those starting with it first', () => {
		const zones = ['Asia/Tokyo', 'America/Toronto', 'Europe/Stockholm', 'Asia/Kolkata'];
		expect(findZones('tok', zones)).toEqual(['Asia/Tokyo']);
		expect(findZones('TO', zones)).toEqual(['America/Toronto', 'Asia/Tokyo', 'Europe/Stockholm']);
		expect(findZones('new york', ['America/New_York'])).toEqual(['America/New_York']);
		expect(findZones('  ', zones)).toEqual([]);
		expect(findZones('zzz', zones)).toEqual([]);
		expect(findZones('a', allZones(), 3)).toHaveLength(3);
		expect(allZones()).toContain('UTC');
	});

	it('writes the time in a zone, in the hours asked for', () => {
		expect(zoneTime(utc, 'UTC', '24')).toBe('22:08');
		expect(zoneTime(utc, 'UTC', '12')).toMatch(/10:08\s?PM/);
		expect(zoneTime(utc, 'Asia/Kolkata', '24')).toBe('03:38');
	});

	it('says whether it is another day there', () => {
		const here = localZone();
		expect(daysAhead(utc, here)).toBe(0);
		expect(daysAhead(utc, 'Pacific/Kiritimati')).toBeGreaterThanOrEqual(-1);
		expect(dayWord(0)).toBe('');
		expect(dayWord(1)).toBe('Tomorrow');
		expect(dayWord(-1)).toBe('Yesterday');
		expect(dayWord(2)).toBe('');
	});

	it('loads settings from before world clocks, and drops zones that are not real', () => {
		expect(config.read!({ face: 'digital' }).config).toMatchObject({ shown: 1, zones: [] });
		expect(config.read!({ shown: 3, zones: ['Asia/Tokyo', 'Nope/Nowhere'] }).config).toMatchObject({
			shown: 3,
			zones: ['Asia/Tokyo']
		});
		// A count beyond three, or not a number, falls back by itself.
		expect(config.read!({ shown: 9 }).config).toMatchObject({ shown: 1 });
		expect(config.read!({ shown: 'two', zones: 'x' }).config).toMatchObject({
			shown: 1,
			zones: []
		});
	});
});

import { describe, expect, it } from 'vitest';
import { skyFor } from '../src/sky.js';

const noon = 1_790_000_000;
const base = { isDay: true, now: noon, sunrise: noon - 6 * 3600, sunset: noon + 6 * 3600 };

describe('skyFor', () => {
  it('reads precipitation first', () => {
    expect(skyFor({ ...base, weatherCode: 95 })).toBe('storm');
    expect(skyFor({ ...base, weatherCode: 73 })).toBe('snow');
    expect(skyFor({ ...base, weatherCode: 86 })).toBe('snow');
    expect(skyFor({ ...base, weatherCode: 61 })).toBe('rain');
    expect(skyFor({ ...base, weatherCode: 53 })).toBe('rain');
    expect(skyFor({ ...base, weatherCode: 81 })).toBe('rain');
    expect(skyFor({ ...base, weatherCode: 45 })).toBe('fog');
  });

  it('calls strong gusts windy when it is otherwise dry', () => {
    expect(skyFor({ ...base, weatherCode: 1, gustMph: 35 })).toBe('windy');
    expect(skyFor({ ...base, weatherCode: 63, gustMph: 35 })).toBe('rain');
  });

  it('knows golden hour, night and cloud cover', () => {
    expect(skyFor({ ...base, weatherCode: 0, now: base.sunset - 20 * 60 })).toBe('golden-hour');
    expect(skyFor({ ...base, weatherCode: 0, isDay: false, now: base.sunset + 3 * 3600 })).toBe('clear-night');
    expect(skyFor({ ...base, weatherCode: 3 })).toBe('overcast');
    expect(skyFor({ ...base, weatherCode: 2 })).toBe('partly-cloudy');
    expect(skyFor({ ...base, weatherCode: 0 })).toBe('clear-day');
  });
});

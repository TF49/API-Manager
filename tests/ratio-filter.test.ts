import { describe, it, expect } from 'vitest';
import { filterByRatioMax, parseRatioMax, withinRatioMax } from '@/lib/ratio-filter';

describe('parseRatioMax', () => {
  it('空、非数字、负数视为不筛选', () => {
    expect(parseRatioMax(null)).toBeNull();
    expect(parseRatioMax(undefined)).toBeNull();
    expect(parseRatioMax('')).toBeNull();
    expect(parseRatioMax('  ')).toBeNull();
    expect(parseRatioMax('abc')).toBeNull();
    expect(parseRatioMax('-1')).toBeNull();
  });

  it('解析合法数值', () => {
    expect(parseRatioMax('0.1')).toBe(0.1);
    expect(parseRatioMax(' .5 ')).toBe(0.5);
    expect(parseRatioMax('0')).toBe(0);
  });
});

describe('withinRatioMax', () => {
  it('不筛选时全部通过，包括倍率为空', () => {
    expect(withinRatioMax(5, null)).toBe(true);
    expect(withinRatioMax(null, null)).toBe(true);
  });

  it('0.1 本身包含，高于 0.1 排除', () => {
    expect(withinRatioMax(0.1, 0.1)).toBe(true);
    expect(withinRatioMax(0.05, 0.1)).toBe(true);
    expect(withinRatioMax(0.11, 0.1)).toBe(false);
    expect(withinRatioMax(1, 0.1)).toBe(false);
  });

  it('浮点误差不会把等于上限的值误判为超标', () => {
    expect(withinRatioMax(0.1 + 0.2, 0.3)).toBe(true);
  });

  it('开启筛选后倍率为空的不显示', () => {
    expect(withinRatioMax(null, 0.1)).toBe(false);
    expect(withinRatioMax(undefined, 0.1)).toBe(false);
  });
});

describe('filterByRatioMax', () => {
  const rows = [{ ratio: 0.05 }, { ratio: 0.1 }, { ratio: 0.2 }, { ratio: null }];

  it('保留不高于上限的行', () => {
    expect(filterByRatioMax(rows, 0.1)).toEqual([{ ratio: 0.05 }, { ratio: 0.1 }]);
  });

  it('上限为 null 时原样返回', () => {
    expect(filterByRatioMax(rows, null)).toBe(rows);
  });
});

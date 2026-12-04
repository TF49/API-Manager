/** 倍率上限筛选（价格对比页用）。纯函数，方便单独测试。 */

// 浮点误差容忍：0.1 与 0.1 + 1e-12 视为相等
const EPS = 1e-9;

/** 解析 URL / 输入框里的倍率上限；空、非数字、负数都当作没有筛选 */
export function parseRatioMax(v: string | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const s = v.trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** 倍率是否不高于上限；上限为 null 表示不筛选，倍率为空时无法判断，视为不符合 */
export function withinRatioMax(ratio: number | null | undefined, max: number | null): boolean {
  if (max === null) return true;
  if (ratio === null || ratio === undefined) return false;
  const n = Number(ratio);
  return Number.isFinite(n) && n <= max + EPS;
}

export function filterByRatioMax<T extends { ratio: number | null }>(rows: T[], max: number | null): T[] {
  return max === null ? rows : rows.filter((r) => withinRatioMax(r.ratio, max));
}

/** 价格对比页导出 Excel：把筛选后的行转成表格数据（纯函数，不依赖浏览器） */

export interface ExportRow {
  site_name: string;
  base_url: string;
  group_name: string;
  ratio: number | null;
  prev_ratio: number | null;
  ratio_changed_at: string | null;
  description: string | null;
  fetched_at: string;
  last_fetch_ok: number | null;
  /** 分组视图 */
  models?: string[];
  /** 模型视图 */
  model_name?: string;
  billing?: 'token' | 'request';
  price_input?: number | null;
  price_output?: number | null;
  price_request?: number | null;
}

export type Cell = string | number | null;

export interface ExportColumn {
  header: string;
  width: number;
  numFmt?: string;
}

export interface ExportTable {
  columns: ExportColumn[];
  rows: Cell[][];
}

const RATIO_FMT = '0.####';
const PRICE_FMT = '0.######';

function num(v: number | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** 本地时间，格式 YYYY-MM-DD HH:mm；解析不了就原样返回 */
export function formatTime(v: string | null | undefined): string {
  if (!v) return '';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function noteOf(r: ExportRow): string {
  return r.last_fetch_ok === 0 ? `最近一次获取失败，数据可能过期（数据时间 ${formatTime(r.fetched_at)}）` : '';
}

export function buildExportTable(rows: ExportRow[], modelView: boolean): ExportTable {
  const columns: ExportColumn[] = modelView
    ? [
        { header: '序号', width: 6 },
        { header: '站点名', width: 20 },
        { header: '站点地址', width: 32 },
        { header: '分组名', width: 22 },
        { header: '模型', width: 28 },
        { header: '计费方式', width: 10 },
        { header: '输入价 $/1M', width: 14, numFmt: PRICE_FMT },
        { header: '输出价 $/1M', width: 14, numFmt: PRICE_FMT },
        { header: '按次价 $/次', width: 14, numFmt: PRICE_FMT },
        { header: '分组倍率', width: 10, numFmt: RATIO_FMT },
        { header: '原倍率', width: 10, numFmt: RATIO_FMT },
        { header: '倍率变动时间', width: 18 },
        { header: '分组说明', width: 36 },
        { header: '数据更新时间', width: 18 },
        { header: '备注', width: 36 },
      ]
    : [
        { header: '序号', width: 6 },
        { header: '站点名', width: 20 },
        { header: '站点地址', width: 32 },
        { header: '分组名', width: 22 },
        { header: '倍率', width: 10, numFmt: RATIO_FMT },
        { header: '原倍率', width: 10, numFmt: RATIO_FMT },
        { header: '倍率变动时间', width: 18 },
        { header: '分组说明', width: 36 },
        { header: '模型列表', width: 60 },
        { header: '数据更新时间', width: 18 },
        { header: '备注', width: 36 },
      ];

  const body = rows.map((r, i): Cell[] => {
    const ratio = num(r.ratio);
    const prevRaw = num(r.prev_ratio);
    // 只有倍率真的变过才写原倍率和变动时间
    const changed = prevRaw !== null && ratio !== null && prevRaw !== ratio;
    const prev = changed ? prevRaw : null;
    const changedAt = changed ? formatTime(r.ratio_changed_at) : '';
    const head: Cell[] = [i + 1, r.site_name, r.base_url, r.group_name];

    if (modelView) {
      const byRequest = r.billing === 'request';
      return [
        ...head,
        r.model_name ?? '',
        byRequest ? '按次' : '按量',
        byRequest ? null : num(r.price_input),
        byRequest ? null : num(r.price_output),
        byRequest ? num(r.price_request) : null,
        ratio,
        prev,
        changedAt,
        r.description ?? '',
        formatTime(r.fetched_at),
        noteOf(r),
      ];
    }
    return [...head, ratio, prev, changedAt, r.description ?? '', (r.models ?? []).join(', '), formatTime(r.fetched_at), noteOf(r)];
  });

  return { columns, rows: body };
}

/** 导出文件名，例如 国模_倍率≤0.1_2026-12-04.xlsx；date 由调用方传入 */
export function buildExportFilename(opts: { categoryLabel: string; ratioMax: number | null; model?: string | null; date: string }): string {
  const parts = [opts.categoryLabel];
  if (opts.model) parts.push(opts.model.replace(/[^\p{L}\p{N}._-]+/gu, '_'));
  if (opts.ratioMax !== null) parts.push(`倍率≤${opts.ratioMax}`);
  parts.push(opts.date);
  return `${parts.join('_')}.xlsx`;
}

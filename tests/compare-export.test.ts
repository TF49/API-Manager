import { describe, it, expect } from 'vitest';
import { buildExportFilename, buildExportTable, formatTime, type ExportRow } from '@/lib/compare-export';

const base: ExportRow = {
  site_name: '站点A',
  base_url: 'https://a.example.com',
  group_name: 'deepseek 特价',
  ratio: 0.08,
  prev_ratio: 0.1,
  ratio_changed_at: '2026-12-03T08:00:00',
  description: '国模低价',
  fetched_at: '2026-12-04T09:30:00',
  last_fetch_ok: 1,
  models: ['deepseek-chat', 'qwen-plus'],
};

describe('buildExportTable 分组视图', () => {
  it('列数与每行单元格数一致', () => {
    const t = buildExportTable([base], false);
    expect(t.columns.map((c) => c.header)).toEqual([
      '序号', '站点名', '站点地址', '分组名', '倍率', '原倍率', '倍率变动时间', '分组说明', '模型列表', '数据更新时间', '备注',
    ]);
    expect(t.rows[0]).toHaveLength(t.columns.length);
  });

  it('倍率和原倍率写成数字，模型列表合并成一格', () => {
    const [row] = buildExportTable([base], false).rows;
    expect(row[0]).toBe(1);
    expect(row[4]).toBe(0.08);
    expect(row[5]).toBe(0.1);
    expect(row[8]).toBe('deepseek-chat, qwen-plus');
    expect(row[10]).toBe('');
  });

  it('倍率没变过时不写原倍率和变动时间', () => {
    const [row] = buildExportTable([{ ...base, prev_ratio: 0.08 }, ], false).rows;
    expect(row[5]).toBeNull();
    expect(row[6]).toBe('');
    const [none] = buildExportTable([{ ...base, prev_ratio: null }], false).rows;
    expect(none[5]).toBeNull();
  });

  it('最近一次获取失败的站点在备注里标明数据可能过期', () => {
    const [row] = buildExportTable([{ ...base, last_fetch_ok: 0 }], false).rows;
    expect(String(row[10])).toContain('数据可能过期');
  });

  it('倍率为空、没有说明和模型时不报错', () => {
    const [row] = buildExportTable([{ ...base, ratio: null, prev_ratio: null, description: null, models: undefined }], false).rows;
    expect(row[4]).toBeNull();
    expect(row[7]).toBe('');
    expect(row[8]).toBe('');
  });
});

describe('buildExportTable 模型视图', () => {
  it('按量计费写输入价和输出价，按次价留空', () => {
    const r: ExportRow = { ...base, model_name: 'deepseek-chat', billing: 'token', price_input: 0.02, price_output: 0.08, price_request: null };
    const t = buildExportTable([r], true);
    const [row] = t.rows;
    expect(row).toHaveLength(t.columns.length);
    expect(row[4]).toBe('deepseek-chat');
    expect(row[5]).toBe('按量');
    expect(row.slice(6, 9)).toEqual([0.02, 0.08, null]);
  });

  it('按次计费只写按次价', () => {
    const r: ExportRow = { ...base, model_name: 'kling-v1', billing: 'request', price_input: 1, price_output: 2, price_request: 0.003 };
    const [row] = buildExportTable([r], true).rows;
    expect(row[5]).toBe('按次');
    expect(row.slice(6, 9)).toEqual([null, null, 0.003]);
  });
});

describe('formatTime', () => {
  it('空值返回空串，合法时间按本地时间格式化', () => {
    expect(formatTime(null)).toBe('');
    expect(formatTime('2026-12-04T09:30:00')).toBe('2026-12-04 09:30');
  });
});

describe('buildExportFilename', () => {
  it('带类别、倍率上限和日期', () => {
    expect(buildExportFilename({ categoryLabel: '国模', ratioMax: 0.1, date: '2026-12-04' })).toBe('国模_倍率≤0.1_2026-12-04.xlsx');
  });

  it('没有倍率上限时省略，模型名里的非法字符被替换', () => {
    expect(buildExportFilename({ categoryLabel: 'GPT', ratioMax: null, model: 'openai/gpt-4o', date: '2026-12-04' })).toBe('GPT_openai_gpt-4o_2026-12-04.xlsx');
  });
});

import { describe, it, expect } from 'vitest';
import {
  serializeSortRules,
  parseSortRules,
  serializeFilters,
  parseFilters,
} from './useTableUrlState';
import type { SortRule, ColumnFilter } from '../types/analytics.types';

// ── Sort rules round-trip ─────────────────────────────────────────────────────

describe('serializeSortRules / parseSortRules', () => {
  it('serializes and parses a single rule', () => {
    const rules: SortRule[] = [{ columnId: 'name', direction: 'asc', priority: 1 }];
    const serialized = serializeSortRules(rules);
    expect(serialized).toBe('name:asc:1');
    const parsed = parseSortRules(serialized);
    expect(parsed).toEqual(rules);
  });

  it('round-trips multiple rules preserving priority order', () => {
    const rules: SortRule[] = [
      { columnId: 'name', direction: 'asc', priority: 1 },
      { columnId: 'region', direction: 'desc', priority: 2 },
    ];
    const serialized = serializeSortRules(rules);
    expect(serialized).toBe('name:asc:1,region:desc:2');
    const parsed = parseSortRules(serialized);
    expect(parsed).toEqual(rules);
  });

  it('returns [] for an empty string', () => {
    expect(parseSortRules('')).toEqual([]);
  });

  it('returns [] for a serialized empty array', () => {
    expect(parseSortRules(serializeSortRules([]))).toEqual([]);
  });

  it('ignores malformed segments gracefully', () => {
    const result = parseSortRules('name:asc:1,GARBAGE,region:desc:2');
    expect(result).toHaveLength(2);
  });

  it('ignores segments with invalid direction', () => {
    const result = parseSortRules('name:up:1');
    expect(result).toHaveLength(0);
  });

  it('ignores segments with non-numeric priority', () => {
    const result = parseSortRules('name:asc:foo');
    expect(result).toHaveLength(0);
  });

  it('serializes rules sorted by priority regardless of input order', () => {
    const rules: SortRule[] = [
      { columnId: 'region', direction: 'desc', priority: 2 },
      { columnId: 'name', direction: 'asc', priority: 1 },
    ];
    expect(serializeSortRules(rules)).toBe('name:asc:1,region:desc:2');
  });
});

// ── Column filters round-trip ─────────────────────────────────────────────────

describe('serializeFilters / parseFilters', () => {
  it('serializes and parses a single filter', () => {
    const filters: ColumnFilter[] = [{ columnId: 'status', value: 'active' }];
    const serialized = serializeFilters(filters);
    expect(serialized).toBe('status:active');
    const parsed = parseFilters(serialized);
    expect(parsed).toEqual(filters);
  });

  it('round-trips multiple filters', () => {
    const filters: ColumnFilter[] = [
      { columnId: 'status', value: 'active' },
      { columnId: 'region', value: 'us-east' },
    ];
    const serialized = serializeFilters(filters);
    expect(serialized).toBe('status:active|region:us-east');
    expect(parseFilters(serialized)).toEqual(filters);
  });

  it('url-encodes special characters in values', () => {
    const filters: ColumnFilter[] = [{ columnId: 'name', value: 'foo bar & baz' }];
    const serialized = serializeFilters(filters);
    expect(serialized).toBe('name:foo%20bar%20%26%20baz');
    const parsed = parseFilters(serialized);
    expect(parsed).toEqual(filters);
  });

  it('excludes empty-value filters from serialization', () => {
    const filters: ColumnFilter[] = [
      { columnId: 'status', value: '' },
      { columnId: 'region', value: 'eu-central' },
    ];
    expect(serializeFilters(filters)).toBe('region:eu-central');
  });

  it('returns [] for an empty string', () => {
    expect(parseFilters('')).toEqual([]);
  });

  it('returns [] for serialized empty filters', () => {
    expect(parseFilters(serializeFilters([]))).toEqual([]);
  });

  it('ignores malformed filter segments', () => {
    const result = parseFilters('status:active|GARBAGE|region:eu-central');
    expect(result).toHaveLength(2);
  });
});

// ── Page-reload simulation ────────────────────────────────────────────────────

describe('page-reload simulation', () => {
  it('sort state survives a simulated page reload (serialize → URL → parse)', () => {
    const original: SortRule[] = [
      { columnId: 'revenue', direction: 'desc', priority: 1 },
      { columnId: 'name', direction: 'asc', priority: 2 },
    ];
    // Simulate: write to URL param
    const urlParam = serializeSortRules(original);
    // Simulate: page reloads, reads from URL param
    const restored = parseSortRules(urlParam);
    expect(restored).toEqual(original);
  });

  it('filter state survives a simulated page reload', () => {
    const original: ColumnFilter[] = [
      { columnId: 'status', value: 'pending' },
      { columnId: 'owner', value: 'Alice Smith' },
    ];
    const urlParam = serializeFilters(original);
    const restored = parseFilters(urlParam);
    expect(restored).toEqual(original);
  });
});

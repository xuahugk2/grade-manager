import { describe, expect, test } from 'vitest';
import { formatNum, parseScore, rankOf, subjectScore } from '../src/core/grades';
import { subject } from './helpers';

describe('grades', () => {
  test('weighted score rounds half up to one decimal', () => {
    expect(subjectScore(subject({ midterm: 8, final: 8.5 }), 40)).toBe(8.3);
    expect(subjectScore(subject({ midterm: 8.5, final: 8.45 }), 40)).toBe(8.5);
    expect(subjectScore(subject({ midterm: 7, final: 7.75 }), 40)).toBe(7.5);
  });
  test('needs both scores unless final only', () => {
    expect(subjectScore(subject({ midterm: 8 }), 40)).toBeNull();
    expect(subjectScore(subject({ final: 7.25, finalOnly: true }), 40)).toBe(7.3);
  });
  test('ranks by gpa', () => {
    expect([9, 8, 7, 5, 4, 3.99].map(rankOf)).toEqual(['excellent', 'veryGood', 'good', 'average', 'weak', 'poor']);
  });
  test('parses scores and rejects half-typed ones', () => {
    expect(parseScore(' 8,5 ')).toBe(8.5);
    expect(parseScore('')).toBeNull();
    for (const bad of ['8,', '10,5', '-1', 'abc', '8,555']) expect(parseScore(bad)).toBe('invalid');
  });
  test('formats with a comma', () => {
    expect(formatNum(7.6, 2)).toBe('7,60');
    expect(formatNum(null, 2)).toBe('—');
  });
});

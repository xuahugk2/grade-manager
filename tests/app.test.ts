// @vitest-environment jsdom
import { expect, test } from 'vitest';
import type { Store } from '../src/data/store';
import { mountApp } from '../src/ui/app';
import { start } from './ui';

test('routes by hash and marks the current tab', () => {
  const { root } = start('#/settings');
  expect(root.querySelector('h1')!.textContent).toBe('Cài đặt');
  expect(root.querySelector('[aria-current="page"]')!.textContent).toBe('Cài đặt');
});
test('unknown hash falls back to the overview', () => {
  expect(start('#/nope').text()).toContain('GPA tích lũy');
});
test('a denied account sees why and can sign out', () => {
  const root = document.createElement('div');
  const denied = { watch: (_: unknown, onDenied: () => void) => { onDenied(); return () => {}; } } as unknown as Store;
  mountApp(root, denied, { signOut: () => {} });
  expect(root.textContent).toContain('Tài khoản này không có quyền');
  expect(root.querySelector('button')!.textContent).toBe('Đăng xuất');
});

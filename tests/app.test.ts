// @vitest-environment jsdom
import { expect, test } from 'vitest';
import type { State, Store } from '../src/data/store';
import { DEFAULT_SETTINGS } from '../src/core/types';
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

const controlled = () => {
  let push!: (s: State) => void;
  const store = { watch: (onState: (s: State) => void) => { push = onState; return () => {}; } } as unknown as Store;
  const root = document.body.appendChild(document.createElement('div'));
  location.hash = '#/subjects/new';
  mountApp(root, store, { signOut: () => {} });
  const send = (pending: boolean, failures: number) =>
    push({ subjects: [], settings: DEFAULT_SETTINGS, sync: { pending, failures } });
  return { root, send, banner: () => root.querySelector<HTMLElement>('.sync') };
};

test('unsynced changes and save errors are shown, even while a form is open', () => {
  const { root, send, banner } = controlled();
  send(false, 0);
  expect(banner()!.hidden).toBe(true);
  root.querySelector<HTMLInputElement>('[name="name"]')!.value = 'typed';
  send(true, 0);
  expect(banner()!.textContent).toContain('Chưa đồng bộ');
  send(false, 1);
  expect(banner()!.textContent).toContain('Có lỗi khi lưu hoặc đồng bộ');
  expect(root.querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('typed');
});
test('a dismissed error stays hidden until another one happens', () => {
  const { send, banner } = controlled();
  send(false, 1);
  banner()!.querySelector('button')!.click();
  expect(banner()!.hidden).toBe(true);
  send(false, 1);
  expect(banner()!.hidden).toBe(true);
  send(false, 2);
  expect(banner()!.hidden).toBe(false);
});

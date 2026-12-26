import type { State, Store } from '../data/store';

export type Context = { store: Store; state: State; go(hash: string): void; signOut(): void };
export type Screen = (ctx: Context) => HTMLElement;

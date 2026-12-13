export const LOOKS = ['base'] as const;

export type LookId = (typeof LOOKS)[number];

export const DEFAULT_LOOK: LookId = 'base';

import type { LookId } from '#lib/types/look.js';

/** The look a device starts from, and the one whose views fill any a look leaves out. */
export const DEFAULT_LOOK = 'essenziale' satisfies LookId;

/** Dev server only: `?look=<id>` on the first load previews a look until the next reload. */
export const LOOK_PREVIEW_PARAM = 'look';

/** What a device keeps about looks: its own pick, and whether it was already asked "Ti piace così?". */
export const LOOK_STORAGE_KEY = { pick: 'look', offered: 'look.offered' } as const;

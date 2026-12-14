/**
 * The looks Tempra can wear. A look is a folder of views under
 * `src/lib/components/looks/<id>/` plus its tokens under `[data-look='<id>']` in
 * `src/app.css`. Essenziale replaced the first look, `base`, on 2026-12-13.
 */
export const LOOKS = ['essenziale', 'gioco'] as const;

export type LookId = (typeof LOOKS)[number];

/** The look every device shows, and the one whose views fill any a look leaves out. */
export const DEFAULT_LOOK = 'essenziale' satisfies LookId;

/** Dev server only: `?look=<id>` on the first load previews a look until the next reload. */
export const LOOK_PREVIEW_PARAM = 'look';

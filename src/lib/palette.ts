/**
 * palette.ts
 *
 * Colours for the hero's floating squares. The squares themselves (position,
 * size, stroke, physics) never change; a palette only decides which colour
 * each one is drawn in. App.tsx picks one per pane — see WORK_APPS in work.ts
 * — and the hero cross-fades the squares' borders to it.
 */

export interface SquarePalette {
    /** Accent colours, each an "r,g,b" string like the squares' own `color`. */
    accents: readonly string[]
    /**
     * Share (0-1) of the white squares that take an accent as well. The
     * coloured squares always take one; this is how far into the whites the
     * tint reaches. The rest stay white.
     */
    whiteShare: number
    /**
     * Opacity ceiling for tinted squares. Omit to keep the base range
     * (SQUARE_OPACITY_MIN/MAX in the hero, 0.04-0.28). That range suits RGB
     * primaries on black but is too faint for a tint to read, so app palettes
     * raise it; each square keeps its place within the range.
     */
    opacityMax?: number
}

/** Today's look: white squares plus RGB primaries, base opacity range. */
export const DEFAULT_PALETTE: SquarePalette = {
    accents: ["255,0,0", "0,255,0", "0,0,255"],
    whiteShare: 0,
}

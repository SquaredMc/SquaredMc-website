/**
 * handoff.ts
 *
 * Pure, render-free pieces of the scroll stage. These live outside
 * ScrollHandoffSection.tsx so that file exports only components — mixing
 * component and non-component exports in one module breaks React Fast Refresh.
 * Keeping the keyframe maths here also makes it directly testable without
 * rendering anything.
 */

/** A cubic-bezier control-point tuple, e.g. [0.16, 1, 0.3, 1]. */
export type BezierEase = [number, number, number, number]

/** Scroll runway the stage needs, in vh, excluding the 100vh frame itself. */
export function stageRunway(n: number, hold: number, handoff: number): number {
    return n * hold + Math.max(0, n - 1) * handoff
}

export interface HandoffTiming {
    /** vh of scroll each pane sits still. */
    hold: number
    /** vh of scroll each handoff takes. */
    handoff: number
    /** Point within a handoff (0-1) where the outgoing pane is gone. */
    midpoint: number
    /** Point within a handoff (0-1) where the incoming pane has arrived. */
    settled: number
}

/**
 * Keyframes for pane `i` of `n`, as an (input, output) pair for useTransform.
 *
 * The timeline alternates HOLD and HANDOFF phases, measured in vh of scroll:
 *
 *   hold 0 │ handoff 0 │ hold 1 │ handoff 1 │ hold 2
 *   ├──────┼───────────┼────────┼───────────┼──────┤
 *   pane 0 │ 0 ──► 1   │ pane 1 │ 1 ──► 2   │ pane 2
 *
 * Every pane gets a real rest, including the middle ones. An earlier version
 * derived rests from the tail of each handoff window instead, which left the
 * middle panes with almost no stop — you could scroll straight past them.
 *
 * Within one handoff the outgoing pane exits over [0, midpoint] and the
 * incoming pane arrives over [midpoint, settled], so the two never overlap and
 * at most one pane is ever in motion.
 */
export function paneKeyframes(
    i: number,
    n: number,
    timing: HandoffTiming
): { input: number[]; output: string[] } {
    return spanKeyframes(i, i, n, timing)
}

/**
 * Keyframes for a layer that stays put across a run of panes: it arrives
 * exactly as pane `first` does, holds still while panes first..last hand off
 * underneath it, and leaves exactly as pane `last` does. With first === last
 * it is that one pane's keyframes. The work panes' shared progress rail uses
 * this, so it slides in with the first app and out with What's next.
 */
export function spanKeyframes(
    first: number,
    last: number,
    n: number,
    { hold, handoff, midpoint, settled }: HandoffTiming
): { input: number[]; output: string[] } {
    const total = stageRunway(n, hold, handoff)
    const unit = hold + handoff // one hold plus the handoff that follows it
    const at = (vh: number) => vh / total // vh position -> 0..1 progress

    const input: number[] = []
    const output: string[] = []
    const push = (t: number, v: string) => {
        // Drop any stop that isn't strictly increasing — useTransform requires
        // a monotonic input range, and the first pane would otherwise emit a
        // duplicate leading 0.
        if (input.length > 0 && t <= input[input.length - 1]) return
        input.push(t)
        output.push(v)
    }

    if (first > 0) {
        // Arrives during the handoff that follows the previous pane's hold.
        const start = (first - 1) * unit + hold
        input.push(0)
        output.push("100%")
        push(at(start + handoff * midpoint), "100%")
        push(at(start + handoff * settled), "0%")
    } else {
        input.push(0)
        output.push("0%")
    }

    if (last < n - 1) {
        // Rests through its own hold, then leaves during the next handoff.
        const start = last * unit + hold
        push(at(start), "0%")
        push(at(start + handoff * midpoint), "-100%")
        push(1, "-100%")
    } else {
        push(1, "0%")
    }

    return { input, output }
}

/**
 * Scroll offset, in vh from the top of the stage, where pane `i` begins its
 * hold: it has finished arriving and is sitting still. paneAnchors drops each
 * anchor here, so `#id` lands on a settled pane.
 */
export function paneRestStart(i: number, hold: number, handoff: number): number {
    return i * (hold + handoff)
}

/**
 * Which pane is on screen at `progress`: the settled one, then the one leaving
 * until the midpoint of its handoff (when it's gone), then the one arriving.
 * Unlike settledPaneAt it is never null, so it can drive something that has to
 * show a pane at every moment, like the shared rail's lit segment.
 */
export function currentPaneAt(
    progress: number,
    n: number,
    { hold, handoff, midpoint }: HandoffTiming
): number {
    const vh = progress * stageRunway(n, hold, handoff)
    const unit = hold + handoff
    for (let i = 0; i < n - 1; i++) {
        if (vh < i * unit + hold + handoff * midpoint) return i
    }
    return n - 1
}

/**
 * Which pane is settled (fully arrived and not yet leaving) at `progress`, or
 * null while a handoff has panes in motion.
 *
 * Pane i sits at 0% from the moment its arriving handoff reaches `settled`
 * until the end of its own hold. The first pane has no arriving handoff and
 * the last has no leaving one, so their windows run to the ends of the range.
 */
export function settledPaneAt(
    progress: number,
    n: number,
    { hold, handoff, settled }: HandoffTiming
): number | null {
    const vh = progress * stageRunway(n, hold, handoff)
    const unit = hold + handoff
    for (let i = 0; i < n; i++) {
        const from = i === 0 ? -Infinity : (i - 1) * unit + hold + handoff * settled
        const to = i === n - 1 ? Infinity : i * unit + hold
        if (vh >= from && vh <= to) return i
    }
    return null
}

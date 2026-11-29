/**
 * WorkPane.tsx
 *
 * The Selected work panes: one per app (WorkPane), then a closing "What's
 * next" pane (NextPane). They sit in ScrollHandoffSection between "What we do"
 * and Contact and hand off like every other pane. Content is in lib/work.ts;
 * layout is in WorkPane.css, because the phone layout needs media queries.
 *
 * DESKTOP: copy on the left, a phone on the right. The phone column is
 * positioned against the whole pane rather than the copy, and the phone
 * shrinks to fit between the squares strip and the footer, so neither the
 * squares nor the footer ever cover any of it. The progress rail is pinned
 * 24px above the footer, level with the phone's bottom edge, so it's in the
 * same place on every pane. All four panes share one template (eyebrow,
 * icon and name, tagline, description, action row) with fixed row heights,
 * anchored at the top, so every row lands at the same height on every pane;
 * see "One template, every pane" in WorkPane.css.
 *
 * THE RAIL doesn't travel with the panes: with motion there's one, WorkRail,
 * over them, which stays still while they hand off and only changes its lit
 * segment. Each pane's own rail is for reduced motion only.
 *
 * PHONES (under 700px): the progress rail moves to the top as numbers, the
 * description drops out, and the phone sits beside the tagline and action
 * row, sized to fit above the footer.
 *
 * THE SCREENS play like a short clip: a 500ms cross-fade every 2.6s, only
 * while the pane is settled (`active`). Hovering pauses, clicking advances,
 * and the three square buttons beside the phone jump to a screen. With
 * prefers-reduced-motion there is no autoplay at all.
 */

import "./WorkPane.css"
import { useEffect, useState } from "react"
import { useReducedMotion } from "framer-motion"
import { WORK_RAIL, type WorkApp } from "../lib/work"

/** Time each screen holds before the next one fades in. */
const SCREEN_HOLD_MS = 2600

const BADGE_SRC = "shared/app-store-badge.svg"

// ── Shared pieces ────────────────────────────────────────────────────────────

/** "Selected work · 01 / 04" */
function Eyebrow({ index }: { index: number }) {
    const pad = (n: number) => String(n).padStart(2, "0")
    return (
        <p className="pane-eyebrow">
            Selected work · {pad(index + 1)} / {pad(WORK_RAIL.length)}
        </p>
    )
}

/**
 * The four-segment progress rail. Every work pane carries its own copy with
 * its own segment lit; each segment jumps to that pane's anchor (instantly —
 * index.css keeps scroll-behavior: auto, as for every other anchor).
 */
function ProgressRail({ active }: { active: number }) {
    return (
        <nav className="progress-rail" aria-label="Selected work">
            {WORK_RAIL.map((seg, i) => (
                <a
                    key={seg.anchor}
                    href={`#${seg.anchor}`}
                    aria-current={i === active ? "true" : undefined}
                    aria-label={`${String(i + 1).padStart(2, "0")} ${seg.label}`}
                >
                    <span className="progress-rail-num">
                        {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="progress-rail-label">{seg.label}</span>
                </a>
            ))}
        </nav>
    )
}

// ── The phone ────────────────────────────────────────────────────────────────

function PhonePlayer({ app, active }: { app: WorkApp; active: boolean }) {
    const { screens } = app
    // `prev` is the screen being faded over, kept fully visible underneath
    // until the incoming one has finished — see .is-prev in WorkPane.css.
    const [{ index, prev }, setView] = useState({ index: 0, prev: -1 })
    const [hovered, setHovered] = useState(false)
    const reducedMotion = useReducedMotion()

    const show = (next: number) =>
        setView((v) => (next === v.index ? v : { index: next, prev: v.index }))
    const advance = () => show((index + 1) % screens.length)

    // One timeout per screen rather than an interval, keyed on `index`, so a
    // manual jump restarts the clock and the next screen gets its full hold.
    const playing = active && !hovered && !reducedMotion
    useEffect(() => {
        if (!playing) return
        const t = window.setTimeout(
            () =>
                setView((v) => ({
                    index: (v.index + 1) % screens.length,
                    prev: v.index,
                })),
            SCREEN_HOLD_MS
        )
        return () => window.clearTimeout(t)
    }, [playing, index, screens.length])

    const current = screens[index]

    return (
        <div className="work-device">
            <div className="screen-dots" role="group" aria-label={`${app.name} screens`}>
                {screens.map((s, i) => (
                    <button
                        key={s.src}
                        type="button"
                        className="screen-dot"
                        aria-label={`Screen ${i + 1} of ${screens.length}: ${s.alt}`}
                        aria-pressed={i === index}
                        onClick={() => show(i)}
                    />
                ))}
            </div>
            <button
                type="button"
                className="phone"
                aria-label={`${current.alt}. Show the next screen.`}
                onClick={advance}
                // Mouse only. A tap fires pointerenter but often no
                // pointerleave, which would leave a phone paused for good.
                onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
                onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
            >
                <span className="phone-screen">
                    {screens.map((s, i) => (
                        <img
                            key={s.src}
                            src={s.src}
                            alt=""
                            className={
                                i === index
                                    ? "is-current"
                                    : i === prev
                                      ? "is-prev"
                                      : undefined
                            }
                            width={560}
                            height={1218}
                            decoding="async"
                        />
                    ))}
                </span>
            </button>
        </div>
    )
}

// ── Panes ────────────────────────────────────────────────────────────────────

export function WorkPane({
    app,
    index,
    active = false,
}: {
    app: WorkApp
    /** Position in the rail, 0-based. */
    index: number
    /** True while this pane is the settled one; only then do screens play. */
    active?: boolean
}) {
    const released = !!app.storeUrl
    return (
        <div className="work-pane">
            <div className="work-copy">
                <Eyebrow index={index} />
                <div className="work-title">
                    <img className="work-icon" src={app.icon} alt="" width={52} height={52} />
                    <h2 className="pane-heading">{app.name}</h2>
                    {!released && <span className="work-soon-tag">Coming soon</span>}
                </div>
                <p className="work-tagline">{app.tagline}</p>
                <p className="pane-paragraph work-desc">{app.description}</p>
                <div className="work-actions">
                    {released ? (
                        // Apple's official badge, unmodified (public/shared/).
                        <a className="work-badge" href={app.storeUrl}>
                            <img
                                src={BADGE_SRC}
                                alt={`Download ${app.name} on the App Store`}
                                width={144}
                                height={48}
                            />
                        </a>
                    ) : (
                        // Same hook the Climber site uses, so going live is
                        // one search away when the store link exists.
                        <span className="work-marker" data-go-live="app-store-badge">
                            Coming soon to the App Store
                        </span>
                    )}
                    {app.androidSoon && (
                        <span className="work-marker">Coming soon to Android</span>
                    )}
                    <a className="pane-link" href={app.siteUrl}>
                        Visit {app.name}
                    </a>
                </div>
                <ProgressRail active={index} />
            </div>
            <div className="work-stage">
                <PhonePlayer app={app} active={active} />
            </div>
        </div>
    )
}

/**
 * The progress rail the work panes share while the page moves: one rail that
 * stays still while the panes hand off underneath it, with only the lit
 * segment changing. App passes it to ScrollHandoffSection as the `overlay`
 * from the first app to What's next.
 *
 * It's an otherwise empty work pane, so the same CSS that lays the panes out
 * puts the rail exactly where each pane's own rail would sit. The panes keep
 * their own rails for reduced motion, where they stack and nothing moves, and
 * hide them otherwise.
 */
export function WorkRail({
    active,
}: {
    /** Lit segment, 0-based. */
    active: number
}) {
    return (
        <div className="work-pane work-pane--rail">
            <div className="work-copy">
                <ProgressRail active={active} />
            </div>
        </div>
    )
}

export function NextPane({
    index,
    email = "hello@squaredmc.com",
}: {
    /** Position in the rail, 0-based. */
    index: number
    email?: string
}) {
    return (
        <div className="work-pane work-pane--next">
            <div className="work-copy">
                <Eyebrow index={index} />
                <div className="work-title">
                    <span className="work-icon next-icon" aria-hidden="true" />
                    <h2 className="pane-heading">What's next</h2>
                </div>
                <p className="work-tagline">This square is still empty.</p>
                <p className="pane-paragraph work-desc">
                    There's always another everyday thing getting in its own
                    way. Want to hear what we're building before it ships?
                </p>
                <div className="work-actions">
                    <a className="pane-link" href={`mailto:${email}`}>
                        {email}
                    </a>
                </div>
                <ProgressRail active={index} />
            </div>
            <div className="work-stage">
                <div className="work-device">
                    {/* The phone's place, held by an empty square — the logo's
                        frame with nothing in it yet. */}
                    <div className="next-square" aria-hidden="true" />
                </div>
            </div>
        </div>
    )
}

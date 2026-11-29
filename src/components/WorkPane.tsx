/**
 * WorkPane.tsx
 *
 * The Selected work panes: one per app (WorkPane), then a closing "What's
 * next" pane (NextPane). They sit in ScrollHandoffSection between "What we do"
 * and Contact and hand off like every other pane. Content is in lib/work.ts;
 * layout is in WorkPane.css, because the phone layout needs media queries.
 *
 * DESKTOP: copy on the left, a phone on the right. The phone column is
 * positioned against the whole pane rather than the copy, so the phone can sit
 * at the bottom — running behind the fixed footer — while its top rises about
 * 54px above the panel into the squares strip. (The stage panel clips sideways
 * only, which is what lets it out of the top.)
 *
 * PHONES (under 700px): one column. The progress rail moves to the top as
 * numbers, the description and the "iPhone · Free" eyebrow drop out, and the
 * phone sits centred under the copy, cropped by the footer.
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
                    <span className="pane-eyebrow work-platform">iPhone · Free</span>
                </div>
                <ProgressRail active={index} />
            </div>
            <div className="work-stage">
                <PhonePlayer app={app} active={active} />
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

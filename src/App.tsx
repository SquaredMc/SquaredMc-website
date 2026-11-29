import { useCallback, useState } from "react"
import SquaredMcIntroHero from "./components/SquaredMcIntroHero"
import HeroCopy from "./components/HeroCopy"
import ScrollHandoffSection, {
    TextPane,
    ContactPane,
} from "./components/ScrollHandoffSection"
import { WorkPane, NextPane, WorkRail } from "./components/WorkPane"
import { SQUARES_SLICE, FOOTER_HEIGHT } from "./lib/layout"
import { DEFAULT_PALETTE, type SquarePalette } from "./lib/palette"
import { NEXT_ANCHOR, WORK_APPS } from "./lib/work"

/** Stage index of the first work pane: after the intro and "What we do". */
const FIRST_WORK_PANE = 2

export default function App() {
    // The stage reports which pane is settled, or null mid-handoff. Only a
    // settled work pane plays its screens; the squares keep the colours of the
    // last settled pane through a handoff, so they don't flash back to white
    // between two apps.
    const [settled, setSettled] = useState<number | null>(0)
    const [lastSettled, setLastSettled] = useState(0)
    const onSettledPaneChange = useCallback((i: number | null) => {
        setSettled(i)
        if (i !== null) setLastSettled(i)
    }, [])
    // The pane on screen, for the shared rail's lit segment: it switches as
    // the next pane starts arriving, not once it has settled.
    const [current, setCurrent] = useState(0)

    // Work panes tint the squares; every other pane, What's next included,
    // gets today's white plus RGB primaries.
    const palette: SquarePalette =
        WORK_APPS[lastSettled - FIRST_WORK_PANE]?.palette ?? DEFAULT_PALETTE

    return (
        <>
            {/* Animated hero. Everything below it is plain content — the hero's
                scroll-shrink reads window.scrollY and needs that content to
                exist for there to be anything to scroll through. */}
            <SquaredMcIntroHero
                // Work and Contact scroll to their panes — see paneAnchors.
                // About is parked until there's real content behind it.
                // The on-site app links are relative ("nearempty/", not
                // "/nearempty/") for the same reason vite.config.ts uses base
                // './': they have to resolve on squaredmc.com and on the
                // github.io project-path fallback. Netti lives on its own
                // domain, so its link is absolute.
                navItems={[
                    { label: "Work", href: "#work" },
                    { label: "NearEmpty", href: "nearempty/" },
                    { label: "Netti", href: "https://netti-app.com/" },
                    { label: "Climber", href: "climber/" },
                    { label: "Contact", href: "#contact" },
                ]}
                squaresCompressTo={SQUARES_SLICE}
                palette={palette}
            />

            {/* One pinned stage for all the copy. Panes hand off horizontally;
                nothing scrolls vertically past anything else.

                paneAnchors is index-aligned with panes: each id becomes an
                anchor at the scroll offset where that pane has settled. */}
            <ScrollHandoffSection
                squaresSlice={SQUARES_SLICE}
                onSettledPaneChange={onSettledPaneChange}
                onCurrentPaneChange={setCurrent}
                // One progress rail for the work panes, from the first app to
                // What's next, that stays still while they hand off.
                overlay={{
                    from: FIRST_WORK_PANE,
                    to: FIRST_WORK_PANE + WORK_APPS.length,
                    content: <WorkRail active={current - FIRST_WORK_PANE} />,
                }}
                paneAnchors={[
                    undefined,
                    undefined,
                    ...WORK_APPS.map((app) => app.anchor),
                    NEXT_ANCHOR,
                    "contact",
                ]}
                panes={[
                    <HeroCopy key="intro" />,
                    <TextPane
                        key="what"
                        label="What we do"
                        heading="We build the version we wish existed."
                        paragraph="Every project starts the same way — something we use every day gets in its own way, and nobody has fixed it properly. So we do."
                    />,
                    ...WORK_APPS.map((app, i) => (
                        <WorkPane
                            key={app.anchor}
                            app={app}
                            index={i}
                            active={settled === FIRST_WORK_PANE + i}
                        />
                    )),
                    <NextPane key="next" index={WORK_APPS.length} />,
                    <ContactPane key="contact" />,
                ]}
            />

            {/* Fixed page chrome: on screen for every section, hero included.
                Opaque and above the stage panel (z 30), so pane content slides
                behind it rather than over it. Panes carry FOOTER_HEIGHT as
                bottom padding so their text still clears the bar. */}
            <footer
                style={{
                    position: "fixed",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: FOOTER_HEIGHT,
                    zIndex: 40,
                    display: "flex",
                    alignItems: "center",
                    backgroundColor: "#000",
                    borderTop: "1px solid rgba(255,255,255,0.1)",
                    color: "rgba(255,255,255,0.35)",
                    padding: "0 28px",
                    fontSize: 11,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    fontFamily: "'Space Grotesk', system-ui, sans-serif",
                }}
            >
                <div style={{ maxWidth: 1180, margin: "0 auto", width: "100%" }}>
                    SquaredMc — {new Date().getFullYear()}
                </div>
            </footer>
        </>
    )
}

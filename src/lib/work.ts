/**
 * work.ts
 *
 * Content for the Selected work panes (components/WorkPane.tsx): one entry per
 * app, plus the closing "What's next" pane. Kept out of the component file so
 * that file exports only components (React Fast Refresh).
 *
 * Images live in public/work/<app>/ and are referenced relatively, like the
 * nav's on-site links, so they resolve on squaredmc.com and on the github.io
 * project-path fallback. Where each set came from is in README.md, under
 * "Selected work".
 */

import type { SquarePalette } from "./palette"

export interface WorkScreen {
    src: string
    alt: string
}

export interface WorkApp {
    /** Anchor id dropped into the stage for this pane (see paneAnchors). */
    anchor: string
    name: string
    tagline: string
    description: string
    icon: string
    /** Three screens that read as a short flow, in order. */
    screens: WorkScreen[]
    /** App Store link. Omitted while the app is unreleased. */
    storeUrl?: string
    /** The app's own site: relative for on-site pages, absolute otherwise. */
    siteUrl: string
    /** Shows a "Coming soon to Android" marker beside the badge. */
    androidSoon?: boolean
    /** Colours the hero's squares take while this pane is settled. */
    palette: SquarePalette
}

/**
 * Shared by every tinted palette: how far the tint reaches into the white
 * squares, and how bright tinted squares may get. Tuned by eye at 1440x900.
 *
 * The ceiling looks high next to the base 0.28, but by the time the stage is
 * on screen the hero has faded the whole squares layer to half opacity
 * (1 - shrink * 0.5), so 0.8 lands at about 0.4 on screen — near the ~0.5 the
 * design used. At 0.5 the tint barely registered against the white squares.
 */
const TINT = { whiteShare: 0.4, opacityMax: 0.8 }

export const WORK_APPS: WorkApp[] = [
    {
        anchor: "work",
        name: "NearEmpty",
        tagline: "Find the cheapest fuel near you.",
        description:
            "Maps the latest UK forecourt prices around you, highlights the cheapest petrol or diesel, and shows what you could save on a full tank.",
        icon: "work/nearempty/icon.webp",
        screens: [
            {
                src: "work/nearempty/1-car.webp",
                alt: "NearEmpty asking for your fuel, car size and search radius",
            },
            {
                src: "work/nearempty/2-prices.webp",
                alt: "NearEmpty's cheapest station nearby, with the cost of a quarter, half and full tank",
            },
            {
                src: "work/nearempty/3-map.webp",
                alt: "NearEmpty's map of nearby prices, with the saving against the area average",
            },
        ],
        storeUrl: "https://apps.apple.com/gb/app/nearempty/id6796394766",
        siteUrl: "nearempty/",
        palette: { accents: ["62,227,107", "255,181,71"], ...TINT },
    },
    {
        anchor: "work-netti",
        name: "Netti",
        tagline: "Your take-home pay, in seconds.",
        description:
            "A UK take-home pay calculator. Income Tax, National Insurance, pension and student loan, laid out line by line like a payslip.",
        icon: "work/netti/icon.webp",
        screens: [
            {
                src: "work/netti/1-salary.webp",
                alt: "Netti asking what you earn, with £45,000 entered",
            },
            {
                src: "work/netti/2-take-home.webp",
                alt: "Netti's take-home figure: £3,402 a month after tax, National Insurance and pension",
            },
            {
                src: "work/netti/3-breakdown.webp",
                alt: "Netti's breakdown: gross pay, pension, Income Tax and National Insurance, line by line",
            },
        ],
        storeUrl: "https://apps.apple.com/gb/app/netti/id6758891231",
        siteUrl: "https://netti-app.com/",
        androidSoon: true,
        // AccentColor's dark-appearance value in the Netti repo
        // (ios-native/.../AccentColor.colorset, #26D4EB). The light value is
        // navy and would vanish on black.
        palette: { accents: ["38,212,235"], ...TINT },
    },
    {
        anchor: "work-climber",
        name: "Climber",
        tagline: "Hop left, hop right, stay ahead of the Gloop.",
        description:
            "A one-thumb climbing game with short levels, three stars to earn on each, and a rising bog that never stops coming.",
        icon: "work/climber/icon.webp",
        screens: [
            {
                src: "work/climber/1-home.webp",
                alt: "Climber's home screen: the Hopper, with Play, Endless, Shop and Missions",
            },
            {
                src: "work/climber/2-level.webp",
                alt: "Climbing the forest world between platforms, with the Gloop rising below",
            },
            {
                src: "work/climber/3-results.webp",
                alt: "Climber's results card: 7 metres, a new best, and Go again",
            },
        ],
        // Not released yet: no store link. WorkPane shows "Coming soon" instead.
        siteUrl: "climber/",
        palette: {
            accents: ["255,107,139", "255,206,58", "76,141,255"],
            ...TINT,
        },
    },
]

/** Anchor id for the closing "What's next" pane. */
export const NEXT_ANCHOR = "work-next"

/** The four-segment progress rail shown on every work pane. */
export const WORK_RAIL: { label: string; anchor: string }[] = [
    ...WORK_APPS.map((app) => ({ label: app.name, anchor: app.anchor })),
    { label: "Next", anchor: NEXT_ANCHOR },
]

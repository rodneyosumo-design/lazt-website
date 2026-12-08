/* The camera tour. Each stop is one sticker on the 3D campus and one text panel.
   FOCUS_POINTS (scene/focus.ts) is derived from this list, so adding or removing
   a stop here keeps the camera and the copy in step automatically. */

export type Vec3 = [number, number, number];
export type IconKind = 'capture' | 'build' | 'launch' | 'measure';

export interface Stop {
  id: string;
  n: string;
  label: string;          // printed on the sticker
  title: string;
  body: string;
  points: string[];
  icon: IconKind;
  hue: [string, string];  // sticker gradient
  anchor: Vec3;           // where the sticker sits on the model
  normal: Vec3;           // which way the sticker faces
}

export const STOPS: Stop[] = [
  {
    id: 'capture',
    n: '01',
    label: 'CAPTURE',
    title: 'We scan your campus.',
    body: 'Your signature spots, captured on foot and from the air with Gaussian splatting. It looks like footage, not a render.',
    points: ['Ground and drone capture', 'FAA Part 107 certified pilot', 'Pilots start with four signature zones'],
    icon: 'capture',
    hue: ['#22d3ee', '#0ea5e9'],
    anchor: [0, 4.55, 2.63],
    normal: [0, 0, 1],
  },
  {
    id: 'build',
    n: '02',
    label: 'BUILD',
    title: 'We make it playable.',
    body: 'Your campus becomes one continuous world in Unreal Engine 5. Students explore it as your mascot, on a guided story tour or in free roam.',
    points: ['Your mascot, licensed from your school', 'Tour stops, quests, and photo mode', 'Your story at every stop'],
    icon: 'build',
    hue: ['#a78bfa', '#7c3aed'],
    anchor: [-3.05, 1.95, 1.63],
    normal: [0, 0, 1],
  },
  {
    id: 'launch',
    n: '03',
    label: 'LAUNCH',
    title: 'It goes in their pocket.',
    body: 'Share it in emails, on your site, and at college fairs. It runs on students’ phones, with Request Info, Visit, and Apply one tap away.',
    points: ['Mobile and web', 'Website embeds and walkthrough links', 'Reaches students who can’t easily visit'],
    icon: 'launch',
    hue: ['#22d3ee', '#a78bfa'],
    anchor: [3.05, 1.95, 1.63],
    normal: [0, 0, 1],
  },
  {
    id: 'measure',
    n: '04',
    label: 'MEASURE',
    title: 'You see what works.',
    body: 'An anonymous analytics dashboard shows dwell time, drop-off, and conversion, stop by stop. No names, no emails, no personal data.',
    points: ['Funnel, dwell time, and heatmaps', 'Privacy-first by design', 'Insight your admissions team can act on'],
    icon: 'measure',
    hue: ['#f472b6', '#a78bfa'],
    anchor: [5.03, 2.35, 0],
    normal: [1, 0, 0],
  },
];

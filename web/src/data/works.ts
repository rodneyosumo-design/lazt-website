/* The Works section: what LAZT makes, and who it is for. */

export interface Service {
  k: string;
  title: string;
  body: string;
  tags: string[];
  cta: { label: string; interest: string };
}

export const SERVICES: Service[] = [
  {
    k: 'Flagship',
    title: 'Playable campus tours',
    body: 'Your real campus as a photoreal world students explore as your mascot. Guided tour or free roam, quests and photo mode, and next steps built in.',
    tags: ['Admissions', 'Orientation', 'Advancement', 'Athletics'],
    cta: { label: 'Book a walkthrough', interest: 'Campus tour pilot' },
  },
  {
    k: 'Studio',
    title: '3D capture for any real place',
    body: 'The pipeline behind our tours works anywhere. We deliver walkable browser links, website embeds, video flythroughs, and native splat files.',
    tags: ['Real estate', 'Events', 'Architecture', 'Heritage'],
    cta: { label: 'Request a quote', interest: '3D capture' },
  },
];

export const USE_CASES = [
  { k: 'Admissions', t: 'The campus visit, in their pocket.', d: 'Out-of-state, international, and first-generation students get a real first look.' },
  { k: 'Orientation', t: 'Learn the way before day one.', d: 'Admitted students find their hall, dining, and first class early.' },
  { k: 'Advancement', t: 'Bring alumni back to the quad.', d: 'A campus alumni and donors can revisit from anywhere.' },
  { k: 'Athletics', t: 'Show recruits the facilities.', d: 'Recruits explore your venues before the official visit.' },
];

export const DEMO = {
  src: 'https://superspl.at/s?id=6b423679',
  poster: '/img/demo-poster.jpg',
  alt: 'Photoreal 3D capture of a campus courtyard with brick residence halls, young trees, and a lawn',
};

export const FAQ = [
  { q: 'How is this different from a 360° virtual tour?', a: 'A 360° tour is a series of fixed photos. LAZT is one continuous, photoreal 3D space that students move through freely, as your mascot, with your story built in.' },
  { q: 'Does it replace our in-person visit?', a: 'No. It’s built to get more students to one. Every tour points to Schedule a Visit, and quests can reward students who come see campus in person.' },
  { q: 'What data do you collect?', a: 'Anonymous usage analytics only: which stops hold attention, where students drop off, and how many tap Request Info, Visit, or Apply. The tour doesn’t collect names, emails, or other personal data.' },
  { q: 'How much of campus do you capture?', a: 'Pilots usually start with four signature zones, such as your main quad, chapel, academic core, and athletics, and grow from there.' },
  { q: 'Can we use our mascot?', a: 'Yes. We build your mascot as the playable character under a license from your school, and your team approves the look.' },
  { q: 'Where do you work?', a: 'We’re based in Fairfield, Connecticut, and travel to campuses for capture.' },
];

export const CONTACT_EMAIL = 'rodney@laztstudios.com';

/**
 * Worthly's privacy policy (PRD §6, SYNC_AND_SECURITY §13): what is stored, why, and how to
 * export or delete it. The single source for both the in-app screen and docs/PRIVACY_POLICY.md
 * (a test keeps the file identical to toMarkdown(PRIVACY_POLICY)).
 */
export type PolicySection = { title: string; paragraphs?: string[]; bullets?: string[] };

export type Policy = { title: string; updated: string; intro: string; sections: PolicySection[] };

export const PRIVACY_POLICY: Policy = {
  title: 'Worthly privacy policy',
  updated: '28 November 2026',
  intro:
    'Worthly is a personal app for tracking your money and time. It is shared with a small group of friends as a test version. This page explains, in plain words, what it keeps about you and what you can do about it.',
  sections: [
    {
      title: 'What Worthly stores',
      bullets: [
        'Your account: email address, name, and a password (stored only as a secure hash by our sign-in provider, never readable by anyone). If you use Google sign-in, your Google name and email.',
        'What you log: expenses (amount, category, note, date), time entries (duration, category, activity, date), your categories, quick items and budgets.',
        'Settings you choose: monthly income (if you add it) and whether you finished setup.',
      ],
    },
    {
      title: 'What Worthly does not do',
      bullets: [
        'No ads, no tracking, no analytics tools.',
        'Your data is never sold or shared with anyone for marketing.',
        'No access to your contacts, SMS, location, photos or bank accounts.',
      ],
    },
    {
      title: 'Why it is stored',
      paragraphs: [
        'Only to run the app for you: to show your lists, totals, budgets and insights, and to keep your data the same on every phone you sign in on.',
      ],
    },
    {
      title: 'Where it is kept',
      bullets: [
        'On your phone, so the app works without internet.',
        'In a cloud database run by Supabase, in its Mumbai (India) region, so your data is backed up and syncs between your phones. Rules in the database let each account read and change only its own data.',
        'Sign-up and password codes are emailed through Brevo, an email service. It receives your email address and the code, nothing else.',
        'If you sign in with Google, Google confirms who you are. Worthly does not get your Google password.',
      ],
    },
    {
      title: 'Your choices',
      bullets: [
        'Export: Settings, then Export data (CSV), gives you every expense and time entry as a spreadsheet file.',
        'Sign out: removes your data from that phone. It stays in your account in the cloud.',
        'Delete account: Settings, then Delete account, permanently removes your account and all your data from the cloud database right away, on every phone. It cannot be undone.',
      ],
    },
    {
      title: 'Children',
      paragraphs: ['Worthly is meant for adults and is not designed for children.'],
    },
    {
      title: 'Changes and questions',
      paragraphs: [
        'If this policy changes, the new version will appear in the app with a new date. For any question, or to ask what data your account holds, contact the person who shared Worthly with you.',
      ],
    },
  ],
};

/** The policy as Markdown, for docs/PRIVACY_POLICY.md. */
export function toMarkdown(policy: Policy): string {
  const lines = [`# ${policy.title}`, '', `Last updated: ${policy.updated}`, '', policy.intro, ''];
  for (const section of policy.sections) {
    lines.push(`## ${section.title}`, '');
    for (const p of section.paragraphs ?? []) lines.push(p, '');
    if (section.bullets) lines.push(...section.bullets.map((b) => `- ${b}`), '');
  }
  return lines.join('\n');
}

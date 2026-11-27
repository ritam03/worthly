import { readFileSync } from 'node:fs';
import path from 'node:path';

import { PRIVACY_POLICY, toMarkdown } from './privacyPolicy';

describe('privacy policy', () => {
  it('docs/PRIVACY_POLICY.md matches the in-app text exactly', () => {
    const file = readFileSync(path.join(__dirname, '../../../docs/PRIVACY_POLICY.md'), 'utf8');
    // If this fails after editing privacyPolicy.ts, regenerate the doc (see docs/RUNBOOK.md)
    expect(file.replace(/\r\n/g, '\n')).toBe(toMarkdown(PRIVACY_POLICY));
  });

  it('covers what SYNC_AND_SECURITY §13 asks for: what, why, export and delete', () => {
    const text = toMarkdown(PRIVACY_POLICY);
    for (const needed of ['What Worthly stores', 'Why it is stored', 'Export', 'Delete account']) {
      expect(text).toContain(needed);
    }
  });
});

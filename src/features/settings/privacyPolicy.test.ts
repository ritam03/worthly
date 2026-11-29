import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { PRIVACY_POLICY, toMarkdown } from './privacyPolicy';

// The docs folder is local-only (not in the public repo), so CI skips the file comparison
const DOC = path.join(__dirname, '../../../docs/PRIVACY_POLICY.md');
const itWithDoc = existsSync(DOC) ? it : it.skip;

describe('privacy policy', () => {
  itWithDoc('docs/PRIVACY_POLICY.md matches the in-app text exactly', () => {
    const file = readFileSync(DOC, 'utf8');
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

/**
 * Writes docs/PRIVACY_POLICY.md from src/features/settings/privacyPolicy.ts, the single source
 * also shown in the app. Run after editing the policy: `npm run docs:privacy`.
 */
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

// npm runs scripts from the project root
const root = process.cwd();
// Compile the TypeScript module on the fly with the project's own TypeScript
const ts = require('typescript');
const source = readFileSync(path.join(root, 'src/features/settings/privacyPolicy.ts'), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const mod = { exports: {} };
new Function('module', 'exports', outputText)(mod, mod.exports);
const markdown = mod.exports.toMarkdown(mod.exports.PRIVACY_POLICY);
writeFileSync(path.join(root, 'docs/PRIVACY_POLICY.md'), markdown);
console.log('Wrote docs/PRIVACY_POLICY.md');

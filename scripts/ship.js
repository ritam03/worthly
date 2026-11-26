#!/usr/bin/env node
/**
 * Ship: check, commit, and push (if a remote named "origin" exists).
 *
 *   npm run ship -- "feat(money): add expense screen"
 *
 * 1. Refuses an empty commit message.
 * 2. Runs `npm run check` (typecheck, lint, format check, tests). Stops on failure.
 * 3. `git add -A` and `git commit -m "<message>"` (husky hooks still run).
 * 4. Pushes the current branch only if a remote named "origin" exists.
 *
 * Plain Node so it works the same in PowerShell, cmd and CI.
 */
const { spawnSync } = require('node:child_process');

function run(label, command, args, options = {}) {
  console.log(`\n▶ ${label}`);
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.error || result.status !== 0) {
    console.error(`\n✖ Ship stopped: "${label}" failed.`);
    process.exit(result.status || 1);
  }
}

function output(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : '';
}

const message = process.argv.slice(2).join(' ').trim();
if (!message) {
  console.error('✖ Ship refused: a commit message is required.');
  console.error('  Usage: npm run ship -- "feat(scope): what changed"');
  process.exit(1);
}

// npm is npm.cmd on Windows, so it needs a shell there. The message is never
// passed through a shell: git is called directly below.
run('npm run check', 'npm', ['run', 'check'], { shell: process.platform === 'win32' });
run('git add -A', 'git', ['add', '-A']);

if (output('git', ['diff', '--cached', '--name-only']) === '') {
  console.log('\nℹ Nothing to commit. Working tree is clean.');
  process.exit(0);
}

run('git commit', 'git', ['commit', '-m', message]);

const remotes = output('git', ['remote']).split(/\r?\n/);
if (remotes.includes('origin')) {
  run('git push', 'git', ['push', '-u', 'origin', 'HEAD']);
  console.log('\n✔ Shipped: checked, committed and pushed.');
} else {
  console.log('\n✔ Committed. No "origin" remote yet, so nothing was pushed.');
}

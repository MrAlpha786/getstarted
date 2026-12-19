#!/usr/bin/env node
/**
 * Prepares a release: checks, bumps the version, dates the changelog, commits and tags. With
 * `--push` it also pushes, which starts the Release workflow (.github/workflows/release.yml): that
 * tests and builds the zips and attaches them, with checksums, to a GitHub release. A version with a
 * suffix, such as `0.4.0-alpha.1`, is published as a pre-release.
 *
 *   pnpm release 0.4.0-alpha.1            prepare it here, and say what to push
 *   pnpm release 0.4.0-alpha.1 --push     and push it
 *   pnpm release patch|minor|major        the next version after the last one
 *
 * Other flags: --skip-verify (when `pnpm verify` has just passed), --dry-run (change nothing).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const flags = new Set(args.filter((arg) => arg.startsWith('--')));
const [request] = args.filter((arg) => !arg.startsWith('--'));
const dry = flags.has('--dry-run');

const fail = (message) => {
	console.error(`release: ${message}`);
	process.exit(1);
};
const run = (command, commandArgs, options = {}) =>
	execFileSync(command, commandArgs, {
		encoding: 'utf8',
		stdio: ['inherit', 'pipe', 'inherit'],
		...options
	}).trim();
const step = (message) => console.log(`\n> ${message}`);

const semver = /^(\d+)\.(\d+)\.(\d+)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;
const pkg = readFileSync('package.json', 'utf8');
const current = /"version":\s*"([^"]+)"/.exec(pkg)?.[1];
if (!current) fail('no version in package.json');

function nextVersion() {
	if (!request) fail('say which version: pnpm release 0.4.0-alpha.1 (or patch, minor, major)');
	if (semver.test(request)) return request;
	const [major, minor, patch] = current.split('-')[0].split('.').map(Number);
	if (request === 'major') return `${major + 1}.0.0`;
	if (request === 'minor') return `${major}.${minor + 1}.0`;
	if (request === 'patch') return `${major}.${minor}.${patch + 1}`;
	return fail(`"${request}" is not a version`);
}
const version = nextVersion();
const tag = `v${version}`;
const branch = run('git', ['branch', '--show-current']);

// What must be true before anything changes.
if (run('git', ['status', '--porcelain'])) fail('there are uncommitted changes: commit them first');
if (run('git', ['tag', '--list', tag])) fail(`${tag} already exists`);
if (current === version) fail(`the version is already ${version}`);
const changelog = readFileSync('CHANGELOG.md', 'utf8');
const unreleased = /^## Unreleased\s*\n([\s\S]*?)(?=^## )/m.exec(changelog)?.[1].trim();
if (!unreleased) fail('CHANGELOG.md has nothing under "## Unreleased"');

console.log(
	`Releasing ${current} -> ${version} (tag ${tag}) from ${branch}${dry ? ' [dry run]' : ''}`
);
if (dry) process.exit(0);

if (!flags.has('--skip-verify')) {
	step('pnpm verify');
	execFileSync('pnpm', ['verify'], { stdio: 'inherit' });
}

step('Bumping the version and dating the changelog');
writeFileSync('package.json', pkg.replace(/"version":\s*"[^"]+"/, `"version": "${version}"`));
const kind = version.includes('-') ? 'Pre-release' : 'Release';
const heading = `## ${tag} - ${kind} (${new Date().toISOString().slice(0, 10)})`;
writeFileSync(
	'CHANGELOG.md',
	changelog.replace(/^## Unreleased\s*\n/m, `## Unreleased\n\n${heading}\n\n`)
);
// Keeps the files as the formatter wants them, as `pnpm lint` checks.
execFileSync('pnpm', ['exec', 'prettier', '--write', 'package.json', 'CHANGELOG.md'], {
	stdio: 'inherit'
});

step('Committing and tagging');
run('git', ['add', 'package.json', 'CHANGELOG.md']);
run('git', [
	'commit',
	'-m',
	`Release ${tag}\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`
]);
run('git', ['tag', '-a', tag, '-m', `GetStarted ${version}`]);

if (flags.has('--push')) {
	step(`Pushing ${branch} and ${tag}`);
	execFileSync('git', ['push', '--follow-tags', 'origin', branch, tag], { stdio: 'inherit' });
	console.log('\nPushed. The Release workflow builds the zips and publishes the release:');
	console.log('https://github.com/MrAlpha786/getstarted/actions');
} else {
	console.log(`\nDone here. To publish: git push --follow-tags origin ${branch} ${tag}`);
}

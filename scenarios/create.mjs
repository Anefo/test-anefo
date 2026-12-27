#!/usr/bin/env node
// Makes a copy of the app with one scenario applied. Never changes this folder.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scenarios } from './scenarios.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOT_COPIED = new Set([
  '.git',
  '.gradle',
  '.kotlin',
  '.cxx',
  'node_modules',
  'Pods',
  'build',
  'DerivedData',
  'local.properties',
]);

function filesIn(folder) {
  const at = file => path.join(folder, file);
  const read = file => fs.readFileSync(at(file), 'utf8');
  const write = (file, text) => fs.writeFileSync(at(file), text);
  return {
    write,
    remove: file => fs.rmSync(at(file), { recursive: true, force: true }),
    move: (from, to) => fs.renameSync(at(from), at(to)),
    append: (file, text) => write(file, read(file) + text),
    replace(file, from, to) {
      const text = read(file);
      if (!text.includes(from)) {
        throw new Error(`${file} does not contain: ${from}`);
      }
      write(
        file,
        text.replace(from, () => to),
      );
    },
    editJson(file, edit) {
      const json = JSON.parse(read(file));
      edit(json);
      write(file, `${JSON.stringify(json, null, 2)}\n`);
    },
    // Output goes to stderr, so stdout holds only the result.
    run: command => execSync(command, { cwd: folder, stdio: ['ignore', 2, 2] }),
  };
}

export function createScenario(name, parent) {
  const scenario = scenarios[name];
  const repo = path.join(parent, scenario.folder ?? name);
  if (fs.existsSync(repo)) {
    throw new Error(`${repo} already exists, delete it or use another --out`);
  }
  const project = path.join(repo, scenario.app ?? '');
  fs.cpSync(ROOT, project, {
    recursive: true,
    filter: source => !NOT_COPIED.has(path.basename(source)),
  });
  // A repo of its own, so tools that search upwards for a lockfile stop here.
  execSync('git init --quiet', { cwd: repo });
  scenario.apply(filesIn(project), filesIn(repo));
  return project;
}

function main([name, flag, out]) {
  if (!name) {
    for (const [key, { about, expect, platforms }] of Object.entries(
      scenarios,
    )) {
      const only = platforms ? ` (${platforms.join(', ')} only)` : '';
      console.log(`${key.padEnd(24)}${expect.padEnd(8)}${about}${only}`);
    }
    return;
  }
  if (!Object.hasOwn(scenarios, name) || (flag && (flag !== '--out' || !out))) {
    console.error('usage: npm run scenario -- [name] [--out folder]');
    process.exitCode = 2;
    return;
  }
  const parent = out
    ? path.resolve(out)
    : fs.mkdtempSync(path.join(os.tmpdir(), 'anefo-'));
  fs.mkdirSync(parent, { recursive: true });
  const project = createScenario(name, parent);
  const { expect, platforms = ['android', 'ios'] } = scenarios[name];
  console.log(JSON.stringify({ scenario: name, project, platforms, expect }));
}

if (
  process.argv[1] &&
  fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main(process.argv.slice(2));
}

#!/usr/bin/env node
/** Desktop 静态检查；加 --smoke 再拉起 Electron 冒烟（开三窗后退出）。 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const smoke = process.argv.includes('--smoke') || process.env.PORTAL_DESKTOP_SMOKE === '1';

let failed = false;
const ok = (cond, msg) => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!cond) failed = true;
};

console.log('portal desktop 静态检查\n');
for (const f of [
  'desktop/main.cjs',
  'desktop/preload.cjs',
  'public/index.html',
  'public/product.html',
  'server.js',
]) {
  ok(existsSync(resolve(root, f)), `存在 ${f}`);
}

const j = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
ok(j.main === 'desktop/main.cjs', 'package.json main → desktop/main.cjs');
ok(Boolean(j.scripts?.desktop), 'scripts.desktop 存在');
ok(Boolean(j.devDependencies?.electron), 'devDependency electron 存在');

if (failed) {
  console.log('\n✗ 静态检查失败');
  process.exit(1);
}

if (!smoke) {
  console.log('\n✓ 静态检查通过（加 --smoke 可再跑 Electron 冒烟）');
  process.exit(0);
}

console.log('\n启动 Electron smoke…');
const child = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['electron', '.'],
  {
    cwd: root,
    env: { ...process.env, PORTAL_DESKTOP_SMOKE: '1' },
    stdio: 'inherit',
    shell: true,
  },
);

child.on('exit', (code) => {
  const okExit = code === 0;
  console.log(okExit ? '✓ Electron smoke 退出码 0' : `✗ Electron smoke 退出码 ${code}`);
  process.exit(okExit ? 0 : code ?? 1);
});

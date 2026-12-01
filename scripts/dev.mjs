import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const children = [];
let stopping = false;

function run(args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' });
  children.push(child);
  child.on('exit', (code) => {
    if (!stopping && code) shutdown(code);
  });
  return child;
}

function shutdown(code) {
  stopping = true;
  for (const child of children) child.kill();
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

run(['server/index.js']);
run([fileURLToPath(new URL('./bin/vite.js', import.meta.resolve('vite/package.json'))), '--host', '0.0.0.0', '--port', '5173', '--strictPort']);


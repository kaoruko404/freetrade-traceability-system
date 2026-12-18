const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const forwardedArgs = process.argv.slice(2);
const services = [
  { name: '供应商节点', cwd: 'blockchain', args: ['index.js', '--juese', 'gongyingshang', '--p2p', '2727', '--api', '3001', '--peers', '127.0.0.1:2728,127.0.0.1:2729'] },
  { name: '物流仓节点', cwd: 'blockchain', args: ['index.js', '--juese', 'wuliu', '--p2p', '2728', '--api', '3002', '--peers', '127.0.0.1:2727,127.0.0.1:2729'] },
  { name: '海关节点', cwd: 'blockchain', args: ['index.js', '--juese', 'haiguan', '--p2p', '2729', '--api', '3003', '--peers', '127.0.0.1:2727,127.0.0.1:2728'] },
  { name: '业务后端', cwd: 'backend', args: ['index.js'] },
  { name: '前端', cwd: 'frontend', args: [path.join('node_modules', 'vite', 'bin', 'vite.js'), '--host', '127.0.0.1', '--port', '5174', ...forwardedArgs] },
];

let stopping = false;
const children = services.map((service) => {
  const child = spawn(process.execPath, service.args, {
    cwd: path.join(root, service.cwd),
    stdio: 'inherit',
    env: { ...process.env, FORCE_COLOR: '1' },
  });
  child.on('error', (error) => {
    console.error(`[${service.name}] 启动失败:`, error.message);
    shutdown(1);
  });
  child.on('exit', (code) => {
    if (!stopping && code !== 0) {
      console.error(`[${service.name}] 异常退出，退出码: ${code}`);
      shutdown(code || 1);
    }
  });
  return child;
});

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(code), 300).unref();
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
console.log('自贸港溯源系统启动中：3 个链节点 + 业务后端 + 前端');
console.log('前端默认地址：http://127.0.0.1:5174');

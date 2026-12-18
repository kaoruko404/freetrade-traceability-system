const assert = require('node:assert/strict');

const backend = 'http://127.0.0.1:4000/api';
const nodeUrls = [3001, 3002, 3003].map((port) => `http://127.0.0.1:${port}`);

async function request(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.cuowu || data.error || `${url} 请求失败 (${response.status})`);
  return data;
}
function json(method, body) {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}
async function waitForConsensus() {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const states = await Promise.all(nodeUrls.map((url) => request(`${url}/nodeinfo`)));
  assert(states.every((state) => state.valid), '所有节点账本均应校验通过');
  assert.equal(new Set(states.map((state) => state.latestHash)).size, 1, '三节点最新哈希应一致');
  return states;
}

(async () => {
  const health = await request(`${backend}/jiankang`);
  assert.equal(health.zhuangtai, 'ok');

  const unique = Date.now();
  const product = await request(`${backend}/shangpin`, json('POST', {
    shangpinBianma: `MILK-AU-${unique}`,
    shangpinMingcheng: '澳洲进口成人奶粉',
    yuanchandi: '澳大利亚',
    guige: '800g × 6 罐/箱',
    piciHao: `BATCH-${unique}`,
  }));
  const suyuanMa = product.shuju.suyuanMa;

  const form = new FormData();
  form.append('wenjian', new Blob([`跨境商品报关单\n溯源码：${suyuanMa}\n批次：${unique}\n`], { type: 'text/plain' }), '报关单.txt');
  const document = await request(`${backend}/danzheng/shangchuan`, { method: 'POST', body: form });

  const events = [
    { caozuoJuese: 'gongyingshang', huanjie: 'chuchang_beian', didian: '墨尔本工厂', beizhu: '出厂质检合格' },
    { caozuoJuese: 'wuliu', huanjie: 'baoshui_ruku', didian: '海口自贸港保税仓', beizhu: '温控 4°C，包装完好' },
    { caozuoJuese: 'haiguan', huanjie: 'haiguan_fangxing', didian: '海口综合保税区查验场', beizhu: '单证核验通过，准予放行' },
  ];
  for (const event of events) {
    await request(`${backend}/suyuan/shijian`, json('POST', {
      suyuanMa,
      ...event,
      danzhengMingcheng: document.shuju.danzhengMingcheng,
      danzhengHash: document.shuju.danzhengHash,
    }));
  }

  const trace = await request(`${backend}/suyuan/${suyuanMa}`);
  assert.equal(trace.shijianzhou.length, 3, '应查询到三条完整流转记录');
  assert.equal(trace.tongji.yiQianmingShu, 3, '三条 Ed25519 签名均应有效');
  assert.equal(trace.tongji.danzhengShu, 3, '三条记录均应关联单证指纹');

  const verifyForm = new FormData();
  verifyForm.append('suyuanMa', suyuanMa);
  verifyForm.append('wenjian', new Blob([`跨境商品报关单\n溯源码：${suyuanMa}\n批次：${unique}\n`], { type: 'text/plain' }), '报关单.txt');
  const verification = await request(`${backend}/danzheng/heyan`, { method: 'POST', body: verifyForm });
  assert.equal(verification.heyanTongguo, true, '相同原件应通过单证验真');

  const nodes = await waitForConsensus();
  console.log(JSON.stringify({
    result: 'PASS', suyuanMa,
    blocks: nodes[0].blockCount,
    signatures: trace.tongji.yiQianmingShu,
    documentVerified: verification.heyanTongguo,
    consistentNodes: nodes.length,
  }, null, 2));
})().catch((error) => {
  console.error('端到端验收失败:', error.message);
  console.error('请先运行 npm run dev，再执行 npm test');
  process.exit(1);
});

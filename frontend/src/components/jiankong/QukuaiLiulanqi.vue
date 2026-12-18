<template>
  <el-card class="sy-kapian sy-kapian-man" shadow="never">
    <template #header>
      <div class="sy-mokuaitoubu">
        <div>
          <div class="sy-mokuaibiaoti">区块链账本</div>
          <p class="sy-fubiaoti">数据来源：{{ laiyuanMingcheng || '等待节点响应' }}</p>
        </div>
        <el-tag :type="lianYouxiao ? 'success' : 'danger'">{{ lianYouxiao ? '整链有效' : '整链异常' }}</el-tag>
      </div>
    </template>

    <el-table v-loading="jiazaiZhong" :data="paixuQukuai" empty-text="暂无区块数据" class="ledger-table">
      <el-table-column type="expand">
        <template #default="{ row }">
          <div class="block-detail">
            <p><strong>完整哈希：</strong><code>{{ row.hash }}</code></p>
            <p><strong>前块哈希：</strong><code>{{ row.previousHash }}</code></p>
            <p><strong>Nonce：</strong>{{ row.nonce }}</p>
            <strong>业务载荷：</strong>
            <pre>{{ JSON.stringify(row.data, null, 2) }}</pre>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="index" label="高度" width="76" />
      <el-table-column label="区块哈希" min-width="210">
        <template #default="{ row }"><code>{{ syDuanHaxi(row.hash, 16, 10) }}</code></template>
      </el-table-column>
      <el-table-column label="上链时间" min-width="170">
        <template #default="{ row }">{{ syGeshihuaShijian(row.timestamp) }}</template>
      </el-table-column>
      <el-table-column label="业务摘要" min-width="240">
        <template #default="{ row }">{{ yewuZhaiyao(row.data) }}</template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup>
import { computed } from 'vue';
import { syDuanHaxi, syGeshihuaShijian } from '../../gongju/syGeshihua.js';

const props = defineProps({
  qukuaiLiebiao: { type: Array, default: () => [] },
  laiyuanMingcheng: { type: String, default: '' },
  lianYouxiao: { type: Boolean, default: true },
  jiazaiZhong: { type: Boolean, default: false },
});

const paixuQukuai = computed(() => [...props.qukuaiLiebiao].sort((a, b) => b.index - a.index));

function yewuZhaiyao(data) {
  if (!data) return '创世区块';
  if (typeof data === 'string') return data;
  return [data.suyuanMa, data.huanjieMingcheng || data.huanjie, data.shangpinMingcheng].filter(Boolean).join(' · ') || '结构化链上记录';
}
</script>

<style scoped>
.ledger-table { width: 100%; }
code { font-family: ui-monospace, Consolas, monospace; color: #34506d; }
.block-detail { padding: 8px 20px 14px 64px; color: var(--sy-zhuzi); }
.block-detail p { line-height: 1.7; overflow-wrap: anywhere; }
.block-detail pre { max-height: 300px; overflow: auto; padding: 14px; border-radius: 8px; background: #f0f3f7; white-space: pre-wrap; overflow-wrap: anywhere; }
</style>

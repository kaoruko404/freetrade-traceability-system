<template>
  <section aria-label="联盟链节点状态" class="node-grid">
    <article v-for="jiedian in jiedianLiebiao" :key="jiedian.juese" class="node-card sy-kapian">
      <div class="node-card__header">
        <div>
          <h3>{{ jiedian.mingcheng }}</h3>
          <p>{{ jiedian.juese }} · API {{ apiDuankou(jiedian.apiDizhi) }}</p>
        </div>
        <el-tag :type="jiedian.zaixian ? 'success' : 'danger'" effect="dark">
          {{ jiedian.zaixian ? '在线' : '离线' }}
        </el-tag>
      </div>

      <dl class="node-metrics">
        <div><dt>区块高度</dt><dd>{{ jiedian.blockCount ?? '-' }}</dd></div>
        <div><dt>P2P 邻居</dt><dd>{{ jiedian.peerCount ?? '-' }}</dd></div>
        <div><dt>账本校验</dt><dd :class="jiedian.valid ? 'valid' : 'invalid'">{{ jiedian.valid ? '通过' : '异常' }}</dd></div>
      </dl>

      <div class="hash-row">
        <span>最新哈希</span>
        <code :title="jiedian.latestHash">{{ syDuanHaxi(jiedian.latestHash) }}</code>
      </div>
      <p v-if="!jiedian.zaixian" class="node-error">{{ jiedian.jiaoyanYuanyin || jiedian.cuowu }}</p>
      <el-button
        class="sync-button"
        :disabled="!jiedian.zaixian"
        :loading="tongbuZhongJuese === jiedian.juese"
        @click="$emit('tongbu', jiedian.juese)"
      >
        触发节点同步
      </el-button>
    </article>
  </section>
</template>

<script setup>
import { syDuanHaxi } from '../../gongju/syGeshihua.js';

defineProps({
  jiedianLiebiao: { type: Array, default: () => [] },
  tongbuZhongJuese: { type: String, default: '' },
});

defineEmits(['tongbu']);

function apiDuankou(dizhi) {
  return dizhi?.split(':').pop() || '-';
}
</script>

<style scoped>
.node-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin: 16px 0; }
.node-card { padding: 18px; min-width: 0; }
.node-card__header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
h3 { margin: 0; font-size: 16px; color: var(--sy-zhuzi); }
.node-card__header p { margin: 5px 0 0; color: var(--sy-cizi); font-size: 12px; }
.node-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 20px 0 16px; }
.node-metrics div { min-width: 0; }
.node-metrics dt { color: var(--sy-cizi); font-size: 12px; }
.node-metrics dd { margin: 5px 0 0; font-size: 20px; font-weight: 650; font-variant-numeric: tabular-nums; }
.node-metrics dd.valid { color: #16803a; font-size: 16px; }
.node-metrics dd.invalid { color: #c82b23; font-size: 16px; }
.hash-row { display: flex; flex-direction: column; gap: 5px; color: var(--sy-cizi); font-size: 12px; }
.hash-row code { color: #34506d; overflow: hidden; text-overflow: ellipsis; }
.node-error { color: #c82b23; font-size: 12px; min-height: 18px; }
.sync-button { width: 100%; margin-top: 16px; }
@media (max-width: 1100px) { .node-grid { grid-template-columns: 1fr; } }
</style>

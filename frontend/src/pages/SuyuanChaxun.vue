<template>
  <div class="sy-yemian">
    <div class="sy-yemiantoubu">
      <div>
        <h2 class="sy-yemianbiaoti">扫码溯源与单证验真</h2>
        <p class="sy-fubiaoti">从健康节点聚合链上记录，逐条验证角色签名与单证 SHA-256 指纹</p>
      </div>
    </div>

    <el-card class="sy-kapian sy-jianju-shang" shadow="never">
      <form class="search-row" @submit.prevent="chaxun">
        <el-input v-model="suyuanMa" size="large" clearable placeholder="输入商品溯源码，例如 FTP-2026-0001" @keyup.enter="chaxun" />
        <el-button type="primary" size="large" native-type="submit" :loading="chaxunZhong">查询完整溯源链</el-button>
      </form>
      <div v-if="shangpinLiebiao.length" class="quick-codes">
        <span>快速选择：</span>
        <el-button v-for="item in shangpinLiebiao.slice(-4).reverse()" :key="item.suyuanMa" size="small" @click="kuaisuChaxun(item.suyuanMa)">
          {{ item.suyuanMa }}
        </el-button>
      </div>
    </el-card>

    <template v-if="jieguo">
      <el-card class="sy-kapian sy-jianju-shang" shadow="never">
        <template #header>
          <div class="sy-mokuaitoubu">
            <span class="sy-mokuaibiaoti">{{ jieguo.shangpinXinxi.shangpinMingcheng }}</span>
            <el-tag :type="jieguo.lianZhuangtai.lianYouxiao ? 'success' : 'danger'">
              {{ jieguo.lianZhuangtai.lianYouxiao ? '链上数据可信' : '链状态异常' }}
            </el-tag>
          </div>
        </template>
        <el-descriptions :column="3" border>
          <el-descriptions-item label="溯源码">{{ jieguo.suyuanMa }}</el-descriptions-item>
          <el-descriptions-item label="商品编码">{{ jieguo.shangpinXinxi.shangpinBianma || '-' }}</el-descriptions-item>
          <el-descriptions-item label="批次">{{ jieguo.shangpinXinxi.piciHao || '-' }}</el-descriptions-item>
          <el-descriptions-item label="原产地">{{ jieguo.shangpinXinxi.yuanchandi || '-' }}</el-descriptions-item>
          <el-descriptions-item label="规格">{{ jieguo.shangpinXinxi.guige || '-' }}</el-descriptions-item>
          <el-descriptions-item label="账本来源">{{ jieguo.lianZhuangtai.laiyuanMingcheng }}</el-descriptions-item>
        </el-descriptions>
        <div class="stats-row">
          <div><strong>{{ jieguo.tongji.zongJiluShu }}</strong><span>流转记录</span></div>
          <div><strong>{{ jieguo.tongji.yiQianmingShu }}</strong><span>有效签名</span></div>
          <div><strong>{{ jieguo.tongji.danzhengShu }}</strong><span>单证存证</span></div>
          <div><strong>{{ jieguo.lianZhuangtai.zongQukuaiShu }}</strong><span>全网区块</span></div>
        </div>
      </el-card>

      <div class="result-grid sy-jianju-shang">
        <el-card class="sy-kapian" shadow="never">
          <template #header><span class="sy-mokuaibiaoti">跨境流转时间轴</span></template>
          <el-empty v-if="!jieguo.shijianzhou.length" description="该商品尚未提交流转事件" />
          <el-timeline v-else class="trace-timeline">
            <el-timeline-item
              v-for="shijian in jieguo.shijianzhou"
              :key="shijian.shijianBianhao"
              :timestamp="syGeshihuaShijian(shijian.shijianchuo)"
              placement="top"
              :type="shijian.qianmingYouxiao === false ? 'danger' : 'success'"
            >
              <div class="event-card">
                <div class="event-title">
                  <strong>{{ shijian.huanjieMingcheng }}</strong>
                  <el-tag size="small" :type="shijian.qianmingYouxiao === false ? 'danger' : 'success'">
                    {{ shijian.qianmingYouxiao ? '签名有效' : shijian.youQianming ? '签名异常' : '历史记录' }}
                  </el-tag>
                </div>
                <p>{{ shijian.jueseMingcheng }} · {{ shijian.didian }}</p>
                <p v-if="shijian.beizhu">备注：{{ shijian.beizhu }}</p>
                <p v-if="shijian.danzhengMingcheng">单证：{{ shijian.danzhengMingcheng }}</p>
                <code>区块 #{{ shijian.qukuaiSuoyin }} · {{ syDuanHaxi(shijian.qukuaiHash) }}</code>
              </div>
            </el-timeline-item>
          </el-timeline>
        </el-card>

        <el-card class="sy-kapian" shadow="never">
          <template #header>
            <div class="sy-mokuaitoubu">
              <span class="sy-mokuaibiaoti">单证原件验真</span>
              <el-tag type="info">SHA-256</el-tag>
            </div>
          </template>
          <p class="verify-intro">重新选择单证原件，系统会计算文件指纹并与链上存证比对，不会保存待验文件。</p>
          <el-upload ref="verifyUploadRef" :auto-upload="false" :limit="1" :on-change="xuanzeYanzhengWenjian" :on-remove="yichuYanzhengWenjian" drag class="verify-upload">
            <div class="upload-copy"><strong>点击或拖入待验单证</strong><span>文件不超过 10 MB</span></div>
          </el-upload>
          <el-button type="primary" class="verify-button" :loading="heyanZhong" @click="heyan">开始验真</el-button>
          <el-alert
            v-if="heyanJieguo"
            :type="heyanJieguo.heyanTongguo ? 'success' : 'warning'"
            :title="heyanJieguo.xiaoxi"
            :description="`本次文件指纹：${heyanJieguo.shangchuanHash}`"
            show-icon
            :closable="false"
          />
        </el-card>
      </div>
    </template>

    <el-empty v-else-if="yichaxun && !chaxunZhong" description="未查询到对应商品或链上记录" />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { chaxunSuyuanShijianzhou } from '../api/suyuanApi.js';
import { huoquShangpinLiebiao } from '../api/shangpinApi.js';
import { heyanDanzhengWenjian } from '../api/danzhengApi.js';
import { syDuanHaxi, syGeshihuaShijian } from '../gongju/syGeshihua.js';

const suyuanMa = ref('');
const shangpinLiebiao = ref([]);
const jieguo = ref(null);
const chaxunZhong = ref(false);
const yichaxun = ref(false);
const yanzhengWenjian = ref(null);
const verifyUploadRef = ref(null);
const heyanZhong = ref(false);
const heyanJieguo = ref(null);

async function jiazaiShangpin() {
  try {
    const shuju = await huoquShangpinLiebiao();
    shangpinLiebiao.value = shuju.shuju || [];
  } catch (err) {
    console.warn('商品快捷列表加载失败:', err.message);
  }
}
async function chaxun() {
  if (!suyuanMa.value.trim()) {
    ElMessage.warning('请输入要查询的溯源码');
    return;
  }
  chaxunZhong.value = true;
  yichaxun.value = true;
  heyanJieguo.value = null;
  try {
    jieguo.value = await chaxunSuyuanShijianzhou(suyuanMa.value);
  } catch (err) {
    jieguo.value = null;
    ElMessage.error(err.message || '溯源查询失败');
  } finally {
    chaxunZhong.value = false;
  }
}
function kuaisuChaxun(ma) {
  suyuanMa.value = ma;
  chaxun();
}
function xuanzeYanzhengWenjian(file) {
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.warning('单证文件不能超过 10 MB');
    verifyUploadRef.value?.clearFiles();
    yanzhengWenjian.value = null;
    return;
  }
  yanzhengWenjian.value = file.raw;
  heyanJieguo.value = null;
}
function yichuYanzhengWenjian() { yanzhengWenjian.value = null; }
async function heyan() {
  if (!yanzhengWenjian.value) {
    ElMessage.warning('请先选择待验真的单证文件');
    return;
  }
  heyanZhong.value = true;
  try {
    heyanJieguo.value = await heyanDanzhengWenjian(yanzhengWenjian.value, suyuanMa.value);
  } catch (err) {
    ElMessage.error(err.message || '单证验真失败');
  } finally {
    heyanZhong.value = false;
  }
}
onMounted(jiazaiShangpin);
</script>

<style scoped>
.search-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; }
.quick-codes { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 14px; color: var(--sy-cizi); font-size: 13px; }
.quick-codes .el-button { margin-left: 0; }
.stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 20px; }
.stats-row div { display: flex; flex-direction: column; align-items: center; padding: 14px; border-radius: 10px; background: #f4f7fa; }
.stats-row strong { font-size: 24px; color: #164d78; }
.stats-row span { margin-top: 4px; color: var(--sy-cizi); font-size: 12px; }
.result-grid { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(320px, 0.7fr); gap: 16px; align-items: start; }
.trace-timeline { padding: 8px 4px 0; }
.event-card { padding: 12px 14px; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; }
.event-title { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.event-card p { margin: 8px 0; color: #4d5f70; font-size: 13px; }
.event-card code { color: #52677a; overflow-wrap: anywhere; }
.verify-intro { margin-top: 0; color: var(--sy-cizi); font-size: 14px; line-height: 1.7; }
.verify-upload { width: 100%; margin: 16px 0; }
.upload-copy { display: flex; flex-direction: column; gap: 8px; padding: 18px 8px; }
.upload-copy span { color: var(--sy-cizi); font-size: 12px; }
.verify-button { width: 100%; margin-bottom: 16px; }
@media (max-width: 1200px) { .result-grid { grid-template-columns: 1fr; } }
@media (max-width: 640px) { .search-row, .stats-row { grid-template-columns: 1fr; } }
</style>

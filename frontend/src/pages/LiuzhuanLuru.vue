<template>
  <div class="sy-yemian">
    <div class="sy-yemiantoubu">
      <div>
        <h2 class="sy-yemianbiaoti">跨境流转与存证</h2>
        <p class="sy-fubiaoti">商品建档后，由供应商、物流仓和海关分别签名并路由到对应节点上链</p>
      </div>
      <el-button :loading="jiazaiShangpin" @click="jiazaiShangpinLiebiao">刷新商品档案</el-button>
    </div>

    <div class="entry-grid sy-jianju-shang">
      <el-card class="sy-kapian" shadow="never">
        <template #header>
          <div class="sy-mokuaitoubu">
            <span class="sy-mokuaibiaoti">1. 商品批次建档</span>
            <el-tag type="info">链下档案</el-tag>
          </div>
        </template>
        <el-form label-position="top" @submit.prevent="tijiaoShangpin">
          <el-form-item label="商品编码" required>
            <el-input v-model="shangpinBiaodan.shangpinBianma" placeholder="例如：MILK-AU-001" />
          </el-form-item>
          <el-form-item label="商品名称" required>
            <el-input v-model="shangpinBiaodan.shangpinMingcheng" placeholder="例如：澳洲进口成人奶粉" />
          </el-form-item>
          <div class="two-columns">
            <el-form-item label="原产地">
              <el-input v-model="shangpinBiaodan.yuanchandi" />
            </el-form-item>
            <el-form-item label="规格">
              <el-input v-model="shangpinBiaodan.guige" />
            </el-form-item>
          </div>
          <el-form-item label="生产批次号（留空自动生成）">
            <el-input v-model="shangpinBiaodan.piciHao" placeholder="BATCH-2026-001" />
          </el-form-item>
          <el-button type="primary" native-type="submit" :loading="shangpinTijiaoZhong">创建商品档案</el-button>
        </el-form>

        <div v-if="shangpinLiebiao.length" class="product-list">
          <span>已有 {{ shangpinLiebiao.length }} 个批次，点击填入下方流转单：</span>
          <button v-for="item in shangpinLiebiao.slice(-4).reverse()" :key="item.suyuanMa" type="button" @click="xuanzeShangpin(item.suyuanMa)">
            {{ item.suyuanMa }} · {{ item.shangpinMingcheng }}
          </button>
        </div>
      </el-card>

      <el-card id="liuzhuan-card" class="sy-kapian" shadow="never">
        <template #header>
          <div class="sy-mokuaitoubu">
            <span class="sy-mokuaibiaoti">2. 流转事件签名上链</span>
            <el-tag type="success">Ed25519 + PoW</el-tag>
          </div>
        </template>
        <el-form label-position="top" @submit.prevent="tijiaoLiuzhuan">
          <el-form-item label="商品溯源码" required>
            <el-select v-model="liuzhuanBiaodan.suyuanMa" filterable allow-create placeholder="选择或输入溯源码" class="full-width">
              <el-option v-for="item in shangpinLiebiao" :key="item.suyuanMa" :label="`${item.suyuanMa} · ${item.shangpinMingcheng}`" :value="item.suyuanMa" />
            </el-select>
          </el-form-item>
          <div class="two-columns">
            <el-form-item label="操作角色" required>
              <el-select v-model="liuzhuanBiaodan.caozuoJuese" class="full-width" @change="qiehuanJuese">
                <el-option v-for="item in jueseXuanxiang" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="流转环节" required>
              <el-select v-model="liuzhuanBiaodan.huanjie" class="full-width">
                <el-option v-for="item in keyongHuanjie" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </div>
          <el-form-item label="操作地点" required>
            <el-input v-model="liuzhuanBiaodan.didian" placeholder="例如：海口综合保税区查验场" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="liuzhuanBiaodan.beizhu" type="textarea" :rows="2" placeholder="温度、箱号、查验结果等" />
          </el-form-item>
          <el-form-item label="电子单证（可选，原件链下保存，SHA-256 指纹上链）">
            <el-upload
              ref="uploadRef"
              :auto-upload="false"
              :limit="1"
              :on-change="xuanzeDanzheng"
              :on-remove="yichuDanzheng"
              class="full-width"
            >
              <el-button>选择单证文件</el-button>
              <template #tip><span class="upload-tip">支持 PDF、图片、文本等，单个文件不超过 10 MB</span></template>
            </el-upload>
          </el-form-item>
          <el-button type="primary" native-type="submit" :loading="liuzhuanTijiaoZhong">签名并提交上链</el-button>
        </el-form>
      </el-card>
    </div>

    <el-alert
      v-if="shanglianJieguo"
      class="sy-jianju-shang"
      type="success"
      show-icon
      :closable="false"
      title="流转事件已写入区块链并同步至全网"
      :description="`区块高度 #${shanglianJieguo.qukuai?.index}，区块哈希：${shanglianJieguo.qukuai?.hash}`"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { chuangjianShangpinDangan, huoquShangpinLiebiao } from '../api/shangpinApi.js';
import { tijiaoSuyuanShijian } from '../api/suyuanApi.js';
import { shangchuanDanzhengWenjian } from '../api/danzhengApi.js';

const jueseXuanxiang = [
  { value: 'gongyingshang', label: '海外供应商' },
  { value: 'wuliu', label: '保税物流仓' },
  { value: 'haiguan', label: '自贸港海关' },
];
const huanjiePeizhi = {
  gongyingshang: [
    { value: 'chuchang_beian', label: '出厂备案' },
    { value: 'haiwai_fahuo', label: '海外离港发货' },
  ],
  wuliu: [
    { value: 'haiyun_yunshu', label: '国际海运运输' },
    { value: 'baoshui_ruku', label: '自贸港保税入库' },
    { value: 'wenkong_xunjian', label: '保税仓温控巡检' },
  ],
  haiguan: [
    { value: 'baoguan_heyan', label: '报关单证核验' },
    { value: 'haiguan_fangxing', label: '自贸港海关查验放行' },
  ],
};

const shangpinLiebiao = ref([]);
const jiazaiShangpin = ref(false);
const shangpinTijiaoZhong = ref(false);
const liuzhuanTijiaoZhong = ref(false);
const shanglianJieguo = ref(null);
const danzhengWenjian = ref(null);
const uploadRef = ref(null);

const shangpinBiaodan = reactive({
  shangpinBianma: '', shangpinMingcheng: '', yuanchandi: '澳大利亚', guige: '800g × 6 罐/箱', piciHao: '',
});
const liuzhuanBiaodan = reactive({
  suyuanMa: '', caozuoJuese: 'gongyingshang', huanjie: 'chuchang_beian', didian: '', beizhu: '',
});
const keyongHuanjie = computed(() => huanjiePeizhi[liuzhuanBiaodan.caozuoJuese]);

async function jiazaiShangpinLiebiao() {
  jiazaiShangpin.value = true;
  try {
    const jieguo = await huoquShangpinLiebiao();
    shangpinLiebiao.value = jieguo.shuju || [];
  } catch (err) {
    ElMessage.error(err.message || '商品档案加载失败');
  } finally {
    jiazaiShangpin.value = false;
  }
}

async function tijiaoShangpin() {
  if (!shangpinBiaodan.shangpinBianma.trim() || !shangpinBiaodan.shangpinMingcheng.trim()) {
    ElMessage.warning('请填写商品编码和商品名称');
    return;
  }
  shangpinTijiaoZhong.value = true;
  try {
    const jieguo = await chuangjianShangpinDangan(shangpinBiaodan);
    liuzhuanBiaodan.suyuanMa = jieguo.shuju.suyuanMa;
    ElMessage.success(`建档成功，溯源码：${jieguo.shuju.suyuanMa}`);
    shangpinBiaodan.shangpinBianma = '';
    shangpinBiaodan.shangpinMingcheng = '';
    shangpinBiaodan.piciHao = '';
    await jiazaiShangpinLiebiao();
  } catch (err) {
    ElMessage.error(err.message || '商品建档失败');
  } finally {
    shangpinTijiaoZhong.value = false;
  }
}

function xuanzeShangpin(suyuanMa) {
  liuzhuanBiaodan.suyuanMa = suyuanMa;
  document.getElementById('liuzhuan-card')?.scrollIntoView({ behavior: 'smooth' });
}
function qiehuanJuese() {
  liuzhuanBiaodan.huanjie = keyongHuanjie.value[0].value;
}
function xuanzeDanzheng(file) {
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.warning('单证文件不能超过 10 MB');
    uploadRef.value?.clearFiles();
    danzhengWenjian.value = null;
    return;
  }
  danzhengWenjian.value = file.raw;
}
function yichuDanzheng() { danzhengWenjian.value = null; }

async function tijiaoLiuzhuan() {
  if (!liuzhuanBiaodan.suyuanMa.trim() || !liuzhuanBiaodan.didian.trim()) {
    ElMessage.warning('请选择商品溯源码并填写操作地点');
    return;
  }
  liuzhuanTijiaoZhong.value = true;
  shanglianJieguo.value = null;
  try {
    let danzheng = null;
    if (danzhengWenjian.value) {
      const shangchuan = await shangchuanDanzhengWenjian(danzhengWenjian.value);
      danzheng = shangchuan.shuju;
    }
    const jieguo = await tijiaoSuyuanShijian({
      ...liuzhuanBiaodan,
      danzhengMingcheng: danzheng?.danzhengMingcheng || '',
      danzhengHash: danzheng?.danzhengHash || '',
    });
    shanglianJieguo.value = jieguo;
    ElMessage.success(`上链成功，区块高度 #${jieguo.qukuai?.index}`);
    danzhengWenjian.value = null;
    uploadRef.value?.clearFiles();
  } catch (err) {
    ElMessage.error(err.message || '流转上链失败');
  } finally {
    liuzhuanTijiaoZhong.value = false;
  }
}

onMounted(jiazaiShangpinLiebiao);
</script>

<style scoped>
.entry-grid { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); gap: 16px; align-items: start; }
.two-columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.full-width { width: 100%; }
.upload-tip { display: block; margin-top: 6px; color: var(--sy-cizi); font-size: 12px; }
.product-list { display: flex; flex-direction: column; gap: 8px; margin-top: 22px; padding-top: 16px; border-top: 1px solid #e5e9ef; color: var(--sy-cizi); font-size: 12px; }
.product-list button { min-height: 36px; padding: 8px 10px; border: 1px solid #d8e1eb; border-radius: 8px; background: #f7f9fc; color: #28465f; text-align: left; cursor: pointer; }
.product-list button:hover, .product-list button:focus-visible { border-color: #007aff; outline: none; background: #eaf3ff; }
@media (max-width: 1200px) { .entry-grid { grid-template-columns: 1fr; } }
@media (max-width: 640px) { .two-columns { grid-template-columns: 1fr; } }
</style>

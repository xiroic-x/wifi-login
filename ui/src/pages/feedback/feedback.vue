<template>
  <div class="fb-page">
    <div class="fb-bar">
      <text class="fb-bartitle">反馈已暂停</text>
      <div class="fb-baractions">
        <div class="fb-btn-ghost" @click="goBack"><text class="fb-btntext">返回</text></div>
      </div>
    </div>

    <scroller class="fb-body">
      <div class="notice">
        <text class="notice-title">本项目为月维护版，暂不受理问题反馈。</text>
        <text class="notice-text">每月集中处理缺陷修复与兼容性维护，不承诺固定更新节奏或即时响应。</text>
      </div>

      <text class="fb-section">后续参与方式</text>
      <text class="fb-row">· 现有源码与版本按当前状态保留，欢迎 Fork 仓库自行编译。</text>
      <text class="fb-row">· 仓库会酌情受理部分 PR，但不保证全部接受或固定回复时间。</text>
      <text class="fb-row">· 欢迎基于 Fork 发起更新或提交 PR。</text>
      <text class="fb-row">· 若项目对你有帮助，欢迎 Star 仓库。</text>

      <text class="fb-section">仓库</text>
      <text class="fb-row fb-coderow">https://github.com/xiroic-x/wifi-login</text>
      <text class="fb-row">当前应用版本 {{ version }}</text>
    </scroller>

    <div class="fb-foot">
      <div class="fb-btn-ghost" @click="goBack"><text class="fb-btntext">返回</text></div>
    </div>
  </div>
</template>

<script>
import { APP_VERSION } from '../../services/version.js'
import { viewportMixin } from '../../services/viewport.js'

export default {
  name: 'feedback',
  mixins: [viewportMixin],
  data() {
    return { version: APP_VERSION }
  },
  methods: {
    goBack() { this.$page.finish() },
  },
  onShow() {
    this.refreshViewport()
  },
  onHide() {},
  onUnload() {},
}
</script>

<style>
.fb-page { width: 100%; height: 100%; background-color: #0b0c0e; flex-direction: column; }
.fb-bar {
  width: 100%; min-height: 44px; background-color: #14161a;
  flex-direction: row; align-items: center; justify-content: space-between;
  padding-left: 14px; padding-right: 12px; flex-wrap: wrap;
}
.fb-bartitle { font-size: 20px; color: #f2f4f8; font-weight: bold; }
.fb-baractions { flex-direction: row; align-items: center; flex-wrap: wrap; }
.fb-btn-ghost {
  height: 32px; min-width: 62px; padding-left: 14px; padding-right: 14px;
  border-radius: 16px; background-color: #24272e; margin-left: 8px;
  align-items: center; justify-content: center;
}
.fb-btntext { font-size: 14px; color: #ffffff; }
.fb-body { flex: 1; width: 100%; padding-left: 14px; padding-right: 14px; padding-top: 8px; }
.notice {
  background-color: #2a2213; border-radius: 8px; border-left-width: 3px; border-left-color: #ffb020;
  padding-left: 10px; padding-right: 10px; padding-top: 8px; padding-bottom: 8px; margin-bottom: 6px;
}
.notice-title { font-size: 15px; color: #ffb020; font-weight: bold; line-height: 20px; }
.notice-text { font-size: 14px; color: #d8d8d8; line-height: 20px; margin-top: 2px; }
.fb-section { font-size: 15px; color: #6ec1ff; font-weight: bold; margin-top: 8px; margin-bottom: 4px; line-height: 20px; }
.fb-row { font-size: 14px; color: #d8d8d8; line-height: 20px; margin-bottom: 3px; }
.fb-coderow { color: #6ec1ff; }
.fb-foot {
  width: 100%; min-height: 48px; background-color: #14161a;
  flex-direction: row; align-items: center; justify-content: flex-end;
  padding-left: 14px; padding-right: 14px;
}
</style>

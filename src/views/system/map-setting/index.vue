<template>
  <div class="map-setting-container">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>地图设置</span>
        </div>
      </template>
      
      <el-form :model="mapForm" label-position="top" class="map-form">
        <el-form-item label="天地图 Token" prop="token">
          <el-input v-model="mapForm.token" type="password" show-password placeholder="请输入天地图 Token" />
        </el-form-item>
        <el-form-item label="API 版本" prop="apiVersion">
          <el-input v-model="mapForm.apiVersion" placeholder="请输入API版本" />
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="saveMapSettings">保存设置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getSetting, updateSingleSetting } from '@/api/setting'

// 地图设置表单
const mapForm = reactive({
  token: '',
  apiVersion: '4.0'
})

// 保存地图设置
const saveMapSettings = async () => {
  try {
    const settings = {
      tianditu_token: mapForm.token,
      tianditu_api_version: mapForm.apiVersion
    }
    for (const [key, value] of Object.entries(settings)) {
      await updateSingleSetting(key, value)
    }
    ElMessage.success('保存地图设置成功')
  } catch (error) {
    ElMessage.error('保存地图设置失败')
  }
}

// 获取地图设置
const loadMapSettings = async () => {
  try {
    // 从服务器获取
    const tokenRes = await getSetting('tianditu_token')
    const versionRes = await getSetting('tianditu_api_version')
    if (tokenRes.data && tokenRes.data.setting_value) {
      mapForm.token = typeof tokenRes.data.setting_value === 'string' ? tokenRes.data.setting_value : ''
    }
    if (versionRes.data && versionRes.data.setting_value) {
      mapForm.apiVersion = typeof versionRes.data.setting_value === 'string' ? versionRes.data.setting_value : '4.0'
    }
  } catch (error) {
    console.error('获取地图设置失败:', error)
  }
}

// 页面挂载时加载数据
onMounted(() => {
  loadMapSettings()
})
</script>

<style scoped>
.map-setting-container {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.map-form {
  margin-top: 20px;
}

.map-form .el-form-item {
  margin-bottom: 20px;
}
</style>
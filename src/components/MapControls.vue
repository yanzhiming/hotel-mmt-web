<template>
  <div class="map-control-float">
    <el-button size="small" circle @click="handleZoomIn" title="放大">
      <el-icon><Plus /></el-icon>
    </el-button>
    <el-button size="small" circle @click="handleZoomOut" title="缩小">
      <el-icon><Minus /></el-icon>
    </el-button>
    <div class="map-control-divider" />
    <el-button type="warning" size="small" circle @click="handleGeolocate" :loading="geolocating" title="定位到我的位置">
      <el-icon v-if="!geolocating"><Aim /></el-icon>
    </el-button>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Minus, Aim } from '@element-plus/icons-vue'

const props = defineProps({
  mapInstance: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['geolocate'])

const geolocating = ref(false)

const handleZoomIn = () => {
  if (props.mapInstance) {
    props.mapInstance.zoomIn()
  }
}

const handleZoomOut = () => {
  if (props.mapInstance) {
    props.mapInstance.zoomOut()
  }
}

const handleGeolocate = () => {
  if (/MicroMessenger/i.test(navigator.userAgent)) {
    ElMessage.warning('微信内置浏览器不支持定位功能，请在系统浏览器中打开使用')
    return
  }

  if (!navigator.geolocation) {
    ElMessage.error('您的浏览器不支持地理定位功能')
    return
  }

  geolocating.value = true

  navigator.geolocation.getCurrentPosition(
    (position) => {
      geolocating.value = false
      emit('geolocate', {
        lng: position.coords.longitude,
        lat: position.coords.latitude,
        accuracy: position.coords.accuracy
      })
    },
    (error) => {
      geolocating.value = false
      switch (error.code) {
        case error.PERMISSION_DENIED:
          ElMessage.warning('您拒绝了位置权限请求，请在浏览器设置中允许')
          break
        case error.POSITION_UNAVAILABLE:
          ElMessage.error('无法获取您的位置信息，请检查设备定位服务')
          break
        case error.TIMEOUT:
          ElMessage.warning('获取位置超时，请重试')
          break
        default:
          ElMessage.error('定位失败')
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  )
}
</script>

<style scoped>
.map-control-float {
  position: absolute;
  bottom: 12px;
  right: 12px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: rgba(255, 255, 255, 0.95);
  padding: 4px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.map-control-float :deep(.el-button) {
  width: 32px;
  height: 32px;
  padding: 0;
  margin: 0 !important;
}

.map-control-divider {
  height: 1px;
  background: #dcdfe6;
  margin: 2px 4px;
}
</style>


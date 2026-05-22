<template>
  <div class="map-select">
    <div class="map-select-tip">
      <el-icon>
        <MapLocation />
      </el-icon>
      <span>{{ tipText }}</span>
    </div>
    <tdt-map
      ref="mapRef"
      class="map-select-map"
      :center="mapCenter"
      :zoom="mapZoom"
      :zoomControl="false"
      :token="token"
      :style="{ height: height }"
      @click="handleMapClick"
      @init="handleMapInit"
    >
      <tdt-marker
        v-if="selectedPosition"
        :position="selectedPosition"
        :options="markerOptions"
      />
      <MapControls :map-instance="mapInstance" @geolocate="handleGeolocate" />
    </tdt-map>
    <div v-if="selectedPosition" class="map-select-coords">
      <span>已选择位置：</span>
      <span>经度: {{ selectedPosition[0] }}</span>
      <span>纬度: {{ selectedPosition[1] }}</span>
    </div>
    <div v-if="selectedAddress" class="map-select-address">
      <span>地址：</span>
      <span>{{ selectedAddress }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { MapLocation } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import MapControls from '@/components/MapControls.vue'

const props = defineProps({
  token: {
    type: String,
    default: ''
  },
  tipText: {
    type: String,
    default: '点击地图选择位置'
  },
  initialCenter: {
    type: Array,
    default: () => [116.397428, 39.90923]
  },
  initialLng: {
    type: String,
    default: ''
  },
  initialLat: {
    type: String,
    default: ''
  },
  height: {
    type: String,
    default: '400px'
  }
})

const emit = defineEmits(['select', 'cancel', 'init'])

const mapRef = ref(null)
const mapInstance = ref(null)
const selectedPosition = ref(null)
const selectedAddress = ref('')

const mapCenter = ref(props.initialCenter)

watch(() => props.initialCenter, (v) => {
  mapCenter.value = v
})

watch(() => [props.initialLng, props.initialLat], ([lng, lat]) => {
  if (lng && lat) {
    mapCenter.value = [parseFloat(lng), parseFloat(lat)]
  }
})

const mapZoom = ref(17)
const markerOptions = ref({})

const handleMapInit = (map) => {
  mapInstance.value = map
  if (window.T && window.T.Map && window.T.Size && window.T.Point) {
    try {
      markerOptions.value = {
        icon: new window.T.Map.Icon(
          'https://api.tianditu.gov.cn/img/markers/marker_red.png',
          new window.T.Size(21, 25),
          { anchor: new window.T.Point(10, 25) }
        )
      }
    } catch (error) {
      console.warn('初始化标记选项失败:', error)
      markerOptions.value = {}
    }
  }

  if (props.initialLng && props.initialLat) {
    selectedPosition.value = [parseFloat(props.initialLng), parseFloat(props.initialLat)]
  }

  emit('init', map)
}

const handleMapClick = (e) => {
  if (e && e.lnglat) {
    const lng = e.lnglat.getLng()
    const lat = e.lnglat.getLat()

    selectedPosition.value = [lng, lat]

    if (window.T && window.T.Geocoder) {
      try {
        const geocoder = new window.T.Geocoder()
        geocoder.getLocation(new window.T.LngLat(lng, lat), (result) => {
          if (result && result.address) {
            selectedAddress.value = result.address
          }
        })
      } catch (error) {
        console.warn('地理编码失败:', error)
      }
    }

    emit('select', {
      lng: lng.toFixed(6),
      lat: lat.toFixed(6),
      address: selectedAddress.value
    })
  }
}

const reset = () => {
  selectedPosition.value = null
  selectedAddress.value = ''
}

const handleGeolocate = ({ lng, lat, accuracy }) => {
  mapCenter.value = [lng, lat]
  mapZoom.value = 16
  selectedPosition.value = [lng, lat]
  ElMessage.success(`定位成功 (误差约 ${Math.round(accuracy)}米)`)
}

defineExpose({
  reset,
  mapInstance,
  selectedPosition,
  selectedAddress
})
</script>

<style scoped>
.map-select {
  width: 100%;
}

.map-select-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background-color: #e6f7ff;
  border: 1px solid #91d5ff;
  border-radius: 4px;
  margin-bottom: 12px;
  font-size: 14px;
  color: #0050b3;
}

.map-select-tip .el-icon {
  font-size: 18px;
}

.map-select-map {
  position: relative;
  width: 100%;
  height: 400px;
  border-radius: 4px;
  border: 1px solid #e0e0e0;
  margin-bottom: 12px;
  overflow: hidden;
}

.map-select-coords {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  padding: 12px;
  background-color: #f5f7fa;
  border-radius: 4px;
  font-size: 13px;
  color: #666;
}

.map-select-coords span {
  margin-right: 10px;
}

.map-select-address {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px;
  background-color: #f0f9ff;
  border-radius: 4px;
  font-size: 13px;
  color: #0050b3;
  margin-top: 8px;
}
</style>

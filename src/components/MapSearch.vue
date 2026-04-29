<template>
  <div class="map-search">
    <div class="search-container">
      <el-input v-model="keyword" placeholder="输入地址搜索" @keyup.enter="search" class="search-input" />
      <el-button type="primary" @click="search" class="search-button">搜索</el-button>
    </div>
    
    <!-- 搜索结果 -->
    <div v-if="showResult" class="result-container">
      <div class="result-header">
        <span>搜索结果：</span>
        <el-button link @click="clearResult">清空</el-button>
      </div>
      <div class="result-list">
        <div v-for="(item, index) in searchResults" :key="index" class="result-item" :class="{ 'result-item-selected': item.lng === selectedLng && item.lat === selectedLat }" @click="selectResult(item)" @mouseenter="hoverIndex = index" @mouseleave="hoverIndex = -1">
          <div class="result-item-content">
            <div class="result-item-name">{{ index + 1 }}. {{ item.name }}</div>
            <div class="result-item-address">{{ item.address }}</div>
            <div class="result-item-distance">直线距离：{{ item.distanceText }}</div>
          </div>
        </div>
      </div>
      <div class="result-pagination">
        <span class="page-info">第{{ currentPage }}/{{ pageCount }}页</span>
        <el-button-group>
          <el-button @click="firstPage" :disabled="currentPage === 1" size="small" icon="DArrowLeft" />
          <el-button @click="previousPage" :disabled="currentPage === 1" size="small" icon="ArrowLeft" />
          <el-button @click="nextPage" :disabled="currentPage === pageCount" size="small" icon="ArrowRight" />
          <el-button @click="lastPage" :disabled="currentPage === pageCount" size="small" icon="DArrowRight" />
        </el-button-group>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'

// 定义props
const props = defineProps({
  map: {
    type: Object,
    required: false,
    default: null
  },
  defaultAddress: {
    type: String,
    default: ''
  },
  selectedLng: {
    type: String,
    default: ''
  },
  selectedLat: {
    type: String,
    default: ''
  },
  searchRadius: {
    type: Number,
    default: 10000 // 默认10公里搜索范围
  },
  // 酒店坐标，用于计算搜索结果距离
  hotelLng: {
    type: String,
    default: ''
  },
  hotelLat: {
    type: String,
    default: ''
  },
  // 外部传入的搜索关键词
  searchKeyword: {
    type: String,
    default: ''
  }
})

// 定义emits
const emit = defineEmits(['select', 'search-complete'])

// 响应式数据
const keyword = ref('')
const searchResults = ref([])
const showResult = ref(false)
const total = ref(0)
const pageCount = ref(0)
const currentPage = ref(1)
const localSearch = ref(null)
const hoverIndex = ref(-1)
// 存储搜索结果标记点
const searchMarkers = ref([])

// 计算两点之间的距离（使用Haversine公式）
const calculateDistance = (lng1, lat1, lng2, lat2) => {
  if (!lng1 || !lat1 || !lng2 || !lat2) return null
  
  const rad1 = parseFloat(lat1) * Math.PI / 180
  const rad2 = parseFloat(lat2) * Math.PI / 180
  const deltaLat = rad2 - rad1
  const deltaLng = parseFloat(lng2) * Math.PI / 180 - parseFloat(lng1) * Math.PI / 180
  
  const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
            Math.cos(rad1) * Math.cos(rad2) *
            Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2)
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const earthRadius = 6371000 // 地球半径（米）
  
  return c * earthRadius
}

// 格式化距离显示
const formatDistance = (meters) => {
  if (meters === null || isNaN(meters)) return '-'
  
  if (meters < 1000) {
    return `${Math.round(meters)}米`
  } else {
    return `${(meters / 1000).toFixed(2)}公里`
  }
}

// 初始化本地搜索
const initLocalSearch = () => {
  if (window.T && props.map) {
    const config = {
      pageCapacity: 10, // 每页显示的数量
      onSearchComplete: handleSearchComplete // 接收数据的回调函数
    }
    // 创建搜索对象
    localSearch.value = new window.T.LocalSearch(props.map, config)
  }
}

// 处理搜索完成
const handleSearchComplete = (result) => {
  // 清空之前的结果
  searchResults.value = []
  
  // 根据返回类型解析搜索结果
  switch (parseInt(result.getResultType())) {
    case 1:
      // 解析点数据结果
      parsePois(result.getPois())
      break
    case 2:
      // 解析推荐城市
      ElMessage.info('请选择具体城市进行搜索')
      break
    case 3:
      // 解析行政区划边界
      ElMessage.info('已定位到行政区划')
      break
    case 4:
      // 解析建议词信息
      ElMessage.info('请选择具体的搜索建议')
      break
    case 5:
      // 解析公交信息
      ElMessage.info('已找到相关公交信息')
      break
  }
  
  // 发送搜索完成事件
  emit('search-complete', result)
}

// 解析点数据结果
const parsePois = (pois) => {
  if (pois && props.map) {
    // 清除之前的搜索标记点
    clearSearchMarkers()
    
    // 检查天地图API是否已加载
    const T = window.T
    if (!T || !T.LngLat || !T.Marker) {
      ElMessage.error('地图API未加载完成')
      return
    }
    
    searchResults.value = pois.map((item, index) => {
      const lng = item.lonlat.split(',')[0]
      const lat = item.lonlat.split(',')[1]
      
      // 计算到酒店的距离
      const distance = calculateDistance(props.hotelLng, props.hotelLat, lng, lat)
      
      // 创建红色标记点
      const lnglat = new T.LngLat(lng, lat)
      
      // 根据API版本使用不同的图标创建方式
      let marker
      if (T.Map && T.Map.Icon && T.Size && T.Point) {
        marker = new T.Marker(lnglat, {
          icon: new T.Map.Icon(
            'https://api.tianditu.gov.cn/img/markers/marker_red.png',
            new T.Size(21, 25),
            { anchor: new T.Point(10, 25) }
          )
        })
      } else {
        // 使用默认图标
        marker = new T.Marker(lnglat)
      }
      
      // 创建信息窗口（包含距离信息）
      const distanceText = formatDistance(distance)
      const winHtml = `名称:${item.name}<br/>地址:${item.address}<br/>直线距离:${distanceText}`
      const markerInfoWin = new T.InfoWindow(winHtml, { autoPan: true })
      
      // 注册点击事件
      marker.addEventListener("click", function () {
        marker.openInfoWindow(markerInfoWin)
      })
      
      // 添加到地图
      props.map.addOverLay(marker)
      
      // 保存标记点引用
      searchMarkers.value.push(marker)
      
      return {
        name: item.name,
        address: item.address,
        lng: lng,
        lat: lat,
        marker: marker,
        distance: distance,
        distanceText: distanceText
      }
    })
    
    // 更新分页信息
    total.value = localSearch.value.getCountNumber()
    pageCount.value = localSearch.value.getCountPage()
    currentPage.value = localSearch.value.getPageIndex()
    
    // 显示结果
    showResult.value = true
  }
}

// 清除搜索标记点（只清除搜索结果的标记，不影响其他覆盖物）
const clearSearchMarkers = () => {
  if (props.map && searchMarkers.value.length > 0) {
    searchMarkers.value.forEach(marker => {
      try {
        props.map.removeOverLay(marker)
      } catch (error) {
        console.warn('移除标记点失败:', error)
      }
    })
    searchMarkers.value = []
  }
}

// 搜索
const search = () => {
  if (!keyword.value) {
    ElMessage.warning('请输入搜索关键词')
    return
  }
  
  if (localSearch.value) {
    localSearch.value.search(keyword.value)
  } else {
    ElMessage.error('地图初始化失败，请刷新页面重试')
  }
}

// 选择搜索结果
const selectResult = (item) => {
  emit('select', item)
}

// 清空结果
const clearResult = () => {
  searchResults.value = []
  showResult.value = false
  clearSearchMarkers()
}

// 分页方法
const firstPage = () => {
  if (localSearch.value) {
    localSearch.value.firstPage()
  }
}

const previousPage = () => {
  if (localSearch.value) {
    localSearch.value.previousPage()
  }
}

const nextPage = () => {
  if (localSearch.value) {
    localSearch.value.nextPage()
  }
}

const lastPage = () => {
  if (localSearch.value) {
    localSearch.value.lastPage()
  }
}

// 监听地图变化
watch(() => props.map, (newMap) => {
  if (newMap) {
    initLocalSearch()
  }
}, { immediate: true })

// 监听外部传入的搜索关键词
watch(() => props.searchKeyword, (newKeyword) => {
  if (newKeyword) {
    keyword.value = newKeyword
    // 自动执行搜索
    setTimeout(() => {
      search()
    }, 100)
  }
}, { immediate: true })

// 组件挂载时初始化
onMounted(() => {
  initLocalSearch()
  // 设置默认地址
  if (props.defaultAddress) {
    keyword.value = props.defaultAddress
  }
})
</script>

<style scoped>
.map-search {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.search-container {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 8px;
  width: 100%;
}

.search-input {
  flex: 1;
  min-width: 0;
}

.search-button {
  flex-shrink: 0;
}

.result-container {
  background: white;
  border-radius: 4px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.1);
  padding: 10px;
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  font-weight: bold;
  flex-shrink: 0;
}

.result-list {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 10px;
}

.result-item {
  padding: 8px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.3s;
  display: flex;
  align-items: center;
}

.result-item:last-child {
  border-bottom: none;
}

.result-item:hover {
  background-color: #f5f7fa;
}

.result-item-selected {
  background-color: #e6f0ff;
  border-left: 3px solid #409eff;
}

.result-item-content {
  position: relative;
}

.result-item-name {
  font-weight: bold;
  margin-bottom: 4px;
}

.result-item-address {
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
}

.result-item-coords {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px dashed #e0e0e0;
}

.result-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #666;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid #f0f0f0;
  flex-shrink: 0;
}

.page-info {
  font-size: 12px;
  color: #666;
}
</style>
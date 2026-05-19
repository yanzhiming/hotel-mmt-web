<template>
  <div class="cos-upload">
    <el-upload
      ref="uploadRef"
      :http-request="customUpload"
      :file-list="fileList"
      :limit="limit"
      :accept="accept"
      :on-exceed="onExceed"
      :before-upload="beforeUpload"
      :on-remove="onRemove"
      v-bind="$attrs"
      list-type="picture-card"
    >
      <el-icon><Plus /></el-icon>
    </el-upload>

    <el-progress
      v-if="uploading"
      :percentage="progress"
      :status="progressStatus"
      style="margin-top: 8px"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { getCosAuth, getCosConfig } from '@/api/cos'
import { getImgUrl } from '@/utils/imgUrl'
import COS from 'cos-js-sdk-v5'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  limit: { type: Number, default: 9 },
  accept: { type: String, default: 'image/*' },
  folder: { type: String, default: 'mmt/' }
})

const emit = defineEmits(['update:modelValue', 'upload-success', 'upload-error'])

const uploadRef = ref(null)
const uploading = ref(false)
const progress = ref(0)
const progressStatus = ref('')

let cosInstance = null
let cosReady = ref(false)
let cosBucket = ''
let cosRegion = ''

const initCos = async () => {
  try {
    const configRes = await getCosConfig()
    const cfg = configRes.data || {}
    if (!cfg.Bucket || !cfg.Region) {
      console.warn('COS 未配置')
      return false
    }
    cosBucket = cfg.Bucket
    cosRegion = cfg.Region
    cosInstance = new COS({
      getAuthorization: async (options, callback) => {
        try {
          const res = await getCosAuth({
            method: options.Method,
            pathname: options.Pathname || '/' + options.Key,
            query: options.Query || {},
            headers: options.Headers || {}
          })
          const auth = res.data || {}
          callback({
            Authorization: auth.authorization,
            SecurityToken: auth.securityToken
          })
        } catch (e) {
          callback({ Authorization: '', SecurityToken: '' })
        }
      }
    })
    cosReady.value = true
    return true
  } catch (e) {
    console.error('COS 初始化失败:', e)
    return false
  }
}

const fileList = computed({
  get: () => (props.modelValue || []).map((url, i) => ({
    uid: i,
    name: url.split('/').pop() || `文件${i + 1}`,
    url: getImgUrl(url),
    status: 'success'
  })),
  set: (val) => {
    const urls = val.map(f => f.url || f.response?.url || '')
    emit('update:modelValue', urls.filter(Boolean))
  }
})

const beforeUpload = async (file) => {
  if (!cosReady.value) {
    const ok = await initCos()
    if (!ok) {
      ElMessage.error('COS 未配置，请联系管理员')
      return false
    }
  }
  const maxSize = 5 * 1024 * 1024
  if (file.size > maxSize) {
    ElMessage.error('文件大小不能超过 5MB')
    return false
  }
  return true
}

const customUpload = async (options) => {
  const { file, onProgress, onSuccess, onError } = options
  uploading.value = true
  progress.value = 0
  progressStatus.value = ''

  try {
    const timestamp = Date.now()
    const randomStr = Math.random().toString(36).substring(2, 8)
    const ext = file.name.split('.').pop() || 'jpg'
    const key = props.folder + timestamp + '_' + randomStr + '.' + ext

    const result = await new Promise((resolve, reject) => {
      cosInstance.putObject({
        Bucket: cosBucket,
        Region: cosRegion,
        Key: key,
        Body: file,
        onProgress: (info) => {
          onProgress({ percent: Math.round(info.percent * 100) })
          progress.value = Math.round(info.percent * 100)
        }
      }, (err, data) => {
        if (err) reject(err)
        else resolve(data)
      })
    })

    const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')
    const proxyUrl = apiBase + '/cos/proxy/' + key

    uploading.value = false
    progressStatus.value = 'success'
    emit('upload-success', proxyUrl)

    const currentUrls = [...(props.modelValue || []), proxyUrl]
    emit('update:modelValue', currentUrls)
    onSuccess({ url: proxyUrl })
  } catch (err) {
    uploading.value = false
    progressStatus.value = 'exception'
    ElMessage.error('上传失败: ' + (err.message || '未知错误'))
    emit('upload-error', err)
    onError(err)
  }
}

const onRemove = (file) => {
  const url = file.url || ''
  const newUrls = (props.modelValue || []).filter(u => u !== url)
  emit('update:modelValue', newUrls)
}

const onExceed = () => {
  ElMessage.warning(`最多只能上传 ${props.limit} 个文件`)
}

onMounted(() => {
  initCos()
})

defineExpose({ uploadRef })
</script>

<style scoped>
.cos-upload {
  width: 100%;
}
</style>

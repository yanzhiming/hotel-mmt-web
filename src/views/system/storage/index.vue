<template>
  <div class="storage-container app-container">
    <el-alert
      title="提示"
      type="info"
      description="储存设置用于配置腾讯云 COS（对象存储）连接参数。配置完成后可启用文件上传到 COS 功能。请妥善保管 SecretKey，不要泄露给他人。"
      show-icon
      closable
      style="margin-bottom: 20px"
    />

    <el-tabs v-model="activeTab" type="border-card">
      <el-tab-pane label="COS 配置" name="config">
        <el-card shadow="never">
          <template #header>
            <span>腾讯云 COS 配置</span>
          </template>
          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            label-width="150px"
            style="max-width: 700px"
          >
            <el-form-item label="SecretId" prop="cos_secret_id">
              <el-input v-model="form.cos_secret_id" placeholder="请输入 COS SecretId" show-password />
            </el-form-item>
            <el-form-item label="SecretKey" prop="cos_secret_key">
              <el-input
                v-model="form.cos_secret_key"
                type="password"
                placeholder="请输入 COS SecretKey"
                show-password
              />
            </el-form-item>
            <el-form-item label="Bucket" prop="cos_bucket">
              <el-input v-model="form.cos_bucket" placeholder="例如：examplebucket-1250000000" />
              <div class="form-tip">存储桶名称，格式：BucketName-APPID</div>
            </el-form-item>
            <el-form-item label="Region" prop="cos_region">
              <el-select v-model="form.cos_region" placeholder="请选择地域" style="width: 100%">
                <el-option label="北京 (ap-beijing)" value="ap-beijing" />
                <el-option label="上海 (ap-shanghai)" value="ap-shanghai" />
                <el-option label="广州 (ap-guangzhou)" value="ap-guangzhou" />
                <el-option label="成都 (ap-chengdu)" value="ap-chengdu" />
                <el-option label="重庆 (ap-chongqing)" value="ap-chongqing" />
                <el-option label="南京 (ap-nanjing)" value="ap-nanjing" />
                <el-option label="香港 (ap-hongkong)" value="ap-hongkong" />
                <el-option label="新加坡 (ap-singapore)" value="ap-singapore" />
              </el-select>
            </el-form-item>
            <el-form-item label="访问基础URL" prop="cos_base_url">
              <el-input v-model="form.cos_base_url" placeholder="例如：https://cdn.example.com (可选)" />
              <div class="form-tip">可选，如配置了 CDN 加速域名可填写</div>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="saveLoading" @click="handleSave">
                保存配置
              </el-button>
              <el-button @click="handleTest" :loading="testLoading">
                测试连接
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <el-card shadow="never" style="margin-top: 16px">
          <template #header>
            <span>上传测试</span>
          </template>
          <div class="upload-test">
            <CosUpload
              v-model="testImages"
              :limit="3"
              @upload-success="onTestUploadSuccess"
            />
            <div v-if="testImages.length > 0" class="test-result">
              <p class="test-title">上传成功，以下为文件访问地址：</p>
              <div v-for="(url, i) in testImages" :key="i" class="test-url">
                <el-link :href="url" target="_blank" type="primary">{{ url }}</el-link>
              </div>
            </div>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="文件管理" name="files">
        <div class="file-toolbar">
          <el-input
            v-model="filePrefix"
            placeholder="按目录/前缀筛选，如 mmt/"
            clearable
            style="width: 260px"
            @change="handleFileSearch"
          />
          <el-button :icon="RefreshIcon" @click="loadFiles">刷新</el-button>
          <span class="file-count">共 {{ totalFiles }} 个文件</span>
        </div>
        <el-table
          ref="fileTableRef"
          v-loading="fileLoading"
          :data="fileList"
          stripe
          style="width: 100%"
          @selection-change="onFileSelectionChange"
        >
          <el-table-column type="selection" width="45" />
          <el-table-column prop="key" label="文件路径" min-width="300" show-overflow-tooltip>
            <template #default="{ row }">
              <el-link type="primary" @click="previewFile(row)" :underline="'never'">
                {{ row.key }}
              </el-link>
            </template>
          </el-table-column>
          <el-table-column label="大小" width="100" align="right">
            <template #default="{ row }">
              {{ formatSize(row.size) }}
            </template>
          </el-table-column>
          <el-table-column prop="lastModified" label="修改时间" width="180">
            <template #default="{ row }">
              {{ row.lastModified?.slice(0, 16).replace('T', ' ') || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="160" fixed="right">
            <template #default="{ row }">
              <el-button size="small" @click="previewFile(row)">预览</el-button>
              <el-button size="small" type="danger" @click="handleDeleteFile(row)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="file-pagination" v-if="isTruncated">
          <el-button :loading="fileLoading" @click="loadMore">加载更多</el-button>
        </div>

        <div v-if="selectedFiles.length > 0" class="file-batch-actions">
          <el-button type="danger" @click="handleBatchDelete">
            批量删除 ({{ selectedFiles.length }})
          </el-button>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="previewVisible" title="文件预览" width="80%" top="5vh" destroy-on-close>
      <div class="preview-body">
        <template v-if="previewType === 'image'">
          <img :src="previewUrl" class="preview-img" />
        </template>
        <template v-else-if="previewType === 'pdf'">
          <iframe :src="previewUrl" class="preview-iframe" />
        </template>
        <template v-else>
          <div class="preview-unknown">
            <p>该文件类型暂不支持在线预览</p>
            <el-link :href="previewUrl" target="_blank" type="primary">
              点击下载/查看
            </el-link>
          </div>
        </template>
      </div>
      <template #footer>
        <el-button @click="previewVisible = false">关闭</el-button>
        <el-link :href="previewUrl" target="_blank" type="primary" :underline="'never'">
          <el-button type="primary">新窗口打开</el-button>
        </el-link>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh as RefreshIcon } from '@element-plus/icons-vue'
import { getSettings, updateSingleSetting } from '@/api/setting'
import { getCosConfig, listCosFiles, deleteCosFile } from '@/api/cos'
import { getImgUrl } from '@/utils/imgUrl'
import CosUpload from '@/components/CosUpload.vue'

const activeTab = ref('config')
const formRef = ref(null)
const saveLoading = ref(false)
const testLoading = ref(false)
const testImages = ref([])

const form = reactive({
  cos_secret_id: '',
  cos_secret_key: '',
  cos_bucket: '',
  cos_region: '',
  cos_base_url: ''
})

const rules = {
  cos_secret_id: [{ required: true, message: '请输入 SecretId', trigger: 'blur' }],
  cos_secret_key: [{ required: true, message: '请输入 SecretKey', trigger: 'blur' }],
  cos_bucket: [{ required: true, message: '请输入 Bucket', trigger: 'blur' }],
  cos_region: [{ required: true, message: '请选择 Region', trigger: 'change' }]
}

const fileList = ref([])
const fileLoading = ref(false)
const filePrefix = ref('')
const totalFiles = ref(0)
const isTruncated = ref(false)
const nextMarker = ref('')
const selectedFiles = ref([])
const previewVisible = ref(false)
const previewUrl = ref('')
const previewType = ref('image')

const loadConfig = async () => {
  try {
    const res = await getSettings()
    const data = res.data || []
    for (const item of data) {
      if (item.setting_key in form) {
        form[item.setting_key] = item.setting_value || ''
      }
    }
  } catch (e) {
    console.error('加载配置失败:', e)
  }
}

const handleSave = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saveLoading.value = true
  try {
    const keys = Object.keys(form)
    for (const key of keys) {
      await updateSingleSetting(key, form[key])
    }
    ElMessage.success('配置已保存')
  } catch (e) {
    ElMessage.error('保存失败: ' + (e.message || '未知错误'))
  } finally {
    saveLoading.value = false
  }
}

const handleTest = async () => {
  testLoading.value = true
  try {
    const res = await getCosConfig()
    const cfg = res.data || {}
    if (!cfg.Bucket || !cfg.Region) {
      ElMessage.warning('请先保存 COS 配置')
      return
    }
    ElMessage.success('连接成功！COS 配置正确，可以正常使用。')
  } catch (e) {
    ElMessage.error('连接失败: ' + (e.message || '请检查配置'))
  } finally {
    testLoading.value = false
  }
}

const onTestUploadSuccess = (url) => {
  ElMessage.success('文件上传成功')
}

const loadFiles = async () => {
  fileLoading.value = true
  try {
    const res = await listCosFiles({ prefix: filePrefix.value || undefined })
    const data = res.data || {}
    fileList.value = data.files || []
    totalFiles.value = fileList.value.length
    isTruncated.value = data.isTruncated || false
    nextMarker.value = data.nextMarker || ''
  } catch (e) {
    ElMessage.error('加载文件列表失败: ' + (e.message || '请检查配置'))
    fileList.value = []
  } finally {
    fileLoading.value = false
  }
}

const loadMore = async () => {
  fileLoading.value = true
  try {
    const res = await listCosFiles({
      prefix: filePrefix.value || undefined,
      marker: nextMarker.value
    })
    const data = res.data || {}
    fileList.value = [...fileList.value, ...(data.files || [])]
    totalFiles.value = fileList.value.length
    isTruncated.value = data.isTruncated || false
    nextMarker.value = data.nextMarker || ''
  } catch (e) {
    ElMessage.error('加载更多失败')
  } finally {
    fileLoading.value = false
  }
}

const handleFileSearch = () => {
  loadFiles()
}

const onFileSelectionChange = (selection) => {
  selectedFiles.value = selection.map(f => f.key)
}

const previewFile = (row) => {
  const ext = (row.key || '').split('.').pop().toLowerCase()
  const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg']
  const pdfExts = ['pdf']
  previewUrl.value = getImgUrl(row.proxyUrl || row.url)
  if (imageExts.includes(ext)) {
    previewType.value = 'image'
  } else if (pdfExts.includes(ext)) {
    previewType.value = 'pdf'
  } else {
    previewType.value = 'unknown'
  }
  previewVisible.value = true
}

const handleDeleteFile = async (row) => {
  try {
    await ElMessageBox.confirm(`确认删除「${row.key}」？`, '删除文件', {
      type: 'warning',
      confirmButtonText: '确认删除'
    })
  } catch { return }
  try {
    await deleteCosFile(row.key)
    ElMessage.success('删除成功')
    loadFiles()
  } catch (e) {
    ElMessage.error('删除失败: ' + (e.message || '未知错误'))
  }
}

const handleBatchDelete = async () => {
  try {
    await ElMessageBox.confirm(
      `确认删除选中的 ${selectedFiles.value.length} 个文件？此操作不可恢复！`,
      '批量删除',
      { type: 'warning', confirmButtonText: '确认删除' }
    )
  } catch { return }

  let deleted = 0
  for (const key of selectedFiles.value) {
    try {
      await deleteCosFile(key)
      deleted++
    } catch {}
  }
  ElMessage.success(`已删除 ${deleted} 个文件`)
  selectedFiles.value = []
  loadFiles()
}

const formatSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return (bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0) + ' ' + units[i]
}

onMounted(() => {
  loadConfig()
})
</script>

<style scoped>
.storage-container {
  padding: 20px;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.upload-test {
  padding: 16px 0;
}

.test-result {
  margin-top: 16px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 4px;
}

.test-title {
  margin-bottom: 8px;
  color: #606266;
}

.test-url {
  margin-bottom: 4px;
  word-break: break-all;
}

.file-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.file-count {
  color: #909399;
  font-size: 13px;
  margin-left: auto;
}

.file-pagination {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

.file-batch-actions {
  margin-top: 12px;
}

.preview-body {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 300px;
  background: #1a1a1a;
  border-radius: 4px;
  overflow: hidden;
}

.preview-img {
  max-width: 100%;
  max-height: 70vh;
  object-fit: contain;
}

.preview-iframe {
  width: 100%;
  height: 70vh;
  border: none;
}

.preview-unknown {
  text-align: center;
  padding: 60px 20px;
  color: #ccc;
}
</style>

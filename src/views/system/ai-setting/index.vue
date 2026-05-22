<template>
  <div class="ai-setting-container">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>AI设置</span>
        </div>
      </template>
      
      <!-- Tab栏 -->
      <el-tabs v-model="activeTab">
        <!-- AI基础信息设置 -->
        <el-tab-pane label="AI基础信息设置" name="basic">
          <el-form :model="basicForm" label-position="top" class="basic-form">
            <el-form-item label="API Key" prop="apiKey">
              <el-input v-model="basicForm.apiKey" type="password" show-password placeholder="请输入DeepSeek API Key" />
            </el-form-item>
            <el-form-item label="API Base URL" prop="apiBaseUrl">
              <el-input v-model="basicForm.apiBaseUrl" placeholder="请输入API Base URL" />
            </el-form-item>
            <el-form-item label="模型名称" prop="modelName">
              <el-input v-model="basicForm.modelName" placeholder="请输入模型名称" />
            </el-form-item>
            <el-form-item label="温度参数" prop="temperature">
              <el-slider v-model="basicForm.temperature" :min="0" :max="1" :step="0.1" />
            </el-form-item>
            <el-form-item label="最大 tokens" prop="maxTokens">
              <el-input-number v-model="basicForm.maxTokens" :min="1" :max="4096" />
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="saveBasicSettings">保存设置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>


        

        
        <!-- AI提示词设置 -->
        <el-tab-pane label="AI提示词设置" name="prompt">
          <div class="prompt-setting">
            <!-- 头部区域：搜索和新增按钮 -->
            <div class="prompt-header">
              <el-form :inline="true" :model="searchForm" label-position="top" class="search-form">
                <el-form-item label="提示词名称">
                  <el-input v-model="searchForm.name" placeholder="请输入提示词名称" style="width: 200px" />
                </el-form-item>
                <el-form-item label="状态">
                  <el-select v-model="searchForm.status" placeholder="请选择状态" style="width: 120px">
                    <el-option label="启用" :value="1" />
                    <el-option label="禁用" :value="0" />
                  </el-select>
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="handleSearch">搜索</el-button>
                  <el-button @click="resetSearch">重置</el-button>
                </el-form-item>
              </el-form>
              <el-button type="primary" @click="handleAdd" plain>
                <el-icon><Plus /></el-icon>
                新增提示词
              </el-button>
            </div>
            
            <!-- 提示词列表 -->
            <el-table :data="promptList" style="width: 100%" border>
              <el-table-column prop="id" label="ID" width="80" />
              <el-table-column prop="name" label="提示词名称" min-width="150" />
              <el-table-column prop="content" label="提示词内容" min-width="400">
                <template #default="scope">
                  <el-tooltip :content="scope.row.content" placement="top">
                    <div class="content-text">{{ scope.row.content }}</div>
                  </el-tooltip>
                </template>
              </el-table-column>
              <el-table-column prop="status" label="状态" width="100">
                <template #default="scope">
                  <el-switch
                    v-model="scope.row.status"
                    :active-value="1"
                    :inactive-value="0"
                    @change="handleStatusChange(scope.row)"
                    :disabled="!hasPermission('system:ai:status')"
                  />
                </template>
              </el-table-column>
              <el-table-column prop="create_time" label="创建时间" width="180" />
              <el-table-column label="操作" width="200" fixed="right">
                <template #default="scope">
                  <el-button
                    type="primary"
                    size="small"
                    @click="handleEdit(scope.row)"
                    :disabled="!hasPermission('system:ai:edit')"
                  >
                    编辑
                  </el-button>
                  <el-button
                    type="danger"
                    size="small"
                    @click="handleDelete(scope.row.id)"
                    :disabled="!hasPermission('system:ai:delete')"
                  >
                    删除
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
            
            <!-- 分页 -->
            <div class="pagination-container">
              <el-pagination
                v-model:current-page="pagination.page"
                v-model:page-size="pagination.limit"
                :page-sizes="[10, 20, 50, 100]"
                :total="pagination.total"
                size="small"
                layout="total, sizes, prev, pager, next"
                @size-change="handleSizeChange"
                @current-change="handleCurrentChange"
              />
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
    
    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogType === 'add' ? '新增提示词' : '编辑提示词'"
      width="600px"
    >
      <el-form
        :model="formData"
        :rules="rules"
        ref="formRef"
        label-position="top"
      >
        <el-form-item label="提示词名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入提示词名称" />
        </el-form-item>
        <el-form-item label="提示词内容" prop="content">
          <el-input
            v-model="formData.content"
            type="textarea"
            :rows="6"
            placeholder="请输入提示词内容"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="formData.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  getPromptList,
  createPrompt,
  updatePrompt,
  deletePrompt,
  togglePromptStatus,
  getAISettings,
  saveAISettings
} from '@/api/ai'
import { getSetting, updateSingleSetting } from '@/api/setting'
import { useUserStore } from '@/store/user'

// 权限检查
const userStore = useUserStore()
const hasPermission = (key) => {
  return userStore.hasPermission(key)
}

// 当前激活的tab
const activeTab = ref('basic')

// AI基础设置表单
const basicForm = reactive({
  apiKey: '',
  apiBaseUrl: 'https://api.deepseek.com',
  modelName: 'deepseek-chat',
  temperature: 0.7,
  maxTokens: 1024
})





// 搜索表单
const searchForm = reactive({
  name: '',
  status: ''
})

// 分页信息
const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

// 提示词列表
const promptList = ref([])

// 对话框状态
const dialogVisible = ref(false)
const dialogType = ref('add')
const formRef = ref(null)

// 表单数据
const formData = reactive({
  name: '',
  content: '',
  status: 1
})

// 表单验证规则
const rules = {
  name: [
    { required: true, message: '请输入提示词名称', trigger: 'blur' },
    { max: 100, message: '提示词名称不能超过100个字符', trigger: 'blur' }
  ],
  content: [
    { required: true, message: '请输入提示词内容', trigger: 'blur' }
  ]
}

// 保存AI基础设置
const saveBasicSettings = async () => {
  try {
    await saveAISettings(basicForm)
    ElMessage.success('保存设置成功')
  } catch (error) {
    ElMessage.error('保存设置失败')
  }
}



// 获取AI设置
const loadAISettings = async () => {
  try {
    const res = await getAISettings()
    Object.assign(basicForm, res.data)
  } catch (error) {
    console.error('获取AI设置失败:', error)
  }
}



// 获取提示词列表
const loadPromptList = async () => {
  try {
    const params = {
      ...searchForm,
      page: pagination.page,
      limit: pagination.limit
    }
    const res = await getPromptList(params)
    console.log('getPromptList response:', res)
    // 确保status字段是数字类型
    promptList.value = res.data.list.map(item => ({
      ...item,
      status: parseInt(item.status)
    }))
    pagination.total = res.data.total
    console.log('promptList:', promptList.value)
  } catch (error) {
    console.error('获取提示词列表失败:', error)
    ElMessage.error('获取提示词列表失败')
  }
}

// 搜索
const handleSearch = () => {
  pagination.page = 1
  loadPromptList()
}

// 重置搜索
const resetSearch = () => {
  searchForm.name = ''
  searchForm.status = ''
  pagination.page = 1
  loadPromptList()
}

// 分页大小变化
const handleSizeChange = (size) => {
  pagination.limit = size
  loadPromptList()
}

// 当前页码变化
const handleCurrentChange = (current) => {
  pagination.page = current
  loadPromptList()
}

// 新增提示词
const handleAdd = () => {
  dialogType.value = 'add'
  formData.name = ''
  formData.content = ''
  formData.status = 1
  dialogVisible.value = true
}

// 编辑提示词
const handleEdit = (row) => {
  dialogType.value = 'edit'
  formData.id = row.id
  formData.name = row.name
  formData.content = row.content
  formData.status = parseInt(row.status)
  dialogVisible.value = true
}

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (dialogType.value === 'add') {
          await createPrompt(formData)
          ElMessage.success('新增提示词成功')
        } else {
          await updatePrompt(formData.id, formData)
          ElMessage.success('编辑提示词成功')
        }
        dialogVisible.value = false
        loadPromptList()
      } catch (error) {
        ElMessage.error('操作失败')
      }
    }
  })
}

// 删除提示词
const handleDelete = async (id) => {
  try {
    await ElMessageBox.confirm('确定要删除这个提示词吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await deletePrompt(id)
    ElMessage.success('删除提示词成功')
    loadPromptList()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

// 状态切换
const handleStatusChange = async (row) => {
  try {
    await togglePromptStatus(row.id, row.status)
    ElMessage.success('状态更新成功')
  } catch (error) {
    // 恢复原来的状态
    row.status = row.status === 1 ? 0 : 1
    ElMessage.error('状态更新失败')
  }
}

// 页面挂载时加载数据
onMounted(() => {
  loadAISettings()
  loadPromptList()
})
</script>

<style scoped>
.ai-setting-container {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.basic-form {
  margin-top: 20px;
}

.basic-form .el-form-item {
  margin-bottom: 20px;
}

.prompt-setting {
  margin-top: 20px;
}

.prompt-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 10px;
}

.search-form {
  margin-bottom: 0;
}

.content-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 768px) {
  .pagination-container {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .pagination-container :deep(.el-pagination) {
    flex-wrap: wrap;
    justify-content: center;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}
</style>
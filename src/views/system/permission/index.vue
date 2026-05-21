<template>
  <div class="app-container">
    <div class="toolbar">
      <el-button type="primary" icon="Plus" @click="handleAdd()" v-permission="'system:permission:add'">新增权限</el-button>
      <el-button @click="toggleExpand">{{ expandAll ? '全部折叠' : '全部展开' }}</el-button>
    </div>

    <el-card shadow="never">
      <el-table
        ref="tableRef"
        :data="tableData"
        v-loading="loading"
        row-key="id"
        border
        :default-expand-all="expandAll"
        :tree-props="{ children: 'children' }"
      >
        <el-table-column prop="name" label="权限名称" min-width="180" />
        <el-table-column label="图标" width="70" align="center">
          <template #default="{ row }">
            <el-icon v-if="row.icon"><component :is="row.icon" /></el-icon>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="90" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.type === 'directory'" type="warning" size="small">目录</el-tag>
            <el-tag v-else-if="row.type === 'menu'" type="success" size="small">菜单</el-tag>
            <el-tag v-else type="info" size="small">按钮</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="permission_key" label="权限标识" min-width="180" />
        <el-table-column prop="path" label="路由路径" width="150" />
        <el-table-column prop="component" label="组件路径" width="180" />
        <el-table-column prop="sort" label="排序" width="70" align="center" />
        <el-table-column label="可见" width="70" align="center">
          <template #default="{ row }">
            <el-tag :type="row.visible === 1 ? 'success' : 'info'" size="small">{{ row.visible === 1 ? '是' : '否' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="70" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">{{ row.status === 1 ? '启用' : '禁用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleAdd(row)" v-if="row.type !== 'button'" v-permission="'system:permission:add'">新增</el-button>
            <el-button link type="primary" @click="handleEdit(row)" v-permission="'system:permission:edit'">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)" v-permission="'system:permission:delete'">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog align-center :title="dialogTitle" v-model="dialogVisible" width="560px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="90px">
        <el-form-item label="上级权限">
          <el-tree-select
            v-model="form.parentId"
            :data="parentOptions"
            :props="{ children: 'children', label: 'name', value: 'id' }"
            placeholder="顶级权限"
            clearable
            check-strictly
            default-expand-all
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="权限类型" prop="type">
          <el-radio-group v-model="form.type">
            <el-radio value="directory">目录</el-radio>
            <el-radio value="menu">菜单</el-radio>
            <el-radio value="button">按钮</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="权限名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入权限名称" />
        </el-form-item>
        <el-form-item label="权限标识" v-if="form.type === 'button' || form.type === 'menu'">
          <el-input v-model="form.permissionKey" placeholder="如: system:user:add" />
        </el-form-item>
        <el-form-item label="路由路径" v-if="form.type !== 'button'">
          <el-input v-model="form.path" placeholder="如: /system 或 user" />
        </el-form-item>
        <el-form-item label="组件路径" v-if="form.type === 'menu'">
          <el-input v-model="form.component" placeholder="如: system/user/index" />
        </el-form-item>
        <el-form-item label="图标" v-if="form.type !== 'button'">
          <el-input v-model="form.icon" placeholder="Element Plus 图标名称" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="可见" v-if="form.type !== 'button'">
          <el-radio-group v-model="form.visible">
            <el-radio :value="1">显示</el-radio>
            <el-radio :value="0">隐藏</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { getPermissionList, createPermission, updatePermission, deletePermission } from '@/api/permission'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const submitLoading = ref(false)
const tableData = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref(null)
const expandAll = ref(true)
const tableRef = ref(null)

const form = reactive({
  id: null,
  parentId: 0,
  name: '',
  type: 'directory',
  path: '',
  component: '',
  permissionKey: '',
  icon: '',
  sort: 0,
  visible: 1,
  status: 1
})

const formRules = {
  name: [{ required: true, message: '请输入权限名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择权限类型', trigger: 'change' }]
}

const parentOptions = computed(() => {
  return [{ id: 0, name: '顶级权限', children: tableData.value }]
})

const getList = async () => {
  loading.value = true
  try {
    const res = await getPermissionList()
    tableData.value = res.data
  } finally {
    loading.value = false
  }
}

const toggleExpand = () => {
  expandAll.value = !expandAll.value
  // 需要重新加载来切换展开状态
  getList()
}

const resetForm = () => {
  form.id = null; form.parentId = 0; form.name = ''; form.type = 'directory'
  form.path = ''; form.component = ''; form.permissionKey = ''; form.icon = ''
  form.sort = 0; form.visible = 1; form.status = 1
}

const handleAdd = (row) => {
  resetForm()
  dialogTitle.value = '新增权限'
  if (row) {
    form.parentId = row.id
    if (row.type === 'directory') form.type = 'menu'
    else if (row.type === 'menu') form.type = 'button'
  }
  dialogVisible.value = true
}

const handleEdit = (row) => {
  resetForm()
  dialogTitle.value = '编辑权限'
  form.id = row.id
  form.parentId = row.parent_id
  form.name = row.name
  form.type = row.type
  form.path = row.path
  form.component = row.component
  form.permissionKey = row.permission_key
  form.icon = row.icon
  form.sort = row.sort
  form.visible = row.visible
  form.status = row.status
  dialogVisible.value = true
}

const handleSubmit = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    if (form.id) {
      await updatePermission(form.id, form)
      ElMessage.success('更新成功')
    } else {
      await createPermission(form)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    getList()
  } finally {
    submitLoading.value = false
  }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm(`确定删除权限 "${row.name}" 吗？`, '提示', { type: 'warning' })
  await deletePermission(row.id)
  ElMessage.success('删除成功')
  getList()
}

onMounted(() => getList())
</script>

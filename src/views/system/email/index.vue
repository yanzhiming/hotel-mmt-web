<template>
  <div class="app-container">
    <el-card shadow="never">
      <el-tabs v-model="activeTab" type="border-card">
        <!-- Tab 1: SMTP 配置 -->
        <el-tab-pane label="SMTP 邮件配置" name="smtp">
          <div class="tab-content">
            <el-form ref="smtpFormRef" :model="smtpForm" :rules="smtpRules" label-position="top" size="default">
              <el-row :gutter="20">
                <el-col :xs="24" :sm="12">
                  <el-form-item label="SMTP 主机" prop="host">
                    <el-input v-model="smtpForm.host" placeholder="如 smtp.qq.com" />
                  </el-form-item>
                </el-col>
                <el-col :xs="24" :sm="6">
                  <el-form-item label="端口" prop="port">
                    <el-input-number v-model="smtpForm.port" :min="1" :max="65535" controls-position="right" style="width:100%" />
                  </el-form-item>
                </el-col>
                <el-col :xs="24" :sm="6">
                  <el-form-item label="加密方式" prop="secure">
                    <el-select v-model="smtpForm.secure" style="width:100%">
                      <el-option label="SSL/TLS (465)" :value="true" />
                      <el-option label="STARTTLS (587)" :value="false" />
                    </el-select>
                  </el-form-item>
                </el-col>
              </el-row>

              <el-row :gutter="20">
                <el-col :xs="24" :sm="12">
                  <el-form-item label="发件账号" prop="user">
                    <el-input v-model="smtpForm.user" placeholder="邮箱地址，如 admin@qq.com" />
                  </el-form-item>
                </el-col>
                <el-col :xs="24" :sm="12">
                  <el-form-item label="授权码/密码" prop="pass">
                    <el-input v-model="smtpForm.pass" type="password" show-password placeholder="留空则不修改已有密码" />
                  </el-form-item>
                </el-col>
              </el-row>

              <el-row :gutter="20">
                <el-col :xs="24" :sm="12">
                  <el-form-item label="发件人名称" prop="fromName">
                    <el-input v-model="smtpForm.fromName" placeholder="显示在邮件中的名称" />
                  </el-form-item>
                </el-col>
                <el-col :xs="24" :sm="12">
                  <el-form-item label="发件人地址" prop="fromAddress">
                    <el-input v-model="smtpForm.fromAddress" placeholder="默认使用发件账号地址" />
                  </el-form-item>
                </el-col>
              </el-row>

              <el-form-item>
                <div class="smtp-buttons">
                  <el-button type="primary" @click="handleSaveSmtp" :loading="smtpSaving">保存配置</el-button>
                  <el-button @click="handleTestSmtp" :loading="smtpTesting" :disabled="!smtpForm.host || !smtpForm.user">
                    测试连接
                  </el-button>
                  <el-button @click="handleSendTestEmail" :loading="testEmailSending" :disabled="!smtpForm.host || !smtpForm.user">
                    发送测试邮件
                  </el-button>
                </div>
              </el-form-item>
            </el-form>

            <!-- 发送测试邮件对话框 -->
            <el-dialog align-center v-model="testEmailVisible" title="发送测试邮件" width="calc(100vw - 32px)" max-width="450px" destroy-on-close>
              <el-form :model="testEmailForm" label-position="top">
                <el-form-item label="收件人" required>
                  <el-input v-model="testEmailForm.to" placeholder="请输入接收测试邮件的邮箱地址" />
                </el-form-item>
              </el-form>
              <template #footer>
                <el-button @click="testEmailVisible = false">取消</el-button>
                <el-button type="primary" @click="confirmSendTestEmail" :loading="testEmailSending">发送</el-button>
              </template>
            </el-dialog>
          </div>
        </el-tab-pane>

        <!-- Tab 2: 邮件模板 -->
        <el-tab-pane label="邮件模板管理" name="templates">
          <div class="tab-content">
            <el-tabs v-model="templateTab" class="template-tabs">
              <el-tab-pane label="注册欢迎邮件" name="register">
                <template #label>
                  <el-icon><Message /></el-icon> 注册欢迎邮件
                </template>
                <div class="template-editor">
                  <el-form :model="registerTemplate" label-position="top">
                    <el-form-item label="邮件主题">
                      <el-input v-model="registerTemplate.subject" />
                    </el-form-item>
                    <el-form-item label="邮件内容">
                      <div class="editor-toolbar">
                        <span class="tip-text">可用变量：${username}, ${nickname}, ${loginTime}, ${siteUrl}</span>
                        <el-button size="small" text type="primary" @click="previewTemplate('register')">预览效果</el-button>
                      </div>
                      <el-input
                        v-model="registerTemplate.content"
                        type="textarea"
                        :rows="rows"
                        class="html-editor"
                        placeholder="支持 HTML 格式"
                      />
                    </el-form-item>
                    <el-form-item>
                      <el-button type="primary" @click="handleSaveTemplate('register')" :loading="savingTemplate === 'register'">保存模板</el-button>
                    </el-form-item>
                  </el-form>
                </div>
              </el-tab-pane>

              <el-tab-pane label="找回密码邮件" name="forgot_password">
                <template #label>
                  <el-icon><Key /></el-icon> 找回密码邮件
                </template>
                <div class="template-editor">
                  <el-form :model="forgotTemplate" label-position="top">
                    <el-form-item label="邮件主题">
                      <el-input v-model="forgotTemplate.subject" />
                    </el-form-item>
                    <el-form-item label="邮件内容">
                      <div class="editor-toolbar">
                        <span class="tip-text">可用变量：${username}, ${nickname}, ${code}, ${siteUrl}</span>
                        <el-button size="small" text type="primary" @click="previewTemplate('forgot_password')">预览效果</el-button>
                      </div>
                      <el-input
                        v-model="forgotTemplate.content"
                        type="textarea"
                        :rows="rows"
                        class="html-editor"
                        placeholder="支持 HTML 格式"
                      />
                    </el-form-item>
                    <el-form-item>
                      <el-button type="primary" @click="handleSaveTemplate('forgot_password')" :loading="savingTemplate === 'forgot_password'">保存模板</el-button>
                    </el-form-item>
                  </el-form>
                </div>
              </el-tab-pane>

              <el-tab-pane label="重置密码邮件" name="admin_reset_password">
                <template #label>
                  <el-icon><Key /></el-icon> 重置密码邮件
                </template>
                <div class="template-editor">
                  <el-form :model="resetPasswordTemplate" label-position="top">
                    <el-form-item label="邮件主题">
                      <el-input v-model="resetPasswordTemplate.subject" />
                    </el-form-item>
                    <el-form-item label="邮件内容">
                      <div class="editor-toolbar">
                        <span class="tip-text">可用变量：${username}, ${nickname}, ${resetTime}, ${newPassword}, ${siteUrl}</span>
                        <el-button size="small" text type="primary" @click="previewTemplate('admin_reset_password')">预览效果</el-button>
                      </div>
                      <el-input
                        v-model="resetPasswordTemplate.content"
                        type="textarea"
                        :rows="rows"
                        class="html-editor"
                        placeholder="支持 HTML 格式"
                      />
                    </el-form-item>
                    <el-form-item>
                      <el-button type="primary" @click="handleSaveTemplate('admin_reset_password')" :loading="savingTemplate === 'admin_reset_password'">保存模板</el-button>
                    </el-form-item>
                  </el-form>
                </div>
              </el-tab-pane>

              <el-tab-pane label="新增用户邮件" name="create_user">
                <template #label>
                  <el-icon><User /></el-icon> 新增用户邮件
                </template>
                <div class="template-editor">
                  <el-form :model="createUserTemplate" label-position="top">
                    <el-form-item label="邮件主题">
                      <el-input v-model="createUserTemplate.subject" />
                    </el-form-item>
                    <el-form-item label="邮件内容">
                      <div class="editor-toolbar">
                        <span class="tip-text">可用变量：${username}, ${nickname}, ${password}, ${createTime}, ${siteUrl}</span>
                        <el-button size="small" text type="primary" @click="previewTemplate('create_user')">预览效果</el-button>
                      </div>
                      <el-input
                        v-model="createUserTemplate.content"
                        type="textarea"
                        :rows="rows"
                        class="html-editor"
                        placeholder="支持 HTML 格式"
                      />
                    </el-form-item>
                    <el-form-item>
                      <el-button type="primary" @click="handleSaveTemplate('create_user')" :loading="savingTemplate === 'create_user'">保存模板</el-button>
                    </el-form-item>
                  </el-form>
                </div>
              </el-tab-pane>
            </el-tabs>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- 预览对话框 -->
    <el-dialog align-center v-model="previewVisible" title="邮件预览" width="calc(100vw - 32px)" max-width="700px" destroy-on-close>
      <div class="email-preview" v-html="previewContent"></div>
      <template #footer>
        <el-button @click="previewVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import { Message, Key, User } from '@element-plus/icons-vue'
import {
  getSmtpConfig,
  saveSmtpConfig,
  testSmtp,
  getEmailTemplates,
  saveEmailTemplate,
  sendTestEmail
} from '@/api/email'

const activeTab = ref('smtp')
const templateTab = ref('register')

const smtpFormRef = ref(null)
const smtpSaving = ref(false)
const smtpTesting = ref(false)

const smtpForm = reactive({
  host: '',
  port: 465,
  secure: true,
  user: '',
  pass: '',
  fromName: '',
  fromAddress: ''
})

const smtpRules = {
  host: [{ required: true, message: '请输入SMTP主机地址', trigger: 'blur' }],
  port: [{ required: true, message: '请输入端口号', trigger: 'blur' }],
  user: [{ required: true, message: '请输入发件账号', trigger: 'blur' }]
}

const registerTemplate = reactive({ subject: '', content: '' })
const forgotTemplate = reactive({ subject: '', content: '' })
const resetPasswordTemplate = reactive({ subject: '', content: '' })
const createUserTemplate = reactive({ subject: '', content: '' })
const savingTemplate = ref('')
const rows = ref(window.innerWidth < 640 ? 8 : 10)

const checkScreen = () => {
  rows.value = window.innerWidth < 640 ? 8 : 10
}

const testEmailVisible = ref(false)
const testEmailSending = ref(false)
const testEmailForm = reactive({ to: '' })

const previewVisible = ref(false)
const previewContent = ref('')

const loadSmtpConfig = async () => {
  try {
    const res = await getSmtpConfig()
    const data = res.data
    Object.assign(smtpForm, {
      host: data.host || '',
      port: data.port || 465,
      secure: data.secure !== false && data.secure !== 'false',
      user: data.user || '',
      pass: '',
      fromName: data.fromName || '',
      fromAddress: data.fromAddress || ''
    })
  } catch (e) {
    /* ignore */
  }
}

const loadTemplates = async () => {
  try {
    const res = await getEmailTemplates()
    const templates = res.data
    if (templates.register) {
      registerTemplate.subject = templates.register.subject || ''
      registerTemplate.content = templates.register.content || ''
    }
    if (templates.forgot_password) {
      forgotTemplate.subject = templates.forgot_password.subject || ''
      forgotTemplate.content = templates.forgot_password.content || ''
    }
    if (templates.admin_reset_password) {
      resetPasswordTemplate.subject = templates.admin_reset_password.subject || ''
      resetPasswordTemplate.content = templates.admin_reset_password.content || ''
    }
    if (templates.create_user) {
      createUserTemplate.subject = templates.create_user.subject || ''
      createUserTemplate.content = templates.create_user.content || ''
    }
  } catch (e) {
    /* ignore */
  }
}

const handleSaveSmtp = async () => {
  const valid = await smtpFormRef.value?.validate().catch(() => false)
  if (!valid) return

  smtpSaving.value = true
  try {
    await saveSmtpConfig({ ...smtpForm })
    ElMessage.success('SMTP配置保存成功')
  } catch (e) {
    /* error handled by request interceptor */
  } finally {
    smtpSaving.value = false
  }
}

const handleTestSmtp = async () => {
  smtpTesting.value = true
  try {
    await testSmtp()
    ElMessage.success('SMTP连接成功！邮件服务可用')
  } catch (e) {
    /* error handled by request interceptor */
  } finally {
    smtpTesting.value = false
  }
}

const handleSendTestEmail = () => {
  testEmailForm.to = ''
  testEmailVisible.value = true
}

const confirmSendTestEmail = async () => {
  if (!testEmailForm.to) {
    ElMessage.warning('请输入收件人邮箱')
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmailForm.to)) {
    ElMessage.warning('邮箱格式不正确')
    return
  }

  testEmailSending.value = true
  try {
    await sendTestEmail({ to: testEmailForm.to })
    ElMessage.success(`测试邮件已发送至 ${testEmailForm.to}，请查收`)
    testEmailVisible.value = false
  } catch (e) {
    /* error handled */
  } finally {
    testEmailSending.value = false
  }
}

const handleSaveTemplate = async (type) => {
  savingTemplate.value = type
  try {
    let template
    switch (type) {
      case 'register':
        template = { ...registerTemplate }
        break
      case 'forgot_password':
        template = { ...forgotTemplate }
        break
      case 'admin_reset_password':
        template = { ...resetPasswordTemplate }
        break
      case 'create_user':
        template = { ...createUserTemplate }
        break
      default:
        return
    }
    await saveEmailTemplate(type, template)
    ElMessage.success('模板保存成功')
  } catch (e) {
    /* error handled */
  } finally {
    savingTemplate.value = ''
  }
}

const previewTemplate = (type) => {
  let content
  const siteUrl = 'https://mmt.atour.life'
  switch (type) {
    case 'register':
      content = registerTemplate.content
        .replace(/\$\{username\}/g, '<strong>zhangsan</strong>')
        .replace(/\$\{nickname\}/g, '<strong>张三</strong>')
        .replace(/\$\{loginTime\}/g, new Date().toLocaleString('zh-CN'))
        .replace(/\$\{siteUrl\}/g, siteUrl)
      break
    case 'forgot_password':
      content = forgotTemplate.content
        .replace(/\$\{username\}/g, '<strong>zhangsan</strong>')
        .replace(/\$\{nickname\}/g, '<strong>张三</strong>')
        .replace(/\$\{code\}/g, '<span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#e6a23c;">123456</span>')
        .replace(/\$\{siteUrl\}/g, siteUrl)
      break
    case 'admin_reset_password':
      content = resetPasswordTemplate.content
        .replace(/\$\{username\}/g, '<strong>zhangsan</strong>')
        .replace(/\$\{nickname\}/g, '<strong>张三</strong>')
        .replace(/\$\{resetTime\}/g, new Date().toLocaleString('zh-CN'))
        .replace(/\$\{newPassword\}/g, '<strong>123456</strong>')
        .replace(/\$\{siteUrl\}/g, siteUrl)
      break
    case 'create_user':
      content = createUserTemplate.content
        .replace(/\$\{username\}/g, '<strong>zhangsan</strong>')
        .replace(/\$\{nickname\}/g, '<strong>张三</strong>')
        .replace(/\$\{password\}/g, '<strong>123456</strong>')
        .replace(/\$\{createTime\}/g, new Date().toLocaleString('zh-CN'))
        .replace(/\$\{siteUrl\}/g, siteUrl)
      break
    default:
      content = ''
  }
  previewContent.value = content
  previewVisible.value = true
}

onMounted(async () => {
  await Promise.all([loadSmtpConfig(), loadTemplates()])
  checkScreen()
  window.addEventListener('resize', checkScreen)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', checkScreen)
})
</script>

<style scoped>
.tab-content {
  padding: 10px 0;
}

.template-editor {
  max-width: 800px;
}

.template-tabs {
  overflow-x: auto;
}

.template-tabs :deep(.el-tabs__nav) {
  flex-wrap: nowrap;
}

.editor-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  padding: 6px 12px;
  background: #f5f7fa;
  border-radius: 4px;
}

.tip-text {
  color: #909399;
  font-size: 13px;
}

.html-editor :deep(textarea) {
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 13px;
  line-height: 1.5;
}

.email-preview {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 0;
  background: #fafafa;
  max-height: 500px;
  overflow-y: auto;
}

.smtp-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 640px) {
  .template-tabs :deep(.el-tabs__item) {
    font-size: 13px;
    padding: 0 10px;
  }

  .template-tabs :deep(.el-tabs__item .el-icon) {
    display: none;
  }

  .editor-toolbar {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
}
</style>

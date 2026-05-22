<template>
  <div class="login-container">
    <!-- 左侧登录区域 -->
    <div class="login-left">
      <div class="login-brand">
        <img src="/images/logo.webp" alt="MMT" class="brand-logo" />
        <h2 class="brand-title">酒店经理管理工具</h2>
      </div>

      <el-form ref="formRef" :model="loginForm" :rules="rules" @keyup.enter="handleLogin" class="login-form">
        <el-form-item prop="username">
          <el-input v-model="loginForm.username" placeholder="请输入用户名" prefix-icon="User" size="large" />
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="loginForm.password" type="password" placeholder="请输入密码" prefix-icon="Lock" size="large" show-password />
        </el-form-item>
        <el-form-item prop="captchaCode">
          <div class="captcha-row">
            <el-input v-model="loginForm.captchaCode" placeholder="验证码" prefix-icon="Key" size="large" />
            <div class="captcha-img" @click="refreshCaptcha" v-html="captchaSvg" title="点击刷新"></div>
          </div>
        </el-form-item>
        <el-form-item prop="agreeTerms">
          <el-checkbox v-model="loginForm.agreeTerms">我已阅读并同意 <a href="javascript:void(0)" @click="termsDialogVisible = true">《使用协议》</a></el-checkbox>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" size="large" :loading="loading" :disabled="!loginForm.agreeTerms" @click="handleLogin" style="width: 100%">
            登 录
          </el-button>
        </el-form-item>
        <el-form-item>
          <div class="login-links">
            <el-button link type="primary" @click="openForgotPassword">忘记密码</el-button>

          </div>
        </el-form-item>
      </el-form>
    </div>

    <!-- 右侧背景区域 - PC端显示 -->
    <div class="login-right">
      <!-- 页面底部备案信息 -->
      <div class="page-footer">
        <p><a href="http://beian.miit.gov.cn/" target="_blank">皖ICP备2023011518号-4</a></p>
        <p>© 2026 MMT. All rights reserved.</p>
      </div>
    </div>

    <!-- 找回密码弹窗 -->
    <el-dialog
      v-model="forgotPasswordDialogVisible"
      title="找回密码"
      width="420px"
      :close-on-click-modal="false"
      @close="resetForgotPasswordForm"
    >
      <el-steps :active="forgotStep" simple finish-status="success" style="margin-bottom: 24px">
        <el-step title="验证身份" />
        <el-step title="重置密码" />
      </el-steps>

      <el-form v-if="forgotStep === 0" ref="forgotFormRef1" :model="forgotForm1" :rules="forgotRules1">
        <el-form-item prop="username">
          <el-input v-model="forgotForm1.username" placeholder="请输入用户名（可选）" prefix-icon="User" size="large" />
        </el-form-item>
        <el-form-item prop="email">
          <el-input v-model="forgotForm1.email" placeholder="请输入邮箱地址（可选）" prefix-icon="Message" size="large" />
        </el-form-item>
        <p class="forgot-tip">请输入用户名或邮箱地址之一，用于验证您的身份</p>
      </el-form>

      <el-form v-else ref="forgotFormRef2" :model="forgotForm2" :rules="forgotRules2">
        <el-form-item prop="email">
          <el-input v-model="forgotForm2.email" placeholder="请输入邮箱地址" prefix-icon="Message" size="large" disabled />
        </el-form-item>
        <el-form-item prop="code">
          <div class="captcha-row">
            <el-input v-model="forgotForm2.code" placeholder="请输入验证码" prefix-icon="Key" size="large" />
            <el-button size="large" :disabled="countdown > 0" @click="sendResetCode" style="width: 120px">
              {{ countdown > 0 ? `${countdown}s` : '发送验证码' }}
            </el-button>
          </div>
        </el-form-item>
        <el-form-item prop="newPassword">
          <el-input v-model="forgotForm2.newPassword" type="password" placeholder="请输入新密码（至少5位）" prefix-icon="Lock" size="large" show-password />
        </el-form-item>
        <el-form-item prop="confirmPassword">
          <el-input v-model="forgotForm2.confirmPassword" type="password" placeholder="请确认新密码" prefix-icon="Lock" size="large" show-password />
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="forgotPasswordDialogVisible = false">取消</el-button>
          <el-button v-if="forgotStep === 0" type="primary" :loading="forgotLoading" @click="handleForgotStep1">下一步</el-button>
          <el-button v-else type="primary" :loading="forgotLoading" @click="handleForgotStep2">重置密码</el-button>
        </span>
      </template>
    </el-dialog>
    <!-- 使用协议弹窗 -->
    <el-dialog
      v-model="termsDialogVisible"
      title="使用协议"
      width="600px"
      :close-on-click-modal="false"
    >
      <div class="terms-content">
        <h3>MMT 酒店经理管理工具使用协议</h3>
        <p>欢迎使用 MMT 酒店经理管理工具（以下简称"本工具"）。本协议是您（以下简称"用户"）与本工具运营方（以下简称"运营方"）之间就用户使用本工具所订立的具有法律约束力的协议。请用户仔细阅读本协议全部条款，尤其是免责声明、限制责任、协议修改及争议解决相关条款，用户通过注册、登录、使用本工具的任何行为，即视为已充分理解并同意本协议全部条款和条件。</p>
        
        <h4>一、工具背景与目的</h4>
        <p>1.1 开发背景：为优化酒店经理及相关工作人员的工作流程，提升工作效率，助力用户快速达成绩效目标，运营方特开发本MMT酒店经理管理工具，提供符合酒店运营场景的辅助功能及服务。</p>
        <p>1.2 主要目的：为用户提供便捷、高效的管理辅助平台，涵盖工作任务管理、数据统计、流程适配等相关功能，帮助用户简化工作流程、提升工作质量，高效完成酒店运营相关工作任务。</p>
        
        <h4>二、数据录入与使用</h4>
        <p>2.1 数据归属与责任：本工具内所有数据均由用户自行录入，用户是其录入数据的唯一责任主体，对数据的真实性、准确性、合法性、完整性承担全部责任。</p>
        <p>2.2 敏感信息说明：本工具不主动收集、存储任何用户敏感信息（包括但不限于身份证号、银行卡号、客户隐私信息、酒店核心商业机密等）。若用户自行录入敏感信息，该行为属于用户个人自主操作，与运营方无任何关联，运营方不承担因用户录入敏感信息所引发的任何法律责任、纠纷及损失。</p>
        <p>2.3 数据备份与管理：本工具仅提供数据录入、展示、辅助使用等功能，不提供数据长期存储、备份、恢复及专业管理服务。用户应自行建立数据备份机制，定期对录入的所有数据进行备份，妥善管理自身数据，因用户未备份、管理不当导致的数据丢失、损坏、泄露等问题，全部责任由用户自行承担，运营方不承担任何赔偿或补救责任。</p>
        
        <h4>三、协议的接受</h4>
        <p>3.1 接受方式：用户通过点击"同意""注册""登录"按钮，或实际使用本工具的任何功能，即表示用户已充分阅读、理解并自愿接受本协议全部条款和条件，自愿与运营方建立协议关系，遵守本协议约定。</p>
        <p>3.2 拒绝后果：若用户不同意本协议的任何条款、内容或修改后的条款，应立即停止注册、登录及使用本工具的所有行为，若用户已注册，应及时注销账户，停止使用本工具相关服务，否则视为用户默认接受本协议全部条款。</p>
        
        <h4>四、用户注册与账户管理</h4>
        <p>4.1 注册信息要求：用户注册时，需提供真实、准确、完整、有效的个人信息（包括但不限于姓名、联系方式、所属酒店、岗位信息等），不得提供虚假、过期、无效或冒用他人的信息。若用户提供的信息存在虚假、不完整等情况，运营方有权拒绝用户注册，或暂停、终止用户的账户使用权限，由此产生的一切后果由用户自行承担。</p>
        <p>4.2 账户密码保管：用户应妥善保管自身的账户名称、登录密码、验证码等账户相关信息，对使用该账户进行的所有操作（包括但不限于数据录入、功能使用、信息修改等）承担全部责任。</p>
        <p>4.3 账户使用限制：用户不得将自身账户出租、出借、转让给任何第三方使用，不得向任何第三方泄露账户信息（包括密码、验证码等），不得与第三方共用账户。</p>
        <p>4.4 账户相关责任：因用户账户外借、转让、信息泄露、密码设置过于简单或保管不当等原因，导致账户被非法使用、数据泄露、产生违规操作或其他损失的，全部责任由用户自行承担，与运营方无关，运营方不承担任何赔偿或连带责任。</p>
        <p>4.5 账户异常处理：用户发现账户被他人非法登录、使用，或出现异常操作、信息泄露等情况时，应立即通过本工具官方渠道通知运营方，并采取修改密码、冻结账户等必要措施，防止损失扩大。用户未及时通知或未采取有效措施导致损失扩大的，扩大的损失由用户自行承担。运营方接到通知后，将根据实际情况协助用户处理，但不保证能够完全挽回损失。</p>
        
        <h4>五、使用规范</h4>
        <p>5.1 合法使用要求：用户应严格按照本工具的功能说明、操作指引及本协议约定使用各项功能，不得利用本工具从事任何违反国家法律法规、行政法规、规章及公序良俗的活动，不得利用本工具侵犯他人的合法权益（包括但不限于知识产权、隐私权、名誉权、财产权等）。</p>
        <p>5.2 工具运营保护：用户不得通过任何方式干扰、破坏本工具的正常运营，不得攻击、破解、篡改本工具的程序代码、安全防护措施、数据存储系统，不得利用本工具传播病毒、木马等恶意程序，不得从事任何影响本工具稳定性、安全性的行为。</p>
        <p>5.3 信息发布规范：用户不得利用本工具发布、传播任何违法、违规、低俗、色情、暴力、恐吓、诽谤、造谣等不良信息，不得发布未经证实的信息、虚假宣传信息，不得发布侵犯他人权益的信息。</p>
        <p>5.4 违规后果：若用户违反本条款约定，运营方有权视情节轻重，采取警告、暂停账户使用、终止账户使用、删除违规数据等措施，由此产生的一切后果（包括但不限于法律责任、损失等）由用户自行承担，运营方不承担任何责任；若给运营方或第三方造成损失的，用户应依法承担赔偿责任。</p>
        
        <h4>六、知识产权</h4>
        <p>6.1 知识产权归属：本工具的全部知识产权（包括但不限于著作权、商标权、专利权、商业秘密、技术秘密等）均归运营方所有，包括但不限于本工具的程序代码、界面设计、文字内容、图片、图标、音频、视频、功能算法等全部内容及相关衍生作品。</p>
        <p>6.2 使用限制：未经运营方书面明确许可，用户不得擅自复制、修改、改编、翻译、分发、传播、出租、出售本工具的任何内容，不得逆向工程、反编译、反汇编本工具的程序代码，不得利用本工具的知识产权从事任何商业活动或其他侵权行为。</p>
        <p>6.3 侵权责任：若用户违反本条款约定，侵犯运营方或第三方的知识产权，应立即停止侵权行为，消除影响，并依法向运营方或第三方承担赔偿责任，运营方有权采取暂停、终止账户使用等措施，追究用户的法律责任。</p>
        
        <h4>七、隐私保护</h4>
        <p>7.1 隐私保护承诺：运营方将严格按照国家相关法律法规及本工具《隐私政策》的约定，收集、使用、存储和保护用户的个人信息，不得泄露、篡改、出售、出租用户的个人信息，不得将用户个人信息用于本协议约定以外的用途。</p>
        <p>7.2 信息提供责任：用户应确保自身提供的个人信息真实、准确、完整、有效，若用户提供的信息发生变更，应及时更新，因用户提供的信息不真实、不完整或未及时更新导致的一切后果，由用户自行承担。</p>
        <p>7.3 隐私政策补充：本协议关于隐私保护的约定，未尽事宜，适用本工具《隐私政策》；《隐私政策》作为本协议的组成部分，与本协议具有同等法律效力。</p>
        
        <h4>八、免责声明</h4>
        <p>8.1 数据免责：本工具仅提供数据录入、展示等辅助功能，不对用户录入数据的真实性、准确性、完整性、合法性做任何审核、保证或承诺，用户应自行对数据进行核实，因数据问题导致的任何损失，由用户自行承担，运营方不承担任何责任。</p>
        <p>8.2 使用后果免责：运营方不对用户使用本工具所产生的任何直接或间接损失承担责任，包括但不限于因工具故障、网络问题、操作失误、数据丢失、第三方侵权等原因导致的损失（包括但不限于财产损失、名誉损失、工作损失等）。</p>
        <p>8.3 不可抗力免责：因不可抗力（包括但不限于地震、洪水、台风等自然灾害，战争、政策调整、网络中断、服务器故障等不可预见、不可避免且无法克服的事件）导致本工具无法正常运营，或用户无法使用本工具、数据丢失的，运营方不承担任何责任，用户应自行承担相关损失。</p>
        <p>8.4 第三方责任免责：本工具可能包含第三方链接或服务，运营方不对第三方链接、服务的真实性、安全性、合法性负责，用户通过本工具使用第三方服务产生的任何损失，由用户自行承担，与运营方无关。</p>
        
        <h4>九、协议的修改</h4>
        <p>9.1 修改权限：运营方有权根据国家法律法规的更新、本工具的功能优化、运营需求等情况，随时修改、补充本协议的条款内容，修改后的协议条款将在本工具的显著位置（如登录页、协议页面）进行公布，无需单独通知用户。</p>
        <p>9.2 修改后的接受：协议修改公布后，用户继续使用本工具的任何行为，即视为用户已充分阅读、理解并接受修改后的协议条款；若用户不同意修改后的协议条款，应立即停止使用本工具，注销账户，否则视为默认接受修改后的条款。</p>
        
        <h4>十、终止</h4>
        <p>10.1 运营方终止权：发生下列情形之一的，运营方有权单方面暂停、终止用户对本工具的使用权限，无需提前通知用户，且不承担任何赔偿责任：</p>
        <p>（1）用户违反本协议任何条款，经运营方警告后仍未改正的；</p>
        <p>（2）用户提供虚假、无效、冒用他人的注册信息，或注册信息不完整且未在运营方要求的期限内补充完善的；</p>
        <p>（3）用户将账户出租、出借、转让给第三方使用，或泄露账户信息导致账户异常的；</p>
        <p>（4）用户利用本工具从事违法违规活动，或侵犯运营方、第三方合法权益的；</p>
        <p>（5）用户长期不使用本工具（连续6个月及以上未登录），运营方有权注销用户账户；</p>
        <p>（6）因不可抗力、运营方自身运营调整、法律法规要求等原因，导致本工具无法继续提供服务的。</p>
        <p>10.2 用户终止权：用户可随时停止使用本工具，也可通过本工具官方渠道申请注销账户，账户注销后，用户将无法再使用本工具的任何功能，用户录入的所有数据将被删除（无法恢复），用户应自行做好数据备份，运营方不承担数据恢复责任。</p>
        <p>10.3 终止后的效力：本协议终止后，用户应立即停止使用本工具，运营方不再向用户提供任何服务，双方根据本协议约定应承担的保密义务、赔偿责任等具有持续性的条款，在协议终止后仍然有效，直至相关义务履行完毕。</p>
        
        <h4>十一、法律适用与争议解决</h4>
        <p>11.1 法律适用：本协议的订立、效力、履行、解释及争议解决，均适用中华人民共和国法律（不包括冲突法规则）。</p>
        <p>11.2 争议解决：因本协议引起的或与本协议有关的任何争议、纠纷，双方应首先友好协商解决；协商不成的，任何一方均有权向运营方所在地有管辖权的人民法院提起诉讼。</p>
        
        <h4>十二、其他条款</h4>
        <p>12.1 协议组成：本协议、本工具《隐私政策》及本工具发布的各类规则、指引、公告等，共同构成用户与运营方之间的完整协议，若各文件内容不一致，以本协议为准；本协议未尽事宜，适用相关法律法规及本工具发布的其他规则。</p>
        <p>12.2 通知与送达：运营方通过本工具公告、站内信、短信、邮件等方式向用户发送的通知、提醒等，自发送之日起即视为有效送达；用户向运营方发送的通知，应通过本工具官方指定渠道提交，否则视为未送达。</p>
        <p>12.3 免责补充：运营方未行使或延迟行使本协议项下的任何权利，不视为放弃该权利，也不影响运营方后续行使该权利。</p>
        <p>12.4 生效时间：本协议自用户点击"同意""注册"或实际使用本工具之日起生效，直至用户账户注销或本工具停止运营之日终止。</p>
        
        <p class="last-updated">最后更新日期：2026年4月21日</p>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="termsDialogVisible = false">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/store/user'
import { getCaptcha, forgotPassword, resetPassword } from '@/api/auth'
import { ElMessage } from 'element-plus'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const formRef = ref(null)
const loading = ref(false)
const captchaSvg = ref('')
const termsDialogVisible = ref(false)

const loginForm = reactive({
  username: '',
  password: '',
  captchaId: '',
  captchaCode: '',
  agreeTerms: true
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }, { min: 5, message: '密码至少5位', trigger: 'blur' }],
  captchaCode: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
  agreeTerms: [{ required: true, message: '请阅读并同意使用协议', trigger: 'change' }]
}

const refreshCaptcha = async () => {
  try {
    const res = await getCaptcha()
    captchaSvg.value = res.data.svg
    loginForm.captchaId = res.data.captchaId
    loginForm.captchaCode = ''
  } catch (e) {
    console.error('获取验证码失败:', e)
    ElMessage.warning('验证码加载失败，请点击刷新')
    captchaSvg.value = ''
    loginForm.captchaId = ''
  }
}

const handleLogin = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  if (!loginForm.captchaId) {
    ElMessage.warning('请先获取验证码')
    await refreshCaptcha()
    return
  }

  loading.value = true
  try {
    await userStore.login(loginForm)
    const redirect = route.query.redirect || '/'
    router.push(redirect)
    ElMessage.success('登录成功')
  } catch (err) {
    await refreshCaptcha()
  } finally {
    loading.value = false
  }
}

// 找回密码相关
const forgotPasswordDialogVisible = ref(false)
const forgotStep = ref(0)
const forgotLoading = ref(false)
const forgotFormRef1 = ref(null)
const forgotFormRef2 = ref(null)
const countdown = ref(0)
let countdownTimer = null

const forgotForm1 = reactive({
  username: '',
  email: ''
})

const forgotRules1 = {}

const forgotForm2 = reactive({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: ''
})

const validateConfirmPassword = (rule, value, callback) => {
  if (value !== forgotForm2.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const forgotRules2 = {
  code: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 5, message: '密码至少5位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

const openForgotPassword = () => {
  forgotStep.value = 0
  forgotPasswordDialogVisible.value = true
}

const resetForgotPasswordForm = () => {
  forgotStep.value = 0
  forgotForm1.username = ''
  forgotForm1.email = ''
  forgotForm2.email = ''
  forgotForm2.code = ''
  forgotForm2.newPassword = ''
  forgotForm2.confirmPassword = ''
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
  countdown.value = 0
}

const handleForgotStep1 = async () => {
  if (!forgotForm1.username && !forgotForm1.email) {
    ElMessage.warning('请输入用户名或邮箱地址之一')
    return
  }

  forgotLoading.value = true
  try {
    const res = await forgotPassword({
      username: forgotForm1.username || undefined,
      email: forgotForm1.email || undefined
    })
    forgotForm2.email = res.data?.email || forgotForm1.email || ''
    forgotStep.value = 1
    ElMessage.success('验证码已发送，请查收邮件')
  } catch (err) {
    ElMessage.error(err.message || '发送失败')
  } finally {
    forgotLoading.value = false
  }
}

const sendResetCode = async () => {
  if (!forgotForm2.email && !forgotForm1.username) {
    ElMessage.warning('请先在第一步输入邮箱地址')
    return
  }

  try {
    await forgotPassword({
      username: forgotForm1.username || undefined,
      email: forgotForm2.email || forgotForm1.email || undefined
    })
    ElMessage.success('验证码已重新发送')
    startCountdown()
  } catch (err) {
    ElMessage.error(err.message || '发送失败')
  }
}

const startCountdown = () => {
  countdown.value = 60
  if (countdownTimer) clearInterval(countdownTimer)
  countdownTimer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0) {
      clearInterval(countdownTimer)
      countdownTimer = null
    }
  }, 1000)
}

const handleForgotStep2 = async () => {
  const valid = await forgotFormRef2.value?.validate().catch(() => false)
  if (!valid) return

  forgotLoading.value = true
  try {
    const emailToSend = forgotForm2.email || forgotForm1.email
    await resetPassword({
      email: emailToSend,
      code: forgotForm2.code,
      newPassword: forgotForm2.newPassword
    })
    ElMessage.success('密码重置成功，请使用新密码登录')
    forgotPasswordDialogVisible.value = false
  } catch (err) {
    ElMessage.error(err.message || '重置失败')
  } finally {
    forgotLoading.value = false
  }
}

onMounted(() => {
  refreshCaptcha()
})


</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  overflow: hidden;
  position: relative;
}

/* 左侧登录区域 */
.login-left {
  width: 480px;
  min-width: 320px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #fff;
  position: relative;
  padding: 40px;
  overflow: auto;
}

.login-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 32px;
}

.brand-logo {
  width: 72px;
  height: 48px;
  object-fit: contain;
  border-radius: 8px;
  margin-bottom: 12px;
}

.brand-title {
  font-size: 20px;
  color: #303133;
  margin: 0;
  font-weight: 600;
}

/* 页面底部备案信息 */
.page-footer {
  position: absolute;
  bottom: 20px;
  left: 24px;
  z-index: 10;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.page-footer p {
  margin: 4px 0;
}

.page-footer a {
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
}

.page-footer a:hover {
  color: #fff;
}

/* 右侧背景区域 - PC端显示 */
.login-right {
  flex: 1;
  display: none;
  background-image: conic-gradient(from 45deg, rgb(10, 74, 89) 0deg, rgb(10, 74, 89) 27.692deg, rgb(11, 82, 124) calc(27.792deg), rgb(11, 82, 124) 55.385deg, rgb(13, 92, 159) calc(55.485deg), rgb(13, 92, 159) 83.077deg, rgb(16, 104, 194) calc(83.177deg), rgb(16, 104, 194) 110.769deg, rgb(18, 118, 227) calc(110.869deg), rgb(18, 118, 227) 138.462deg, rgb(21, 133, 255) calc(138.562deg), rgb(21, 133, 255) 166.154deg, rgb(24, 150, 255) calc(166.254deg), rgb(24, 150, 255) 193.846deg, rgb(28, 169, 255) calc(193.946deg), rgb(28, 169, 255) 221.538deg, rgb(31, 188, 255) calc(221.638deg), rgb(31, 188, 255) 249.231deg, rgb(35, 209, 255) calc(249.331deg), rgb(35, 209, 255) 276.923deg, rgb(39, 230, 255) calc(277.023deg), rgb(39, 230, 255) 304.615deg, rgb(43, 251, 255) calc(304.715deg), rgb(43, 251, 255) 332.308deg, rgb(47, 255, 255) calc(332.408deg), rgb(47, 255, 255) 360deg);
  background-size: cover;
  background-position: center;
  position: relative;
}

.login-form {
  width: 100%;
  max-width: 340px;
}

.captcha-row {
  display: flex;
  gap: 12px;
  width: 100%;
}

.captcha-row .el-input {
  flex: 1;
}

.captcha-img {
  width: 120px;
  height: 40px;
  cursor: pointer;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.captcha-img :deep(svg) {
  width: 100%;
  height: 100%;
}

.login-links {
  text-align: right;
  margin-top: 8px;
}

.forgot-tip {
  font-size: 12px;
  color: #909399;
  margin: 0;
  line-height: 1.6;
}

.mobile-footer {
  display: none;
}

.terms-content {
  line-height: 1.6;
  max-height: 500px;
  overflow-y: auto;
}

.terms-content h3 {
  margin-top: 0;
  margin-bottom: 16px;
  color: #303133;
}

.terms-content h4 {
  margin-top: 20px;
  margin-bottom: 10px;
  color: #409eff;
}

.terms-content p {
  margin: 8px 0;
  color: #606266;
}

.terms-content .last-updated {
  margin-top: 24px;
  font-size: 12px;
  color: #909399;
  text-align: right;
}

/* PC端布局 */
@media (min-width: 769px) {
  .login-right {
    display: block;
  }
}

/* 移动端布局 */
@media (max-width: 768px) {
  .login-container {
    flex-direction: column;
    background-image: conic-gradient(from 45deg, rgb(10, 74, 89) 0deg, rgb(10, 74, 89) 27.692deg, rgb(11, 82, 124) calc(27.792deg), rgb(11, 82, 124) 55.385deg, rgb(13, 92, 159) calc(55.485deg), rgb(13, 92, 159) 83.077deg, rgb(16, 104, 194) calc(83.177deg), rgb(16, 104, 194) 110.769deg, rgb(18, 118, 227) calc(110.869deg), rgb(18, 118, 227) 138.462deg, rgb(21, 133, 255) calc(138.562deg), rgb(21, 133, 255) 166.154deg, rgb(24, 150, 255) calc(166.254deg), rgb(24, 150, 255) 193.846deg, rgb(28, 169, 255) calc(193.946deg), rgb(28, 169, 255) 221.538deg, rgb(31, 188, 255) calc(221.638deg), rgb(31, 188, 255) 249.231deg, rgb(35, 209, 255) calc(249.331deg), rgb(35, 209, 255) 276.923deg, rgb(39, 230, 255) calc(277.023deg), rgb(39, 230, 255) 304.615deg, rgb(46, 251, 255) calc(304.715deg), rgb(46, 251, 255) 332.308deg, rgb(47, 255, 255) calc(332.408deg), rgb(47, 255, 255) 360deg);
    background-size: cover;
    background-position: center;
  }

  .login-left {
    width: 100%;
    min-width: auto;
    min-height: 100vh;
    padding: 24px 20px 60px;
  }

  .login-form {
    max-width: 100%;
  }

  .page-footer {
    position: absolute;
    bottom: 16px;
    left: 0;
    right: 0;
    text-align: center;
    color: #909399;
  }

  .page-footer a {
    color: #909399;
  }

  .captcha-img {
    width: 100px;
  }
}


</style>

import request from './request'

// AI提示词管理
export function getPromptList(params) {
  return request({
    url: '/ai/prompt/list',
    method: 'get',
    params
  })
}

export function getPromptById(id) {
  return request({
    url: `/ai/prompt/${id}`,
    method: 'get'
  })
}

export function createPrompt(data) {
  return request({
    url: '/ai/prompt',
    method: 'post',
    data
  })
}

export function updatePrompt(id, data) {
  return request({
    url: `/ai/prompt/${id}`,
    method: 'put',
    data
  })
}

export function deletePrompt(id) {
  return request({
    url: `/ai/prompt/${id}`,
    method: 'delete'
  })
}

export function togglePromptStatus(id, status) {
  return request({
    url: `/ai/prompt/${id}/status`,
    method: 'put',
    data: { status }
  })
}

// 获取启用的提示词（用于下拉选择）
export function getEnabledPrompts() {
  return request({
    url: '/ai/prompt/enabled/list',
    method: 'get'
  })
}

// 生成AI回复
export function generateReply(data) {
  return request({
    url: '/ai/reply/generate',
    method: 'post',
    data
  })
}

// 获取AI设置
export function getAISettings() {
  return request({
    url: '/ai/settings',
    method: 'get'
  })
}

// 保存AI设置
export function saveAISettings(data) {
  return request({
    url: '/ai/settings',
    method: 'post',
    data
  })
}

// 设置默认提示词
export function setDefaultPrompt(promptId) {
  return request({
    url: '/ai/prompt/set-default',
    method: 'post',
    data: { promptId }
  })
}
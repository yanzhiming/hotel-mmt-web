import request from './request'

// 获取当前用户消息列表（tab: all/unread/read）
export function getNotificationList(params) {
  return request.get('/notification/list', { params })
}

// 获取未读消息总数
export function getUnreadCount() {
  return request.get('/notification/unread-count')
}

// 获取待提醒消息列表（notify_mode=alert 且未读）
export function getPendingAlerts() {
  return request.get('/notification/alerts')
}

// 标记单条已读
export function markRead(id) {
  return request.put(`/notification/read/${id}`)
}

// 一键全部已读
export function markAllRead() {
  return request.put('/notification/read-all')
}

// 删除单条消息
export function deleteNotification(id) {
  return request.delete(`/notification/${id}`)
}

// 清空所有消息
export function removeAllNotifications() {
  return request.delete('/notification/all')
}

// 发送消息给指定用户（管理员）
export function sendNotification(data) {
  return request.post('/notification/send', data)
}

// 批量推送全员消息（管理员）
export function sendAllNotification(data) {
  return request.post('/notification/send-all', data)
}

// 批量推送给指定用户列表（管理员）
export function sendToUsersNotification(data) {
  return request.post('/notification/send-users', data)
}

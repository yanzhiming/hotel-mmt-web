import request from './request'

// 获取留言列表
export function getMessageList(params) {
  return request({
    url: '/message/list',
    method: 'get',
    params
  })
}

// 创建留言
export function createMessage(data) {
  return request({
    url: '/message/create',
    method: 'post',
    data
  })
}

// 创建回复
export function createReply(data) {
  return request({
    url: '/message/reply',
    method: 'post',
    data
  })
}

// 获取留言详情
export function getMessageById(id) {
  return request({
    url: `/message/${id}`,
    method: 'get'
  })
}

// 下载附件
export function downloadAttachment(id) {
  return request({
    url: `/message/attachment/${id}`,
    method: 'get',
    responseType: 'blob'
  })
}

// 删除留言
export function deleteMessage(id) {
  return request({
    url: `/message/${id}`,
    method: 'delete'
  })
}

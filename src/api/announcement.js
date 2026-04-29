import request from './request';

// 获取公告
export function getAnnouncement() {
  return request({
    url: '/announcement',
    method: 'get'
  });
}

// 更新公告
export function updateAnnouncement(data) {
  return request({
    url: '/announcement',
    method: 'put',
    data
  });
}
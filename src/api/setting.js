import request from './request';

// 获取所有设置
export function getSettings() {
  return request({
    url: '/setting',
    method: 'get'
  });
}

// 获取单个设置
export function getSetting(key) {
  return request({
    url: `/setting/${key}`,
    method: 'get'
  });
}

// 更新设置
export function updateSetting(data) {
  return request({
    url: '/setting',
    method: 'put',
    data
  });
}

// 更新单个设置
export function updateSingleSetting(key, value) {
  return request({
    url: `/setting/${key}`,
    method: 'put',
    data: { value }
  });
}
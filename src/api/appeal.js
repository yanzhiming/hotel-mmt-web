import request from './request'

export function analyzeAppeal(data) {
  return request({
    url: '/appeal/analyze',
    method: 'post',
    data,
    timeout: 120000
  })
}

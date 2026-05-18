import request from './request'

export function getCaptcha() {
  return request.post('/auth/captcha')
}

export function login(data) {
  return request.post('/auth/login', data)
}

export function logout() {
  return request.post('/auth/logout')
}

export function getUserInfo() {
  return request.get('/auth/userinfo')
}

export function forgotPassword(data) {
  return request.post('/auth/forgot-password', data)
}

export function resetPassword(data) {
  return request.post('/auth/reset-password', data)
}

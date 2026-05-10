import request from '@/utils/request'

export function getSmtpConfig() {
  return request.get('/email/smtp')
}

export function saveSmtpConfig(data) {
  return request.post('/email/smtp', data)
}

export function testSmtp() {
  return request.post('/email/smtp/test')
}

export function getEmailTemplates() {
  return request.get('/email/templates')
}

export function saveEmailTemplate(type, data) {
  return request.put(`/email/template/${type}`, data)
}

export function sendTestEmail(data) {
  return request.post('/email/test-send', data)
}

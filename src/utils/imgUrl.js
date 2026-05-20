export function getApiOrigin() {
  const apiBase = import.meta.env.VITE_API_BASE_URL || ''
  if (apiBase && (apiBase.startsWith('http') || apiBase.startsWith('//'))) {
    return new URL(apiBase, window.location.origin).origin
  }
  return window.location.origin
}

export function getImgUrl(url) {
  if (!url) return ''
  if (url.startsWith('http') || url.startsWith('//') || url.startsWith('data:')) return url
  if (url.startsWith('/api/')) return getApiOrigin() + url
  return url
}

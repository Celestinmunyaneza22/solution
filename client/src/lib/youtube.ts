export interface YouTubeRef {
  kind: 'video' | 'playlist'
  id: string
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/
const LIST_ID = /^[A-Za-z0-9_-]{10,60}$/

/** Understands watch, youtu.be, shorts, embed, live and playlist links. Returns null for anything else. */
export function parseYouTube(input: string): YouTubeRef | null {
  let url: URL
  try { url = new URL(input.trim()) } catch { return null }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '')
  const parts = url.pathname.split('/').filter(Boolean)
  const list = url.searchParams.get('list') ?? ''

  if (host === 'youtu.be') return VIDEO_ID.test(parts[0] ?? '') ? { kind: 'video', id: parts[0] } : null
  if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
    const v = url.searchParams.get('v') ?? ''
    if (VIDEO_ID.test(v)) return { kind: 'video', id: v }
    if (parts[0] === 'embed' && parts[1] === 'videoseries' && LIST_ID.test(list)) return { kind: 'playlist', id: list }
    if (['shorts', 'embed', 'live', 'v'].includes(parts[0] ?? '') && VIDEO_ID.test(parts[1] ?? '')) return { kind: 'video', id: parts[1] }
    if (parts[0] === 'playlist' && LIST_ID.test(list)) return { kind: 'playlist', id: list }
  }
  return null
}

export function embedUrl(ref: YouTubeRef): string {
  return ref.kind === 'video'
    ? `https://www.youtube-nocookie.com/embed/${ref.id}`
    : `https://www.youtube-nocookie.com/embed/videoseries?list=${ref.id}`
}

export function watchUrl(ref: YouTubeRef): string {
  return ref.kind === 'video'
    ? `https://www.youtube.com/watch?v=${ref.id}`
    : `https://www.youtube.com/playlist?list=${ref.id}`
}

export function thumbnailUrl(ref: YouTubeRef): string | null {
  return ref.kind === 'video' ? `https://i.ytimg.com/vi/${ref.id}/hqdefault.jpg` : null
}

/** A search link that always works, used for the built-in guides. */
export function youtubeSearch(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
}

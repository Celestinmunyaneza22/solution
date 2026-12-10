import { ExternalLink } from 'lucide-react'
import { embedUrl, parseYouTube, watchUrl } from '../lib/youtube'

/** Shows a YouTube video or playlist inside the page (privacy-enhanced embed). */
export default function VideoEmbed({ url, title }: { url: string; title: string }) {
  const ref = parseYouTube(url)
  if (!ref) {
    return <a href={url} target="_blank" rel="noopener noreferrer" className="btn-secondary"><ExternalLink size={15} /> Open video link</a>
  }
  return <div>
    <div className="aspect-video overflow-hidden rounded-2xl bg-slate-900 shadow-sm">
      <iframe
        className="h-full w-full"
        src={embedUrl(ref)}
        title={title}
        loading="lazy"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
    <a href={watchUrl(ref)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline">
      <ExternalLink size={13} /> Open on YouTube
    </a>
  </div>
}

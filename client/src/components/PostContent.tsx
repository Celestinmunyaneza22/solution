/** Renders plain text: blank line = new paragraph, "- " = bullet list, "## " = small heading. Never raw HTML. */
export default function PostContent({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).map(b => b.trim()).filter(Boolean)
  return <div className="space-y-4 text-[15px] leading-7 text-slate-700">
    {blocks.map((block, i) => {
      const lines = block.split('\n')
      if (lines.every(l => l.trim().startsWith('- '))) {
        return <ul key={i} className="space-y-2">{lines.map((l, j) => (
          <li key={j} className="flex gap-2.5"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />{l.trim().slice(2)}</li>
        ))}</ul>
      }
      if (block.startsWith('## ')) {
        return <h3 key={i} className="pt-2 font-display text-lg font-bold text-slate-900">{block.slice(3)}</h3>
      }
      return <p key={i} className="whitespace-pre-line">{block}</p>
    })}
  </div>
}

import React, { useEffect, useState } from 'react'

export default function InsightsPanel({prediction, home, away}: any){
  const [bullets, setBullets] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string|null>(null)

  useEffect(()=>{
    let mounted = true;
    async function load(){
      if (!prediction) return;
      setLoading(true); setError(null);
      try{
        const q = `homeTeam=${encodeURIComponent(home)}&awayTeam=${encodeURIComponent(away)}`;
        const res = await fetch(`http://localhost:3000/insights?${q}`);
        if (!res.ok) throw new Error(await res.text());
        const d = await res.json();
        if (!mounted) return;
        setBullets(d.bullets || d.raw?.choices?.[0]?.message?.content || '');
      }catch(e:any){
        setError(typeof e === 'string' ? e : e.message || 'Insight fetch failed');
      }finally{ if (mounted) setLoading(false) }
    }
    load();
    return ()=>{ mounted = false }
  }, [prediction, home, away])

  return (
    <div className="card-enter rounded-[18px] border border-white/8 bg-white/[0.02] p-6 soft-ring noir-insights">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-zinc-500">Live Notes</p>
          <h4 className="mt-2 text-xl font-semibold text-white">Analyst Insights</h4>
        </div>
      </div>
      {loading && <div className="mt-5 text-sm text-zinc-400">Fetching live commentary...</div>}
      {error && <div className="mt-5 text-sm text-zinc-400">Insight error: {error}</div>}
      {!loading && !error && (
        <div className="insight-bullets mt-5 text-sm leading-7 text-zinc-400" dangerouslySetInnerHTML={{__html: bullets.replace(/\n/g,'<br/>')}} />
      )}
    </div>
  )
}

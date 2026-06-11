import React, { useEffect, useMemo, useState } from 'react'

type Props = {
  teams: string[]
  home: string
  away: string
  setHome: (s:string)=>void
  setAway: (s:string)=>void
  onPredict: ()=>void
}

export default function TeamSelector({teams, home, away, setHome, setAway, onPredict}: Props){
  const [homeSuggestions, setHomeSuggestions] = useState<string[]>([])
  const [awaySuggestions, setAwaySuggestions] = useState<string[]>([])

  useEffect(() => {
    const controller = new AbortController()
    const query = home.trim()
    if (query.length < 2) {
      setHomeSuggestions([])
      return () => controller.abort()
    }

    const timeout = setTimeout(() => {
      fetch(`http://localhost:3000/search-teams?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then(r => r.json())
        .then(d => setHomeSuggestions((d.teams || []).map((team: any) => team.name)))
        .catch(() => setHomeSuggestions([]))
    }, 250)

    return () => {
      controller.abort()
      clearTimeout(timeout)
    }
  }, [home])

  useEffect(() => {
    const controller = new AbortController()
    const query = away.trim()
    if (query.length < 2) {
      setAwaySuggestions([])
      return () => controller.abort()
    }

    const timeout = setTimeout(() => {
      fetch(`http://localhost:3000/search-teams?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then(r => r.json())
        .then(d => setAwaySuggestions((d.teams || []).map((team: any) => team.name)))
        .catch(() => setAwaySuggestions([]))
    }, 250)

    return () => {
      controller.abort()
      clearTimeout(timeout)
    }
  }, [away])

  const homeOptions = useMemo(() => Array.from(new Set([...teams, ...homeSuggestions])).slice(0, 120), [teams, homeSuggestions])
  const awayOptions = useMemo(() => Array.from(new Set([...teams, ...awaySuggestions])).slice(0, 120), [teams, awaySuggestions])
  const homeValid = homeOptions.includes(home)
  const awayValid = awayOptions.includes(away)

  return (
    <div className="card-enter rounded-[18px] border border-white/8 bg-white/[0.02] p-6 soft-ring lg:p-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-zinc-500">Select Match</p>
          <h3 className="mt-2 text-xl font-semibold text-white">Choose a World Cup national-team fixture to generate your prediction.</h3>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1fr_auto_1fr] xl:items-center">
        <div>
          <label className="mb-2 block text-sm text-zinc-400">Home team</label>
          <input
            value={home}
            onChange={e => setHome(e.target.value)}
            list="home-teams"
            placeholder="Search a World Cup national team"
            className="noir-select w-full"
          />
          <datalist id="home-teams">
            {homeOptions.map(team => <option key={team} value={team} />)}
          </datalist>
        </div>

        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-[10px] font-semibold tracking-[0.3em] text-zinc-300">
          VS
        </div>

        <div>
          <label className="mb-2 block text-sm text-zinc-400">Away team</label>
          <input
            value={away}
            onChange={e => setAway(e.target.value)}
            list="away-teams"
            placeholder="Search a World Cup national team"
            className="noir-select w-full"
          />
          <datalist id="away-teams">
            {awayOptions.map(team => <option key={team} value={team} />)}
          </datalist>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-zinc-500">Preset: 2026 FIFA World Cup test pool.</p>
        <button className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white px-6 py-4 text-sm font-semibold text-black transition duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400" onClick={onPredict} disabled={!homeValid || !awayValid || home===away}>
          Predict Match
        </button>
      </div>
    </div>
  )
}

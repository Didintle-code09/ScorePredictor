import React from 'react'

export default function StatsTable({prediction, home, away}: any){
  const h = prediction.stats.home;
  const a = prediction.stats.away;
  return (
    <div className="card-enter rounded-[18px] border border-white/8 bg-white/[0.02] p-6 soft-ring">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-zinc-500">Stats Comparison</p>
          <h4 className="mt-2 text-xl font-semibold text-white">Team structure and recent form</h4>
        </div>
      </div>

      <div className="mt-6 grid gap-3">
        {[
          ['Avg Goals Scored', h.avgFor, a.avgFor],
          ['Avg Goals Conceded', h.avgAgainst, a.avgAgainst],
          ['Team Strength Index', h.strengthIndex, a.strengthIndex],
          ['Last 5', h.form, a.form],
          ['Home Adv.', h.homeAdvantage, a.homeAdvantage]
        ].map(([label, left, right]) => (
          <div key={label as string} className="grid grid-cols-[1.2fr_1fr_1fr] items-center gap-3 rounded-[14px] border border-white/8 bg-white/[0.02] px-4 py-3 text-sm">
            <div className="text-zinc-400">{label}</div>
            <div className="text-white">{left as React.ReactNode}</div>
            <div className="text-white">{right as React.ReactNode}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

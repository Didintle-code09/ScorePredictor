import React from 'react'

export default function PredictionCard({prediction, home, away}: any){
  return (
    <div className="card-enter rounded-[18px] border border-white/8 bg-white/[0.02] p-6 soft-ring lg:p-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-zinc-500">Prediction Summary</p>
          <h3 className="mt-2 text-xl font-semibold text-white">Model-backed forecast</h3>
        </div>
        <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[10px] font-semibold tracking-[0.22em] text-zinc-300">
          LIVE
        </div>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <div className="flex-1 rounded-[16px] border border-white/8 bg-white/[0.02] p-4 text-center">
          <div className="text-xs uppercase tracking-[0.24em] text-zinc-500">Home</div>
          <div className="mt-2 text-base font-medium text-white">{home || 'Home Team'}</div>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-xs font-semibold tracking-[0.3em] text-zinc-300">
          VS
        </div>
        <div className="flex-1 rounded-[16px] border border-white/8 bg-white/[0.02] p-4 text-center">
          <div className="text-xs uppercase tracking-[0.24em] text-zinc-500">Away</div>
          <div className="mt-2 text-base font-medium text-white">{away || 'Away Team'}</div>
        </div>
      </div>

      <div className="mt-6 grid gap-3">
        <div className="flex items-center gap-4">
          <div className="w-24 text-sm text-zinc-400">Home Win</div>
          <div className="metric-bar h-2 flex-1 rounded-full bg-white/6">
            <div className="h-2 rounded-full bg-white" style={{width:`${Math.round(prediction.probabilities.home*100)}%`}} />
          </div>
          <div className="w-12 text-right text-sm text-white">{Math.round(prediction.probabilities.home*100)}%</div>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-24 text-sm text-zinc-400">Draw</div>
          <div className="metric-bar h-2 flex-1 rounded-full bg-white/6">
            <div className="h-2 rounded-full bg-white" style={{width:`${Math.round(prediction.probabilities.draw*100)}%`}} />
          </div>
          <div className="w-12 text-right text-sm text-white">{Math.round(prediction.probabilities.draw*100)}%</div>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-24 text-sm text-zinc-400">Away Win</div>
          <div className="metric-bar h-2 flex-1 rounded-full bg-white/6">
            <div className="h-2 rounded-full bg-white" style={{width:`${Math.round(prediction.probabilities.away*100)}%`}} />
          </div>
          <div className="w-12 text-right text-sm text-white">{Math.round(prediction.probabilities.away*100)}%</div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-[16px] border border-white/8 bg-white/[0.02] p-4">
          <div className="text-xs uppercase tracking-[0.22em] text-zinc-500">Predicted Score</div>
          <div className="mt-2 text-3xl font-semibold text-white">{prediction.predictedScore}</div>
        </div>
        <div className="rounded-[16px] border border-white/8 bg-white/[0.02] p-4">
          <div className="text-xs uppercase tracking-[0.22em] text-zinc-500">Confidence</div>
          <div className="mt-2 text-3xl font-semibold text-white">
            {Math.max(prediction.probabilities.home, prediction.probabilities.draw, prediction.probabilities.away) >= 0.6 ? 'High' : 'Medium'}
          </div>
        </div>
      </div>

      <p className="mt-6 text-sm leading-7 text-zinc-400">{prediction.analysis}</p>
    </div>
  )
}

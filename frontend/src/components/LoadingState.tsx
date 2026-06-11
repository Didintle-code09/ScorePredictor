import React from 'react'

export default function LoadingState({text='Loading live match data...'}: any){
  return (
    <div className="card-enter rounded-[18px] border border-white/8 bg-white/[0.02] p-6 soft-ring">
      <div className="loading-state">
        <div className="dot-row">
          <div className="dot" />
          <div className="dot" />
          <div className="dot" />
        </div>
        <div className="loading-text text-sm text-zinc-400">{text}</div>
      </div>
    </div>
  )
}

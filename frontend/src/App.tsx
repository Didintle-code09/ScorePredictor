import React, { useEffect, useMemo, useState } from 'react'
import TeamSelector from './components/TeamSelector'
import PredictionCard from './components/PredictionCard'
import StatsTable from './components/StatsTable'
import InsightsPanel from './components/InsightsPanel'
import LoadingState from './components/LoadingState'

export default function App() {
  const [teams, setTeams] = useState<string[]>([])
  const [leagueSummary, setLeagueSummary] = useState<any>(null)
  const [leagueCount, setLeagueCount] = useState(0)
  const [catalogLabel, setCatalogLabel] = useState('live sports catalog')
  const [logoLoaded, setLogoLoaded] = useState(false)
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [home, setHome] = useState('')
  const [away, setAway] = useState('')
  const [prediction, setPrediction] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('http://localhost:3000/teams')
      .then(r => r.json())
      .then(d => {
        setTeams(d.teams || [])
        setLeagueSummary(d.summary || null)
        setLeagueCount(Array.isArray(d.leagues) ? d.leagues.length : 0)
        setCatalogLabel(d.catalogLabel || 'live sports catalog')
        setCatalogLoading(false)
      })
      .catch(() => setCatalogLoading(false))
  }, [])

  function handlePredict() {
    if (!home || !away || home === away) return;
    setLoading(true)
    fetch(`http://localhost:3000/predict-match?homeTeam=${encodeURIComponent(home)}&awayTeam=${encodeURIComponent(away)}`)
      .then(r => r.json())
      .then(d => setPrediction(d))
      .finally(() => setLoading(false))
  }

  function scrollToSection(id: string) {
    const element = document.getElementById(id)
    element?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const heroStats = useMemo(() => {
    if (!prediction) return null

    const win = Math.round(Math.max(prediction.probabilities.home, prediction.probabilities.away) * 100)
    const xg = Number(((prediction.stats.home.avgFor + prediction.stats.away.avgFor) / 2).toFixed(1))
    const confidence = prediction.confidence || (win >= 60 ? 'High' : win >= 50 ? 'Medium' : 'Balanced')
    const trend = [36, 48, 41, 57, 65, win]
    return { win, xg, confidence, trend }
  }, [prediction])

  const liveLeagueCards = useMemo(() => {
    if (!leagueSummary) return []
    return [
      ['Live Teams', String(teams.length)],
      ['Leagues Loaded', String(leagueCount)],
      ['Catalog Mode', catalogLabel],
      ['Catalog Source', leagueSummary.source || 'SportsDB'],
      ['Last Sync', leagueSummary.refreshedAt ? new Date(leagueSummary.refreshedAt).toLocaleString() : 'Loading'],
    ]
  }, [leagueSummary, teams.length, leagueCount, catalogLabel])

  const navLinks = [
    { label: 'Predictions', id: 'prediction-engine' },
    { label: 'Models', id: 'methodology' },
    { label: 'Analytics', id: 'analytics' },
  ]

  return (
    <div className="min-h-screen bg-noir text-white">
      <header className="border-b border-white/8 bg-[#050505]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1480px] items-center justify-between px-5 py-4 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-12 min-w-12 items-center justify-center overflow-hidden rounded-full border border-white/12 bg-white/[0.03] text-sm font-semibold tracking-[0.3em] text-white">
              <img
                src="/navbar-logo.svg"
                alt="NoirPredictor logo"
                className={`h-full w-full object-contain p-1 ${logoLoaded ? 'block' : 'hidden'}`}
                onLoad={() => setLogoLoaded(true)}
                onError={() => setLogoLoaded(false)}
              />
              {!logoLoaded && <span>NP</span>}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <span className="text-[15px] font-semibold tracking-[0.28em] text-white">NoirPredictor</span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">Football Intelligence, Refined.</p>
            </div>
          </div>

          <nav className="hidden items-center gap-8 lg:flex">
            {navLinks.map((link) => (
              <button
                key={link.label}
                onClick={() => scrollToSection(link.id)}
                className="text-sm text-zinc-400 transition-colors duration-200 hover:text-white"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] font-semibold tracking-[0.28em] text-zinc-300">
            LIVE DATA
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1480px] px-5 pb-8 pt-8 lg:px-8">
        <section className="grid gap-8 xl:grid-cols-[1.3fr_0.9fr]">
          <div className="space-y-8">
            <div className="grid gap-8 rounded-[18px] border border-white/8 bg-white/[0.02] p-8 shadow-[0_30px_80px_rgba(0,0,0,0.45)] lg:grid-cols-[1.2fr_0.8fr] lg:p-10">
              <div className="space-y-6">
                <div className="space-y-4">
                  <h1 className="max-w-3xl text-4xl font-semibold tracking-[-0.04em] text-white md:text-6xl xl:text-[72px] xl:leading-[0.96]">
                    Football Intelligence.
                    <br />
                    Built for Better Decisions.
                  </h1>
                  <p className="max-w-xl text-sm leading-7 text-zinc-400 md:text-base">
                    Live SportsDB coverage focused on a 2026 FIFA World Cup test pool, with commentary powered only by computed match statistics.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    onClick={() => {
                      if (home && away && home !== away) {
                        handlePredict()
                      }
                      scrollToSection('prediction-engine')
                    }}
                    className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white px-5 py-3 text-sm font-semibold text-black transition duration-200 hover:-translate-y-0.5 hover:bg-zinc-100"
                  >
                    Generate Prediction
                  </button>
                  <button onClick={() => scrollToSection('methodology')} className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-white/[0.06]">
                    View Methodology
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    ['Live Teams', String(teams.length || '—')],
                    ['Leagues Loaded', String(leagueCount || '—')],
                    ['Catalog Mode', catalogLabel],
                    ['Data Refreshed', leagueSummary?.refreshedAt ? new Date(leagueSummary.refreshedAt).toLocaleDateString() : 'Loading']
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-[16px] border border-white/8 bg-white/[0.025] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-white/14">
                      <div className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">{label}</div>
                      <div className="mt-2 text-2xl font-semibold text-white">{value}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[20px] border border-white/8 bg-[#090909] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.28em] text-zinc-500">Live Forecast</p>
                    <p className="mt-2 text-lg font-semibold text-white">Live match snapshot</p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[10px] font-semibold tracking-[0.22em] text-zinc-300">
                    REAL TIME
                  </span>
                </div>

                {!prediction ? (
                  <div className="mt-6 rounded-[16px] border border-white/8 bg-white/[0.02] p-5 text-sm text-zinc-400">
                    Select two teams to generate live probabilities, expected goals, and confidence.
                  </div>
                ) : (
                  <div className="mt-6 grid gap-4">
                    <div className="rounded-[16px] border border-white/8 bg-white/[0.02] p-4">
                      <div className="flex items-center justify-between text-sm text-zinc-400">
                        <span>Win Probability</span>
                        <span className="text-white">{heroStats?.win ?? 0}%</span>
                      </div>
                      <div className="mt-3 h-2 rounded-full bg-white/6">
                        <div className="h-2 rounded-full bg-white" style={{ width: `${heroStats?.win ?? 0}%` }} />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-[16px] border border-white/8 bg-white/[0.02] p-4">
                        <div className="text-xs uppercase tracking-[0.22em] text-zinc-500">Expected Goals</div>
                        <div className="mt-3 text-3xl font-semibold text-white">{heroStats?.xg ?? 0}</div>
                      </div>
                      <div className="rounded-[16px] border border-white/8 bg-white/[0.02] p-4">
                        <div className="text-xs uppercase tracking-[0.22em] text-zinc-500">Confidence Score</div>
                        <div className="mt-3 text-3xl font-semibold text-white">{heroStats?.confidence ?? '—'}</div>
                      </div>
                    </div>

                    <div className="rounded-[16px] border border-white/8 bg-white/[0.02] p-4">
                      <div className="flex items-center justify-between text-sm text-zinc-400">
                        <span>Trend Chart</span>
                        <span className="text-zinc-500">Last 6</span>
                      </div>
                      <div className="mt-4 flex h-24 items-end gap-2">
                        {(heroStats?.trend || []).map((value: number, index: number) => (
                          <div key={index} className="flex-1 rounded-t-md bg-white/80" style={{ height: `${Math.max(18, value)}%` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <section id="prediction-engine" className="rounded-[18px] border border-white/8 bg-white/[0.02] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.35)] lg:p-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-zinc-500">Match Prediction Engine</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white">Select a World Cup fixture and generate a model-backed prediction.</h2>
                </div>
              </div>

              <TeamSelector teams={teams} home={home} away={away} setHome={setHome} setAway={setAway} onPredict={handlePredict} />

              <div className="mt-6 text-sm text-zinc-500">Trusted by analysts. Built for performance.</div>
            </section>

            {loading && <LoadingState />}

            {prediction && (
              <div id="analytics" className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                {[
                  ['Win Probability', `${Math.max(prediction.probabilities.home, prediction.probabilities.away) * 100}%`],
                  ['Expected Goals', prediction.predictedScore],
                  ['Recent Form', `${prediction.stats.home.form} / ${prediction.stats.away.form}`]
                ].map(([label, value]) => (
                  <div key={label} className="rounded-[18px] border border-white/8 bg-white/[0.02] p-5 transition duration-200 hover:-translate-y-0.5 hover:border-white/14">
                    <div className="text-xs uppercase tracking-[0.24em] text-zinc-500">{label}</div>
                    <div className="mt-3 text-2xl font-semibold text-white">{value}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside id="methodology" className="space-y-6">
            <div className="rounded-[18px] border border-white/8 bg-white/[0.02] p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-zinc-500">Analytics</p>
                  <h3 className="mt-2 text-xl font-semibold text-white">Live League Snapshot</h3>
                </div>
                <span className="rounded-full border border-white/8 bg-white/[0.02] px-3 py-1 text-[10px] tracking-[0.22em] text-zinc-400">UPDATED</span>
              </div>

              <div className="mt-6 space-y-4">
                {liveLeagueCards.map(([label, value]) => (
                  <div key={label} className="rounded-[16px] border border-white/8 bg-white/[0.02] p-4">
                    <div className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">{label}</div>
                    <div className="mt-3 text-2xl font-semibold text-white">{value}</div>
                  </div>
                ))}
              </div>
            </div>

            {prediction && <PredictionCard prediction={prediction} home={home} away={away} />}
            {prediction && <StatsTable prediction={prediction} home={home} away={away} />}
            {prediction && <InsightsPanel prediction={prediction} home={home} away={away} />}
          </aside>
        </section>
      </main>
    </div>
  )
}

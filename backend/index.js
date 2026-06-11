require('dotenv').config();

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const SPORTSDB_API_KEY = process.env.SPORTSDB_API_KEY || '123';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const MAX_LEAGUES = Number(process.env.SPORTSDB_MAX_LEAGUES || 10);
const CATALOG_MODE = String(process.env.SPORTSDB_CATALOG_MODE || 'world-cup-test').toLowerCase();

const cache = {
  source: 'sportsdb',
  leagues: [],
  teams: [],
  teamMap: new Map(),
  summary: null,
  loadedAt: null,
};

const statsCache = new Map();

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return response.json();
}

function normalizeLeagueName(rawLeague) {
  return String(rawLeague || '').trim();
}

function getLeagueUniverse() {
  if (CATALOG_MODE === 'world-cup-test') {
    return [
      'FIFA World Cup',
      'UEFA European Championship',
      'Copa America',
      'AFC Asian Cup',
      'Africa Cup of Nations',
      'CONCACAF Gold Cup',
      'FIFA World Cup Qualifiers',
    ];
  }

  return [
    'English Premier League',
    'UEFA Champions League',
    'UEFA Europa League',
    'UEFA Conference League',
    'FIFA World Cup',
    'UEFA European Championship',
    'Copa America',
    'AFC Asian Cup',
    'Africa Cup of Nations',
    'CONCACAF Gold Cup',
    'FIFA Club World Cup',
    'UEFA Nations League',
    'La Liga',
    'Serie A',
    'Bundesliga',
    'Ligue 1',
    'Primeira Liga',
    'Eredivisie',
    'Brasileirão Série A',
    'Argentine Primera División',
    'Major League Soccer',
    'Saudi Pro League',
    'Scottish Premiership',
    'Turkish Super Lig',
    'English League Championship',
    "Women's Super League",
    'International Friendly',
    'FIFA World Cup Qualifiers',
    'UEFA Euro Qualifiers',
    'World Cup Qualifiers',
  ];
}

async function loadAllSoccerLeagues() {
  return getLeagueUniverse().slice(0, MAX_LEAGUES).map(name => ({
    name: normalizeLeagueName(name),
    alternate: '',
    sport: 'Soccer',
  }));
}

async function loadTeamsForLeague(leagueName) {
  const url = `https://www.thesportsdb.com/api/v1/json/${SPORTSDB_API_KEY}/search_all_teams.php?l=${encodeURIComponent(leagueName)}`;
  const payload = await fetchJSON(url);
  const teams = Array.isArray(payload?.teams) ? payload.teams : [];

  return teams
    .filter(team => team && team.idTeam && team.strTeam)
    .map(team => ({
      id: String(team.idTeam),
      name: team.strTeam,
      league: leagueName,
      badge: team.strTeamBadge || '',
    }));
}

async function loadRecentEventsForTeam(teamId) {
  const url = `https://www.thesportsdb.com/api/v1/json/${SPORTSDB_API_KEY}/eventslast.php?id=${encodeURIComponent(teamId)}`;
  const payload = await fetchJSON(url);
  return Array.isArray(payload?.results) ? payload.results : [];
}

async function resolveTeamByName(teamName) {
  const exact = cache.teamMap.get(teamName);
  if (exact) return exact;

  const query = String(teamName || '').trim();
  if (query.length < 2) return null;

  const payload = await fetchJSON(`https://www.thesportsdb.com/api/v1/json/${SPORTSDB_API_KEY}/searchteams.php?t=${encodeURIComponent(query)}`);
  const teams = Array.isArray(payload?.teams) ? payload.teams : [];
  const normalized = query.toLowerCase();

  const match = teams
    .filter(team => team && team.idTeam && team.strTeam && String(team.strSport || '').toLowerCase() === 'soccer')
    .map(team => ({
      id: String(team.idTeam),
      name: team.strTeam,
      league: team.strLeague || '',
      badge: team.strTeamBadge || '',
    }))
    .sort((left, right) => {
      const leftExact = left.name.toLowerCase() === normalized ? 0 : 1;
      const rightExact = right.name.toLowerCase() === normalized ? 0 : 1;
      return leftExact - rightExact || left.name.localeCompare(right.name);
    })[0];

  if (!match) return null;

  cache.teamMap.set(match.name, match);
  return match;
}

function normalizeEventForTeam(event, teamId) {
  if (!event) return null;
  const homeScore = Number(event.intHomeScore);
  const awayScore = Number(event.intAwayScore);
  if (Number.isNaN(homeScore) || Number.isNaN(awayScore)) return null;

  const isHome = String(event.idHomeTeam) === String(teamId);
  const gf = isHome ? homeScore : awayScore;
  const ga = isHome ? awayScore : homeScore;
  const result = gf > ga ? 'W' : gf === ga ? 'D' : 'L';

  return {
    date: event.dateEvent || '',
    opponent: isHome ? event.strAwayTeam : event.strHomeTeam,
    gf,
    ga,
    home: isHome,
    result,
  };
}

function buildStatsFromRows(teamName, leagueName, rows) {
  const ordered = [...rows].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const last5 = ordered.slice(0, 5);
  const avgFor = average(ordered.map(row => row.gf));
  const avgAgainst = average(ordered.map(row => row.ga));

  const homeRows = ordered.filter(row => row.home);
  const awayRows = ordered.filter(row => !row.home);
  const homeFor = average(homeRows.map(row => row.gf));
  const awayFor = average(awayRows.map(row => row.gf));
  const homeAdvantage = homeFor - awayFor;

  const formPoints = last5.reduce((score, match, index) => {
    const weight = 1 - index * 0.12;
    const value = match.result === 'W' ? 3 : match.result === 'D' ? 1 : 0;
    return score + value * weight;
  }, 0);

  const attackStrength = +(avgFor + homeAdvantage * 0.35).toFixed(2);
  const defenseStrength = +(Math.max(0, 3 - avgAgainst)).toFixed(2);
  const formIndex = +((formPoints / 15) * 100).toFixed(2);
  const strengthIndex = +(attackStrength * 1.7 + defenseStrength * 1.5 + homeAdvantage * 0.6 + formIndex * 0.03).toFixed(2);

  return {
    team: teamName,
    league: leagueName,
    matches: ordered,
    avgFor: +avgFor.toFixed(2),
    avgAgainst: +avgAgainst.toFixed(2),
    homeAdvantage: +homeAdvantage.toFixed(2),
    attackStrength,
    defenseStrength,
    formIndex,
    strengthIndex,
    form: last5.map(match => match.result).join(''),
    recent: last5,
  };
}

function buildCatalogSummary(teamCount, leagueCount) {
  return {
    teamCount,
    leagueCount,
    source: 'sportsdb',
    refreshedAt: new Date().toISOString(),
  };
}

async function loadLiveSoccerData() {
  const leagues = await loadAllSoccerLeagues();

  const teams = [];
  const seenTeamIds = new Set();

  for (const league of leagues) {
    const leagueTeams = await loadTeamsForLeague(league.name);
    for (const team of leagueTeams) {
      if (seenTeamIds.has(team.id)) continue;
      seenTeamIds.add(team.id);

      teams.push({
        id: team.id,
        name: team.name,
        league: league.name,
        badge: team.badge,
      });
    }
  }

  if (!teams.length) {
    throw new Error('SportsDB returned no teams');
  }

  const summary = buildCatalogSummary(teams.length, leagues.length);
  return { teams, summary, leagues };
}

async function getTeamStats(teamName) {
  const team = await resolveTeamByName(teamName);
  if (!team) return null;

  const cached = statsCache.get(team.id);
  if (cached) return cached;

  const events = await loadRecentEventsForTeam(team.id);
  const rows = events.map(event => normalizeEventForTeam(event, team.id)).filter(Boolean);
  if (!rows.length) {
    throw new Error(`No recent live matches returned for ${team.name}`);
  }

  const stats = buildStatsFromRows(team.name, team.league, rows);
  const payload = {
    id: team.id,
    name: team.name,
    league: team.league,
    stats,
  };
  statsCache.set(team.id, payload);
  return payload;
}

async function predictMatch(homeName, awayName) {
  const [home, away] = await Promise.all([
    getTeamStats(homeName),
    getTeamStats(awayName),
  ]);

  if (!home || !away) return null;

  const expectedHome = clamp(
    (home.stats.avgFor * 0.55) + (away.stats.avgAgainst * 0.35) + (home.stats.homeAdvantage * 0.4) + ((home.stats.formIndex / 100) * 0.6),
    0,
    5,
  );
  const expectedAway = clamp(
    (away.stats.avgFor * 0.55) + (home.stats.avgAgainst * 0.35) + (away.stats.homeAdvantage * 0.18) + ((away.stats.formIndex / 100) * 0.5),
    0,
    5,
  );

  const strengthDiff = (home.stats.strengthIndex - away.stats.strengthIndex) + (home.stats.homeAdvantage * 0.8);
  let homeProb = 0.45 + clamp(strengthDiff * 0.03, -0.22, 0.22);
  let awayProb = 0.45 - clamp(strengthDiff * 0.03, -0.22, 0.22);
  let drawProb = 1 - (homeProb + awayProb);

  if (drawProb < 0.08) {
    const adjust = (0.08 - drawProb) / 2;
    homeProb -= adjust;
    awayProb -= adjust;
    drawProb = 0.08;
  }

  const total = homeProb + awayProb + drawProb;
  homeProb = +(homeProb / total).toFixed(2);
  drawProb = +(drawProb / total).toFixed(2);
  awayProb = +(awayProb / total).toFixed(2);

  const scoreHome = Math.max(0, Math.round(expectedHome));
  const scoreAway = Math.max(0, Math.round(expectedAway));

  return {
    probabilities: { home: homeProb, draw: drawProb, away: awayProb },
    predictedScore: `${scoreHome}-${scoreAway}`,
    confidence: homeProb >= 0.6 || awayProb >= 0.6 ? 'High' : drawProb >= 0.3 ? 'Balanced' : 'Medium',
    stats: {
      home: {
        avgFor: home.stats.avgFor,
        avgAgainst: home.stats.avgAgainst,
        form: home.stats.form,
        homeAdvantage: home.stats.homeAdvantage,
        attackStrength: home.stats.attackStrength,
        defenseStrength: home.stats.defenseStrength,
        formIndex: home.stats.formIndex,
        strengthIndex: home.stats.strengthIndex,
        league: home.stats.league,
      },
      away: {
        avgFor: away.stats.avgFor,
        avgAgainst: away.stats.avgAgainst,
        form: away.stats.form,
        homeAdvantage: away.stats.homeAdvantage,
        attackStrength: away.stats.attackStrength,
        defenseStrength: away.stats.defenseStrength,
        formIndex: away.stats.formIndex,
        strengthIndex: away.stats.strengthIndex,
        league: away.stats.league,
      },
    },
    liveSummary: cache.summary,
  };
}

function generateTextAnalysis(homeName, awayName, home, away, prediction) {
  const sentences = [];
  sentences.push(`${homeName} host ${awayName} with live SportsDB data shaping the forecast.`);
  sentences.push(`${homeName} carry the stronger attacking profile, while ${awayName} have been more fragile defensively in recent games.`);
  sentences.push(`Form trends lean toward ${homeName}, but ${awayName} still have enough quality to keep the match tight.`);
  if (Math.abs(home.homeAdvantage) > 0.2) {
    sentences.push(`The home edge remains meaningful and tilts the forecast slightly toward ${homeName}.`);
  }
  sentences.push(`A ${prediction.predictedScore} scoreline fits the balance of the live numbers and current form picture.`);
  return sentences.join(' ');
}

async function buildCache() {
  const liveData = await loadLiveSoccerData();
  cache.source = 'sportsdb';
  cache.leagues = liveData.leagues;
  cache.teams = liveData.teams;
  cache.teamMap = new Map(liveData.teams.map(team => [team.name, team]));
  cache.summary = liveData.summary;
  cache.loadedAt = new Date().toISOString();
  console.log(`Loaded ${cache.teams.length} teams across ${cache.leagues.length} SportsDB leagues (${CATALOG_MODE})`);
}

app.get('/meta', (req, res) => {
  res.json({
    source: cache.source,
    loadedAt: cache.loadedAt,
    leagueCount: cache.leagues.length,
    teamCount: cache.teams.length,
    catalogMode: CATALOG_MODE,
    catalogLabel: CATALOG_MODE === 'world-cup-test' ? '2026 FIFA World Cup test pool' : 'live sports catalog',
  });
});

app.get('/teams', (req, res) => {
  res.json({
    teams: cache.teams.map(team => team.name),
    leagues: cache.leagues,
    summary: cache.summary,
    source: cache.source,
    loadedAt: cache.loadedAt,
    catalogMode: CATALOG_MODE,
    catalogLabel: CATALOG_MODE === 'world-cup-test' ? '2026 FIFA World Cup test pool' : 'live sports catalog',
  });
});

app.get('/search-teams', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ teams: [] });

  try {
    const payload = await fetchJSON(`https://www.thesportsdb.com/api/v1/json/${SPORTSDB_API_KEY}/searchteams.php?t=${encodeURIComponent(q)}`);
    const teams = Array.isArray(payload?.teams) ? payload.teams : [];
    const results = teams
      .filter(team => team && team.strTeam && String(team.strSport || '').toLowerCase() === 'soccer')
      .map(team => ({
        id: String(team.idTeam),
        name: team.strTeam,
        league: team.strLeague || '',
        badge: team.strTeamBadge || '',
      }))
      .filter((team, index, array) => array.findIndex(item => item.name === team.name) === index)
      .slice(0, 20);

    res.json({ teams: results, source: 'sportsdb-search' });
  } catch (error) {
    res.status(502).json({ error: 'Live team search failed', detail: String(error.message || error) });
  }
});

app.get('/predict-match', (req, res) => {
  const { homeTeam, awayTeam } = req.query;
  if (!homeTeam || !awayTeam) return res.status(400).json({ error: 'homeTeam and awayTeam required' });

  predictMatch(homeTeam, awayTeam)
    .then(result => {
      if (!result) return res.status(404).json({ error: 'Team not found' });

      const analysis = generateTextAnalysis(homeTeam, awayTeam, result.stats.home, result.stats.away, result);
      return res.json({
        ...result,
        analysis,
        source: cache.source,
        refreshedAt: cache.loadedAt,
      });
    })
    .catch(error => res.status(502).json({ error: 'Live data lookup failed', detail: String(error.message || error) }));
});

app.get('/insights', async (req, res) => {
  const { homeTeam, awayTeam } = req.query;
  if (!homeTeam || !awayTeam) return res.status(400).json({ error: 'homeTeam and awayTeam required' });

  const result = await predictMatch(homeTeam, awayTeam);
  if (!result) return res.status(404).json({ error: 'Team not found' });

  const payload = {
    home: {
      name: homeTeam,
      league: result.stats.home.league,
      avgFor: result.stats.home.avgFor,
      avgAgainst: result.stats.home.avgAgainst,
      form: result.stats.home.form,
      homeAdvantage: result.stats.home.homeAdvantage,
      attackStrength: result.stats.home.attackStrength,
      defenseStrength: result.stats.home.defenseStrength,
      formIndex: result.stats.home.formIndex,
      strengthIndex: result.stats.home.strengthIndex,
    },
    away: {
      name: awayTeam,
      league: result.stats.away.league,
      avgFor: result.stats.away.avgFor,
      avgAgainst: result.stats.away.avgAgainst,
      form: result.stats.away.form,
      homeAdvantage: result.stats.away.homeAdvantage,
      attackStrength: result.stats.away.attackStrength,
      defenseStrength: result.stats.away.defenseStrength,
      formIndex: result.stats.away.formIndex,
      strengthIndex: result.stats.away.strengthIndex,
    },
    probabilities: result.probabilities,
    predictedScore: result.predictedScore,
    leaguesLoaded: cache.leagues.length,
  };

  if (!OPENAI_API_KEY) {
    return res.json({ bullets: generateTextAnalysis(homeTeam, awayTeam, result.stats.home, result.stats.away, result), source: 'fallback-commentary', payload });
  }

  const system = 'You are a professional football commentator. Using only the supplied live match statistics, produce 3 to 5 concise analyst-style bullet points. Do NOT compute numbers or probabilities; use the data only as context. Keep the tone professional and confident.';
  const user = `Live stats JSON: ${JSON.stringify(payload)}\n\nWrite 3-5 bullet points, each one sentence.`;

  try {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        max_tokens: 280,
        temperature: 0.55,
      }),
    });

    if (!resp.ok) {
      const txt = await resp.text();
      return res.status(502).json({ error: 'OpenAI error', detail: txt });
    }

    const data = await resp.json();
    const out = data?.choices?.[0]?.message?.content || '';
    return res.json({ bullets: out, source: 'openai', payload });
  } catch (error) {
    return res.status(500).json({ error: 'OpenAI request failed', detail: String(error) });
  }
});

const PORT = process.env.PORT || 3000;

async function start() {
  await buildCache();
  app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

start().catch(error => {
  console.error('Failed to start backend:', error);
  process.exit(1);
});

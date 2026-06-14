import { useState, useMemo } from 'react'
import {
  MapPin, Clock, ExternalLink, BookmarkPlus, BookmarkCheck,
  RefreshCw, Search, SlidersHorizontal, X,
} from 'lucide-react'
import { useJobsViewModel } from '@/viewmodels/useJobsViewModel'
import type { Job } from '@/types'

// ── Source metadata ────────────────────────────────────────────────────────────
const SOURCE_LABELS: Record<string, string> = {
  GREENHOUSE: 'Greenhouse',
  REMOTEOK:   'RemoteOK',
  LEVER:      'Lever',
  REMOTIVE:   'Remotive',
  NAUKRI:     'Naukri',
}
const SOURCE_COLORS: Record<string, string> = {
  GREENHOUSE: 'bg-emerald-100 text-emerald-700',
  REMOTEOK:   'bg-sky-100 text-sky-700',
  LEVER:      'bg-violet-100 text-violet-700',
  REMOTIVE:   'bg-teal-100 text-teal-700',
  NAUKRI:     'bg-orange-100 text-orange-700',
}
const WORK_MODES  = ['REMOTE', 'HYBRID', 'ONSITE']
const WORK_LABELS: Record<string, string> = { REMOTE: 'Remote', HYBRID: 'Hybrid', ONSITE: 'On-site' }


function sl(src: string) { return SOURCE_LABELS[src] ?? src }
function sc(src: string) { return SOURCE_COLORS[src] ?? 'bg-gray-100 text-gray-600' }

function toggleSet(arr: string[], value: string): string[] {
  return arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value]
}

interface Filters {
  keyword:   string
  locations: string[]   // multi-select from unique job locations
  workModes: string[]
  sources:   string[]
  sortBy:    'newest' | 'oldest' | 'company'
}

const DEFAULT_FILTERS: Filters = {
  keyword:   '',
  locations: [],
  workModes: [],
  sources:   [],
  sortBy:    'newest',
}

function CheckPill({
  label, active, onClick, color,
}: { label: string; active: boolean; onClick: () => void; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
        active
          ? (color ?? 'bg-brand-600 border-brand-600 text-white')
          : 'bg-white text-gray-600 border-gray-200 hover:border-brand-400 hover:text-brand-600'
      }`}
    >
      {label}
    </button>
  )
}

function applyFilters(jobs: Job[], f: Filters): Job[] {
  let result = jobs

  if (f.keyword.trim()) {
    const kw = f.keyword.toLowerCase()
    result = result.filter(j =>
      j.title.toLowerCase().includes(kw) ||
      j.company.toLowerCase().includes(kw) ||
      (j.location ?? '').toLowerCase().includes(kw) ||
      j.requiredSkills.some(s => s.toLowerCase().includes(kw))
    )
  }

  if (f.locations.length) {
    result = result.filter(j =>
      f.locations.some(loc => (j.location ?? '').toLowerCase().includes(loc.toLowerCase()))
    )
  }

  if (f.workModes.length) {
    result = result.filter(j =>
      j.workMode && f.workModes.includes(j.workMode.toUpperCase())
    )
  }

  if (f.sources.length) {
    result = result.filter(j => f.sources.includes(j.source))
  }

  result = [...result].sort((a, b) => {
    if (f.sortBy === 'newest') return new Date(b.postedAt ?? 0).getTime() - new Date(a.postedAt ?? 0).getTime()
    if (f.sortBy === 'oldest') return new Date(a.postedAt ?? 0).getTime() - new Date(b.postedAt ?? 0).getTime()
    if (f.sortBy === 'company') return a.company.localeCompare(b.company)
    return 0
  })

  return result
}

export default function Jobs() {
  const { jobs, totalElements, isLoading, isRefetching, savedJobIds, saveJob, refresh } = useJobsViewModel()
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [showFilters, setShowFilters] = useState(true)
  const [selectedSource, setSelectedSource] = useState<string | null>(null)

  // Derive unique location options from loaded jobs (top cities)
  const locationOptions = useMemo(() => {
    const counts: Record<string, number> = {}
    jobs.forEach((j: Job) => {
      const loc = (j.location ?? '').split(',')[0].trim()
      if (loc && loc.toLowerCase() !== 'remote' && loc.length > 1) {
        counts[loc] = (counts[loc] ?? 0) + 1
      }
    })
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([loc]) => loc)
  }, [jobs])

  const sources = useMemo(() => {
    const set = new Set(jobs.map((j: Job) => j.source))
    return Array.from(set).sort()
  }, [jobs])

  // Combined: source tab selection + panel filters
  const filteredJobs = useMemo(() => {
    const sourceFiltered = selectedSource
      ? jobs.filter((j: Job) => j.source === selectedSource)
      : jobs
    return applyFilters(sourceFiltered, filters)
  }, [jobs, selectedSource, filters])

  const grouped = useMemo(() => {
    const filtered = applyFilters(
      selectedSource ? jobs.filter((j: Job) => j.source === selectedSource) : jobs,
      filters,
    )
    const srcOrder = selectedSource ? [selectedSource] : sources
    return srcOrder.reduce<Record<string, Job[]>>((acc, src) => {
      const group = filtered.filter(j => j.source === src)
      if (group.length > 0) acc[src] = group
      return acc
    }, {})
  }, [jobs, sources, selectedSource, filters])

  const hasActiveFilters = filters.keyword || filters.locations.length || filters.workModes.length || filters.sources.length

  const clearFilters = () => setFilters(DEFAULT_FILTERS)

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Loading jobs…</div>
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Job Discoveries</h1>
          <p className="text-gray-500 mt-0.5">
            {filteredJobs.length} of {totalElements} jobs
            {hasActiveFilters && <span className="text-brand-600 ml-1">· filtered</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters(f => !f)}
            className={`btn-secondary flex items-center gap-2 ${showFilters ? 'bg-gray-100' : ''}`}
          >
            <SlidersHorizontal size={15} /> Filters
            {hasActiveFilters && (
              <span className="ml-0.5 px-1.5 py-0.5 bg-brand-600 text-white rounded-full text-xs leading-none">
                {[filters.keyword ? 1 : 0, filters.locations.length, filters.workModes.length, filters.sources.length]
                  .reduce((a, b) => a + b, 0)}
              </span>
            )}
          </button>
          <button
            onClick={() => refresh()}
            disabled={isRefetching}
            className="btn-secondary flex items-center gap-2 disabled:opacity-60"
          >
            <RefreshCw size={15} className={isRefetching ? 'animate-spin' : ''} />
            {isRefetching ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="card border border-gray-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-900 text-sm">Filters</h3>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="text-xs text-brand-600 hover:underline flex items-center gap-1">
                <X size={11} /> Clear all
              </button>
            )}
          </div>

          {/* Keyword search */}
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by title, company, or skill…"
              value={filters.keyword}
              onChange={e => setFilters(f => ({ ...f, keyword: e.target.value }))}
              className="input pl-9 text-sm"
            />
            {filters.keyword && (
              <button
                onClick={() => setFilters(f => ({ ...f, keyword: '' }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Source / Site */}
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Site</p>
              <div className="flex flex-wrap gap-1.5">
                {sources.map(src => (
                  <CheckPill
                    key={src}
                    label={`${sl(src)} (${jobs.filter((j: Job) => j.source === src).length})`}
                    active={filters.sources.includes(src)}
                    onClick={() => setFilters(f => ({ ...f, sources: toggleSet(f.sources, src) }))}
                    color={`${sc(src).replace('text-', 'border-').split(' ')[0]} ${sc(src)}`}
                  />
                ))}
              </div>
            </div>

            {/* Work Mode */}
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Work Type</p>
              <div className="flex flex-wrap gap-1.5">
                {WORK_MODES.map(m => (
                  <CheckPill
                    key={m}
                    label={WORK_LABELS[m]}
                    active={filters.workModes.includes(m)}
                    onClick={() => setFilters(f => ({ ...f, workModes: toggleSet(f.workModes, m) }))}
                  />
                ))}
              </div>
            </div>

            {/* Location */}
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Location</p>
              <div className="flex flex-wrap gap-1.5">
                {locationOptions.slice(0, 6).map(loc => (
                  <CheckPill
                    key={loc}
                    label={loc}
                    active={filters.locations.includes(loc)}
                    onClick={() => setFilters(f => ({ ...f, locations: toggleSet(f.locations, loc) }))}
                  />
                ))}
              </div>
            </div>

            {/* Sort */}
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Sort By</p>
              <div className="flex flex-wrap gap-1.5">
                {(['newest', 'oldest', 'company'] as const).map(s => (
                  <CheckPill
                    key={s}
                    label={s === 'newest' ? 'Newest' : s === 'oldest' ? 'Oldest' : 'Company A–Z'}
                    active={filters.sortBy === s}
                    onClick={() => setFilters(f => ({ ...f, sortBy: s }))}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Site tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedSource(null)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
            selectedSource === null ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          All Sites ({totalElements})
        </button>
        {sources.map(src => (
          <button
            key={src}
            onClick={() => setSelectedSource(src === selectedSource ? null : src)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              selectedSource === src ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {sl(src)} ({jobs.filter((j: Job) => j.source === src).length})
          </button>
        ))}
      </div>

      {/* Jobs grouped by source */}
      {Object.entries(grouped).map(([src, srcJobs]) => (
        <div key={src} className="space-y-3">
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${sc(src)}`}>
              {sl(src)}
            </span>
            <span className="text-sm text-gray-400">{srcJobs.length} jobs</span>
            <div className="flex-1 h-px bg-gray-100" />
          </div>

          <div className="space-y-3">
            {srcJobs.map((job: Job) => (
              <div key={job.id} className="card hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {job.sourceUrl ? (
                      <a
                        href={job.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-gray-900 hover:text-brand-600 hover:underline inline-flex items-center gap-1 group"
                      >
                        {job.title}
                        <ExternalLink size={13} className="opacity-0 group-hover:opacity-60 transition-opacity shrink-0" />
                      </a>
                    ) : (
                      <span className="font-semibold text-gray-900">{job.title}</span>
                    )}

                    <div className="flex items-center gap-2 flex-wrap mt-0.5">
                      <span className="text-gray-600 text-sm">{job.company}</span>
                      {job.workMode && (
                        <span className="px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded text-xs">
                          {WORK_LABELS[job.workMode] ?? job.workMode}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                      {job.location && (
                        <span className="flex items-center gap-1">
                          <MapPin size={13} /> {job.location}
                        </span>
                      )}
                      {job.postedAt && (
                        <span className="flex items-center gap-1">
                          <Clock size={13} />
                          {new Date(job.postedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    {job.requiredSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {job.requiredSkills.slice(0, 6).map(s => (
                          <span key={s} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">{s}</span>
                        ))}
                        {job.requiredSkills.length > 6 && (
                          <span className="px-2 py-0.5 text-gray-400 text-xs">+{job.requiredSkills.length - 6} more</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0">
                    <button
                      onClick={() => saveJob(job.id)}
                      disabled={savedJobIds.has(job.id)}
                      className="p-2 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      title={savedJobIds.has(job.id) ? 'Already saved' : 'Save job'}
                    >
                      {savedJobIds.has(job.id)
                        ? <BookmarkCheck size={18} className="text-brand-600" />
                        : <BookmarkPlus size={18} />}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {filteredJobs.length === 0 && !isLoading && (
        <div className="card text-center py-16 text-gray-400">
          {hasActiveFilters
            ? <p>No jobs match your filters. <button onClick={clearFilters} className="text-brand-600 underline">Clear filters</button></p>
            : <p>No jobs discovered yet. Complete your profile to start scanning.</p>}
        </div>
      )}
    </div>
  )
}

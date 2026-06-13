import { MapPin, Clock, ExternalLink, BookmarkPlus, BookmarkCheck } from 'lucide-react'
import Badge from '@/components/common/Badge'
import { useJobsViewModel } from '@/viewmodels/useJobsViewModel'
import type { Job } from '@/types'

export default function Jobs() {
  const { jobs, totalElements, isLoading, savedJobIds, saveJob } = useJobsViewModel()

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Loading jobs…</div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Job Discoveries</h1>
          <p className="text-gray-500 mt-1">{totalElements} jobs found</p>
        </div>
      </div>

      <div className="space-y-3">
        {jobs.map((job: Job) => (
          <div key={job.id} className="card hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-gray-900 truncate">{job.title}</h3>
                  <Badge label={job.source} variant="default" />
                </div>
                <p className="text-gray-600 text-sm mt-0.5">{job.company}</p>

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
                    {job.requiredSkills.slice(0, 6).map((s) => (
                      <span key={s} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">{s}</span>
                    ))}
                    {job.requiredSkills.length > 6 && (
                      <span className="px-2 py-0.5 text-gray-400 text-xs">+{job.requiredSkills.length - 6} more</span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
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
                {job.sourceUrl && (
                  <a
                    href={job.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                  >
                    <ExternalLink size={18} />
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}

        {jobs.length === 0 && (
          <div className="card text-center py-16 text-gray-400">
            <p>No jobs discovered yet. Complete your profile to start scanning.</p>
          </div>
        )}
      </div>
    </div>
  )
}

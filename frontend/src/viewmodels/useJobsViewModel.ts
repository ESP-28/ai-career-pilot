import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { jobsApi, trackerApi } from '@/api/endpoints'
import type { Job } from '@/types'

export interface JobsViewModel {
  jobs: Job[]
  totalElements: number
  isLoading: boolean
  isSaving: boolean
  isRefetching: boolean
  savedJobIds: Set<string>
  saveJob: (jobId: string) => void
  refresh: () => void
}

export function useJobsViewModel(): JobsViewModel {
  const qc = useQueryClient()

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => jobsApi.list().then((r) => r.data.data),
    staleTime: 0,
  })

  const { data: applications = [] } = useQuery({
    queryKey: ['applications'],
    queryFn: () => trackerApi.list().then((r) => r.data.data ?? []),
  })

  const saveMutation = useMutation({
    mutationFn: (jobId: string) => trackerApi.saveJob(jobId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['applications'] }),
  })

  const savedJobIds = new Set((applications as { job: { id: string } }[]).map((a) => a.job.id))

  return {
    jobs: data?.content ?? [],
    totalElements: data?.totalElements ?? 0,
    isLoading,
    isSaving: saveMutation.isPending,
    isRefetching: isFetching && !isLoading,
    savedJobIds,
    saveJob: saveMutation.mutate,
    refresh: refetch,
  }
}

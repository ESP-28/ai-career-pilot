import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { profileApi } from '@/api/endpoints'
import type { CandidateProfile, CandidateSkill, UpdatePreferencesRequest } from '@/types'

export interface SkillConfirmPayload {
  skillName: string
  proficiency: string
}

export interface ProfileViewModel {
  profile: CandidateProfile | undefined
  pendingSkills: CandidateSkill[]
  confirmedSkills: CandidateSkill[]
  isLoading: boolean
  isConfirming: boolean
  isSaving: boolean
  confirmSkills: (skills: SkillConfirmPayload[]) => void
  updatePreferences: (data: UpdatePreferencesRequest) => void
}

export function useProfileViewModel(): ProfileViewModel {
  const qc = useQueryClient()

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: () => profileApi.get().then((r) => r.data.data),
  })

  const confirmMutation = useMutation({
    mutationFn: (skills: SkillConfirmPayload[]) => profileApi.confirmSkills(skills),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  })

  const updateMutation = useMutation({
    mutationFn: (data: UpdatePreferencesRequest) => profileApi.updatePreferences(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  })

  return {
    profile,
    pendingSkills: profile?.skills.filter((s) => s.inferred && !s.confirmed) ?? [],
    confirmedSkills: profile?.skills.filter((s) => s.confirmed) ?? [],
    isLoading,
    isConfirming: confirmMutation.isPending,
    isSaving: updateMutation.isPending,
    confirmSkills: confirmMutation.mutate,
    updatePreferences: updateMutation.mutate,
  }
}

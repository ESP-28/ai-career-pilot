import { useCallback, useState } from 'react'
import { resumeApi } from '@/api/endpoints'

export type UploadState = 'idle' | 'uploading' | 'extracting' | 'done' | 'error'

export interface ResumeViewModel {
  uploadState: UploadState
  message: string
  isProcessing: boolean
  onFileDrop: (files: File[]) => Promise<void>
  reset: () => void
}

export function useResumeViewModel(): ResumeViewModel {
  const [uploadState, setUploadState] = useState<UploadState>('idle')
  const [message, setMessage] = useState('')

  const onFileDrop = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return

    try {
      setUploadState('uploading')
      setMessage('Uploading resume…')
      const uploadRes = await resumeApi.upload(file)
      const resumeId = uploadRes.data?.data?.id

      setUploadState('extracting')
      setMessage('Extracting skills with AI…')
      await resumeApi.extractSkills(resumeId)

      setUploadState('done')
      setMessage('Skills extracted successfully! Head to your Profile to review them.')
    } catch {
      setUploadState('error')
      setMessage('Upload failed. Please try again.')
    }
  }, [])

  const reset = useCallback(() => {
    setUploadState('idle')
    setMessage('')
  }, [])

  return {
    uploadState,
    message,
    isProcessing: uploadState === 'uploading' || uploadState === 'extracting',
    onFileDrop,
    reset,
  }
}

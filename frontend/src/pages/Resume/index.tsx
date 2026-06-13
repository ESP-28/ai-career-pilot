import { useDropzone } from 'react-dropzone'
import { Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react'
import { clsx } from 'clsx'
import { useResumeViewModel } from '@/viewmodels/useResumeViewModel'

export default function Resume() {
  const { uploadState, message, isProcessing, onFileDrop, reset } = useResumeViewModel()

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onFileDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxFiles: 1,
    disabled: isProcessing,
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Resume Upload</h1>
        <p className="text-gray-500 mt-1">Upload your resume — AI will extract your skills automatically.</p>
      </div>

      <div
        {...getRootProps()}
        className={clsx(
          'card border-2 border-dashed cursor-pointer transition-colors text-center py-16',
          isDragActive ? 'border-brand-500 bg-brand-50' : 'border-gray-300 hover:border-brand-400',
          isProcessing && 'opacity-50 cursor-wait',
        )}
      >
        <input {...getInputProps()} />
        <Upload size={40} className="mx-auto text-gray-400 mb-3" />
        <p className="text-gray-700 font-medium">
          {isDragActive ? 'Drop your resume here' : 'Drag & drop your resume, or click to browse'}
        </p>
        <p className="text-sm text-gray-400 mt-1">PDF or DOCX · Max 20 MB</p>
      </div>

      {message && (
        <div className={clsx('flex items-center gap-3 p-4 rounded-lg', {
          'bg-blue-50 text-blue-800':   uploadState === 'uploading' || uploadState === 'extracting',
          'bg-green-50 text-green-800': uploadState === 'done',
          'bg-red-50 text-red-800':     uploadState === 'error',
        })}>
          {uploadState === 'done'  && <CheckCircle size={18} />}
          {uploadState === 'error' && <AlertCircle size={18} />}
          {isProcessing && <FileText size={18} className="animate-pulse" />}
          <span className="text-sm flex-1">{message}</span>
          {uploadState === 'done' && (
            <button onClick={reset} className="text-xs underline opacity-70 hover:opacity-100">
              Upload another
            </button>
          )}
        </div>
      )}
    </div>
  )
}

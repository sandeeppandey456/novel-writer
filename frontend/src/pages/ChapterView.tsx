import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { chaptersApi, projectsApi } from '../api/client'
import { useStore } from '../stores/useStore'
import {
    ArrowLeft,
    ArrowRight,
    Loader2,
    Play,
    RefreshCw,
    CheckCircle2,
    MessageSquare,
    Send,
    Clock
} from 'lucide-react'

export default function ChapterView() {
    const { id, num } = useParams<{ id: string; num: string }>()
    const queryClient = useQueryClient()
    const { addNotification } = useStore()
    const projectId = parseInt(id || '0')
    const chapterNum = parseInt(num || '1')

    const [feedbackText, setFeedbackText] = useState('')
    const [showFeedback, setShowFeedback] = useState(false)

    const { data: project } = useQuery({
        queryKey: ['project', projectId],
        queryFn: () => projectsApi.get(projectId).then(res => res.data),
        enabled: !!projectId,
    })

    const { data: chapter, isLoading } = useQuery({
        queryKey: ['chapter', projectId, chapterNum],
        queryFn: () => chaptersApi.get(projectId, chapterNum).then(res => res.data),
        enabled: !!projectId && !!chapterNum,
        refetchInterval: (data) => {
            // Poll while writing or refining
            if (data?.status === 'writing' || data?.status === 'refining') {
                return 3000
            }
            return false
        },
    })

    const { data: feedbacks } = useQuery({
        queryKey: ['feedback', projectId, chapterNum],
        queryFn: () => chaptersApi.getFeedback(projectId, chapterNum).then(res => res.data),
        enabled: !!projectId && !!chapterNum,
    })

    const generateMutation = useMutation({
        mutationFn: () => chaptersApi.generate(projectId, chapterNum),
        onSuccess: () => {
            addNotification({ type: 'info', message: 'Started writing chapter...' })
            queryClient.invalidateQueries({ queryKey: ['chapter', projectId, chapterNum] })
        },
    })

    const addFeedbackMutation = useMutation({
        mutationFn: (content: string) => chaptersApi.addFeedback(projectId, chapterNum, content),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Feedback added' })
            setFeedbackText('')
            queryClient.invalidateQueries({ queryKey: ['feedback', projectId, chapterNum] })
            queryClient.invalidateQueries({ queryKey: ['chapter', projectId, chapterNum] })
        },
    })

    const refineMutation = useMutation({
        mutationFn: () => chaptersApi.refine(projectId, chapterNum),
        onSuccess: () => {
            addNotification({ type: 'info', message: 'Refining chapter with feedback...' })
            queryClient.invalidateQueries({ queryKey: ['chapter', projectId, chapterNum] })
        },
    })

    const publishMutation = useMutation({
        mutationFn: () => chaptersApi.publish(projectId, chapterNum),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Chapter published!' })
            queryClient.invalidateQueries({ queryKey: ['chapter', projectId, chapterNum] })
            queryClient.invalidateQueries({ queryKey: ['chapters', projectId] })
        },
    })

    const { data: allChapters } = useQuery({
        queryKey: ['chapters', projectId],
        queryFn: () => chaptersApi.list(projectId).then(res => res.data),
        enabled: !!projectId,
    })

    const totalChapters = allChapters?.length || 1

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-accent-500 animate-spin" />
            </div>
        )
    }

    if (!chapter) {
        return (
            <div className="glass-card p-8 text-center">
                <p className="text-surface-400">Chapter not found</p>
            </div>
        )
    }

    const isWriting = chapter.status === 'writing'
    const isRefining = chapter.status === 'refining'
    const isPublished = chapter.status === 'published'
    const hasFeedback = feedbacks && feedbacks.some(f => !f.is_processed)
    const hasContent = !!chapter.content

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <Link to={`/project/${projectId}`} className="btn-ghost">
                        <ArrowLeft className="w-4 h-4" />
                    </Link>
                    <div>
                        <p className="text-sm text-surface-400">
                            {project?.title || 'Untitled Book'}
                        </p>
                        <h1 className="text-2xl font-display font-bold text-surface-100">
                            Chapter {chapterNum}: {chapter.title || 'Untitled'}
                        </h1>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-sm text-surface-400">
                        {chapter.word_count.toLocaleString()} / {chapter.target_word_count.toLocaleString()} words
                    </span>
                    <span className={`badge ${isPublished ? 'badge-success' :
                            isWriting || isRefining ? 'badge-progress' :
                                'badge-pending'
                        }`}>
                        {chapter.status}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main content area */}
                <div className="lg:col-span-2">
                    <div className="glass-card p-6">
                        {!hasContent && !isWriting && (
                            <div className="text-center py-12">
                                <p className="text-surface-400 mb-4">No content yet</p>
                                <button
                                    onClick={() => generateMutation.mutate()}
                                    disabled={generateMutation.isPending}
                                    className="btn-primary inline-flex items-center gap-2"
                                >
                                    {generateMutation.isPending ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Play className="w-4 h-4" />
                                    )}
                                    Generate Chapter
                                </button>
                            </div>
                        )}

                        {isWriting && (
                            <div className="text-center py-12">
                                <Loader2 className="w-12 h-12 text-accent-500 animate-spin mx-auto mb-4" />
                                <p className="text-surface-300">Writing chapter content...</p>
                                <p className="text-sm text-surface-500 mt-2">This may take a few minutes</p>
                            </div>
                        )}

                        {isRefining && (
                            <div className="text-center py-12">
                                <Loader2 className="w-12 h-12 text-purple-500 animate-spin mx-auto mb-4" />
                                <p className="text-surface-300">Refining chapter with your feedback...</p>
                            </div>
                        )}

                        {hasContent && !isWriting && !isRefining && (
                            <div className="prose prose-invert max-w-none">
                                <div
                                    className="text-surface-200 leading-relaxed whitespace-pre-wrap"
                                    style={{ fontFamily: 'Georgia, serif', fontSize: '1.1rem', lineHeight: '1.8' }}
                                >
                                    {chapter.content}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Navigation */}
                    <div className="flex items-center justify-between mt-6">
                        <Link
                            to={chapterNum > 1 ? `/project/${projectId}/chapters/${chapterNum - 1}` : '#'}
                            className={`btn-ghost flex items-center gap-2 ${chapterNum === 1 ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Previous
                        </Link>

                        <span className="text-surface-400">
                            Chapter {chapterNum} of {totalChapters}
                        </span>

                        <Link
                            to={chapterNum < totalChapters ? `/project/${projectId}/chapters/${chapterNum + 1}` : '#'}
                            className={`btn-ghost flex items-center gap-2 ${chapterNum === totalChapters ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                            Next
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>

                {/* Sidebar - Actions & Feedback */}
                <div className="space-y-6">
                    {/* Actions */}
                    {hasContent && !isPublished && (
                        <div className="glass-card p-4 space-y-3">
                            <h3 className="font-semibold text-surface-100">Actions</h3>

                            {hasFeedback && (
                                <button
                                    onClick={() => refineMutation.mutate()}
                                    disabled={refineMutation.isPending || isRefining}
                                    className="btn-primary w-full flex items-center justify-center gap-2"
                                >
                                    {refineMutation.isPending || isRefining ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <RefreshCw className="w-4 h-4" />
                                    )}
                                    Process Feedback
                                </button>
                            )}

                            <button
                                onClick={() => publishMutation.mutate()}
                                disabled={publishMutation.isPending}
                                className="btn-secondary w-full flex items-center justify-center gap-2"
                            >
                                {publishMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="w-4 h-4" />
                                )}
                                Publish Chapter
                            </button>

                            <button
                                onClick={() => generateMutation.mutate()}
                                disabled={generateMutation.isPending || isWriting}
                                className="btn-ghost w-full text-sm"
                            >
                                Regenerate
                            </button>
                        </div>
                    )}

                    {/* Feedback section */}
                    {hasContent && (
                        <div className="glass-card p-4">
                            <button
                                onClick={() => setShowFeedback(!showFeedback)}
                                className="w-full flex items-center justify-between text-left"
                            >
                                <h3 className="font-semibold text-surface-100 flex items-center gap-2">
                                    <MessageSquare className="w-4 h-4 text-accent-400" />
                                    Feedback
                                </h3>
                                <span className="text-sm text-surface-400">
                                    {feedbacks?.length || 0} items
                                </span>
                            </button>

                            {showFeedback && (
                                <div className="mt-4 space-y-4">
                                    {/* Feedback input */}
                                    {!isPublished && (
                                        <div>
                                            <textarea
                                                value={feedbackText}
                                                onChange={(e) => setFeedbackText(e.target.value)}
                                                className="textarea-field h-24"
                                                placeholder="Add your feedback for this chapter..."
                                            />
                                            <button
                                                onClick={() => addFeedbackMutation.mutate(feedbackText)}
                                                disabled={!feedbackText.trim() || addFeedbackMutation.isPending}
                                                className="btn-primary mt-2 w-full flex items-center justify-center gap-2"
                                            >
                                                {addFeedbackMutation.isPending ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <Send className="w-4 h-4" />
                                                )}
                                                Submit Feedback
                                            </button>
                                        </div>
                                    )}

                                    {/* Previous feedback */}
                                    {feedbacks && feedbacks.length > 0 && (
                                        <div className="space-y-2 max-h-64 overflow-y-auto">
                                            {feedbacks.map((fb) => (
                                                <div
                                                    key={fb.id}
                                                    className={`p-3 rounded-lg text-sm ${fb.is_processed
                                                            ? 'bg-surface-800/30 text-surface-500'
                                                            : 'bg-surface-800/50 text-surface-300'
                                                        }`}
                                                >
                                                    <p>{fb.content}</p>
                                                    <div className="flex items-center gap-2 mt-2 text-xs text-surface-500">
                                                        {fb.is_processed ? (
                                                            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                                        ) : (
                                                            <Clock className="w-3 h-3" />
                                                        )}
                                                        {fb.is_processed ? 'Processed' : 'Pending'}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Version info */}
                    {hasContent && (
                        <div className="glass-card p-4">
                            <h3 className="font-semibold text-surface-100 mb-2">Version</h3>
                            <p className="text-sm text-surface-400">
                                Version {chapter.version || 1}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

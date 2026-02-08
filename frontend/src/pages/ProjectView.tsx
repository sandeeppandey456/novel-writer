import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { projectsApi, outlineApi, chaptersApi, exportApi, Project, Chapter } from '../api/client'
import { useStore } from '../stores/useStore'
import {
    BookOpen,
    FileEdit,
    Sparkles,
    Download,
    Trash2,
    Loader2,
    CheckCircle2,
    Clock,
    ArrowRight,
    Play,
    FileText,
    Users,
    Map,
    BarChart3
} from 'lucide-react'

const statusLabels: Record<string, string> = {
    draft: 'Draft',
    outlining: 'Generating Outline...',
    outline_ready: 'Outline Ready',
    writing: 'Writing Chapters...',
    reviewing: 'Under Review',
    completed: 'Completed',
}

export default function ProjectView() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { addNotification } = useStore()
    const projectId = parseInt(id || '0')

    const { data: project, isLoading: loadingProject } = useQuery({
        queryKey: ['project', projectId],
        queryFn: () => projectsApi.get(projectId).then(res => res.data),
        enabled: !!projectId,
    })

    const { data: chapters } = useQuery({
        queryKey: ['chapters', projectId],
        queryFn: () => chaptersApi.list(projectId).then(res => res.data),
        enabled: !!projectId,
    })

    const generateOutlineMutation = useMutation({
        mutationFn: () => outlineApi.generate(projectId),
        onSuccess: () => {
            addNotification({ type: 'info', message: 'Outline generation started!' })
            queryClient.invalidateQueries({ queryKey: ['project', projectId] })
        },
        onError: () => {
            addNotification({ type: 'error', message: 'Failed to start outline generation' })
        },
    })

    const generateAllChaptersMutation = useMutation({
        mutationFn: () => chaptersApi.generateAll(projectId),
        onSuccess: () => {
            addNotification({ type: 'info', message: 'Started writing all chapters!' })
            queryClient.invalidateQueries({ queryKey: ['project', projectId] })
        },
        onError: () => {
            addNotification({ type: 'error', message: 'Failed to start writing' })
        },
    })

    const exportMutation = useMutation({
        mutationFn: (format: 'latex' | 'docx') => exportApi.export(projectId, format),
        onSuccess: async (response) => {
            const { filename, download_url } = response.data
            // Trigger download
            const blob = await exportApi.download(projectId, filename)
            const url = window.URL.createObjectURL(new Blob([blob.data]))
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', filename)
            document.body.appendChild(link)
            link.click()
            link.remove()
            addNotification({ type: 'success', message: `Exported as ${filename}` })
        },
        onError: () => {
            addNotification({ type: 'error', message: 'Export failed' })
        },
    })

    const deleteMutation = useMutation({
        mutationFn: () => projectsApi.delete(projectId),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Project deleted' })
            navigate('/')
        },
    })

    if (loadingProject) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-accent-500 animate-spin" />
            </div>
        )
    }

    if (!project) {
        return (
            <div className="glass-card p-8 text-center">
                <p className="text-surface-400">Project not found</p>
            </div>
        )
    }

    const canGenerateOutline = project.status === 'draft'
    const canEditOutline = project.status === 'outline_ready' || project.status === 'outlining'
    const canWriteChapters = project.status === 'outline_ready' && chapters && chapters.length > 0
    const canExport = chapters && chapters.some(c => c.content)

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="flex items-start justify-between mb-8">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-xl bg-gradient-to-br from-accent-500/20 to-primary-500/20">
                            <BookOpen className="w-6 h-6 text-accent-400" />
                        </div>
                        <span className="badge badge-progress">
                            {statusLabels[project.status] || project.status}
                        </span>
                    </div>
                    <h1 className="text-3xl font-display font-bold text-surface-100">
                        {project.title || 'Untitled Book'}
                    </h1>
                    <p className="text-surface-400 mt-2 max-w-2xl">
                        {project.theme}
                    </p>
                </div>

                <div className="flex gap-3">
                    {canExport && (
                        <div className="relative group">
                            <button className="btn-secondary flex items-center gap-2">
                                <Download className="w-4 h-4" />
                                Export
                            </button>
                            <div className="absolute right-0 mt-2 w-48 glass-card p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                                <button
                                    onClick={() => exportMutation.mutate('docx')}
                                    className="w-full px-4 py-2 text-left text-sm text-surface-200 hover:bg-surface-700 rounded-lg"
                                >
                                    Download as .docx
                                </button>
                                <button
                                    onClick={() => exportMutation.mutate('latex')}
                                    className="w-full px-4 py-2 text-left text-sm text-surface-200 hover:bg-surface-700 rounded-lg"
                                >
                                    Download as .tex
                                </button>
                            </div>
                        </div>
                    )}
                    <button
                        onClick={() => deleteMutation.mutate()}
                        className="btn-ghost text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Project info cards */}
            <div className="grid grid-cols-4 gap-4 mb-8">
                <InfoCard label="Genre" value={project.genre || 'Not set'} />
                <InfoCard label="Chapters" value={`${project.num_chapters}`} />
                <InfoCard label="Words/Chapter" value={`${project.chapter_word_count.toLocaleString()}`} />
                <InfoCard label="Model" value={`${project.llm_provider} / ${project.llm_model}`} />
            </div>

            {/* Feature Navigation */}
            <div className="grid grid-cols-3 gap-4 mb-8">
                <Link
                    to={`/project/${projectId}/characters`}
                    className="glass-card p-5 flex items-center gap-4 card-hover group"
                >
                    <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 group-hover:from-purple-500/30 group-hover:to-pink-500/30 transition-all">
                        <Users className="w-6 h-6 text-purple-400" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-surface-100 group-hover:text-purple-400 transition-colors">Characters</h3>
                        <p className="text-sm text-surface-400">Manage character profiles</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-surface-500 ml-auto group-hover:text-purple-400 group-hover:translate-x-1 transition-all" />
                </Link>

                <Link
                    to={`/project/${projectId}/world`}
                    className="glass-card p-5 flex items-center gap-4 card-hover group"
                >
                    <div className="p-3 rounded-xl bg-gradient-to-br from-teal-500/20 to-emerald-500/20 group-hover:from-teal-500/30 group-hover:to-emerald-500/30 transition-all">
                        <Map className="w-6 h-6 text-teal-400" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-surface-100 group-hover:text-teal-400 transition-colors">World Building</h3>
                        <p className="text-sm text-surface-400">Locations, timeline, lore</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-surface-500 ml-auto group-hover:text-teal-400 group-hover:translate-x-1 transition-all" />
                </Link>

                <Link
                    to={`/project/${projectId}/analytics`}
                    className="glass-card p-5 flex items-center gap-4 card-hover group"
                >
                    <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 group-hover:from-blue-500/30 group-hover:to-cyan-500/30 transition-all">
                        <BarChart3 className="w-6 h-6 text-blue-400" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-surface-100 group-hover:text-blue-400 transition-colors">Analytics</h3>
                        <p className="text-sm text-surface-400">Writing statistics & goals</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-surface-500 ml-auto group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
                </Link>
            </div>

            {/* Action cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {/* Outline Card */}
                <div className="glass-card p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-xl bg-accent-500/20">
                            <FileEdit className="w-5 h-5 text-accent-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-surface-100">Book Outline</h3>
                    </div>

                    <p className="text-surface-400 text-sm mb-6">
                        {canGenerateOutline
                            ? 'Generate an AI-powered outline with chapter names, abstracts, and structure.'
                            : canEditOutline
                                ? 'View and edit your book outline, then approve to start writing.'
                                : 'Outline has been approved and locked.'}
                    </p>

                    {canGenerateOutline && (
                        <button
                            onClick={() => generateOutlineMutation.mutate()}
                            disabled={generateOutlineMutation.isPending}
                            className="btn-primary w-full flex items-center justify-center gap-2"
                        >
                            {generateOutlineMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Sparkles className="w-4 h-4" />
                            )}
                            Generate Outline
                        </button>
                    )}

                    {(canEditOutline || project.status !== 'draft') && (
                        <Link
                            to={`/project/${projectId}/outline`}
                            className="btn-secondary w-full flex items-center justify-center gap-2"
                        >
                            View Outline
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    )}
                </div>

                {/* Writing Card */}
                <div className="glass-card p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-xl bg-primary-500/20">
                            <FileText className="w-5 h-5 text-primary-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-surface-100">Chapters</h3>
                    </div>

                    <p className="text-surface-400 text-sm mb-6">
                        {canWriteChapters
                            ? 'Start writing chapters with AI assistance.'
                            : 'Approve the outline first to unlock chapter writing.'}
                    </p>

                    {canWriteChapters && (
                        <button
                            onClick={() => generateAllChaptersMutation.mutate()}
                            disabled={generateAllChaptersMutation.isPending}
                            className="btn-primary w-full flex items-center justify-center gap-2"
                        >
                            {generateAllChaptersMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Play className="w-4 h-4" />
                            )}
                            Write All Chapters
                        </button>
                    )}
                </div>
            </div>

            {/* Chapters list */}
            {chapters && chapters.length > 0 && (
                <div>
                    <h3 className="text-xl font-semibold text-surface-100 mb-4">Chapters</h3>
                    <div className="space-y-3">
                        {chapters.map((chapter) => (
                            <ChapterRow key={chapter.id} chapter={chapter} projectId={projectId} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}

function InfoCard({ label, value }: { label: string; value: string }) {
    return (
        <div className="glass-card p-4">
            <p className="text-xs text-surface-400 uppercase tracking-wide mb-1">{label}</p>
            <p className="text-surface-100 font-medium truncate">{value}</p>
        </div>
    )
}

function ChapterRow({ chapter, projectId }: { chapter: Chapter; projectId: number }) {
    const statusIcon = {
        pending: <Clock className="w-4 h-4 text-surface-400" />,
        writing: <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />,
        draft: <FileEdit className="w-4 h-4 text-blue-400" />,
        feedback: <FileEdit className="w-4 h-4 text-amber-400" />,
        refining: <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />,
        published: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
    }[chapter.status] || <Clock className="w-4 h-4 text-surface-400" />

    return (
        <Link
            to={`/project/${projectId}/chapters/${chapter.chapter_number}`}
            className="glass-card p-4 flex items-center justify-between group card-hover"
        >
            <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-surface-700 flex items-center justify-center font-bold text-surface-300">
                    {chapter.chapter_number}
                </div>
                <div>
                    <h4 className="font-medium text-surface-100 group-hover:text-accent-400 transition-colors">
                        {chapter.title || `Chapter ${chapter.chapter_number}`}
                    </h4>
                    <p className="text-sm text-surface-400">
                        {chapter.word_count.toLocaleString()} / {chapter.target_word_count.toLocaleString()} words
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-3">
                {statusIcon}
                <span className="text-sm text-surface-400 capitalize">{chapter.status}</span>
                <ArrowRight className="w-4 h-4 text-surface-500 group-hover:text-accent-400 group-hover:translate-x-1 transition-all" />
            </div>
        </Link>
    )
}

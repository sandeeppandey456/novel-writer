import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { outlineApi, projectsApi, ChapterOutline } from '../api/client'
import { useStore } from '../stores/useStore'
import {
    FileEdit,
    Check,
    ArrowLeft,
    Loader2,
    GripVertical,
    Plus,
    Trash2,
    Save,
    Sparkles
} from 'lucide-react'

export default function OutlineEditor() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { addNotification } = useStore()
    const projectId = parseInt(id || '0')

    const [isEditing, setIsEditing] = useState(false)
    const [editedOutline, setEditedOutline] = useState<{
        book_title: string
        abstract: string
        table_of_contents: ChapterOutline[]
    } | null>(null)

    const { data: project } = useQuery({
        queryKey: ['project', projectId],
        queryFn: () => projectsApi.get(projectId).then(res => res.data),
        enabled: !!projectId,
    })

    const { data: outline, isLoading } = useQuery({
        queryKey: ['outline', projectId],
        queryFn: () => outlineApi.get(projectId).then(res => res.data),
        enabled: !!projectId,
    })

    const updateMutation = useMutation({
        mutationFn: (data: typeof editedOutline) => outlineApi.update(projectId, data!),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Outline saved!' })
            setIsEditing(false)
            queryClient.invalidateQueries({ queryKey: ['outline', projectId] })
        },
        onError: () => {
            addNotification({ type: 'error', message: 'Failed to save outline' })
        },
    })

    const approveMutation = useMutation({
        mutationFn: () => outlineApi.approve(projectId),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Outline approved! Chapters are ready for writing.' })
            queryClient.invalidateQueries({ queryKey: ['project', projectId] })
            queryClient.invalidateQueries({ queryKey: ['chapters', projectId] })
            navigate(`/project/${projectId}`)
        },
        onError: () => {
            addNotification({ type: 'error', message: 'Failed to approve outline' })
        },
    })

    const regenerateMutation = useMutation({
        mutationFn: () => outlineApi.generate(projectId),
        onSuccess: () => {
            addNotification({ type: 'info', message: 'Regenerating outline...' })
            queryClient.invalidateQueries({ queryKey: ['outline', projectId] })
            queryClient.invalidateQueries({ queryKey: ['project', projectId] })
        },
    })

    const startEditing = () => {
        if (outline) {
            setEditedOutline({
                book_title: outline.book_title || '',
                abstract: outline.abstract || '',
                table_of_contents: outline.table_of_contents || [],
            })
            setIsEditing(true)
        }
    }

    const updateChapter = (index: number, field: keyof ChapterOutline, value: string | number) => {
        if (!editedOutline) return
        const updated = [...editedOutline.table_of_contents]
        updated[index] = { ...updated[index], [field]: value }
        setEditedOutline({ ...editedOutline, table_of_contents: updated })
    }

    const addChapter = () => {
        if (!editedOutline) return
        const newChapter: ChapterOutline = {
            chapter_number: editedOutline.table_of_contents.length + 1,
            title: `New Chapter ${editedOutline.table_of_contents.length + 1}`,
            abstract: '',
            target_word_count: project?.chapter_word_count || 3000,
        }
        setEditedOutline({
            ...editedOutline,
            table_of_contents: [...editedOutline.table_of_contents, newChapter],
        })
    }

    const removeChapter = (index: number) => {
        if (!editedOutline) return
        const updated = editedOutline.table_of_contents.filter((_, i) => i !== index)
        // Renumber chapters
        updated.forEach((ch, i) => { ch.chapter_number = i + 1 })
        setEditedOutline({ ...editedOutline, table_of_contents: updated })
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-accent-500 animate-spin" />
            </div>
        )
    }

    if (!outline) {
        return (
            <div className="glass-card p-8 text-center">
                <p className="text-surface-400 mb-4">No outline generated yet</p>
                <Link to={`/project/${projectId}`} className="btn-primary">
                    Go Back to Project
                </Link>
            </div>
        )
    }

    const displayOutline = isEditing ? editedOutline : outline
    const isApproved = outline.is_approved

    return (
        <div className="max-w-4xl mx-auto animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <Link to={`/project/${projectId}`} className="btn-ghost">
                        <ArrowLeft className="w-4 h-4" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-display font-bold text-surface-100">
                            Book Outline
                        </h1>
                        <p className="text-surface-400 text-sm">
                            {isApproved ? 'Approved and locked' : 'Review and edit your book structure'}
                        </p>
                    </div>
                </div>

                <div className="flex gap-3">
                    {!isApproved && !isEditing && (
                        <>
                            <button
                                onClick={() => regenerateMutation.mutate()}
                                disabled={regenerateMutation.isPending}
                                className="btn-ghost flex items-center gap-2"
                            >
                                <Sparkles className="w-4 h-4" />
                                Regenerate
                            </button>
                            <button onClick={startEditing} className="btn-secondary flex items-center gap-2">
                                <FileEdit className="w-4 h-4" />
                                Edit
                            </button>
                            <button
                                onClick={() => approveMutation.mutate()}
                                disabled={approveMutation.isPending}
                                className="btn-primary flex items-center gap-2"
                            >
                                {approveMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Check className="w-4 h-4" />
                                )}
                                Approve Outline
                            </button>
                        </>
                    )}

                    {isEditing && (
                        <>
                            <button onClick={() => setIsEditing(false)} className="btn-ghost">
                                Cancel
                            </button>
                            <button
                                onClick={() => updateMutation.mutate(editedOutline)}
                                disabled={updateMutation.isPending}
                                className="btn-primary flex items-center gap-2"
                            >
                                {updateMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Save className="w-4 h-4" />
                                )}
                                Save Changes
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Book title and abstract */}
            <div className="glass-card p-6 mb-6">
                {isEditing ? (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-surface-300 mb-2">
                                Book Title
                            </label>
                            <input
                                type="text"
                                value={editedOutline?.book_title || ''}
                                onChange={(e) => setEditedOutline({ ...editedOutline!, book_title: e.target.value })}
                                className="input-field text-xl font-semibold"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-surface-300 mb-2">
                                Abstract
                            </label>
                            <textarea
                                value={editedOutline?.abstract || ''}
                                onChange={(e) => setEditedOutline({ ...editedOutline!, abstract: e.target.value })}
                                className="textarea-field h-32"
                            />
                        </div>
                    </div>
                ) : (
                    <>
                        <h2 className="text-2xl font-display font-bold text-surface-100 mb-4">
                            {displayOutline?.book_title || 'Untitled'}
                        </h2>
                        <p className="text-surface-300 leading-relaxed">
                            {displayOutline?.abstract || 'No abstract provided'}
                        </p>
                    </>
                )}
            </div>

            {/* Table of Contents */}
            <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-surface-100">
                        Table of Contents
                    </h3>
                    {isEditing && (
                        <button onClick={addChapter} className="btn-ghost text-sm flex items-center gap-1">
                            <Plus className="w-4 h-4" />
                            Add Chapter
                        </button>
                    )}
                </div>

                <div className="space-y-4">
                    {displayOutline?.table_of_contents?.map((chapter, index) => (
                        <div key={index} className="p-4 rounded-xl bg-surface-800/50 border border-surface-700/50">
                            {isEditing ? (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-3">
                                        <GripVertical className="w-4 h-4 text-surface-500" />
                                        <span className="text-sm font-medium text-surface-400 w-8">
                                            #{chapter.chapter_number}
                                        </span>
                                        <input
                                            type="text"
                                            value={chapter.title}
                                            onChange={(e) => updateChapter(index, 'title', e.target.value)}
                                            className="input-field flex-1"
                                            placeholder="Chapter title"
                                        />
                                        <input
                                            type="number"
                                            value={chapter.target_word_count}
                                            onChange={(e) => updateChapter(index, 'target_word_count', parseInt(e.target.value) || 3000)}
                                            className="input-field w-28 text-center"
                                            placeholder="Words"
                                        />
                                        <button
                                            onClick={() => removeChapter(index)}
                                            className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <textarea
                                        value={chapter.abstract}
                                        onChange={(e) => updateChapter(index, 'abstract', e.target.value)}
                                        className="textarea-field h-20"
                                        placeholder="Chapter abstract/description"
                                    />
                                </div>
                            ) : (
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <h4 className="font-medium text-surface-100">
                                            Chapter {chapter.chapter_number}: {chapter.title}
                                        </h4>
                                        <span className="text-sm text-surface-400">
                                            {chapter.target_word_count.toLocaleString()} words
                                        </span>
                                    </div>
                                    <p className="text-sm text-surface-400">
                                        {chapter.abstract || 'No description'}
                                    </p>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

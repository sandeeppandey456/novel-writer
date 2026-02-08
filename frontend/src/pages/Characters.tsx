import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { charactersApi, Character } from '../api/client'
import { useStore } from '../stores/useStore'
import {
    Users,
    Plus,
    Edit3,
    Trash2,
    Loader2,
    ArrowLeft,
    User,
    Heart,
    Target,
    BookOpen,
    X,
    Save
} from 'lucide-react'

const roleColors: Record<string, string> = {
    protagonist: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    antagonist: 'bg-red-500/20 text-red-400 border-red-500/50',
    supporting: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
    minor: 'bg-surface-600/50 text-surface-300 border-surface-500/50',
}

export default function Characters() {
    const { id } = useParams<{ id: string }>()
    const projectId = parseInt(id || '0')
    const queryClient = useQueryClient()
    const { addNotification } = useStore()

    const [showModal, setShowModal] = useState(false)
    const [editingCharacter, setEditingCharacter] = useState<Character | null>(null)
    const [formData, setFormData] = useState({
        name: '',
        role: 'supporting',
        age: '',
        gender: '',
        occupation: '',
        physical_description: '',
        personality_traits: [] as string[],
        backstory: '',
        motivations: '',
        goals: '',
        fears: '',
        strengths: [] as string[],
        weaknesses: [] as string[],
        arc_description: '',
        first_appearance: null as number | null,
        speech_patterns: '',
        notes: '',
    })
    const [traitInput, setTraitInput] = useState('')

    const { data: characters, isLoading } = useQuery({
        queryKey: ['characters', projectId],
        queryFn: () => charactersApi.list(projectId).then(res => res.data),
        enabled: !!projectId,
    })

    const createMutation = useMutation({
        mutationFn: (data: Partial<Character>) => charactersApi.create(projectId, data),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Character created!' })
            queryClient.invalidateQueries({ queryKey: ['characters', projectId] })
            resetForm()
        },
        onError: () => addNotification({ type: 'error', message: 'Failed to create character' }),
    })

    const updateMutation = useMutation({
        mutationFn: ({ id: charId, data }: { id: number; data: Partial<Character> }) =>
            charactersApi.update(projectId, charId, data),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Character updated!' })
            queryClient.invalidateQueries({ queryKey: ['characters', projectId] })
            resetForm()
        },
        onError: () => addNotification({ type: 'error', message: 'Failed to update character' }),
    })

    const deleteMutation = useMutation({
        mutationFn: (characterId: number) => charactersApi.delete(projectId, characterId),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Character deleted' })
            queryClient.invalidateQueries({ queryKey: ['characters', projectId] })
        },
    })

    const resetForm = () => {
        setShowModal(false)
        setEditingCharacter(null)
        setFormData({
            name: '', role: 'supporting', age: '', gender: '', occupation: '',
            physical_description: '', personality_traits: [], backstory: '',
            motivations: '', goals: '', fears: '', strengths: [], weaknesses: [],
            arc_description: '', first_appearance: null, speech_patterns: '', notes: '',
        })
    }

    const openEdit = (char: Character) => {
        setEditingCharacter(char)
        setFormData({
            name: char.name,
            role: char.role || 'supporting',
            age: char.age || '',
            gender: char.gender || '',
            occupation: char.occupation || '',
            physical_description: char.physical_description || '',
            personality_traits: char.personality_traits || [],
            backstory: char.backstory || '',
            motivations: char.motivations || '',
            goals: char.goals || '',
            fears: char.fears || '',
            strengths: char.strengths || [],
            weaknesses: char.weaknesses || [],
            arc_description: char.arc_description || '',
            first_appearance: char.first_appearance,
            speech_patterns: char.speech_patterns || '',
            notes: char.notes || '',
        })
        setShowModal(true)
    }

    const handleSubmit = () => {
        const data = { ...formData }
        if (editingCharacter) {
            updateMutation.mutate({ id: editingCharacter.id, data })
        } else {
            createMutation.mutate(data)
        }
    }

    const addTrait = (field: 'personality_traits' | 'strengths' | 'weaknesses') => {
        if (traitInput.trim()) {
            setFormData({
                ...formData,
                [field]: [...formData[field], traitInput.trim()],
            })
            setTraitInput('')
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-accent-500 animate-spin" />
            </div>
        )
    }

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <Link to={`/project/${projectId}`} className="btn-ghost p-2">
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                            <Users className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-display font-bold text-surface-100">Characters</h1>
                            <p className="text-sm text-surface-400">{characters?.length || 0} characters</p>
                        </div>
                    </div>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="btn-primary flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    Add Character
                </button>
            </div>

            {/* Character Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {characters?.map((char) => (
                    <div key={char.id} className="glass-card p-5 card-hover">
                        <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-accent-500/30 to-purple-500/30 flex items-center justify-center">
                                    <User className="w-6 h-6 text-accent-400" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-surface-100">{char.name}</h3>
                                    {char.role && (
                                        <span className={`text-xs px-2 py-0.5 rounded-full border ${roleColors[char.role] || roleColors.minor}`}>
                                            {char.role}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="flex gap-1">
                                <button onClick={() => openEdit(char)} className="p-1.5 text-surface-400 hover:text-accent-400">
                                    <Edit3 className="w-4 h-4" />
                                </button>
                                <button onClick={() => deleteMutation.mutate(char.id)} className="p-1.5 text-surface-400 hover:text-red-400">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {char.occupation && (
                            <p className="text-sm text-surface-400 mb-2">{char.occupation}</p>
                        )}

                        {char.personality_traits && char.personality_traits.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-3">
                                {char.personality_traits.slice(0, 3).map((trait, i) => (
                                    <span key={i} className="text-xs px-2 py-0.5 bg-surface-700 rounded text-surface-300">
                                        {trait}
                                    </span>
                                ))}
                                {char.personality_traits.length > 3 && (
                                    <span className="text-xs text-surface-500">+{char.personality_traits.length - 3} more</span>
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-3 gap-2 text-center pt-3 border-t border-surface-700/50">
                            {char.goals && (
                                <div className="flex flex-col items-center">
                                    <Target className="w-4 h-4 text-emerald-400 mb-1" />
                                    <span className="text-xs text-surface-400">Goals</span>
                                </div>
                            )}
                            {char.fears && (
                                <div className="flex flex-col items-center">
                                    <Heart className="w-4 h-4 text-red-400 mb-1" />
                                    <span className="text-xs text-surface-400">Fears</span>
                                </div>
                            )}
                            {char.first_appearance && (
                                <div className="flex flex-col items-center">
                                    <BookOpen className="w-4 h-4 text-blue-400 mb-1" />
                                    <span className="text-xs text-surface-400">Ch. {char.first_appearance}</span>
                                </div>
                            )}
                        </div>
                    </div>
                ))}

                {(!characters || characters.length === 0) && (
                    <div className="col-span-full text-center py-12 glass-card">
                        <Users className="w-12 h-12 text-surface-500 mx-auto mb-3" />
                        <p className="text-surface-400">No characters yet. Add your first character!</p>
                    </div>
                )}
            </div>

            {/* Create/Edit Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={resetForm}>
                    <div className="modal-content max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-semibold text-surface-100">
                                {editingCharacter ? 'Edit Character' : 'Create Character'}
                            </h2>
                            <button onClick={resetForm} className="text-surface-400 hover:text-surface-200">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            {/* Basic Info */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-surface-300 mb-1">Name *</label>
                                    <input
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        className="input-field"
                                        placeholder="Character name"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-300 mb-1">Role</label>
                                    <select
                                        value={formData.role}
                                        onChange={e => setFormData({ ...formData, role: e.target.value })}
                                        className="select-field"
                                    >
                                        <option value="protagonist">Protagonist</option>
                                        <option value="antagonist">Antagonist</option>
                                        <option value="supporting">Supporting</option>
                                        <option value="minor">Minor</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-surface-300 mb-1">Age</label>
                                    <input
                                        value={formData.age}
                                        onChange={e => setFormData({ ...formData, age: e.target.value })}
                                        className="input-field"
                                        placeholder="e.g., 32"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-300 mb-1">Gender</label>
                                    <input
                                        value={formData.gender}
                                        onChange={e => setFormData({ ...formData, gender: e.target.value })}
                                        className="input-field"
                                        placeholder="e.g., Female"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-300 mb-1">First Appearance</label>
                                    <input
                                        type="number"
                                        value={formData.first_appearance || ''}
                                        onChange={e => setFormData({ ...formData, first_appearance: parseInt(e.target.value) || null })}
                                        className="input-field"
                                        placeholder="Chapter #"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-1">Occupation</label>
                                <input
                                    value={formData.occupation}
                                    onChange={e => setFormData({ ...formData, occupation: e.target.value })}
                                    className="input-field"
                                    placeholder="e.g., Detective, Teacher"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-1">Physical Description</label>
                                <textarea
                                    value={formData.physical_description}
                                    onChange={e => setFormData({ ...formData, physical_description: e.target.value })}
                                    className="textarea-field h-20"
                                    placeholder="Describe appearance, distinctive features..."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-1">Backstory</label>
                                <textarea
                                    value={formData.backstory}
                                    onChange={e => setFormData({ ...formData, backstory: e.target.value })}
                                    className="textarea-field h-24"
                                    placeholder="Character's background and history..."
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-surface-300 mb-1">Goals</label>
                                    <textarea
                                        value={formData.goals}
                                        onChange={e => setFormData({ ...formData, goals: e.target.value })}
                                        className="textarea-field h-20"
                                        placeholder="What does this character want?"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-300 mb-1">Fears</label>
                                    <textarea
                                        value={formData.fears}
                                        onChange={e => setFormData({ ...formData, fears: e.target.value })}
                                        className="textarea-field h-20"
                                        placeholder="What are they afraid of?"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-1">Notes</label>
                                <textarea
                                    value={formData.notes}
                                    onChange={e => setFormData({ ...formData, notes: e.target.value })}
                                    className="textarea-field h-20"
                                    placeholder="Additional notes..."
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6 pt-4 border-t border-surface-700/50">
                            <button onClick={resetForm} className="btn-secondary flex-1">Cancel</button>
                            <button
                                onClick={handleSubmit}
                                disabled={!formData.name.trim() || createMutation.isPending || updateMutation.isPending}
                                className="btn-primary flex-1 flex items-center justify-center gap-2"
                            >
                                {(createMutation.isPending || updateMutation.isPending) ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Save className="w-4 h-4" />
                                )}
                                {editingCharacter ? 'Update' : 'Create'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

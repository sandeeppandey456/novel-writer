import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { projectsApi } from '../api/client'
import { useStore } from '../stores/useStore'
import {
    Sparkles,
    BookOpen,
    Palette,
    Users,
    Hash,
    FileText,
    Bot,
    ArrowRight,
    ArrowLeft,
    Loader2
} from 'lucide-react'

const providers = [
    { id: 'openai', name: 'OpenAI', models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo'] },
    { id: 'google', name: 'Google', models: ['gemini-2.0-flash-exp', 'gemini-1.5-pro', 'gemini-1.5-flash'] },
    { id: 'anthropic', name: 'Anthropic', models: ['claude-3-5-sonnet-20241022', 'claude-3-opus-20240229'] },
    { id: 'xai', name: 'xAI', models: ['grok-2', 'grok-beta'] },
    { id: 'groq', name: 'Groq', models: ['llama-3.3-70b-versatile', 'mixtral-8x7b-32768'] },
    { id: 'nvidia', name: 'NVIDIA NIM', models: ['moonshotai/kimi-k2.5', 'nvidia/llama-3.3-nemotron-super-49b-v1', 'deepseek-ai/deepseek-r1'] },
]

const writingStyles = [
    { id: 'narrative', name: 'Narrative', desc: 'Story-driven with vivid descriptions' },
    { id: 'descriptive', name: 'Descriptive', desc: 'Rich in detail and imagery' },
    { id: 'expository', name: 'Expository', desc: 'Informative and explanatory' },
    { id: 'persuasive', name: 'Persuasive', desc: 'Compelling and argumentative' },
    { id: 'conversational', name: 'Conversational', desc: 'Casual and engaging' },
]

const tones = [
    'neutral', 'formal', 'casual', 'humorous', 'serious',
    'dramatic', 'mysterious', 'romantic', 'adventurous', 'philosophical'
]

export default function NewProject() {
    const navigate = useNavigate()
    const { addNotification } = useStore()
    const [step, setStep] = useState(1)

    const [formData, setFormData] = useState({
        theme: '',
        genre: '',
        target_audience: '',
        writing_style: 'narrative',
        tone: 'neutral',
        num_chapters: 10,
        chapter_word_count: 3000,
        llm_provider: 'openai',
        llm_model: 'gpt-4o',
    })

    const createMutation = useMutation({
        mutationFn: () => projectsApi.create(formData),
        onSuccess: (response) => {
            addNotification({ type: 'success', message: 'Project created successfully!' })
            navigate(`/project/${response.data.id}`)
        },
        onError: () => {
            addNotification({ type: 'error', message: 'Failed to create project' })
        },
    })

    const handleProviderChange = (provider: string) => {
        const providerData = providers.find(p => p.id === provider)
        setFormData({
            ...formData,
            llm_provider: provider,
            llm_model: providerData?.models[0] || '',
        })
    }

    const selectedProvider = providers.find(p => p.id === formData.llm_provider)

    return (
        <div className="max-w-3xl mx-auto animate-fade-in">
            {/* Header */}
            <div className="text-center mb-8">
                <div className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-accent-500/20 to-primary-500/20 mb-4">
                    <Sparkles className="w-8 h-8 text-accent-400" />
                </div>
                <h1 className="text-3xl font-display font-bold text-surface-100">
                    Create New Book
                </h1>
                <p className="text-surface-400 mt-2">
                    Let AI agents help you write your next masterpiece
                </p>
            </div>

            {/* Progress indicator */}
            <div className="flex items-center justify-center gap-2 mb-8">
                {[1, 2, 3].map((s) => (
                    <div
                        key={s}
                        className={`h-2 rounded-full transition-all duration-300 ${s === step
                            ? 'w-8 bg-gradient-to-r from-accent-500 to-primary-500'
                            : s < step
                                ? 'w-4 bg-accent-500'
                                : 'w-4 bg-surface-700'
                            }`}
                    />
                ))}
            </div>

            {/* Step content */}
            <div className="glass-card p-8">
                {step === 1 && (
                    <div className="space-y-6 animate-fade-in">
                        <h2 className="text-xl font-semibold text-surface-100 flex items-center gap-2">
                            <BookOpen className="w-5 h-5 text-accent-400" />
                            Book Concept
                        </h2>

                        <div>
                            <label className="block text-sm font-medium text-surface-300 mb-2">
                                Theme / Main Idea *
                            </label>
                            <textarea
                                value={formData.theme}
                                onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
                                className="textarea-field h-32"
                                placeholder="Describe your book idea, theme, or concept. Be as detailed as you'd like - the AI will use this to create your outline."
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-2">
                                    Genre
                                </label>
                                <input
                                    type="text"
                                    value={formData.genre}
                                    onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                                    className="input-field"
                                    placeholder="e.g., Mystery, Romance, Sci-Fi"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-2">
                                    Target Audience
                                </label>
                                <input
                                    type="text"
                                    value={formData.target_audience}
                                    onChange={(e) => setFormData({ ...formData, target_audience: e.target.value })}
                                    className="input-field"
                                    placeholder="e.g., Young Adults, General Fiction"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-6 animate-fade-in">
                        <h2 className="text-xl font-semibold text-surface-100 flex items-center gap-2">
                            <Palette className="w-5 h-5 text-accent-400" />
                            Writing Style
                        </h2>

                        <div>
                            <label className="block text-sm font-medium text-surface-300 mb-3">
                                Style
                            </label>
                            <div className="grid grid-cols-1 gap-3">
                                {writingStyles.map((style) => (
                                    <button
                                        key={style.id}
                                        onClick={() => setFormData({ ...formData, writing_style: style.id })}
                                        className={`p-4 rounded-xl border text-left transition-all ${formData.writing_style === style.id
                                            ? 'border-accent-500 bg-accent-500/10'
                                            : 'border-surface-600 hover:border-surface-500'
                                            }`}
                                    >
                                        <p className="font-medium text-surface-100">{style.name}</p>
                                        <p className="text-sm text-surface-400">{style.desc}</p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-surface-300 mb-2">
                                Tone
                            </label>
                            <select
                                value={formData.tone}
                                onChange={(e) => setFormData({ ...formData, tone: e.target.value })}
                                className="select-field"
                            >
                                {tones.map((tone) => (
                                    <option key={tone} value={tone}>
                                        {tone.charAt(0).toUpperCase() + tone.slice(1)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-2 flex items-center gap-2">
                                    <Hash className="w-4 h-4" />
                                    Number of Chapters
                                </label>
                                <input
                                    type="number"
                                    value={formData.num_chapters}
                                    onChange={(e) => setFormData({ ...formData, num_chapters: parseInt(e.target.value) || 10 })}
                                    className="input-field"
                                    min={1}
                                    max={50}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-2 flex items-center gap-2">
                                    <FileText className="w-4 h-4" />
                                    Words per Chapter
                                </label>
                                <input
                                    type="number"
                                    value={formData.chapter_word_count}
                                    onChange={(e) => setFormData({ ...formData, chapter_word_count: parseInt(e.target.value) || 3000 })}
                                    className="input-field"
                                    min={500}
                                    max={10000}
                                    step={500}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-6 animate-fade-in">
                        <h2 className="text-xl font-semibold text-surface-100 flex items-center gap-2">
                            <Bot className="w-5 h-5 text-accent-400" />
                            AI Model Selection
                        </h2>

                        <div>
                            <label className="block text-sm font-medium text-surface-300 mb-3">
                                Provider
                            </label>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {providers.map((provider) => (
                                    <button
                                        key={provider.id}
                                        onClick={() => handleProviderChange(provider.id)}
                                        className={`p-4 rounded-xl border text-center transition-all ${formData.llm_provider === provider.id
                                            ? 'border-accent-500 bg-accent-500/10'
                                            : 'border-surface-600 hover:border-surface-500'
                                            }`}
                                    >
                                        <p className="font-medium text-surface-100">{provider.name}</p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-surface-300 mb-2">
                                Model
                            </label>
                            <select
                                value={formData.llm_model}
                                onChange={(e) => setFormData({ ...formData, llm_model: e.target.value })}
                                className="select-field"
                            >
                                {selectedProvider?.models.map((model) => (
                                    <option key={model} value={model}>
                                        {model}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="p-4 rounded-xl bg-surface-800/50 border border-surface-600/50">
                            <p className="text-sm text-surface-400">
                                <strong className="text-surface-200">Note:</strong> Make sure you have configured your API key for {selectedProvider?.name} in the Settings page before generating content.
                            </p>
                        </div>
                    </div>
                )}

                {/* Navigation buttons */}
                <div className="flex items-center justify-between mt-8 pt-6 border-t border-surface-700/50">
                    <button
                        onClick={() => setStep(step - 1)}
                        disabled={step === 1}
                        className="btn-ghost flex items-center gap-2 disabled:opacity-50"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                    </button>

                    {step < 3 ? (
                        <button
                            onClick={() => setStep(step + 1)}
                            disabled={step === 1 && !formData.theme.trim()}
                            className="btn-primary flex items-center gap-2"
                        >
                            Continue
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    ) : (
                        <button
                            onClick={() => createMutation.mutate()}
                            disabled={createMutation.isPending}
                            className="btn-primary flex items-center gap-2"
                        >
                            {createMutation.isPending ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-4 h-4" />
                                    Create Project
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

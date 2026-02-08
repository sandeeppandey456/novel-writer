import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { settingsApi } from '../api/client'
import { useStore } from '../stores/useStore'
import {
    Key,
    CheckCircle2,
    XCircle,
    Loader2,
    Eye,
    EyeOff,
    Trash2,
    Plus,
    Shield,
    Cpu,
    ChevronDown
} from 'lucide-react'

interface ModelInfo {
    id: string
    name: string
    contextLimit: string
}

interface ProviderInfo {
    id: string
    name: string
    description: string
    models: ModelInfo[]
}

const providers: ProviderInfo[] = [
    {
        id: 'openai',
        name: 'OpenAI',
        description: 'GPT-4, GPT-4o, GPT-3.5',
        models: [
            { id: 'gpt-4o', name: 'GPT-4o', contextLimit: '128K tokens' },
            { id: 'gpt-4o-mini', name: 'GPT-4o Mini', contextLimit: '128K tokens' },
            { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', contextLimit: '128K tokens' },
            { id: 'gpt-4', name: 'GPT-4', contextLimit: '8K tokens' },
            { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', contextLimit: '16K tokens' },
        ]
    },
    {
        id: 'google',
        name: 'Google AI',
        description: 'Gemini 2.5, Gemini 3 Preview',
        models: [
            { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash (Stable)', contextLimit: '1M tokens' },
            { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro (Stable)', contextLimit: '1M tokens' },
            { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash (Preview)', contextLimit: '1M tokens' },
            { id: 'gemini-3-pro-preview', name: 'Gemini 3 Pro (Preview)', contextLimit: '1M tokens' },
            { id: 'gemini-3-pro-image-preview', name: 'Gemini 3 Pro Image (Preview)', contextLimit: '65K tokens' },
            { id: 'gemini-2.0-flash-exp', name: 'Gemini 2.0 Flash (Experimental)', contextLimit: '1M tokens' },
        ]
    },
    {
        id: 'anthropic',
        name: 'Anthropic',
        description: 'Claude 3.5, Claude 3',
        models: [
            { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', contextLimit: '200K tokens' },
            { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', contextLimit: '200K tokens' },
            { id: 'claude-3-sonnet-20240229', name: 'Claude 3 Sonnet', contextLimit: '200K tokens' },
            { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', contextLimit: '200K tokens' },
        ]
    },
    {
        id: 'xai',
        name: 'xAI',
        description: 'Grok 2',
        models: [
            { id: 'grok-2', name: 'Grok 2', contextLimit: '128K tokens' },
            { id: 'grok-2-mini', name: 'Grok 2 Mini', contextLimit: '128K tokens' },
            { id: 'grok-beta', name: 'Grok Beta', contextLimit: '128K tokens' },
        ]
    },
    {
        id: 'groq',
        name: 'Groq',
        description: 'Llama 3, Mixtral',
        models: [
            { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B', contextLimit: '128K tokens' },
            { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B', contextLimit: '128K tokens' },
            { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B', contextLimit: '32K tokens' },
            { id: 'gemma2-9b-it', name: 'Gemma 2 9B', contextLimit: '8K tokens' },
        ]
    },
    {
        id: 'nvidia',
        name: 'NVIDIA NIM',
        description: 'Kimi K2.5, Nemotron, DeepSeek R1',
        models: [
            { id: 'moonshotai/kimi-k2.5', name: 'Kimi K2.5 (Thinking)', contextLimit: '128K tokens' },
            { id: 'nvidia/llama-3.3-nemotron-super-49b-v1', name: 'Nemotron Super 49B', contextLimit: '128K tokens' },
            { id: 'nvidia/llama-3.1-nemotron-ultra-253b-v1', name: 'Nemotron Ultra 253B', contextLimit: '128K tokens' },
            { id: 'mistralai/mistral-large-2-instruct', name: 'Mistral Large 2', contextLimit: '128K tokens' },
            { id: 'qwen/qwen2.5-coder-32b-instruct', name: 'Qwen 2.5 Coder 32B', contextLimit: '32K tokens' },
            { id: 'deepseek-ai/deepseek-r1', name: 'DeepSeek R1', contextLimit: '64K tokens' },
        ]
    },
]

export default function Settings() {
    const queryClient = useQueryClient()
    const { addNotification } = useStore()

    const [showAddKey, setShowAddKey] = useState(false)
    const [newProvider, setNewProvider] = useState('')
    const [newApiKey, setNewApiKey] = useState('')
    const [selectedModel, setSelectedModel] = useState('')
    const [customModel, setCustomModel] = useState('')
    const [useCustomModel, setUseCustomModel] = useState(false)
    const [showKey, setShowKey] = useState(false)

    const { data: configuredKeys } = useQuery({
        queryKey: ['api-keys'],
        queryFn: () => settingsApi.listKeys().then(res => res.data),
    })

    const saveMutation = useMutation({
        mutationFn: ({ provider, apiKey, model }: { provider: string; apiKey: string; model?: string }) =>
            settingsApi.saveKey(provider, apiKey, model),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'API key saved!' })
            resetModal()
            queryClient.invalidateQueries({ queryKey: ['api-keys'] })
        },
        onError: () => {
            addNotification({ type: 'error', message: 'Failed to save API key' })
        },
    })

    const deleteMutation = useMutation({
        mutationFn: (provider: string) => settingsApi.deleteKey(provider),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'API key deleted' })
            queryClient.invalidateQueries({ queryKey: ['api-keys'] })
        },
    })

    const testMutation = useMutation({
        mutationFn: (provider: string) => settingsApi.testKey(provider),
        onSuccess: (response) => {
            if (response.data.status === 'valid') {
                addNotification({ type: 'success', message: `${response.data.provider} key is valid!` })
            } else {
                addNotification({ type: 'warning', message: response.data.message })
            }
        },
    })

    const isConfigured = (providerId: string) =>
        configuredKeys?.some(k => k.provider === providerId)

    const resetModal = () => {
        setShowAddKey(false)
        setNewProvider('')
        setNewApiKey('')
        setSelectedModel('')
        setCustomModel('')
        setUseCustomModel(false)
        setShowKey(false)
    }

    const openModal = (providerId: string) => {
        const provider = providers.find(p => p.id === providerId)
        setNewProvider(providerId)
        setSelectedModel(provider?.models[0]?.id || '')
        setShowAddKey(true)
    }

    const handleSave = () => {
        const model = useCustomModel ? customModel : selectedModel
        saveMutation.mutate({ provider: newProvider, apiKey: newApiKey, model })
    }

    const currentProvider = providers.find(p => p.id === newProvider)
    const currentModel = currentProvider?.models.find(m => m.id === selectedModel)

    return (
        <div className="max-w-3xl mx-auto animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-3 mb-8">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-accent-500/20 to-primary-500/20">
                    <Key className="w-6 h-6 text-accent-400" />
                </div>
                <div>
                    <h1 className="text-3xl font-display font-bold text-surface-100">
                        Settings
                    </h1>
                    <p className="text-surface-400">
                        Configure your API keys and default models
                    </p>
                </div>
            </div>

            {/* Info card */}
            <div className="glass-card p-4 mb-6 flex items-start gap-3">
                <Shield className="w-5 h-5 text-accent-400 mt-0.5" />
                <div>
                    <p className="text-sm text-surface-300">
                        Your API keys are encrypted and stored locally. They are only used to communicate with the respective AI providers.
                    </p>
                </div>
            </div>

            {/* Provider list */}
            <div className="space-y-4">
                {providers.map((provider) => {
                    const configured = isConfigured(provider.id)
                    const keyInfo = configuredKeys?.find(k => k.provider === provider.id)

                    return (
                        <div key={provider.id} className="glass-card p-5">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className={`p-2 rounded-xl ${configured ? 'bg-emerald-500/20' : 'bg-surface-700'
                                        }`}>
                                        {configured ? (
                                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                        ) : (
                                            <XCircle className="w-5 h-5 text-surface-500" />
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-surface-100">{provider.name}</h3>
                                        <p className="text-sm text-surface-400">{provider.description}</p>
                                        {configured && keyInfo && (
                                            <div className="flex items-center gap-2 mt-1">
                                                {keyInfo.default_model && (
                                                    <span className="text-xs text-accent-400 flex items-center gap-1">
                                                        <Cpu className="w-3 h-3" />
                                                        {keyInfo.default_model}
                                                    </span>
                                                )}
                                                <span className="text-xs text-surface-500">
                                                    Updated: {new Date(keyInfo.updated_at).toLocaleDateString()}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    {configured ? (
                                        <>
                                            <button
                                                onClick={() => testMutation.mutate(provider.id)}
                                                disabled={testMutation.isPending}
                                                className="btn-ghost text-sm"
                                            >
                                                {testMutation.isPending ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    'Test'
                                                )}
                                            </button>
                                            <button
                                                onClick={() => openModal(provider.id)}
                                                className="btn-secondary text-sm"
                                            >
                                                Update
                                            </button>
                                            <button
                                                onClick={() => deleteMutation.mutate(provider.id)}
                                                className="btn-ghost text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            onClick={() => openModal(provider.id)}
                                            className="btn-primary text-sm flex items-center gap-2"
                                        >
                                            <Plus className="w-4 h-4" />
                                            Add Key
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Add/Update key modal */}
            {showAddKey && (
                <div className="modal-overlay" onClick={resetModal}>
                    <div className="modal-content max-w-md" onClick={e => e.stopPropagation()}>
                        <h2 className="text-xl font-semibold text-surface-100 mb-4">
                            {isConfigured(newProvider) ? 'Update' : 'Add'} API Key
                        </h2>

                        <p className="text-sm text-surface-400 mb-6">
                            Configure your {currentProvider?.name} API key and default model
                        </p>

                        {/* API Key input */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-surface-300 mb-2">
                                API Key
                            </label>
                            <div className="relative">
                                <input
                                    type={showKey ? 'text' : 'password'}
                                    value={newApiKey}
                                    onChange={(e) => setNewApiKey(e.target.value)}
                                    className="input-field pr-10"
                                    placeholder="Enter your API key"
                                />
                                <button
                                    onClick={() => setShowKey(!showKey)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-200"
                                >
                                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        {/* Model selection */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-surface-300 mb-2">
                                Default Model
                            </label>

                            {/* Toggle between dropdown and custom */}
                            <div className="flex items-center gap-2 mb-3">
                                <button
                                    onClick={() => setUseCustomModel(false)}
                                    className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${!useCustomModel
                                        ? 'bg-accent-500/20 text-accent-400 border border-accent-500/50'
                                        : 'text-surface-400 hover:text-surface-200'
                                        }`}
                                >
                                    Select from list
                                </button>
                                <button
                                    onClick={() => setUseCustomModel(true)}
                                    className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${useCustomModel
                                        ? 'bg-accent-500/20 text-accent-400 border border-accent-500/50'
                                        : 'text-surface-400 hover:text-surface-200'
                                        }`}
                                >
                                    Enter custom
                                </button>
                            </div>

                            {useCustomModel ? (
                                <input
                                    type="text"
                                    value={customModel}
                                    onChange={(e) => setCustomModel(e.target.value)}
                                    className="input-field"
                                    placeholder="e.g., gpt-4-0125-preview"
                                />
                            ) : (
                                <div className="relative">
                                    <select
                                        value={selectedModel}
                                        onChange={(e) => setSelectedModel(e.target.value)}
                                        className="select-field appearance-none pr-10"
                                    >
                                        {currentProvider?.models.map((model) => (
                                            <option key={model.id} value={model.id}>
                                                {model.name} ({model.contextLimit})
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
                                </div>
                            )}

                            {/* Context limit display */}
                            {!useCustomModel && currentModel && (
                                <p className="text-xs text-surface-500 mt-2 flex items-center gap-1">
                                    <Cpu className="w-3 h-3" />
                                    Context window: {currentModel.contextLimit}
                                </p>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={resetModal}
                                className="btn-secondary flex-1"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={!newApiKey.trim() || saveMutation.isPending}
                                className="btn-primary flex-1 flex items-center justify-center gap-2"
                            >
                                {saveMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    'Save Configuration'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

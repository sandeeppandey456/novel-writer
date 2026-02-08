import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { worldBuildingApi, WorldLocation, WorldEvent, WorldLore } from '../api/client'
import { useStore } from '../stores/useStore'
import {
    Map,
    Clock,
    BookMarked,
    Plus,
    Edit3,
    Trash2,
    Loader2,
    ArrowLeft,
    MapPin,
    Calendar,
    Scroll,
    X,
    Save,
    ChevronDown
} from 'lucide-react'

type Tab = 'locations' | 'timeline' | 'lore'

export default function WorldBuilding() {
    const { id } = useParams<{ id: string }>()
    const projectId = parseInt(id || '0')
    const [activeTab, setActiveTab] = useState<Tab>('locations')

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <Link to={`/project/${projectId}`} className="btn-ghost p-2">
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-gradient-to-br from-teal-500/20 to-emerald-500/20">
                            <Map className="w-6 h-6 text-teal-400" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-display font-bold text-surface-100">World Building</h1>
                            <p className="text-sm text-surface-400">Locations, Timeline, and Lore</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6">
                <TabButton
                    active={activeTab === 'locations'}
                    onClick={() => setActiveTab('locations')}
                    icon={<MapPin className="w-4 h-4" />}
                    label="Locations"
                />
                <TabButton
                    active={activeTab === 'timeline'}
                    onClick={() => setActiveTab('timeline')}
                    icon={<Calendar className="w-4 h-4" />}
                    label="Timeline"
                />
                <TabButton
                    active={activeTab === 'lore'}
                    onClick={() => setActiveTab('lore')}
                    icon={<Scroll className="w-4 h-4" />}
                    label="Lore & Glossary"
                />
            </div>

            {/* Tab Content */}
            {activeTab === 'locations' && <LocationsTab projectId={projectId} />}
            {activeTab === 'timeline' && <TimelineTab projectId={projectId} />}
            {activeTab === 'lore' && <LoreTab projectId={projectId} />}
        </div>
    )
}

function TabButton({ active, onClick, icon, label }: {
    active: boolean
    onClick: () => void
    icon: React.ReactNode
    label: string
}) {
    return (
        <button
            onClick={onClick}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${active
                    ? 'bg-accent-500/20 text-accent-400 border border-accent-500/50'
                    : 'text-surface-400 hover:text-surface-200 hover:bg-surface-700/50'
                }`}
        >
            {icon}
            {label}
        </button>
    )
}

// ============ Locations Tab ============
function LocationsTab({ projectId }: { projectId: number }) {
    const queryClient = useQueryClient()
    const { addNotification } = useStore()
    const [showModal, setShowModal] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        location_type: '',
        description: '',
        significance: '',
        atmosphere: '',
        notes: '',
    })

    const { data: locations, isLoading } = useQuery({
        queryKey: ['locations', projectId],
        queryFn: () => worldBuildingApi.listLocations(projectId).then(res => res.data),
    })

    const createMutation = useMutation({
        mutationFn: (data: Partial<WorldLocation>) => worldBuildingApi.createLocation(projectId, data),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Location created!' })
            queryClient.invalidateQueries({ queryKey: ['locations', projectId] })
            setShowModal(false)
            setFormData({ name: '', location_type: '', description: '', significance: '', atmosphere: '', notes: '' })
        },
    })

    const deleteMutation = useMutation({
        mutationFn: (id: number) => worldBuildingApi.deleteLocation(projectId, id),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Location deleted' })
            queryClient.invalidateQueries({ queryKey: ['locations', projectId] })
        },
    })

    if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />

    return (
        <>
            <div className="flex justify-end mb-4">
                <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Add Location
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {locations?.map(loc => (
                    <div key={loc.id} className="glass-card p-5">
                        <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-2">
                                <MapPin className="w-5 h-5 text-teal-400" />
                                <h3 className="font-semibold text-surface-100">{loc.name}</h3>
                            </div>
                            <button onClick={() => deleteMutation.mutate(loc.id)} className="text-surface-400 hover:text-red-400">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                        {loc.location_type && (
                            <span className="text-xs px-2 py-0.5 bg-teal-500/20 text-teal-400 rounded mb-2 inline-block">
                                {loc.location_type}
                            </span>
                        )}
                        {loc.description && <p className="text-sm text-surface-400 line-clamp-2">{loc.description}</p>}
                    </div>
                ))}
                {(!locations || locations.length === 0) && (
                    <div className="col-span-full text-center py-8 text-surface-400">
                        No locations yet. Add your first location!
                    </div>
                )}
            </div>

            {showModal && (
                <Modal title="Add Location" onClose={() => setShowModal(false)}>
                    <div className="space-y-4">
                        <Input label="Name *" value={formData.name} onChange={v => setFormData({ ...formData, name: v })} />
                        <Input label="Type" value={formData.location_type} onChange={v => setFormData({ ...formData, location_type: v })} placeholder="e.g., City, Building, Forest" />
                        <TextArea label="Description" value={formData.description} onChange={v => setFormData({ ...formData, description: v })} />
                        <TextArea label="Significance" value={formData.significance} onChange={v => setFormData({ ...formData, significance: v })} placeholder="Why is this place important?" />
                    </div>
                    <div className="flex gap-3 mt-6">
                        <button onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                        <button
                            onClick={() => createMutation.mutate(formData)}
                            disabled={!formData.name.trim() || createMutation.isPending}
                            className="btn-primary flex-1"
                        >
                            {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
                        </button>
                    </div>
                </Modal>
            )}
        </>
    )
}

// ============ Timeline Tab ============
function TimelineTab({ projectId }: { projectId: number }) {
    const queryClient = useQueryClient()
    const { addNotification } = useStore()
    const [showModal, setShowModal] = useState(false)
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        event_type: 'plot_point',
        date_description: '',
        timeline_order: 0,
    })

    const { data: events, isLoading } = useQuery({
        queryKey: ['events', projectId],
        queryFn: () => worldBuildingApi.listEvents(projectId).then(res => res.data),
    })

    const createMutation = useMutation({
        mutationFn: (data: Partial<WorldEvent>) => worldBuildingApi.createEvent(projectId, data),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Event created!' })
            queryClient.invalidateQueries({ queryKey: ['events', projectId] })
            setShowModal(false)
        },
    })

    const deleteMutation = useMutation({
        mutationFn: (id: number) => worldBuildingApi.deleteEvent(projectId, id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['events', projectId] })
        },
    })

    if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />

    return (
        <>
            <div className="flex justify-end mb-4">
                <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Add Event
                </button>
            </div>

            <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-surface-700" />

                <div className="space-y-4">
                    {events?.map((event, idx) => (
                        <div key={event.id} className="flex gap-4 relative">
                            <div className="w-12 h-12 rounded-full bg-surface-800 border-2 border-accent-500/50 flex items-center justify-center z-10">
                                <Calendar className="w-5 h-5 text-accent-400" />
                            </div>
                            <div className="glass-card p-4 flex-1">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="font-semibold text-surface-100">{event.title}</h3>
                                        {event.date_description && (
                                            <span className="text-xs text-accent-400">{event.date_description}</span>
                                        )}
                                    </div>
                                    <button onClick={() => deleteMutation.mutate(event.id)} className="text-surface-400 hover:text-red-400">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                                {event.description && (
                                    <p className="text-sm text-surface-400 mt-2">{event.description}</p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {(!events || events.length === 0) && (
                    <div className="text-center py-8 text-surface-400 ml-16">
                        No timeline events yet. Add your first event!
                    </div>
                )}
            </div>

            {showModal && (
                <Modal title="Add Timeline Event" onClose={() => setShowModal(false)}>
                    <div className="space-y-4">
                        <Input label="Title *" value={formData.title} onChange={v => setFormData({ ...formData, title: v })} />
                        <Input label="Date/Time" value={formData.date_description} onChange={v => setFormData({ ...formData, date_description: v })} placeholder="e.g., Summer 1985, 500 years ago" />
                        <TextArea label="Description" value={formData.description} onChange={v => setFormData({ ...formData, description: v })} />
                    </div>
                    <div className="flex gap-3 mt-6">
                        <button onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                        <button
                            onClick={() => createMutation.mutate(formData)}
                            disabled={!formData.title.trim() || createMutation.isPending}
                            className="btn-primary flex-1"
                        >
                            {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
                        </button>
                    </div>
                </Modal>
            )}
        </>
    )
}

// ============ Lore Tab ============
function LoreTab({ projectId }: { projectId: number }) {
    const queryClient = useQueryClient()
    const { addNotification } = useStore()
    const [showModal, setShowModal] = useState(false)
    const [formData, setFormData] = useState({
        title: '',
        category: 'general',
        content: '',
        term: '',
        definition: '',
    })

    const { data: lore, isLoading } = useQuery({
        queryKey: ['lore', projectId],
        queryFn: () => worldBuildingApi.listLore(projectId).then(res => res.data),
    })

    const createMutation = useMutation({
        mutationFn: (data: Partial<WorldLore>) => worldBuildingApi.createLore(projectId, data),
        onSuccess: () => {
            addNotification({ type: 'success', message: 'Lore entry created!' })
            queryClient.invalidateQueries({ queryKey: ['lore', projectId] })
            setShowModal(false)
        },
    })

    const deleteMutation = useMutation({
        mutationFn: (id: number) => worldBuildingApi.deleteLore(projectId, id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['lore', projectId] })
        },
    })

    const categories = ['general', 'magic_system', 'technology', 'culture', 'language', 'organization', 'glossary']

    if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />

    return (
        <>
            <div className="flex justify-end mb-4">
                <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Add Entry
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {lore?.map(entry => (
                    <div key={entry.id} className="glass-card p-5">
                        <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-2">
                                <Scroll className="w-5 h-5 text-amber-400" />
                                <h3 className="font-semibold text-surface-100">{entry.title}</h3>
                            </div>
                            <button onClick={() => deleteMutation.mutate(entry.id)} className="text-surface-400 hover:text-red-400">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                        {entry.category && (
                            <span className="text-xs px-2 py-0.5 bg-amber-500/20 text-amber-400 rounded mb-2 inline-block">
                                {entry.category.replace('_', ' ')}
                            </span>
                        )}
                        {entry.content && <p className="text-sm text-surface-400 line-clamp-3">{entry.content}</p>}
                        {entry.term && entry.definition && (
                            <div className="mt-2 p-2 bg-surface-800/50 rounded">
                                <span className="font-medium text-surface-200">{entry.term}:</span>
                                <span className="text-surface-400 ml-2">{entry.definition}</span>
                            </div>
                        )}
                    </div>
                ))}
                {(!lore || lore.length === 0) && (
                    <div className="col-span-full text-center py-8 text-surface-400">
                        No lore entries yet. Start building your world!
                    </div>
                )}
            </div>

            {showModal && (
                <Modal title="Add Lore Entry" onClose={() => setShowModal(false)}>
                    <div className="space-y-4">
                        <Input label="Title *" value={formData.title} onChange={v => setFormData({ ...formData, title: v })} />
                        <div>
                            <label className="block text-sm font-medium text-surface-300 mb-1">Category</label>
                            <select
                                value={formData.category}
                                onChange={e => setFormData({ ...formData, category: e.target.value })}
                                className="select-field"
                            >
                                {categories.map(cat => (
                                    <option key={cat} value={cat}>{cat.replace('_', ' ')}</option>
                                ))}
                            </select>
                        </div>
                        <TextArea label="Content" value={formData.content} onChange={v => setFormData({ ...formData, content: v })} />
                        <Input label="Glossary Term" value={formData.term} onChange={v => setFormData({ ...formData, term: v })} placeholder="Optional term to define" />
                        <TextArea label="Definition" value={formData.definition} onChange={v => setFormData({ ...formData, definition: v })} placeholder="Definition for the term" />
                    </div>
                    <div className="flex gap-3 mt-6">
                        <button onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                        <button
                            onClick={() => createMutation.mutate(formData)}
                            disabled={!formData.title.trim() || createMutation.isPending}
                            className="btn-primary flex-1"
                        >
                            {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
                        </button>
                    </div>
                </Modal>
            )}
        </>
    )
}

// ============ Shared Components ============
function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content max-w-lg" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-semibold text-surface-100">{title}</h2>
                    <button onClick={onClose} className="text-surface-400 hover:text-surface-200">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    )
}

function Input({ label, value, onChange, placeholder }: {
    label: string; value: string; onChange: (v: string) => void; placeholder?: string
}) {
    return (
        <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">{label}</label>
            <input
                value={value}
                onChange={e => onChange(e.target.value)}
                className="input-field"
                placeholder={placeholder}
            />
        </div>
    )
}

function TextArea({ label, value, onChange, placeholder }: {
    label: string; value: string; onChange: (v: string) => void; placeholder?: string
}) {
    return (
        <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">{label}</label>
            <textarea
                value={value}
                onChange={e => onChange(e.target.value)}
                className="textarea-field h-24"
                placeholder={placeholder}
            />
        </div>
    )
}

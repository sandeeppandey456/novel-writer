import axios from 'axios'

const API_BASE = '/api/v1'

const api = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
    },
})

// Types
export interface Project {
    id: number
    title: string | null
    theme: string
    genre: string | null
    target_audience: string | null
    writing_style: string
    tone: string
    num_chapters: number
    chapter_word_count: number
    status: string
    llm_provider: string
    llm_model: string
    created_at: string
    updated_at: string
}

export interface ChapterOutline {
    chapter_number: number
    title: string
    abstract: string
    target_word_count: number
}

export interface Outline {
    id: number
    project_id: number
    book_title: string | null
    abstract: string | null
    table_of_contents: ChapterOutline[] | null
    is_approved: boolean
    created_at: string
    updated_at: string
}

export interface Chapter {
    id: number
    project_id: number
    chapter_number: number
    title: string | null
    abstract: string | null
    content: string | null
    word_count: number
    target_word_count: number
    version: number
    status: string
    created_at: string
    updated_at: string
}

export interface Feedback {
    id: number
    chapter_id: number
    content: string
    is_processed: boolean
    created_at: string
}

export interface APIKeyInfo {
    provider: string
    is_configured: boolean
    default_model?: string
    updated_at: string
}

// Project APIs
export const projectsApi = {
    list: () => api.get<Project[]>('/projects'),
    get: (id: number) => api.get<Project>(`/projects/${id}`),
    create: (data: {
        theme: string
        genre?: string
        target_audience?: string
        writing_style?: string
        tone?: string
        num_chapters?: number
        chapter_word_count?: number
        llm_provider?: string
        llm_model?: string
    }) => api.post<Project>('/projects', data),
    update: (id: number, data: Partial<Project>) => api.put<Project>(`/projects/${id}`, data),
    delete: (id: number) => api.delete(`/projects/${id}`),
}

// Outline APIs
export const outlineApi = {
    generate: (projectId: number) => api.post(`/projects/${projectId}/generate-outline`),
    get: (projectId: number) => api.get<Outline | null>(`/projects/${projectId}/outline`),
    update: (projectId: number, data: Partial<Outline>) => api.put<Outline>(`/projects/${projectId}/outline`, data),
    approve: (projectId: number) => api.post(`/projects/${projectId}/outline/approve`),
}

// Chapter APIs
export const chaptersApi = {
    list: (projectId: number) => api.get<Chapter[]>(`/projects/${projectId}/chapters`),
    get: (projectId: number, chapterNum: number) => api.get<Chapter>(`/projects/${projectId}/chapters/${chapterNum}`),
    generate: (projectId: number, chapterNum: number) => api.post(`/projects/${projectId}/chapters/${chapterNum}/generate`),
    generateAll: (projectId: number) => api.post(`/projects/${projectId}/chapters/generate-all`),
    addFeedback: (projectId: number, chapterNum: number, content: string) =>
        api.post<Feedback>(`/projects/${projectId}/chapters/${chapterNum}/feedback`, { content }),
    getFeedback: (projectId: number, chapterNum: number) =>
        api.get<Feedback[]>(`/projects/${projectId}/chapters/${chapterNum}/feedback`),
    refine: (projectId: number, chapterNum: number) => api.post(`/projects/${projectId}/chapters/${chapterNum}/refine`),
    publish: (projectId: number, chapterNum: number) => api.post(`/projects/${projectId}/chapters/${chapterNum}/publish`),
}

// Export APIs
export const exportApi = {
    export: (projectId: number, format: 'latex' | 'docx') =>
        api.post<{ filename: string; format: string; download_url: string }>(`/projects/${projectId}/export`, { format }),
    download: (projectId: number, filename: string) =>
        api.get(`/projects/${projectId}/export/download/${filename}`, { responseType: 'blob' }),
}

// Settings APIs
export const settingsApi = {
    listKeys: () => api.get<APIKeyInfo[]>('/settings/api-keys'),
    saveKey: (provider: string, apiKey: string, defaultModel?: string) =>
        api.post<APIKeyInfo>('/settings/api-keys', { provider, api_key: apiKey, default_model: defaultModel }),
    deleteKey: (provider: string) => api.delete(`/settings/api-keys/${provider}`),
    testKey: (provider: string) => api.post<{ provider: string; status: string; message: string }>(`/settings/api-keys/${provider}/test`),
}


// ============ Character Types & APIs ============

export interface Character {
    id: number
    project_id: number
    name: string
    role: string | null
    age: string | null
    gender: string | null
    occupation: string | null
    physical_description: string | null
    image_url: string | null
    personality_traits: string[] | null
    backstory: string | null
    motivations: string | null
    goals: string | null
    fears: string | null
    strengths: string[] | null
    weaknesses: string[] | null
    arc_description: string | null
    first_appearance: number | null
    speech_patterns: string | null
    catchphrases: string[] | null
    notes: string | null
    created_at: string
    updated_at: string
}

export interface CharacterRelationship {
    id: number
    project_id: number
    character_id: number
    related_character_id: number
    relationship_type: string
    description: string | null
    created_at: string
}

export const charactersApi = {
    list: (projectId: number) => api.get<Character[]>(`/projects/${projectId}/characters`),
    get: (projectId: number, characterId: number) => api.get<Character>(`/projects/${projectId}/characters/${characterId}`),
    create: (projectId: number, data: Partial<Character>) => api.post<Character>(`/projects/${projectId}/characters`, data),
    update: (projectId: number, characterId: number, data: Partial<Character>) =>
        api.put<Character>(`/projects/${projectId}/characters/${characterId}`, data),
    delete: (projectId: number, characterId: number) => api.delete(`/projects/${projectId}/characters/${characterId}`),
    getRelationships: (projectId: number, characterId: number) =>
        api.get<CharacterRelationship[]>(`/projects/${projectId}/characters/${characterId}/relationships`),
    createRelationship: (projectId: number, data: { character_id: number; related_character_id: number; relationship_type: string; description?: string }) =>
        api.post<CharacterRelationship>(`/projects/${projectId}/relationships`, data),
    deleteRelationship: (projectId: number, relationshipId: number) =>
        api.delete(`/projects/${projectId}/relationships/${relationshipId}`),
}


// ============ World Building Types & APIs ============

export interface WorldLocation {
    id: number
    project_id: number
    name: string
    location_type: string | null
    description: string | null
    significance: string | null
    atmosphere: string | null
    image_url: string | null
    parent_location_id: number | null
    chapters_featured: number[] | null
    notes: string | null
    created_at: string
    updated_at: string
}

export interface WorldEvent {
    id: number
    project_id: number
    title: string
    description: string | null
    event_type: string | null
    date_description: string | null
    timeline_order: number | null
    related_characters: number[] | null
    related_locations: number[] | null
    chapter_reference: number | null
    notes: string | null
    created_at: string
    updated_at: string
}

export interface WorldLore {
    id: number
    project_id: number
    title: string
    category: string | null
    content: string | null
    term: string | null
    definition: string | null
    notes: string | null
    created_at: string
    updated_at: string
}

export const worldBuildingApi = {
    // Locations
    listLocations: (projectId: number) => api.get<WorldLocation[]>(`/projects/${projectId}/locations`),
    getLocation: (projectId: number, locationId: number) => api.get<WorldLocation>(`/projects/${projectId}/locations/${locationId}`),
    createLocation: (projectId: number, data: Partial<WorldLocation>) => api.post<WorldLocation>(`/projects/${projectId}/locations`, data),
    updateLocation: (projectId: number, locationId: number, data: Partial<WorldLocation>) =>
        api.put<WorldLocation>(`/projects/${projectId}/locations/${locationId}`, data),
    deleteLocation: (projectId: number, locationId: number) => api.delete(`/projects/${projectId}/locations/${locationId}`),

    // Events/Timeline
    listEvents: (projectId: number) => api.get<WorldEvent[]>(`/projects/${projectId}/events`),
    getEvent: (projectId: number, eventId: number) => api.get<WorldEvent>(`/projects/${projectId}/events/${eventId}`),
    createEvent: (projectId: number, data: Partial<WorldEvent>) => api.post<WorldEvent>(`/projects/${projectId}/events`, data),
    updateEvent: (projectId: number, eventId: number, data: Partial<WorldEvent>) =>
        api.put<WorldEvent>(`/projects/${projectId}/events/${eventId}`, data),
    deleteEvent: (projectId: number, eventId: number) => api.delete(`/projects/${projectId}/events/${eventId}`),

    // Lore/Glossary
    listLore: (projectId: number, category?: string) =>
        api.get<WorldLore[]>(`/projects/${projectId}/lore`, { params: { category } }),
    getLore: (projectId: number, loreId: number) => api.get<WorldLore>(`/projects/${projectId}/lore/${loreId}`),
    createLore: (projectId: number, data: Partial<WorldLore>) => api.post<WorldLore>(`/projects/${projectId}/lore`, data),
    updateLore: (projectId: number, loreId: number, data: Partial<WorldLore>) =>
        api.put<WorldLore>(`/projects/${projectId}/lore/${loreId}`, data),
    deleteLore: (projectId: number, loreId: number) => api.delete(`/projects/${projectId}/lore/${loreId}`),
}


// ============ Analytics Types & APIs ============

export interface WritingSession {
    id: number
    project_id: number
    start_time: string
    end_time: string | null
    duration_minutes: number | null
    words_written: number
    chapters_worked_on: number[] | null
    session_type: string | null
    notes: string | null
}

export interface WritingGoal {
    id: number
    project_id: number
    goal_type: string
    target_words: number
    current_words: number
    start_date: string | null
    end_date: string | null
    is_completed: boolean
    completed_at: string | null
    created_at: string
    updated_at: string
}

export interface WritingAnalytics {
    total_words: number
    total_chapters: number
    completed_chapters: number
    total_sessions: number
    total_writing_time_minutes: number
    average_words_per_session: number
    current_streak_days: number
    longest_streak_days: number
    words_today: number
    words_this_week: number
    words_this_month: number
    daily_word_counts: Record<string, number>
}

export const analyticsApi = {
    // Sessions
    listSessions: (projectId: number, limit?: number) =>
        api.get<WritingSession[]>(`/projects/${projectId}/sessions`, { params: { limit } }),
    createSession: (projectId: number, data: Partial<WritingSession>) =>
        api.post<WritingSession>(`/projects/${projectId}/sessions`, data),
    startSession: (projectId: number, sessionType?: string) =>
        api.post<WritingSession>(`/projects/${projectId}/sessions/start`, null, { params: { session_type: sessionType } }),
    endSession: (projectId: number, sessionId: number, data: { words_written?: number; chapters_worked_on?: number[]; notes?: string }) =>
        api.post<WritingSession>(`/projects/${projectId}/sessions/${sessionId}/end`, null, { params: data }),

    // Goals
    listGoals: (projectId: number, activeOnly?: boolean) =>
        api.get<WritingGoal[]>(`/projects/${projectId}/goals`, { params: { active_only: activeOnly } }),
    createGoal: (projectId: number, data: { goal_type: string; target_words: number; start_date?: string; end_date?: string }) =>
        api.post<WritingGoal>(`/projects/${projectId}/goals`, data),
    updateGoal: (projectId: number, goalId: number, data: { current_words?: number; is_completed?: boolean }) =>
        api.put<WritingGoal>(`/projects/${projectId}/goals/${goalId}`, data),
    deleteGoal: (projectId: number, goalId: number) => api.delete(`/projects/${projectId}/goals/${goalId}`),

    // Analytics Dashboard
    getAnalytics: (projectId: number) => api.get<WritingAnalytics>(`/projects/${projectId}/analytics`),
}


// ============ Research Notes Types & APIs ============

export interface ResearchNote {
    id: number
    project_id: number
    title: string
    content: string | null
    source_url: string | null
    source_title: string | null
    category: string | null
    tags: string[] | null
    related_chapters: number[] | null
    related_characters: number[] | null
    created_at: string
    updated_at: string
}

export const researchApi = {
    list: (projectId: number, category?: string, tag?: string) =>
        api.get<ResearchNote[]>(`/projects/${projectId}/research`, { params: { category, tag } }),
    get: (projectId: number, noteId: number) => api.get<ResearchNote>(`/projects/${projectId}/research/${noteId}`),
    create: (projectId: number, data: Partial<ResearchNote>) => api.post<ResearchNote>(`/projects/${projectId}/research`, data),
    update: (projectId: number, noteId: number, data: Partial<ResearchNote>) =>
        api.put<ResearchNote>(`/projects/${projectId}/research/${noteId}`, data),
    delete: (projectId: number, noteId: number) => api.delete(`/projects/${projectId}/research/${noteId}`),
    getByChapter: (projectId: number, chapterNum: number) =>
        api.get<ResearchNote[]>(`/projects/${projectId}/research/by-chapter/${chapterNum}`),
    getByCharacter: (projectId: number, characterId: number) =>
        api.get<ResearchNote[]>(`/projects/${projectId}/research/by-character/${characterId}`),
}


export default api

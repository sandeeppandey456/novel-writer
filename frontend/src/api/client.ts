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

export default api

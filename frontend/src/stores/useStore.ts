import { create } from 'zustand'

interface AppState {
    // Current project being worked on
    currentProjectId: number | null
    setCurrentProjectId: (id: number | null) => void

    // UI state
    isSidebarCollapsed: boolean
    toggleSidebar: () => void

    // Loading states
    isGeneratingOutline: boolean
    setGeneratingOutline: (value: boolean) => void

    isWritingChapter: boolean
    setWritingChapter: (value: boolean) => void

    // Notifications
    notifications: Notification[]
    addNotification: (notification: Omit<Notification, 'id'>) => void
    removeNotification: (id: string) => void
}

interface Notification {
    id: string
    type: 'success' | 'error' | 'info' | 'warning'
    message: string
}

export const useStore = create<AppState>((set) => ({
    // Current project
    currentProjectId: null,
    setCurrentProjectId: (id) => set({ currentProjectId: id }),

    // UI state
    isSidebarCollapsed: false,
    toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),

    // Loading states
    isGeneratingOutline: false,
    setGeneratingOutline: (value) => set({ isGeneratingOutline: value }),

    isWritingChapter: false,
    setWritingChapter: (value) => set({ isWritingChapter: value }),

    // Notifications
    notifications: [],
    addNotification: (notification) => {
        const id = Date.now().toString()
        set((state) => ({
            notifications: [...state.notifications, { ...notification, id }],
        }))
        // Auto-remove after 5 seconds
        setTimeout(() => {
            set((state) => ({
                notifications: state.notifications.filter((n) => n.id !== id),
            }))
        }, 5000)
    },
    removeNotification: (id) =>
        set((state) => ({
            notifications: state.notifications.filter((n) => n.id !== id),
        })),
}))

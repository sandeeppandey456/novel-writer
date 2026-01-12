import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { projectsApi, Project } from '../api/client'
import {
    BookOpen,
    PlusCircle,
    Clock,
    CheckCircle2,
    Loader2,
    FileEdit,
    ArrowRight
} from 'lucide-react'

const statusConfig: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
    draft: { color: 'badge-pending', icon: <FileEdit className="w-3 h-3" />, label: 'Draft' },
    outlining: { color: 'badge-progress', icon: <Loader2 className="w-3 h-3 animate-spin" />, label: 'Outlining' },
    outline_ready: { color: 'badge-success', icon: <CheckCircle2 className="w-3 h-3" />, label: 'Outline Ready' },
    writing: { color: 'badge-progress', icon: <Loader2 className="w-3 h-3 animate-spin" />, label: 'Writing' },
    reviewing: { color: 'badge-progress', icon: <Clock className="w-3 h-3" />, label: 'Reviewing' },
    completed: { color: 'badge-success', icon: <CheckCircle2 className="w-3 h-3" />, label: 'Completed' },
}

export default function Dashboard() {
    const { data: projects, isLoading, error } = useQuery({
        queryKey: ['projects'],
        queryFn: () => projectsApi.list().then(res => res.data),
    })

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-display font-bold text-surface-100">
                        Your Books
                    </h1>
                    <p className="text-surface-400 mt-1">
                        Manage and create your AI-powered novels
                    </p>
                </div>
                <Link to="/new" className="btn-primary flex items-center gap-2">
                    <PlusCircle className="w-5 h-5" />
                    New Project
                </Link>
            </div>

            {/* Loading state */}
            {isLoading && (
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-8 h-8 text-accent-500 animate-spin" />
                </div>
            )}

            {/* Error state */}
            {error && (
                <div className="glass-card p-8 text-center">
                    <p className="text-red-400">Failed to load projects. Make sure the backend is running.</p>
                </div>
            )}

            {/* Empty state */}
            {projects && projects.length === 0 && (
                <div className="glass-card p-12 text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-accent-500/20 to-primary-500/20 flex items-center justify-center">
                        <BookOpen className="w-8 h-8 text-accent-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-surface-100 mb-2">
                        No projects yet
                    </h3>
                    <p className="text-surface-400 mb-6">
                        Create your first AI-powered book project to get started
                    </p>
                    <Link to="/new" className="btn-primary inline-flex items-center gap-2">
                        <PlusCircle className="w-5 h-5" />
                        Create Project
                    </Link>
                </div>
            )}

            {/* Projects grid */}
            {projects && projects.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.map((project) => (
                        <ProjectCard key={project.id} project={project} />
                    ))}
                </div>
            )}
        </div>
    )
}

function ProjectCard({ project }: { project: Project }) {
    const status = statusConfig[project.status] || statusConfig.draft
    const createdDate = new Date(project.created_at).toLocaleDateString()

    return (
        <Link
            to={`/project/${project.id}`}
            className="glass-card p-6 card-hover group"
        >
            <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-accent-500/20 to-primary-500/20">
                    <BookOpen className="w-6 h-6 text-accent-400" />
                </div>
                <span className={`badge ${status.color} flex items-center gap-1`}>
                    {status.icon}
                    {status.label}
                </span>
            </div>

            <h3 className="text-lg font-semibold text-surface-100 mb-2 group-hover:text-gradient transition-colors">
                {project.title || 'Untitled Book'}
            </h3>

            <p className="text-surface-400 text-sm line-clamp-2 mb-4">
                {project.theme}
            </p>

            <div className="flex items-center justify-between text-sm text-surface-500">
                <span>{project.num_chapters} chapters</span>
                <span>{createdDate}</span>
            </div>

            <div className="mt-4 pt-4 border-t border-surface-700/50 flex items-center justify-between">
                <span className="text-xs text-surface-500">
                    {project.genre || 'No genre'} • {project.llm_provider}
                </span>
                <ArrowRight className="w-4 h-4 text-surface-500 group-hover:text-accent-400 group-hover:translate-x-1 transition-all" />
            </div>
        </Link>
    )
}

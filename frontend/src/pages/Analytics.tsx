import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { analyticsApi, WritingAnalytics } from '../api/client'
import {
    BarChart3,
    ArrowLeft,
    Loader2,
    TrendingUp,
    Clock,
    Target,
    Flame,
    Calendar,
    BookOpen,
    Edit3
} from 'lucide-react'

export default function Analytics() {
    const { id } = useParams<{ id: string }>()
    const projectId = parseInt(id || '0')

    const { data: analytics, isLoading } = useQuery({
        queryKey: ['analytics', projectId],
        queryFn: () => analyticsApi.getAnalytics(projectId).then(res => res.data),
        enabled: !!projectId,
    })

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-accent-500 animate-spin" />
            </div>
        )
    }

    if (!analytics) {
        return (
            <div className="glass-card p-8 text-center">
                <p className="text-surface-400">No analytics data available</p>
            </div>
        )
    }

    const formatTime = (minutes: number) => {
        const hours = Math.floor(minutes / 60)
        const mins = minutes % 60
        if (hours === 0) return `${mins}m`
        return `${hours}h ${mins}m`
    }

    const progressPercent = analytics.total_chapters > 0
        ? Math.round((analytics.completed_chapters / analytics.total_chapters) * 100)
        : 0

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
                <Link to={`/project/${projectId}`} className="btn-ghost p-2">
                    <ArrowLeft className="w-5 h-5" />
                </Link>
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
                        <BarChart3 className="w-6 h-6 text-blue-400" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-display font-bold text-surface-100">Writing Analytics</h1>
                        <p className="text-sm text-surface-400">Track your writing progress</p>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <StatCard
                    icon={<Edit3 className="w-5 h-5 text-accent-400" />}
                    label="Total Words"
                    value={analytics.total_words.toLocaleString()}
                    bgClass="from-accent-500/20 to-purple-500/20"
                />
                <StatCard
                    icon={<BookOpen className="w-5 h-5 text-emerald-400" />}
                    label="Chapters"
                    value={`${analytics.completed_chapters}/${analytics.total_chapters}`}
                    subtext={`${progressPercent}% complete`}
                    bgClass="from-emerald-500/20 to-teal-500/20"
                />
                <StatCard
                    icon={<Clock className="w-5 h-5 text-blue-400" />}
                    label="Writing Time"
                    value={formatTime(analytics.total_writing_time_minutes)}
                    subtext={`${analytics.total_sessions} sessions`}
                    bgClass="from-blue-500/20 to-cyan-500/20"
                />
                <StatCard
                    icon={<Flame className="w-5 h-5 text-orange-400" />}
                    label="Current Streak"
                    value={`${analytics.current_streak_days} days`}
                    subtext={`Best: ${analytics.longest_streak_days} days`}
                    bgClass="from-orange-500/20 to-red-500/20"
                />
            </div>

            {/* Period Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-2">
                        <Calendar className="w-4 h-4 text-surface-400" />
                        <span className="text-sm text-surface-400">Today</span>
                    </div>
                    <p className="text-2xl font-bold text-surface-100">
                        {analytics.words_today.toLocaleString()}
                    </p>
                    <p className="text-sm text-surface-400">words written</p>
                </div>

                <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="w-4 h-4 text-surface-400" />
                        <span className="text-sm text-surface-400">This Week</span>
                    </div>
                    <p className="text-2xl font-bold text-surface-100">
                        {analytics.words_this_week.toLocaleString()}
                    </p>
                    <p className="text-sm text-surface-400">words written</p>
                </div>

                <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-2">
                        <Target className="w-4 h-4 text-surface-400" />
                        <span className="text-sm text-surface-400">This Month</span>
                    </div>
                    <p className="text-2xl font-bold text-surface-100">
                        {analytics.words_this_month.toLocaleString()}
                    </p>
                    <p className="text-sm text-surface-400">words written</p>
                </div>
            </div>

            {/* Session Stats */}
            <div className="glass-card p-6 mb-8">
                <h3 className="text-lg font-semibold text-surface-100 mb-4">Session Statistics</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div>
                        <p className="text-3xl font-bold text-accent-400">
                            {analytics.total_sessions}
                        </p>
                        <p className="text-sm text-surface-400">Total Sessions</p>
                    </div>
                    <div>
                        <p className="text-3xl font-bold text-blue-400">
                            {Math.round(analytics.average_words_per_session)}
                        </p>
                        <p className="text-sm text-surface-400">Avg Words/Session</p>
                    </div>
                    <div>
                        <p className="text-3xl font-bold text-emerald-400">
                            {formatTime(Math.round(analytics.total_writing_time_minutes / Math.max(1, analytics.total_sessions)))}
                        </p>
                        <p className="text-sm text-surface-400">Avg Session Length</p>
                    </div>
                    <div>
                        <p className="text-3xl font-bold text-purple-400">
                            {analytics.total_writing_time_minutes > 0
                                ? Math.round(analytics.total_words / (analytics.total_writing_time_minutes / 60))
                                : 0}
                        </p>
                        <p className="text-sm text-surface-400">Words per Hour</p>
                    </div>
                </div>
            </div>

            {/* Daily Activity Chart (simplified) */}
            <div className="glass-card p-6">
                <h3 className="text-lg font-semibold text-surface-100 mb-4">Recent Activity</h3>
                {Object.keys(analytics.daily_word_counts).length > 0 ? (
                    <div className="flex items-end gap-1 h-32">
                        {Object.entries(analytics.daily_word_counts)
                            .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
                            .slice(-14)
                            .map(([date, count]) => {
                                const max = Math.max(...Object.values(analytics.daily_word_counts))
                                const height = max > 0 ? (count / max) * 100 : 0
                                return (
                                    <div
                                        key={date}
                                        className="flex-1 bg-gradient-to-t from-accent-500 to-accent-400 rounded-t opacity-80 hover:opacity-100 transition-opacity cursor-pointer group relative"
                                        style={{ height: `${Math.max(4, height)}%` }}
                                    >
                                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-surface-800 px-2 py-1 rounded text-xs text-surface-200 opacity-0 group-hover:opacity-100 whitespace-nowrap">
                                            {count} words
                                        </div>
                                    </div>
                                )
                            })}
                    </div>
                ) : (
                    <div className="text-center py-8 text-surface-400">
                        <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p>No writing activity recorded yet</p>
                        <p className="text-sm">Start writing to see your progress!</p>
                    </div>
                )}
                <div className="flex justify-between mt-2 text-xs text-surface-500">
                    <span>2 weeks ago</span>
                    <span>Today</span>
                </div>
            </div>
        </div>
    )
}

function StatCard({
    icon,
    label,
    value,
    subtext,
    bgClass
}: {
    icon: React.ReactNode
    label: string
    value: string
    subtext?: string
    bgClass: string
}) {
    return (
        <div className="glass-card p-5">
            <div className={`inline-flex p-2 rounded-xl bg-gradient-to-br ${bgClass} mb-3`}>
                {icon}
            </div>
            <p className="text-2xl font-bold text-surface-100">{value}</p>
            <p className="text-sm text-surface-400">{label}</p>
            {subtext && <p className="text-xs text-surface-500 mt-1">{subtext}</p>}
        </div>
    )
}

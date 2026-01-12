import { Link, useLocation } from 'react-router-dom'
import {
    BookOpen,
    PlusCircle,
    Settings,
    Home,
    Sparkles
} from 'lucide-react'

const navItems = [
    { path: '/', icon: Home, label: 'Dashboard' },
    { path: '/new', icon: PlusCircle, label: 'New Project' },
    { path: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar() {
    const location = useLocation()

    return (
        <aside className="sidebar flex flex-col">
            {/* Logo */}
            <div className="p-6 border-b border-surface-700/50">
                <Link to="/" className="flex items-center gap-3 group">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-accent-500 to-primary-500 shadow-glow">
                        <BookOpen className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="font-display font-bold text-lg text-surface-100 group-hover:text-gradient transition-colors">
                            Novel Writer
                        </h1>
                        <p className="text-xs text-surface-400 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            AI-Powered
                        </p>
                    </div>
                </Link>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-2">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.path
                    const Icon = item.icon

                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                                    ? 'bg-gradient-to-r from-accent-600/20 to-primary-600/20 text-accent-400 border border-accent-500/30'
                                    : 'text-surface-300 hover:bg-surface-800 hover:text-surface-100'
                                }`}
                        >
                            <Icon className={`w-5 h-5 ${isActive ? 'text-accent-400' : ''}`} />
                            <span className="font-medium">{item.label}</span>
                        </Link>
                    )
                })}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-surface-700/50">
                <div className="glass-card p-4">
                    <p className="text-xs text-surface-400 text-center">
                        Powered by Agno AI Agents
                    </p>
                </div>
            </div>
        </aside>
    )
}

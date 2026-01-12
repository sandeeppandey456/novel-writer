import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import NewProject from './pages/NewProject'
import ProjectView from './pages/ProjectView'
import OutlineEditor from './pages/OutlineEditor'
import ChapterView from './pages/ChapterView'
import Settings from './pages/Settings'

function App() {
    return (
        <div className="min-h-screen">
            <Sidebar />
            <main className="main-content">
                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/new" element={<NewProject />} />
                    <Route path="/project/:id" element={<ProjectView />} />
                    <Route path="/project/:id/outline" element={<OutlineEditor />} />
                    <Route path="/project/:id/chapters/:num" element={<ChapterView />} />
                    <Route path="/settings" element={<Settings />} />
                </Routes>
            </main>
        </div>
    )
}

export default App

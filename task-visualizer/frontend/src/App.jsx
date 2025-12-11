import { useState } from 'react'
import TaskList from './components/TaskList'
import TaskDetails from './components/TaskDetails'
import './App.css'

function App() {
  const [view, setView] = useState('list') // 'list' or 'details'
  const [selectedTask, setSelectedTask] = useState(null)

  const handleTaskSelected = (task) => {
    setSelectedTask(task)
    setView('details')
  }

  const handleBackToList = () => {
    setView('list')
    setSelectedTask(null)
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <div>
            <h1>ICEYE Task Visualizer</h1>
            <p>View and manage all your tasking requests</p>
          </div>
          <div className="header-right">
            <div className="header-nav">
              <button 
                className={`nav-btn ${view === 'list' ? 'active' : ''}`}
                onClick={() => setView('list')}
              >
                All Tasks
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="main">
        {view === 'list' && (
          <TaskList onTaskSelected={handleTaskSelected} />
        )}
        
        {view === 'details' && selectedTask && (
          <TaskDetails 
            task={selectedTask}
            onBack={handleBackToList}
          />
        )}
      </main>

      <footer className="footer">
        <p>ICEYE Task Visualizer • <a href="https://docs.iceye.com/constellation/api/" target="_blank" rel="noopener noreferrer">Documentation</a></p>
      </footer>
    </div>
  )
}

export default App

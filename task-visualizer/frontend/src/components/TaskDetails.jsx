import { useState, useEffect, useCallback, useRef } from 'react'
import PropTypes from 'prop-types'
import { api } from '../lib/api'
import TaskProducts from './TaskProducts'
import './TaskDetails.css'

/**
 * TaskDetails component - displays task status, progress, scene details, and products.
 * Handles loading task updates and scene data.
 */
function TaskDetails({ task: initialTask, onBack }) {
  const [task, setTask] = useState(initialTask)
  const [scene, setScene] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [secondsUntilRefresh, setSecondsUntilRefresh] = useState(5)
  
  const pollingIntervalRef = useRef(null)
  const countdownIntervalRef = useRef(null)
  const lastSceneStatusRef = useRef(null) // Track last status we loaded scene for

  const loadScene = useCallback(async () => {
    try {
      const sceneData = await api.getTaskScene(task.id)
      setScene(sceneData)
    } catch (err) {
      // Scene might not be available yet, silently fail
      setScene(null)
    }
  }, [task.id])

  const refreshTask = useCallback(async () => {
    try {
      setSecondsUntilRefresh(5)
      
      const updatedTask = await api.getTask(task.id)
      setTask(updatedTask)
      
      // Load scene data when status changes
      // Scene data evolves: ACTIVE = planned parameters, FULFILLED/DONE = actual capture data
      const shouldLoadScene = 
        (updatedTask.status === 'ACTIVE' && lastSceneStatusRef.current !== 'ACTIVE') ||
        (updatedTask.status === 'FULFILLED' && lastSceneStatusRef.current !== 'FULFILLED') ||
        (updatedTask.status === 'DONE' && lastSceneStatusRef.current !== 'DONE')
      
      if (shouldLoadScene) {
        lastSceneStatusRef.current = updatedTask.status
        loadScene()
      }
      
      // Stop polling when task reaches a terminal state (no more updates expected)
      const isTerminalState = ['DONE', 'FAILED', 'REJECTED', 'CANCELED'].includes(updatedTask.status)
      if (isTerminalState) {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current)
          pollingIntervalRef.current = null
        }
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current)
          countdownIntervalRef.current = null
        }
      }
    } catch (err) {
      setError(err.message)
    }
  }, [task.id, loadScene])

  // Set up polling on mount
  useEffect(() => {
    // Initial refresh
    refreshTask()

    // Poll for task status every 5 seconds
    pollingIntervalRef.current = setInterval(() => {
      refreshTask()
      setSecondsUntilRefresh(5)
    }, 5000)

    // Update countdown every second
    countdownIntervalRef.current = setInterval(() => {
      setSecondsUntilRefresh(prev => Math.max(0, prev - 1))
    }, 1000)

    // Cleanup: Stop timers when user navigates away from this screen
    return () => {
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current)
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
    }
  }, [refreshTask])

  const getStatusDescription = (status) => {
    const descriptions = {
      'RECEIVED': 'Task received and validated by ICEYE',
      'SCHEDULED': 'Task scheduled for execution',
      'ACTIVE': 'Satellite is actively capturing SAR imagery',
      'FULFILLED': 'SLA products are available',
      'DONE': 'All requested products are ready',
      'FAILED': 'Task failed during capture',
      'REJECTED': 'Task rejected by ICEYE',
      'CANCELED': 'Task canceled by user',
      'EXPIRED': 'Acquisition window expired',
      'RETURNED': 'Task returned'
    }
    return descriptions[status] || status
  }

  const getStatusColor = (status) => {
    const colors = {
      RECEIVED: '#6b7280',
      SCHEDULED: '#f59e0b',
      ACTIVE: '#3b82f6',
      FULFILLED: '#10b981',
      DONE: '#059669',
      CANCELED: '#9ca3af',
      FAILED: '#ef4444',
      REJECTED: '#dc2626',
      EXPIRED: '#f97316',
      RETURNED: '#6b7280'
    }
    return colors[status] || '#6b7280'
  }

  const isTerminalError = ['CANCELED', 'REJECTED', 'FAILED'].includes(task.status)
  const isPolling = !['DONE', 'FAILED', 'REJECTED', 'CANCELED'].includes(task.status)
  const showScene = ['ACTIVE', 'FULFILLED', 'DONE'].includes(task.status) && scene

  // Progress stages for visual indicator - matching task-demo implementation
  // RECEIVED → ACTIVE → FULFILLED → DONE
  const getProgressStages = () => {
    const stages = [
      {
        status: 'RECEIVED',
        label: 'Received',
        description: 'Task queued',
        icon: '1'
      },
      {
        status: 'ACTIVE',
        label: 'Active',
        description: 'Satellite scheduled',
        icon: '2'
      },
      {
        status: 'FULFILLED',
        label: 'Fulfilled',
        description: 'SLA products ready',
        icon: '3'
      },
      {
        status: 'DONE',
        label: 'Done',
        description: 'All products ready',
        icon: '4'
      }
    ]

    // Map status strings to timeline position
    const statusToIndex = {
      'RECEIVED': 0,
      'ACTIVE': 1,
      'FULFILLED': 2,
      'DONE': 3
    }

    const currentStatus = task.status
    const currentStageIndex = statusToIndex[currentStatus] ?? 0
    
    // Handle terminal error states
    const isTerminalError = ['CANCELED', 'FAILED', 'REJECTED', 'EXPIRED', 'RETURNED'].includes(currentStatus)
    
    return {
      stages,
      currentStageIndex,
      currentStatus,
      isTerminalError
    }
  }

  const progress = getProgressStages()

  return (
    <div className="task-details">
      {/* Header */}
      <div className="details-header">
        <div>
          <button className="btn btn-secondary" onClick={onBack}>
            ← Back to Tasks
          </button>
          <h2 style={{ marginTop: '1rem', marginBottom: '0.5rem' }}>Task Details</h2>
          <p className="task-id">Task ID: {task.id}</p>
        </div>
        <span 
          className="task-status-badge-large"
          style={{ backgroundColor: getStatusColor(task.status) }}
          title={getStatusDescription(task.status)}
        >
          {task.status}
        </span>
      </div>

      {error && (
        <div className="error">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="details-content">
        {/* Progress Indicator */}
        {progress.isTerminalError ? (
          <div className="task-timeline-error">
            <div className="timeline-error-content">
              <span className="timeline-error-icon">
                {task.status === 'CANCELED' ? '!' : 'X'}
              </span>
              <div className="timeline-error-text">
                <strong>
                  {task.status === 'CANCELED' && 'Task Canceled'}
                  {task.status === 'REJECTED' && 'Task Rejected by ICEYE'}
                  {task.status === 'FAILED' && 'Task Failed'}
                  {task.status === 'EXPIRED' && 'Task Expired'}
                  {task.status === 'RETURNED' && 'Task Returned'}
                </strong>
                <p>This task will not be processed.</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="task-timeline">
            <div className="timeline-header">
              <h3>Task Progress</h3>
            </div>
            
            <div className="timeline-stages">
              {progress.stages.map((stage, index) => {
                // Current stage and all before it are completed
                const isCompleted = index <= progress.currentStageIndex
                // Next stage after current is "in progress"
                const isInProgress = index === progress.currentStageIndex + 1
                // Rest are pending
                const isPending = index > progress.currentStageIndex + 1

                return (
                  <div key={stage.status} className="timeline-stage-wrapper">
                    <div className={`timeline-stage ${
                      isCompleted ? 'completed' : 
                      isInProgress ? 'in-progress' : 
                      'pending'
                    }`}>
                      <div className="stage-icon">
                        {isCompleted ? '✓' : stage.icon}
                      </div>
                      <div className="stage-content">
                        <div className="stage-label">{stage.label}</div>
                        <div className="stage-description">{stage.description}</div>
                      </div>
                    </div>

                    {index < progress.stages.length - 1 && (
                      <div className={`timeline-connector ${
                        index < progress.currentStageIndex ? 'completed' : 'pending'
                      }`}></div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="timeline-current-status">
              <span className="status-dot"></span>
              <span className="status-text">
                {progress.currentStageIndex === 0 && 'Scheduling satellite...'}
                {progress.currentStageIndex === 1 && 'Capturing image...'}
                {progress.currentStageIndex === 2 && 'Processing products...'}
                {progress.currentStageIndex === 3 && 'Complete!'}
              </span>
            </div>
          </div>
        )}
        {/* Actions Bar - Only show for non-terminal states */}
        {isPolling && (
          <div className="actions-bar">
            <div className="polling-info">
              <button className="btn-refresh-simple" onClick={refreshTask}>
                Refresh Now
              </button>
              <div className="polling-status">
                <span className="polling-indicator"></span>
                <span>Auto-refresh in</span>
                <span className="next-refresh">
                  {secondsUntilRefresh}s
                </span>
              </div>
            </div>
          </div>
        )}


        {/* Scene Details */}
        {showScene && (
          <div className="scene-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>Scene Details</h3>
              <span style={{ 
                fontSize: '0.875rem', 
                fontWeight: '500',
                color: task.status === 'ACTIVE' ? '#3b82f6' : '#10b981',
                background: task.status === 'ACTIVE' ? '#eff6ff' : '#d1fae5',
                padding: '0.25rem 0.75rem',
                borderRadius: '6px'
              }}>
                {task.status === 'ACTIVE' ? 'Planned (Evolving)' : 'Actual (Locked)'}
              </span>
            </div>
            {scene.imagingTime && (
              <div className="scene-time">
                <div className="scene-time-label">Imaging Time</div>
                <div className="scene-time-value">
                  <div><strong>Start:</strong> {new Date(scene.imagingTime.start).toLocaleString('en-US', { timeZoneName: 'short' })}</div>
                  <div><strong>End:</strong> {new Date(scene.imagingTime.end).toLocaleString('en-US', { timeZoneName: 'short' })}</div>
                </div>
              </div>
            )}
            <div className="scene-meta">
              {scene.duration && (
                <div className="scene-meta-item">
                  <span>Duration</span>
                  <strong>{scene.duration}s</strong>
                </div>
              )}
              {scene.incidenceAngle && (
                <div className="scene-meta-item">
                  <span>Incidence Angle</span>
                  <strong>{parseFloat(scene.incidenceAngle).toFixed(2)}°</strong>
                </div>
              )}
              {scene.lookSide && (
                <div className="scene-meta-item">
                  <span>Look Side</span>
                  <strong>{scene.lookSide}</strong>
                </div>
              )}
              {scene.passDirection && (
                <div className="scene-meta-item">
                  <span>Pass Direction</span>
                  <strong>{scene.passDirection}</strong>
                </div>
              )}
              {scene.imageID && (
                <div className="scene-meta-item">
                  <span>Image ID</span>
                  <strong style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{scene.imageID}</strong>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Task Configuration Info */}
        <div className="task-info-card">
          <h3>Task Configuration</h3>
          <div className="task-info-grid">
            <div className="task-info-item">
              <span>Task ID</span>
              <strong style={{ fontSize: '0.8125rem', fontFamily: 'monospace' }}>{task.id}</strong>
            </div>
            <div className="task-info-item">
              <span>Status</span>
              <strong title={getStatusDescription(task.status)}>{task.status}</strong>
            </div>
            {task.reference && (
              <div className="task-info-item">
                <span>Reference</span>
                <strong>{task.reference}</strong>
              </div>
            )}
            
            <div className="task-info-item">
              <span>Imaging Mode</span>
              <strong>{task.imagingMode || 'N/A'}</strong>
            </div>
            <div className="task-info-item">
              <span>Target Location</span>
              <strong>
                {task.pointOfInterest?.lat?.toFixed(4)}°, {task.pointOfInterest?.lon?.toFixed(4)}°
              </strong>
            </div>
            {task.incidenceAngle && (
              <div className="task-info-item">
                <span>Requested Angle Range</span>
                <strong>{task.incidenceAngle.min}° - {task.incidenceAngle.max}°</strong>
              </div>
            )}
            {task.imagingDuration && (
              <div className="task-info-item">
                <span>Requested Duration</span>
                <strong>{task.imagingDuration}s</strong>
              </div>
            )}
            
            <div className="task-info-item">
              <span>Acquisition Window</span>
              <strong>
                <div>{new Date(task.acquisitionWindow?.start).toLocaleString('en-US', { timeZoneName: 'short' })}</div>
                <div>to {new Date(task.acquisitionWindow?.end).toLocaleString('en-US', { timeZoneName: 'short' })}</div>
              </strong>
            </div>
            
            {task.priority && (
              <div className="task-info-item">
                <span>Priority</span>
                <strong>{typeof task.priority === 'number' ? task.priority : task.priority}</strong>
              </div>
            )}
            {task.sla && (
              <div className="task-info-item">
                <span>SLA</span>
                <strong>{task.sla.replace('SLA_', '').replace('H', ' hours')}</strong>
              </div>
            )}
            
            <div className="task-info-item">
              <span>Created At</span>
              <strong>{new Date(task.createdAt).toLocaleString('en-US', { timeZoneName: 'short' })}</strong>
            </div>
            <div className="task-info-item">
              <span>Updated At</span>
              <strong>{new Date(task.updatedAt).toLocaleString('en-US', { timeZoneName: 'short' })}</strong>
            </div>
            {task.fulfilledAt && (
              <div className="task-info-item">
                <span>Fulfilled At</span>
                <strong>{new Date(task.fulfilledAt).toLocaleString('en-US', { timeZoneName: 'short' })}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Products section */}
        <TaskProducts taskId={task.id} taskStatus={task.status} />

        {/* Terminal state info */}
        {isTerminalError && (
          <div className={`terminal-state-card ${task.status.toLowerCase()}`}>
            <h3>
              {task.status === 'CANCELED' && 'Task Canceled'}
              {task.status === 'REJECTED' && 'Task Rejected'}
              {task.status === 'FAILED' && 'Task Failed'}
              {task.status === 'EXPIRED' && 'Task Expired'}
              {task.status === 'RETURNED' && 'Task Returned'}
            </h3>
            <div className="terminal-state-info">
              <p>
                {task.status === 'CANCELED' && 'This task was canceled and will not be processed.'}
                {task.status === 'REJECTED' && 'This task was rejected and will not be processed.'}
                {task.status === 'FAILED' && 'This task failed and will not be processed.'}
                {task.status === 'EXPIRED' && 'This task expired because the acquisition window passed.'}
                {task.status === 'RETURNED' && 'This task was returned and will not be processed.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

TaskDetails.propTypes = {
  task: PropTypes.shape({
    id: PropTypes.string.isRequired,
    status: PropTypes.string.isRequired,
    pointOfInterest: PropTypes.object,
    imagingMode: PropTypes.string,
    reference: PropTypes.string,
    createdAt: PropTypes.string.isRequired,
    updatedAt: PropTypes.string.isRequired,
    fulfilledAt: PropTypes.string,
    acquisitionWindow: PropTypes.object,
    incidenceAngle: PropTypes.object,
    imagingDuration: PropTypes.number,
    priority: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    sla: PropTypes.string,
  }).isRequired,
  onBack: PropTypes.func.isRequired,
}

export default TaskDetails

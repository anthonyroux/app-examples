import { useState, useEffect, useRef, useCallback } from 'react'
import PropTypes from 'prop-types'
import { api } from '../lib/api'
import ContractSelect from './ContractSelect'
import './TaskList.css'

/**
 * TaskList component - displays all tasks with filtering and search.
 * Shows customers how to list and manage multiple tasks.
 */
function TaskList({ onTaskSelected }) {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [contracts, setContracts] = useState([])
  const [filters, setFilters] = useState({
    status: '',
    contractID: '',
    search: '',
    sort: 'createdAt-DESC'
  })
  const [displayLimit, setDisplayLimit] = useState(10) // How many tasks to display
  const [pagination, setPagination] = useState({
    cursor: null,
    hasMore: false
  })
  const [searchProgress, setSearchProgress] = useState({
    searchedCount: 0,
    isSearching: false,
    directFetchAttempted: false,
    directFetchFailed: false
  })
  
  // Debounce search to avoid continuous API calls
  const searchTimeoutRef = useRef(null)
  const [searchTerm, setSearchTerm] = useState('')
  const loadTasksRef = useRef(true) // Track if component is mounted
  const isInitialMountRef = useRef(true) // Track if this is the initial mount
  const isLoadingRef = useRef(false) // Prevent concurrent loads

  // Load contracts once on mount
  useEffect(() => {
    const loadContracts = async () => {
      try {
        const response = await api.getContracts()
        const contractList = response.data || response || []
        setContracts(Array.isArray(contractList) ? contractList : [])
      } catch (err) {
        console.error('Failed to load contracts:', err)
      }
    }
    loadContracts()
    
    // Cleanup on unmount
    return () => {
      loadTasksRef.current = false
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [])

  const loadTasks = useCallback(async (cursor = null, append = false, searchUntilFound = false) => {
    // Don't load if component is unmounting or already loading
    if (!loadTasksRef.current || isLoadingRef.current) {
      return
    }
    
    isLoadingRef.current = true
    try {
      setLoading(true)
      setError(null)
      
      // Don't use filters.limit for API calls - we control limit based on searchUntilFound
      const params = {}
      
      if (cursor) {
        params.cursor = cursor
      }
      
      if (filters.status) {
        params.status = filters.status
      }
      
      if (filters.contractID) {
        params.contractID = filters.contractID
      }
      
      if (filters.sort) {
        params.sort = filters.sort
      }
      
      let allTasks = []
      let currentCursor = cursor
      let pageCount = 0
      
      // Load strategy:
      // - When searching: use limit 200 per page to load thousands quickly (API rejects 500+)
      // - When not searching: load 100 tasks initially
      // API seems to accept limit=200 (testing - if rejected, will use 100)
      const effectiveLimit = searchUntilFound ? 200 : 100
      const maxPages = searchUntilFound ? 250 : 1 // Max 250 pages when searching (50,000 tasks max with limit=200)
      
      if (searchUntilFound) {
        setSearchProgress(prev => ({ ...prev, isSearching: true }))
      }
      
      while (pageCount < maxPages) {
        const currentParams = { ...params, limit: effectiveLimit }
        if (currentCursor) {
          currentParams.cursor = currentCursor
        }
        
        const response = await api.listTasks(currentParams)
        
        // ICAS returns { data: [...], cursor: "..." } or just [...]
        let taskList = []
        if (Array.isArray(response)) {
          taskList = response
        } else if (response && Array.isArray(response.data)) {
          taskList = response.data
        } else if (response && response.tasks && Array.isArray(response.tasks)) {
          taskList = response.tasks
        }
        
        // If no tasks returned, break
        if (!taskList || taskList.length === 0) {
          break
        }
        
        allTasks = [...allTasks, ...taskList]
        currentCursor = response.cursor || null
        
        // Update search progress
        if (searchUntilFound) {
          setSearchProgress(prev => ({ 
            ...prev, 
            searchedCount: allTasks.length 
          }))
        }
        
        // If not searching until found, break after first request
        if (!searchUntilFound) {
          break
        }
        
        // If no more cursor, we're done
        if (!currentCursor) {
          break
        }
        
        pageCount++
      }
      
      if (searchUntilFound) {
        setSearchProgress(prev => ({ ...prev, isSearching: false }))
      }
      
      const responseCursor = currentCursor
      
      // Always deduplicate by ID first (API may return duplicates)
      const seenIds = new Set()
      const deduplicatedTasks = allTasks.filter(t => {
        if (!t || !t.id) return false
        if (seenIds.has(t.id)) {
          console.warn(`Duplicate task detected: ${t.id}`)
          return false
        }
        seenIds.add(t.id)
        return true
      })
      
      if (append) {
        // Merge with existing tasks, avoiding duplicates by ID
        setTasks(prevTasks => {
          const existingIds = new Set(prevTasks.map(t => t.id))
          const uniqueNewTasks = deduplicatedTasks.filter(t => !existingIds.has(t.id))
          return [...prevTasks, ...uniqueNewTasks]
        })
      } else {
        setTasks(deduplicatedTasks)
      }
      
      setPagination({
        cursor: responseCursor || null,
        hasMore: !!responseCursor
      })
    } catch (err) {
      console.error('Error loading tasks:', err)
      setError(err.message)
    } finally {
      setLoading(false)
      isLoadingRef.current = false
    }
  }, [filters.status, filters.contractID, filters.sort, filters.search])

  // Helper function to check if a string is a UUID (full or partial)
  const isUUID = (str) => {
    const trimmed = str.trim()
    // Full UUID format: 8-4-4-4-12 hex digits
    const fullUUIDRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    // Partial UUID (at least 8 hex chars, possibly with dashes)
    const partialUUIDRegex = /^[0-9a-f]{8,}(-[0-9a-f]{4,})*$/i
    return fullUUIDRegex.test(trimmed) || partialUUIDRegex.test(trimmed)
  }
  
  // Check if search term looks like it could be a task ID
  const looksLikeTaskId = (str) => {
    const trimmed = str.trim()
    // UUID format (full or partial)
    if (isUUID(trimmed)) return true
    // Or just a long hex string (at least 8 chars)
    if (/^[0-9a-f]{8,}$/i.test(trimmed)) return true
    return false
  }

  // Load a specific task by ID (for direct UUID search)
  const loadTaskById = useCallback(async (taskId) => {
    if (!loadTasksRef.current) {
      return false
    }
    
    try {
      setSearchProgress(prev => ({ 
        ...prev, 
        directFetchAttempted: true, 
        directFetchFailed: false,
        isSearching: true 
      }))
      const task = await api.getTask(taskId)
      
      // Update tasks list: replace if exists, add if new
      setTasks(prevTasks => {
        const existingIndex = prevTasks.findIndex(t => t.id === taskId)
        if (existingIndex >= 0) {
          // Replace existing task with fresh data
          const updated = [...prevTasks]
          updated[existingIndex] = task
          return updated
        } else {
          // Add new task to the beginning
          return [task, ...prevTasks]
        }
      })
      setSearchProgress(prev => ({ 
        ...prev, 
        isSearching: false,
        directFetchFailed: false
      }))
      return true // Task found
    } catch (err) {
      // If task not found, mark as failed but continue searching
      setSearchProgress(prev => ({ 
        ...prev, 
        isSearching: false,
        directFetchFailed: true
      }))
      return false // Task not found
    }
  }, [])

  // Single useEffect to handle all task loading
  useEffect(() => {
    // Skip initial empty search on mount
    if (isInitialMountRef.current && filters.search === '') {
      // Initial load
      loadTasks(null, false)
      isInitialMountRef.current = false
      return
    }

    // Skip if this is still initial mount and we have search (shouldn't happen)
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false
      return
    }

    // Don't trigger if already loading
    if (isLoadingRef.current) {
      return
    }

    // Reset pagination when filters change
    setPagination({ cursor: null, hasMore: false })
    
    // Reset display limit when filters change (except when just changing display limit)
    if (filters.search || filters.status || filters.contractID || filters.sort) {
      setDisplayLimit(10)
    }
    
    const searchTerm = filters.search ? filters.search.trim() : ''
    
    // Reset search progress
    setSearchProgress({ 
      searchedCount: 0,
      isSearching: false, 
      directFetchAttempted: false,
      directFetchFailed: false
    })
    
    // Two different search flows:
    // 1. Task ID search: Direct fetch only (no pagination needed)
    // 2. General search: Search through loaded tasks (load more if needed)
    if (searchTerm && looksLikeTaskId(searchTerm)) {
      // Task ID search - fetch directly, don't load other tasks
      loadTaskById(searchTerm)
      // Don't load other tasks when searching by ID
    } else if (searchTerm) {
      // General search - load many tasks and search through them
      loadTasks(null, false, true) // searchUntilFound = true (paginates with limit=200, up to 250 pages = 50k tasks)
    } else {
      // No search, load 100 tasks initially
      loadTasks(null, false, false) // loads 100 initially
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.status, filters.contractID, filters.sort, filters.search, loadTaskById])

  // Handle search input with debouncing
  useEffect(() => {
    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    // Update filters.search after debounce delay
    searchTimeoutRef.current = setTimeout(() => {
      setFilters(prev => {
        // Only update if search term actually changed
        if (prev.search !== searchTerm) {
          return { ...prev, search: searchTerm }
        }
        return prev
      })
    }, 500) // 500ms debounce

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [searchTerm])

  const handleStatusFilterChange = (e) => {
    setFilters({ ...filters, status: e.target.value })
  }

  const handleSortChange = (e) => {
    setFilters({ ...filters, sort: e.target.value })
  }

  const handleSearchChange = (e) => {
    // Update local search term (will trigger debounced filter update)
    setSearchTerm(e.target.value)
  }

  const handleContractChange = (contractID) => {
    setFilters({ ...filters, contractID })
  }

  const handleLoadMore = () => {
    if (pagination.cursor) {
      loadTasks(pagination.cursor, true) // append = true
    }
  }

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

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Filter tasks by search term (client-side filtering)
  // Two search modes:
  // 1. Task ID search: Only show exact/partial ID matches
  // 2. General search: Search through other fields (reference, imaging mode, priority, SLA, contract ID, imageReference, location, contract name)
  // Also deduplicate by ID to prevent React key warnings
  const seenTaskIds = new Set()
  const currentSearchTerm = filters.search ? filters.search.trim() : ''
  const isTaskIdSearch = currentSearchTerm && looksLikeTaskId(currentSearchTerm)
  
  const allFilteredTasks = tasks.filter(task => {
    // Skip invalid tasks
    if (!task || !task.id) return false
    
    // Deduplicate: if we've seen this ID before, skip it
    if (seenTaskIds.has(task.id)) return false
    seenTaskIds.add(task.id)
    
    // If no search term, show all tasks
    if (!currentSearchTerm) return true
    
    const searchLower = currentSearchTerm.toLowerCase()
    
    // Task ID search: only match by ID
    if (isTaskIdSearch) {
      const taskId = (task.id || '').toLowerCase()
      return taskId.includes(searchLower)
    }
    
    // General search: search through other fields (NOT task ID)
    // Search in reference
    const reference = (task.reference || '').toLowerCase()
    if (reference.includes(searchLower)) return true
    
    // Search in imageReference (image ID)
    const imageReference = (task.imageReference || '').toLowerCase()
    if (imageReference.includes(searchLower)) return true
    
    // Search in imaging mode
    const imagingMode = (task.imagingMode || '').toLowerCase()
    if (imagingMode.includes(searchLower)) return true
    
    // Search in priority (handle both string and number)
    const priority = task.priority ? task.priority.toString().toLowerCase() : ''
    if (priority.includes(searchLower)) return true
    
    // Search in SLA
    const sla = (task.sla || '').toLowerCase()
    if (sla.includes(searchLower)) return true
    
    // Search in contract ID
    const contractId = (task.contractID || '').toLowerCase()
    if (contractId.includes(searchLower)) return true
    
    // Search in contract name (look up from contracts list)
    if (task.contractID) {
      const contract = contracts.find(c => c.id === task.contractID)
      if (contract) {
        const contractName = (contract.name || '').toLowerCase()
        if (contractName.includes(searchLower)) return true
        
        // Search in "on behalf of" field if available
        const onBehalfOf = (contract.onBehalfOf || '').toLowerCase()
        if (onBehalfOf.includes(searchLower)) return true
      }
    }
    
    // Search in location coordinates
    if (task.pointOfInterest) {
      const lat = task.pointOfInterest.lat ? task.pointOfInterest.lat.toString() : ''
      const lon = task.pointOfInterest.lon ? task.pointOfInterest.lon.toString() : ''
      if (lat.includes(searchLower) || lon.includes(searchLower)) return true
      
      // Search in formatted location (e.g., "40.1234, -74.5678")
      if (task.pointOfInterest.lat && task.pointOfInterest.lon) {
        const locationStr = `${task.pointOfInterest.lat.toFixed(4)}, ${task.pointOfInterest.lon.toFixed(4)}`
        if (locationStr.includes(searchLower)) return true
      }
    }
    
    return false
  })
  
  // Limit displayed tasks for performance (but search through all loaded tasks)
  const filteredTasks = allFilteredTasks.slice(0, displayLimit)

  return (
    <div className="task-list">
      <div className="task-list-header">
        <div>
          <h2>All Tasks</h2>
          <p>
            View and manage all your tasking requests
            {tasks.length > 0 && (
              <span className="task-count">
                {' '}({filteredTasks.length} of {allFilteredTasks.length} {allFilteredTasks.length !== tasks.length ? `(from ${tasks.length} loaded)` : 'tasks'})
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Active Filters Indicator */}
      {(filters.status || filters.contractID || filters.search) && (
        <div className="active-filters">
          <span className="active-filters-label">Active filters:</span>
          {filters.status && (
            <span className="filter-badge">
              Status: {filters.status}
              <button onClick={() => setFilters({ ...filters, status: '' })}>×</button>
            </span>
          )}
          {filters.contractID && (
            <span className="filter-badge">
              Contract: {contracts.find(c => c.id === filters.contractID)?.name?.slice(0, 20) || filters.contractID.slice(0, 8)}
              <button onClick={() => setFilters({ ...filters, contractID: '' })}>×</button>
            </span>
          )}
          {filters.search && (
            <span className="filter-badge">
              Search: "{filters.search}"
              <button onClick={() => setFilters({ ...filters, search: '' })}>×</button>
            </span>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="task-list-filters">
        <div className="filter-group filter-group-search">
          <label>Search</label>
          <input
            type="text"
            placeholder="Search by task ID (direct fetch) or other fields (reference, contract name, imaging mode, priority, SLA, location...)"
            value={searchTerm}
            onChange={handleSearchChange}
            className="search-input"
            autoComplete="off"
          />
        </div>

        <div className="filter-group">
          <label>Contract</label>
          <ContractSelect
            value={filters.contractID || ''}
            onChange={handleContractChange}
          />
        </div>

        <div className="filter-group">
          <label>Status</label>
          <select 
            value={filters.status || ''} 
            onChange={handleStatusFilterChange}
          >
            <option value="">All Statuses</option>
            <option value="RECEIVED">RECEIVED</option>
            <option value="SCHEDULED">SCHEDULED</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="FULFILLED">FULFILLED</option>
            <option value="DONE">DONE</option>
            <option value="CANCELED">CANCELED</option>
            <option value="FAILED">FAILED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="EXPIRED">EXPIRED</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Sort By</label>
          <select 
            value={filters.sort || 'createdAt-DESC'} 
            onChange={handleSortChange}
          >
            <option value="createdAt-DESC">Newest First</option>
            <option value="createdAt-ASC">Oldest First</option>
            <option value="updatedAt-DESC">Recently Updated</option>
            <option value="updatedAt-ASC">Least Recently Updated</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Display limit</label>
          <select 
            value={displayLimit} 
            onChange={(e) => setDisplayLimit(parseInt(e.target.value))}
          >
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="50">50</option>
          </select>
        </div>

        <button className="btn btn-secondary" onClick={() => {
          setPagination({ cursor: null, hasMore: false })
          loadTasks(null, false)
        }}>
          Refresh
        </button>
      </div>

      {error && (
        <div className="error">
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Search progress indicator */}
      {filters.search && filters.search.trim() !== '' && (
        <div className="search-progress" style={{ 
          padding: '0.75rem', 
          marginBottom: '1rem', 
          backgroundColor: searchProgress.directFetchFailed ? '#fef2f2' : '#f3f4f6', 
          borderRadius: '0.5rem',
          fontSize: '0.875rem',
          border: searchProgress.directFetchFailed ? '1px solid #fecaca' : 'none'
        }}>
          {searchProgress.isSearching ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
              <span>
                {searchProgress.directFetchAttempted && !searchProgress.directFetchFailed
                  ? 'Searching through all tasks...' 
                  : searchProgress.directFetchFailed
                  ? 'Task not found via direct fetch. Searching through all tasks...'
                  : 'Fetching task directly...'}
                {searchProgress.searchedCount > 0 && (
                  <span style={{ marginLeft: '0.5rem', color: '#6b7280' }}>
                    (searched {searchProgress.searchedCount} tasks)
                  </span>
                )}
              </span>
            </div>
          ) : searchProgress.directFetchFailed && allFilteredTasks.length === 0 && !searchProgress.isSearching ? (
            <div style={{ color: '#dc2626' }}>
              <strong>Task ID not found:</strong> The task "{filters.search}" doesn't exist in the system.
              {searchProgress.searchedCount > 0 && (
                <span style={{ display: 'block', marginTop: '0.25rem', color: '#6b7280', fontSize: '0.875rem' }}>
                  Searched through {searchProgress.searchedCount} tasks with no matches.
                </span>
              )}
            </div>
          ) : searchProgress.directFetchAttempted && !searchProgress.directFetchFailed ? (
            <div style={{ color: '#10b981' }}>
              ✓ Task found via direct fetch
            </div>
          ) : searchProgress.searchedCount > 0 ? (
            <div style={{ color: '#6b7280' }}>
              Searched through {searchProgress.searchedCount} tasks
              {allFilteredTasks.length === 0 && (
                <span style={{ marginLeft: '0.5rem', color: '#ef4444' }}>
                  • No matches found
                </span>
              )}
            </div>
          ) : null}
        </div>
      )}

      {loading && tasks.length === 0 ? (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading tasks...</p>
        </div>
      ) : allFilteredTasks.length === 0 ? (
        <div className="empty-state">
          <p>
            {filters.search || filters.status || filters.contractID
              ? `No tasks match your ${filters.search ? 'search' : 'filters'}.`
              : 'No tasks found.'}
          </p>
          {filters.search && (
            <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#6b7280' }}>
              Searching through {tasks.length} loaded tasks.
              {pagination.hasMore && (
                <span style={{ marginLeft: '0.5rem' }}>
                  <button 
                    className="btn btn-secondary" 
                    onClick={handleLoadMore}
                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}
                  >
                    Load More Tasks
                  </button>
                </span>
              )}
            </p>
          )}
          {(filters.search || filters.status || filters.contractID) && (
            <button 
              className="btn btn-secondary" 
              onClick={() => {
                setFilters({ status: '', contractID: '', search: '', sort: 'createdAt-DESC' })
                setDisplayLimit(10)
              }}
              style={{ marginTop: '1rem' }}
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="task-list-grid">
            {filteredTasks.map((task, index) => (
              <div 
                key={task.id || `task-${index}`} 
                className="task-card"
                onClick={() => onTaskSelected(task)}
              >
                <div className="task-card-header">
                  <div className="task-id">{task.id?.slice(0, 8)}...</div>
                  <span 
                    className="task-status-badge"
                    style={{ backgroundColor: getStatusColor(task.status) }}
                    title={getStatusDescription(task.status)}
                  >
                    {task.status}
                  </span>
                </div>
                
                {task.reference && (
                  <div className="task-reference">{task.reference}</div>
                )}
                
                <div className="task-card-details">
                  <div className="task-detail-item">
                    <span className="label">Imaging Mode:</span>
                    <span className="value">{task.imagingMode || 'N/A'}</span>
                  </div>
                  
                  <div className="task-detail-item">
                    <span className="label">Location:</span>
                    <span className="value">
                      {task.pointOfInterest?.lat?.toFixed(4)}°, {task.pointOfInterest?.lon?.toFixed(4)}°
                    </span>
                  </div>
                  
                  {task.contractID && (
                    <div className="task-detail-item">
                      <span className="label">Contract ID:</span>
                      <span className="value" style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>
                        {task.contractID.slice(0, 8)}...
                      </span>
                    </div>
                  )}
                  
                  {task.priority && (
                    <div className="task-detail-item">
                      <span className="label">Priority:</span>
                      <span className="value">{task.priority}</span>
                    </div>
                  )}
                  
                  {task.sla && (
                    <div className="task-detail-item">
                      <span className="label">SLA:</span>
                      <span className="value">{task.sla.replace('SLA_', '').replace('H', 'h')}</span>
                    </div>
                  )}
                  
                  <div className="task-detail-item">
                    <span className="label">Created:</span>
                    <span className="value">{formatDate(task.createdAt)}</span>
                  </div>
                  
                  <div className="task-detail-item">
                    <span className="label">Updated:</span>
                    <span className="value">{formatDate(task.updatedAt)}</span>
                  </div>
                </div>
                
                <div className="task-card-actions">
                  <button 
                    className="btn btn-small btn-primary"
                    onClick={(e) => {
                      e.stopPropagation()
                      onTaskSelected(task)
                    }}
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>

          {pagination.hasMore && (
            <div className="task-list-pagination">
              <button 
                className="btn btn-secondary" 
                onClick={handleLoadMore}
                disabled={loading}
              >
                {loading ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

TaskList.propTypes = {
  onTaskSelected: PropTypes.func.isRequired,
}

export default TaskList

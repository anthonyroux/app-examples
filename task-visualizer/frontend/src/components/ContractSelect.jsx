import { useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { api } from '../lib/api'
import './ContractSelect.css'

/**
 * Searchable contract dropdown component
 * Allows filtering tasks by contract with embedded search
 */
function ContractSelect({ value, onChange, className }) {
  const [contracts, setContracts] = useState([])
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const dropdownRef = useRef(null)

  // Load contracts on mount
  useEffect(() => {
    const loadContracts = async () => {
      try {
        setLoading(true)
        const response = await api.getContracts()
        // ICAS returns { data: [...] } or just [...]
        const contractList = response.data || response || []
        setContracts(Array.isArray(contractList) ? contractList : [])
      } catch (err) {
        console.error('Failed to load contracts:', err)
        setContracts([])
      } finally {
        setLoading(false)
      }
    }
    loadContracts()
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
        setSearchTerm('')
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Filter contracts by search term
  const filteredContracts = contracts.filter(contract => {
    if (!searchTerm) return true
    const searchLower = searchTerm.toLowerCase()
    const name = contract.name?.toLowerCase() || ''
    const id = contract.id?.toLowerCase() || ''
    return name.includes(searchLower) || id.includes(searchLower)
  })

  const selectedContract = contracts.find(c => c.id === value)

  const handleSelect = (contractId) => {
    onChange(contractId)
    setIsOpen(false)
    setSearchTerm('')
  }

  const handleClear = (e) => {
    e.stopPropagation()
    onChange('')
    setIsOpen(false)
    setSearchTerm('')
  }

  return (
    <div className={`contract-select ${className || ''}`} ref={dropdownRef}>
      <div 
        className="contract-select-trigger"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="contract-select-value">
          {selectedContract 
            ? (selectedContract.name || selectedContract.id?.slice(0, 8) + '...')
            : 'All Contracts'
          }
        </span>
        <span className="contract-select-arrow">{isOpen ? '▲' : '▼'}</span>
        {value && (
          <button 
            className="contract-select-clear"
            onClick={handleClear}
            title="Clear selection"
          >
            ×
          </button>
        )}
      </div>

      {isOpen && (
        <div className="contract-select-dropdown">
          <div className="contract-select-search">
            <input
              type="text"
              placeholder="Search contracts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              autoFocus
            />
          </div>
          
          <div className="contract-select-options">
            {loading ? (
              <div className="contract-select-loading">Loading contracts...</div>
            ) : filteredContracts.length === 0 ? (
              <div className="contract-select-empty">
                {searchTerm ? 'No contracts match your search' : 'No contracts available'}
              </div>
            ) : (
              <>
                <div 
                  className={`contract-select-option ${!value ? 'selected' : ''}`}
                  onClick={() => handleSelect('')}
                >
                  <span className="contract-option-name">All Contracts</span>
                </div>
                {filteredContracts.map((contract) => (
                  <div
                    key={contract.id}
                    className={`contract-select-option ${value === contract.id ? 'selected' : ''}`}
                    onClick={() => handleSelect(contract.id)}
                  >
                    <span className="contract-option-name">{contract.name || 'Unnamed Contract'}</span>
                    <span className="contract-option-id">{contract.id?.slice(0, 8)}...</span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

ContractSelect.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  className: PropTypes.string,
}

export default ContractSelect

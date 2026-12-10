import './FilterBar.css'
import { FILTERS } from '../domain/filters.js'

const OPTIONS = [
  { value: FILTERS.ALL, label: 'All' },
  { value: FILTERS.ACTIVE, label: 'Active' },
  { value: FILTERS.COMPLETED, label: 'Completed' },
]

export default function FilterBar({ filter, onChange, activeCount, registerFilterButton }) {
  return (
    <div className="filter-bar">
      <div className="filter-bar__group" role="group" aria-label="Filter tasks">
        {OPTIONS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className="filter-bar__button"
            aria-pressed={filter === value}
            onClick={() => onChange(value)}
            ref={(el) => {
              registerFilterButton(value, el)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="filter-bar__count" aria-live="polite">
        {activeCount} {activeCount === 1 ? 'task' : 'tasks'} left
      </p>
    </div>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import TaskForm from './components/TaskForm.jsx'
import FilterBar from './components/FilterBar.jsx'
import TaskList from './components/TaskList.jsx'
import ConfirmDialog from './components/ConfirmDialog.jsx'
import { useTasks } from './hooks/useTasks.js'
import { FILTERS, filterTasks } from './domain/filters.js'
import { sortNewestFirst } from './domain/sorting.js'

const ANNOUNCEMENT_MS = 1500

function useRefMap() {
  const mapRef = useRef(new Map())
  const register = useCallback((key, el) => {
    if (el) mapRef.current.set(key, el)
    else mapRef.current.delete(key)
  }, [])
  return [mapRef, register]
}

export default function App() {
  const { tasks, addTask, toggleTask, deleteTask } = useTasks()
  const [filter, setFilter] = useState(FILTERS.ALL)
  const [taskPendingDelete, setTaskPendingDelete] = useState(null)
  const [announcement, setAnnouncement] = useState('')

  const inputRef = useRef(null)
  const [checkboxRefs, registerCheckbox] = useRefMap()
  const [deleteRefs, registerDelete] = useRefMap()
  const [filterRefs, registerFilterButton] = useRefMap()
  const pendingFocusRef = useRef(null)
  const announcementTimerRef = useRef(null)

  const visibleTasks = useMemo(
    () => sortNewestFirst(filterTasks(tasks, filter)),
    [tasks, filter],
  )
  const activeCount = useMemo(() => tasks.filter((task) => !task.completed).length, [tasks])

  // Runs after every commit: apply the focus target requested by the last action, then clear it.
  useEffect(() => {
    const target = pendingFocusRef.current
    if (!target) return
    pendingFocusRef.current = null
    let element = null
    if (target.kind === 'input') element = inputRef.current
    else if (target.kind === 'checkbox') element = checkboxRefs.current.get(target.id)
    else if (target.kind === 'delete') element = deleteRefs.current.get(target.id)
    else if (target.kind === 'filter') element = filterRefs.current.get(target.filter)
    element?.focus()
  })

  useEffect(() => () => clearTimeout(announcementTimerRef.current), [])

  function announce(message) {
    clearTimeout(announcementTimerRef.current)
    setAnnouncement(message)
    announcementTimerRef.current = setTimeout(() => setAnnouncement(''), ANNOUNCEMENT_MS)
  }

  // The task that takes focus when `task` leaves the visible list: next, else previous.
  function neighborOf(task) {
    const index = visibleTasks.findIndex((item) => item.id === task.id)
    return visibleTasks[index + 1] ?? visibleTasks[index - 1] ?? null
  }

  function handleToggle(task) {
    // Under Active/Completed the toggled task leaves the view, so its checkbox disappears.
    if (filter !== FILTERS.ALL) {
      const neighbor = neighborOf(task)
      pendingFocusRef.current = neighbor
        ? { kind: 'checkbox', id: neighbor.id }
        : { kind: 'filter', filter }
    }
    toggleTask(task.id)
    announce(task.completed ? `Task marked active: ${task.title}` : `Task completed: ${task.title}`)
  }

  function handleConfirmDelete() {
    const task = taskPendingDelete
    if (!task) return
    const neighbor = neighborOf(task)
    pendingFocusRef.current = neighbor ? { kind: 'delete', id: neighbor.id } : { kind: 'input' }
    deleteTask(task.id)
    setTaskPendingDelete(null)
    announce(`Task deleted: ${task.title}`)
  }

  function handleCancelDelete() {
    const task = taskPendingDelete
    if (!task) return
    pendingFocusRef.current = { kind: 'delete', id: task.id }
    setTaskPendingDelete(null)
  }

  return (
    <main className="app">
      <h1 className="app__title">Task Manager</h1>
      <TaskForm onAdd={addTask} inputRef={inputRef} />
      <FilterBar
        filter={filter}
        onChange={setFilter}
        activeCount={activeCount}
        registerFilterButton={registerFilterButton}
      />
      <TaskList
        tasks={visibleTasks}
        filter={filter}
        onToggle={handleToggle}
        onRequestDelete={setTaskPendingDelete}
        registerCheckbox={registerCheckbox}
        registerDelete={registerDelete}
      />
      <ConfirmDialog
        task={taskPendingDelete}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
      <div className="visually-hidden" role="status">
        {announcement}
      </div>
    </main>
  )
}

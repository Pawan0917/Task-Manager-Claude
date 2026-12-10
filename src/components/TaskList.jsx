import './TaskList.css'
import TaskItem from './TaskItem.jsx'
import { FILTERS } from '../domain/filters.js'

const EMPTY_MESSAGES = {
  [FILTERS.ALL]: 'No tasks yet.',
  [FILTERS.ACTIVE]: 'No active tasks.',
  [FILTERS.COMPLETED]: 'No completed tasks.',
}

export default function TaskList({
  tasks,
  filter,
  onToggle,
  onRequestDelete,
  registerCheckbox,
  registerDelete,
}) {
  if (tasks.length === 0) {
    return <p className="task-list__empty">{EMPTY_MESSAGES[filter] ?? EMPTY_MESSAGES[FILTERS.ALL]}</p>
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onToggle={onToggle}
          onRequestDelete={onRequestDelete}
          registerCheckbox={registerCheckbox}
          registerDelete={registerDelete}
        />
      ))}
    </ul>
  )
}

import './TaskItem.css'

export default function TaskItem({
  task,
  onToggle,
  onRequestDelete,
  registerCheckbox,
  registerDelete,
}) {
  return (
    <li className={task.completed ? 'task-item task-item--completed' : 'task-item'}>
      <label className="task-item__toggle">
        <input
          className="task-item__checkbox"
          type="checkbox"
          checked={task.completed}
          onChange={() => onToggle(task)}
          ref={(el) => {
            registerCheckbox(task.id, el)
          }}
        />
        <span className="task-item__title">{task.title}</span>
      </label>
      <button
        className="task-item__delete"
        type="button"
        aria-label={`Delete task: ${task.title}`}
        onClick={() => onRequestDelete(task)}
        ref={(el) => {
          registerDelete(task.id, el)
        }}
      >
        Delete
      </button>
    </li>
  )
}

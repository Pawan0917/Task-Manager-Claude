export const FILTERS = {
  ALL: 'all',
  ACTIVE: 'active',
  COMPLETED: 'completed',
}

export function filterTasks(tasks, filter) {
  switch (filter) {
    case FILTERS.ACTIVE:
      return tasks.filter((task) => !task.completed)
    case FILTERS.COMPLETED:
      return tasks.filter((task) => task.completed)
    default:
      return tasks.slice()
  }
}

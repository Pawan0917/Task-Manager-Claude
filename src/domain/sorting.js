// Newest first. Ties on createdAt fall back to array position, so the later-inserted task comes first.
export function sortNewestFirst(tasks) {
  return tasks
    .map((task, index) => ({ task, index }))
    .sort((a, b) => b.task.createdAt - a.task.createdAt || b.index - a.index)
    .map(({ task }) => task)
}

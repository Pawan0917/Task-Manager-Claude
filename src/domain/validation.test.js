import { describe, it, expect } from 'vitest'
import {
  validateTitle,
  MAX_TITLE_LENGTH,
  ERROR_EMPTY,
  ERROR_TOO_LONG,
  ERROR_DUPLICATE,
} from './validation.js'

const task = (title, completed = false) => ({ id: title, title, completed, createdAt: 1 })

describe('validateTitle', () => {
  it('accepts a normal title and returns the trimmed value', () => {
    expect(validateTitle('  Buy milk  ', [])).toEqual({ valid: true, value: 'Buy milk' })
  })

  it('rejects an empty title', () => {
    expect(validateTitle('', [])).toEqual({ valid: false, error: ERROR_EMPTY })
  })

  it('rejects a whitespace-only title', () => {
    expect(validateTitle('   \t ', [])).toEqual({ valid: false, error: ERROR_EMPTY })
  })

  it('rejects undefined input as empty', () => {
    expect(validateTitle(undefined, [])).toEqual({ valid: false, error: ERROR_EMPTY })
  })

  it('accepts exactly the maximum length', () => {
    const title = 'a'.repeat(MAX_TITLE_LENGTH)
    expect(validateTitle(title, []).valid).toBe(true)
  })

  it('rejects one character over the maximum length', () => {
    const title = 'a'.repeat(MAX_TITLE_LENGTH + 1)
    expect(validateTitle(title, [])).toEqual({ valid: false, error: ERROR_TOO_LONG })
  })

  it('measures length after trimming', () => {
    const title = `  ${'a'.repeat(MAX_TITLE_LENGTH)}  `
    expect(validateTitle(title, []).valid).toBe(true)
  })

  it('rejects a duplicate with different case', () => {
    expect(validateTitle('BUY MILK', [task('buy milk')])).toEqual({
      valid: false,
      error: ERROR_DUPLICATE,
    })
  })

  it('rejects a duplicate with surrounding spaces', () => {
    expect(validateTitle('  Buy milk ', [task('Buy milk')])).toEqual({
      valid: false,
      error: ERROR_DUPLICATE,
    })
  })

  it('rejects a duplicate of a completed task', () => {
    expect(validateTitle('Buy milk', [task('Buy milk', true)])).toEqual({
      valid: false,
      error: ERROR_DUPLICATE,
    })
  })

  it('does not treat different inner spacing as a duplicate', () => {
    expect(validateTitle('Buy  milk', [task('Buy milk')]).valid).toBe(true)
  })

  it('reports empty before duplicate', () => {
    expect(validateTitle('', [task('')])).toEqual({ valid: false, error: ERROR_EMPTY })
  })

  it('reports too long before duplicate', () => {
    const long = 'a'.repeat(MAX_TITLE_LENGTH + 1)
    expect(validateTitle(long, [task(long)])).toEqual({ valid: false, error: ERROR_TOO_LONG })
  })
})

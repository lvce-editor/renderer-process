/**
@jest-environment jsdom
*/
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import * as TypeAhead from '../src/parts/TypeAhead/TypeAhead.ts'

const typeIntoActiveElement = (text: string): void => {
  const $Active = document.activeElement as HTMLInputElement
  $Active.value += text
  $Active.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }))
}

const flushMicrotasks = async (): Promise<void> => {
  await Promise.resolve()
}

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['queueMicrotask'] })
  document.body.replaceChildren()
})

afterEach(() => {
  jest.runOnlyPendingTimers()
  jest.useRealTimers()
})

test('keeps text typed while a dialog closes out of the previously focused input', async () => {
  const $CommitMessage = document.createElement('textarea')
  $CommitMessage.value = 'update dependencies'
  document.body.append($CommitMessage)
  $CommitMessage.focus()
  TypeAhead.begin()
  expect(document.activeElement).not.toBe($CommitMessage)
  TypeAhead.end()
  typeIntoActiveElement('up1')
  const $BranchName = document.createElement('input')
  $BranchName.value = 'feature/'
  document.body.append($BranchName)
  const inputEvents: string[] = []
  $BranchName.addEventListener('input', () => {
    inputEvents.push($BranchName.value)
  })
  $BranchName.focus()
  await flushMicrotasks()
  expect($CommitMessage.value).toBe('update dependencies')
  expect($BranchName.value).toBe('feature/up1')
  expect(inputEvents).toStrictEqual(['feature/up1'])
  expect(document.activeElement).toBe($BranchName)
  expect(document.querySelector('.TypeAheadSink')).toBeNull()
})

test('restores focus and buffered text when nothing else takes focus', () => {
  const $CommitMessage = document.createElement('textarea')
  $CommitMessage.value = 'message'
  document.body.append($CommitMessage)
  $CommitMessage.focus()
  $CommitMessage.setSelectionRange(7, 7)
  TypeAhead.begin()
  TypeAhead.end()
  typeIntoActiveElement('!')
  jest.advanceTimersByTime(TypeAhead.restoreDelay)
  expect(document.activeElement).toBe($CommitMessage)
  expect($CommitMessage.value).toBe('message!')
  expect(document.querySelector('.TypeAheadSink')).toBeNull()
})

test('keeps buffering while the dialog is open', () => {
  const $Input = document.createElement('input')
  document.body.append($Input)
  $Input.focus()
  TypeAhead.begin()
  jest.advanceTimersByTime(TypeAhead.restoreDelay * 10)
  expect(document.activeElement).toBe(document.querySelector('.TypeAheadSink'))
  TypeAhead.end()
  jest.advanceTimersByTime(TypeAhead.restoreDelay)
  expect(document.activeElement).toBe($Input)
})

test('does not replay confirmation keys', () => {
  const $Input = document.createElement('input')
  document.body.append($Input)
  $Input.focus()
  TypeAhead.begin()
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' })
  document.querySelector('.TypeAheadSink')!.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  TypeAhead.end()
  jest.advanceTimersByTime(TypeAhead.restoreDelay)
  expect($Input.value).toBe('')
})

test('does not move text into a read only element', async () => {
  const $Input = document.createElement('input')
  document.body.append($Input)
  $Input.focus()
  TypeAhead.begin()
  TypeAhead.end()
  typeIntoActiveElement('abc')
  const $ReadOnly = document.createElement('input')
  $ReadOnly.readOnly = true
  document.body.append($ReadOnly)
  $ReadOnly.focus()
  await flushMicrotasks()
  expect($ReadOnly.value).toBe('')
  expect($Input.value).toBe('')
  expect(document.querySelector('.TypeAheadSink')).toBeNull()
})

test('end without begin does nothing', () => {
  const $Input = document.createElement('input')
  document.body.append($Input)
  $Input.focus()
  TypeAhead.end()
  jest.advanceTimersByTime(TypeAhead.restoreDelay)
  expect(document.activeElement).toBe($Input)
})

test('nested begin keeps the original element', () => {
  const $Input = document.createElement('input')
  document.body.append($Input)
  $Input.focus()
  TypeAhead.begin()
  TypeAhead.end()
  TypeAhead.begin()
  jest.advanceTimersByTime(TypeAhead.restoreDelay)
  expect(document.activeElement).toBe(document.querySelector('.TypeAheadSink'))
  TypeAhead.end()
  jest.advanceTimersByTime(TypeAhead.restoreDelay)
  expect(document.activeElement).toBe($Input)
  expect(document.querySelectorAll('.TypeAheadSink')).toHaveLength(0)
})

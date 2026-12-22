import { beforeEach, expect, test } from '@jest/globals'
import * as PendingViewletCommands from '../src/parts/PendingViewletCommands/PendingViewletCommands.ts'

beforeEach(() => {
  PendingViewletCommands.clear()
})

test('takes commands for an in-order transaction', () => {
  const commands = [['Viewlet.setDom2', 1, []]]
  const transactionId = PendingViewletCommands.queue(1, commands)

  expect(PendingViewletCommands.take(1, transactionId)).toStrictEqual(commands)
})

test('takes earlier transactions before later commands', () => {
  const firstCommands = [['Viewlet.setDom2', 1, ['first']]]
  const secondCommands = [['Viewlet.setDom2', 1, ['second']]]
  const firstTransactionId = PendingViewletCommands.queue(1, firstCommands)
  const secondTransactionId = PendingViewletCommands.queue(1, secondCommands)

  expect(PendingViewletCommands.take(1, secondTransactionId)).toStrictEqual([])
  expect(PendingViewletCommands.take(1, firstTransactionId)).toStrictEqual([...firstCommands, ...secondCommands])
})

test('does not take commands before their commit arrives', () => {
  const firstCommands = [['Viewlet.setDom2', 1, ['first']]]
  const secondCommands = [['Viewlet.setDom2', 1, ['second']]]
  const firstTransactionId = PendingViewletCommands.queue(1, firstCommands)
  const secondTransactionId = PendingViewletCommands.queue(1, secondCommands)

  expect(PendingViewletCommands.take(1, firstTransactionId)).toStrictEqual(firstCommands)
  expect(PendingViewletCommands.take(1, secondTransactionId)).toStrictEqual(secondCommands)
})

test('orders transactions independently for each view', () => {
  const firstViewCommands = [['Viewlet.setDom2', 1, ['first view']]]
  const secondViewCommands = [['Viewlet.setDom2', 2, ['second view']]]
  const firstViewTransactionId = PendingViewletCommands.queue(1, firstViewCommands)
  const secondViewTransactionId = PendingViewletCommands.queue(2, secondViewCommands)

  expect(PendingViewletCommands.take(2, secondViewTransactionId)).toStrictEqual(secondViewCommands)
  expect(PendingViewletCommands.take(1, firstViewTransactionId)).toStrictEqual(firstViewCommands)
})

test('throws when a transaction does not exist', () => {
  expect(() => PendingViewletCommands.take(1, 1)).toThrow('pending viewlet command transaction not found: 1')
})

test('throws when a transaction belongs to another view', () => {
  const transactionId = PendingViewletCommands.queue(1, [])

  expect(() => PendingViewletCommands.take(2, transactionId)).toThrow(`pending viewlet command transaction ${transactionId} belongs to 1, not 2`)
})

test('filters stale focus only when an out-of-order transaction can actually drain', () => {
  const first = PendingViewletCommands.queue(1, [['Viewlet.setBounds', 1, 0, 0, 100, 100]], 1)
  const second = PendingViewletCommands.queue(
    1,
    [
      ['Viewlet.focusSelector', 1, '.ListItems'],
      ['Viewlet.setCss', 1, '.ListItems {}'],
    ],
    1,
  )
  expect(PendingViewletCommands.take(1, second, 1)).toStrictEqual([])
  expect(PendingViewletCommands.take(1, first, 2)).toStrictEqual([
    ['Viewlet.setBounds', 1, 0, 0, 100, 100],
    ['Viewlet.setCss', 1, '.ListItems {}'],
  ])
})

test('disposal discards queued patches and ignores their late commits after recreation', () => {
  const old = PendingViewletCommands.queue(1, [['Viewlet.setPatches', 1, ['old']]])
  const other = PendingViewletCommands.queue(2, [['Viewlet.setPatches', 2, ['other']]])
  PendingViewletCommands.dispose(1)
  const current = PendingViewletCommands.queue(1, [['Viewlet.setPatches', 1, ['new']]])
  expect(PendingViewletCommands.take(1, old)).toStrictEqual([])
  expect(PendingViewletCommands.take(1, current)).toStrictEqual([['Viewlet.setPatches', 1, ['new']]])
  expect(PendingViewletCommands.take(2, other)).toStrictEqual([['Viewlet.setPatches', 2, ['other']]])
})

test('repeated disposal and commits do not retain or reapply patches', () => {
  const transaction = PendingViewletCommands.queue(1, [['Viewlet.setPatches', 1, ['old']]])
  PendingViewletCommands.dispose(1)
  PendingViewletCommands.dispose(1)
  expect(PendingViewletCommands.take(1, transaction)).toStrictEqual([])
  expect(PendingViewletCommands.take(1, transaction)).toStrictEqual([])
})

test('takes a batch without its own commit after the earlier batches', () => {
  const first = PendingViewletCommands.queue(1, [['Viewlet.setPatches', 1, ['first']]])
  const second = PendingViewletCommands.queue(1, [['Viewlet.setPatches', 1, ['second']]])
  PendingViewletCommands.queueCommitted(1, [['Viewlet.setPatches', 1, ['third']]])

  expect(PendingViewletCommands.take(1, first)).toStrictEqual([['Viewlet.setPatches', 1, ['first']]])
  expect(PendingViewletCommands.hasPending(1)).toBe(true)
  expect(PendingViewletCommands.take(1, second)).toStrictEqual([
    ['Viewlet.setPatches', 1, ['second']],
    ['Viewlet.setPatches', 1, ['third']],
  ])
  expect(PendingViewletCommands.hasPending(1)).toBe(false)
})

test('filters stale focus of a batch without its own commit', () => {
  const first = PendingViewletCommands.queue(1, [], 1)
  PendingViewletCommands.queueCommitted(
    1,
    [
      ['Viewlet.focusSelector', 1, '.ListItems'],
      ['Viewlet.setCss', 1, '.ListItems {}'],
    ],
    1,
  )

  expect(PendingViewletCommands.take(1, first, 2)).toStrictEqual([['Viewlet.setCss', 1, '.ListItems {}']])
})

test('hasPending is independent for each view', () => {
  PendingViewletCommands.queue(1, [])

  expect(PendingViewletCommands.hasPending(1)).toBe(true)
  expect(PendingViewletCommands.hasPending(2)).toBe(false)

  PendingViewletCommands.dispose(1)

  expect(PendingViewletCommands.hasPending(1)).toBe(false)
})

/**
@jest-environment jsdom
*/
import { expect, test } from '@jest/globals'
import * as ViewletFindWidget from '../src/parts/ViewletFindWidget/ViewletFindWidget.ts'

test('create', () => {
  const { $Viewlet } = ViewletFindWidget.create()
  expect($Viewlet).toBeInstanceOf(HTMLElement)
})

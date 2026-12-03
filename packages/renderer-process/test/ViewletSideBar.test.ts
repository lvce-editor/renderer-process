/**
@jest-environment jsdom
*/
import { expect, test } from '@jest/globals'
import * as ViewletSidebar from '../src/parts/ViewletSideBar/ViewletSideBar.ts'

test('create', () => {
  // TODO ideally sidebar and sidebar content HTML elements should be created and mounted
  // at the same time so that there is only one layout and recalc style
  const { $Sidebar } = ViewletSidebar.create()
  expect($Sidebar.children).toHaveLength(1)
  const titleArea = $Sidebar.firstElementChild
  expect(titleArea).toMatchObject({ className: 'SideBarTitleArea', tagName: 'DIV' })
  expect(titleArea?.children).toHaveLength(1)
  expect(titleArea?.firstElementChild).toMatchObject({ className: 'SideBarTitleAreaTitle', tagName: 'H2', textContent: '' })
})

// TODO test loadContent

test('dispose', () => {
  const state = ViewletSidebar.create()
  // TODO what to test?
  ViewletSidebar.dispose(state)
  expect(state.$Sidebar.children).toHaveLength(0)
})

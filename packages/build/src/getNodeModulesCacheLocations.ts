import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { root } from './root.ts'

export const getNodeModulesCacheLocations = (packageNames: string[]): string[] => {
  const workspacePackageLocations = packageNames
    .toSorted()
    .filter((packageName) => existsSync(join(root, 'packages', packageName, 'package.json')))
    .map((packageName) => `packages/${packageName}/package.json`)
  return [
    '.nvmrc',
    'package.json',
    'package-lock.json',
    ...workspacePackageLocations,
    '.github/workflows/pr.yml',
    '.github/workflows/ci.yml',
    '.github/workflows/release.yml',
    'packages/build/src/computeNodeModulesCacheKey.ts',
    'packages/build/src/getNodeModulesCacheLocations.ts',
  ]
}

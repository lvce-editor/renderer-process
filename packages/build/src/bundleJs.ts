import { VError } from '@lvce-editor/verror'
import replace from '@rollup/plugin-replace'
import { join } from 'node:path'
import * as rollup from 'rollup'

const getExternal = (babelExternal: boolean, initialExternal: string[]): (string | RegExp)[] => {
  const external: (string | RegExp)[] = [...initialExternal]
  if (babelExternal) {
    external.push(/babel-parser\.js$/)
  }
  external.push('ws')
  external.push('electron')
  return external
}

interface BundleJsOptions {
  readonly cwd: string
  readonly from: string
  readonly platform?: 'node' | 'webworker' | 'web' | 'node/cjs'
  readonly codeSplitting?: boolean
  readonly babelExternal?: boolean
  readonly external?: string[]
  readonly paths?: Record<string, string>
  readonly typescript?: boolean
  readonly outFile: string
}

export const bundleJs = async ({
  cwd,
  from,
  codeSplitting = false,
  babelExternal = false,
  external = [],
  paths = {},
  typescript = from.endsWith('.ts'),
  outFile,
}: BundleJsOptions): Promise<readonly string[]> => {
  try {
    const allExternal = getExternal(babelExternal, external)
    const plugins: any[] = []
    plugins.push(
      // @ts-ignore
      replace({
        values: {
          // 'getConfiguredRendererWorkerUrl()': `''`,
          // 'GetConfiguredEditorWorkerUrl.getConfiguredEditorWorkerUrl()': `''`,
          // 'getConfiguredSyntaxHighlightingWorkerUrl()': `''`,
        },
        preventAssignment: true,
        delimiters: ['', ''],
      }),
    )
    const { nodeResolve } = await import('@rollup/plugin-node-resolve')
    plugins.push(
      nodeResolve({
        preferBuiltins: true,
      }),
    )
    if (typescript) {
      const { babel } = await import('@rollup/plugin-babel')
      const { default: pluginTypeScript } = await import('@babel/preset-typescript')
      plugins.push(
        babel({
          babelHelpers: 'bundled',
          extensions: ['.js', '.jsx', '.ts', '.tsx'],
          presets: [pluginTypeScript],
        }),
      )
    }
    const inputOptions: rollup.RollupOptions = {
      cache: false,
      input: join(cwd, from),
      preserveEntrySignatures: 'strict',
      treeshake: {
        propertyReadSideEffects: false,

        // moduleSideEffects: false,
      },
      perf: true,
      external: allExternal,
      plugins,
    }
    const result = await rollup.rollup(inputOptions)
    if (result.getTimings) {
      const timings = result.getTimings()
      console.log({ timings })
    }
    const outputFormat: rollup.ModuleFormat = 'es'

    const outputOptions: rollup.OutputOptions = {
      paths,
      sourcemap: false,
      format: outputFormat,
      extend: false,
      file: outFile,
      entryFileNames: 'renderer-process.modern.js',
      exports: 'auto',
      freeze: false,
      inlineDynamicImports: !codeSplitting,
      minifyInternalExports: false,
      generatedCode: {
        constBindings: true,
        objectShorthand: true,
      },
      hoistTransitiveImports: false,
    }
    const { output } = await result.write(outputOptions)
    await result.close()
    // Ids of the modules whose code ended up in the output, used for the bundled dependency SBOM.
    const moduleIds: string[] = []
    for (const item of output) {
      if (item.type === 'chunk') {
        for (const [moduleId, renderedModule] of Object.entries(item.modules)) {
          if (renderedModule.renderedLength > 0) {
            moduleIds.push(moduleId)
          }
        }
      }
    }
    return moduleIds
  } catch (error) {
    throw new VError(error as Error, `Failed to bundle js`)
  }
}

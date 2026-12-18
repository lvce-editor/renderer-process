# Renderer Process

Set `preloadWorkers` in the HTML `Config` JSON to select workers to create early:

```json
{
  "preloadWorkers": [
    "rendererWorker",
    "editorWorker",
    "syntaxHighlightingWorker",
    "extensionManagementWorker",
    "fileSystemWorker",
    "activityBarWorker",
    "mainAreaWorker",
    "statusBarWorker",
    "iconThemeWorker"
  ]
}
```

These nine workers are the default when the field is absent or is not an array. An empty array disables optional preloading. Renderer Worker always starts because it bootstraps the application. Unknown IDs are ignored and duplicates are created once. Omitted workers remain available on demand. Precreated workers use the existing port handoff, so initialization still runs through their normal parent worker. Worker URLs can be overridden with `workerUrls` in the same config.

## Bundled dependencies

The published package inlines third-party npm packages such as xterm, so dependency scanners cannot see them in `package.json`. `npm run build` writes a CycloneDX SBOM of every bundled package to `dist/bundled-dependencies.cdx.json` in the published package, and the weekly `audit` workflow scans it with [osv-scanner](https://github.com/google/osv-scanner).

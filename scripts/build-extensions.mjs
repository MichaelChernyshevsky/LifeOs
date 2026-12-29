import { build } from 'esbuild';
import { zipSync, strToU8 } from 'fflate';
import { readFile, mkdir, writeFile, rm, stat, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const packagesDir = path.join(root, 'packages');
const outputDir = path.join(root, 'dist', 'extensions');
const requestedIds = process.argv.slice(2);
const packageIds = requestedIds.length ? requestedIds : (await readdir(packagesDir, { withFileTypes: true })).filter((item) => item.isDirectory()).map((item) => item.name).sort();

await mkdir(outputDir, { recursive: true });
for (const packageId of packageIds) {
  if (!/^[a-z0-9][a-z0-9._-]{1,63}$/.test(packageId)) throw new Error(`Invalid package id: ${packageId}`);
  const packageDir = path.resolve(packagesDir, packageId);
  if (!packageDir.startsWith(packagesDir + path.sep)) throw new Error('Invalid package path.');
  const manifest = JSON.parse(await readFile(path.join(packageDir, 'manifest.json'), 'utf8'));
  if (manifest.id !== packageId) throw new Error(`${packageId}: manifest.id must match package folder name`);
  if (manifest.apiVersion !== '1') throw new Error(`${packageId}: unsupported apiVersion`);
  const packageJson = JSON.parse(await readFile(path.join(packageDir, 'package.json'), 'utf8'));
  const entry = packageJson.lifeos?.entry || 'index.tsx';
  const entryPath = path.resolve(packageDir, entry);
  if (!entryPath.startsWith(packageDir + path.sep)) throw new Error(`${packageId}: entry escapes package directory`);
  await stat(entryPath);

  const tempDir = path.join(outputDir, '.tmp', packageId);
  await rm(tempDir, { recursive: true, force: true });
  await mkdir(tempDir, { recursive: true });
  const widgetEntry = packageJson.lifeos?.widgetEntry || manifest.widgetEntry;
  if (widgetEntry) {
    const widgetPath = path.resolve(packageDir, widgetEntry);
    if (!widgetPath.startsWith(packageDir + path.sep)) throw new Error(`${packageId}: widgetEntry escapes package directory`);
    await stat(widgetPath);
  }
  const runtimeEntryPath = packageJson.lifeos?.runtimeEntry;
  if (runtimeEntryPath) {
  const runtimePath = path.resolve(packageDir, runtimeEntryPath);

  if (!runtimePath.startsWith(packageDir + path.sep)) {
    throw new Error(`${packageId}: runtimeEntry escapes package directory`);
  }

  await stat(runtimePath);

  await build({
    entryPoints: [runtimePath],
    outfile: path.join(tempDir, 'index.js'),
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    nodePaths: [path.join(root, 'node_modules')],
    jsx: 'automatic',
    sourcemap: false,
    minify: true,
  });
  } else {
    const widgetImport = widgetEntry ? `import Widget from './${widgetEntry.replaceAll('\\', '/')}';\n` : '';
    const runtimeEntry = `import React from 'react';\nimport { createRoot } from 'react-dom/client';\nimport Module from './${entry.replaceAll('\\', '/')}';\n${widgetImport}let root;\nwindow.__lifeosMount = (node, props = {}) => { root = createRoot(node); root.render(React.createElement(props.widgetId && typeof Widget !== 'undefined' ? Widget : Module, props)); };\nwindow.__lifeosUnmount = () => { if (root) root.unmount(); root = undefined; };\n`;
    await build({
      stdin: { contents: runtimeEntry, resolveDir: packageDir, sourcefile: 'lifeos-runtime-entry.tsx', loader: 'tsx' },
      outfile: path.join(tempDir, 'index.js'), bundle: true, format: 'iife', platform: 'browser', target: 'es2022',
      jsx: 'automatic', sourcemap: false, minify: true,
    });
  }
  // Keep the complete development package alongside the executable runtime.
  // The root manifest is the installable runtime manifest; source/ contains the
  // original DEV package and can be copied into /packages/<id> unchanged.
  const { entry: _sourceEntry, widgetEntry: _developmentWidgetEntry, widgets: sourceWidgets, ...productionBase } = manifest;
  const productionManifest = {
    ...productionBase,
    entry: 'index.js',
    widgets: sourceWidgets ? 'widgets.json' : undefined,
  };
  const cssParts = [];
  async function collectCss(directory) {
    let entries = [];
    try { entries = await readdir(directory, { withFileTypes: true }); } catch { return; }
    for (const item of entries) {
      const absolute = path.join(directory, item.name);
      if (item.isDirectory()) await collectCss(absolute);
      else if (item.isFile() && item.name.endsWith('.css')) cssParts.push(await readFile(absolute, 'utf8'));
    }
  }
  await collectCss(packageDir);
  const packageCss = cssParts.join('\n');
  const forbiddenGlobalSelector = /(^|[,}])\s*(?:html|body|:root|\.app|\.theme-light|\.sidebar|\.workspace)(?=[\s.#:[>,]|$)/m;
  if (forbiddenGlobalSelector.test(packageCss)) {
    throw new Error(`${packageId}: package CSS contains a global LifeOS selector. Use package-scoped classes and Core theme tokens instead.`);
  }
  const zipFiles = {
    'manifest.json': strToU8(JSON.stringify(productionManifest, null, 2)),
    'index.js': new Uint8Array(await readFile(path.join(tempDir, 'index.js'))),
    'style.css': strToU8(packageCss),
  };
  if (manifest.widgets) {
    const widgetsPath = path.resolve(packageDir, 'widgets.json');
    if (!widgetsPath.startsWith(packageDir + path.sep)) throw new Error(`${packageId}: widgets path escapes package directory`);
    zipFiles['widgets.json'] = strToU8(await readFile(widgetsPath, 'utf8'));
  }
  // Include all package source files (excluding dependencies and generated output).
  async function addSource(directory, relative = '') {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const item of entries) {
      if (['node_modules', '.vite', 'dist', '.DS_Store'].includes(item.name)) continue;
      const absolute = path.join(directory, item.name);
      const rel = path.posix.join(relative, item.name);
      if (item.isSymbolicLink()) throw new Error(`${packageId}: symlinks are not allowed in source`);
      if (item.isDirectory()) await addSource(absolute, rel);
      else if (item.isFile()) zipFiles[`source/${rel}`] = new Uint8Array(await readFile(absolute));
    }
  }
  await addSource(packageDir);
  const capabilitySource = path.join(packageDir, 'backup.ts');
  try {
    await stat(capabilitySource);
    await build({
      entryPoints: [capabilitySource], outfile: path.join(tempDir, 'capabilities.js'),
      bundle: true, format: 'esm', platform: 'browser', target: 'es2022',
      nodePaths: [path.join(root, 'node_modules')], jsx: 'automatic', sourcemap: false, minify: true,
    });
    zipFiles['capabilities.js'] = new Uint8Array(await readFile(path.join(tempDir, 'capabilities.js')));
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  const zipPath = path.join(outputDir, `${packageId}.zip`);
  await writeFile(zipPath, zipSync(zipFiles, { level: 6 }));
  console.log(`Built ${path.relative(root, zipPath)}`);
}
await rm(path.join(outputDir, '.tmp'), { recursive: true, force: true });

const { execFileSync } = require('node:child_process')
const { mkdirSync, statSync } = require('node:fs')
const path = require('node:path')

const test = process.argv.includes('--test')
const framework = path.join(process.env.SystemRoot, 'Microsoft.NET', 'Framework64', 'v4.0.30319')
const output = path.resolve('.local', test ? 'windows-test.exe' : 'windows-input.exe')
const source = path.resolve('src', 'WindowsInput.cs')
const modified = file => statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0

mkdirSync('.local', { recursive: true })
if (test || modified(output) < Math.max(modified(source), modified(__filename))) {
  const assemblies = ['UIAutomationClient', 'UIAutomationTypes', 'WindowsBase']
  if (test) assemblies.push('PresentationCore', 'PresentationFramework', 'WindowsFormsIntegration')
  const references = assemblies.map(name => '/reference:' + path.join(framework, 'WPF', name + '.dll'))
  execFileSync(path.join(framework, 'csc.exe'), [
    '/nologo', '/platform:x64', '/out:' + output, ...references, source,
    ...(test ? ['/reference:System.Xaml.dll', '/main:WindowsInputTests', path.resolve('tests', 'WindowsInput.cs')] : [])
  ], { stdio: 'inherit', windowsHide: true })
}
if (test) execFileSync(output, [], { stdio: 'inherit' })

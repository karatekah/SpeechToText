const fs = require('node:fs')

function preferences(values) {
  return { autoInsert: values?.autoInsert === true }
}

function readPreferences(file) {
  try {
    return preferences(JSON.parse(fs.readFileSync(file, 'utf8')))
  } catch (error) {
    // Only a fresh profile should enable external typing by default.
    return preferences({ autoInsert: error.code === 'ENOENT' })
  }
}

function savePreferences(file, values) {
  const next = preferences(values)
  const temporary = file + '.tmp'
  fs.writeFileSync(temporary, JSON.stringify(next, null, 2) + '\n')
  fs.renameSync(temporary, file)
  return next
}

module.exports = { readPreferences, savePreferences }

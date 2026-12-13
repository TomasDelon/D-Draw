// Use a regular file for Python stdin because the sandbox pipe never signals EOF.
const cp = require('node:child_process')
const fs = require('node:fs')
const spawnSync = cp.spawnSync
cp.spawnSync = function(command, args, options) {
  if (command !== 'python3' || options?.input == null) return spawnSync(command, args, options)
  const {input, ...rest} = options
  const path = __dirname + '/validator-stdin.txt'
  fs.writeFileSync(path, input)
  const fd = fs.openSync(path, 'r')
  try {
    return spawnSync(command, args, {...rest, stdio: [fd, 'pipe', 'pipe']})
  } finally {
    fs.closeSync(fd)
  }
}

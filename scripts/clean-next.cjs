'use strict';

const fs = require('node:fs');
const path = require('node:path');

const nextDir = path.join(__dirname, '..', '.next');
if (fs.existsSync(nextDir)) {
  fs.rmSync(nextDir, { recursive: true, force: true });
  process.stdout.write('[nexttv] .next eliminado\n');
}

// Run only in a clean checkout. Never overwrite a licensed local video.
const { execFileSync } = require('node:child_process')
const { createRequire } = require('node:module')
const { resolve } = require('node:path')
const api = createRequire(resolve('package.json'))
execFileSync(api('@ffmpeg-installer/ffmpeg').path, [
  '-nostdin', '-v', 'error', '-n', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=24',
  '-t', '4', '-an', '-c:v', 'libx264', '-threads', '1', '-pix_fmt', 'yuv420p',
  '-movflags', '+faststart', '../web/public/videos/hero.mp4',
])

import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const imageDirectory = path.resolve(scriptDirectory, '../assets/images/scenes')
const entries = await fs.readdir(imageDirectory, { withFileTypes: true })
const sourceFiles = entries
  .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.png'))
  .map((entry) => path.join(imageDirectory, entry.name))

let originalBytes = 0
let optimizedBytes = 0

for (const sourceFile of sourceFiles) {
  const outputFile = sourceFile.replace(/\.png$/i, '.webp')
  const originalStat = await fs.stat(sourceFile)
  await sharp(sourceFile)
    .webp({ quality: 82, effort: 5, smartSubsample: true })
    .toFile(outputFile)
  const optimizedStat = await fs.stat(outputFile)
  originalBytes += originalStat.size
  optimizedBytes += optimizedStat.size
  console.log(`${path.basename(sourceFile)}: ${originalStat.size} -> ${optimizedStat.size}`)
}

const reduction = originalBytes > 0
  ? Math.round((1 - optimizedBytes / originalBytes) * 100)
  : 0
console.log(`Scene images: ${originalBytes} -> ${optimizedBytes} bytes (${reduction}% smaller)`)

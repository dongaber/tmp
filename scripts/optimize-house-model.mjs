#!/usr/bin/env node
/**
 * Облегчает public/models/house.glb для веба: PNG-текстуры → JPEG
 * (glTF 2.0 поддерживает image/jpeg без расширений). Геометрия, имена
 * узлов и материалы не меняются — имена групп являются контрактом
 * с DECONSTRUCTED_LAYERS / BLUEPRINT_MODEL_LAYERS.
 *
 *   node scripts/optimize-house-model.mjs [вход] [выход]
 *
 * По умолчанию: public/models/house.glb → public/models/house-web.glb.
 * Для финальной модели лучше gltf-transform (Meshopt + KTX2), см. docs.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const input = resolve(process.argv[2] ?? 'public/models/house.glb')
const output = resolve(process.argv[3] ?? 'public/models/house-web.glb')
const MAX_TEXTURE = 1024
const QUALITY = 84

const glb = readFileSync(input)
if (glb.readUInt32LE(0) !== 0x46546c67) throw new Error('Не GLB')
const jsonLen = glb.readUInt32LE(12)
const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8'))
const binStart = 20 + jsonLen + 8
const bin = glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLen))

const imageViews = new Map((json.images ?? []).map((img, i) => [img.bufferView, i]))
const pad4 = (n) => (n + 3) & ~3

// Пересобираем бинарный буфер: картинки заменяем на JPEG, остальное копируем как есть
const chunks = []
let offset = 0
for (const [index, view] of json.bufferViews.entries()) {
  let data = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength)
  const imageIndex = imageViews.get(index)
  if (imageIndex !== undefined) {
    const before = data.length
    data = await sharp(data)
      .resize({ width: MAX_TEXTURE, height: MAX_TEXTURE, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: QUALITY, mozjpeg: true })
      .toBuffer()
    json.images[imageIndex].mimeType = 'image/jpeg'
    console.log(`текстура ${imageIndex}: ${(before / 1024).toFixed(0)} КБ → ${(data.length / 1024).toFixed(0)} КБ`)
  }
  const aligned = pad4(offset)
  if (aligned > offset) chunks.push(Buffer.alloc(aligned - offset))
  view.byteOffset = aligned
  view.byteLength = data.length
  chunks.push(data)
  offset = aligned + data.length
}
const tail = pad4(offset) - offset
if (tail) chunks.push(Buffer.alloc(tail))
const newBin = Buffer.concat(chunks)
json.buffers = [{ byteLength: newBin.length }]

let jsonBuf = Buffer.from(JSON.stringify(json), 'utf8')
const jsonPad = pad4(jsonBuf.length) - jsonBuf.length
if (jsonPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)])

const header = Buffer.alloc(12)
header.writeUInt32LE(0x46546c67, 0)
header.writeUInt32LE(2, 4)
header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + newBin.length, 8)
const jsonHeader = Buffer.alloc(8)
jsonHeader.writeUInt32LE(jsonBuf.length, 0)
jsonHeader.writeUInt32LE(0x4e4f534a, 4)
const binHeader = Buffer.alloc(8)
binHeader.writeUInt32LE(newBin.length, 0)
binHeader.writeUInt32LE(0x004e4942, 4)

const out = Buffer.concat([header, jsonHeader, jsonBuf, binHeader, newBin])
writeFileSync(output, out)
console.log(`${input} (${(glb.length / 1024).toFixed(0)} КБ) → ${output} (${(out.length / 1024).toFixed(0)} КБ)`)

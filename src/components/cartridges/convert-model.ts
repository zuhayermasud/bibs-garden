/**
 * PROTOTYPE. Turns the FBX cartridge into a small GLB:
 *   bun src/components/cartridges/convert-model.ts <Cartridge_LP.fbx> <out.glb>
 *
 * Stands it upright facing the viewer, scales it to 1 unit wide, and splits off the front face as
 * its own mesh with flat 0..1 UVs, so artwork is a plain front-on image with no unwrapping.
 */
import { readFile, writeFile } from 'node:fs/promises'

import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial, Scene, Vector3 } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'

// GLTFExporter reads its result back through FileReader, which Bun doesn't have
class BlobReader {
  result: ArrayBuffer | null = null
  onloadend: (() => void) | null = null
  readAsArrayBuffer(blob: Blob) {
    void blob.arrayBuffer().then((buffer) => {
      this.result = buffer
      this.onloadend?.()
    })
  }
}
Object.assign(globalThis, { FileReader: BlobReader })

const [input, output] = process.argv.slice(2)
const model = new FBXLoader().parse(new Uint8Array(await readFile(input)).buffer, '')
model.updateMatrixWorld(true)

let source: BufferGeometry | undefined
model.traverse((child) => {
  if (child instanceof Mesh) source = child.geometry.clone().applyMatrix4(child.matrixWorld)
})
if (!source) throw new Error('No mesh in the FBX')

const geometry = source.index ? source.toNonIndexed() : source
geometry.rotateX(Math.PI / 2)
geometry.computeBoundingBox()
const size = geometry.boundingBox!.getSize(new Vector3())
geometry.center().scale(1 / size.x, 1 / size.x, 1 / size.x)
geometry.computeBoundingBox()
const { min, max } = geometry.boundingBox!

const position = geometry.getAttribute('position')
const normal = geometry.getAttribute('normal')
const parts = { Front: [] as number[], Shell: [] as number[] }
for (let i = 0; i < position.count; i += 3) {
  const corners = [i, i + 1, i + 2]
  const isFront = corners.every((v) => max.z - position.getZ(v) < 0.002)
  parts[isFront ? 'Front' : 'Shell'].push(...corners)
}

const scene = new Scene()
for (const [name, corners] of Object.entries(parts)) {
  const part = new BufferGeometry()
  const pick = (from: typeof position) =>
    new BufferAttribute(
      new Float32Array(corners.flatMap((v) => [from.getX(v), from.getY(v), from.getZ(v)])),
      3,
    )
  part.setAttribute('position', pick(position))
  part.setAttribute('normal', pick(normal))
  if (name === 'Front') {
    const uv = corners.flatMap((v) => [
      (position.getX(v) - min.x) / (max.x - min.x),
      (position.getY(v) - min.y) / (max.y - min.y),
    ])
    part.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  }
  const mesh = new Mesh(part, new MeshStandardMaterial({ name }))
  mesh.name = name
  scene.add(mesh)
}

const glb = (await new GLTFExporter().parseAsync(scene, { binary: true })) as ArrayBuffer
await writeFile(output, new Uint8Array(glb))
console.log({
  width: 1,
  height: max.y - min.y,
  depth: max.z - min.z,
  frontTriangles: parts.Front.length / 3,
  shellTriangles: parts.Shell.length / 3,
  bytes: glb.byteLength,
})

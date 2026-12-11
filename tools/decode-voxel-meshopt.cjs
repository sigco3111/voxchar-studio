// Copy compressed buffer views into their declared glTF fallback buffers.
// Conversion-only dependency. No decoder is needed in the browser.
const fs = require('node:fs');
const { MeshoptDecoder } = require('meshoptimizer');
(async () => {
  await MeshoptDecoder.ready;
  const glb = fs.readFileSync(process.argv[2]);
  const jsonSize = glb.readUInt32LE(12);
  const doc = JSON.parse(glb.subarray(20, 20 + jsonSize));
  const source = glb.subarray(jsonSize + 28);
  const buffers = doc.buffers.map((desc, i) => i === 0 ? source : Buffer.alloc(desc.byteLength));
  for (const view of doc.bufferViews) {
    const ext = view.extensions?.EXT_meshopt_compression;
    if (!ext) continue;
    MeshoptDecoder.decodeGltfBuffer(buffers[view.buffer].subarray(view.byteOffset, view.byteOffset + view.byteLength),
      ext.count, ext.byteStride, buffers[ext.buffer].subarray(ext.byteOffset, ext.byteOffset + ext.byteLength), ext.mode, ext.filter);
  }
  process.stdout.write(JSON.stringify(buffers.map(x => x.toString('base64'))));
})().catch(err => { console.error(err); process.exitCode = 1; });

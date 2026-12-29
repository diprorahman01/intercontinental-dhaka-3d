import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
for (let i = 0; i < 13; i++) {
  const f = "public/" + i + ".glb",
    doc = await io.read(f);
  await doc.transform(
    weld(),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  await io.write(f, doc);
}

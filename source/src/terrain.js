import * as THREE from 'three';
import { meshChunk, Geo, CS } from './mesher.js';
import { W, D } from './world.js';

const NCX = W / CS, NCZ = D / CS;
function releaseArray() { this.array = null; }
function toGeometry(g, old) {
  if (g.n === 0) return null;
  const geo = old || new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(g.pos.slice(0, g.n * 3), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(g.nor.slice(0, g.n * 3), 3, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(g.uv.slice(0, g.n * 2), 2, true));
  geo.setAttribute('aTint', new THREE.BufferAttribute(g.tint.slice(0, g.n * 4), 4, true));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(g.info.slice(0, g.n * 4), 4, true));
  const idx = g.n > 65535 ? g.index.slice(0, g.ni) : new Uint16Array(g.index.subarray(0, g.ni));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  // the GPU keeps its own copy; dropping the CPU arrays after upload saves a lot of memory on phones
  for (const k in geo.attributes) geo.attributes[k].onUpload(releaseArray);
  geo.index.onUpload(releaseArray);
  return geo;
}

export class Terrain {
  constructor(world, mats, scene) {
    this.world = world; this.mats = mats; this.scene = scene;
    this.group = new THREE.Group(); scene.add(this.group);
    this.chunks = new Array(NCX * NCZ).fill(null);
    this.dirty = new Set();
    this.geos = [new Geo(8192), new Geo(8192), new Geo(2048)];
    this.renderDist = 176;
    world.onChange = (x, y, z) => this.markDirty(x, z);
  }
  buildChunk(cx, cz) {
    const k = cx * NCZ + cz; meshChunk(this.world, cx, cz, this.geos);
    let c = this.chunks[k];
    if (!c) { c = this.chunks[k] = { cx, cz, meshes: [null, null, null], center: new THREE.Vector3(cx * CS + CS / 2, 40, cz * CS + CS / 2) }; }
    const mats = [this.mats.opaque, this.mats.cutout, this.mats.water];
    for (let i = 0; i < 3; i++) {
      const g = this.geos[i]; let m = c.meshes[i];
      if (g.n === 0) { if (m) { this.group.remove(m); m.geometry.dispose(); c.meshes[i] = null; } continue; }
      if (m) { m.geometry.dispose(); m.geometry = toGeometry(g); }
      else {
        m = new THREE.Mesh(toGeometry(g), mats[i]);
        m.position.set(cx * CS, 0, cz * CS); m.matrixAutoUpdate = false; m.updateMatrix();
        if (i < 2) { m.castShadow = true; m.receiveShadow = true; } else { m.receiveShadow = true; m.renderOrder = 2; }
        if (i === 1) m.customDepthMaterial = this.mats.depth;
        this.group.add(m); c.meshes[i] = m;
      }
    }
  }
  async buildAll(onProgress, centerX, centerZ) {
    const order = [];
    for (let cx = 0; cx < NCX; cx++) for (let cz = 0; cz < NCZ; cz++) order.push([cx, cz, (cx * CS + CS / 2 - centerX) ** 2 + (cz * CS + CS / 2 - centerZ) ** 2]);
    order.sort((a, b) => a[2] - b[2]);
    let t0 = performance.now();
    for (let i = 0; i < order.length; i++) {
      this.buildChunk(order[i][0], order[i][1]);
      if (performance.now() - t0 > 40) { onProgress(i / order.length); await new Promise((r) => setTimeout(r, 0)); t0 = performance.now(); }
    }
  }
  // render every chunk once so all geometry is uploaded to the GPU up front (no hitches when new areas come into view)
  preupload(renderer, scene, camera) {
    const ms = []; for (const c of this.chunks) if (c) for (const m of c.meshes) if (m) { ms.push([m, m.frustumCulled, m.visible]); m.frustumCulled = false; m.visible = true; }
    const vis = []; scene.traverse((o) => { if (o !== scene && o.visible && !ms.some((e) => e[0] === o) && o !== this.group) vis.push(o); });
    renderer.render(scene, camera);
    for (const [m, fc, v] of ms) { m.frustumCulled = fc; m.visible = v; }
  }
  markDirty(x, z) {
    const cx = Math.floor(x / CS), cz = Math.floor(z / CS);
    const add = (a, b) => { if (a >= 0 && b >= 0 && a < NCX && b < NCZ) this.dirty.add(a * NCZ + b); };
    add(cx, cz);
    const lx = x - cx * CS, lz = z - cz * CS;
    if (lx === 0) add(cx - 1, cz); if (lx === CS - 1) add(cx + 1, cz);
    if (lz === 0) add(cx, cz - 1); if (lz === CS - 1) add(cx, cz + 1);
    if (lx === 0 && lz === 0) add(cx - 1, cz - 1); if (lx === CS - 1 && lz === CS - 1) add(cx + 1, cz + 1);
    if (lx === 0 && lz === CS - 1) add(cx - 1, cz + 1); if (lx === CS - 1 && lz === 0) add(cx + 1, cz - 1);
  }
  update(camPos) {
    let n = 0;
    for (const k of this.dirty) { this.buildChunk(Math.floor(k / NCZ), k % NCZ); this.dirty.delete(k); if (++n >= 3) break; }
    const rd2 = (this.renderDist + 24) ** 2;
    for (const c of this.chunks) {
      if (!c) continue;
      const dx = c.center.x - camPos.x, dz = c.center.z - camPos.z; const vis = dx * dx + dz * dz < rd2;
      for (const m of c.meshes) if (m) m.visible = vis;
    }
  }
}

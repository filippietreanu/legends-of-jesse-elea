import * as THREE from 'three';
import { meshChunk, Geo, CS } from './mesher.js';
import { W, D, H } from './world.js';
import { LightField } from './light.js';
import { LightMaps } from './look.js';
import { FarIsland } from './far.js';
import { Cover } from './cover.js';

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
  geo.setAttribute('aLight', new THREE.BufferAttribute(g.light.slice(0, g.n * 4), 4, true));
  const idx = g.n > 65535 ? g.index.slice(0, g.ni) : new Uint16Array(g.index.subarray(0, g.ni));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.userData.all = g.ni; geo.userData.plain = g.plain ?? g.ni; // (plain: everything but the twigs)
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  // the GPU keeps its own copy; dropping the CPU arrays after upload saves a lot of memory on phones
  for (const k in geo.attributes) geo.attributes[k].onUpload(releaseArray);
  geo.index.onUpload(releaseArray);
  return geo;
}

export class Terrain {
  // topColor(x, z): the colour of the island seen from above, for reflections
  constructor(world, mats, scene, renderer, topColor) {
    this.world = world; this.mats = mats; this.scene = scene; this.maps = new LightMaps(renderer); this.topColor = topColor; this.tracer = null;
    this.group = new THREE.Group(); scene.add(this.group); this.cover = new Cover(world, this.group, mats.cover);
    this.chunks = new Array(NCX * NCZ).fill(null);
    this.dirty = new Set();
    this.geos = [new Geo(8192), new Geo(8192), new Geo(2048)];
    this.renderDist = 176; this.twigR = 60;
    world.light = new LightField(world).build(); this.maps.build(world.light, world, topColor);
    this.far = null; world.onChange = (x, y, z) => { this.markDirty(x, z); this.cover.touch(x, z); if (this.far) this.far.touch(x, z); world.light.touch(x, y, z); if (this.tracer) this.tracer.touch(x, y, z); };
  }
  // many blocks changed at once without telling (a crater): x0…z1 is the box around them
  changed(x0, z0, x1, z1) {
    const L = this.world.light, b = L.relight(Math.max(0, x0 - 16), 0, Math.max(0, z0 - 16), Math.min(W - 1, x1 + 16), H - 1, Math.min(D - 1, z1 + 16)); if (b) this.maps.change(...b);
    for (let x = Math.max(0, x0 - 16); x < Math.min(W, x1 + 24); x += 8) for (let z = Math.max(0, z0 - 16); z < Math.min(D, z1 + 24); z += 8) this.markDirty(x, z); if (this.tracer) this.tracer.change(x0, 0, z0, x1, H - 1, z1); if (this.far) this.far.box(x0, z0, x1, z1); this.cover.box(x0, z0, x1, z1);
  }
  // everything has to be built again (another way of drawing leaves, for example)
  redo() { for (let k = 0; k < this.chunks.length; k++) if (this.chunks[k]) this.dirty.add(k); }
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
    this.far = new FarIsland(this.world, this.scene, this.mats.water, this.topColor);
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
  // light first, so that a block and the light around it change together
  relight() {
    const L = this.world.light; if (!L.pending.length) return; for (const b of L.flush(2)) { this.maps.change(...b); const [x0, , z0, x1, , z1] = b; for (let cx = Math.max(0, Math.floor((x0 - 1) / CS)); cx <= Math.min(NCX - 1, Math.floor((x1 + 1) / CS)); cx++) for (let cz = Math.max(0, Math.floor((z0 - 1) / CS)); cz <= Math.min(NCZ - 1, Math.floor((z1 + 1) / CS)); cz++) this.dirty.add(cx * NCZ + cz); }
  }
  update(camPos, foot) {
    let n = 0; this.cover.update(camPos, foot); this.relight(); this.maps.flush(); if (this.tracer) this.tracer.flush();
    for (const k of this.dirty) { this.buildChunk(Math.floor(k / NCZ), k % NCZ); this.dirty.delete(k); if (++n >= 3) break; }
    const rd2 = (this.renderDist + 24) ** 2; if (this.far) this.far.update(camPos, this.renderDist + 24);
    for (const c of this.chunks) {
      if (!c) continue;
      const dx = c.center.x - camPos.x, dz = c.center.z - camPos.z; const vis = dx * dx + dz * dz < rd2;
      for (const m of c.meshes) if (m) m.visible = vis;
      // twigs only on the trees near you: far away you cannot see them, but the graphics chip would have to draw them all the same
      const t = c.meshes[1]; if (vis && t) { const u = t.geometry.userData; if (u.plain < u.all) { const on = dx * dx + dz * dz < (this.twigR + (c.twig ? 5 : 0)) ** 2; if (on !== c.twig || t.geometry.drawRange.count === Infinity) { c.twig = on; t.geometry.setDrawRange(0, on ? u.all : u.plain); } } }
    }
  }
}

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Box3, DoubleSide, PMREMGenerator, Vector3, type PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Design, PartDesign } from '../domain/schema';
import { materialById } from '../domain/materials';
import { fillStops } from '../lib/color';
import { buildModel, type Model } from './build';
import { paintTexture } from './texture';

export type Angle = 'front' | 'back' | 'side' | 'inside';
/** `n` makes repeated presses of the same button count. */
export type Command = { kind: Angle | 'left' | 'right' | 'in' | 'out'; n: number };

function PartMaterial({ part, repeat, dim }: { part: PartDesign; repeat: [number, number]; dim: boolean }) {
  const m = materialById.get(part.materialId)!;
  const key = JSON.stringify([part.fill, part.pattern, repeat]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key covers both inputs by value
  const map = useMemo(() => paintTexture(part, repeat), [key]);
  useEffect(() => () => map?.dispose(), [map]);
  const metal = m.family === 'metal'; const gem = m.family === 'stone';
  return <meshPhysicalMaterial key={map ? 'map' : 'flat'} map={map} color={map ? '#ffffff' : fillStops(part.fill)[0]} metalness={metal ? 1 : 0} roughness={metal ? 0.22 : gem ? 0.12 : 0.95 - m.sheen * 0.62}
    clearcoat={gem ? 1 : 0} sheen={['fabric', 'knit'].includes(m.family) ? 0.35 : 0} sheenRoughness={0.6} side={DoubleSide} transparent={dim} opacity={dim ? 0.1 : 1} depthWrite={!dim} />;
}

/** How far the camera must stand back, before the lens is counted. */
const reachOf = (s: Vector3, aspect: number) => Math.max(s.y, Math.max(s.x, s.z) / Math.min(aspect, 1.4));
const bounds = (m: Model) => { const b = new Box3(); for (const x of m.meshes) { x.geometry.computeBoundingBox(); b.union(x.geometry.boundingBox!); } return b; };

function Rig({ model, command, templateId }: { model: Model; command: Command; templateId: string }) {
  const { camera, gl, scene, invalidate, size } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const latest = useRef(model); latest.current = model;
  const framed = useRef(0);

  useEffect(() => {
    const gen = new PMREMGenerator(gl); const room = new RoomEnvironment(); const env = gen.fromScene(room, 0.04).texture; room.dispose();
    scene.environment = env; scene.environmentIntensity = 0.75; invalidate();
    return () => { scene.environment = null; env.dispose(); gen.dispose(); };
  }, [gl, scene, invalidate]);

  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement); controls.current = c;
    const draw = () => invalidate(); c.addEventListener('change', draw);
    return () => { c.removeEventListener('change', draw); c.dispose(); };
  }, [camera, gl, invalidate]);

  const aspect = size.width / size.height;
  useEffect(() => {
    const c = controls.current!; const cam = camera as PerspectiveCamera;
    const b = bounds(latest.current); const mid = b.getCenter(new Vector3()); const s = b.getSize(new Vector3());
    const reach = reachOf(s, aspect); framed.current = reach; const dist = (reach * 0.55) / Math.tan((cam.fov * Math.PI) / 360) + s.z / 2;
    const off = cam.position.clone().sub(c.target);
    const turn = (a: number) => cam.position.copy(c.target).add(off.applyAxisAngle(new Vector3(0, 1, 0), a));
    const look = (x: number, y: number, z: number) => { c.target.copy(mid); cam.position.copy(mid).add(new Vector3(x, y, z).normalize().multiplyScalar(dist)); };
    switch (command.kind) {
      case 'front': look(0.22, 0.1, 1); break;
      case 'back': look(-0.22, 0.1, -1); break;
      case 'side': look(1, 0.1, 0.05); break;
      case 'inside': if (templateId === 'hat') { look(0, -1, 0.7); break; } look(0, 1, 0.42); c.target.y = b.max.y - s.y * 0.2; cam.position.multiplyScalar(0.8); break;
      case 'left': turn(-Math.PI / 8); break;
      case 'right': turn(Math.PI / 8); break;
      case 'in': cam.position.copy(c.target).add(off.multiplyScalar(0.8)); break;
      case 'out': cam.position.copy(c.target).add(off.multiplyScalar(1.25)); break;
    }
    cam.near = dist / 60; cam.far = dist * 12; cam.updateProjectionMatrix(); c.minDistance = dist * 0.25; c.maxDistance = dist * 2.4; c.update(); invalidate();
  }, [command, templateId, aspect, camera, invalidate]);

  // Size changes keep the camera still so the shopper sees the product grow. It steps back only once the product would leave the frame.
  useEffect(() => {
    const c = controls.current!; const b = bounds(model); const reach = reachOf(b.getSize(new Vector3()), aspect);
    if (reach <= framed.current * 1.04) return;
    const off = camera.position.clone().sub(c.target).multiplyScalar(reach / framed.current);
    c.maxDistance *= reach / framed.current; framed.current = reach;
    b.getCenter(c.target); camera.position.copy(c.target).add(off); c.update(); invalidate();
  }, [model, aspect, camera, invalidate]);
  return null;
}

export default function Viewer({ design, command, only, onPick, label }: { design: Design; command: Command; only?: string | null; onPick?: (part: string) => void; label: string }) {
  const shape = JSON.stringify([design.templateId, design.options, design.dims]);
  // Colour and material edits must not rebuild geometry.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- shape covers every geometric input
  const model = useMemo(() => buildModel(design)!, [shape]);
  useEffect(() => () => { for (const m of model.meshes) m.geometry.dispose(); for (const g of model.extras) g.dispose(); }, [model]);
  return (
    <div className="viewer" role="img" aria-label={label}>
      <Canvas frameloop="demand" dpr={[1, 2]} camera={{ fov: 32 }} gl={{ antialias: true, alpha: true }}>
        <hemisphereLight args={['#ffffff', '#cfc4e6', 0.7]} /><directionalLight position={[40, 90, 80]} intensity={1.5} /><directionalLight position={[-60, 30, -60]} intensity={0.7} />
        {model.meshes.map((m) => (
          <mesh key={m.part} geometry={m.geometry} onClick={onPick && ((e) => { if (e.delta > 4) return; e.stopPropagation(); onPick(m.part); })}>
            <PartMaterial part={design.parts[m.part]} repeat={m.repeat} dim={!!only && only !== m.part} />
          </mesh>
        ))}
        {!only && model.extras.map((g, i) => <mesh key={i} geometry={g}><meshPhysicalMaterial color="#17161c" roughness={0.2} /></mesh>)}
        <Rig model={model} command={command} templateId={design.templateId} />
      </Canvas>
    </div>
  );
}

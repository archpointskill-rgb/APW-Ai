import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { DmitResults } from '../types/ekasa.ts';
import { Brain, RotateCcw } from 'lucide-react';

interface ThreeBrainExplorerProps {
  dmit: DmitResults;
}

type LobeKey = 'prefrontal' | 'frontal' | 'parietal' | 'temporal' | 'occipital';

interface LobeSpec {
  key: LobeKey;
  label: string;
  fingers: string;
  color: string;
  score: number;
  summary: string;
}

export const ThreeBrainExplorer: React.FC<ThreeBrainExplorerProps> = ({ dmit }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [selectedLobe, setSelectedLobe] = useState<LobeKey>('prefrontal');
  const [contextLost, setContextLost] = useState(false);

  const lobeSpecs: LobeSpec[] = [
    {
      key: 'prefrontal',
      label: 'Prefrontal Lobe',
      fingers: 'L1 (Inter) · R1 (Intra)',
      color: '#6B1E24',
      score: dmit.lobes.prefrontal,
      summary: 'Executive planning, self-awareness, goal-setting, and emotional discernment.',
    },
    {
      key: 'frontal',
      label: 'Frontal Lobe',
      fingers: 'L2 (Imagination) · R2 (Logic)',
      color: '#C9A227',
      score: dmit.lobes.frontal,
      summary: 'Creative ideation, logical reasoning, numeracy, and conceptual synthesis.',
    },
    {
      key: 'parietal',
      label: 'Parietal Lobe',
      fingers: 'L3 (Gross Motor) · R3 (Fine Motor)',
      color: '#2E7D4F',
      score: dmit.lobes.parietal,
      summary: 'Bodily-kinesthetic coordination, spatial touch, precision dexterity, and action.',
    },
    {
      key: 'temporal',
      label: 'Temporal Lobe',
      fingers: 'L4 (Music) · R4 (Linguistic)',
      color: '#B7791F',
      score: dmit.lobes.temporal,
      summary: 'Auditory memory, verbal fluency, tone processing, and language mastery.',
    },
    {
      key: 'occipital',
      label: 'Occipital Lobe',
      fingers: 'L5 (Visual) · R5 (Naturalist)',
      color: '#3B6E8C',
      score: dmit.lobes.occipital,
      summary: 'Visual-spatial observation, pattern recognition, and environmental awareness.',
    },
  ];

  const activeSpec = lobeSpecs.find((l) => l.key === selectedLobe) || lobeSpecs[0];

  const setCameraPreset = (preset: 'full' | 'left' | 'right' | 'front') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (preset === 'full') cam.position.set(3.4, 1.9, 3.8);
    if (preset === 'left') cam.position.set(-4.4, 0.9, 0.6);
    if (preset === 'right') cam.position.set(4.4, 0.9, 0.6);
    if (preset === 'front') cam.position.set(0.1, 0.8, 4.6);
    ctrl.target.set(0, 0.05, 0);
    ctrl.update();
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 380;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F3ECDD');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(3.4, 1.9, 3.8);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.4;
    controls.maxDistance = 7.2;
    controls.target.set(0, 0.05, 0);
    controlsRef.current = controls;

    // Warm key + cool fill + rim lighting
    const hemi = new THREE.HemisphereLight('#FFFBF2', '#C5B8A5', 0.85);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#FFF5E4', 1.6);
    keyLight.position.set(4, 6, 4);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#E6D6B8', 0.75);
    rimLight.position.set(-4, 2, -4);
    scene.add(rimLight);

    // Composite Brain Group
    const brainRoot = new THREE.Group();
    scene.add(brainRoot);

    const buildHemisphere = (side: -1 | 1) => {
      const geo = new THREE.SphereGeometry(0.95, 56, 40);
      const pos = geo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        // Sculpt anatomical hemisphere proportions (elongated front-to-back, flattened medial wall)
        v.x *= 0.68;
        v.y *= 0.88;
        v.z *= 1.24;
        if (side === -1 && v.x > 0) v.x *= 0.14;
        if (side === 1 && v.x < 0) v.x *= 0.14;
        // Organic sulci & gyri folds
        const fold =
          Math.sin(v.x * 11 + v.z * 8) * Math.cos(v.y * 10 - v.z * 6) * 0.032 +
          Math.sin(v.y * 16 + v.x * 9) * 0.015;
        v.addScaledVector(v.clone().normalize(), fold);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();

      const dominanceBoost = side === -1 ? dmit.leftBrainPct : dmit.rightBrainPct;
      const mat = new THREE.MeshPhysicalMaterial({
        color: side === -1 ? '#E7D5C8' : '#EEDAC8',
        roughness: 0.42,
        metalness: 0.05,
        clearcoat: 0.25,
        clearcoatRoughness: 0.35,
        emissive: new THREE.Color(side === -1 ? '#6B1E24' : '#C9A227'),
        emissiveIntensity: Math.max(0.03, (dominanceBoost - 45) * 0.012),
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(side * 0.36, 0.14, 0);
      return mesh;
    };

    brainRoot.add(buildHemisphere(-1));
    brainRoot.add(buildHemisphere(1));

    // Corpus Callosum bridge
    const bridgeGeo = new THREE.CapsuleGeometry(0.24, 0.72, 12, 20);
    bridgeGeo.rotateX(Math.PI / 2);
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: '#FAF6EF',
      roughness: 0.35,
      emissive: '#C9A227',
      emissiveIntensity: 0.16,
    });
    const bridge = new THREE.Mesh(bridgeGeo, bridgeMat);
    bridge.position.set(0, 0.06, 0.02);
    brainRoot.add(bridge);

    // Cerebellum (ribbed posterior structure)
    const cerebGeo = new THREE.SphereGeometry(0.42, 36, 24);
    const cPos = cerebGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const y = cPos.getY(i);
      const x = cPos.getX(i) * 1.38;
      const z = cPos.getZ(i) * 0.85;
      const folia = Math.sin(y * 34) * 0.018;
      cPos.setXYZ(i, x + folia, y * 0.68, z + folia);
    }
    cerebGeo.computeVertexNormals();
    const cerebMat = new THREE.MeshStandardMaterial({ color: '#D7C0B3', roughness: 0.55 });
    const cereb = new THREE.Mesh(cerebGeo, cerebMat);
    cereb.position.set(0, -0.56, -0.68);
    brainRoot.add(cereb);

    // Brainstem
    const stemGeo = new THREE.CylinderGeometry(0.16, 0.12, 0.72, 20);
    const stemMat = new THREE.MeshStandardMaterial({ color: '#DFCFC2', roughness: 0.5 });
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.set(0, -0.82, -0.22);
    stem.rotation.x = 0.25;
    brainRoot.add(stem);

    // 5 Interactive Lobe Nodes (paired bilateral indicators sized & lit by lobe score)
    const lobeMeshes: THREE.Mesh[] = [];
    const lobePositions: Record<LobeKey, [number, number, number]> = {
      prefrontal: [0.44, 0.28, 0.96],
      frontal: [0.54, 0.62, 0.36],
      parietal: [0.56, 0.68, -0.34],
      temporal: [0.84, -0.05, 0.05],
      occipital: [0.42, 0.14, -1.04],
    };

    lobeSpecs.forEach((spec) => {
      const radius = 0.15 + (spec.score / 100) * 0.24;
      const lGeo = new THREE.SphereGeometry(radius, 24, 24);
      const isSelected = spec.key === selectedLobe;
      const lMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.28,
        metalness: 0.1,
        emissive: spec.color,
        emissiveIntensity: isSelected ? 0.65 : 0.25,
        transparent: true,
        opacity: isSelected ? 0.92 : 0.75,
      });

      const [px, py, pz] = lobePositions[spec.key];
      ([-1, 1] as const).forEach((side) => {
        const node = new THREE.Mesh(lGeo, lMat.clone());
        node.position.set(side * px, py, pz);
        node.userData = { lobeKey: spec.key };
        brainRoot.add(node);
        lobeMeshes.push(node);
      });
    });

    // Subtle neural ring accent
    const ringGeo = new THREE.TorusGeometry(1.58, 0.008, 8, 96);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#C9A227', transparent: true, opacity: 0.38 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.2;
    ring.position.y = -0.15;
    brainRoot.add(ring);

    // Raycasting on click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(lobeMeshes, false);
      if (hits.length > 0) {
        const key = hits[0].object.userData?.lobeKey as LobeKey | undefined;
        if (key) setSelectedLobe(key);
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    // WebGL context loss safety
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      brainRoot.rotation.y = Math.sin(elapsed * 0.22) * 0.22;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [dmit, selectedLobe]);

  return (
    <div className="overflow-hidden rounded-xl border border-[#E7DFCF] bg-[#F3ECDD]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFCF] bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <Brain className="h-4.5 w-4.5 text-[#6B1E24]" />
          <h4 className="font-display text-[15.5px] font-semibold text-[#1A1A1A]">
            3D Cortical Lobe &amp; Hemisphere Explorer
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['full', 'Full Brain'],
              ['left', `Left (${dmit.leftBrainPct}%)`],
              ['right', `Right (${dmit.rightBrainPct}%)`],
              ['front', 'Prefrontal'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCameraPreset(id)}
              className="rounded-md border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1 text-[12px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] hover:text-[#6B1E24]"
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCameraPreset('full')}
            className="rounded-md p-1 text-[#6E655C] hover:text-[#1A1A1A]"
            title="Reset 3D View"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative h-[340px] w-full">
        {contextLost ? (
          <div className="flex h-full items-center justify-center text-[13px] text-[#6E655C]">
            WebGL context paused — restoring 3D brain view…
          </div>
        ) : (
          <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Solid bottom-dock HUD card (no backdrop-blur over canvas) */}
        <div className="pointer-events-auto absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E7DFCF] bg-[#FFFFFF]/95 px-3.5 py-2.5 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1A1A1A]">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activeSpec.color }}
              />
              <span>{activeSpec.label}</span>
              <span className="font-mono-num text-[#6B1E24]">{activeSpec.score}%</span>
              <span className="text-[12px] font-normal text-[#6E655C]">· {activeSpec.fingers}</span>
            </div>
            <p className="mt-0.5 text-[12px] text-[#6E655C]">{activeSpec.summary}</p>
          </div>
          <div className="flex flex-wrap gap-1">
            {lobeSpecs.map((l) => (
              <button
                key={l.key}
                type="button"
                onClick={() => setSelectedLobe(l.key)}
                className={`rounded px-2 py-1 text-[11.5px] font-medium transition ${
                  selectedLobe === l.key
                    ? 'bg-[#6B1E24] text-white'
                    : 'bg-[#FAF6EF] text-[#1A1A1A] hover:bg-[#E7DFCF]'
                }`}
              >
                {l.label.replace(' Lobe', '')} {l.score}%
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

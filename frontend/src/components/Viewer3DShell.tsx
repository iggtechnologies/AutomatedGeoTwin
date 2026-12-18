import { Canvas } from "@react-three/fiber";
import { GizmoHelper, GizmoViewport, Grid, OrbitControls } from "@react-three/drei";
import { Box } from "lucide-react";

interface Props {
  modelUrl?: string | null;
  projectName?: string | null;
}

export function Viewer3DShell({ modelUrl, projectName }: Props) {
  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      <Canvas camera={{ position: [18, 14, 18], fov: 45 }}>
        <color attach="background" args={["#020617"]} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[15, 25, 10]} intensity={1.1} />

        <Grid
          infiniteGrid
          cellSize={1}
          sectionSize={5}
          sectionColor="#1e293b"
          cellColor="#0f172a"
          fadeDistance={60}
        />

        {/* Reference datum origin marker */}
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[0.6, 0.1, 0.6]} />
          <meshStandardMaterial color="#06b6d4" />
        </mesh>

        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />

        <GizmoHelper alignment="bottom-right" margin={[64, 64]}>
          <GizmoViewport axisColors={["#ef4444", "#22c55e", "#3b82f6"]} labelColor="white" />
        </GizmoHelper>
      </Canvas>

      <div className="pointer-events-none absolute left-4 top-4 rounded-lg border border-slate-800 bg-slate-900/85 px-3.5 py-2.5 backdrop-blur">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
          <Box className="h-4 w-4 text-cyan-400" />
          <span>3D Viewer Shell (Three.js / R3F)</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-400">
          {modelUrl
            ? `Loaded model for ${projectName ?? "project"}`
            : "No GLB model loaded — 3D mesh generation is scheduled for Phase 4."}
        </p>
      </div>
    </div>
  );
}

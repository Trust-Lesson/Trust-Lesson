"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Armchair, RotateCcw, Eye, CheckCircle2, Loader2 } from "lucide-react";

const TOTAL_SEATS = 18;

const SEAT_ROWS = [
  { label: "Row 1 (Front)", seats: [1, 2, 3, 4] },
  { label: "Row 2 (Middle)", seats: [5, 6, 7, 8, 9, 10] },
  { label: "Row 3 (Back)", seats: [11, 12, 13, 14, 15, 16, 17, 18] },
];

export default function Classroom3DSeatPicker({
  occupiedSeats = [],
  selectedSeat = null,
  onSelectSeat,
  mentorName = "Mentor",
}) {
  const containerRef = useRef(null);
  const seatMeshesRef = useRef(new Map()); // seatNumber -> { meshes: Mesh[], materials: Material[] }
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);

  const [hoveredSeat, setHoveredSeat] = useState(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const occupiedSet = new Set(occupiedSeats.map((n) => Number(n)));

  // Sync seat material colors whenever selectedSeat, hoveredSeat, or occupiedSeats change
  useEffect(() => {
    seatMeshesRef.current.forEach((entry, seatNum) => {
      const isOccupied = occupiedSet.has(seatNum);
      const isSelected = Number(selectedSeat) === seatNum;
      const isHovered = Number(hoveredSeat) === seatNum && !isOccupied;

      entry.materials.forEach((mat) => {
        if (!mat || !mat.color) return;
        if (isOccupied) {
          mat.color.setHex(0x64748b);
          if (mat.emissive) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        } else if (isSelected) {
          mat.color.setHex(0xf5f3ff);
          if (mat.emissive) {
            mat.emissive.setHex(0x7c3aed);
            mat.emissiveIntensity = 0.85;
          }
        } else if (isHovered) {
          mat.color.setHex(0xc4b5fd);
          if (mat.emissive) {
            mat.emissive.setHex(0x6d28d9);
            mat.emissiveIntensity = 0.4;
          }
        } else {
          mat.color.setHex(0x6d28d9);
          if (mat.emissive) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
      });
    });
  }, [selectedSeat, hoveredSeat, occupiedSeats]);

  // Keep latest callbacks/state in refs for Three.js event handlers
  const latestRef = useRef({ occupiedSeats, onSelectSeat });
  useEffect(() => {
    latestRef.current = { occupiedSeats, onSelectSeat };
  }, [occupiedSeats, onSelectSeat]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === "undefined") return;

    const isMobile = window.innerWidth < 768;
    let renderer;
    let animationId = 0;
    let controls;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: isMobile ? "low-power" : "high-performance",
      });
    } catch {
      setLoadError(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 360;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f3ff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 6.2, -9.0);
    cameraRef.current = camera;

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 1.0, 2.2);
    controls.minDistance = 4;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.update();
    controlsRef.current = controls;

    // Warm, balanced classroom lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0x4c1d95, 1.15);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.6);
    dirLight.position.set(5, 10, -4);
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xddd6fe, 0.85);
    fillLight.position.set(-6, 5, 6);
    scene.add(fillLight);

    const loader = new GLTFLoader();
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    loader.load(
      "/models/classroom-amphitheater.glb",
      (gltf) => {
        const model = gltf.scene;
        const map = new Map();

        model.traverse((child) => {
          if (!child.isMesh) return;
          const match = child.name.match(/^(?:Seat|SeatBack)_(\d{2})$/);
          if (match) {
            const seatNum = parseInt(match[1], 10);
            const clonedMat = child.material ? child.material.clone() : new THREE.MeshStandardMaterial({ color: 0x6d28d9 });
            child.material = clonedMat;
            child.userData.seatNumber = seatNum;

            if (!map.has(seatNum)) {
              map.set(seatNum, { meshes: [], materials: [] });
            }
            map.get(seatNum).meshes.push(child);
            map.get(seatNum).materials.push(clonedMat);
          }
        });

        seatMeshesRef.current = map;
        scene.add(model);
        setModelLoaded(true);
      },
      undefined,
      () => {
        setLoadError(true);
      }
    );

    const getHitSeat = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const targets = [];
      seatMeshesRef.current.forEach((entry) => {
        targets.push(...entry.meshes);
      });
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        return hits[0].object.userData.seatNumber || null;
      }
      return null;
    };

    let downPos = { x: 0, y: 0 };
    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e) => {
      const hitSeat = getHitSeat(e.clientX, e.clientY);
      setHoveredSeat(hitSeat);
      const occ = new Set(latestRef.current.occupiedSeats.map(Number));
      renderer.domElement.style.cursor = hitSeat && !occ.has(hitSeat) ? "pointer" : "grab";
    };

    const onPointerUp = (e) => {
      const dx = e.clientX - downPos.x;
      const dy = e.clientY - downPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Dragged camera, not a click

      const hitSeat = getHitSeat(e.clientX, e.clientY);
      if (!hitSeat) return;
      const occ = new Set(latestRef.current.occupiedSeats.map(Number));
      if (occ.has(hitSeat)) return;
      if (latestRef.current.onSelectSeat) {
        latestRef.current.onSelectSeat(hitSeat);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      if (document.hidden) return;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
      seatMeshesRef.current.clear();
    };
  }, []);

  const setCameraPreset = (preset) => {
    if (!cameraRef.current || !controlsRef.current) return;
    if (preset === "front") {
      cameraRef.current.position.set(0, 3.2, 5.2);
      controlsRef.current.target.set(0, 0.8, -1.5);
    } else {
      cameraRef.current.position.set(0, 6.2, -9.0);
      controlsRef.current.target.set(0, 1.0, 2.2);
    }
    controlsRef.current.update();
  };

  return (
    <div className="space-y-4">
      {/* 3D Interactive Classroom Viewport */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-purple-200 bg-purple-50">
        {/* Top Overlay Controls */}
        <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
          <div className="px-3 py-1.5 rounded-xl bg-white/90 backdrop-blur-md border border-purple-200 text-xs font-bold text-slate-900 shadow-xs pointer-events-auto flex items-center gap-2">
            <Armchair size={14} className="text-purple-700" />
            <span>
              {selectedSeat
                ? `Selected: Seat #${selectedSeat}`
                : `Pick a seat facing ${mentorName}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => setCameraPreset("overview")}
              className="px-2.5 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-purple-200 text-[11px] font-bold text-purple-800 shadow-xs flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={() => setCameraPreset("front")}
              className="px-2.5 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-purple-200 text-[11px] font-bold text-purple-800 shadow-xs flex items-center gap-1 cursor-pointer"
            >
              <Eye size={12} />
              <span>Mentor View</span>
            </button>
          </div>
        </div>

        {/* Canvas or Preview Fallback */}
        {loadError ? (
          <div className="relative h-72 sm:h-80 w-full">
            <img
              src="/models/classroom-preview.png"
              alt="3D Circular Classroom Preview"
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="relative h-72 sm:h-96 w-full">
            {!modelLoaded && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-purple-50/90 text-purple-800 text-xs font-bold">
                <Loader2 size={20} className="animate-spin" />
                <span>Loading 3D Circular Classroom...</span>
              </div>
            )}
            <div ref={containerRef} className="w-full h-full" />
          </div>
        )}

        {/* Legend Footer */}
        <div className="px-4 py-2.5 bg-white/95 border-t border-purple-100 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-purple-700 inline-block" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-purple-100 border-2 border-purple-700 inline-block" />
              Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-slate-500 inline-block" />
              Occupied
            </span>
          </div>
          <span className="text-[10px] text-slate-500">
            Drag to rotate · Scroll to zoom · Click a seat to reserve
          </span>
        </div>
      </div>

      {/* Quick Seat Map Grid (Easy tap on Android/iOS mobile) */}
      <div className="p-4 rounded-2xl bg-white border border-purple-100 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800">
            Quick Seat Map ({TOTAL_SEATS - occupiedSet.size} / {TOTAL_SEATS} Available)
          </span>
          {selectedSeat && (
            <span className="inline-flex items-center gap-1 font-bold text-purple-700">
              <CheckCircle2 size={13} />
              Seat #{selectedSeat}
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {SEAT_ROWS.map((row) => (
            <div key={row.label} className="flex flex-col sm:flex-row sm:items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500 w-28 shrink-0">
                {row.label}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {row.seats.map((seatNum) => {
                  const isOccupied = occupiedSet.has(seatNum);
                  const isSelected = Number(selectedSeat) === seatNum;
                  return (
                    <button
                      key={seatNum}
                      type="button"
                      disabled={isOccupied}
                      onClick={() => onSelectSeat && onSelectSeat(seatNum)}
                      className={`min-w-[38px] min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                        isOccupied
                          ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed line-through"
                          : isSelected
                          ? "bg-purple-700 text-white border border-purple-700 shadow-xs cursor-pointer"
                          : "bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 cursor-pointer"
                      }`}
                    >
                      #{seatNum}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

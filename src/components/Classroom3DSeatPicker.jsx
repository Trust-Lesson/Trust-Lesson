"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Armchair, RotateCcw, Eye, CheckCircle2, Loader2 } from "lucide-react";

const TOTAL_SEATS = 18;

const SEAT_ROWS = [
  { label: "Row 1", seats: [1, 2, 3, 4] },
  { label: "Row 2", seats: [5, 6, 7, 8, 9, 10] },
  { label: "Row 3", seats: [11, 12, 13, 14, 15, 16, 17, 18] },
];

function createLabelSprite(text, { bg = "#4c1d95", border = "#ddd6fe", color = "#ffffff", scaleX = 1.5, scaleY = 0.44 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 150;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rounded pill
  const r = 34;
  const x = 14;
  const y = 18;
  const w = canvas.width - 28;
  const h = canvas.height - 36;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.font = "700 44px sans-serif";
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.renderOrder = 20;
  return sprite;
}

export default function Classroom3DSeatPicker({
  occupiedSeats = [],
  selectedSeat = null,
  onSelectSeat,
  mentorName = "Mentor",
  fullscreen = false,
}) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const seatMeshesRef = useRef(new Map()); // seatNumber -> { meshes, materials, topPos }
  const seatSpritesRef = useRef(new Map()); // seatNumber -> Sprite
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);

  const [hoveredSeat, setHoveredSeat] = useState(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const occupiedSet = new Set(occupiedSeats.map((n) => Number(n)));

  // Sync seat material colors + "BOOKED" floating sprites whenever selection or occupied seats change
  useEffect(() => {
    const scene = sceneRef.current;
    seatMeshesRef.current.forEach((entry, seatNum) => {
      const isOccupied = occupiedSet.has(seatNum);
      const isSelected = Number(selectedSeat) === seatNum;
      const isHovered = Number(hoveredSeat) === seatNum && !isOccupied;

      entry.materials.forEach((mat) => {
        if (!mat || !mat.color) return;
        if (isOccupied) {
          mat.color.setHex(0x475569);
          if (mat.emissive) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        } else if (isSelected) {
          mat.color.setHex(0xf5f3ff);
          if (mat.emissive) {
            mat.emissive.setHex(0x7c3aed);
            mat.emissiveIntensity = 0.9;
          }
        } else if (isHovered) {
          mat.color.setHex(0xc4b5fd);
          if (mat.emissive) {
            mat.emissive.setHex(0x6d28d9);
            mat.emissiveIntensity = 0.45;
          }
        } else {
          mat.color.setHex(0x6d28d9);
          if (mat.emissive) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
      });

      // Remove existing sprite for this seat
      const prevSprite = seatSpritesRef.current.get(seatNum);
      if (prevSprite && scene) {
        scene.remove(prevSprite);
        prevSprite.material?.map?.dispose();
        prevSprite.material?.dispose();
        seatSpritesRef.current.delete(seatNum);
      }

      // Add floating "BOOKED" badge above selected or occupied seat
      if (scene && entry.topPos && (isSelected || isOccupied)) {
        const sprite = isSelected
          ? createLabelSprite(`SEAT #${seatNum} · BOOKED`, {
              bg: "#6d28d9",
              border: "#ffffff",
              color: "#ffffff",
              scaleX: 1.55,
              scaleY: 0.42,
            })
          : createLabelSprite(`BOOKED #${seatNum}`, {
              bg: "#334155",
              border: "#cbd5e1",
              color: "#f8fafc",
              scaleX: 1.25,
              scaleY: 0.36,
            });
        if (sprite) {
          sprite.position.set(entry.topPos.x, entry.topPos.y + 0.65, entry.topPos.z);
          scene.add(sprite);
          seatSpritesRef.current.set(seatNum, sprite);
        }
      }
    });
  }, [selectedSeat, hoveredSeat, occupiedSeats, modelLoaded]);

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
    let resizeObserver;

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

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e1333);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 6.2, -9.2);
    cameraRef.current = camera;

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 1.0, 2.2);
    controls.minDistance = 4;
    controls.maxDistance = 17;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.update();
    controlsRef.current = controls;

    // Warm amphitheater lighting
    const hemi = new THREE.HemisphereLight(0xfff7ed, 0x3b2314, 1.25);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.75);
    dirLight.position.set(5, 10, -4);
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xe9d5ff, 0.75);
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

        model.updateMatrixWorld(true);
        let mentorWorldPos = null;

        model.traverse((child) => {
          if (!child.isMesh) return;

          if (child.name === "Mentor_Head") {
            const wp = new THREE.Vector3();
            child.getWorldPosition(wp);
            mentorWorldPos = wp;
          }

          const match = child.name.match(/^(?:Seat|SeatBack)_(\d{2})$/);
          if (match) {
            const seatNum = parseInt(match[1], 10);
            const clonedMat = child.material
              ? child.material.clone()
              : new THREE.MeshStandardMaterial({ color: 0x6d28d9 });
            child.material = clonedMat;
            child.userData.seatNumber = seatNum;

            if (!map.has(seatNum)) {
              const wp = new THREE.Vector3();
              child.getWorldPosition(wp);
              map.set(seatNum, { meshes: [], materials: [], topPos: wp });
            }
            map.get(seatNum).meshes.push(child);
            map.get(seatNum).materials.push(clonedMat);
            if (child.name.startsWith("SeatBack_")) {
              const wp = new THREE.Vector3();
              child.getWorldPosition(wp);
              map.get(seatNum).topPos = wp;
            }
          }
        });

        seatMeshesRef.current = map;
        scene.add(model);

        // Add floating 3D Mentor Nameplate above mentor at front podium
        const mentorPos = mentorWorldPos || new THREE.Vector3(0, 1.5, 5.05);
        const mentorLabel = createLabelSprite(`Mentor: ${mentorName}`, {
          bg: "#1e1b4b",
          border: "#a78bfa",
          color: "#ffffff",
          scaleX: 2.3,
          scaleY: 0.52,
        });
        if (mentorLabel) {
          mentorLabel.position.set(mentorPos.x, mentorPos.y + 0.72, mentorPos.z);
          scene.add(mentorLabel);
        }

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
      if (Math.hypot(dx, dy) > 6) return;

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
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);
    }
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
      if (resizeObserver) resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
      seatMeshesRef.current.clear();
      seatSpritesRef.current.clear();
    };
  }, [mentorName]);

  const setCameraPreset = (preset) => {
    if (!cameraRef.current || !controlsRef.current) return;
    if (preset === "front") {
      cameraRef.current.position.set(0, 3.2, 5.2);
      controlsRef.current.target.set(0, 0.8, -1.5);
    } else {
      cameraRef.current.position.set(0, 6.2, -9.2);
      controlsRef.current.target.set(0, 1.0, 2.2);
    }
    controlsRef.current.update();
  };

  return (
    <div className={fullscreen ? "flex-1 flex flex-col min-h-0 gap-3" : "space-y-4"}>
      {/* 3D Interactive Classroom Viewport */}
      <div
        className={`relative overflow-hidden border border-purple-400/30 bg-[#1e1333] ${
          fullscreen ? "flex-1 rounded-2xl min-h-[320px]" : "rounded-2xl"
        }`}
      >
        {/* Top Overlay Controls */}
        <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none flex-wrap">
          <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-purple-400/40 text-xs font-bold text-white shadow-xs pointer-events-auto flex items-center gap-2">
            <Armchair size={14} className="text-purple-300" />
            <span>
              {selectedSeat
                ? `Seat #${selectedSeat} · BOOKED`
                : `Click any chair facing Mentor ${mentorName}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => setCameraPreset("overview")}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-purple-400/40 text-[11px] font-bold text-purple-100 shadow-xs flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={() => setCameraPreset("front")}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-purple-400/40 text-[11px] font-bold text-purple-100 shadow-xs flex items-center gap-1 cursor-pointer"
            >
              <Eye size={12} />
              <span>Mentor View</span>
            </button>
          </div>
        </div>

        {/* Canvas or Preview Fallback */}
        {loadError ? (
          <div className="relative h-full min-h-[300px] w-full">
            <img
              src="/models/classroom-preview.png"
              alt="3D Circular Classroom Preview"
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className={`relative w-full ${fullscreen ? "h-full min-h-[320px]" : "h-80 sm:h-96"}`}>
            {!modelLoaded && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#1e1333] text-purple-200 text-xs font-bold">
                <Loader2 size={20} className="animate-spin" />
                <span>Loading 3D Wooden Amphitheater...</span>
              </div>
            )}
            <div ref={containerRef} className="w-full h-full" />
          </div>
        )}

        {/* Bottom Legend Bar */}
        <div className="px-4 py-2 bg-slate-950/90 border-t border-purple-500/20 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-purple-100">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-purple-700 inline-block" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-purple-100 border-2 border-purple-500 inline-block" />
              Your Seat (Booked)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-slate-600 inline-block" />
              Occupied
            </span>
          </div>
          <span className="text-[10px] text-purple-300/80">
            Drag to rotate · Scroll to zoom · Click chair to book
          </span>
        </div>
      </div>

      {/* Quick Seat Map Grid */}
      <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-purple-500/30 space-y-2 shrink-0">
        <div className="flex items-center justify-between text-xs text-purple-100">
          <span className="font-bold">
            Seats ({TOTAL_SEATS - occupiedSet.size} / {TOTAL_SEATS} Available)
          </span>
          {selectedSeat && (
            <span className="inline-flex items-center gap-1 font-bold text-purple-300">
              <CheckCircle2 size={13} />
              Seat #{selectedSeat} Booked
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {SEAT_ROWS.map((row) => (
            <div key={row.label} className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-semibold text-purple-300/70 w-12 shrink-0">
                {row.label}
              </span>
              <div className="flex flex-wrap gap-1">
                {row.seats.map((seatNum) => {
                  const isOccupied = occupiedSet.has(seatNum);
                  const isSelected = Number(selectedSeat) === seatNum;
                  return (
                    <button
                      key={seatNum}
                      type="button"
                      disabled={isOccupied}
                      onClick={() => onSelectSeat && onSelectSeat(seatNum)}
                      className={`min-w-[34px] min-h-[30px] px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                        isOccupied
                          ? "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed line-through"
                          : isSelected
                          ? "bg-purple-500 text-white border border-white shadow-xs cursor-pointer"
                          : "bg-purple-950/80 hover:bg-purple-800 text-purple-200 border border-purple-500/40 cursor-pointer"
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

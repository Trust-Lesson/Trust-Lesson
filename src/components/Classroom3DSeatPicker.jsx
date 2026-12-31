"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Armchair, RotateCcw, CheckCircle2, Loader2, LayoutGrid, X } from "lucide-react";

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
  const seatMeshesRef = useRef(new Map());
  const seatSpritesRef = useRef(new Map());
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);

  const [hoveredSeat, setHoveredSeat] = useState(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [showSeatMap, setShowSeatMap] = useState(false);

  const occupiedSet = new Set(occupiedSeats.map((n) => Number(n)));

  // Cohesive chair colors matching warm wood & charcoal amphitheater
  useEffect(() => {
    const scene = sceneRef.current;
    seatMeshesRef.current.forEach((entry, seatNum) => {
      const isOccupied = occupiedSet.has(seatNum);
      const isSelected = Number(selectedSeat) === seatNum;
      const isHovered = Number(hoveredSeat) === seatNum && !isOccupied;

      entry.materials.forEach((mat) => {
        if (!mat || !mat.color) return;
        if (isOccupied) {
          mat.color.setHex(0x78716c);
          if (mat.emissive) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        } else if (isSelected) {
          mat.color.setHex(0x7c3aed);
          if (mat.emissive) {
            mat.emissive.setHex(0x6d28d9);
            mat.emissiveIntensity = 0.55;
          }
        } else if (isHovered) {
          mat.color.setHex(0x8b5cf6);
          if (mat.emissive) {
            mat.emissive.setHex(0x7c3aed);
            mat.emissiveIntensity = 0.3;
          }
        } else {
          // Deep charcoal leather matching reference amphitheater
          mat.color.setHex(0x2b2d36);
          if (mat.emissive) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
      });

      const prevSprite = seatSpritesRef.current.get(seatNum);
      if (prevSprite && scene) {
        scene.remove(prevSprite);
        prevSprite.material?.map?.dispose();
        prevSprite.material?.dispose();
        seatSpritesRef.current.delete(seatNum);
      }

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
              bg: "#44403c",
              border: "#d6d3d1",
              color: "#fafaf9",
              scaleX: 1.25,
              scaleY: 0.36,
            });
        if (sprite) {
          sprite.position.set(entry.topPos.x, entry.topPos.y + 0.68, entry.topPos.z);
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
        alpha: false,
        powerPreference: isMobile ? "low-power" : "high-performance",
      });
    } catch {
      setLoadError(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3eee7); // Warm architectural cream matching honey oak walls
    scene.fog = new THREE.Fog(0xf3eee7, 16, 32);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 100);
    // Inside the enclosed wooden amphitheater, below the 4.75 ceiling
    camera.position.set(0, 3.1, 6.2);
    cameraRef.current = camera;

    // Restricted camera angles strictly INSIDE the enclosed room
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.target.set(0, 1.3, -3.6);
    controls.minDistance = 4.0;
    controls.maxDistance = 9.8;
    controls.minPolarAngle = Math.PI / 3.6;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minAzimuthAngle = -Math.PI / 3;
    controls.maxAzimuthAngle = Math.PI / 3;
    controls.update();
    controlsRef.current = controls;

    // Bright warm interior lighting for enclosed ceiling amphitheater
    const ambient = new THREE.AmbientLight(0xfffbeb, 0.95);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xfffdf5, 0x7c5332, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.PointLight(0xfff7ed, 42, 26, 1.4);
    keyLight.position.set(0, 4.2, -3.0);
    scene.add(keyLight);

    const fillLeft = new THREE.PointLight(0xfff3d6, 26, 22, 1.5);
    fillLeft.position.set(-4.5, 4.0, 2.0);
    scene.add(fillLeft);

    const fillRight = new THREE.PointLight(0xfff3d6, 26, 22, 1.5);
    fillRight.position.set(4.5, 4.0, 2.0);
    scene.add(fillRight);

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
              : new THREE.MeshStandardMaterial({ color: 0x2b2d36 });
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

        const mentorPos = mentorWorldPos || new THREE.Vector3(0, 1.5, 5.05);
        const mentorLabel = createLabelSprite(`Mentor: ${mentorName}`, {
          bg: "#292524",
          border: "#a78bfa",
          color: "#ffffff",
          scaleX: 2.35,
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
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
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
    if (preset === "left") {
      cameraRef.current.position.set(-4.2, 3.0, 4.6);
      controlsRef.current.target.set(0.5, 1.3, -3.6);
    } else if (preset === "right") {
      cameraRef.current.position.set(4.2, 3.0, 4.6);
      controlsRef.current.target.set(-0.5, 1.3, -3.6);
    } else {
      cameraRef.current.position.set(0, 3.1, 6.2);
      controlsRef.current.target.set(0, 1.3, -3.6);
    }
    controlsRef.current.update();
  };

  return (
    <div className={fullscreen ? "relative w-full h-full overflow-hidden bg-[#f3eee7]" : "relative w-full h-[520px] rounded-2xl overflow-hidden bg-[#f3eee7]"}>
      {/* Full-Bleed 3D Canvas — Zero outer container */}
      {loadError ? (
        <img
          src="/models/classroom-preview.png"
          alt="3D Circular Classroom Preview"
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 w-full h-full">
          {!modelLoaded && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#f3eee7] text-stone-800 text-xs font-bold">
              <Loader2 size={22} className="animate-spin text-purple-700" />
              <span>Loading 3D Wooden Amphitheater...</span>
            </div>
          )}
          <div ref={containerRef} className="w-full h-full" />
        </div>
      )}

      {/* Floating Bottom HUD (No heavy container bar) */}
      <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Legend + Angle Presets */}
        <div className="flex items-center gap-2 flex-wrap pointer-events-auto">
          <div className="px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-md shadow-sm flex items-center gap-3 text-[11px] font-semibold text-stone-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2b2d36]" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-700" />
              Booked (You)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-stone-500" />
              Occupied
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1 px-1.5 py-1 rounded-full bg-white/90 backdrop-blur-md shadow-sm text-[11px] font-bold text-stone-700">
            <button
              type="button"
              onClick={() => setCameraPreset("left")}
              className="px-2.5 py-1 rounded-full hover:bg-purple-50 hover:text-purple-700 cursor-pointer"
            >
              Left
            </button>
            <button
              type="button"
              onClick={() => setCameraPreset("center")}
              className="px-2.5 py-1 rounded-full hover:bg-purple-50 hover:text-purple-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={11} />
              Center
            </button>
            <button
              type="button"
              onClick={() => setCameraPreset("right")}
              className="px-2.5 py-1 rounded-full hover:bg-purple-50 hover:text-purple-700 cursor-pointer"
            >
              Right
            </button>
          </div>
        </div>

        {/* Toggleable Seat Map Button (Mobile-friendly) */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-md shadow-sm text-[11px] font-bold text-stone-800 inline-flex items-center gap-1.5">
            <Armchair size={13} className="text-purple-700" />
            <span>
              {selectedSeat ? `Seat #${selectedSeat} · BOOKED` : `${TOTAL_SEATS - occupiedSet.size} Open`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowSeatMap((v) => !v)}
            className="px-3.5 py-1.5 rounded-full bg-purple-700 hover:bg-purple-800 text-white text-[11px] font-bold shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            {showSeatMap ? <X size={13} /> : <LayoutGrid size={13} />}
            <span>{showSeatMap ? "Close Map" : "Seat Map"}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Floating Seat Map Drawer */}
      {showSeatMap && (
        <div className="absolute bottom-16 right-4 left-4 sm:left-auto sm:w-96 z-30 p-4 rounded-2xl bg-white/95 backdrop-blur-xl shadow-xl border border-stone-200 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-stone-900">
            <span className="font-bold">Quick Seat Map</span>
            {selectedSeat && (
              <span className="inline-flex items-center gap-1 font-bold text-purple-700">
                <CheckCircle2 size={13} />
                Seat #{selectedSeat}
              </span>
            )}
          </div>
          <div className="space-y-2">
            {SEAT_ROWS.map((row) => (
              <div key={row.label} className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-stone-500 w-11 shrink-0">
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
                        onClick={() => {
                          if (onSelectSeat) onSelectSeat(seatNum);
                          setShowSeatMap(false);
                        }}
                        className={`min-w-[34px] min-h-[30px] px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all ${
                          isOccupied
                            ? "bg-stone-100 text-stone-400 cursor-not-allowed line-through"
                            : isSelected
                            ? "bg-purple-700 text-white cursor-pointer"
                            : "bg-stone-100 hover:bg-purple-100 text-stone-800 hover:text-purple-800 cursor-pointer"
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
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function WebGLBackground() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === "undefined") return;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const isMobile = window.innerWidth < 768;
    let renderer;
    let animationFrameId = 0;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: isMobile ? "low-power" : "high-performance",
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.z = isMobile ? 11 : 9;

    // Monochrome Violet / Indigo Lighting
    const ambientLight = new THREE.AmbientLight(0xede9fe, 0.9);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xa78bfa, 1.8);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x6d28d9, 2.4, 25);
    rimLight.position.set(-5, -3, 4);
    scene.add(rimLight);

    const textureLoader = new THREE.TextureLoader();
    const surfaceTexture = textureLoader.load("/webgl-3d-texture.jpg");
    surfaceTexture.wrapS = THREE.RepeatWrapping;
    surfaceTexture.wrapT = THREE.RepeatWrapping;

    // Primary 3D Sculpted Geometric Core
    const group = new THREE.Group();
    group.position.set(isMobile ? 0 : 2.6, isMobile ? 0.6 : 0.2, 0);

    const coreGeo = new THREE.IcosahedronGeometry(isMobile ? 1.7 : 2.1, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      map: surfaceTexture,
      color: 0x7c3aed,
      roughness: 0.35,
      metalness: 0.45,
      transparent: true,
      opacity: isMobile ? 0.16 : 0.22,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    group.add(coreMesh);

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      wireframe: true,
      transparent: true,
      opacity: isMobile ? 0.18 : 0.26,
    });
    const wireMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(isMobile ? 1.74 : 2.15, 1),
      wireMat
    );
    group.add(wireMesh);

    // Secondary Orbiting 3D Ring
    const torusGeo = new THREE.TorusGeometry(isMobile ? 2.5 : 3.05, 0.03, 12, isMobile ? 48 : 80);
    const torusMat = new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: isMobile ? 0.22 : 0.28,
    });
    const torusMesh = new THREE.Mesh(torusGeo, torusMat);
    torusMesh.rotation.x = Math.PI / 3;
    group.add(torusMesh);

    scene.add(group);

    // Lightweight 3D Particle Field
    const particleCount = isMobile ? 40 : 95;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x7c3aed,
      size: isMobile ? 0.06 : 0.055,
      transparent: true,
      opacity: 0.35,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    let targetX = 0;
    let targetY = 0;
    const handlePointerMove = (e) => {
      if (isMobile) return;
      targetX = (e.clientX / window.innerWidth - 0.5) * 0.7;
      targetY = -(e.clientY / window.innerHeight - 0.5) * 0.5;
    };

    const handleResize = () => {
      if (!renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("resize", handleResize);

    const clock = new THREE.Clock();
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (document.hidden) return;

      const t = clock.getElapsedTime();
      group.rotation.y += 0.0022;
      group.rotation.x += (targetY * 0.35 - group.rotation.x) * 0.04;
      group.position.y = (isMobile ? 0.6 : 0.2) + Math.sin(t * 0.8) * 0.14;
      group.position.x += ((isMobile ? 0 : 2.6) + targetX * 0.45 - group.position.x) * 0.04;

      torusMesh.rotation.z = t * 0.15;
      particles.rotation.y = t * 0.025;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      coreGeo.dispose();
      coreMat.dispose();
      wireMat.dispose();
      torusGeo.dispose();
      torusMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      surfaceTexture.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-gradient-to-br from-slate-50 via-purple-50/40 to-slate-100"
    >
      <div ref={mountRef} className="w-full h-full" />
    </div>
  );
}

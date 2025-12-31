import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export default function EarthViewer3D() {
  const containerRef = useRef(null);
  const zoomIndicatorRef = useRef(null);
  const loaderRef = useRef(null);

  useEffect(() => {
    let scene, camera, renderer, earthGroup, clouds;
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let targetRotation = { x: 0, y: 0 };
    let currentRotation = { x: 0, y: 0 };

    let zoom = 2.8;
    const minZoom = 1.5;
    const maxZoom = 8;
    const zoomSpeed = 0.002;
    const rotationDamping = 0.05;

    let autoRotate = true;
    let autoRotationSpeed = 0.001;

    const container = containerRef.current;
    const zoomIndicator = zoomIndicatorRef.current;
    const loaderEl = loaderRef.current;

    // Scene
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, zoom);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));

    const sunLight = new THREE.DirectionalLight(0xffffff, 2.8);
    sunLight.position.set(5, 3, 5);
    scene.add(sunLight);

    const rimLight = new THREE.PointLight(0x3366ff, 1.8);
    rimLight.position.set(-5, -2, -5);
    scene.add(rimLight);

    scene.add(new THREE.HemisphereLight(0x443388, 0x111122, 0.4));

    earthGroup = new THREE.Group();
    scene.add(earthGroup);

    const textureLoader = new THREE.TextureLoader();
    const gltfLoader = new GLTFLoader();

    gltfLoader.load("/win_earth_with_clouds.glb", (gltf) => {
      const model = gltf.scene;
      const maskTex = textureLoader.load("/Mask_Continents.png");

      model.traverse((child) => {
        if (child.isMesh) {
          child.material.roughnessMap = maskTex;
          child.material.metalness = 0.15;
          child.material.envMapIntensity = 1.8;
          child.material.roughness = 0.8;
        }
      });

      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3()).length();
      earthGroup.scale.setScalar(2.8 / size);
      earthGroup.add(model);

      // Clouds
      const cloudGeo = new THREE.SphereGeometry(1.015, 64, 64);
      const cloudTex = textureLoader.load("/8K_Clouds_Static.png");
      const cloudMat = new THREE.MeshStandardMaterial({
        alphaMap: cloudTex,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      clouds = new THREE.Mesh(cloudGeo, cloudMat);
      earthGroup.add(clouds);

      loaderEl.style.display = "none";
      updateZoomIndicator();
    });

    // Events
    const onMouseDown = (e) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
      autoRotate = false;
    };

    const onMouseMove = (e) => {
      if (!isDragging) return;
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;
      targetRotation.y += deltaX * 0.01;
      targetRotation.x += deltaY * 0.01;
      targetRotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotation.x));
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isDragging = false;
      setTimeout(() => (autoRotate = true), 2000);
    };

    const onWheel = (e) => {
      e.preventDefault();
      zoom += e.deltaY * zoomSpeed;
      zoom = Math.min(Math.max(zoom, minZoom), maxZoom);
      updateZoomIndicator();
    };

    const onResize = () => {
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    container.addEventListener("mousedown", onMouseDown);
    container.addEventListener("mousemove", onMouseMove);
    container.addEventListener("mouseup", onMouseUp);
    container.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", onResize);

    const animate = () => {
      requestAnimationFrame(animate);

      currentRotation.x += (targetRotation.x - currentRotation.x) * rotationDamping;
      currentRotation.y += (targetRotation.y - currentRotation.y) * rotationDamping;

      if (autoRotate && !isDragging) targetRotation.y += autoRotationSpeed;

      if (earthGroup) {
        earthGroup.rotation.x = currentRotation.x;
        earthGroup.rotation.y = currentRotation.y;
        if (clouds) clouds.rotation.y += 0.0006;
      }

      camera.position.z += (zoom - camera.position.z) * 0.1;
      renderer.render(scene, camera);
    };

    animate();

    function updateZoomIndicator() {
      const percent = (((zoom - minZoom) / (maxZoom - minZoom)) * 100).toFixed(0);
      zoomIndicator.textContent = `Zoom: ${percent}%`;
    }

    return () => {
      container.removeEventListener("mousedown", onMouseDown);
      container.removeEventListener("mousemove", onMouseMove);
      container.removeEventListener("mouseup", onMouseUp);
      container.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      container.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{ width: "100vw", height: "100vh", background: "#050505" }}
    >
      <div
        ref={loaderRef}
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#fff",
          background: "#000",
          zIndex: 10,
        }}
      >
        INITIALIZING PLANET...
      </div>

      <div
        ref={zoomIndicatorRef}
        style={{
          position: "absolute",
          bottom: 20,
          right: 20,
          color: "rgba(255,255,255,0.7)",
          fontFamily: "monospace",
          fontSize: 12,
          background: "rgba(0,0,0,0.5)",
          padding: "5px 10px",
          borderRadius: 4,
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

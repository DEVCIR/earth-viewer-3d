import React, { useRef, useState, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, Float } from '@react-three/drei';
import * as THREE from 'three';
import { useGLTF, useTexture } from '@react-three/drei';
import './EarthViewer3D.css';

function EarthModel() {
  const { scene } = useGLTF('/win_earth_with_clouds.glb');
  const maskTexture = useTexture('/Mask_Continents.png');
  
  // Apply materials to the model
  React.useEffect(() => {
    scene.traverse((child) => {
      if (child.isMesh) {
        child.material.roughnessMap = maskTexture;
        child.material.metalness = 0.15;
        child.material.envMapIntensity = 1.8;
        child.material.roughness = 0.8;
      }
    });
  }, [scene, maskTexture]);
  
  return <primitive object={scene} scale={2.8} />;
}

function Clouds() {
  const cloudTexture = useTexture('/8K_Clouds_Static.png');
  const cloudRef = useRef();
  
  useFrame((state) => {
    if (cloudRef.current) {
      cloudRef.current.rotation.y += 0.0006;
    }
  });
  
  return (
    <mesh ref={cloudRef}>
      <sphereGeometry args={[1.015, 64, 64]} />
      <meshStandardMaterial
        alphaMap={cloudTexture}
        transparent
        opacity={0.45}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function EarthViewerR3F() {
  const [zoom, setZoom] = useState(100);
  const controlsRef = useRef();
  
  return (
    <div className="earth-viewer-container">
      <Canvas camera={{ position: [0, 0, 2.8], fov: 40 }}>
        <Suspense fallback={null}>
          <ambientLight intensity={0.3} />
          <directionalLight
            position={[5, 3, 5]}
            intensity={2.8}
            castShadow
          />
          <pointLight position={[-5, -2, -5]} intensity={1.8} color="#3366ff" />
          <hemisphereLight 
            skyColor="#443388" 
            groundColor="#111122" 
            intensity={0.4} 
          />
          
          <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
            <EarthModel />
            <Clouds />
          </Float>
          
          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            enableZoom={true}
            zoomSpeed={0.5}
            minDistance={1.5}
            maxDistance={8}
            autoRotate
            autoRotateSpeed={0.5}
          />
          
          <Environment preset="city" />
        </Suspense>
      </Canvas>
      
      <div className="controls-info">
        <div className="control-item">Drag to rotate</div>
        <div className="control-item">Scroll to zoom</div>
        <div className="control-item">Double-click to reset</div>
      </div>
    </div>
  );
}

export default EarthViewerR3F;
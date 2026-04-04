import React, { Suspense, useEffect, useRef } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import AnimationController from '../utils/AnimationController'

function AvatarScene({ onReady }) {
  const gltf = useGLTF('/models/avatar.glb', true)
  const mixerRef = useRef(null)
  const controllerRef = useRef(null)
  const { scene } = useThree()

  useEffect(() => {
    if (!gltf) return
    const mixer = new THREE.AnimationMixer(gltf.scene)
    mixerRef.current = mixer
    // map clip.name -> clip
    const clipsMap = {}
    for (const c of gltf.animations || []) clipsMap[c.name.toUpperCase()] = c

    const controller = new AnimationController(mixer, clipsMap)
    controller.preload()
    controllerRef.current = controller
    if (onReady) onReady(controller)

    scene.add(gltf.scene)
    gltf.scene.traverse((o) => { if (o.isMesh) o.castShadow = true })

    return () => {
      controller.dispose()
      scene.remove(gltf.scene)
    }
  }, [gltf, onReady, scene])

  useFrame((state, delta) => {
    if (mixerRef.current) mixerRef.current.update(delta)
  })

  return null
}

export default function AvatarPanel({ onReady }) {
  return (
    <div className="avatar-panel" aria-hidden="false">
      <Canvas camera={{ position: [0, 1.6, 3], fov: 45 }} shadows>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 10, 5]} intensity={0.8} />
        <Suspense fallback={null}>
          <AvatarScene onReady={onReady} />
        </Suspense>
        <OrbitControls enablePan={false} />
      </Canvas>
    </div>
  )
}

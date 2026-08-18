import React, { Suspense, useEffect, useRef, Component } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import AnimationController from '../utils/AnimationController'

class AvatarErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || null
    }
    return this.props.children
  }
}

function FallbackAvatar() {
  return (
    <group>
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#00b4ff" />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <capsuleGeometry args={[0.25, 0.8, 8, 16]} />
        <meshStandardMaterial color="#00b4ff" />
      </mesh>
      <mesh position={[-0.4, 0.9, 0]} rotation={[0, 0, 0.5]}>
        <capsuleGeometry args={[0.08, 0.5, 8, 8]} />
        <meshStandardMaterial color="#00b4ff" />
      </mesh>
      <mesh position={[0.4, 0.9, 0]} rotation={[0, 0, -0.5]}>
        <capsuleGeometry args={[0.08, 0.5, 8, 8]} />
        <meshStandardMaterial color="#00b4ff" />
      </mesh>
      <mesh position={[-0.15, 0, 0]}>
        <capsuleGeometry args={[0.1, 0.6, 8, 8]} />
        <meshStandardMaterial color="#00b4ff" />
      </mesh>
      <mesh position={[0.15, 0, 0]}>
        <capsuleGeometry args={[0.1, 0.6, 8, 8]} />
        <meshStandardMaterial color="#00b4ff" />
      </mesh>
    </group>
  )
}

function AvatarScene({ onReady }) {
  const gltf = useGLTF('/models/avatar.glb', true)
  const mixerRef = useRef(null)
  const { scene } = useThree()

  useEffect(() => {
    if (!gltf) return
    const mixer = new THREE.AnimationMixer(gltf.scene)
    mixerRef.current = mixer
    const clipsMap = {}
    for (const c of gltf.animations || []) clipsMap[c.name.toUpperCase()] = c

    const controller = new AnimationController(mixer, clipsMap)
    controller.preload()
    if (onReady) onReady(controller)

    scene.add(gltf.scene)
    gltf.scene.traverse((o) => { if (o.isMesh) o.castShadow = true })

    return () => {
      controller.dispose()
      scene.remove(gltf.scene)
    }
  }, [gltf, onReady, scene])

  useFrame((_, delta) => {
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
        <Suspense fallback={<FallbackAvatar />}>
          <AvatarErrorBoundary fallback={<FallbackAvatar />}>
            <AvatarScene onReady={onReady} />
          </AvatarErrorBoundary>
        </Suspense>
        <OrbitControls enablePan={false} />
      </Canvas>
    </div>
  )
}

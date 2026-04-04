import * as THREE from 'https://unpkg.com/three@0.155.0/build/three.module.js'
import { GLTFLoader } from 'https://unpkg.com/three@0.155.0/examples/jsm/loaders/GLTFLoader.js'
import AnimationController from './animationController.js'
import { glossify } from './glossifier.js'
import { startMockStream, stopMockStream } from './mockStream.js'

const container = document.getElementById('canvasContainer')
const caption = document.getElementById('caption')
const input = document.getElementById('announce')
const playBtn = document.getElementById('playBtn')
const fallbackBtn = document.getElementById('fallbackBtn')

let renderer, scene, camera, clock, mixer, controller

init()

function init(){
  renderer = new THREE.WebGLRenderer({ antialias:true })
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(container.clientWidth, container.clientHeight)
  renderer.outputEncoding = THREE.sRGBEncoding
  container.appendChild(renderer.domElement)

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(45, container.clientWidth/container.clientHeight, 0.1, 100)
  camera.position.set(0,1.6,3)

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6)
  scene.add(hemi)
  const dir = new THREE.DirectionalLight(0xffffff, 0.8)
  dir.position.set(5,10,7)
  scene.add(dir)

  const grid = new THREE.GridHelper(10,10); grid.material.opacity=0.15; grid.material.transparent=true; scene.add(grid)

  clock = new THREE.Clock()

  loadModel()
  window.addEventListener('resize', onResize)
  playBtn.addEventListener('click', ()=> playAnnouncement(input.value))
  fallbackBtn.addEventListener('click', ()=> playTemplate())
  animate()
}

function loadModel(){
  const loader = new GLTFLoader()
  // Update path if you store model elsewhere
  loader.load('/models/avatar.glb', (gltf)=>{
    const model = gltf.scene
    model.traverse((o)=>{ if(o.isMesh) o.castShadow=true })
    scene.add(model)
    mixer = new THREE.AnimationMixer(model)
    // build clips map
    const clipsMap = {}
    for(const c of gltf.animations||[]) clipsMap[c.name.toUpperCase()] = c
    controller = new AnimationController(mixer, clipsMap)
    controller.preload()
    // expose for debugging
    window.ISLController = controller
    caption.textContent = 'Avatar loaded. Enter announcement and press Play.'
  }, (xhr)=>{}, (err)=>{
    console.warn('GLTF load error, falling back to procedural avatar', err)
    caption.textContent = 'Model not found — using procedural fallback avatar.'
    createProceduralAvatar()
  })
}

function createProceduralAvatar(){
  // Simple block avatar with arms we can animate
  const root = new THREE.Group(); root.name = 'AvatarRoot'
  // Torso
  const mat = new THREE.MeshStandardMaterial({ color: 0x8888aa })
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6,0.9,0.35), mat); torso.position.y = 1; torso.name='Torso'
  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18,16,16), new THREE.MeshStandardMaterial({ color:0xffdbac })); head.position.set(0,1.55,0); head.name='Head'
  // Left arm
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18,0.6,0.16), mat); leftArm.position.set(-0.45,1.15,0); leftArm.name='LEFT_ARM'
  // Right arm
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18,0.6,0.16), mat); rightArm.position.set(0.45,1.15,0); rightArm.name='RIGHT_ARM'

  root.add(torso, head, leftArm, rightArm)
  scene.add(root)

  // Create mixer
  mixer = new THREE.AnimationMixer(root)

  // Helper: create rotation keyframe track for an object
  function rotTrack(objName, times, values){
    const trackName = `${objName}.rotation`
    return new THREE.VectorKeyframeTrack(trackName, times, values)
  }

  // Create simple clips for TRAIN, ARRIVE, PLATFORM and DIGIT_0..9
  const clipsMap = {}
  // TRAIN: both arms raise and lower
  clipsMap['TRAIN'] = new THREE.AnimationClip('TRAIN', 1.2, [
    rotTrack('LEFT_ARM', [0,0.6,1.2], [0, -0.5, 0, 0, 0, 0, 0, -0.5, 0]),
    rotTrack('RIGHT_ARM', [0,0.6,1.2], [0, 0.5, 0, 0, 0, 0, 0, 0.5, 0])
  ])
  // ARRIVE: hands move forward slightly
  clipsMap['ARRIVE'] = new THREE.AnimationClip('ARRIVE', 0.9, [
    rotTrack('LEFT_ARM', [0,0.45,0.9], [0, -0.2, 0, 0, -0.05, 0, 0, -0.2, 0]),
    rotTrack('RIGHT_ARM', [0,0.45,0.9], [0, 0.2, 0, 0, 0.05, 0, 0, 0.2, 0])
  ])
  // PLATFORM: point right arm down/up
  clipsMap['PLATFORM'] = new THREE.AnimationClip('PLATFORM', 0.8, [
    rotTrack('RIGHT_ARM', [0,0.4,0.8], [0, 0.5, 0, 0, 0.25, 0, 0, 0.5, 0])
  ])
  // Digits: quick tap of right arm with varying rotation magnitude
  for(let d=0; d<=9; d++){
    const name = `DIGIT_${d}`
    const mag = 0.15 + (d%3)*0.06
    clipsMap[name] = new THREE.AnimationClip(name, 0.5, [ rotTrack('RIGHT_ARM', [0,0.25,0.5], [0, mag, 0, 0, 0, 0, 0, mag, 0]) ])
  }

  controller = new AnimationController(mixer, clipsMap)
  controller.preload()
  window.ISLController = controller
  caption.textContent = 'Procedural avatar ready.'
}

function playAnnouncement(text){
  caption.textContent = text
  if(!controller){ caption.textContent = 'Avatar not ready.'; return }
  const gloss = glossify(text)
  controller.enqueueText(gloss, { isGloss: true })
}

function playTemplate(){
  // example template sequence; update to match your clip names
  const seq = ['TRAIN','DIGIT_1','DIGIT_2','DIGIT_3','ARRIVE','PLATFORM','DIGIT_5']
  caption.textContent = seq.join(' ')
  if(controller) controller.playTemplate(seq)
}

// Expose auto-stream controls
const streamBtn = document.createElement('button')
streamBtn.textContent = 'Start Stream'
streamBtn.style.marginLeft = '8px'
playBtn.parentElement.appendChild(streamBtn)
let streamRunning = false
let streamId = null
streamBtn.addEventListener('click', ()=>{
  if(!streamRunning){
    streamId = startMockStream((text)=> playAnnouncement(text))
    streamBtn.textContent = 'Stop Stream'
    streamRunning = true
  } else {
    stopMockStream(streamId)
    streamBtn.textContent = 'Start Stream'
    streamRunning = false
  }
})

function animate(){
  requestAnimationFrame(animate)
  const delta = clock.getDelta()
  if(mixer) mixer.update(delta)
  renderer.render(scene, camera)
}

function onResize(){
  const w = container.clientWidth, h = container.clientHeight
  camera.aspect = w/h; camera.updateProjectionMatrix()
  renderer.setSize(w,h)
}

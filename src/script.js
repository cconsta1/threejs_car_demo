import * as THREE from 'three'
import * as CANNON from 'cannon-es'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import Car from './Car.js'
import ChaseCamera from './ChaseCamera.js'
import Environment from './Environment.js'
import Floor from './Floor.js'
import Sound from './Sound.js'
import StartScreen from './StartScreen.js'
import TouchControls from './TouchControls.js'

/**
 * Base
 */

// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

// Start screen
const startScreen = new StartScreen(() => {
    car.start()
    sound.start()
})

/**
 * Sizes
 */

const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

window.addEventListener('resize', () => {
    // Update sizes
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight

    // Update camera
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()

    // Update renderer
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Camera
 */

const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 1000)
camera.position.set(0, 3, 8)
scene.add(camera)

const chaseCamera = new ChaseCamera(camera)

/**
 * Renderer
 */

const createRenderer = () => {
    try {
        return new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: true
        })
    }
    catch (error) {
        startScreen.fail('This browser can’t show 3D graphics')
        throw error
    }
}

const renderer = createRenderer()
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.6
renderer.shadowMap.enabled = true

// The default PCFShadowMap covers the floor with a wrong shadow on iPhones and iPads
renderer.shadowMap.type = THREE.VSMShadowMap

const anisotropy = renderer.capabilities.getMaxAnisotropy()

/**
 * Physics
 */

const world = new CANNON.World()
world.gravity.set(0, -9.82, 0)

// More solver iterations so the left and right wheels are solved evenly
world.solver.iterations = 20

/**
 * Loaders
 */

const loadingProgress = {
    files: 0,
    model: null
}

const updateLoader = () => {
    // The car is most of the download (when its size is known), the floor textures are the rest
    const progress = loadingProgress.model === null
        ? loadingProgress.files
        : loadingProgress.model * 0.85 + loadingProgress.files * 0.15
    startScreen.setProgress(progress)
}

const loadingManager = new THREE.LoadingManager(
    // Loaded
    () => startScreen.ready(),

    // Progress
    (url, itemsLoaded, itemsTotal) => {
        loadingProgress.files = itemsLoaded / itemsTotal
        updateLoader()
    }
)

const textureLoader = new THREE.TextureLoader(loadingManager)

const dracoLoader = new DRACOLoader()
dracoLoader.preload()

const gltfLoader = new GLTFLoader(loadingManager)
gltfLoader.setDRACOLoader(dracoLoader)

/**
 * World
 */

const environment = new Environment(scene, renderer)
new Floor(scene, world, textureLoader, anisotropy)
const car = new Car(scene, world)
const sound = new Sound(car)

// "Vintage Racing Car" by Mateusz Woliński (https://skfb.ly/o8wJy)
gltfLoader.load(
    'models/vintage_racing_car/vintage_racing_car.glb',
    (gltf) => {
        car.setModel(gltf.scene, anisotropy)
        chaseCamera.follow(car.chassisMesh)
    },
    (event) => {
        if (event.lengthComputable) {
            loadingProgress.model = event.loaded / event.total
            updateLoader()
        }
    },
    () => startScreen.fail('The car didn’t load. Tap to try again')
)

new TouchControls(car)

/**
 * Buttons
 */

document.getElementById('reset').addEventListener('click', (event) => {
    car.reset()

    // Give the focus back to the page so the keys keep driving the car
    event.currentTarget.blur()
})

const muteButton = document.getElementById('mute')

const toggleSound = () => {
    sound.setMuted(!sound.muted)
    muteButton.setAttribute('aria-pressed', sound.muted)
}

muteButton.addEventListener('click', () => {
    toggleSound()
    muteButton.blur()
})

window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'm' && !event.repeat) {
        toggleSound()
    }
})

/**
 * Animate
 */

const timer = new THREE.Timer()
timer.connect(document)

const tick = (timestamp) => {
    timer.update(timestamp)
    const deltaTime = Math.min(timer.getDelta(), 0.1)
    const elapsedTime = timer.getElapsed()

    // Physics
    world.fixedStep()

    // Drive the car and sync the light and the camera with it
    car.update(deltaTime)
    sound.update(deltaTime)
    environment.update(car.chassisBody.position, elapsedTime)
    chaseCamera.update(deltaTime)

    // Render
    renderer.render(scene, camera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

window.requestAnimationFrame(tick)

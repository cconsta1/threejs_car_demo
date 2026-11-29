import * as THREE from 'three'
import { Sky } from 'three/addons/objects/Sky.js'

/**
 * Environment
 *
 * A late afternoon sky with drifting clouds, an environment map baked from
 * that sky and a stone colored ground (so the car reflects both), a sun light
 * coming from the sun in the sky and fog that blends the floor into the horizon
 */

export default class Environment {
    constructor(scene, renderer) {
        this.scene = scene
        this.renderer = renderer

        this.options = {
            elevation: 28,
            azimuth: 50,
            groundColor: '#6b655d',
            fogColor: '#c4cdd6'
        }

        this.setSky()
        this.setEnvironmentMap()
        this.setSunLight()
        this.setFog()
    }

    setSky() {
        this.sky = new Sky()
        this.sky.scale.setScalar(45000)

        const uniforms = this.sky.material.uniforms
        uniforms.turbidity.value = 8
        uniforms.rayleigh.value = 1.6
        uniforms.mieCoefficient.value = 0.005
        uniforms.mieDirectionalG.value = 0.8
        uniforms.cloudCoverage.value = 0.35
        uniforms.cloudDensity.value = 0.5
        uniforms.cloudScale.value = 0.00015

        const phi = THREE.MathUtils.degToRad(90 - this.options.elevation)
        const theta = THREE.MathUtils.degToRad(this.options.azimuth)

        this.sunDirection = new THREE.Vector3().setFromSphericalCoords(1, phi, theta)
        uniforms.sunPosition.value.copy(this.sunDirection)
    }

    setEnvironmentMap() {
        const pmremGenerator = new THREE.PMREMGenerator(this.renderer)
        const environmentScene = new THREE.Scene()

        const ground = new THREE.Mesh(
            new THREE.CircleGeometry(80, 32),
            new THREE.MeshBasicMaterial({ color: this.options.groundColor })
        )
        ground.rotation.x = -Math.PI * 0.5
        ground.position.y = -1

        environmentScene.add(this.sky, ground)
        this.scene.environment = pmremGenerator.fromScene(environmentScene).texture
        this.scene.environmentIntensity = 0.45
        this.scene.add(this.sky)

        ground.geometry.dispose()
        ground.material.dispose()
        pmremGenerator.dispose()
    }

    setSunLight() {
        this.sunOffset = this.sunDirection.clone().multiplyScalar(20)

        this.sunLight = new THREE.DirectionalLight('#ffe2c4', 6)
        this.sunLight.position.copy(this.sunOffset)
        this.sunLight.castShadow = true
        this.sunLight.shadow.mapSize.set(2048, 2048)
        this.sunLight.shadow.camera.near = 1
        this.sunLight.shadow.camera.far = 40
        this.sunLight.shadow.camera.left = -6
        this.sunLight.shadow.camera.right = 6
        this.sunLight.shadow.camera.top = 6
        this.sunLight.shadow.camera.bottom = -6
        this.sunLight.shadow.normalBias = 0.03
        this.sunLight.shadow.radius = 3
        this.scene.add(this.sunLight, this.sunLight.target)
    }

    setFog() {
        this.scene.fog = new THREE.Fog(this.options.fogColor, 30, 95)
    }

    update(target, elapsedTime) {
        this.sunLight.target.position.copy(target)
        this.sunLight.position.copy(target).add(this.sunOffset)

        this.sky.material.uniforms.time.value = elapsedTime
    }
}

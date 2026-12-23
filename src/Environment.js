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
            elevation: 24,
            azimuth: 50,
            groundColor: '#6b655d',
            // The sky at the horizon, away from the sun and towards it
            fogColor: '#d4dde1',
            fogSunColor: '#fefefd'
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
        uniforms.cloudCoverage.value = 0.42
        uniforms.cloudDensity.value = 1.4
        uniforms.cloudScale.value = 0.00045
        uniforms.cloudElevation.value = 0.6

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
        this.sunLight.shadow.mapSize.set(1024, 1024)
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
        this.fogColor = new THREE.Color(this.options.fogColor)
        this.fogSunColor = new THREE.Color(this.options.fogSunColor)
        this.viewDirection = new THREE.Vector3()
        this.sunHeading = this.sunDirection.clone().setY(0).normalize()

        this.scene.fog = new THREE.Fog(this.options.fogColor, 30, 160)
    }

    update(target, elapsedTime, camera) {
        this.sunLight.target.position.copy(target)
        this.sunLight.position.copy(target).add(this.sunOffset)

        this.sky.material.uniforms.time.value = elapsedTime

        // The horizon is brighter towards the sun, the fog follows so the floor melts into it
        camera.getWorldDirection(this.viewDirection).setY(0).normalize()
        const towardsSun = (this.viewDirection.dot(this.sunHeading) + 1) * 0.5
        this.scene.fog.color.lerpColors(this.fogColor, this.fogSunColor, towardsSun ** 1.5)
    }
}

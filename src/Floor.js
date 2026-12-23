import * as THREE from 'three'
import * as CANNON from 'cannon-es'

/**
 * Floor (texture from https://3dtextures.me/)
 *
 * The visual floor and the physics ground share the same size,
 * and both have their top surface at y = 0
 */

export default class Floor {
    constructor(scene, world, textureLoader, anisotropy = 1) {
        this.scene = scene
        this.world = world
        this.textureLoader = textureLoader
        this.anisotropy = anisotropy

        // The fog hides the end long before the car gets there
        this.size = 1200
        this.tileSize = 6

        this.setTextures()
        this.setMesh()
        this.setBody()
    }

    setTextures() {
        const path = 'textures/Stone_Floor_006_SD/Stone_Floor_006_'

        this.textures = {
            color: this.textureLoader.load(`${path}basecolor.webp`),
            ambientOcclusion: this.textureLoader.load(`${path}ambientOcclusion.webp`),
            normal: this.textureLoader.load(`${path}normal.webp`)
        }

        this.textures.color.colorSpace = THREE.SRGBColorSpace

        const repeat = this.size / this.tileSize

        for (const texture of Object.values(this.textures)) {
            texture.wrapS = THREE.RepeatWrapping
            texture.wrapT = THREE.RepeatWrapping
            texture.repeat.set(repeat, repeat)
            texture.anisotropy = this.anisotropy
        }
    }

    setMesh() {
        this.mesh = new THREE.Mesh(
            new THREE.PlaneGeometry(this.size, this.size),
            new THREE.MeshStandardMaterial({
                color: new THREE.Color(1.3, 1.17, 1.06),
                metalness: 0,
                roughness: 0.95,
                map: this.textures.color,
                aoMap: this.textures.ambientOcclusion,
                normalMap: this.textures.normal,
                normalScale: new THREE.Vector2(0.8, 0.8),
                envMapIntensity: 0.4
            })
        )
        this.addVariation()
        this.mesh.rotation.x = -Math.PI * 0.5
        this.mesh.receiveShadow = true
        this.scene.add(this.mesh)
    }

    // Large lighter and darker areas, so the repeating texture doesn't show
    addVariation() {
        this.mesh.material.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
                #include <map_fragment>
                float broad = texture2D(map, vMapUv * 0.031, 3.0).g + texture2D(map, vMapUv.yx * 0.113, 3.0).g;
                diffuseColor.rgb *= clamp(0.45 + broad * 12.0, 0.7, 1.35);
            `)
        }
    }

    setBody() {
        const halfSize = this.size * 0.5

        this.body = new CANNON.Body({
            type: CANNON.Body.STATIC,
            material: this.world.defaultMaterial,
            shape: new CANNON.Box(new CANNON.Vec3(halfSize, 0.5, halfSize))
        })
        this.body.position.y = -0.5
        this.world.addBody(this.body)
    }
}

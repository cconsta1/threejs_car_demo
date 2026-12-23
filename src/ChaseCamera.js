import * as THREE from 'three'

/**
 * Chase camera
 *
 * A pivot is attached behind the car and the camera eases towards it
 */

export default class ChaseCamera {
    constructor(camera) {
        this.camera = camera

        this.pivot = new THREE.Object3D()
        this.pivot.position.set(0, -6, 2)

        this.view = new THREE.Vector3()
        this.target = null
    }

    follow(target) {
        this.target = target
        this.target.add(this.pivot)
    }

    update(deltaTime) {
        if (!this.target) {
            return
        }

        this.pivot.getWorldPosition(this.view)

        // Never under the floor, and don't drop from the sky together with the car
        this.view.y = THREE.MathUtils.clamp(this.view.y, 1, 3)

        // Loose enough that the car turns before the camera does and pulls away with speed
        this.camera.position.lerp(this.view, 1 - Math.exp(-7 * deltaTime))
        this.camera.lookAt(this.target.position)
    }
}

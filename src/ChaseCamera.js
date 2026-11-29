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

        if (this.view.y < 1) {
            this.view.y = 1
        }

        // Same feel as a 0.3 lerp per frame at 60fps, whatever the frame rate
        this.camera.position.lerp(this.view, 1 - Math.exp(-21 * deltaTime))
        this.camera.lookAt(this.target.position)
    }
}

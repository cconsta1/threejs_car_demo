import * as THREE from 'three'
import * as CANNON from 'cannon-es'

/**
 * Car
 *
 * Note: the wheel positions come from the 3D model itself and the engine
 * part offsets were found by opening the model inside https://threejs.org/editor/
 */

export default class Car {
    constructor(scene, world) {
        this.scene = scene
        this.world = world

        this.options = {
            spawn: new CANNON.Vec3(0, 3, 0),
            maxForce: 10,
            maxSpeed: 15,
            maxSteerVal: Math.PI / 6,
            maxSideAcceleration: 6,
            wheelBase: 2.4,
            steerSpeed: 10,
            steeringWheelRatio: 1,
            wheelFriction: 0.8
        }

        this.steering = 0

        // From the touch controls, -1 (right) to 1 (left)
        this.touchSteer = 0

        // For the sound
        this.speed = 0
        this.throttle = 0

        // The car waits for the start button
        this.started = false

        this.setPhysics()
        this.setControls()
    }

    setPhysics() {
        // The physics box sits above the body origin, which lowers the
        // center of mass so the car doesn't roll over as easily
        this.chassisOffset = new CANNON.Vec3(0, 0.3, 0)

        this.chassisBody = new CANNON.Body({
            mass: 4,
            position: this.options.spawn.clone()
        })
        this.chassisBody.addShape(
            new CANNON.Box(new CANNON.Vec3(1.38 * 0.5, 1.348 * 0.5, 3.376 * 0.5)),
            this.chassisOffset
        )

        this.vehicle = new CANNON.RigidVehicle({
            chassisBody: this.chassisBody
        })

        // Grip between the tires and the floor
        this.wheelMaterial = new CANNON.Material('wheel')
        this.world.addContactMaterial(new CANNON.ContactMaterial(
            this.wheelMaterial,
            this.world.defaultMaterial,
            { friction: this.options.wheelFriction, restitution: 0 }
        ))

        // Spheres are perfectly round. Cylinders have flat sides in cannon-es, which
        // shake the front wheels and pull the car to one side
        const rearWheelShape = new CANNON.Sphere(0.44)
        const frontWheelShape = new CANNON.Sphere(0.395)
        const down = new CANNON.Vec3(0, -1, 0)

        // Order matters: 0 and 1 are driven, 2 and 3 steer
        // The positions are the model's wheel positions averaged left/right (they differ
        // by up to 5cm in the model) so the car turns the same amount both ways
        // tireOffset moves the physics tire to the middle of the visible tire at the back,
        // at the front both sides must match or the car pulls to one side
        this.wheels = [
            { mesh: 'rear_right_wheel_rear_wheel_0', shape: rearWheelShape, tireOffset: 0.119, position: new CANNON.Vec3(0.6515, -0.517, 1.0285), axis: new CANNON.Vec3(-1, 0, 0) },
            { mesh: 'rear_left_wheel_rear_wheel_0', shape: rearWheelShape, tireOffset: -0.119, position: new CANNON.Vec3(-0.6515, -0.517, 1.0285), axis: new CANNON.Vec3(1, 0, 0) },
            { mesh: 'front_left_wheel_front_wheel_0', shape: frontWheelShape, tireOffset: 0, position: new CANNON.Vec3(-0.7245, -0.5595, -1.371), axis: new CANNON.Vec3(-1, 0, 0) },
            { mesh: 'front_right_wheel_front_wheel_0', shape: frontWheelShape, tireOffset: 0, position: new CANNON.Vec3(0.7245, -0.5595, -1.371), axis: new CANNON.Vec3(1, 0, 0) }
        ]

        for (const wheel of this.wheels) {
            wheel.position.vadd(this.chassisOffset, wheel.position)

            wheel.body = new CANNON.Body({ mass: 1, material: this.wheelMaterial })
            wheel.body.addShape(wheel.shape, new CANNON.Vec3(wheel.tireOffset, 0, 0))
            wheel.body.angularDamping = 0.4

            this.vehicle.addWheel({
                body: wheel.body,
                position: wheel.position,
                axis: wheel.axis,
                direction: down
            })
        }

        this.vehicle.addToWorld(this.world)

        // Reused to measure the front wheel angle every frame
        this.wheelAxle = new CANNON.Vec3(1, 0, 0)
        this.worldAxle = new CANNON.Vec3()
        this.localAxle = new CANNON.Vec3()
    }

    setModel(model, anisotropy = 1) {
        model.traverse((child) => {
            if (child.isMesh) {
                child.material.side = THREE.DoubleSide
                child.castShadow = true
                child.receiveShadow = true

                for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) {
                    if (child.material[key]) {
                        child.material[key].anisotropy = anisotropy
                    }
                }
            }
        })

        this.chassisMesh = model.getObjectByName('Body_blue_0')

        // The steering wheel was split from the body, it turns around its column
        this.steeringWheel = this.chassisMesh.getObjectByName('steering_wheel')
        this.steeringWheelAxis = new THREE.Vector3(-0.011, -0.828, 0.561).normalize()

        // The engine parts are separate meshes, glue them to the chassis
        const engineParts = [
            { name: 'engine_engine001_0', position: [0.014, 0.952, -0.215] },
            { name: 'engine_part_engine001_0', position: [0.014 - 0.166, 0.952 + 0.360, -0.215 + 0.048] },
            { name: 'engine_part002_engine001_0', position: [0.014 + 0.009, 0.952 + 0.435, -0.215 + 0.131] },
            { name: 'engine_part001_engine001_0', position: [0.014 + 0.009, 0.952 + 0.353, -0.215 - 0.093] }
        ]

        for (const part of engineParts) {
            const mesh = model.getObjectByName(part.name)
            mesh.position.set(...part.position)
            this.chassisMesh.add(mesh)
        }

        this.scene.add(this.chassisMesh)

        for (const wheel of this.wheels) {
            wheel.mesh = model.getObjectByName(wheel.mesh)
            this.scene.add(wheel.mesh)
        }

        this.update(0)
    }

    setControls() {
        this.keys = {
            forward: false,
            backward: false,
            left: false,
            right: false
        }

        const heldKeys = new Set()
        const keyMap = {
            w: 'forward',
            ArrowUp: 'forward',
            s: 'backward',
            ArrowDown: 'backward',
            a: 'left',
            ArrowLeft: 'left',
            d: 'right',
            ArrowRight: 'right'
        }

        const getKey = (event) => {
            return event.key.length === 1 ? event.key.toLowerCase() : event.key
        }

        window.addEventListener('keydown', (event) => {
            const key = getKey(event)

            if (keyMap[key]) {
                heldKeys.add(key)
                this.keys[keyMap[key]] = true
            }

            if (key === 'r' && this.started) {
                this.reset()
            }
        })

        window.addEventListener('keyup', (event) => {
            const key = getKey(event)

            if (!heldKeys.delete(key)) {
                return
            }

            // The other key for this direction may still be down
            const direction = keyMap[key]
            if (![...heldKeys].some((other) => keyMap[other] === direction)) {
                this.keys[direction] = false
            }
        })

        // The keyup event never arrives when the window loses the focus
        window.addEventListener('blur', () => {
            heldKeys.clear()
            for (const key of Object.keys(this.keys)) {
                this.keys[key] = false
            }

            this.touchSteer = 0
        })
    }

    start() {
        this.started = true
    }

    reset() {
        this.chassisBody.position.copy(this.options.spawn)
        this.chassisBody.quaternion.set(0, 0, 0, 1)
        this.chassisBody.velocity.setZero()
        this.chassisBody.angularVelocity.setZero()

        for (const wheel of this.wheels) {
            this.chassisBody.pointToWorldFrame(wheel.position, wheel.body.position)
            wheel.body.quaternion.set(0, 0, 0, 1)
            wheel.body.velocity.setZero()
            wheel.body.angularVelocity.setZero()
        }

        this.steering = 0
    }

    update(deltaTime) {
        const { maxForce, maxSpeed, maxSteerVal, maxSideAcceleration, wheelBase, steerSpeed, steeringWheelRatio } = this.options

        // Fell off the floor
        if (this.chassisBody.position.y < -10) {
            this.reset()
        }

        const speed = this.chassisBody.velocity.length()
        const forwardSpeed = -this.chassisBody.vectorToLocalFrame(this.chassisBody.velocity).z

        // Drive, easing off the throttle near the top speed
        let force = 0

        if (this.started && this.keys.forward) {
            force = maxForce * THREE.MathUtils.clamp((maxSpeed - speed) * 0.5, 0, 1)
        }
        else if (this.started && this.keys.backward) {
            // Brake first, then reverse
            force = forwardSpeed > 0.5 ? -maxForce : -maxForce * 0.5
        }

        this.speed = speed
        this.throttle = Math.abs(force) / maxForce * Number(forwardSpeed < 0.5 || force > 0)

        this.vehicle.setWheelForce(force, 0)
        this.vehicle.setWheelForce(-force, 1)

        // Steer smoothly, and less at high speed: the angle is limited so the
        // sideways acceleration (speed² / turn radius) can't roll the car over
        const steerLimit = Math.min(maxSteerVal, Math.atan(maxSideAcceleration * wheelBase / Math.max(speed * speed, 0.01)))
        const steerInput = THREE.MathUtils.clamp(Number(this.keys.left) - Number(this.keys.right) + this.touchSteer, -1, 1)
        const steerTarget = this.started ? steerInput * steerLimit : 0

        this.steering += (steerTarget - this.steering) * Math.min(1, steerSpeed * deltaTime)
        this.vehicle.setSteeringValue(this.steering, 2)
        this.vehicle.setSteeringValue(this.steering, 3)

        if (!this.chassisMesh) {
            return
        }

        // Sync the meshes with the physics
        this.chassisMesh.position.copy(this.chassisBody.pointToWorldFrame(this.chassisOffset))
        this.chassisMesh.quaternion.copy(this.chassisBody.quaternion)
        this.chassisMesh.rotateX(-Math.PI / 2)

        // The steering wheel follows the angle the front wheels really have
        // (the physics wheels lag a little behind the input while turning)
        const frontWheelAngle = (this.getWheelAngle(this.wheels[2]) + this.getWheelAngle(this.wheels[3])) * 0.5
        this.steeringWheel.quaternion.setFromAxisAngle(this.steeringWheelAxis, frontWheelAngle * steeringWheelRatio)

        for (const wheel of this.wheels) {
            wheel.mesh.position.copy(wheel.body.position)
            wheel.mesh.quaternion.copy(wheel.body.quaternion)
        }
    }

    getWheelAngle(wheel) {
        // Angle of the wheel axle seen from the chassis
        wheel.body.vectorToWorldFrame(this.wheelAxle, this.worldAxle)
        this.chassisBody.vectorToLocalFrame(this.worldAxle, this.localAxle)

        return Math.atan(-this.localAxle.z / this.localAxle.x)
    }
}

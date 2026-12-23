/**
 * Touch controls
 *
 * Left thumb: drag sideways anywhere on the left half to steer, a little or
 * a lot. Right thumb: two pedals
 */

export default class TouchControls {
    constructor(car) {
        this.car = car

        // Pixels from the center to full lock
        this.reach = 60

        this.setSteering()
        this.setPedals()

        // A long press would open the menu of the browser
        document.getElementById('touch-controls').addEventListener('contextmenu', (event) => event.preventDefault())
    }

    setSteering() {
        const element = document.getElementById('steer')
        const knob = document.getElementById('knob')
        let pointer = null
        let center = 0

        const steer = (offset) => {
            const amount = Math.max(-1, Math.min(1, offset / this.reach))

            // Gentle around the center, positive is left like in the car
            this.car.touchSteer = -Math.sign(amount) * Math.abs(amount) ** 1.4
            knob.style.transform = `translateX(${amount * this.reach}px)`
        }

        element.addEventListener('pointerdown', (event) => {
            if (pointer !== null) {
                return
            }

            // The center is wherever the thumb lands
            pointer = event.pointerId
            center = event.clientX
            element.setPointerCapture(pointer)
        })

        element.addEventListener('pointermove', (event) => {
            if (event.pointerId === pointer) {
                steer(event.clientX - center)
            }
        })

        for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            element.addEventListener(name, (event) => {
                if (event.pointerId === pointer) {
                    pointer = null
                    steer(0)
                }
            })
        }
    }

    setPedals() {
        const element = document.getElementById('pedals')
        const [brake, gas] = element.querySelectorAll('[data-key]')
        let pointer = null

        const press = (pedal) => {
            for (const button of [brake, gas]) {
                this.car.keys[button.dataset.key] = button === pedal
                button.classList.toggle('pressed', button === pedal)
            }
        }

        // The thumb can slide between the pedals, or a bit off them, without letting go
        const update = (event) => {
            press(event.clientX < gas.getBoundingClientRect().left ? brake : gas)
        }

        element.addEventListener('pointerdown', (event) => {
            pointer = event.pointerId
            element.setPointerCapture(pointer)
            update(event)
        })

        element.addEventListener('pointermove', (event) => {
            if (event.pointerId === pointer) {
                update(event)
            }
        })

        for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            element.addEventListener(name, (event) => {
                if (event.pointerId === pointer) {
                    pointer = null
                    press(null)
                }
            })
        }
    }
}

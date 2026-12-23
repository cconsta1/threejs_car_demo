/**
 * Start screen
 *
 * There is no screen, only one line of text over the scene: the loading
 * progress, then how to drive. The car drops from the sky once it is loaded
 */

export default class StartScreen {
    constructor(onStart) {
        this.onStart = onStart

        this.button = document.getElementById('start')
        this.isTouch = window.matchMedia('(pointer: coarse)').matches
        this.state = 'loading'

        // On phones a tap anywhere is also what allows the sound to play
        this.button.addEventListener('click', () => {
            if (this.state === 'failed') {
                window.location.reload()
            }

            this.start()
        })

        window.addEventListener('keydown', (event) => {
            if (/^(Enter| |Arrow.*|[wasd])$/i.test(event.key)) {
                this.start()
            }
        })
    }

    setProgress(progress) {
        if (this.state === 'loading') {
            this.button.textContent = `Loading ${Math.round(progress * 100)}%`
        }
    }

    // The floor is there, show the scene while the car still loads
    showScene() {
        document.body.classList.add('scene')
    }

    ready() {
        if (this.state !== 'loading') {
            return
        }

        this.state = 'ready'
        this.button.textContent = this.isTouch ? 'Tap to drive' : 'WASD or arrows to drive, R to reset, M for sound'
        this.button.disabled = false
    }

    start() {
        if (this.state !== 'ready') {
            return
        }

        this.state = 'started'
        document.body.classList.add('started')

        // Give the focus back to the page so the keys drive the car
        this.button.disabled = true
        this.button.blur()
        this.onStart()
    }

    fail(message) {
        this.state = 'failed'
        this.button.textContent = message
        this.button.disabled = false
    }
}

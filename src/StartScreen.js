/**
 * Start screen
 *
 * The title and one line of text: the loading progress, then the invitation
 * to drive. The whole screen is the button, and the driving keys work too
 */

export default class StartScreen {
    constructor(onStart) {
        this.onStart = onStart

        this.element = document.getElementById('start-screen')
        this.button = document.getElementById('start')
        this.state = 'loading'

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

    ready() {
        if (this.state !== 'loading') {
            return
        }

        const isTouch = window.matchMedia('(pointer: coarse)').matches

        this.state = 'ready'
        this.button.textContent = isTouch ? 'Tap to drive' : 'Press an arrow key to drive'
        this.button.disabled = false
        this.element.classList.add('ready')
    }

    start() {
        if (this.state !== 'ready') {
            return
        }

        this.state = 'started'
        document.body.classList.add('started')

        // Give the focus back to the page so the keys drive the car
        this.button.blur()
        this.onStart()
    }

    fail(message) {
        this.state = 'failed'
        this.button.textContent = message
        this.button.disabled = false
    }
}

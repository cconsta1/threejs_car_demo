/**
 * Sound
 *
 * Everything is generated in the browser, there are no audio files to
 * download. The engine is a loop of 4 cylinders firing one after the other,
 * played faster as the revs climb. The tires are filtered noise
 */

export default class Sound {
    constructor(car) {
        this.car = car

        this.options = {
            volume: 0.5,
            loopRpm: 1200,
            idleRpm: 620,
            maxRpm: 2900,
            // Top speed of each gear in m/s
            gears: [4.5, 9, 16]
        }

        this.muted = false
        this.gear = 0
        this.rpm = this.options.idleRpm
    }

    // Browsers only allow sound after a tap or a key press
    start() {
        // Play on iPhones even when the ring switch is on silent
        if (navigator.audioSession) {
            navigator.audioSession.type = 'playback'
        }

        this.context = new AudioContext()

        this.master = this.context.createGain()
        this.master.gain.value = 0
        this.master.connect(this.context.destination)

        this.setEngine()
        this.setTires()
        this.setMuted(this.muted)

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.context.suspend()
            }
            else {
                this.context.resume()
            }
        })

        // A phone call can stop the sound, the next tap brings it back
        window.addEventListener('pointerup', () => {
            if (this.context.state !== 'running') {
                this.context.resume()
            }
        })
    }

    setEngine() {
        this.engine = this.context.createBufferSource()
        this.engine.buffer = this.createEngineBuffer()
        this.engine.loop = true

        // Soft clipping gives the growl
        const growl = this.context.createWaveShaper()
        growl.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.2))

        // The exhaust pipe booms, the throttle opens the sound up
        const pipe = this.context.createBiquadFilter()
        pipe.type = 'peaking'
        pipe.frequency.value = 130
        pipe.Q.value = 1.2
        pipe.gain.value = 4

        this.engineFilter = this.context.createBiquadFilter()
        this.engineFilter.type = 'lowpass'
        this.engineFilter.frequency.value = 500

        this.engineGain = this.context.createGain()
        this.engineGain.gain.value = 0.4

        this.engine.connect(growl).connect(pipe).connect(this.engineFilter).connect(this.engineGain).connect(this.master)
        this.engine.start()
    }

    createEngineBuffer() {
        const rate = this.context.sampleRate
        const firings = 64
        const spacing = rate * 60 / (this.options.loopRpm * 2)
        const buffer = this.context.createBuffer(1, Math.round(firings * spacing), rate)
        const data = buffer.getChannelData(0)

        // An old engine: every cylinder is a bit different and a bit off beat
        const strength = [1, 0.78, 0.92, 0.7]
        const delay = [0, 0.05, -0.03, 0.06]

        for (let i = 0; i < firings; i++) {
            const start = Math.round((i + delay[i % 4] + (Math.random() - 0.5) * 0.04) * spacing)
            const level = strength[i % 4] * (0.88 + Math.random() * 0.24)

            for (let j = 0; j < rate * 0.09; j++) {
                const t = j / rate
                const attack = Math.min(1, t / 0.0015)
                const thump = Math.sin(2 * Math.PI * 82 * t) * Math.exp(-t * 38) * 0.6
                // Phone speakers can't play the thump, they need the bark and the rasp
                const bark = Math.sin(2 * Math.PI * 235 * t) * Math.exp(-t * 55) * 0.8
                const rasp = Math.sin(2 * Math.PI * 510 * t) * Math.exp(-t * 75) * 0.6
                const hiss = (Math.random() * 2 - 1) * Math.exp(-t * 90) * 0.5

                // Wrap around the end so the loop has no seam
                data[(start + j + data.length) % data.length] += attack * level * (thump + bark + rasp + hiss) * 0.45
            }
        }

        return buffer
    }

    setTires() {
        const buffer = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate)
        const data = buffer.getChannelData(0)

        for (let i = 0; i < data.length; i++) {
            data[i] = Math.random() * 2 - 1
        }

        const noise = this.context.createBufferSource()
        noise.buffer = buffer
        noise.loop = true

        this.tireFilter = this.context.createBiquadFilter()
        this.tireFilter.type = 'bandpass'
        this.tireFilter.frequency.value = 150
        this.tireFilter.Q.value = 0.7

        this.tireGain = this.context.createGain()
        this.tireGain.gain.value = 0

        noise.connect(this.tireFilter).connect(this.tireGain).connect(this.master)
        noise.start()
    }

    setMuted(muted) {
        this.muted = muted

        if (this.context) {
            this.master.gain.setTargetAtTime(muted ? 0 : this.options.volume, this.context.currentTime, 0.08)
        }
    }

    update(deltaTime) {
        if (!this.context) {
            return
        }

        const { gears, idleRpm, maxRpm, loopRpm } = this.options
        const { speed, throttle } = this.car
        const now = this.context.currentTime

        // Change gear, a bit later on the way down so it doesn't hesitate between two
        if (this.gear < gears.length - 1 && speed > gears[this.gear]) {
            this.gear++
        }
        else if (this.gear > 0 && speed < gears[this.gear - 1] - 1) {
            this.gear--
        }

        const target = Math.max(idleRpm + throttle * 250, maxRpm * speed / gears[this.gear])
        this.rpm += (Math.min(target, maxRpm) - this.rpm) * Math.min(1, 7 * deltaTime)
        const revs = (this.rpm - idleRpm) / (maxRpm - idleRpm)

        this.engine.playbackRate.setTargetAtTime(this.rpm / loopRpm, now, 0.03)
        this.engineFilter.frequency.setTargetAtTime(900 + revs * 1500 + throttle * 1300, now, 0.06)
        this.engineGain.gain.setTargetAtTime(0.4 + revs * 0.15 + throttle * 0.25, now, 0.06)

        this.tireFilter.frequency.setTargetAtTime(120 + speed * 22, now, 0.1)
        this.tireGain.gain.setTargetAtTime(Math.min(1, speed / 15) * 0.35, now, 0.1)
    }
}

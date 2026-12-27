import assert from 'node:assert/strict'
import Car from '../src/Car.js'

globalThis.window = new EventTarget()
const car = Object.create(Car.prototype)
car.setControls()

const send = (type, key, repeat = false) => {
    window.dispatchEvent(Object.assign(new Event(type), { key, repeat }))
}

for (const [direction, letter, arrow] of [
    ['forward', 'w', 'ArrowUp'],
    ['backward', 's', 'ArrowDown'],
    ['left', 'a', 'ArrowLeft'],
    ['right', 'd', 'ArrowRight']
]) {
    for (const [first, second] of [[letter, arrow], [arrow, letter]]) {
        send('keydown', first)
        send('keydown', second)
        send('keydown', second, true)
        send('keyup', first)
        assert.equal(car.keys[direction], true, `${second} is still held`)
        send('keyup', second)
        assert.equal(car.keys[direction], false)
    }
}

send('keydown', 'W')
send('blur')
send('keydown', 'ArrowUp')
send('keyup', 'ArrowUp')
assert.equal(car.keys.forward, false)

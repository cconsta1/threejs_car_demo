# Three.js Car Demo

A vintage racing car from Sketchfab, driven with real physics in the browser.
Built with [three.js](https://threejs.org/) and [cannon-es](https://pmndrs.github.io/cannon-es/docs/index.html).

**Live demo: [cconsta1.github.io/threejs_car_demo](https://cconsta1.github.io/threejs_car_demo/)**

![The vintage racing car on the stone floor](.github/screenshot.jpg)

## Controls

| Action | Keys | Phones and tablets |
|--------|------|--------------------|
| Accelerate | W or ↑ | Gas pedal |
| Brake and reverse | S or ↓ | Brake pedal |
| Steer | A / D or ← / → | Drag the left thumb sideways |
| Reset the car | R or the button in the top left | Button in the top left |
| Sound on or off | M or the button in the top left | Button in the top left |

## How it works

- The physics car is a cannon-es `RigidVehicle`: a box for the chassis and four round
  wheels attached with hinges. The rear wheels drive and the front wheels steer.
- The center of mass sits low and the steering angle shrinks as you go faster
  (it keeps the sideways acceleration under a limit), so the car corners without rolling over.
- The car is a GLTF model. Every frame its meshes copy the position and rotation of the
  physics bodies. The wheel positions come from the model and the engine part offsets were
  measured by opening it in the [three.js editor](https://threejs.org/editor/).
- The steering wheel was separated from the body mesh so it turns with the front wheels.
- The engine and tire sounds are generated with the Web Audio API, there are no audio files.
- A chase camera eases towards a point attached behind the car, loosely enough to see it turn.
- The sky is the three.js `Sky` shader with drifting clouds. It is baked, together with a
  stone colored ground, into an environment map so the car reflects its surroundings.

## Project structure

```
src/
├── index.html
├── style.css
├── script.js        # Scene, renderer, loaders and the animation loop
├── StartScreen.js   # The line of text: loading progress, how to drive and loading errors
├── Sound.js         # Engine and tire sounds, generated in the browser
├── TouchControls.js # Steering and pedals for phones and tablets
├── Car.js           # Physics vehicle, GLTF model, keyboard controls and reset
├── ChaseCamera.js   # Camera that follows the car
├── Environment.js   # Sky, environment map and the sun light with shadows
└── Floor.js         # Stone floor mesh and its matching physics ground
static/
├── models/          # The car (.glb, Draco geometry + WebP textures)
├── textures/        # Floor textures (WebP)
└── fonts/           # League Gothic
```

## Setup

Download [Node.js](https://nodejs.org/en/download/) (version 20.19 or newer).
Run the following commands:

```bash
# Install dependencies (only the first time)
npm install

# Run the local server at localhost:5173
npm run dev

# Build for production in the dist/ directory
npm run build
```

## Credits

- "[Vintage Racing Car](https://skfb.ly/o8wJy)" by Mateusz Woliński, licensed under
  [Creative Commons Attribution 4.0](http://creativecommons.org/licenses/by/4.0/).
  The model was compressed for the web (Draco geometry, WebP textures), its steering wheel
  was separated into its own mesh and its engine parts are repositioned in code.
  The geometry and textures are otherwise unchanged.
- Stone floor texture by João Paulo from [3dtextures.me](https://3dtextures.me/).
- [League Gothic](https://fonts.google.com/specimen/League+Gothic) typeface by The League of Moveable Type, licensed under the
  [SIL Open Font License](https://openfontlicense.org/).
- The project setup follows [Bruno Simon's](https://github.com/brunosimon)
  [Three.js Journey](https://threejs-journey.com/) course.

## Support the project

If you enjoy this demo and would like to support future projects:

https://www.paypal.com/paypalme/doctorNoo

## License

The code is released under the [MIT license](LICENSE). The car model keeps its own CC BY 4.0 license.

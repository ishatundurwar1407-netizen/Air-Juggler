# Air Juggler 🎈

A browser game you play with your hand. Your webcam tracks your index finger, so you need no keyboard or mouse to hit the balls.

## How to play
- Move your index finger in front of the camera
- 🔵 Blue ball: points
- ⭐ Yellow ball: bonus points
- 💣 Red ball: bomb, you lose a life
- Hit balls in a row to build a combo

Three difficulty levels: Easy, Medium and Hard.

## Tech stack
HTML, CSS, JavaScript, Canvas, TensorFlow.js, MediaPipe Hands, Web Audio API

## Run locally
```bash
git clone https://github.com/ishatundurwar1407-netizen/Air-Juggler.git
cd Air-Juggler
python -m http.server 8000
```
Open http://localhost:8000 and allow camera access. An internet connection is needed to load the hand-tracking libraries.

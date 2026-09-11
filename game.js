// ============================================================
// AIR JUGGLER
// Gesture Controlled Game
// TensorFlow.js + MediaPipe Hands
// ============================================================


// ============================================================
// HTML ELEMENTS
// ============================================================

// ---------- Menu Screens ----------

const mainMenu =
    document.getElementById("mainMenu");

const difficultyScreen =
    document.getElementById("difficultyScreen");

const instructionsScreen =
    document.getElementById("instructionsScreen");

const gameScreen =
    document.getElementById("gameScreen");


// ---------- Menu Buttons ----------

const playBtn =
    document.getElementById("playBtn");

const howToBtn =
    document.getElementById("howToBtn");

const backBtn =
    document.getElementById("backBtn");

const instructionsBackBtn =
    document.getElementById(
        "instructionsBackBtn"
    );


// ---------- Difficulty Buttons ----------

const easyBtn =
    document.getElementById("easyBtn");

const mediumBtn =
    document.getElementById("mediumBtn");

const hardBtn =
    document.getElementById("hardBtn");


// ---------- Game Buttons ----------

const restartBtn =
    document.getElementById("restartBtn");

const menuBtn =
    document.getElementById("menuBtn");

const pauseBtn =
    document.getElementById("pauseBtn");

const resumeBtn =
    document.getElementById("resumeBtn");

const pauseMenuBtn =
    document.getElementById("pauseMenuBtn");


// ---------- Screens ----------

const gameOverScreen =
    document.getElementById(
        "gameOverScreen"
    );

const pauseScreen =
    document.getElementById(
        "pauseScreen"
    );


// ============================================================
// GAME ELEMENTS
// ============================================================

const video =
    document.getElementById("webcam");

const canvas =
    document.getElementById("gameCanvas");

const ctx =
    canvas.getContext("2d");


const statusText =
    document.getElementById("status");


// ============================================================
// SCORE ELEMENTS
// ============================================================

const scoreDisplay =
    document.getElementById("score");

const comboDisplay =
    document.getElementById("combo");

const livesDisplay =
    document.getElementById("lives");

const highScoreDisplay =
    document.getElementById("highScore");

const menuHighScore =
    document.getElementById("menuHighScore");

const finalScore =
    document.getElementById("finalScore");

const finalHighScore =
    document.getElementById(
        "finalHighScore"
    );


// ============================================================
// GAME VARIABLES
// ============================================================

let score = 0;

let lives = 5;

let combo = 0;

let screenShake = 0;
let screenShakeIntensity = 0;


// Current difficulty

let difficulty = "medium";


// Game state

let gameRunning = false;

let gamePaused = false;


// AI state

let detector = null;

let aiRunning = false;


// Hand position

let handX = null;

let handY = null;


// Smooth hand position

let smoothHandX = null;

let smoothHandY = null;


// Balls

let balls = [];
let particles = [];


// Animation timing

let lastTime = 0;

let lastBallTime = 0;

let audioContext = null;

function initAudio() {
    if (!audioContext) {
        audioContext = new (
            window.AudioContext ||
            window.webkitAudioContext
        )();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

function playSound(type) {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    const now = audioContext.currentTime;

    if (type === "hit") {
        oscillator.frequency.setValueAtTime(500, now);
        oscillator.frequency.exponentialRampToValueAtTime(
            800,
            now + 0.08
        );

        gainNode.gain.setValueAtTime(0.12, now);
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            now + 0.12
        );

        oscillator.start(now);
        oscillator.stop(now + 0.12);
    }

    else if (type === "bonus") {
        oscillator.frequency.setValueAtTime(700, now);
        oscillator.frequency.exponentialRampToValueAtTime(
            1200,
            now + 0.15
        );

        gainNode.gain.setValueAtTime(0.15, now);
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            now + 0.2
        );

        oscillator.start(now);
        oscillator.stop(now + 0.2);
    }

    else if (type === "bomb") {
        oscillator.type = "sawtooth";

        oscillator.frequency.setValueAtTime(150, now);
        oscillator.frequency.exponentialRampToValueAtTime(
            50,
            now + 0.25
        );

        gainNode.gain.setValueAtTime(0.18, now);
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            now + 0.3
        );

        oscillator.start(now);
        oscillator.stop(now + 0.3);
    }
}


// ============================================================
// HIGH SCORE
// ============================================================

let highScore =
    Number(
        localStorage.getItem(
            "airJugglerHighScore"
        )
    ) || 0;


highScoreDisplay.textContent =
    highScore;


menuHighScore.textContent =
    highScore;


// ============================================================
// DIFFICULTY SETTINGS
// ============================================================

const difficultySettings = {

    easy: {

        lives: 5,

        spawn: 1400,

        speed: 100

    },


    medium: {

        lives: 5,

        spawn: 1050,

        speed: 150

    },


    hard: {

        lives: 3,

        spawn: 750,

        speed: 210

    }

};


// ============================================================
// CANVAS RESIZE
// ============================================================

function resizeCanvas() {

    const width =
        canvas.clientWidth;

    const height =
        canvas.clientHeight;


    if (
        width > 0 &&
        height > 0
    ) {

        canvas.width =
            width;

        canvas.height =
            height;
    }
}


window.addEventListener(
    "resize",
    resizeCanvas
);


// ============================================================
// SHOW MAIN MENU
// ============================================================

function showMainMenu() {

    // Stop game

    gameRunning = false;

    gamePaused = false;


    // Reset AI state

    aiRunning = false;


    // Hide everything

    difficultyScreen.classList.add(
        "hidden"
    );

    instructionsScreen.classList.add(
        "hidden"
    );

    gameScreen.classList.add(
        "hidden"
    );

    gameOverScreen.classList.add(
        "hidden"
    );

    pauseScreen.classList.add(
        "hidden"
    );


    // Show main menu

    mainMenu.classList.remove(
        "hidden"
    );


    // Update high score

    menuHighScore.textContent =
        highScore;
}


// ============================================================
// SHOW DIFFICULTY SCREEN
// ============================================================

function showDifficulty() {

    mainMenu.classList.add(
        "hidden"
    );

    instructionsScreen.classList.add(
        "hidden"
    );

    difficultyScreen.classList.remove(
        "hidden"
    );
}


// ============================================================
// SHOW INSTRUCTIONS
// ============================================================

function showInstructions() {

    mainMenu.classList.add(
        "hidden"
    );

    instructionsScreen.classList.remove(
        "hidden"
    );
}


// ============================================================
// CAMERA
// ============================================================

async function startCamera() {

    try {

        statusText.textContent =
            "Starting camera... 📷";


        // Check browser support

        if (
            !navigator.mediaDevices ||
            !navigator.mediaDevices
                .getUserMedia
        ) {

            throw new Error(
                "Camera API is not supported"
            );
        }


        // If camera already exists

        if (
            video.srcObject
        ) {

            if (
                video.paused
            ) {

                await video.play();

            }


            statusText.textContent =
                "Camera connected 📷";


            return true;
        }


        // Request camera

        const stream =
            await navigator.mediaDevices
                .getUserMedia({

                    video: {

                        width: {
                            ideal: 640
                        },

                        height: {
                            ideal: 480
                        },

                        facingMode:
                            "user"

                    },

                    audio: false

                });


        // Connect camera

        video.srcObject =
            stream;


        // Wait for camera metadata

        await new Promise(
            (resolve) => {

                if (
                    video.readyState >= 2
                ) {

                    resolve();

                } else {

                    video.onloadedmetadata =
                        () => {

                            resolve();

                        };

                }

            }
        );


        // Play camera

        await video.play();


        console.log(
            "Camera:",
            video.videoWidth,
            "x",
            video.videoHeight
        );


        statusText.textContent =
            "Camera connected 📷";


        return true;

    }

    catch (error) {

        console.error(
            "Camera error:",
            error
        );


        statusText.textContent =
            "Camera permission required ❌";


        alert(
            "Please allow camera access in Chrome and try again."
        );


        return false;
    }
}


// ============================================================
// LOAD HAND DETECTOR
// ============================================================

async function loadHandDetector() {

    try {

        statusText.textContent =
            "Loading AI hand tracking... 🤖";


        const model =
            handPoseDetection
                .SupportedModels
                .MediaPipeHands;


        const detectorConfig = {

            runtime: "mediapipe",

            modelType: "lite",

            maxHands: 1,

            solutionPath:
                "https://cdn.jsdelivr.net/npm/@mediapipe/hands"

        };


        detector =
            await handPoseDetection
                .createDetector(
                    model,
                    detectorConfig
                );


        statusText.textContent =
            "AI ready ✋ Move your hand!";


        console.log(
            "Hand detector loaded"
        );

    }

    catch (error) {

        console.error(
            "Detector error:",
            error
        );


        statusText.textContent =
            "AI hand tracking failed ❌";


        throw error;
    }
}


// ============================================================
// DETECT HAND
// ============================================================

async function detectHand() {

    if (
        !detector ||
        !gameRunning
    ) {

        return;
    }


    if (
        video.readyState < 2
    ) {

        return;
    }


    try {

        const hands =
            await detector
                .estimateHands(
                    video
                );


        // Hand detected

        if (
            hands.length > 0
        ) {

            const hand =
                hands[0];


            // Index finger tip
            // Keypoint 8

            const finger =
                hand.keypoints[8];


            const videoWidth =
                video.videoWidth;

            const videoHeight =
                video.videoHeight;


            if (
                videoWidth === 0 ||
                videoHeight === 0
            ) {

                return;
            }


            // Convert camera coordinates
            // to canvas coordinates

            let newX =
                (
                    finger.x /
                    videoWidth
                ) *
                canvas.width;


            let newY =
                (
                    finger.y /
                    videoHeight
                ) *
                canvas.height;


            // Mirror X because
            // webcam is mirrored

            newX =
                canvas.width -
                newX;


            // Smooth movement

            if (
                smoothHandX === null
            ) {

                smoothHandX =
                    newX;

                smoothHandY =
                    newY;

            }

            else {

                smoothHandX =
                    smoothHandX * 0.75 +
                    newX * 0.25;


                smoothHandY =
                    smoothHandY * 0.75 +
                    newY * 0.25;
            }


            handX =
                smoothHandX;

            handY =
                smoothHandY;

        }

        else {

            handX = null;

            handY = null;

        }

    }

    catch (error) {

        console.error(
            "Hand detection error:",
            error
        );
    }
}


// ============================================================
// HAND TRACKING LOOP
// ============================================================

async function handTrackingLoop() {

    if (
        !gameRunning
    ) {

        aiRunning = false;

        return;
    }


    await detectHand();


    requestAnimationFrame(
        handTrackingLoop
    );
}


// ============================================================
// DRAW HAND CURSOR
// ============================================================

function drawHandCursor() {

    if (
        handX === null ||
        handY === null
    ) {

        return;
    }


    // Outer glow

    ctx.beginPath();

    ctx.arc(
        handX,
        handY,
        35,
        0,
        Math.PI * 2
    );

    ctx.fillStyle =
        "rgba(34, 197, 94, 0.15)";

    ctx.fill();


    // Ring

    ctx.beginPath();

    ctx.arc(
        handX,
        handY,
        27,
        0,
        Math.PI * 2
    );

    ctx.strokeStyle =
        "#22c55e";

    ctx.lineWidth =
        3;

    ctx.stroke();


    // Center

    ctx.beginPath();

    ctx.arc(
        handX,
        handY,
        7,
        0,
        Math.PI * 2
    );

    ctx.fillStyle =
        "#22c55e";

    ctx.fill();
}


// ============================================================
// CREATE BALL
// ============================================================

function createBall() {

    const random =
        Math.random();


    let type;


    // 75% normal

    if (
        random < 0.75
    ) {

        type =
            "normal";

    }

    // 15% bonus

    else if (
        random < 0.90
    ) {

        type =
            "bonus";

    }

    // 10% bomb

    else {

        type =
            "bomb";
    }


    const ball = {

        x:
            40 +
            Math.random() *
            (
                canvas.width - 80
            ),

        y:
            -40,

        radius:
            25,

        speed:
            getBallSpeed(),

        type:
            type
    };


    balls.push(
        ball
    );
}


// ============================================================
// GET BALL SPEED
// ============================================================

function getBallSpeed() {

    const settings =
        difficultySettings[
            difficulty
        ];


    const level =
        Math.floor(
            score / 100
        );


    return (
        settings.speed +
        level * 15 +
        Math.random() * 60
    );
}


// ============================================================
// DRAW BALL
// ============================================================

function drawBall(ball) {

    // Glow

    ctx.beginPath();

    ctx.arc(
        ball.x,
        ball.y,
        ball.radius + 8,
        0,
        Math.PI * 2
    );


    if (
        ball.type === "normal"
    ) {

        ctx.fillStyle =
            "rgba(56,189,248,0.15)";

    }

    else if (
        ball.type === "bonus"
    ) {

        ctx.fillStyle =
            "rgba(250,204,21,0.18)";

    }

    else {

        ctx.fillStyle =
            "rgba(239,68,68,0.18)";
    }


    ctx.fill();


    // Main ball

    ctx.beginPath();

    ctx.arc(
        ball.x,
        ball.y,
        ball.radius,
        0,
        Math.PI * 2
    );


    if (
        ball.type === "normal"
    ) {

        ctx.fillStyle =
            "#38bdf8";

    }

    else if (
        ball.type === "bonus"
    ) {

        ctx.fillStyle =
            "#facc15";

    }

    else {

        ctx.fillStyle =
            "#ef4444";
    }


    ctx.fill();


    // Highlight

    ctx.beginPath();

    ctx.arc(
        ball.x - 8,
        ball.y - 8,
        6,
        0,
        Math.PI * 2
    );

    ctx.fillStyle =
        "white";

    ctx.fill();


    // Symbol

    ctx.fillStyle =
        "white";

    ctx.font =
        "bold 18px Arial";

    ctx.textAlign =
        "center";

    ctx.textBaseline =
        "middle";


    if (
        ball.type === "bonus"
    ) {

        ctx.fillText(
            "★",
            ball.x,
            ball.y
        );

    }

    else if (
        ball.type === "bomb"
    ) {

        ctx.fillText(
            "!",
            ball.x,
            ball.y
        );
    }
}


// ============================================================
// COLLISION DETECTION
// ============================================================

function checkCollision(ball) {

    if (
        handX === null ||
        handY === null
    ) {

        return false;
    }


    const dx =
        ball.x - handX;

    const dy =
        ball.y - handY;


    const distance =
        Math.sqrt(
            dx * dx +
            dy * dy
        );


    return (
        distance <
        ball.radius + 30
    );
}


// ============================================================
// HANDLE BALL HIT
// ============================================================

function handleHit(ball) {

    // ---------- NORMAL BALL ----------

    if (
        ball.type === "normal"
    ) {
        createParticles(ball.x, ball.y, "#38bdf8", 18);
        playSound("hit"); 

        combo++;


        const points =
            10 +
            combo * 2;


        score +=
            points;


        showHitText(
            ball.x,
            ball.y,
            "+" + points
        );
    }


    // ---------- BONUS BALL ----------

    else if (
        ball.type === "bonus"
    ) {
        createParticles(ball.x, ball.y, "#facc15", 26);
        playSound("bonus");
        triggerScreenShake(4);

        combo++;


        const points =
            25 +
            combo * 3;


        score +=
            points;


        showHitText(
            ball.x,
            ball.y,
            "+" + points + " ⭐"
        );
    }


    // ---------- BOMB ----------

    else if (
        ball.type === "bomb"
    ) {
        createParticles(ball.x, ball.y, "#ef4444", 32);
        playSound("bomb");
        triggerScreenShake(12);

        lives--;

        combo = 0;


        showHitText(
            ball.x,
            ball.y,
            "BOOM! 💣"
        );
    }


    // Update UI

    updateUI();


    // Combo message

    if (
        combo >= 5 &&
        combo % 5 === 0
    ) {

        showComboMessage(
            combo +
            " COMBO! 🔥"
        );
    }


    // Check high score

    if (
        score > highScore
    ) {

        highScore =
            score;


        localStorage.setItem(
            "airJugglerHighScore",
            highScore
        );
    }


    highScoreDisplay.textContent =
        highScore;


    // Game over

    if (
        lives <= 0
    ) {

        endGame();
    }
}


// ============================================================
// UPDATE UI
// ============================================================

function updateUI() {

    scoreDisplay.textContent =
        score;

    comboDisplay.textContent =
        combo;

    livesDisplay.textContent =
        lives;

    highScoreDisplay.textContent =
        highScore;
}


// ============================================================
// UPDATE BALLS
// ============================================================

function updateBalls(deltaTime) {

    for (
        let i = balls.length - 1;
        i >= 0;
        i--
    ) {

        const ball =
            balls[i];


        // Move ball

        ball.y +=
            ball.speed *
            deltaTime;


        // Collision

        if (
            checkCollision(ball)
        ) {

            handleHit(ball);


            balls.splice(
                i,
                1
            );


            continue;
        }


        // Ball reaches bottom

        if (
            ball.y >
            canvas.height + 50
        ) {

            balls.splice(
                i,
                1
            );


            // Missing normal or
            // bonus ball costs life

            if (
                ball.type !== "bomb"
            ) {

                lives--;

                combo = 0;


                updateUI();
            }


            if (
                lives <= 0
            ) {

                endGame();

                return;
            }
        }
    }
}


// ============================================================
// HIT TEXT
// ============================================================

function showHitText(
    x,
    y,
    text
) {

    const element =
        document.createElement(
            "div"
        );


    element.className =
        "hit-text";


    element.textContent =
        text;


    element.style.left =
        x + "px";


    element.style.top =
        y + "px";


    document
        .querySelector(
            ".game-area"
        )
        .appendChild(
            element
        );


    setTimeout(
        () => {

            element.remove();

        },
        800
    );
}


// ============================================================
// COMBO MESSAGE
// ============================================================

function showComboMessage(
    text
) {

    const element =
        document.createElement(
            "div"
        );


    element.className =
        "combo-message";


    element.textContent =
        text;


    document
        .querySelector(
            ".game-area"
        )
        .appendChild(
            element
        );


    setTimeout(
        () => {

            element.remove();

        },
        800
    );
}

function createParticles(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 180;
        const maxLife = 0.5 + Math.random() * 0.35;

        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: maxLife,
            maxLife: maxLife,
            size: 2 + Math.random() * 4,
            color: color,
            gravity: 100 + Math.random() * 80
        });
    }
}

function updateParticles(deltaTime) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        p.life -= deltaTime;

        if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
        }

        p.x += p.vx * deltaTime;
        p.y += p.vy * deltaTime;

        p.vy += p.gravity * deltaTime;

        p.vx *= 0.985;
        p.vy *= 0.985;
    }
}

function drawParticles() {
    particles.forEach((p) => {
        const alpha = Math.max(0, p.life / p.maxLife);

        ctx.save();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;

        ctx.beginPath();
        ctx.arc(
            p.x,
            p.y,
            p.size,
            0,
            Math.PI * 2
        );

        ctx.fill();
        ctx.restore();
    });
}

function triggerScreenShake(intensity = 8) {
    screenShake = 0.2;
    screenShakeIntensity = intensity;
}

// ============================================================
// GAME LOOP
// ============================================================

function gameLoop(timestamp) {

    // Stop if game isn't running

    if (
        !gameRunning
    ) {

        return;
    }


    // Stop while paused

    if (
        gamePaused
    ) {

        return;
    }


    // First frame

    if (
        !lastTime
    ) {

        lastTime =
            timestamp;
    }


    // Calculate delta time

    const deltaTime =
        Math.min(
            (
                timestamp -
                lastTime
            ) / 1000,

            0.05
        );


    lastTime =
        timestamp;


    // Clear canvas

    ctx.save();

if (screenShake > 0) {
    const shakeX =
        (Math.random() - 0.5) * screenShakeIntensity;

    const shakeY =
        (Math.random() - 0.5) * screenShakeIntensity;

    ctx.translate(shakeX, shakeY);

    screenShake -= deltaTime;
}

ctx.clearRect(0, 0, canvas.width, canvas.height);


    // Current difficulty settings

    const settings =
        difficultySettings[
            difficulty
        ];


    // Increase difficulty
    // as score increases

    const level =
        Math.floor(
            score / 100
        );


    const spawnInterval =
        Math.max(
            450,

            settings.spawn -
            level * 60
        );


    // Create new ball

    if (
        timestamp -
        lastBallTime >
        spawnInterval
    ) {

        createBall();

        lastBallTime =
            timestamp;
    }


    // Update balls

    updateBalls(
        deltaTime
    );
    updateParticles(deltaTime);


    // Draw balls

    balls.forEach(
        drawBall
    );
    drawParticles();


    // Draw hand

    drawHandCursor();

    ctx.restore();

    if (screenShake <= 0) {
        screenShake = 0;
    }

    // Continue loop

    requestAnimationFrame(
        gameLoop
    );
}


// ============================================================
// START GAME
// ============================================================

async function startGame() {

    initAudio();

    console.log(
        "Starting game..."
    );


    // Stop old game loop state

    gameRunning =
        false;


    gamePaused =
        false;


    // Reset score

    score = 0;

    combo = 0;


    // Get selected difficulty

    const settings =
        difficultySettings[
            difficulty
        ];


    // Set lives

    lives =
        settings.lives;


    // Reset balls

    balls = [];
    particles = [];


    // Reset hand

    handX = null;

    handY = null;


    smoothHandX = null;

    smoothHandY = null;


    // Reset timing

    lastTime = 0;

    lastBallTime = 0;


    // Update UI

    updateUI();


    // Hide overlays

    gameOverScreen.classList.add(
        "hidden"
    );

    pauseScreen.classList.add(
        "hidden"
    );


    // Resize canvas AFTER
    // game screen becomes visible

    resizeCanvas();


    // Start camera

    const cameraStarted =
        await startCamera();


    if (
        !cameraStarted
    ) {

        return;
    }


    // Load detector if needed

    if (
        !detector
    ) {

        try {

            await loadHandDetector();

        }

        catch (error) {

            return;
        }
    }


    // Start game

    gameRunning =
        true;


    statusText.textContent =
        "Move your index finger! ✋";


    // Start AI

    if (
        !aiRunning
    ) {

        aiRunning =
            true;


        handTrackingLoop();
    }


    // Start game animation

    requestAnimationFrame(
        gameLoop
    );
}


// ============================================================
// SELECT DIFFICULTY
// ============================================================

function selectDifficulty(
    mode
) {

    console.log(
        "Selected difficulty:",
        mode
    );


    // Set difficulty

    difficulty =
        mode;


    // Get settings

    const settings =
        difficultySettings[
            difficulty
        ];


    // Set lives immediately

    lives =
        settings.lives;


    livesDisplay.textContent =
        lives;


    // Hide difficulty screen

    difficultyScreen.classList.add(
        "hidden"
    );


    // Show game screen

    gameScreen.classList.remove(
        "hidden"
    );


    /*
        Small delay allows the browser
        to render the game area before
        the camera/canvas starts.
    */

    setTimeout(
        () => {

            startGame();

        },
        100
    );
}


// ============================================================
// END GAME
// ============================================================

function endGame() {

    if (
        !gameRunning
    ) {

        return;
    }


    console.log(
        "Game Over"
    );


    // Stop game

    gameRunning =
        false;


    gamePaused =
        false;


    aiRunning =
        false;


    // Update high score

    if (
        score > highScore
    ) {

        highScore =
            score;


        localStorage.setItem(
            "airJugglerHighScore",
            highScore
        );
    }


    // Update displays

    highScoreDisplay.textContent =
        highScore;


    menuHighScore.textContent =
        highScore;


    finalScore.textContent =
        score;


    finalHighScore.textContent =
        highScore;


    // Show game over

    gameOverScreen.classList.remove(
        "hidden"
    );


    statusText.textContent =
        "Game Over 🎮";
}


// ============================================================
// PAUSE GAME
// ============================================================

function pauseGame() {

    if (
        !gameRunning
    ) {

        return;
    }


    gamePaused =
        true;


    pauseScreen.classList.remove(
        "hidden"
    );


    statusText.textContent =
        "Game Paused ⏸";
}


// ============================================================
// RESUME GAME
// ============================================================

function resumeGame() {

    if (
        !gameRunning
    ) {

        return;
    }


    gamePaused =
        false;


    pauseScreen.classList.add(
        "hidden"
    );


    statusText.textContent =
        "Move your index finger! ✋";


    // Reset timing so there
    // isn't a huge time jump

    lastTime = 0;


    requestAnimationFrame(
        gameLoop
    );
}


// ============================================================
// GO TO MAIN MENU
// ============================================================

function goToMainMenu() {

    gameRunning =
        false;


    gamePaused =
        false;


    aiRunning =
        false;


    balls = [];
    particles = [];


    pauseScreen.classList.add(
        "hidden"
    );


    gameOverScreen.classList.add(
        "hidden"
    );


    showMainMenu();
}


// ============================================================
// BUTTON EVENTS
// ============================================================


// ---------- PLAY ----------

playBtn.addEventListener(
    "click",
    function () {

        console.log(
            "PLAY GAME clicked"
        );

        showDifficulty();

    }
);


// ---------- HOW TO PLAY ----------

howToBtn.addEventListener(
    "click",
    function () {

        showInstructions();

    }
);


// ---------- BACK FROM DIFFICULTY ----------

backBtn.addEventListener(
    "click",
    function () {

        showMainMenu();

    }
);


// ---------- BACK FROM INSTRUCTIONS ----------

instructionsBackBtn.addEventListener(
    "click",
    function () {

        showMainMenu();

    }
);


// ============================================================
// DIFFICULTY BUTTONS
// ============================================================


// ---------- EASY ----------

easyBtn.addEventListener(
    "click",
    function () {

        console.log(
            "EASY clicked"
        );

        selectDifficulty(
            "easy"
        );

    }
);


// ---------- MEDIUM ----------

mediumBtn.addEventListener(
    "click",
    function () {

        console.log(
            "MEDIUM clicked"
        );

        selectDifficulty(
            "medium"
        );

    }
);


// ---------- HARD ----------

hardBtn.addEventListener(
    "click",
    function () {

        console.log(
            "HARD clicked"
        );

        selectDifficulty(
            "hard"
        );

    }
);


// ============================================================
// GAME BUTTONS
// ============================================================


// ---------- RESTART ----------

restartBtn.addEventListener(
    "click",
    function () {

        startGame();

    }
);


// ---------- MAIN MENU ----------

menuBtn.addEventListener(
    "click",
    function () {

        goToMainMenu();

    }
);


// ---------- PAUSE ----------

pauseBtn.addEventListener(
    "click",
    function () {

        pauseGame();

    }
);


// ---------- RESUME ----------

resumeBtn.addEventListener(
    "click",
    function () {

        resumeGame();

    }
);


// ---------- PAUSE MENU ----------

pauseMenuBtn.addEventListener(
    "click",
    function () {

        goToMainMenu();

    }
);


// ============================================================
// INITIAL SETUP
// ============================================================

resizeCanvas();


// Make sure main menu is visible

showMainMenu();


console.log(
    "🎈 Air Juggler loaded successfully!"
);
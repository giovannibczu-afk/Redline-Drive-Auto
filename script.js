import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// =====================================
// GAME SETUP
// =====================================

const game = document.getElementById("game");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 100, 350);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  500
);

camera.position.set(0, 7, 13);
camera.lookAt(0, 0, -10);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
game.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(-5, 15, 10);
scene.add(sunlight);

// =====================================
// MATERIALS
// =====================================

const roadMaterial = new THREE.MeshStandardMaterial({
  color: 0x252525,
  roughness: 1
});

const whiteMaterial = new THREE.MeshBasicMaterial({
  color: 0xffffff
});

const blackMaterial = new THREE.MeshStandardMaterial({
  color: 0x111111,
  metalness: 0.4
});

const glassMaterial = new THREE.MeshStandardMaterial({
  color: 0x101c30,
  metalness: 0.5,
  roughness: 0.15
});

const lanes = [-4, 0, 4];

// =====================================
// ROAD
// =====================================

const road = new THREE.Mesh(
  new THREE.BoxGeometry(14, 0.2, 350),
  roadMaterial
);

road.position.set(0, -0.15, -150);
scene.add(road);

const ground = new THREE.Mesh(
  new THREE.BoxGeometry(300, 0.2, 400),
  new THREE.MeshStandardMaterial({ color: 0x28742d })
);

ground.position.set(0, -0.35, -150);
scene.add(ground);

// Road edges

for (const x of [-7, 7]) {
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.04, 350),
    whiteMaterial
  );
  
  edge.position.set(x, 0, -150);
  scene.add(edge);
}

// Lane markings

const roadLines = [];

for (const x of [-2, 2]) {
  for (let i = 0; i < 25; i++) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.04, 5),
      whiteMaterial
    );
    
    line.position.set(x, 0, -i * 14);
    scene.add(line);
    roadLines.push(line);
  }
}

// =====================================
// ROAD-SIDE OBJECTS
// =====================================

const roadsideObjects = [];

function createRoadsideObject(side, z) {
  const group = new THREE.Group();
  
  const pole = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 5, 0.35),
    blackMaterial
  );
  
  pole.position.y = 2.5;
  group.add(pole);
  
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 1, 0.15),
    new THREE.MeshBasicMaterial({ color: 0xffcc00 })
  );
  
  sign.position.y = 4.5;
  group.add(sign);
  
  group.position.set(side * 10, 0, z);
  scene.add(group);
  roadsideObjects.push(group);
}

for (let i = 0; i < 20; i++) {
  createRoadsideObject(-1, -i * 20);
  createRoadsideObject(1, -i * 20);
}

// =====================================
// CAR CREATOR
// =====================================

function createCar(color) {
  const car = new THREE.Group();
  
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.55,
    roughness: 0.3
  });
  
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2, 0.65, 4),
    bodyMaterial
  );
  
  body.position.y = 0.7;
  car.add(body);
  
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.65, 1.8),
    glassMaterial
  );
  
  cabin.position.set(0, 1.25, -0.25);
  car.add(cabin);
  
  const bumper = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.25, 0.25),
    blackMaterial
  );
  
  bumper.position.set(0, 0.48, -2);
  car.add(bumper);
  
  const rear = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.25, 0.25),
    blackMaterial
  );
  
  rear.position.set(0, 0.48, 2);
  car.add(rear);
  
  for (const x of [-1.05, 1.05]) {
    for (const z of [-1.25, 1.25]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.43, 0.43, 0.25, 12),
        blackMaterial
      );
      
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.45, z);
      car.add(wheel);
    }
  }
  
  const headlightMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffcc
  });
  
  for (const x of [-0.65, 0.65]) {
    const light = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.15, 0.08),
      headlightMaterial
    );
    
    light.position.set(x, 0.8, -2.03);
    car.add(light);
  }
  
  return car;
}

// =====================================
// PLAYER
// =====================================

const player = createCar(0xe00025);
player.position.set(0, 0, 5);
scene.add(player);

let currentLane = 1;
let targetX = 0;

// =====================================
// TRAFFIC
// =====================================

const traffic = [];

const trafficColors = [
  0xeeeeee,
  0x1555dd,
  0x222222,
  0xffaa00,
  0x22aa55,
  0xaaaaaa
];

function spawnTraffic(car, initial = false, index = 0) {
  let lane = Math.floor(Math.random() * 3);
  
  car.position.x = lanes[lane];
  car.position.y = 0;
  
  if (initial) {
    car.position.z = -35 - index * 32;
  } else {
    car.position.z = -150 - Math.random() * 100;
  }
  
  car.userData.lane = lane;
  car.userData.speed = 0.55 + Math.random() * 0.35;
}

for (let i = 0; i < 8; i++) {
  const car = createCar(
    trafficColors[i % trafficColors.length]
  );
  
  spawnTraffic(car, true, i);
  scene.add(car);
  traffic.push(car);
}

// =====================================
// GAME VARIABLES
// =====================================

let running = false;
let currentSpeed = 0;
let topSpeed = 0;
let distance = 0;
let automaticGear = 1;

const maxSpeed = 700;

const gearSpeeds = [
  0,
  140,
  260,
  390,
  540,
  700
];

const speedElement = document.getElementById("speed");
const gearElement = document.getElementById("gear");
const distanceElement = document.getElementById("distance");
const warning = document.getElementById("warning");

// =====================================
// AUTOMATIC GEAR SYSTEM
// =====================================

function getTrafficAhead() {
  let nearestGap = Infinity;
  let trafficCount = 0;
  
  for (const car of traffic) {
    const sameLane =
      Math.abs(car.position.x - player.position.x) < 1.6;
    
    const ahead = car.position.z < player.position.z;
    
    if (sameLane && ahead) {
      const gap = player.position.z - car.position.z;
      
      nearestGap = Math.min(nearestGap, gap);
      
      if (gap < 40) {
        trafficCount++;
      }
    }
  }
  
  return {
    gap: nearestGap,
    count: trafficCount
  };
}

function updateAutomaticGear() {
  const info = getTrafficAhead();
  
  let desiredGear = 5;
  
  if (currentSpeed < 100) desiredGear = 1;
  else if (currentSpeed < 220) desiredGear = 2;
  else if (currentSpeed < 350) desiredGear = 3;
  else if (currentSpeed < 500) desiredGear = 4;
  
  if (info.gap < 12) {
    desiredGear = 1;
  } else if (info.gap < 22) {
    desiredGear = Math.min(desiredGear, 2);
  } else if (info.gap < 35) {
    desiredGear = Math.min(desiredGear, 3);
  }
  
  if (info.count >= 2) {
    desiredGear = Math.min(desiredGear, 3);
  }
  
  automaticGear = desiredGear;
  gearElement.textContent = automaticGear;
  
  let trafficLimit = maxSpeed;
  
  if (info.gap < 10) trafficLimit = 80;
  else if (info.gap < 18) trafficLimit = 150;
  else if (info.gap < 28) trafficLimit = 250;
  else if (info.gap < 40) trafficLimit = 350;
  
  return Math.min(
    gearSpeeds[automaticGear],
    trafficLimit
  );
}

// =====================================
// CONTROLS
// =====================================

function changeLane(direction) {
  if (!running) return;
  
  currentLane = THREE.MathUtils.clamp(
    currentLane + direction,
    0,
    2
  );
  
  targetX = lanes[currentLane];
}

document.getElementById("left").addEventListener(
  "pointerdown",
  (event) => {
    event.preventDefault();
    changeLane(-1);
  }
);

document.getElementById("right").addEventListener(
  "pointerdown",
  (event) => {
    event.preventDefault();
    changeLane(1);
  }
);

// =====================================
// INSTANT COLLISION DETECTION
// =====================================

function checkCollision() {
  if (!running) return false;
  
  for (const car of traffic) {
    const xGap = Math.abs(car.position.x - player.position.x);
    const zGap = Math.abs(car.position.z - player.position.z);
    
    if (xGap < 1.9 && zGap < 3.2) {
      endGame();
      return true;
    }
  }
  
  return false;
}

// =====================================
// GAME OVER
// =====================================

function endGame() {
  if (!running) return;
  
  running = false;
  
  document.getElementById("finalDistance").textContent =
    Math.floor(distance);
  
  document.getElementById("topSpeed").textContent =
    Math.floor(topSpeed);
  
  document.getElementById("gameOver").classList.remove("hidden");
}

// =====================================
// START / RESET
// =====================================

function startGame() {
  document.getElementById("menu").classList.add("hidden");
  document.getElementById("gameOver").classList.add("hidden");
  
  running = true;
  
  currentSpeed = 100;
  topSpeed = 100;
  distance = 0;
  automaticGear = 1;
  
  currentLane = 1;
  targetX = 0;
  player.position.set(0, 0, 5);
  player.rotation.set(0, 0, 0);
  
  traffic.forEach((car, index) => {
    spawnTraffic(car, true, index);
  });
  
  gearElement.textContent = automaticGear;
  speedElement.textContent = "100";
  distanceElement.textContent = "0 m";
  warning.style.display = "none";
}

document.getElementById("start").addEventListener("click", startGame);
document.getElementById("retry").addEventListener("click", startGame);

document.getElementById("exit").addEventListener("click", () => {
  document.getElementById("gameOver").classList.add("hidden");
  document.getElementById("menu").classList.remove("hidden");
});

// =====================================
// SPEED EFFECTS
// =====================================

function updateSpeedEffects(delta) {
  const speedFactor = currentSpeed / maxSpeed;
  
  camera.fov = THREE.MathUtils.damp(
    camera.fov,
    65 + speedFactor * 28,
    5,
    delta
  );
  
  camera.updateProjectionMatrix();
  
  const shake = speedFactor * 0.12;
  const time = performance.now();
  
  camera.position.y =
    7 + Math.sin(time * 0.035) * shake;
  
  camera.position.x =
    player.position.x * 0.25 +
    Math.sin(time * 0.045) * speedFactor * 0.025;
  
  camera.lookAt(
    player.position.x * 0.2,
    0,
    -10
  );
}

// =====================================
// MAIN GAME LOOP
// =====================================

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  
  const delta = Math.min(clock.getDelta(), 0.05);
  
  if (running) {
    // Collision before movement
    if (checkCollision()) {
      renderer.render(scene, camera);
      return;
    }
    
    // Automatic transmission and speed
    const targetSpeed = updateAutomaticGear();
    
    currentSpeed = THREE.MathUtils.damp(
      currentSpeed,
      targetSpeed,
      1.5,
      delta
    );
    
    currentSpeed = THREE.MathUtils.clamp(
      currentSpeed,
      0,
      maxSpeed
    );
    
    topSpeed = Math.max(topSpeed, currentSpeed);
    
    // Player steering
    player.position.x = THREE.MathUtils.damp(
      player.position.x,
      targetX,
      9,
      delta
    );
    
    player.rotation.z = THREE.MathUtils.damp(
      player.rotation.z,
      (targetX - player.position.x) * -0.05,
      8,
      delta
    );
    
    // Faster arcade world speed
    const worldSpeed = currentSpeed * 0.12;
    
    distance += worldSpeed * delta;
    distanceElement.textContent =
      Math.floor(distance) + " m";
    
    // Road markings
    for (const line of roadLines) {
      line.position.z += worldSpeed * delta;
      
      if (line.position.z > 15) {
        line.position.z -= 350;
      }
    }
    
    // Roadside objects
    for (const object of roadsideObjects) {
      object.position.z += worldSpeed * delta;
      
      if (object.position.z > 20) {
        object.position.z -= 400;
      }
    }
    
    // Traffic movement
    for (const car of traffic) {
      const relativeSpeed =
        worldSpeed * (1.15 - car.userData.speed * 0.45);
      
      car.position.z += relativeSpeed * delta;
      
      if (car.position.z > 15) {
        spawnTraffic(car);
      }
    }
    
    // Collision immediately after movement
    if (checkCollision()) {
      renderer.render(scene, camera);
      return;
    }
    
    // Warning
    const info = getTrafficAhead();
    
    warning.style.display =
      info.gap < 35 ? "block" : "none";
    
    // HUD
    speedElement.textContent = Math.floor(currentSpeed);
    
    // Camera
    updateSpeedEffects(delta);
  }
  
  renderer.render(scene, camera);
}

animate();

// =====================================
// RESIZE
// =====================================

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  
  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );
});
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTerrain, createObstacles, createWaterBasin } from './terrain.js';
import { WaterParticle, updateParticle, applyForces, checkBoundaryCollision } from './particle.js';
import { createWaterSource, updateWaterSources } from './source.js';

let scene, camera, renderer, controls;
let particles = [];
let terrain;
let obstacles = [];
let waterSources = [];
let clock = new THREE.Clock();

let flowSpeed = 1.0;
let viscosity = 0.1;
let maxParticles = 2000;
let gravity = new THREE.Vector3(0, -9.8, 0);

const PARTICLE_RADIUS = 0.15;
const BOUNDARY_SIZE = 30;

function init() {
  const container = document.getElementById('container');
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1628);
  scene.fog = new THREE.Fog(0x0a1628, 50, 150);

  camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.set(25, 30, 25);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.maxPolarAngle = Math.PI / 2.1;

  const ambientLight = new THREE.AmbientLight(0x4488cc, 0.4);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(30, 50, 30);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  directionalLight.shadow.camera.near = 0.5;
  directionalLight.shadow.camera.far = 200;
  directionalLight.shadow.camera.left = -50;
  directionalLight.shadow.camera.right = 50;
  directionalLight.shadow.camera.top = 50;
  directionalLight.shadow.camera.bottom = -50;
  scene.add(directionalLight);

  const hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x1a3a1a, 0.3);
  scene.add(hemisphereLight);

  terrain = createTerrain(scene);
  createObstacles(scene, obstacles);
  createWaterBasin(scene);

  setupWaterSources();
  setupEventListeners();
  setupControls();
  animate();
}

function setupWaterSources() {
  const source1 = createWaterSource(new THREE.Vector3(-10, 8, 0), 0x00bfff, 50, new THREE.Vector3(0.2, -1, 0).normalize());
  waterSources.push(source1);
  scene.add(source1.mesh);

  const source2 = createWaterSource(new THREE.Vector3(5, 6, -8), 0x00bfff, 30, new THREE.Vector3(-0.1, -1, 0.3).normalize());
  waterSources.push(source2);
  scene.add(source2.mesh);
}

function createParticle(position, velocity) {
  if (particles.length >= maxParticles) {
    const oldestParticle = particles.shift();
    oldestParticle.mesh.geometry.dispose();
    oldestParticle.mesh.material.dispose();
    scene.remove(oldestParticle.mesh);
  }

  const geometry = new THREE.SphereGeometry(PARTICLE_RADIUS, 8, 8);
  const material = new THREE.MeshStandardMaterial({
    color: 0x00bfff,
    transparent: true,
    opacity: 0.7,
    roughness: 0.1,
    metalness: 0.3
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const particle = new WaterParticle(position.clone(), mesh);
  if (velocity) {
    particle.velocity = velocity.clone();
  } else {
    particle.velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 0.5,
      -2,
      (Math.random() - 0.5) * 0.5
    );
  }
  particle.density = 1.0;
  particle.pressure = 0;
  particle.viscosity = viscosity;

  particles.push(particle);
  scene.add(mesh);

  return particle;
}

function updateParticles(deltaTime) {
  const scaledDelta = deltaTime * flowSpeed;
  const maxSpeed = 15;

  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];

    applyForces(particle, particles, i, gravity, viscosity, scaledDelta);

    const speed = particle.velocity.length();
    if (speed > maxSpeed) {
      particle.velocity.normalize().multiplyScalar(maxSpeed);
    }

    particle.position.add(particle.velocity.clone().multiplyScalar(scaledDelta));

    checkBoundaryCollision(particle, BOUNDARY_SIZE);

    for (const obstacle of obstacles) {
      checkObstacleCollision(particle, obstacle);
    }

    particle.mesh.position.copy(particle.position);

    if (particle.position.y < -10 || Math.abs(particle.position.x) > BOUNDARY_SIZE || Math.abs(particle.position.z) > BOUNDARY_SIZE) {
      particle.mesh.geometry.dispose();
      particle.mesh.material.dispose();
      scene.remove(particle.mesh);
      particles.splice(i, 1);
    }
  }

  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      checkParticleCollision(particles[i], particles[j]);
    }
  }

  while (particles.length > maxParticles) {
    const oldestParticle = particles.shift();
    oldestParticle.mesh.geometry.dispose();
    oldestParticle.mesh.material.dispose();
    scene.remove(oldestParticle.mesh);
  }

  document.getElementById('particle-count').textContent = particles.length;
}

function checkObstacleCollision(particle, obstacle) {
  const box = new THREE.Box3().setFromObject(obstacle);

  if (particle.position.x > box.min.x - PARTICLE_RADIUS &&
      particle.position.x < box.max.x + PARTICLE_RADIUS &&
      particle.position.y > box.min.y - PARTICLE_RADIUS &&
      particle.position.y < box.max.y + PARTICLE_RADIUS &&
      particle.position.z > box.min.z - PARTICLE_RADIUS &&
      particle.position.z < box.max.z + PARTICLE_RADIUS) {

    const center = new THREE.Vector3();
    box.getCenter(center);

    const dx = particle.position.x - center.x;
    const dy = particle.position.y - center.y;
    const dz = particle.position.z - center.z;

    const halfSize = new THREE.Vector3(
      (box.max.x - box.min.x) / 2 + PARTICLE_RADIUS,
      (box.max.y - box.min.y) / 2 + PARTICLE_RADIUS,
      (box.max.z - box.min.z) / 2 + PARTICLE_RADIUS
    );

    const overlapX = halfSize.x - Math.abs(dx);
    const overlapY = halfSize.y - Math.abs(dy);
    const overlapZ = halfSize.z - Math.abs(dz);

    if (overlapX < overlapY && overlapX < overlapZ) {
      particle.position.x += overlapX * Math.sign(dx);
      particle.velocity.x *= -0.3;
    } else if (overlapZ < overlapX && overlapZ < overlapY) {
      particle.position.z += overlapZ * Math.sign(dz);
      particle.velocity.z *= -0.3;
    } else {
      particle.position.y += overlapY * Math.sign(dy);
      particle.velocity.y *= -0.3;
    }
  }
}

function checkParticleCollision(p1, p2) {
  const dx = p2.position.x - p1.position.x;
  const dy = p2.position.y - p1.position.y;
  const dz = p2.position.z - p1.position.z;
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

  const minDistance = PARTICLE_RADIUS * 2;

  if (distance < minDistance && distance > 0.001) {
    const nx = dx / distance;
    const ny = dy / distance;
    const nz = dz / distance;

    const overlap = minDistance - distance;
    const separationStrength = 0.8;

    p1.position.x -= nx * overlap * separationStrength;
    p1.position.y -= ny * overlap * separationStrength;
    p1.position.z -= nz * overlap * separationStrength;

    p2.position.x += nx * overlap * separationStrength;
    p2.position.y += ny * overlap * separationStrength;
    p2.position.z += nz * overlap * separationStrength;

    const dvx = p1.velocity.x - p2.velocity.x;
    const dvy = p1.velocity.y - p2.velocity.y;
    const dvz = p1.velocity.z - p2.velocity.z;
    const dvn = dvx * nx + dvy * ny + dvz * nz;

    if (dvn > 0) {
      const restitution = 0.3;
      const j = dvn * restitution;

      p1.velocity.x -= j * nx;
      p1.velocity.y -= j * ny;
      p1.velocity.z -= j * nz;

      p2.velocity.x += j * nx;
      p2.velocity.y += j * ny;
      p2.velocity.z += j * nz;
    }
  }

  p1.mesh.position.copy(p1.position);
  p2.mesh.position.copy(p2.position);
}

function updateWaterSourcesWrapper(deltaTime) {
  updateWaterSources(waterSources, deltaTime, createParticle.bind(this));
}

function setupEventListeners() {
  window.addEventListener('resize', onWindowResize);
  window.addEventListener('mousedown', onMouseDown);
}

function onMouseDown(event) {
  if (event.button === 0) {
    const mouse = new THREE.Vector2(
      (event.clientX / window.innerWidth) * 2 - 1,
      -(event.clientY / window.innerHeight) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const intersectPoint = new THREE.Vector3();
    raycaster.ray.intersectPlane(groundPlane, intersectPoint);

    if (intersectPoint) {
      const height = 8 + Math.random() * 4;
      const sourcePosition = intersectPoint.clone().setY(height);
      const sprayDirection = intersectPoint.clone().sub(sourcePosition).normalize();
      const newSource = createWaterSource(sourcePosition, 0x00bfff, 40, sprayDirection);
      waterSources.push(newSource);
      scene.add(newSource.mesh);
    }
  }
}

function setupControls() {
  document.getElementById('speed-slider').addEventListener('input', (e) => {
    flowSpeed = parseFloat(e.target.value);
    document.getElementById('flow-speed').textContent = flowSpeed.toFixed(1);
  });

  document.getElementById('viscosity-slider').addEventListener('input', (e) => {
    viscosity = parseFloat(e.target.value);
    document.getElementById('viscosity').textContent = viscosity.toFixed(2);
    particles.forEach(p => p.viscosity = viscosity);
  });

  document.getElementById('particle-slider').addEventListener('input', (e) => {
    maxParticles = parseInt(e.target.value);
  });
}

function onWindowResize() {
  const container = document.getElementById('container');
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}

function animate() {
  requestAnimationFrame(animate);

  const deltaTime = Math.min(clock.getDelta(), 0.05);

  updateWaterSourcesWrapper(deltaTime);
  updateParticles(deltaTime);
  updateWaterSourcesUI();

  controls.update();
  renderer.render(scene, camera);
}

function updateWaterSourcesUI() {
  document.getElementById('particle-count').textContent = particles.length;
}

init();
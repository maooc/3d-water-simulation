import * as THREE from 'three';

let waterSources = [];

export function getWaterSources() {
  return waterSources;
}

export function setWaterSources(sources) {
  waterSources = sources;
}

export function createWaterSource(position, color, flowRate, direction = null) {
  const sourceGroup = new THREE.Group();

  const pipeGeometry = new THREE.CylinderGeometry(0.3, 0.3, 1, 16);
  const pipeMaterial = new THREE.MeshStandardMaterial({
    color: 0x666666,
    roughness: 0.4,
    metalness: 0.6
  });

  const pipe = new THREE.Mesh(pipeGeometry, pipeMaterial);
  pipe.position.y = 0.5;
  sourceGroup.add(pipe);

  const nozzleGeometry = new THREE.ConeGeometry(0.4, 0.5, 16);
  const nozzleMaterial = new THREE.MeshStandardMaterial({
    color: color,
    emissive: color,
    emissiveIntensity: 0.3,
    roughness: 0.3,
    metalness: 0.5
  });

  const nozzle = new THREE.Mesh(nozzleGeometry, nozzleMaterial);
  nozzle.position.y = 0;
  nozzle.rotation.x = Math.PI;
  sourceGroup.add(nozzle);

  sourceGroup.position.copy(position);

  const defaultDirection = new THREE.Vector3(0, -1, 0);

  return {
    mesh: sourceGroup,
    position: position.clone(),
    flowRate: flowRate,
    color: color,
    accumulator: 0,
    spawnInterval: 1 / flowRate,
    lastSpawnTime: 0,
    direction: direction ? direction.clone().normalize() : defaultDirection,
    active: true
  };
}

export function updateWaterSources(deltaTime, createParticleCallback) {
  for (const source of waterSources) {
    if (!source.active) continue;

    source.accumulator += deltaTime;

    const spawnInterval = 1 / source.flowRate;

    while (source.accumulator >= spawnInterval) {
      const spawnPosition = source.position.clone();
      spawnPosition.x += (Math.random() - 0.5) * 0.3;
      spawnPosition.z += (Math.random() - 0.5) * 0.3;

      const velocity = source.direction.clone().multiplyScalar(2.0);
      velocity.x += (Math.random() - 0.5) * 0.3;
      velocity.z += (Math.random() - 0.5) * 0.3;

      if (createParticleCallback) {
        createParticleCallback(spawnPosition, velocity);
      }

      source.accumulator -= spawnInterval;
    }
  }
}

export function createDroplet(position, velocity, color) {
  const geometry = new THREE.SphereGeometry(0.1, 8, 8);
  const material = new THREE.MeshStandardMaterial({
    color: color,
    transparent: true,
    opacity: 0.8,
    roughness: 0.1,
    metalness: 0.3
  });

  const droplet = new THREE.Mesh(geometry, material);
  droplet.position.copy(position);

  return {
    mesh: droplet,
    position: position.clone(),
    velocity: velocity.clone(),
    lifetime: 0,
    maxLifetime: 2.0
  };
}

export function updateDroplets(droplets, deltaTime) {
  for (let i = droplets.length - 1; i >= 0; i--) {
    const droplet = droplets[i];

    droplet.velocity.y -= 9.8 * deltaTime;
    droplet.position.add(droplet.velocity.clone().multiplyScalar(deltaTime));

    droplet.mesh.position.copy(droplet.position);

    droplet.lifetime += deltaTime;
    if (droplet.lifetime > droplet.maxLifetime || droplet.position.y < 0) {
      droplet.mesh.geometry.dispose();
      droplet.mesh.material.dispose();
      scene.remove(droplet.mesh);
      droplets.splice(i, 1);
    }
  }
}

export function setSourceFlowRate(source, newFlowRate) {
  source.flowRate = newFlowRate;
  source.spawnInterval = 1 / newFlowRate;
}

export function toggleSource(source) {
  source.active = !source.active;
  if (source.mesh && source.mesh.children[1]) {
    source.mesh.children[1].material.emissiveIntensity = source.active ? 0.3 : 0;
  }
}

export function addWaterSource(source) {
  waterSources.push(source);
}

export function removeWaterSource(source) {
  const index = waterSources.indexOf(source);
  if (index > -1) {
    waterSources.splice(index, 1);
  }
}
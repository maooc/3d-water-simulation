import * as THREE from 'three';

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
  const jetDirection = direction ? direction.clone().normalize() : defaultDirection;

  const source = {
    mesh: sourceGroup,
    position: position.clone(),
    flowRate: flowRate,
    color: color,
    accumulator: 0,
    spawnInterval: 1 / flowRate,
    lastSpawnTime: 0,
    direction: jetDirection,
    active: true,
    update: function(deltaTime, createParticleCallback) {
      if (!this.active) return;
      
      this.accumulator += deltaTime;
      const spawnInterval = 1 / this.flowRate;

      while (this.accumulator >= spawnInterval) {
        const spawnPosition = this.position.clone();
        spawnPosition.x += (Math.random() - 0.5) * 0.2;
        spawnPosition.z += (Math.random() - 0.5) * 0.2;

        const velocity = this.direction.clone().multiplyScalar(3.0);
        velocity.x += (Math.random() - 0.5) * 0.5;
        velocity.z += (Math.random() - 0.5) * 0.5;

        if (createParticleCallback) {
          createParticleCallback(spawnPosition, velocity);
        }

        this.accumulator -= spawnInterval;
      }
    }
  };

  return source;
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
  source.mesh.children[1].material.emissiveIntensity = source.active ? 0.3 : 0;
}
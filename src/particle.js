import * as THREE from 'three';

export class WaterParticle {
  constructor(position, mesh) {
    this.position = position.clone();
    this.mesh = mesh;
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.density = 1.0;
    this.pressure = 0;
    this.viscosity = 0.1;
    this.mass = 1.0;
  }
}

export function updateParticle(particle, deltaTime) {
  particle.mesh.position.copy(particle.position);
}

export function applyForces(particle, allParticles, index, gravity, viscosity, deltaTime) {
  particle.velocity.y += gravity.y * deltaTime;

  const damping = 1 - viscosity * deltaTime * 10;
  particle.velocity.multiplyScalar(damping);

  const restDensity = 4.0;
  const gasConstant = 2.0;
  const viscosityConstant = 0.1;

  let density = 0;
  for (let j = 0; j < allParticles.length; j++) {
    if (index === j) continue;

    const dx = allParticles[j].position.x - particle.position.x;
    const dy = allParticles[j].position.y - particle.position.y;
    const dz = allParticles[j].position.z - particle.position.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < 1.0) {
      const influence = 1.0 - distance;
      density += influence * influence;
    }
  }

  particle.density = density + 0.001;
  particle.pressure = gasConstant * (particle.density - restDensity);

  const pressureForce = new THREE.Vector3(0, 0, 0);
  for (let j = 0; j < allParticles.length; j++) {
    if (index === j) continue;

    const dx = allParticles[j].position.x - particle.position.x;
    const dy = allParticles[j].position.y - particle.position.y;
    const dz = allParticles[j].position.z - particle.position.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < 1.0 && distance > 0.001) {
      const pressure = (particle.pressure + allParticles[j].pressure) / 2;
      const pressureMagnitude = pressure * (1.0 - distance) / distance;
      const fx = -dx * pressureMagnitude / particle.density;
      const fy = -dy * pressureMagnitude / particle.density;
      const fz = -dz * pressureMagnitude / particle.density;

      pressureForce.x += fx;
      pressureForce.y += fy;
      pressureForce.z += fz;
    }
  }

  particle.velocity.x += pressureForce.x * deltaTime * 0.5;
  particle.velocity.y += pressureForce.y * deltaTime * 0.5;
  particle.velocity.z += pressureForce.z * deltaTime * 0.5;

  const viscosityForce = new THREE.Vector3(0, 0, 0);
  for (let j = 0; j < allParticles.length; j++) {
    if (index === j) continue;

    const dx = allParticles[j].position.x - particle.position.x;
    const dy = allParticles[j].position.y - particle.position.y;
    const dz = allParticles[j].position.z - particle.position.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < 1.0 && distance > 0.001) {
      const viscosityMagnitude = viscosityConstant * (1.0 - distance) / distance;
      viscosityForce.x += (allParticles[j].velocity.x - particle.velocity.x) * viscosityMagnitude;
      viscosityForce.y += (allParticles[j].velocity.y - particle.velocity.y) * viscosityMagnitude;
      viscosityForce.z += (allParticles[j].velocity.z - particle.velocity.z) * viscosityMagnitude;
    }
  }

  particle.velocity.x += viscosityForce.x * deltaTime;
  particle.velocity.y += viscosityForce.y * deltaTime;
  particle.velocity.z += viscosityForce.z * deltaTime;
}

export function checkBoundaryCollision(particle, boundarySize) {
  const boundary = boundarySize / 2;
  const bounce = 0.3;

  if (particle.position.x < -boundary) {
    particle.position.x = -boundary;
    particle.velocity.x *= -bounce;
  }
  if (particle.position.x > boundary) {
    particle.position.x = boundary;
    particle.velocity.x *= -bounce;
  }

  if (particle.position.z < -boundary) {
    particle.position.z = -boundary;
    particle.velocity.z *= -bounce;
  }
  if (particle.position.z > boundary) {
    particle.position.z = boundary;
    particle.velocity.z *= -bounce;
  }

  if (particle.position.y < 0) {
    particle.position.y = 0;
    particle.velocity.y *= -bounce;
    particle.velocity.x *= 0.95;
    particle.velocity.z *= 0.95;
  }
}

export function calculateDensity(particle, allParticles, index) {
  const kernelRadius = 1.0;
  let density = 0;

  for (let j = 0; j < allParticles.length; j++) {
    const dx = allParticles[j].position.x - particle.position.x;
    const dy = allParticles[j].position.y - particle.position.y;
    const dz = allParticles[j].position.z - particle.position.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < kernelRadius) {
      const influence = kernelRadius - distance;
      density += influence * influence * influence;
    }
  }

  return density;
}

export function calculatePressure(density, restDensity, gasConstant) {
  return gasConstant * (density - restDensity);
}
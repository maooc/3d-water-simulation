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

  const damping = 1 - viscosity * deltaTime * 5;
  particle.velocity.multiplyScalar(Math.max(0.1, damping));

  const restDensity = 1.0;
  const gasConstant = 0.3;
  const viscosityConstant = 0.05;
  const kernelRadius = 0.8;
  const minDistance = 0.05;

  let density = 0;
  for (let j = 0; j < allParticles.length; j++) {
    if (index === j) continue;

    const dx = allParticles[j].position.x - particle.position.x;
    const dy = allParticles[j].position.y - particle.position.y;
    const dz = allParticles[j].position.z - particle.position.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < kernelRadius && distance > minDistance) {
      const influence = 1.0 - distance / kernelRadius;
      density += influence * influence;
    }
  }

  particle.density = Math.max(density, restDensity);
  particle.pressure = gasConstant * (particle.density - restDensity);

  const pressureForce = new THREE.Vector3(0, 0, 0);
  for (let j = 0; j < allParticles.length; j++) {
    if (index === j) continue;

    const dx = allParticles[j].position.x - particle.position.x;
    const dy = allParticles[j].position.y - particle.position.y;
    const dz = allParticles[j].position.z - particle.position.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < kernelRadius && distance > minDistance) {
      const neighborPressure = gasConstant * (allParticles[j].density - restDensity);
      const avgPressure = (particle.pressure + neighborPressure) / 2;
      const influence = 1.0 - distance / kernelRadius;
      const pressureMagnitude = avgPressure * influence * influence / Math.max(distance, 0.1);

      pressureForce.x -= dx * pressureMagnitude;
      pressureForce.y -= dy * pressureMagnitude;
      pressureForce.z -= dz * pressureMagnitude;
    }
  }

  const pressureScale = 0.05;
  particle.velocity.x += pressureForce.x * deltaTime * pressureScale;
  particle.velocity.y += pressureForce.y * deltaTime * pressureScale;
  particle.velocity.z += pressureForce.z * deltaTime * pressureScale;

  const viscosityForce = new THREE.Vector3(0, 0, 0);
  for (let j = 0; j < allParticles.length; j++) {
    if (index === j) continue;

    const dx = allParticles[j].position.x - particle.position.x;
    const dy = allParticles[j].position.y - particle.position.y;
    const dz = allParticles[j].position.z - particle.position.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (distance < kernelRadius && distance > minDistance) {
      const influence = 1.0 - distance / kernelRadius;
      const viscosityMagnitude = viscosityConstant * influence * influence;
      viscosityForce.x += (allParticles[j].velocity.x - particle.velocity.x) * viscosityMagnitude;
      viscosityForce.y += (allParticles[j].velocity.y - particle.velocity.y) * viscosityMagnitude;
      viscosityForce.z += (allParticles[j].velocity.z - particle.velocity.z) * viscosityMagnitude;
    }
  }

  particle.velocity.x += viscosityForce.x * deltaTime;
  particle.velocity.y += viscosityForce.y * deltaTime;
  particle.velocity.z += viscosityForce.z * deltaTime;

  const maxVelocity = 20.0;
  if (particle.velocity.length() > maxVelocity) {
    particle.velocity.normalize().multiplyScalar(maxVelocity);
  }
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
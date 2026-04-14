import * as THREE from 'three';

export function createTerrain(scene) {
  const terrainGroup = new THREE.Group();

  const groundGeometry = new THREE.PlaneGeometry(60, 60, 60, 60);
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x2d4a2d,
    roughness: 0.9,
    metalness: 0.1
  });

  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  terrainGroup.add(ground);

  const vertices = groundGeometry.attributes.position.array;
  for (let i = 0; i < vertices.length; i += 3) {
    vertices[i + 2] = Math.sin(vertices[i] * 0.1) * Math.cos(vertices[i + 1] * 0.1) * 0.5;
  }
  groundGeometry.computeVertexNormals();

  return terrainGroup;
}

export function createObstacles(scene, obstaclesArray) {
  const obstacleGeometry = new THREE.BoxGeometry(3, 2, 3);
  const obstacleMaterial = new THREE.MeshStandardMaterial({
    color: 0x555555,
    roughness: 0.7,
    metalness: 0.3
  });

  const obstacle1 = new THREE.Mesh(obstacleGeometry, obstacleMaterial);
  obstacle1.position.set(-5, 1, 5);
  obstacle1.castShadow = true;
  obstacle1.receiveShadow = true;
  scene.add(obstacle1);
  obstaclesArray.push(obstacle1);

  const obstacle2 = new THREE.Mesh(obstacleGeometry, obstacleMaterial);
  obstacle2.position.set(8, 1, -3);
  obstacle2.castShadow = true;
  obstacle2.receiveShadow = true;
  scene.add(obstacle2);
  obstaclesArray.push(obstacle2);

  const wallGeometry = new THREE.BoxGeometry(10, 3, 1);
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: 0x664422,
    roughness: 0.8,
    metalness: 0.2
  });

  const wall = new THREE.Mesh(wallGeometry, wallMaterial);
  wall.position.set(0, 1.5, -12);
  wall.castShadow = true;
  wall.receiveShadow = true;
  scene.add(wall);
  obstaclesArray.push(wall);

  const rampGeometry = new THREE.BoxGeometry(6, 0.5, 4);
  const rampMaterial = new THREE.MeshStandardMaterial({
    color: 0x886633,
    roughness: 0.7,
    metalness: 0.2
  });

  const ramp = new THREE.Mesh(rampGeometry, rampMaterial);
  ramp.position.set(12, 0.5, 8);
  ramp.rotation.x = Math.PI * 0.1;
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  scene.add(ramp);
  obstaclesArray.push(ramp);

  return obstaclesArray;
}

export function createWaterBasin(scene) {
  const basinDepth = 0.5;
  const basinWallThickness = 0.5;
  const basinSize = 30;

  const basinMaterial = new THREE.MeshStandardMaterial({
    color: 0x333333,
    roughness: 0.6,
    metalness: 0.4
  });

  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(basinWallThickness, 2, basinSize),
    basinMaterial
  );
  leftWall.position.set(-basinSize / 2 - basinWallThickness / 2, basinDepth, 0);
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(
    new THREE.BoxGeometry(basinWallThickness, 2, basinSize),
    basinMaterial
  );
  rightWall.position.set(basinSize / 2 + basinWallThickness / 2, basinDepth, 0);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  const frontWall = new THREE.Mesh(
    new THREE.BoxGeometry(basinSize, 2, basinWallThickness),
    basinMaterial
  );
  frontWall.position.set(0, basinDepth, -basinSize / 2 - basinWallThickness / 2);
  frontWall.receiveShadow = true;
  scene.add(frontWall);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(basinSize, 2, basinWallThickness),
    basinMaterial
  );
  backWall.position.set(0, basinDepth, basinSize / 2 + basinWallThickness / 2);
  backWall.receiveShadow = true;
  scene.add(backWall);

  return { basinSize, basinDepth };
}

export function createWaterfall(scene, position, height, width) {
  const waterfallGroup = new THREE.Group();

  const cliffGeometry = new THREE.BoxGeometry(width, height, 3);
  const cliffMaterial = new THREE.MeshStandardMaterial({
    color: 0x4a4a4a,
    roughness: 0.9
  });

  const cliff = new THREE.Mesh(cliffGeometry, cliffMaterial);
  cliff.position.set(position.x, position.y + height / 2, position.z);
  cliff.castShadow = true;
  waterfallGroup.add(cliff);

  const poolGeometry = new THREE.CylinderGeometry(width * 0.6, width * 0.8, 1, 32);
  const poolMaterial = new THREE.MeshStandardMaterial({
    color: 0x00bfff,
    transparent: true,
    opacity: 0.6
  });

  const pool = new THREE.Mesh(poolGeometry, poolMaterial);
  pool.position.set(position.x, 0.5, position.z + width / 2 + 1);
  pool.receiveShadow = true;
  waterfallGroup.add(pool);

  scene.add(waterfallGroup);

  return waterfallGroup;
}

export function createDrain(scene, position, radius) {
  const drainGeometry = new THREE.CylinderGeometry(radius, radius * 0.8, 0.5, 32);
  const drainMaterial = new THREE.MeshStandardMaterial({
    color: 0x222222,
    roughness: 0.5,
    metalness: 0.8
  });

  const drain = new THREE.Mesh(drainGeometry, drainMaterial);
  drain.position.copy(position);
  drain.position.y = 0.25;
  scene.add(drain);

  return drain;
}
// A spinning cube on a grey floor, used to check the ASCII engine.
// Temporary: the lakeside scene replaces it in Phase 2.

import * as THREE from 'three';

export interface TestScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (dtSeconds: number) => void;
}

const CUBE_SIZE = 1.6;
const CUBE_CENTER = new THREE.Vector3(0, CUBE_SIZE / 2 + 0.1, 0);
// Radius of a sphere that holds the cube at any rotation.
const CUBE_RADIUS = (CUBE_SIZE * Math.sqrt(3)) / 2;
// The cube should take up about this share of the shorter screen side.
const SCREEN_SHARE = 1 / 3;
// Direction from the cube to the camera: in front and a little above.
const VIEW_DIR = new THREE.Vector3(0, 0.35, 1).normalize();

export function createTestCube(): TestScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);

  // Strong, fairly saturated cyan with no shine, so every face lands in the
  // cyan buckets instead of washing out to grey. Lambert shading has no
  // white highlight to pull the color toward grey.
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE),
    new THREE.MeshLambertMaterial({ color: 0x2fd0f0 }),
  );
  cube.position.copy(CUBE_CENTER);
  scene.add(cube);

  // Dark grey floor, dimmer than the cube so the cube stands out. Large
  // enough to reach the edges of the view from the pulled-back camera.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshLambertMaterial({ color: 0x4a4e53 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 3.5);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  // Place the camera so the cube fits in the middle third of the shorter
  // screen side. The ASCII renderer sets camera.aspect on resize, so this
  // re-fits whenever the window shape changes.
  let fittedAspect = -1;
  const fitCamera = (): void => {
    if (camera.aspect === fittedAspect) return;
    fittedAspect = camera.aspect;
    const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // On a tall, narrow screen the width is the tighter fit.
    const tanHalf = tanHalfV * Math.min(1, camera.aspect);
    const distance = CUBE_RADIUS / (SCREEN_SHARE * tanHalf);
    camera.position.copy(CUBE_CENTER).addScaledVector(VIEW_DIR, distance);
    camera.lookAt(CUBE_CENTER);
  };
  fitCamera();

  const update = (dt: number): void => {
    fitCamera();
    cube.rotation.x += dt * 0.5;
    cube.rotation.y += dt * 0.8;
  };

  return { scene, camera, update };
}

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { publishTitleContacts, clearTitleContacts } from './title-contact';

export default function SceneContacts() {
  const { gl } = useThree(), last = useRef(-Infinity);
  useEffect(() => () => clearTitleContacts(gl.domElement), [gl]);
  useFrame(({ scene, camera, clock }) => {
    if (clock.elapsedTime - last.current < .25) return;
    last.current = clock.elapsedTime;
    scene.updateMatrixWorld();camera.updateMatrixWorld();
    const meshes = [];
    scene.traverseVisible(object => {
      if (!object.isMesh || !object.geometry?.attributes.position) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      // Shader backdrops, clouds and SDF text do not fill their mesh geometry.
      if (materials.some(material => material.visible && material.opacity >= .15 && !material.isShaderMaterial && !material.wireframe)) meshes.push(object);
    });
    publishTitleContacts(gl.domElement, meshes, camera, 'object');
  });
  return null;
}

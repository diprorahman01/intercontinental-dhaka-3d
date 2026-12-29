"use client";
import { useTexture } from "@react-three/drei";
import { useThree, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as T from "three";

export function Panorama({ i, zoom, reset, onLoad }: any) {
  const texture = useTexture("/pano" + i + ".webp");
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.RepeatWrapping;
  texture.anisotropy = 4;
  const { camera, gl, invalidate } = useThree();
  const cam = camera as T.PerspectiveCamera;
  const motion = useRef({ yaw: 0, tilt: 0 }).current;
  useEffect(() => {
    const el = gl.domElement;
    let pointer = -1,
      x = 0,
      y = 0;
    const start = (e: PointerEvent) => {
      if (!e.isPrimary) return;
      pointer = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      el.setPointerCapture(pointer);
    };
    const move = (e: PointerEvent) => {
      if (pointer !== e.pointerId || !el.hasPointerCapture(pointer)) return;
      const sensitivity = (cam.fov * 0.018) / el.clientHeight;
      motion.yaw += (e.clientX - x) * sensitivity;
      motion.tilt = T.MathUtils.clamp(
        motion.tilt + (e.clientY - y) * sensitivity,
        -1.25,
        1.25,
      );
      x = e.clientX;
      y = e.clientY;
      invalidate();
    };
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointermove", move);
    onLoad(true);
    return () => {
      el.removeEventListener("pointerdown", start);
      el.removeEventListener("pointermove", move);
    };
  }, []);
  useEffect(() => {
    motion.yaw = 0;
    motion.tilt = i === 0 ? -0.12 : i === 1 ? 0.07 : -0.09;
    invalidate();
  }, [reset]);
  useEffect(() => invalidate(), [zoom]);
  useFrame(() => {
    cam.position.set(0, 0, 0);
    cam.rotation.set(motion.tilt, motion.yaw, 0, "YXZ");
    const f = Math.min(100, (cam.aspect < 1 ? 85 : 72) / zoom);
    cam.fov += 0.22 * (f - cam.fov);
    cam.updateProjectionMatrix();
    if (Math.abs(f - cam.fov) > 0.05) invalidate();
  });
  return (
    <mesh scale={[-1, 1, 1]} rotation={[0, -Math.PI / 2, 0]}>
      <sphereGeometry args={[40, 96, 64]} />
      <meshBasicMaterial
        side={T.BackSide}
        map={texture}
        toneMapped={false}
        onBeforeCompile={(shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <map_fragment>",
            `
         vec2 d = 1.0/vec2(textureSize(map,0));
         vec3 center = texture2D(map,vMapUv).rgb;
         vec3 sum=texture2D(map,vMapUv+vec2(d.x,0.)).rgb+texture2D(map,vMapUv-vec2(d.x,0.)).rgb
          +texture2D(map,vMapUv+vec2(0.,d.y)).rgb+texture2D(map,vMapUv-vec2(0.,d.y)).rgb;
         vec3 limit=.28*center+.004;
         diffuseColor.rgb*=max(vec3(0.),center+clamp(.82*(center-.25*sum),-limit,limit));`,
          );
        }}
      />
    </mesh>
  );
}

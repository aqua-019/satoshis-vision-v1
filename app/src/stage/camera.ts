import type { Cam, V3 } from "./types";

/** The camera of the mockups. It needs no engine, so a page may use it for labels over a Photo. */
export function Camera(o: Partial<Cam>): Cam {
  return { yaw: 0, pitch: 0, d: 1000, tx: 0, ty: 0, tz: 0, fov: 32, ox: 0, oy: 0, ...o };
}

export interface Lens {
  M: Float32Array;
  eye: V3;
  fpx: number;
  proj(x: number, y: number, z: number): [number, number, number] | null;
}

/** `zoom` enlarges the finished picture around its middle, as an <img> that is larger than its box does. */
export function camMat(cam: Cam, W: number, H: number, zoom = 1): Lens {
  const TF = Math.tan((cam.fov * Math.PI) / 360), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const eye: V3 = [cam.tx + cam.d * cp * sy, cam.ty + cam.d * sp, cam.tz + cam.d * cp * cy];
  const FW = [-cp * sy, -sp, -cp * cy], RT = [cy, 0, -sy], UP = [-sy * sp, cp, -cy * sp];
  const fy = 1 / TF, fx = (fy * H) / W, near = 2, far = cam.d * 8 + 8000, A = (far + near) / (near - far), B = (2 * far * near) / (near - far);
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], tr = -dot(RT, eye), tu = -dot(UP, eye), tf = dot(FW, eye);
  const M = new Float32Array(16), ox = cam.ox ?? 0, oy = cam.oy ?? 0;
  for (let j = 0; j < 4; j++) {
    const r = j < 3 ? RT[j] : tr, u = j < 3 ? UP[j] : tu, b = j < 3 ? -FW[j] : tf, w = -b;
    M[j * 4] = zoom * (fx * r + ox * w);
    M[j * 4 + 1] = zoom * (fy * u - oy * w);
    M[j * 4 + 2] = A * b + (j === 3 ? B : 0);
    M[j * 4 + 3] = w;
  }
  return {
    M,
    eye,
    fpx: (zoom * H) / (2 * TF),
    proj(x, y, z) {
      const w = M[3] * x + M[7] * y + M[11] * z + M[15];
      if (w < 1) return null;
      return [(((M[0] * x + M[4] * y + M[8] * z + M[12]) / w) * 0.5 + 0.5) * W, (0.5 - ((M[1] * x + M[5] * y + M[9] * z + M[13]) / w) * 0.5) * H, w];
    },
  };
}

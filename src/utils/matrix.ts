export type Matrix2x2 = [[number, number], [number, number]];
export type Vector2D = [number, number];

export const IDENTITY_MATRIX: Matrix2x2 = [
  [1, 0],
  [0, 1],
];

export function transformPoint(
  matrix: Matrix2x2,
  point: Vector2D
): Vector2D {
  const [x, y] = point;
  const [[a, b], [c, d]] = matrix;
  return [a * x + b * y, c * x + d * y];
}

export function multiplyMatrices(a: Matrix2x2, b: Matrix2x2): Matrix2x2 {
  return [
    [
      a[0][0] * b[0][0] + a[0][1] * b[1][0],
      a[0][0] * b[0][1] + a[0][1] * b[1][1],
    ],
    [
      a[1][0] * b[0][0] + a[1][1] * b[1][0],
      a[1][0] * b[0][1] + a[1][1] * b[1][1],
    ],
  ];
}

export function determinant(m: Matrix2x2): number {
  return m[0][0] * m[1][1] - m[0][1] * m[1][0];
}

export function inverse(m: Matrix2x2): Matrix2x2 | null {
  const det = determinant(m);
  if (Math.abs(det) < 1e-10) return null;
  const invDet = 1 / det;
  return [
    [m[1][1] * invDet, -m[0][1] * invDet],
    [-m[1][0] * invDet, m[0][0] * invDet],
  ];
}

export interface EigenResult {
  eigenvalues: [number, number] | [{ re: number; im: number }, { re: number; im: number }];
  eigenvectors: [Vector2D, Vector2D] | null;
  isComplex: boolean;
}

export function computeEigen(m: Matrix2x2): EigenResult {
  const a = m[0][0], b = m[0][1], c = m[1][0], d = m[1][1];
  const trace = a + d;
  const det = a * d - b * c;
  const discriminant = trace * trace - 4 * det;

  if (discriminant >= 0) {
    const sqrtDisc = Math.sqrt(discriminant);
    const lambda1 = (trace + sqrtDisc) / 2;
    const lambda2 = (trace - sqrtDisc) / 2;

    const getEigenvector = (lambda: number): Vector2D => {
      if (Math.abs(b) > 1e-10) {
        return [b, lambda - a];
      } else if (Math.abs(c) > 1e-10) {
        return [lambda - d, c];
      } else {
        if (Math.abs(lambda - a) < 1e-10) return [1, 0];
        if (Math.abs(lambda - d) < 1e-10) return [0, 1];
        return [1, 0];
      }
    };

    const v1 = getEigenvector(lambda1);
    const v2 = getEigenvector(lambda2);

    const normalize = (v: Vector2D): Vector2D => {
      const len = Math.sqrt(v[0] * v[0] + v[1] * v[1]);
      return len > 1e-10 ? [v[0] / len, v[1] / len] : v;
    };

    return {
      eigenvalues: [lambda1, lambda2],
      eigenvectors: [normalize(v1), normalize(v2)],
      isComplex: false,
    };
  } else {
    const realPart = trace / 2;
    const imagPart = Math.sqrt(-discriminant) / 2;
    return {
      eigenvalues: [
        { re: realPart, im: imagPart },
        { re: realPart, im: -imagPart },
      ],
      eigenvectors: null,
      isComplex: true,
    };
  }
}

export type SolutionType = 'unique' | 'none' | 'infinite';

export interface LinearSystemResult {
  type: SolutionType;
  solution?: Vector2D;
  nullSpace?: Vector2D;
  particularSolution?: Vector2D;
}

export function solveLinearSystem(A: Matrix2x2, y: Vector2D): LinearSystemResult {
  const det = determinant(A);
  const [y1, y2] = y;

  if (Math.abs(det) > 1e-10) {
    const invA = inverse(A)!;
    const x: Vector2D = [
      invA[0][0] * y1 + invA[0][1] * y2,
      invA[1][0] * y1 + invA[1][1] * y2,
    ];
    return { type: 'unique', solution: x };
  }

  const [[a, b], [c, d]] = A;
  
  const row1Zero = Math.abs(a) < 1e-10 && Math.abs(b) < 1e-10;
  const row2Zero = Math.abs(c) < 1e-10 && Math.abs(d) < 1e-10;

  if (row1Zero && row2Zero) {
    if (Math.abs(y1) < 1e-10 && Math.abs(y2) < 1e-10) {
      return { type: 'infinite', nullSpace: [1, 0], particularSolution: [0, 0] };
    }
    return { type: 'none' };
  }

  let pivotRow = row1Zero ? 1 : 0;
  const [pa, pb] = pivotRow === 0 ? [a, b] : [c, d];
  const py = pivotRow === 0 ? y1 : y2;
  const [oa, ob] = pivotRow === 0 ? [c, d] : [a, b];
  const oy = pivotRow === 0 ? y2 : y1;

  if (Math.abs(pa) > 1e-10) {
    const factor = oa / pa;
    const newB = ob - factor * pb;
    const newY = oy - factor * py;

    if (Math.abs(newB) < 1e-10) {
      if (Math.abs(newY) < 1e-10) {
        const nullSpace: Vector2D = [-pb / pa, 1];
        const particular: Vector2D = [py / pa, 0];
        return { type: 'infinite', nullSpace, particularSolution: particular };
      }
      return { type: 'none' };
    }
  } else if (Math.abs(pb) > 1e-10) {
    const factor = ob / pb;
    const newA = oa - factor * pa;
    const newY = oy - factor * py;

    if (Math.abs(newA) < 1e-10) {
      if (Math.abs(newY) < 1e-10) {
        const nullSpace: Vector2D = [1, 0];
        const particular: Vector2D = [0, py / pb];
        return { type: 'infinite', nullSpace, particularSolution: particular };
      }
      return { type: 'none' };
    }
  }

  return { type: 'none' };
}

export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

export function lerpMatrix(
  start: Matrix2x2,
  end: Matrix2x2,
  t: number
): Matrix2x2 {
  return [
    [lerp(start[0][0], end[0][0], t), lerp(start[0][1], end[0][1], t)],
    [lerp(start[1][0], end[1][0], t), lerp(start[1][1], end[1][1], t)],
  ];
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function getBasisVectors(matrix: Matrix2x2): {
  i: Vector2D;
  j: Vector2D;
} {
  return {
    i: [matrix[0][0], matrix[1][0]],
    j: [matrix[0][1], matrix[1][1]],
  };
}

export interface TransformStep {
  id: string;
  name: string;
  matrix: Matrix2x2;
}

export const PRESET_MATRICES: { name: string; matrix: Matrix2x2 }[] = [
  { name: 'Rotate 90°', matrix: [[0, -1], [1, 0]] },
  { name: 'Rotate 45°', matrix: [[0.707, -0.707], [0.707, 0.707]] },
  { name: 'Rotate -45°', matrix: [[0.707, 0.707], [-0.707, 0.707]] },
  { name: 'Scale 2×', matrix: [[2, 0], [0, 2]] },
  { name: 'Scale 0.5×', matrix: [[0.5, 0], [0, 0.5]] },
  { name: 'Shear X', matrix: [[1, 1], [0, 1]] },
  { name: 'Shear Y', matrix: [[1, 0], [1, 1]] },
  { name: 'Flip X', matrix: [[1, 0], [0, -1]] },
  { name: 'Flip Y', matrix: [[-1, 0], [0, 1]] },
  { name: 'Squeeze', matrix: [[2, 0], [0, 0.5]] },
];

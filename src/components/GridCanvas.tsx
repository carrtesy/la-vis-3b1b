import { useRef, useEffect, useCallback } from 'react';
import type { Matrix2x2, Vector2D, EigenResult, LinearSystemResult } from '../utils/matrix';
import { transformPoint, getBasisVectors } from '../utils/matrix';
import type { ViewMode } from '../App';

interface GridCanvasProps {
  matrix: Matrix2x2;
  customVectors: Vector2D[];
  width: number;
  height: number;
  viewMode: ViewMode;
  eigenData: { matrix: Matrix2x2; result: EigenResult } | null;
  systemData: { matrix: Matrix2x2; target: Vector2D; result: LinearSystemResult } | null;
}

const GRID_COLOR = '#3a3a5c';
const TRANSFORMED_GRID_COLOR = '#5a5a8c';
const AXIS_COLOR = '#666688';
const I_VECTOR_COLOR = '#00ff88';
const J_VECTOR_COLOR = '#ff6b6b';
const CUSTOM_VECTOR_COLORS = ['#ffcc00', '#00ccff', '#ff66ff', '#66ff66', '#ff9966', '#cc99ff'];
const EIGEN_COLORS = ['#ff00ff', '#00ffff'];
const EIGEN_SPAN_COLOR = '#ffff00';
const SOLUTION_COLOR = '#ffff00';
const TARGET_COLOR = '#ff8800';

export function GridCanvas({ 
  matrix, 
  customVectors,
  width, 
  height,
  viewMode,
  eigenData,
  systemData,
}: GridCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const unitSize = Math.min(width, height) / 10;

  const worldToScreen = useCallback((point: Vector2D): Vector2D => {
    const centerX = width / 2;
    const centerY = height / 2;
    return [
      centerX + point[0] * unitSize,
      centerY - point[1] * unitSize,
    ];
  }, [width, height, unitSize]);

  const drawArrow = useCallback((
    ctx: CanvasRenderingContext2D,
    from: Vector2D,
    to: Vector2D,
    color: string,
    lineWidth: number = 3
  ) => {
    const [fromX, fromY] = worldToScreen(from);
    const [toX, toY] = worldToScreen(to);
    
    const dx = toX - fromX;
    const dy = toY - fromY;
    const length = Math.sqrt(dx * dx + dy * dy);
    if (length < 1) return;

    const headLength = Math.min(12, length * 0.3);
    const angle = Math.atan2(dy, dx);

    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.moveTo(toX, toY);
    ctx.lineTo(
      toX - headLength * Math.cos(angle - Math.PI / 6),
      toY - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      toX - headLength * Math.cos(angle + Math.PI / 6),
      toY - headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
  }, [worldToScreen]);

  const drawLine = useCallback((
    ctx: CanvasRenderingContext2D,
    direction: Vector2D,
    color: string,
    lineWidth: number = 2,
    dashPattern: number[] = []
  ) => {
    const len = Math.sqrt(direction[0] * direction[0] + direction[1] * direction[1]);
    if (len < 1e-10) return;
    
    const dx = direction[0] / len;
    const dy = direction[1] / len;
    const extent = 20;
    
    const start: Vector2D = [-dx * extent, -dy * extent];
    const end: Vector2D = [dx * extent, dy * extent];
    const [startX, startY] = worldToScreen(start);
    const [endX, endY] = worldToScreen(end);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    if (dashPattern.length > 0) ctx.setLineDash(dashPattern);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.restore();
  }, [worldToScreen]);

  const drawGrid = useCallback((
    ctx: CanvasRenderingContext2D,
    currentMatrix: Matrix2x2,
    color: string,
    alpha: number = 1
  ) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;

    const gridRange = 15;

    for (let i = -gridRange; i <= gridRange; i++) {
      const start = transformPoint(currentMatrix, [-gridRange, i]);
      const end = transformPoint(currentMatrix, [gridRange, i]);
      const [startX, startY] = worldToScreen(start);
      const [endX, endY] = worldToScreen(end);

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }

    for (let i = -gridRange; i <= gridRange; i++) {
      const start = transformPoint(currentMatrix, [i, -gridRange]);
      const end = transformPoint(currentMatrix, [i, gridRange]);
      const [startX, startY] = worldToScreen(start);
      const [endX, endY] = worldToScreen(end);

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }

    ctx.restore();
  }, [worldToScreen]);

  const drawAxes = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = AXIS_COLOR;
    ctx.lineWidth = 2;

    const [originX, originY] = worldToScreen([0, 0]);
    
    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(width, originY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, height);
    ctx.stroke();
  }, [worldToScreen, width, height]);

  const drawBasisVectors = useCallback((
    ctx: CanvasRenderingContext2D,
    currentMatrix: Matrix2x2
  ) => {
    const { i, j } = getBasisVectors(currentMatrix);

    drawArrow(ctx, [0, 0], i, I_VECTOR_COLOR, 4);
    drawArrow(ctx, [0, 0], j, J_VECTOR_COLOR, 4);

    const [iScreenX, iScreenY] = worldToScreen(i);
    const [jScreenX, jScreenY] = worldToScreen(j);

    ctx.font = 'bold 14px monospace';
    
    ctx.fillStyle = I_VECTOR_COLOR;
    ctx.fillText(`î [${i[0].toFixed(2)}, ${i[1].toFixed(2)}]`, iScreenX + 10, iScreenY - 10);
    
    ctx.fillStyle = J_VECTOR_COLOR;
    ctx.fillText(`ĵ [${j[0].toFixed(2)}, ${j[1].toFixed(2)}]`, jScreenX + 10, jScreenY - 10);
  }, [drawArrow, worldToScreen]);

  const drawCustomVectors = useCallback((
    ctx: CanvasRenderingContext2D,
    vectors: Vector2D[],
    currentMatrix: Matrix2x2
  ) => {
    vectors.forEach((v, idx) => {
      const transformed = transformPoint(currentMatrix, v);
      const color = CUSTOM_VECTOR_COLORS[idx % CUSTOM_VECTOR_COLORS.length];
      
      drawArrow(ctx, [0, 0], transformed, color, 3);

      const [screenX, screenY] = worldToScreen(transformed);
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = color;
      ctx.fillText(
        `v${idx + 1} [${transformed[0].toFixed(2)}, ${transformed[1].toFixed(2)}]`,
        screenX + 10,
        screenY - 10
      );
    });
  }, [drawArrow, worldToScreen]);

  const drawOrigin = useCallback((ctx: CanvasRenderingContext2D) => {
    const [originX, originY] = worldToScreen([0, 0]);
    
    ctx.beginPath();
    ctx.fillStyle = '#ffffff';
    ctx.arc(originX, originY, 5, 0, Math.PI * 2);
    ctx.fill();
  }, [worldToScreen]);

  const drawEigenVisualization = useCallback((
    ctx: CanvasRenderingContext2D,
    data: { matrix: Matrix2x2; result: EigenResult },
    currentMatrix: Matrix2x2
  ) => {
    const { result } = data;

    if (result.isComplex) {
      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = '#ff6666';
      ctx.fillText('Complex eigenvalues - no real eigenvectors', 20, height - 60);
      const [ev1, ev2] = result.eigenvalues as [{ re: number; im: number }, { re: number; im: number }];
      ctx.fillStyle = '#888';
      ctx.font = '14px monospace';
      ctx.fillText(`λ₁ = ${ev1.re.toFixed(2)} + ${ev1.im.toFixed(2)}i`, 20, height - 35);
      ctx.fillText(`λ₂ = ${ev2.re.toFixed(2)} - ${Math.abs(ev2.im).toFixed(2)}i`, 20, height - 15);
      return;
    }

    const [lambda1, lambda2] = result.eigenvalues as [number, number];
    const [v1, v2] = result.eigenvectors!;

    const transformedV1 = transformPoint(currentMatrix, v1);
    const transformedV2 = transformPoint(currentMatrix, v2);

    drawLine(ctx, transformedV1, EIGEN_SPAN_COLOR, 3, [3, 5]);
    drawArrow(ctx, [0, 0], [transformedV1[0] * 2, transformedV1[1] * 2], EIGEN_COLORS[0], 4);
    
    if (Math.abs(lambda1 - lambda2) > 1e-6) {
      drawLine(ctx, transformedV2, EIGEN_SPAN_COLOR, 3, [3, 5]);
      drawArrow(ctx, [0, 0], [transformedV2[0] * 2, transformedV2[1] * 2], EIGEN_COLORS[1], 4);
    }

    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = EIGEN_COLORS[0];
    const [v1x, v1y] = worldToScreen([transformedV1[0] * 2.5, transformedV1[1] * 2.5]);
    ctx.fillText(`λ₁=${lambda1.toFixed(2)}`, v1x + 10, v1y - 10);

    if (Math.abs(lambda1 - lambda2) > 1e-6) {
      ctx.fillStyle = EIGEN_COLORS[1];
      const [v2x, v2y] = worldToScreen([transformedV2[0] * 2.5, transformedV2[1] * 2.5]);
      ctx.fillText(`λ₂=${lambda2.toFixed(2)}`, v2x + 10, v2y - 10);
    }

    ctx.font = '13px monospace';
    ctx.fillStyle = '#888';
    ctx.fillText('Eigenvector spans shown as infinite lines', 20, height - 40);
    ctx.fillText('Vectors on these lines only scale, not rotate', 20, height - 20);
  }, [drawArrow, drawLine, worldToScreen, height]);

  const drawSystemVisualization = useCallback((
    ctx: CanvasRenderingContext2D,
    data: { matrix: Matrix2x2; target: Vector2D; result: LinearSystemResult },
    currentMatrix: Matrix2x2
  ) => {
    const { target, result } = data;

    drawArrow(ctx, [0, 0], target, TARGET_COLOR, 4);
    const [targetX, targetY] = worldToScreen(target);
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = TARGET_COLOR;
    ctx.fillText(`y [${target[0].toFixed(2)}, ${target[1].toFixed(2)}]`, targetX + 10, targetY - 10);

    ctx.font = '14px monospace';
    
    if (result.type === 'unique') {
      const x = result.solution!;
      const transformedX = transformPoint(currentMatrix, x);
      
      ctx.save();
      ctx.strokeStyle = SOLUTION_COLOR;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.globalAlpha = 0.5;
      const [ox, oy] = worldToScreen(x);
      const [tx, ty] = worldToScreen(transformedX);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();

      drawArrow(ctx, [0, 0], x, SOLUTION_COLOR, 3);
      const [solX, solY] = worldToScreen(x);
      ctx.fillStyle = SOLUTION_COLOR;
      ctx.fillText(`x [${x[0].toFixed(2)}, ${x[1].toFixed(2)}]`, solX + 10, solY - 10);

      drawArrow(ctx, [0, 0], transformedX, '#88ff88', 3);
      const [txScreen, tyScreen] = worldToScreen(transformedX);
      ctx.fillStyle = '#88ff88';
      ctx.fillText(`Ax [${transformedX[0].toFixed(2)}, ${transformedX[1].toFixed(2)}]`, txScreen + 10, tyScreen + 20);
      
      ctx.fillStyle = '#00ff88';
      ctx.fillText('Unique solution: Ax = y', 20, height - 20);
    } else if (result.type === 'none') {
      ctx.fillStyle = '#ff6666';
      ctx.fillText('No solution exists: y is not in the column space of A', 20, height - 20);
    } else if (result.type === 'infinite') {
      const nullVec = result.nullSpace!;
      const particular = result.particularSolution!;

      const transformedNull = transformPoint(currentMatrix, nullVec);
      drawLine(ctx, transformedNull, '#666', 2, [8, 4]);
      
      const transformedParticular = transformPoint(currentMatrix, particular);
      const lineStart: Vector2D = [
        transformedParticular[0] - transformedNull[0] * 10,
        transformedParticular[1] - transformedNull[1] * 10,
      ];
      const lineEnd: Vector2D = [
        transformedParticular[0] + transformedNull[0] * 10,
        transformedParticular[1] + transformedNull[1] * 10,
      ];
      const [lsx, lsy] = worldToScreen(lineStart);
      const [lex, ley] = worldToScreen(lineEnd);
      
      ctx.save();
      ctx.strokeStyle = SOLUTION_COLOR;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(lsx, lsy);
      ctx.lineTo(lex, ley);
      ctx.stroke();
      ctx.restore();

      drawArrow(ctx, [0, 0], particular, SOLUTION_COLOR, 3);
      const [px, py] = worldToScreen(particular);
      ctx.fillStyle = SOLUTION_COLOR;
      ctx.fillText(`particular [${particular[0].toFixed(2)}, ${particular[1].toFixed(2)}]`, px + 10, py - 10);

      ctx.fillStyle = '#00ccff';
      ctx.fillText('Infinite solutions: x = particular + t·nullspace', 20, height - 20);
    }
  }, [drawArrow, drawLine, worldToScreen, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, width, height);

    drawGrid(ctx, [[1, 0], [0, 1]], GRID_COLOR, 0.3);
    drawGrid(ctx, matrix, TRANSFORMED_GRID_COLOR, 0.8);
    drawAxes(ctx);

    drawBasisVectors(ctx, matrix);

    if (viewMode === 'transform') {
      drawCustomVectors(ctx, customVectors, matrix);
    } else if (viewMode === 'eigen' && eigenData) {
      drawEigenVisualization(ctx, eigenData, matrix);
    } else if (viewMode === 'system' && systemData) {
      drawSystemVisualization(ctx, systemData, matrix);
    }

    drawOrigin(ctx);
  }, [matrix, customVectors, width, height, viewMode, eigenData, systemData, drawGrid, drawAxes, drawBasisVectors, drawCustomVectors, drawOrigin, drawEigenVisualization, drawSystemVisualization]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        display: 'block',
        background: '#1a1a2e',
      }}
    />
  );
}

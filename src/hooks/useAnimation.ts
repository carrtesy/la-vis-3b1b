import { useCallback, useRef, useState } from 'react';
import type { Matrix2x2 } from '../utils/matrix';
import { IDENTITY_MATRIX, lerpMatrix, easeInOutCubic, multiplyMatrices } from '../utils/matrix';

interface UseAnimationOptions {
  duration?: number;
}

interface UseAnimationReturn {
  currentMatrix: Matrix2x2;
  isAnimating: boolean;
  currentStepIndex: number;
  animateChain: (matrices: Matrix2x2[]) => void;
  animateTo: (matrix: Matrix2x2) => void;
  reset: () => void;
}

export function useAnimation(options: UseAnimationOptions = {}): UseAnimationReturn {
  const { duration = 1200 } = options;
  
  const [currentMatrix, setCurrentMatrix] = useState<Matrix2x2>(IDENTITY_MATRIX);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  
  const animationRef = useRef<number | null>(null);

  const animateSingleStep = useCallback((
    fromMatrix: Matrix2x2,
    toMatrix: Matrix2x2,
    onComplete: () => void
  ) => {
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const rawProgress = Math.min(elapsed / duration, 1);
      const easedProgress = easeInOutCubic(rawProgress);

      const interpolatedMatrix = lerpMatrix(fromMatrix, toMatrix, easedProgress);
      setCurrentMatrix(interpolatedMatrix);

      if (rawProgress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setCurrentMatrix(toMatrix);
        onComplete();
      }
    };

    animationRef.current = requestAnimationFrame(animate);
  }, [duration]);

  const animateChain = useCallback((matrices: Matrix2x2[]) => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    if (matrices.length === 0) return;

    setIsAnimating(true);
    setCurrentStepIndex(0);

    let stepIndex = 0;
    let accumulatedMatrix: Matrix2x2 = IDENTITY_MATRIX;

    const runNextStep = () => {
      if (stepIndex >= matrices.length) {
        setIsAnimating(false);
        setCurrentStepIndex(-1);
        return;
      }

      const targetMatrix = multiplyMatrices(matrices[stepIndex], accumulatedMatrix);
      setCurrentStepIndex(stepIndex);

      animateSingleStep(accumulatedMatrix, targetMatrix, () => {
        accumulatedMatrix = targetMatrix;
        stepIndex++;
        
        if (stepIndex < matrices.length) {
          setTimeout(runNextStep, 300);
        } else {
          setIsAnimating(false);
          setCurrentStepIndex(-1);
        }
      });
    };

    runNextStep();
  }, [animateSingleStep]);

  const animateTo = useCallback((matrix: Matrix2x2) => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    setIsAnimating(true);
    setCurrentStepIndex(-1);

    animateSingleStep(IDENTITY_MATRIX, matrix, () => {
      setIsAnimating(false);
    });
  }, [animateSingleStep]);

  const reset = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    
    const startMatrix = currentMatrix;
    setIsAnimating(true);
    setCurrentStepIndex(-1);
    
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const rawProgress = Math.min(elapsed / duration, 1);
      const easedProgress = easeInOutCubic(rawProgress);

      const interpolatedMatrix = lerpMatrix(startMatrix, IDENTITY_MATRIX, easedProgress);
      setCurrentMatrix(interpolatedMatrix);

      if (rawProgress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setCurrentMatrix(IDENTITY_MATRIX);
        setIsAnimating(false);
        animationRef.current = null;
      }
    };

    animationRef.current = requestAnimationFrame(animate);
  }, [currentMatrix, duration]);

  return {
    currentMatrix,
    isAnimating,
    currentStepIndex,
    animateChain,
    animateTo,
    reset,
  };
}

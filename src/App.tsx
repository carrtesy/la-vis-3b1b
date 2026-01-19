import { useState, useEffect, useCallback } from 'react';
import { GridCanvas } from './components/GridCanvas';
import { ControlPanel } from './components/ControlPanel';
import { useAnimation } from './hooks/useAnimation';
import type { Vector2D, Matrix2x2, EigenResult, LinearSystemResult } from './utils/matrix';
import './App.css';

export type ViewMode = 'transform' | 'eigen' | 'system';

function App() {
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [customVectors, setCustomVectors] = useState<Vector2D[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('transform');
  const [eigenData, setEigenData] = useState<{ matrix: Matrix2x2; result: EigenResult } | null>(null);
  const [systemData, setSystemData] = useState<{ matrix: Matrix2x2; target: Vector2D; result: LinearSystemResult } | null>(null);
  
  const { currentMatrix, isAnimating, currentStepIndex, animateChain, animateTo, reset } = useAnimation({
    duration: 1200,
  });

  useEffect(() => {
    const handleResize = () => {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleVectorsChange = useCallback((vectors: Vector2D[]) => {
    setCustomVectors(vectors);
  }, []);

  const handleEigenCompute = useCallback((data: { matrix: Matrix2x2; result: EigenResult } | null) => {
    setEigenData(data);
    if (data) {
      animateTo(data.matrix);
    }
  }, [animateTo]);

  const handleSystemSolve = useCallback((data: { matrix: Matrix2x2; target: Vector2D; result: LinearSystemResult } | null) => {
    setSystemData(data);
    if (data) {
      animateTo(data.matrix);
    }
  }, [animateTo]);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    reset();
    setEigenData(null);
    setSystemData(null);
  }, [reset]);

  return (
    <div className="app">
      <GridCanvas
        matrix={currentMatrix}
        customVectors={viewMode === 'transform' ? customVectors : []}
        width={dimensions.width}
        height={dimensions.height}
        viewMode={viewMode}
        eigenData={eigenData}
        systemData={systemData}
      />
      
      <div className="title-overlay">
        <h1>Linear Algebra Visualizer</h1>
        <p className="credit">made by <a href="https://github.com/carrtesy" target="_blank" rel="noopener noreferrer">carrtesy</a>, inspired by 3Blue1Brown</p>
      </div>

      <div className="legend-overlay">
        <span className="legend-item">
          <span className="dot green" />
          î (first column)
        </span>
        <span className="legend-item">
          <span className="dot red" />
          ĵ (second column)
        </span>
        {viewMode === 'transform' && customVectors.length > 0 && (
          <span className="legend-item">
            <span className="dot yellow" />
            custom vectors
          </span>
        )}
        {viewMode === 'eigen' && (
          <>
            <span className="legend-item">
              <span className="dot magenta" />
              eigenvector 1
            </span>
            <span className="legend-item">
              <span className="dot cyan" />
              eigenvector 2
            </span>
            <span className="legend-item">
              <span className="dot" style={{ backgroundColor: '#ffff00' }} />
              eigenvector span
            </span>
          </>
        )}
        {viewMode === 'system' && (
          <>
            <span className="legend-item">
              <span className="dot orange" />
              target y
            </span>
            <span className="legend-item">
              <span className="dot yellow" />
              solution x
            </span>
          </>
        )}
      </div>

      <ControlPanel
        onApplyChain={animateChain}
        onReset={reset}
        onVectorsChange={handleVectorsChange}
        isAnimating={isAnimating}
        currentStepIndex={currentStepIndex}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        onEigenDataChange={handleEigenCompute}
        onSystemDataChange={handleSystemSolve}
        currentMatrix={currentMatrix}
      />
    </div>
  );
}

export default App;

import { useState, useCallback, useMemo } from 'react';
import type { Matrix2x2, Vector2D, TransformStep, EigenResult, LinearSystemResult } from '../utils/matrix';
import { PRESET_MATRICES, computeEigen, solveLinearSystem } from '../utils/matrix';
import type { ViewMode } from '../App';

interface ControlPanelProps {
  onApplyChain: (matrices: Matrix2x2[]) => void;
  onReset: () => void;
  onVectorsChange: (vectors: Vector2D[]) => void;
  isAnimating: boolean;
  currentStepIndex: number;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onEigenDataChange: (data: { matrix: Matrix2x2; result: EigenResult } | null) => void;
  onSystemDataChange: (data: { matrix: Matrix2x2; target: Vector2D; result: LinearSystemResult } | null) => void;
  currentMatrix: Matrix2x2;
}

let stepIdCounter = 0;

function MatrixBracket({ matrix, small = false, label }: { matrix: Matrix2x2; small?: boolean; label?: string }) {
  const fontSize = small ? '11px' : '12px';
  const cellWidth = small ? '40px' : '50px';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      {label && (
        <span style={{ color: '#00ff88', fontFamily: 'monospace', fontSize: '12px', marginRight: '4px' }}>
          {label} =
        </span>
      )}
      <span style={{ fontSize: small ? '28px' : '36px', color: '#888', fontWeight: 100 }}>[</span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <span style={{ color: '#00ccff', fontFamily: 'monospace', fontSize, width: cellWidth, textAlign: 'center' }}>
            {matrix[0][0].toFixed(2)}
          </span>
          <span style={{ color: '#00ccff', fontFamily: 'monospace', fontSize, width: cellWidth, textAlign: 'center' }}>
            {matrix[0][1].toFixed(2)}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <span style={{ color: '#00ccff', fontFamily: 'monospace', fontSize, width: cellWidth, textAlign: 'center' }}>
            {matrix[1][0].toFixed(2)}
          </span>
          <span style={{ color: '#00ccff', fontFamily: 'monospace', fontSize, width: cellWidth, textAlign: 'center' }}>
            {matrix[1][1].toFixed(2)}
          </span>
        </div>
      </div>
      <span style={{ fontSize: small ? '28px' : '36px', color: '#888', fontWeight: 100 }}>]</span>
    </div>
  );
}

export function ControlPanel({
  onApplyChain,
  onReset,
  onVectorsChange,
  isAnimating,
  currentStepIndex,
  viewMode,
  onViewModeChange,
  onEigenDataChange,
  onSystemDataChange,
  currentMatrix,
}: ControlPanelProps) {
  void currentMatrix;
  const [isOpen, setIsOpen] = useState(true);
  const [transformChain, setTransformChain] = useState<TransformStep[]>([]);
  const [expandedStepId, setExpandedStepId] = useState<string | null>(null);
  const [customMatrix, setCustomMatrix] = useState({ a: '1', b: '0', c: '0', d: '1' });
  const [vectors, setVectors] = useState<{ x: string; y: string }[]>([]);
  
  const [eigenMatrix, setEigenMatrix] = useState({ a: '2', b: '1', c: '1', d: '2' });
  const [systemMatrix, setSystemMatrix] = useState({ a: '1', b: '2', c: '3', d: '4' });
  const [systemTarget, setSystemTarget] = useState({ x: '5', y: '6' });

  const addToChain = useCallback((name: string, matrix: Matrix2x2) => {
    const newStep: TransformStep = {
      id: `step-${++stepIdCounter}`,
      name,
      matrix,
    };
    setTransformChain(prev => [...prev, newStep]);
  }, []);

  const removeFromChain = useCallback((id: string) => {
    setTransformChain(prev => prev.filter(step => step.id !== id));
    if (expandedStepId === id) setExpandedStepId(null);
  }, [expandedStepId]);

  const clearChain = useCallback(() => {
    setTransformChain([]);
    setExpandedStepId(null);
  }, []);

  const toggleStepExpand = useCallback((id: string) => {
    setExpandedStepId(prev => prev === id ? null : id);
  }, []);

  const addCustomMatrix = useCallback(() => {
    const matrix: Matrix2x2 = [
      [parseFloat(customMatrix.a) || 0, parseFloat(customMatrix.b) || 0],
      [parseFloat(customMatrix.c) || 0, parseFloat(customMatrix.d) || 0],
    ];
    addToChain('Custom', matrix);
  }, [customMatrix, addToChain]);

  const applyChain = useCallback(() => {
    const matrices = transformChain.map(s => s.matrix);
    onApplyChain(matrices);
  }, [transformChain, onApplyChain]);

  const addVector = useCallback(() => {
    const newVectors = [...vectors, { x: '1', y: '1' }];
    setVectors(newVectors);
    const parsed: Vector2D[] = newVectors.map(v => [parseFloat(v.x) || 0, parseFloat(v.y) || 0]);
    onVectorsChange(parsed);
  }, [vectors, onVectorsChange]);

  const updateVector = useCallback((index: number, field: 'x' | 'y', value: string) => {
    const updated = [...vectors];
    updated[index] = { ...updated[index], [field]: value };
    setVectors(updated);
    const parsed: Vector2D[] = updated.map(v => [parseFloat(v.x) || 0, parseFloat(v.y) || 0]);
    onVectorsChange(parsed);
  }, [vectors, onVectorsChange]);

  const removeVector = useCallback((index: number) => {
    const updated = vectors.filter((_, i) => i !== index);
    setVectors(updated);
    const parsed: Vector2D[] = updated.map(v => [parseFloat(v.x) || 0, parseFloat(v.y) || 0]);
    onVectorsChange(parsed);
  }, [vectors, onVectorsChange]);

  const handleComputeEigen = useCallback(() => {
    const matrix: Matrix2x2 = [
      [parseFloat(eigenMatrix.a) || 0, parseFloat(eigenMatrix.b) || 0],
      [parseFloat(eigenMatrix.c) || 0, parseFloat(eigenMatrix.d) || 0],
    ];
    const result = computeEigen(matrix);
    onEigenDataChange({ matrix, result });
  }, [eigenMatrix, onEigenDataChange]);

  const handleSolveSystem = useCallback(() => {
    const matrix: Matrix2x2 = [
      [parseFloat(systemMatrix.a) || 0, parseFloat(systemMatrix.b) || 0],
      [parseFloat(systemMatrix.c) || 0, parseFloat(systemMatrix.d) || 0],
    ];
    const target: Vector2D = [
      parseFloat(systemTarget.x) || 0,
      parseFloat(systemTarget.y) || 0,
    ];
    const result = solveLinearSystem(matrix, target);
    onSystemDataChange({ matrix, target, result });
  }, [systemMatrix, systemTarget, onSystemDataChange]);


  const chainExpression = useMemo(() => {
    if (transformChain.length === 0 && vectors.length === 0) return null;
    return { chain: transformChain, vectors };
  }, [transformChain, vectors]);

  if (!isOpen) {
    return (
      <button style={styles.toggleButton} onClick={() => setIsOpen(true)}>
        ☰ Panel
      </button>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.headerTitle}>Controls</span>
        <button style={styles.closeButton} onClick={() => setIsOpen(false)}>×</button>
      </div>

      <div style={styles.tabBar}>
        <button
          style={{ ...styles.tabButton, ...(viewMode === 'transform' ? styles.tabActive : {}) }}
          onClick={() => onViewModeChange('transform')}
        >
          Transform
        </button>
        <button
          style={{ ...styles.tabButton, ...(viewMode === 'eigen' ? styles.tabActive : {}) }}
          onClick={() => onViewModeChange('eigen')}
        >
          Eigenvectors
        </button>
        <button
          style={{ ...styles.tabButton, ...(viewMode === 'system' ? styles.tabActive : {}) }}
          onClick={() => onViewModeChange('system')}
        >
          Ax = y
        </button>
      </div>

      <div style={styles.content}>
        {viewMode === 'transform' && (
          <>
            <div style={styles.section}>
              <h4 style={styles.sectionTitle}>Transform Chain</h4>
              
              {transformChain.length === 0 ? (
                <p style={styles.emptyText}>No transforms added yet</p>
              ) : (
                <div style={styles.chainList}>
                  {transformChain.map((step, idx) => (
                    <div key={step.id}>
                      <div 
                        style={{
                          ...styles.chainItem,
                          ...(currentStepIndex === idx ? styles.chainItemActive : {}),
                        }}
                      >
                        <span style={styles.chainIndex}>{idx + 1}</span>
                        <button
                          style={styles.chainName}
                          onClick={() => toggleStepExpand(step.id)}
                        >
                          {step.name}
                          <span style={styles.expandIcon}>
                            {expandedStepId === step.id ? '▼' : '▶'}
                          </span>
                        </button>
                        <button
                          style={styles.removeBtn}
                          onClick={() => removeFromChain(step.id)}
                          disabled={isAnimating}
                        >
                          ×
                        </button>
                      </div>
                      {expandedStepId === step.id && (
                        <div style={styles.matrixDisplay}>
                          <MatrixBracket matrix={step.matrix} small label={`A${idx + 1}`} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {chainExpression && (chainExpression.chain.length > 0 || chainExpression.vectors.length > 0) && (
                <div style={styles.expressionBox}>
                  <span style={styles.expressionLabel}>Operation:</span>
                  <div style={styles.expressionContent}>
                    {chainExpression.chain.length > 0 && (
                      <span style={styles.expressionText}>
                        {chainExpression.chain.map((s, i) => (
                          <span key={s.id}>
                            <span style={{ color: '#00ff88' }}>A</span>
                            <sub style={{ fontSize: '10px' }}>{chainExpression.chain.length - i}</sub>
                            {i < chainExpression.chain.length - 1 ? ' · ' : ''}
                          </span>
                        ))}
                      </span>
                    )}
                    {chainExpression.chain.length > 0 && chainExpression.vectors.length > 0 && (
                      <span style={styles.expressionText}> · </span>
                    )}
                    {chainExpression.vectors.length > 0 && (
                      <span style={styles.expressionText}>
                        <span style={{ color: '#ffcc00' }}>V</span>
                        <sub style={{ fontSize: '10px' }}>2×{chainExpression.vectors.length}</sub>
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div style={styles.chainActions}>
                <button
                  onClick={applyChain}
                  disabled={isAnimating || transformChain.length === 0}
                  style={{ ...styles.button, ...styles.applyButton }}
                >
                  ▶ Play Chain
                </button>
                <button
                  onClick={clearChain}
                  disabled={isAnimating}
                  style={{ ...styles.button, ...styles.clearButton }}
                >
                  Clear
                </button>
              <button
                onClick={onReset}
                disabled={isAnimating}
                style={{ ...styles.button, ...styles.resetButton }}
              >
                Reset
              </button>




              </div>
            </div>

            <div style={styles.section}>
              <h4 style={styles.sectionTitle}>Add Custom Matrix</h4>
              <div style={styles.customMatrixContainer}>
                <span style={styles.bracketLarge}>[</span>
                <div style={styles.customMatrixGrid}>
                  <input
                    type="number"
                    step="0.1"
                    value={customMatrix.a}
                    onChange={(e) => setCustomMatrix(prev => ({ ...prev, a: e.target.value }))}
                    style={styles.input}
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={customMatrix.b}
                    onChange={(e) => setCustomMatrix(prev => ({ ...prev, b: e.target.value }))}
                    style={styles.input}
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={customMatrix.c}
                    onChange={(e) => setCustomMatrix(prev => ({ ...prev, c: e.target.value }))}
                    style={styles.input}
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={customMatrix.d}
                    onChange={(e) => setCustomMatrix(prev => ({ ...prev, d: e.target.value }))}
                    style={styles.input}
                  />
                </div>
                <span style={styles.bracketLarge}>]</span>
              </div>
              <button
                onClick={addCustomMatrix}
                disabled={isAnimating}
                style={{ ...styles.button, ...styles.addButton, width: '100%' }}
              >
                + Add to Chain
              </button>
            </div>

            <div style={styles.section}>
              <h4 style={styles.sectionTitle}>Presets</h4>
              <div style={styles.presetGrid}>
                {PRESET_MATRICES.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => addToChain(preset.name, preset.matrix)}
                    disabled={isAnimating}
                    style={styles.presetButton}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div style={styles.section}>
              <h4 style={styles.sectionTitle}>
                Vectors to Transform
                {vectors.length > 0 && (
                  <span style={styles.matrixDim}> (2×{vectors.length} matrix)</span>
                )}
              </h4>
              
              {vectors.length === 0 ? (
                <p style={styles.emptyText}>Only î and ĵ are shown</p>
              ) : (
                <div style={styles.vectorMatrix}>
                  <div style={styles.vectorMatrixBracket}>[</div>
                  <div style={styles.vectorColumns}>
                    {vectors.map((v, idx) => (
                      <div key={idx} style={styles.vectorColumn}>
                        <input
                          type="number"
                          step="0.5"
                          value={v.x}
                          onChange={(e) => updateVector(idx, 'x', e.target.value)}
                          style={styles.vectorInput}
                        />
                        <input
                          type="number"
                          step="0.5"
                          value={v.y}
                          onChange={(e) => updateVector(idx, 'y', e.target.value)}
                          style={styles.vectorInput}
                        />
                        <button
                          style={styles.vectorRemoveBtn}
                          onClick={() => removeVector(idx)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <div style={styles.vectorMatrixBracket}>]</div>
                </div>
              )}
              
              <button
                onClick={addVector}
                style={{ ...styles.button, ...styles.addButton, width: '100%', marginTop: '8px' }}
              >
                + Add Vector
              </button>
            </div>
          </>
        )}

        {viewMode === 'eigen' && (
          <div style={styles.section}>
            <h4 style={styles.sectionTitle}>Eigenvector Analysis</h4>
            <p style={styles.helpText}>
              Find vectors that only scale (not rotate) under transformation.
              Av = λv where λ is the eigenvalue.
            </p>
            
            <div style={styles.customMatrixContainer}>
              <span style={styles.bracketLarge}>[</span>
              <div style={styles.customMatrixGrid}>
                <input
                  type="number"
                  step="0.1"
                  value={eigenMatrix.a}
                  onChange={(e) => setEigenMatrix(prev => ({ ...prev, a: e.target.value }))}
                  style={styles.input}
                />
                <input
                  type="number"
                  step="0.1"
                  value={eigenMatrix.b}
                  onChange={(e) => setEigenMatrix(prev => ({ ...prev, b: e.target.value }))}
                  style={styles.input}
                />
                <input
                  type="number"
                  step="0.1"
                  value={eigenMatrix.c}
                  onChange={(e) => setEigenMatrix(prev => ({ ...prev, c: e.target.value }))}
                  style={styles.input}
                />
                <input
                  type="number"
                  step="0.1"
                  value={eigenMatrix.d}
                  onChange={(e) => setEigenMatrix(prev => ({ ...prev, d: e.target.value }))}
                  style={styles.input}
                />
              </div>
              <span style={styles.bracketLarge}>]</span>
            </div>
            
            <div style={{ ...styles.chainActions, marginTop: '12px' }}>
              <button
                onClick={handleComputeEigen}
                style={{ ...styles.button, ...styles.applyButton, flex: 1 }}
              >
                Compute Eigenvectors
              </button>
              <button
                onClick={onReset}
                disabled={isAnimating}
                style={{ ...styles.button, ...styles.resetButton }}
              >
                Reset
              </button>
            </div>
          </div>
        )}

        {viewMode === 'system' && (
          <div style={styles.section}>
            <h4 style={styles.sectionTitle}>Solve Ax = y</h4>
            <p style={styles.helpText}>
              Find vector x such that when transformed by A, gives y.
              Solutions: unique, none, or infinitely many.
            </p>

            <div style={styles.systemRow}>
              <span style={styles.systemLabel}>A =</span>
              <div style={styles.customMatrixContainer}>
                <span style={styles.bracketMed}>[</span>
                <div style={styles.systemMatrixGrid}>
                  <input
                    type="number"
                    step="0.1"
                    value={systemMatrix.a}
                    onChange={(e) => setSystemMatrix(prev => ({ ...prev, a: e.target.value }))}
                    style={styles.inputSmall}
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={systemMatrix.b}
                    onChange={(e) => setSystemMatrix(prev => ({ ...prev, b: e.target.value }))}
                    style={styles.inputSmall}
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={systemMatrix.c}
                    onChange={(e) => setSystemMatrix(prev => ({ ...prev, c: e.target.value }))}
                    style={styles.inputSmall}
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={systemMatrix.d}
                    onChange={(e) => setSystemMatrix(prev => ({ ...prev, d: e.target.value }))}
                    style={styles.inputSmall}
                  />
                </div>
                <span style={styles.bracketMed}>]</span>
              </div>
            </div>

            <div style={styles.systemRow}>
              <span style={styles.systemLabel}>y =</span>
              <div style={styles.customMatrixContainer}>
                <span style={styles.bracketMed}>[</span>
                <div style={styles.vectorInputCol}>
                  <input
                    type="number"
                    step="0.5"
                    value={systemTarget.x}
                    onChange={(e) => setSystemTarget(prev => ({ ...prev, x: e.target.value }))}
                    style={styles.inputSmall}
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={systemTarget.y}
                    onChange={(e) => setSystemTarget(prev => ({ ...prev, y: e.target.value }))}
                    style={styles.inputSmall}
                  />
                </div>
                <span style={styles.bracketMed}>]</span>
              </div>
            </div>
            
            <div style={{ ...styles.chainActions, marginTop: '12px' }}>
              <button
                onClick={handleSolveSystem}
                style={{ ...styles.button, ...styles.applyButton, flex: 1 }}
              >
                Solve System
              </button>
              <button
                onClick={onReset}
                disabled={isAnimating}
                style={{ ...styles.button, ...styles.resetButton }}
              >
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'absolute',
    top: '20px',
    right: '20px',
    width: '320px',
    maxHeight: 'calc(100vh - 40px)',
    backgroundColor: 'rgba(26, 26, 46, 0.95)',
    borderRadius: '12px',
    boxShadow: '0 4px 30px rgba(0, 0, 0, 0.5)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    backdropFilter: 'blur(10px)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    borderBottom: '1px solid #3a3a5c',
  },
  headerTitle: {
    color: '#fff',
    fontWeight: 600,
    fontSize: '14px',
  },
  closeButton: {
    background: 'transparent',
    border: 'none',
    color: '#888',
    fontSize: '20px',
    cursor: 'pointer',
    padding: '0 4px',
  },
  toggleButton: {
    position: 'absolute',
    top: '20px',
    right: '20px',
    padding: '10px 16px',
    backgroundColor: 'rgba(26, 26, 46, 0.95)',
    border: 'none',
    borderRadius: '8px',
    color: '#fff',
    fontSize: '14px',
    cursor: 'pointer',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
  },
  tabBar: {
    display: 'flex',
    borderBottom: '1px solid #3a3a5c',
  },
  tabButton: {
    flex: 1,
    padding: '10px 8px',
    background: 'transparent',
    border: 'none',
    color: '#888',
    fontSize: '11px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  tabActive: {
    color: '#00ff88',
    borderBottom: '2px solid #00ff88',
    background: 'rgba(0, 255, 136, 0.1)',
  },
  content: {
    padding: '12px 16px',
    overflowY: 'auto',
    flex: 1,
  },
  section: {
    marginBottom: '20px',
  },
  sectionTitle: {
    margin: '0 0 10px 0',
    color: '#fff',
    fontSize: '13px',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
  },
  matrixDim: {
    color: '#888',
    fontWeight: 400,
    fontSize: '11px',
    marginLeft: '4px',
  },
  emptyText: {
    color: '#666',
    fontSize: '12px',
    fontStyle: 'italic',
    margin: '8px 0',
  },
  helpText: {
    color: '#888',
    fontSize: '11px',
    margin: '0 0 12px 0',
    lineHeight: 1.4,
  },
  chainList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    marginBottom: '10px',
  },
  chainItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 10px',
    backgroundColor: '#242444',
    borderRadius: '6px',
    border: '1px solid transparent',
  },
  chainItemActive: {
    borderColor: '#00ff88',
    backgroundColor: '#2a2a55',
  },
  chainIndex: {
    color: '#00ff88',
    fontWeight: 'bold',
    fontSize: '11px',
    width: '16px',
  },
  chainName: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    color: '#fff',
    fontSize: '12px',
    textAlign: 'left',
    cursor: 'pointer',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 0,
  },
  expandIcon: {
    fontSize: '8px',
    color: '#888',
  },
  removeBtn: {
    width: '20px',
    height: '20px',
    padding: 0,
    background: 'transparent',
    border: '1px solid #ff6b6b',
    borderRadius: '4px',
    color: '#ff6b6b',
    fontSize: '14px',
    cursor: 'pointer',
    lineHeight: 1,
  },
  matrixDisplay: {
    backgroundColor: '#1a1a3a',
    borderRadius: '4px',
    padding: '8px',
    margin: '4px 0 4px 24px',
    display: 'flex',
    justifyContent: 'center',
  },
  expressionBox: {
    backgroundColor: '#1a1a3a',
    borderRadius: '6px',
    padding: '10px',
    marginBottom: '10px',
  },
  expressionLabel: {
    color: '#888',
    fontSize: '10px',
    display: 'block',
    marginBottom: '4px',
  },
  expressionContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    flexWrap: 'wrap',
  },
  expressionText: {
    color: '#fff',
    fontFamily: 'monospace',
    fontSize: '14px',
  },
  chainActions: {
    display: 'flex',
    gap: '6px',
  },
  button: {
    padding: '8px 12px',
    fontSize: '11px',
    fontWeight: 'bold',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  applyButton: {
    backgroundColor: '#00ff88',
    color: '#1a1a2e',
    flex: 1,
  },
  addButton: {
    backgroundColor: '#00ccff',
    color: '#1a1a2e',
  },
  clearButton: {
    backgroundColor: '#555',
    color: '#fff',
  },
  resetButton: {
    backgroundColor: '#ff6b6b',
    color: '#1a1a2e',
  },
  customMatrixContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
  },
  bracketLarge: {
    fontSize: '48px',
    color: '#888',
    fontWeight: 100,
    lineHeight: 1,
  },
  bracketMed: {
    fontSize: '36px',
    color: '#888',
    fontWeight: 100,
    lineHeight: 1,
  },
  customMatrixGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '6px',
  },
  input: {
    width: '60px',
    height: '32px',
    textAlign: 'center',
    fontSize: '13px',
    border: '2px solid #3a3a5c',
    borderRadius: '6px',
    backgroundColor: '#242444',
    color: '#ffffff',
    outline: 'none',
  },
  inputSmall: {
    width: '50px',
    height: '28px',
    textAlign: 'center',
    fontSize: '12px',
    border: '2px solid #3a3a5c',
    borderRadius: '4px',
    backgroundColor: '#242444',
    color: '#ffffff',
    outline: 'none',
  },
  presetGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '4px',
  },
  presetButton: {
    padding: '6px 8px',
    fontSize: '10px',
    border: '1px solid #3a3a5c',
    borderRadius: '4px',
    backgroundColor: '#242444',
    color: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  vectorMatrix: {
    display: 'flex',
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: '4px',
    padding: '8px 0',
  },
  vectorMatrixBracket: {
    fontSize: '40px',
    color: '#888',
    fontWeight: 100,
    lineHeight: 1,
    display: 'flex',
    alignItems: 'center',
  },
  vectorColumns: {
    display: 'flex',
    gap: '8px',
  },
  vectorColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    alignItems: 'center',
  },
  vectorInput: {
    width: '48px',
    height: '28px',
    textAlign: 'center',
    fontSize: '12px',
    border: '2px solid #3a3a5c',
    borderRadius: '4px',
    backgroundColor: '#242444',
    color: '#ffcc00',
    outline: 'none',
  },
  vectorRemoveBtn: {
    width: '16px',
    height: '16px',
    padding: 0,
    background: 'transparent',
    border: '1px solid #ff6b6b',
    borderRadius: '2px',
    color: '#ff6b6b',
    fontSize: '10px',
    cursor: 'pointer',
    lineHeight: 1,
  },
  systemRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '12px',
  },
  systemLabel: {
    color: '#fff',
    fontSize: '14px',
    fontWeight: 'bold',
    width: '30px',
  },
  systemMatrixGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '4px',
  },
  vectorInputCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
};

import { useState, useCallback } from 'react';
import type { Matrix2x2 } from '../utils/matrix';

interface MatrixInputProps {
  onApply: (matrix: Matrix2x2) => void;
  onReset: () => void;
  isAnimating: boolean;
}

const PRESET_MATRICES: { name: string; matrix: Matrix2x2 }[] = [
  { name: 'Rotation 90', matrix: [[0, -1], [1, 0]] },
  { name: 'Rotation 45', matrix: [[0.707, -0.707], [0.707, 0.707]] },
  { name: 'Scale 2x', matrix: [[2, 0], [0, 2]] },
  { name: 'Shear X', matrix: [[1, 1], [0, 1]] },
  { name: 'Shear Y', matrix: [[1, 0], [1, 1]] },
  { name: 'Reflection X', matrix: [[1, 0], [0, -1]] },
  { name: 'Reflection Y', matrix: [[-1, 0], [0, 1]] },
  { name: 'Squeeze', matrix: [[2, 0], [0, 0.5]] },
];

export function MatrixInput({ onApply, onReset, isAnimating }: MatrixInputProps) {
  const [values, setValues] = useState({
    a: '1', b: '0',
    c: '0', d: '1',
  });

  const handleChange = useCallback((key: 'a' | 'b' | 'c' | 'd', value: string) => {
    setValues(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleApply = useCallback(() => {
    const matrix: Matrix2x2 = [
      [parseFloat(values.a) || 0, parseFloat(values.b) || 0],
      [parseFloat(values.c) || 0, parseFloat(values.d) || 0],
    ];
    onApply(matrix);
  }, [values, onApply]);

  const handlePreset = useCallback((matrix: Matrix2x2) => {
    setValues({
      a: matrix[0][0].toString(),
      b: matrix[0][1].toString(),
      c: matrix[1][0].toString(),
      d: matrix[1][1].toString(),
    });
    onApply(matrix);
  }, [onApply]);

  const handleReset = useCallback(() => {
    setValues({ a: '1', b: '0', c: '0', d: '1' });
    onReset();
  }, [onReset]);

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>Transformation Matrix</h3>
      
      <div style={styles.matrixContainer}>
        <div style={styles.bracket}>[</div>
        <div style={styles.matrixGrid}>
          <input
            type="number"
            step="0.1"
            value={values.a}
            onChange={(e) => handleChange('a', e.target.value)}
            style={styles.input}
            disabled={isAnimating}
          />
          <input
            type="number"
            step="0.1"
            value={values.b}
            onChange={(e) => handleChange('b', e.target.value)}
            style={styles.input}
            disabled={isAnimating}
          />
          <input
            type="number"
            step="0.1"
            value={values.c}
            onChange={(e) => handleChange('c', e.target.value)}
            style={styles.input}
            disabled={isAnimating}
          />
          <input
            type="number"
            step="0.1"
            value={values.d}
            onChange={(e) => handleChange('d', e.target.value)}
            style={styles.input}
            disabled={isAnimating}
          />
        </div>
        <div style={styles.bracket}>]</div>
      </div>

      <div style={styles.buttonGroup}>
        <button
          onClick={handleApply}
          disabled={isAnimating}
          style={{ ...styles.button, ...styles.applyButton }}
        >
          Apply Transform
        </button>
        <button
          onClick={handleReset}
          disabled={isAnimating}
          style={{ ...styles.button, ...styles.resetButton }}
        >
          Reset
        </button>
      </div>

      <div style={styles.presetSection}>
        <h4 style={styles.presetTitle}>Presets</h4>
        <div style={styles.presetGrid}>
          {PRESET_MATRICES.map((preset) => (
            <button
              key={preset.name}
              onClick={() => handlePreset(preset.matrix)}
              disabled={isAnimating}
              style={styles.presetButton}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    backgroundColor: '#1a1a2e',
    padding: '20px',
    borderRadius: '12px',
    width: '300px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
  },
  title: {
    margin: '0 0 20px 0',
    color: '#ffffff',
    fontSize: '18px',
    textAlign: 'center',
  },
  matrixContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    marginBottom: '20px',
  },
  bracket: {
    fontSize: '48px',
    color: '#888',
    fontWeight: '100',
    lineHeight: 1,
  },
  matrixGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '8px',
  },
  input: {
    width: '60px',
    height: '40px',
    textAlign: 'center',
    fontSize: '16px',
    border: '2px solid #3a3a5c',
    borderRadius: '6px',
    backgroundColor: '#242444',
    color: '#ffffff',
    outline: 'none',
  },
  buttonGroup: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
  },
  button: {
    flex: 1,
    padding: '12px',
    fontSize: '14px',
    fontWeight: 'bold',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  applyButton: {
    backgroundColor: '#00ff88',
    color: '#1a1a2e',
  },
  resetButton: {
    backgroundColor: '#ff6b6b',
    color: '#1a1a2e',
  },
  presetSection: {
    borderTop: '1px solid #3a3a5c',
    paddingTop: '15px',
  },
  presetTitle: {
    margin: '0 0 12px 0',
    color: '#888',
    fontSize: '14px',
  },
  presetGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '8px',
  },
  presetButton: {
    padding: '8px 12px',
    fontSize: '12px',
    border: '1px solid #3a3a5c',
    borderRadius: '4px',
    backgroundColor: '#242444',
    color: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
};

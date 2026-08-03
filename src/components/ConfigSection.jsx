import React, { useState } from 'react';
import { Settings, Plus, Trash2, AlertTriangle, Scale } from 'lucide-react';

function ConfigSection({ productsConfig, setProductsConfig, tacoConfig, setTacoConfig, theme }) {
  const [newProdName, setNewProdName] = useState('');
  const [newProdDensity, setNewProdDensity] = useState('');
  const [newProdTolerance, setNewProdTolerance] = useState('');

  const [newTacoDiam, setNewTacoDiam] = useState('');
  const [newTacoLimit, setNewTacoLimit] = useState('');

  const isLight = theme === 'light';

  // Estilos de Excel Grid y Contraste
  const gridBorderColor = isLight ? '#cbd5e1' : 'rgba(255, 255, 255, 0.12)';
  const cellTextColor = isLight ? '#000000' : 'var(--text-primary)';
  const editCellBg = isLight ? '#f8fafc' : 'transparent';

  const excelTdStyle = {
    border: `1px solid ${gridBorderColor}`,
    padding: 0,
    background: editCellBg,
    color: cellTextColor
  };

  const excelInputStyle = {
    width: '100%',
    padding: '0.5rem 0.75rem',
    border: 'none',
    background: 'transparent',
    color: 'inherit',
    fontSize: '0.85rem',
    outline: 'none',
    textAlign: 'inherit',
    fontWeight: 'inherit',
    transition: 'all 0.15s ease-in-out'
  };

  // Estilos para Formulario de Alta Contraste
  const formInputStyle = {
    padding: '0.45rem 0.75rem',
    fontSize: '0.85rem',
    borderRadius: '6px',
    border: isLight ? '1px solid #475569' : '1px solid var(--border-color)',
    background: isLight ? '#ffffff' : 'rgba(0, 0, 0, 0.25)',
    color: isLight ? '#000000' : 'var(--text-primary)',
    outline: 'none',
    transition: 'border-color 0.15s'
  };

  const formInputFocus = (e) => {
    e.target.style.borderColor = 'var(--primary)';
  };

  const formInputBlur = (e) => {
    e.target.style.borderColor = isLight ? '#475569' : 'var(--border-color)';
  };

  // Estilo de Celda Activa tipo Excel
  const handleCellFocus = (e) => {
    e.target.style.backgroundColor = isLight ? '#e0f2fe' : 'rgba(59, 130, 246, 0.18)';
    e.target.style.boxShadow = 'inset 0 0 0 1px #3b82f6';
  };

  const handleCellBlur = (e) => {
    e.target.style.backgroundColor = 'transparent';
    e.target.style.boxShadow = 'none';
  };

  // Acciones de Productos
  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    const density = parseFloat(newProdDensity) || 0;
    const tolerance = parseFloat(newProdTolerance) || 5;

    const newProd = {
      id: Date.now() + Math.random(),
      name: newProdName.trim(),
      density: density,
      tolerance: tolerance
    };

    setProductsConfig(prev => [...prev, newProd]);
    setNewProdName('');
    setNewProdDensity('');
    setNewProdTolerance('');
  };

  const handleUpdateProduct = (id, field, value) => {
    setProductsConfig(prev => prev.map(p => {
      if (p.id === id) {
        let val = value;
        if (field === 'density' || field === 'tolerance') {
          val = parseFloat(String(value).replace(/,/g, '.')) || 0;
        }
        return { ...p, [field]: val };
      }
      return p;
    }));
  };

  const handleDeleteProduct = (id) => {
    setProductsConfig(prev => prev.filter(p => p.id !== id));
  };

  // Acciones de Tacos Críticos
  const handleAddTacoRule = (e) => {
    e.preventDefault();
    if (!newTacoDiam.trim()) return;
    const threshold = parseFloat(newTacoLimit) || 0;

    const newRule = {
      id: Date.now() + Math.random(),
      diameter: newTacoDiam.trim(),
      threshold: threshold
    };

    setTacoConfig(prev => [...prev, newRule]);
    setNewTacoDiam('');
    setNewTacoLimit('');
  };

  const handleUpdateTacoRule = (id, field, value) => {
    setTacoConfig(prev => prev.map(t => {
      if (t.id === id) {
        let val = value;
        if (field === 'threshold') {
          val = parseFloat(String(value).replace(/,/g, '.')) || 0;
        }
        return { ...t, [field]: val };
      }
      return t;
    }));
  };

  const handleDeleteTacoRule = (id) => {
    setTacoConfig(prev => prev.filter(t => t.id !== id));
  };

  return (
    <div className="no-print" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem', marginTop: '2rem', marginBottom: '2rem' }}>
      
      {/* Columna 1: Configuración de Productos */}
      <div className="table-card glass-panel" style={{ padding: '1.5rem', background: isLight ? '#ffffff' : 'rgba(255, 255, 255, 0.01)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', borderBottom: `1px solid ${gridBorderColor}`, paddingBottom: '0.75rem' }}>
          <Scale size={20} className="text-primary" />
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: isLight ? '#1e3a8a' : 'inherit' }}>Configuración de Productos y Tolerancia</h3>
        </div>

        <div className="table-wrapper" style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: '1.25rem', border: `1px solid ${gridBorderColor}`, borderRadius: '4px' }}>
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: isLight ? '#f1f5f9' : 'rgba(0,0,0,0.3)' }}>
                <th style={{ color: isLight ? '#1e3a8a' : 'inherit', borderBottom: `2px solid ${gridBorderColor}` }}>Producto</th>
                <th style={{ width: '120px', color: isLight ? '#1e3a8a' : 'inherit', borderBottom: `2px solid ${gridBorderColor}` }}>Densidad (g/cc)</th>
                <th style={{ width: '110px', color: isLight ? '#1e3a8a' : 'inherit', borderBottom: `2px solid ${gridBorderColor}` }}>Tolerancia (%)</th>
                <th style={{ width: '60px', color: isLight ? '#1e3a8a' : 'inherit', borderBottom: `2px solid ${gridBorderColor}` }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {productsConfig.map(p => (
                <tr key={p.id}>
                  <td style={excelTdStyle}>
                    <input 
                      type="text" 
                      style={excelInputStyle}
                      value={p.name}
                      onChange={(e) => handleUpdateProduct(p.id, 'name', e.target.value)}
                      onFocus={handleCellFocus}
                      onBlur={handleCellBlur}
                    />
                  </td>
                  <td style={excelTdStyle}>
                    <input 
                      type="number" 
                      step="0.01"
                      style={{ ...excelInputStyle, textAlign: 'center' }}
                      value={p.density}
                      onChange={(e) => handleUpdateProduct(p.id, 'density', e.target.value)}
                      onFocus={handleCellFocus}
                      onBlur={handleCellBlur}
                    />
                  </td>
                  <td style={excelTdStyle}>
                    <input 
                      type="number" 
                      step="1"
                      style={{ ...excelInputStyle, textAlign: 'center' }}
                      value={p.tolerance}
                      onChange={(e) => handleUpdateProduct(p.id, 'tolerance', e.target.value)}
                      onFocus={handleCellFocus}
                      onBlur={handleCellBlur}
                    />
                  </td>
                  <td style={{ ...excelTdStyle, textAlign: 'center', border: `1px solid ${gridBorderColor}` }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ 
                        padding: '0.35rem', 
                        minWidth: 'auto', 
                        border: '1px solid',
                        borderColor: isLight ? '#dc2626' : 'var(--danger)', 
                        color: isLight ? '#dc2626' : 'var(--danger)', 
                        background: isLight ? '#fef2f2' : 'rgba(239, 68, 68, 0.05)', 
                        display: 'inline-flex', 
                        alignItems: 'center',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                      onClick={() => handleDeleteProduct(p.id)}
                      title="Eliminar Producto"
                      type="button"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Formulario Agregar Producto */}
        <form onSubmit={handleAddProduct} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', background: isLight ? '#f8fafc' : 'rgba(255,255,255,0.01)', padding: '0.75rem', borderRadius: '8px', border: isLight ? '1px dashed #64748b' : '1px dashed var(--border-color)' }}>
          <input 
            type="text" 
            placeholder="Nuevo Producto..." 
            style={{ ...formInputStyle, flex: '2 1 150px' }}
            value={newProdName}
            onChange={(e) => setNewProdName(e.target.value)}
            onFocus={formInputFocus}
            onBlur={formInputBlur}
          />
          <input 
            type="text" 
            placeholder="Dens. (g/cc)" 
            style={{ ...formInputStyle, flex: '1 1 80px', textAlign: 'center' }}
            value={newProdDensity}
            onChange={(e) => setNewProdDensity(e.target.value)}
            onFocus={formInputFocus}
            onBlur={formInputBlur}
          />
          <input 
            type="text" 
            placeholder="Tol. (%)" 
            style={{ ...formInputStyle, flex: '1 1 60px', textAlign: 'center' }}
            value={newProdTolerance}
            onChange={(e) => setNewProdTolerance(e.target.value)}
            onFocus={formInputFocus}
            onBlur={formInputBlur}
          />
          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ padding: '0.45rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.2rem', fontWeight: 'bold', cursor: 'pointer' }}
          >
            <Plus size={14} />
          </button>
        </form>
      </div>

      {/* Columna 2: Configuración de Tacos Críticos */}
      <div className="table-card glass-panel" style={{ padding: '1.5rem', background: isLight ? '#ffffff' : 'rgba(255, 255, 255, 0.01)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', borderBottom: `1px solid ${gridBorderColor}`, paddingBottom: '0.75rem' }}>
          <AlertTriangle size={20} style={{ color: '#dc2626' }} />
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: isLight ? '#1e3a8a' : 'inherit' }}>Configuración de Tacos Críticos</h3>
        </div>

        <div className="table-wrapper" style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: '1.25rem', border: `1px solid ${gridBorderColor}`, borderRadius: '4px' }}>
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: isLight ? '#f1f5f9' : 'rgba(0,0,0,0.3)' }}>
                <th style={{ color: isLight ? '#1e3a8a' : 'inherit', borderBottom: `2px solid ${gridBorderColor}` }}>Diámetro de Pozo</th>
                <th style={{ width: '180px', color: isLight ? '#1e3a8a' : 'inherit', borderBottom: `2px solid ${gridBorderColor}` }}>Taco Límite (m) (Alerta si &lt;)</th>
                <th style={{ width: '60px', color: isLight ? '#1e3a8a' : 'inherit', borderBottom: `2px solid ${gridBorderColor}` }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {tacoConfig.map(t => (
                <tr key={t.id}>
                  <td style={excelTdStyle}>
                    <input 
                      type="text" 
                      style={excelInputStyle}
                      value={t.diameter}
                      onChange={(e) => handleUpdateTacoRule(t.id, 'diameter', e.target.value)}
                      onFocus={handleCellFocus}
                      onBlur={handleCellBlur}
                    />
                  </td>
                  <td style={excelTdStyle}>
                    <input 
                      type="number" 
                      step="0.1"
                      style={{ ...excelInputStyle, textAlign: 'center', fontWeight: '700', color: '#dc2626' }}
                      value={t.threshold}
                      onChange={(e) => handleUpdateTacoRule(t.id, 'threshold', e.target.value)}
                      onFocus={handleCellFocus}
                      onBlur={handleCellBlur}
                    />
                  </td>
                  <td style={{ ...excelTdStyle, textAlign: 'center', border: `1px solid ${gridBorderColor}` }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ 
                        padding: '0.35rem', 
                        minWidth: 'auto', 
                        border: '1px solid',
                        borderColor: isLight ? '#dc2626' : 'var(--danger)', 
                        color: isLight ? '#dc2626' : 'var(--danger)', 
                        background: isLight ? '#fef2f2' : 'rgba(239, 68, 68, 0.05)', 
                        display: 'inline-flex', 
                        alignItems: 'center',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                      onClick={() => handleDeleteTacoRule(t.id)}
                      title="Eliminar Regla"
                      type="button"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Formulario Agregar Regla de Taco */}
        <form onSubmit={handleAddTacoRule} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', background: isLight ? '#f8fafc' : 'rgba(255,255,255,0.01)', padding: '0.75rem', borderRadius: '8px', border: isLight ? '1px dashed #64748b' : '1px dashed var(--border-color)' }}>
          <input 
            type="text" 
            placeholder="Diámetro (ej: 12 1/4&quot;)..." 
            style={{ ...formInputStyle, flex: '2 1 150px' }}
            value={newTacoDiam}
            onChange={(e) => setNewTacoDiam(e.target.value)}
            onFocus={formInputFocus}
            onBlur={formInputBlur}
          />
          <input 
            type="text" 
            placeholder="Taco Límite (m)..." 
            style={{ ...formInputStyle, flex: '1 1 100px', textAlign: 'center' }}
            value={newTacoLimit}
            onChange={(e) => setNewTacoLimit(e.target.value)}
            onFocus={formInputFocus}
            onBlur={formInputBlur}
          />
          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ padding: '0.45rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.2rem', fontWeight: 'bold', cursor: 'pointer' }}
          >
            <Plus size={14} />
          </button>
        </form>
      </div>

    </div>
  );
}

export default ConfigSection;

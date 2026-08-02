import React, { useState } from 'react';
import { Settings, Plus, Trash2, AlertTriangle, Scale } from 'lucide-react';

function ConfigSection({ productsConfig, setProductsConfig, tacoConfig, setTacoConfig }) {
  const [newProdName, setNewProdName] = useState('');
  const [newProdDensity, setNewProdDensity] = useState('');
  const [newProdTolerance, setNewProdTolerance] = useState('');

  const [newTacoDiam, setNewTacoDiam] = useState('');
  const [newTacoLimit, setNewTacoLimit] = useState('');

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
      <div className="table-card glass-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          <Scale size={20} className="text-primary" />
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700' }}>Configuración de Productos y Tolerancia</h3>
        </div>

        <div className="table-wrapper" style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: '1.25rem' }}>
          <table className="data-table">
            <thead>
              <tr style={{ background: 'rgba(0,0,0,0.3)' }}>
                <th>Producto</th>
                <th style={{ width: '120px' }}>Densidad (g/cc)</th>
                <th style={{ width: '110px' }}>Tolerancia (%)</th>
                <th style={{ width: '60px' }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {productsConfig.map(p => (
                <tr key={p.id}>
                  <td>
                    <input 
                      type="text" 
                      style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', fontSize: '0.85rem' }}
                      value={p.name}
                      onChange={(e) => handleUpdateProduct(p.id, 'name', e.target.value)}
                    />
                  </td>
                  <td>
                    <input 
                      type="number" 
                      step="0.01"
                      style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', textAlign: 'center', fontSize: '0.85rem' }}
                      value={p.density}
                      onChange={(e) => handleUpdateProduct(p.id, 'density', e.target.value)}
                    />
                  </td>
                  <td>
                    <input 
                      type="number" 
                      step="1"
                      style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', textAlign: 'center', fontSize: '0.85rem' }}
                      value={p.tolerance}
                      onChange={(e) => handleUpdateProduct(p.id, 'tolerance', e.target.value)}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ padding: '0.35rem', minWidth: 'auto', borderColor: 'var(--danger)', color: 'var(--danger)', display: 'inline-flex', alignItems: 'center' }}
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
        <form onSubmit={handleAddProduct} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', background: 'rgba(255,255,255,0.01)', padding: '0.75rem', borderRadius: '8px', border: '1px dashed var(--border-color)' }}>
          <input 
            type="text" 
            placeholder="Nuevo Producto..." 
            className="filter-select"
            style={{ flex: '2 1 150px', padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
            value={newProdName}
            onChange={(e) => setNewProdName(e.target.value)}
          />
          <input 
            type="text" 
            placeholder="Dens. (g/cc)" 
            className="filter-select"
            style={{ flex: '1 1 80px', padding: '0.4rem 0.6rem', fontSize: '0.85rem', textAlign: 'center' }}
            value={newProdDensity}
            onChange={(e) => setNewProdDensity(e.target.value)}
          />
          <input 
            type="text" 
            placeholder="Tol. (%)" 
            className="filter-select"
            style={{ flex: '1 1 60px', padding: '0.4rem 0.6rem', fontSize: '0.85rem', textAlign: 'center' }}
            value={newProdTolerance}
            onChange={(e) => setNewProdTolerance(e.target.value)}
          />
          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
          >
            <Plus size={14} />
          </button>
        </form>
      </div>

      {/* Columna 2: Configuración de Tacos Críticos */}
      <div className="table-card glass-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          <AlertTriangle size={20} className="text-primary" style={{ color: '#ef4444' }} />
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700' }}>Configuración de Tacos Críticos</h3>
        </div>

        <div className="table-wrapper" style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: '1.25rem' }}>
          <table className="data-table">
            <thead>
              <tr style={{ background: 'rgba(0,0,0,0.3)' }}>
                <th>Diámetro de Pozo</th>
                <th style={{ width: '180px' }}>Taco Límite (m) (Alerta si &lt;)</th>
                <th style={{ width: '60px' }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {tacoConfig.map(t => (
                <tr key={t.id}>
                  <td>
                    <input 
                      type="text" 
                      style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', fontSize: '0.85rem' }}
                      value={t.diameter}
                      onChange={(e) => handleUpdateTacoRule(t.id, 'diameter', e.target.value)}
                    />
                  </td>
                  <td>
                    <input 
                      type="number" 
                      step="0.1"
                      style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', textAlign: 'center', fontSize: '0.85rem', fontWeight: '700', color: '#ef4444' }}
                      value={t.threshold}
                      onChange={(e) => handleUpdateTacoRule(t.id, 'threshold', e.target.value)}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ padding: '0.35rem', minWidth: 'auto', borderColor: 'var(--danger)', color: 'var(--danger)', display: 'inline-flex', alignItems: 'center' }}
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
        <form onSubmit={handleAddTacoRule} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', background: 'rgba(255,255,255,0.01)', padding: '0.75rem', borderRadius: '8px', border: '1px dashed var(--border-color)' }}>
          <input 
            type="text" 
            placeholder="Diámetro (ej: 12 1/4&quot;)..." 
            className="filter-select"
            style={{ flex: '2 1 150px', padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
            value={newTacoDiam}
            onChange={(e) => setNewTacoDiam(e.target.value)}
          />
          <input 
            type="text" 
            placeholder="Taco Límite (m)..." 
            className="filter-select"
            style={{ flex: '1 1 100px', padding: '0.4rem 0.6rem', fontSize: '0.85rem', textAlign: 'center' }}
            value={newTacoLimit}
            onChange={(e) => setNewTacoLimit(e.target.value)}
          />
          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
          >
            <Plus size={14} />
          </button>
        </form>
      </div>

    </div>
  );
}

export default ConfigSection;

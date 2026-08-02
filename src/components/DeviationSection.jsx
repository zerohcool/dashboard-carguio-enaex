import React, { useState, useMemo, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Scale, AlertTriangle, CheckCircle2, X, Clipboard, Trash2 } from 'lucide-react';
import { isNotPureInches } from '../utils/getRowAlerts';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// Densidades de productos configuradas
const DENSIDADES = {
  'anfo': 0.77,
  'blendex 930': 1.0,
  'blendex 940': 1.2,
  'blendex 950': 1.32,
  'emultex': 1.32,
  'vertex 930': 1.0,
  'vertex 940': 1.23,
  'vertex 950': 1.32,
  'vertex 970': 1.34,
  'vertex s': 1.29
};

// Función para obtener la densidad del producto (fuzzy match)
export const getProductDensity = (productName) => {
  if (!productName) return 0;
  const nameLower = productName.toLowerCase().trim();
  
  for (const [key, val] of Object.entries(DENSIDADES)) {
    const normalizedKey = key.replace(/\s+/g, '');
    const normalizedName = nameLower.replace(/[-\s]/g, '');
    if (normalizedName.includes(normalizedKey)) {
      return val;
    }
  }
  return 0;
};

// Función para obtener la tolerancia del producto
export const getProductTolerance = (productName) => {
  if (!productName) return 0.05; // 5% por defecto
  const nameLower = productName.toLowerCase().trim();
  if (nameLower.includes('anfo') || nameLower.includes('emultex')) {
    return 0.03; // ±3%
  }
  return 0.05; // ±5%
};

// Función para parsear el diámetro de pulgadas o milímetros a un número flotante en pulgadas
export const parseDiameterToInches = (diamStr) => {
  if (!diamStr) return 0;
  
  // Eliminar cualquier carácter que no sea número, coma, punto, barra, comillas o espacios
  let cleanStr = String(diamStr).replace(/[^0-9,\./"\s]/g, '').replace(/,/g, '.').replace(/"/g, '').trim();
  if (!cleanStr) return 0;
  
  let inches = 0;
  
  if (cleanStr.includes(' ')) {
    const parts = cleanStr.split(/\s+/);
    const whole = parseFloat(parts[0]);
    if (parts[1] && parts[1].includes('/')) {
      const fracParts = parts[1].split('/');
      const num = parseFloat(fracParts[0]);
      const den = parseFloat(fracParts[1]);
      inches = whole + (num / den);
    } else {
      inches = whole;
    }
  } else if (cleanStr.includes('/')) {
    const parts = cleanStr.split('/');
    const num = parseFloat(parts[0]);
    const den = parseFloat(parts[1]);
    inches = num / den;
  } else {
    inches = parseFloat(cleanStr);
  }
  
  if (isNaN(inches) || inches <= 0) return 0;
  
  // Si el valor numérico limpio es mayor a 20 (indica que está en milímetros), lo convertimos a pulgadas dividiendo por 25.4
  if (inches > 20) {
    return inches / 25.4;
  }
  
  return inches;
};

function DeviationSection({ filteredData, rawExcelRows, theme }) {
  const [inspectingPozo, setInspectingPozo] = useState(null);
  const [expandedPozo, setExpandedPozo] = useState(null);
  const [designRows, setDesignRows] = useState([]);
  const [pasteText, setPasteText] = useState('');

  const handleInspectPozo = (pozoNum) => {
    if (!rawExcelRows || rawExcelRows.length === 0) return;
    const foundRow = rawExcelRows.find(row => {
      const pVal = row['N° Pozo'] || row['pozo'] || row['Pozo'];
      if (pVal !== undefined && pVal !== null) {
        return String(pVal).trim() === String(pozoNum).trim();
      }
      return false;
    });
    if (foundRow) {
      setInspectingPozo({
        pozo: pozoNum,
        row: foundRow
      });
    }
  };

  const parsePasteData = (text) => {
    if (!text || !text.trim()) return [];
    
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l !== '');
    if (lines.length < 3) {
      alert("La tabla pegada no tiene suficientes líneas. Formato esperado:\nFila 1: Nombre de la malla\nFila 2: Encabezados\nFila 3+: Datos");
      return [];
    }
    
    const mallaName = lines[0];
    const headers = lines[1].split('\t').map(h => h.trim().toLowerCase());
    
    const colIndices = {
      profundidad: headers.findIndex(h => h.includes('profundidad')),
      taco: headers.findIndex(h => h.includes('taco')),
      camaraAire: headers.findIndex(h => h.includes('cámara de aire') || h.includes('camara de aire') || h.includes('camara') || h.includes('aire')),
      longitudCarga: headers.findIndex(h => h.includes('longitud de carga') || h.includes('longitud') || h.includes('carga')),
      tipoExplosivo: headers.findIndex(h => h.includes('tipo de explosivo') || h.includes('tipo') || h.includes('explosivo')),
      densidad: headers.findIndex(h => h.includes('densidad')),
      diametro: headers.findIndex(h => h.includes('diámetro') || h.includes('diametro')),
      kgPozo: headers.findIndex(h => h.includes('kg por pozo') || h.includes('kg') || h.includes('kilos') || h.includes('peso'))
    };
    
    const parsedRows = [];
    
    for (let i = 2; i < lines.length; i++) {
      const parts = lines[i].split('\t').map(p => p.trim());
      if (parts.length < 2) continue;
      
      const safeFloat = (val) => {
        if (!val) return 0;
        const clean = val.replace(/,/g, '.').replace(/[^0-9\.\-]/g, '');
        const parsed = parseFloat(clean);
        return isNaN(parsed) ? 0 : parsed;
      };
      
      const prof = colIndices.profundidad >= 0 ? safeFloat(parts[colIndices.profundidad]) : 0;
      const taco = colIndices.taco >= 0 ? safeFloat(parts[colIndices.taco]) : 0;
      const camara = colIndices.camaraAire >= 0 ? safeFloat(parts[colIndices.camaraAire]) : 0;
      const longCarga = colIndices.longitudCarga >= 0 ? safeFloat(parts[colIndices.longitudCarga]) : 0;
      const tipo = colIndices.tipoExplosivo >= 0 ? parts[colIndices.tipoExplosivo] : '';
      const dens = colIndices.densidad >= 0 ? safeFloat(parts[colIndices.densidad]) : 0;
      const diam = colIndices.diametro >= 0 ? parts[colIndices.diametro] : '';
      const kg = colIndices.kgPozo >= 0 ? safeFloat(parts[colIndices.kgPozo]) : 0;
      
      parsedRows.push({
        malla: mallaName,
        profundidad: prof,
        taco: taco,
        camaraAire: camara,
        longitudCarga: longCarga,
        tipoExplosivo: tipo,
        densidad: dens,
        diametro: diam,
        kgPozo: kg
      });
    }
    
    return parsedRows;
  };

  const handleLoadDesignTable = (textToParse) => {
    const newRows = parsePasteData(textToParse);
    if (newRows.length > 0) {
      setDesignRows(prev => [...prev, ...newRows]);
      setPasteText('');
    }
  };

  const handleClearDesign = () => {
    if (window.confirm("¿Seguro que deseas limpiar todas las tablas de diseño cargadas?")) {
      setDesignRows([]);
    }
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Resetear páginas de tabla al cambiar los filtros
  useEffect(() => {
    setCurrentPage(1);
  }, [filteredData]);

  // Calcular las desviaciones para cada pozo calificado
  const deviationData = useMemo(() => {
    return filteredData.map(row => {
      if (
        row.longitudReal === null || 
        row.taco === null || 
        row.cargaTotal === null
      ) {
        return null;
      }
      
      const dInches = parseDiameterToInches(row.diametro);
      const isMmOrErr = isNotPureInches(row.diametro);
      const hasDiameterError = isMmOrErr || dInches <= 0 || !row.diametro;
      
      const density = getProductDensity(row.tipoFondo);
      const height = row.longitudReal - row.taco;
      
      let cargaTeorica = 0;
      let desviacionKg = 0;
      let desviacionPct = 0;
      let isConforme = true;
      const tolerance = getProductTolerance(row.tipoFondo) * 100;
      
      if (dInches > 0 && density > 0 && height > 0) {
        cargaTeorica = height * 0.50671 * (dInches * dInches) * density;
        desviacionKg = row.cargaTotal - cargaTeorica;
        desviacionPct = (desviacionKg / cargaTeorica) * 100;
        isConforme = Math.abs(desviacionPct) <= tolerance;
      } else {
        isConforme = false;
      }
      
      // Buscar diseño asociado
      let associatedDesign = null;
      if (designRows.length > 0 && row.poligono && row.longitudDis !== null && row.longitudDis !== undefined) {
        const rowDiam = parseDiameterToInches(row.diametro);
        
        associatedDesign = designRows.find(d => {
          // 1. Comparar Malla (Polígono)
          const m1 = String(row.poligono).trim().toLowerCase();
          const m2 = String(d.malla).trim().toLowerCase();
          const matchesMalla = m1 === m2 || m1.includes(m2) || m2.includes(m1);
          
          if (!matchesMalla) return false;
          
          // 2. Comparar Diámetro
          const d1 = rowDiam;
          const d2 = parseDiameterToInches(d.diametro);
          const matchesDiam = d1 > 0 && d2 > 0 && Math.abs(d1 - d2) < 0.05;
          
          if (!matchesDiam) return false;
          
          // 3. Comparar Profundidad
          const p1 = row.longitudDis;
          const p2 = d.profundidad;
          const matchesProf = Math.abs(p1 - p2) < 0.05;
          
          return matchesProf;
        });
      }
      
      return {
        pozo: row.pozo,
        poligono: row.poligono,
        diametro: row.diametro || '(vacío)',
        longitudReal: row.longitudReal,
        taco: row.taco,
        alturaCarga: height,
        explosivo: row.tipoFondo || '(vacío)',
        densidad: density,
        cargaReal: row.cargaTotal,
        cargaTeorica: parseFloat(cargaTeorica.toFixed(1)),
        desviacionKg: parseFloat(desviacionKg.toFixed(1)),
        desviacionPct: parseFloat(desviacionPct.toFixed(1)),
        tolerance: tolerance,
        isConforme,
        hasDiameterError,
        associatedDesign
      };
    }).filter(Boolean);
  }, [filteredData, designRows]);

  // Resumen Estadístico
  const stats = useMemo(() => {
    const count = deviationData.length;
    if (count === 0) return null;

    let totalReal = 0;
    let totalTeorica = 0;
    let fueraTolerancia = 0;

    deviationData.forEach(item => {
      totalReal += item.cargaReal;
      totalTeorica += item.cargaTeorica;
      if (!item.isConforme) fueraTolerancia++;
    });

    const desvGlobalKg = totalReal - totalTeorica;
    const desvGlobalPct = (desvGlobalKg / totalTeorica) * 100;

    return {
      count,
      totalReal,
      totalTeorica,
      fueraTolerancia,
      desvGlobalKg,
      desvGlobalPct
    };
  }, [deviationData]);

  // Paginación
  const totalPages = Math.ceil(deviationData.length / pageSize);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return deviationData.slice(start, start + pageSize);
  }, [deviationData, currentPage, pageSize]);

  // Configuración del gráfico de desviación
  const isLight = theme === 'light';
  const textColor = isLight ? '#1f2937' : '#e5e7eb';
  const gridColor = isLight ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.04)';
  const tooltipBg = isLight ? '#ffffff' : '#1f2937';
  const tooltipText = isLight ? '#1f2937' : '#d1d5db';
  const tooltipBorder = isLight ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.1)';

  const chartData = useMemo(() => {
    const labels = paginatedData.map(item => item.pozo);
    const realValues = paginatedData.map(item => item.cargaReal);
    const teoricaValues = paginatedData.map(item => item.cargaTeorica);

    return {
      labels,
      datasets: [
        {
          label: 'Carga Real (kg)',
          data: realValues,
          borderColor: '#10b981', // green
          backgroundColor: 'rgba(16, 185, 129, 0.05)',
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#10b981',
          tension: 0.3,
          fill: true
        },
        {
          label: 'Carga Teórica (kg)',
          data: teoricaValues,
          borderColor: '#3b82f6', // blue
          backgroundColor: 'transparent',
          borderWidth: 2,
          borderDash: [5, 5],
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#3b82f6',
          tension: 0.3,
          fill: false
        }
      ]
    };
  }, [paginatedData]);

  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: textColor,
          font: { family: 'Outfit', size: 11 }
        }
      },
      tooltip: {
        backgroundColor: tooltipBg,
        titleColor: textColor,
        bodyColor: tooltipText,
        borderColor: tooltipBorder,
        borderWidth: 1,
        titleFont: { family: 'Outfit', weight: 'bold' },
        bodyFont: { family: 'Outfit' }
      }
    },
    scales: {
      x: {
        grid: { color: gridColor },
        ticks: { color: isLight ? '#4b5563' : '#9ca3af', font: { family: 'Outfit', size: 9 } }
      },
      y: {
        grid: { color: gridColor },
        ticks: { color: isLight ? '#4b5563' : '#9ca3af', font: { family: 'Outfit', size: 9 } },
        title: { display: true, text: 'Kilogramos (kg)', color: isLight ? '#4b5563' : '#9ca3af', font: { family: 'Outfit', size: 10, weight: 'bold' } }
      }
    }
  }), [textColor, gridColor, tooltipBg, tooltipText, tooltipBorder, isLight]);

  if (deviationData.length === 0) {
    return (
      <section className="glass-panel no-print" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          ⚖️ Desviación de Carga Teórica vs Real
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic', fontSize: '0.9rem' }}>
          No hay datos suficientes para calcular la carga teórica. Asegúrate de que los pozos tengan ingresados Diámetro, Longitud Real, Taco, Carga de Fondo y un Tipo de Explosivo válido.
        </p>
      </section>
    );
  }

  return (
    <section className="glass-panel no-print" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          ⚖️ Desviación de Carga Teórica vs Real
        </h3>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.05)', padding: '0.35rem 0.6rem', borderRadius: '6px' }}>
          Fórmula: Altura Carga (Real - Taco) * 0.5067 * Diámetro² * Densidad
        </span>
      </div>

      {/* Tarjetas de Resumen de Desviaciones */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          
          <div className="kpi-card" style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem 1.25rem', '--card-accent': 'var(--info)' }}>
            <div className="kpi-info">
              <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Pozos Evaluados</span>
              <span className="kpi-value" style={{ fontSize: '1.35rem' }}>{stats.count} pozos</span>
              <span className="kpi-detail">Con datos de perforación y carga</span>
            </div>
          </div>

          <div className="kpi-card" style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem 1.25rem', '--card-accent': 'var(--primary)' }}>
            <div className="kpi-info">
              <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Carga Real vs Teórica</span>
              <span className="kpi-value" style={{ fontSize: '1.35rem' }}>{stats.totalReal.toLocaleString('es-CL')} kg</span>
              <span className="kpi-detail">Teórica: {stats.totalTeorica.toLocaleString('es-CL')} kg</span>
            </div>
          </div>

          <div className="kpi-card" style={{ 
            background: 'rgba(255, 255, 255, 0.02)', 
            padding: '1rem 1.25rem', 
            '--card-accent': Math.abs(stats.desvGlobalPct) > 5 ? 'var(--danger)' : 'var(--success)'
          }}>
            <div className="kpi-info">
              <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Desviación Global</span>
              <span className="kpi-value" style={{ fontSize: '1.35rem' }}>
                {stats.desvGlobalKg > 0 ? '+' : ''}{stats.desvGlobalKg.toLocaleString('es-CL', { maximumFractionDigits: 1 })} kg
              </span>
              <span className="kpi-detail" style={{ color: Math.abs(stats.desvGlobalPct) > 5 ? 'var(--danger)' : 'var(--success)', fontWeight: 'bold' }}>
                {stats.desvGlobalPct > 0 ? '+' : ''}{stats.desvGlobalPct.toFixed(2)}%
              </span>
            </div>
          </div>

          <div className="kpi-card" style={{ 
            background: 'rgba(255, 255, 255, 0.02)', 
            padding: '1rem 1.25rem', 
            '--card-accent': stats.fueraTolerancia > 0 ? 'var(--warning)' : 'var(--success)'
          }}>
            <div className="kpi-info">
              <span className="kpi-label" style={{ fontSize: '0.75rem' }}>Fuera de Tolerancia</span>
              <span className="kpi-value" style={{ fontSize: '1.35rem', color: stats.fueraTolerancia > 0 ? 'var(--warning)' : 'var(--success)' }}>
                {stats.fueraTolerancia} pozos
              </span>
              <span className="kpi-detail">
                {stats.fueraTolerancia > 0 ? 'Exceden el rango ±3% / ±5%' : 'Todos en rango óptimo'}
              </span>
            </div>
          </div>

        </div>
      )}

      {/* Gráfico de Carga Real vs Teórica */}
      <div className="chart-card glass-panel" style={{ marginTop: '1.5rem', marginBottom: '1.5rem', padding: '1.5rem', background: 'rgba(255,255,255,0.01)' }}>
        <div className="chart-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h3 className="chart-title" style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0 }}>
            Comparación de Carga Real vs. Teórica (Página {currentPage} - {paginatedData.length} pozos)
          </h3>
        </div>
        <div className="chart-container" style={{ height: '300px', position: 'relative' }}>
          <Line 
            data={chartData} 
            options={chartOptions} 
          />
        </div>
      </div>


      {/* Área de Importación desde Portapapeles (Clipboard) */}
      <div className="chart-card glass-panel" style={{ marginTop: '1.5rem', marginBottom: '1.5rem', padding: '1.5rem', background: 'rgba(255,255,255,0.01)' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: '700', margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Clipboard size={18} className="text-primary" />
          Cargar Tabla de Diseño desde Excel
        </h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
          Copia una tabla en Excel (Fila 1: Nombre de Malla, Fila 2: Encabezados, Fila 3+: Datos) y pégala aquí abajo. Puedes pegar varias tablas consecutivas.
        </p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <textarea
            className="filter-select"
            style={{ 
              width: '100%', 
              height: '100px', 
              fontFamily: 'monospace', 
              fontSize: '0.8rem', 
              padding: '0.75rem', 
              borderRadius: '8px', 
              border: '1px solid var(--border-color)', 
              background: 'rgba(0,0,0,0.2)',
              resize: 'vertical',
              color: 'var(--text-primary)'
            }}
            placeholder="Pegue aquí los datos copiados de Excel..."
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            onPaste={(e) => {
              const pastedText = e.clipboardData.getData('text');
              if (pastedText) {
                setTimeout(() => handleLoadDesignTable(pastedText), 100);
              }
            }}
          />
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button 
              className="btn btn-primary"
              style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}
              onClick={() => handleLoadDesignTable(pasteText)}
              disabled={!pasteText.trim()}
            >
              Procesar Texto Pegado
            </button>
            {designRows.length > 0 && (
              <button 
                className="btn btn-secondary"
                style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem', borderColor: 'var(--danger)', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                onClick={handleClearDesign}
              >
                <Trash2 size={14} /> Limpiar Tablas de Diseño
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Visualización de las Tablas de Diseño Cargadas */}
      {designRows.length > 0 && (
        <div className="table-card glass-panel" style={{ marginTop: '1.5rem', marginBottom: '1.5rem', padding: '1.25rem' }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: '700', margin: '0 0 0.75rem 0', color: 'var(--text-primary)' }}>
            📐 Tablas de Diseño Acumuladas ({designRows.length} registros)
          </h4>
          <div className="table-wrapper" style={{ maxHeight: '250px', overflowY: 'auto', margin: 0 }}>
            <table className="data-table" style={{ width: '100%' }}>
              <thead>
                <tr style={{ background: 'rgba(0,0,0,0.3)' }}>
                  <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Malla</th>
                  <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Profundidad (m)</th>
                  <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Taco (m)</th>
                  <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Cámara de aire (m)</th>
                  <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Long. Carga (m)</th>
                  <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Tipo Explosivo</th>
                  <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Densidad (g/cc)</th>
                  <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Diámetro</th>
                  <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Kg por pozo</th>
                </tr>
              </thead>
              <tbody>
                {designRows.map((d, i) => (
                  <tr key={i} style={{ fontSize: '0.8rem' }}>
                    <td style={{ padding: '0.4rem 0.5rem', fontWeight: '600' }}>{d.malla}</td>
                    <td style={{ padding: '0.4rem 0.5rem' }}>{d.profundidad.toFixed(2)}</td>
                    <td style={{ padding: '0.4rem 0.5rem' }}>{d.taco.toFixed(2)}</td>
                    <td style={{ padding: '0.4rem 0.5rem' }}>{d.camaraAire.toFixed(2)}</td>
                    <td style={{ padding: '0.4rem 0.5rem' }}>{d.longitudCarga.toFixed(2)}</td>
                    <td style={{ padding: '0.4rem 0.5rem' }}>{d.tipoExplosivo || '-'}</td>
                    <td style={{ padding: '0.4rem 0.5rem' }}>{d.densidad.toFixed(2)}</td>
                    <td style={{ padding: '0.4rem 0.5rem' }}>{d.diametro}</td>
                    <td style={{ padding: '0.4rem 0.5rem', fontWeight: '600' }}>{d.kgPozo.toFixed(0)} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="pagination" style={{ marginTop: '1rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Página {currentPage} de {totalPages}</span>
          <div className="pagination-controls" style={{ display: 'flex', gap: '0.25rem' }}>
            <button 
              className="page-btn" 
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft size={16} style={{ display: 'block' }} />
            </button>
            <button 
              className="page-btn" 
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              <ChevronRight size={16} style={{ display: 'block' }} />
            </button>
          </div>
        </div>
      )}

      {/* Tabla de Desviaciones */}
      <div className="table-wrapper" style={{ margin: 0, overflow: 'visible' }}>
        <table className="data-table deviation-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th>Pozo</th>
              <th>Polígono</th>
              <th>Diámetro</th>
              <th>Real (m)</th>
              <th>Taco (m)</th>
              <th>Altura Carga (m)</th>
              <th>Carga Real (kg)</th>
              <th>Carga Teórica (kg)</th>
              <th>Desviación (kg)</th>
              <th>Desviación (%)</th>
              <th>Tolerancia</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((item, idx) => {
              const dInches = parseDiameterToInches(item.diametro);
              const subidaLineal = dInches > 0 && item.densidad > 0 
                ? (0.50671 * (dInches * dInches) * item.densidad) 
                : 0;

              const isExpanded = expandedPozo === item.pozo;
              const handleRowClick = (e) => {
                if (e.target.closest('.pozo-cell-clickable')) return;
                setExpandedPozo(isExpanded ? null : item.pozo);
              };

              return (
                <React.Fragment key={idx}>
                  <tr 
                    onClick={handleRowClick}
                    style={{
                      cursor: 'pointer',
                      backgroundColor: isExpanded 
                        ? 'rgba(59, 130, 246, 0.05)' 
                        : (item.hasDiameterError ? 'rgba(239, 68, 68, 0.08)' : 'transparent'),
                      borderLeft: isExpanded ? '4px solid var(--primary)' : 'none',
                      transition: 'all 0.2s ease-in-out'
                    }}
                  >
                    <td 
                      className="pozo-cell-clickable" 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInspectPozo(item.pozo);
                      }}
                      title="Haz clic para inspeccionar la fila original en el Excel"
                      style={{ fontWeight: '700', color: 'var(--primary)' }}
                    >
                      {item.pozo}
                    </td>
                    <td>
                      {item.poligono ? (
                        <span className="badge badge-info">{item.poligono}</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>(vacío)</span>
                      )}
                    </td>
                    <td className="tooltip-container" style={{ fontWeight: '500', color: item.hasDiameterError ? 'var(--danger)' : 'inherit' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        {item.hasDiameterError && <AlertTriangle size={12} style={{ color: 'var(--danger)', flexShrink: 0 }} />}
                        <span>{item.diametro}</span>
                      </div>
                      {subidaLineal > 0 && (
                        <span className="tooltip-text">{`Subida lineal ${subidaLineal.toFixed(1)} kg x mt`}</span>
                      )}
                    </td>
                    <td>{item.longitudReal !== null ? `${item.longitudReal.toFixed(2)} m` : '-'}</td>
                    <td>{item.taco !== null ? `${item.taco.toFixed(2)} m` : '-'}</td>
                    <td>{item.alturaCarga.toFixed(2)} m</td>
                    <td style={{ fontWeight: '600' }}>
                      {item.cargaReal.toLocaleString('es-CL')} kg
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', fontWeight: '400', marginTop: '0.1rem' }}>
                        {item.explosivo} ({item.densidad} g/cc)
                      </span>
                    </td>
                    <td>{item.cargaTeorica.toLocaleString('es-CL')} kg</td>
                    <td style={{ color: item.desviacionKg > 0 ? 'var(--danger)' : 'var(--info)' }}>
                      {item.desviacionKg > 0 ? '+' : ''}{item.desviacionKg.toLocaleString('es-CL')} kg
                    </td>
                    <td style={{ color: item.isConforme ? 'var(--success)' : 'var(--danger)', fontWeight: '600' }}>
                      {item.desviacionPct > 0 ? '+' : ''}{item.desviacionPct.toFixed(1)}%
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>±{item.tolerance}%</td>
                    <td>
                      {item.isConforme ? (
                        <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                          <CheckCircle2 size={10} /> Conforme
                        </span>
                      ) : (
                        <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                          <AlertTriangle size={10} /> Desviado
                        </span>
                      )}
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr style={{ background: 'rgba(255,255,255,0.015)' }}>
                      <td colSpan={12} style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                        <div style={{ display: 'flex', gap: '1.25rem', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                          
                          {/* Card 1: Datos de Diseño Asociados */}
                          <div className="glass-panel" style={{ 
                            flex: '1 1 250px', 
                            padding: '1.25rem', 
                            borderRadius: '10px', 
                            border: item.associatedDesign ? '1px solid rgba(59, 130, 246, 0.25)' : '1px dashed var(--border-color)', 
                            display: 'flex', 
                            flexDirection: 'column', 
                            gap: '0.5rem', 
                            background: item.associatedDesign ? 'rgba(59, 130, 246, 0.03)' : 'rgba(255, 255, 255, 0.01)' 
                          }}>
                            <span style={{ 
                              fontSize: '0.75rem', 
                              textTransform: 'uppercase', 
                              letterSpacing: '0.05em', 
                              color: item.associatedDesign ? 'var(--primary)' : 'var(--text-secondary)', 
                              fontWeight: '700' 
                            }}>
                              📐 Datos de Diseño Asociados
                            </span>
                            {item.associatedDesign ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.2rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>Profundidad:</span>
                                  <span style={{ fontWeight: '600' }}>{item.associatedDesign.profundidad.toFixed(2)} m</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.2rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>Taco:</span>
                                  <span style={{ fontWeight: '600' }}>{item.associatedDesign.taco.toFixed(2)} m</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.2rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>Cámara de Aire:</span>
                                  <span style={{ fontWeight: '600' }}>{item.associatedDesign.camaraAire.toFixed(2)} m</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.2rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>Long. de Carga:</span>
                                  <span style={{ fontWeight: '600' }}>{item.associatedDesign.longitudCarga.toFixed(2)} m</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.2rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>Kg por pozo:</span>
                                  <span style={{ fontWeight: '700', color: 'var(--primary)' }}>{item.associatedDesign.kgPozo.toFixed(0)} kg</span>
                                </div>
                              </div>
                            ) : (
                              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80px', color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic', textAlign: 'center' }}>
                                ❌ Sin diseño asociado para esta Malla, Diámetro y Profundidad
                              </div>
                            )}
                          </div>

                          {/* Card 2 */}
                          <div className="glass-panel" style={{ flex: '1 1 250px', padding: '1.25rem', borderRadius: '10px', border: '1px dashed var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'rgba(255, 255, 255, 0.01)' }}>
                            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', fontWeight: '700' }}>
                              Parámetros de Diseño
                            </span>
                            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80px', color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic' }}>
                              (Sin datos registrados)
                            </div>
                          </div>

                          {/* Card 3 */}
                          <div className="glass-panel" style={{ flex: '1 1 250px', padding: '1.25rem', borderRadius: '10px', border: '1px dashed var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'rgba(255, 255, 255, 0.01)' }}>
                            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', fontWeight: '700' }}>
                              Cálculos de Tronadura
                            </span>
                            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80px', color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic' }}>
                              (Sin datos registrados)
                            </div>
                          </div>

                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Inspector de Fila Original desde Desviaciones */}
      {inspectingPozo && (
        <div className="modal-overlay no-print" onClick={() => setInspectingPozo(null)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-bar">
              <div className="modal-header-title">
                <Scale size={18} style={{ color: 'var(--primary)' }} />
                <span>
                  Inspector de Fila Original: Pozo <strong>{inspectingPozo.pozo}</strong>
                </span>
              </div>
              <button className="modal-close-btn" onClick={() => setInspectingPozo(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body-area">
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Mostrando la fila tal como aparece en el archivo Excel original.
              </p>
              
              <div className="inspect-table-wrapper">
                <table className="inspect-table">
                  <thead>
                    <tr>
                      {Object.keys(inspectingPozo.row).map((key) => (
                        <th key={key}>{key}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {Object.entries(inspectingPozo.row).map(([key, val]) => (
                        <td key={key}>
                          {val === null || val === undefined || String(val).trim() === '' ? (
                            <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>(vacío)</span>
                          ) : (
                            String(val)
                          )}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default DeviationSection;

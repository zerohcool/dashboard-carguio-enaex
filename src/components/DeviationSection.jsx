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
export const getProductDensity = (productName, productsList) => {
  if (!productName) return 0;
  const nameLower = productName.toLowerCase().trim();
  
  if (productsList && productsList.length > 0) {
    for (const prod of productsList) {
      const normalizedKey = prod.name.toLowerCase().trim().replace(/\s+/g, '');
      const normalizedName = nameLower.replace(/[-\s]/g, '');
      if (normalizedName.includes(normalizedKey)) {
        return prod.density;
      }
    }
  }

  // Fallback estático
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
export const getProductTolerance = (productName, productsList) => {
  if (!productName) return 0.05; // 5% por defecto
  const nameLower = productName.toLowerCase().trim();
  
  if (productsList && productsList.length > 0) {
    for (const prod of productsList) {
      const normalizedKey = prod.name.toLowerCase().trim().replace(/\s+/g, '');
      const normalizedName = nameLower.replace(/[-\s]/g, '');
      if (normalizedName.includes(normalizedKey)) {
        return prod.tolerance / 100;
      }
    }
  }

  // Fallback estático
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

export const formatValue = (val, decimals = 2) => {
  if (val === null || val === undefined) return (0).toFixed(decimals);
  const parsed = parseFloat(String(val).replace(',', '.'));
  return isNaN(parsed) ? (0).toFixed(decimals) : parsed.toFixed(decimals);
};
export const checkCriticalTaco = (diamStr, tacoVal, tacoConfigList) => {
  if (!diamStr || tacoVal === null || tacoVal === undefined || !tacoConfigList) return false;
  const rowDiamInches = parseDiameterToInches(diamStr);
  const rule = tacoConfigList.find(c => {
    const cDiamInches = parseDiameterToInches(c.diameter);
    return rowDiamInches > 0 && cDiamInches > 0 && Math.abs(rowDiamInches - cDiamInches) < 0.05;
  });
  if (rule) {
    return tacoVal < parseFloat(rule.threshold);
  }
  return false;
};

function DeviationSection({ filteredData, rawExcelRows, theme, productsConfig, tacoConfig }) {
  const [inspectingPozo, setInspectingPozo] = useState(null);
  const [expandedPozo, setExpandedPozo] = useState(null);
  const [designRows, setDesignRows] = useState([]);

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

  const handleAddMesh = () => {
    const mallaName = window.prompt("Ingrese el nombre de la nueva malla:");
    if (!mallaName || !mallaName.trim()) return;
    const cleanName = mallaName.trim();
    
    const newRow = {
      id: Date.now() + Math.random(),
      malla: cleanName,
      profundidad: "15.00",
      taco: "5.00",
      camaraAire: "0.00",
      longitudCarga: "10.00",
      tipoExplosivo: "Vertex 70",
      densidad: "1.34",
      diametro: "10 5/8",
      kgPozo: "767"
    };
    setDesignRows(prev => [...prev, newRow]);
  };

  const handleAddRowToMesh = (mallaName) => {
    const newRow = {
      id: Date.now() + Math.random(),
      malla: mallaName,
      profundidad: "15.00",
      taco: "5.00",
      camaraAire: "0.00",
      longitudCarga: "10.00",
      tipoExplosivo: "Vertex 70",
      densidad: "1.34",
      diametro: "10 5/8",
      kgPozo: "767"
    };
    setDesignRows(prev => [...prev, newRow]);
  };

  const handleDeleteRow = (id) => {
    setDesignRows(prev => prev.filter(r => r.id !== id));
  };

  const handleDeleteMesh = (mallaName) => {
    if (window.confirm(`¿Seguro que deseas eliminar toda la malla "${mallaName}" y sus diseños asociados?`)) {
      setDesignRows(prev => prev.filter(r => r.malla !== mallaName));
    }
  };

  const handleUpdateRowValue = (id, field, value) => {
    setDesignRows(prev => prev.map(r => {
      if (r.id === id) {
        return { ...r, [field]: value };
      }
      return r;
    }));
  };

  const handleFormatDecimalOnBlur = (id, field) => {
    setDesignRows(prev => prev.map(r => {
      if (r.id === id) {
        const val = r[field];
        const clean = String(val).replace(/,/g, '.').replace(/[^0-9\.\-]/g, '');
        const parsed = parseFloat(clean);
        if (!isNaN(parsed)) {
          if (field === 'kgPozo') {
            return { ...r, [field]: parsed.toFixed(0) };
          }
          return { ...r, [field]: parsed.toFixed(2) };
        }
      }
      return r;
    }));
  };

  const groupedDesigns = useMemo(() => {
    const groups = {};
    designRows.forEach(row => {
      if (!groups[row.malla]) {
        groups[row.malla] = [];
      }
      groups[row.malla].push(row);
    });
    return groups;
  }, [designRows]);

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
      
      const density = getProductDensity(row.tipoFondo, productsConfig);
      const height = row.longitudReal - row.taco;
      
      let cargaTeorica = 0;
      let desviacionKg = 0;
      let desviacionPct = 0;
      let isConforme = true;
      const tolerance = getProductTolerance(row.tipoFondo, productsConfig) * 100;
      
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
        const normalizeName = (str) => String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        
        // 1. Filtrar diseños de la misma malla y diámetro
        const candidates = designRows.filter(d => {
          const m1 = normalizeName(row.poligono);
          const m2 = normalizeName(d.malla);
          const matchesMalla = m1 === m2 || m1.includes(m2) || m2.includes(m1);
          if (!matchesMalla) return false;

          const d1 = rowDiam;
          const d2 = parseDiameterToInches(d.diametro);
          const matchesDiam = d1 > 0 && d2 > 0 && Math.abs(d1 - d2) < 0.05;
          return matchesDiam;
        });

        // 2. Encontrar el candidato con la profundidad más cercana (máximo 0.3 m de diferencia)
        if (candidates.length > 0) {
          let minDiff = Infinity;
          candidates.forEach(d => {
            const pDesign = parseFloat(d.profundidad);
            if (!isNaN(pDesign)) {
              const diff = Math.abs(row.longitudDis - pDesign);
              if (diff < minDiff && diff < 0.3) {
                minDiff = diff;
                associatedDesign = d;
              }
            }
          });
        }
      }
      
      return {
        pozo: row.pozo,
        poligono: row.poligono,
        diametro: row.diametro || '(vacío)',
        longitudReal: row.longitudReal,
        longitudDis: row.longitudDis,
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
  }, [filteredData, designRows, productsConfig]);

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

  const lengthChartData = useMemo(() => {
    const labels = paginatedData.map(item => `P-${item.pozo}`);
    const realData = paginatedData.map(item => item.longitudReal);
    const disData = paginatedData.map(item => item.longitudDis);

    return {
      labels,
      datasets: [
        {
          label: 'Longitud Real (m)',
          data: realData,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          borderWidth: 2,
          pointRadius: 3,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.2
        },
        {
          label: 'Longitud Dis. (m)',
          data: disData,
          borderColor: '#3b82f6',
          backgroundColor: 'transparent',
          borderWidth: 2,
          borderDash: [5, 5],
          pointRadius: 2,
          pointHoverRadius: 4,
          tension: 0.1
        }
      ]
    };
  }, [paginatedData]);

  const lengthChartOptions = useMemo(() => ({
    ...chartOptions,
    scales: {
      ...chartOptions.scales,
      y: {
        ...chartOptions.scales.y,
        title: {
          ...chartOptions.scales.y.title,
          text: 'Metros (m)'
        }
      }
    }
  }), [chartOptions]);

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

      {/* Gráfico de Longitud Real vs Diseñada */}
      <div className="chart-card glass-panel" style={{ marginTop: '1.5rem', marginBottom: '1.5rem', padding: '1.5rem', background: 'rgba(255,255,255,0.01)' }}>
        <div className="chart-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h3 className="chart-title" style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0 }}>
            Longitud Real vs. Diseñada (Página {currentPage} - {paginatedData.length} pozos)
          </h3>
        </div>
        <div className="chart-container" style={{ height: '300px', position: 'relative' }}>
          <Line 
            data={lengthChartData} 
            options={lengthChartOptions} 
          />
        </div>
      </div>


      {/* Sección de Diseño Manual (Ocultada temporalmente por solicitud del usuario)
      <div className="chart-card glass-panel" style={{ marginTop: '1.5rem', marginBottom: '1.5rem', padding: '1.5rem', background: 'rgba(255,255,255,0.01)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              📐 Configuración de Datos de Diseño
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0 0' }}>
              Crea tablas de diseño para tus mallas y edita sus parámetros directamente en las celdas.
            </p>
          </div>
          <button 
            className="btn btn-primary"
            style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            onClick={handleAddMesh}
          >
            ➕ Agregar Diseño por Malla
          </button>
        </div>

        {Object.keys(groupedDesigns).length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: '8px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            No hay diseños configurados. Presiona "Agregar Diseño por Malla" para comenzar.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {Object.keys(groupedDesigns).map(mallaName => {
              const rows = groupedDesigns[mallaName];
              return (
                <div key={mallaName} className="glass-panel" style={{ padding: '1.25rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.1)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--primary)' }}>
                      Malla: {mallaName}
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        className="btn btn-primary"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                        onClick={() => handleAddRowToMesh(mallaName)}
                      >
                        ➕ Agregar Fila
                      </button>
                      <button 
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', borderColor: 'var(--danger)', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                        onClick={() => handleDeleteMesh(mallaName)}
                      >
                        🗑️ Eliminar Malla
                      </button>
                    </div>
                  </div>

                  <div className="table-wrapper" style={{ margin: 0, overflowX: 'auto' }}>
                    <table className="data-table" style={{ width: '100%' }}>
                      <thead>
                        <tr style={{ background: 'rgba(0,0,0,0.3)' }}>
                          <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Profundidad (m)</th>
                          <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Taco (m)</th>
                          <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Cámara Aire (m)</th>
                          <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Long. Carga (m)</th>
                          <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Explosivo</th>
                          <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Densidad (g/cc)</th>
                          <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Diámetro</th>
                          <th style={{ fontSize: '0.75rem', padding: '0.5rem' }}>Kg por Pozo</th>
                          <th style={{ fontSize: '0.75rem', padding: '0.5rem', width: '50px' }}>Acción</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row.id}>
                            <td style={{ padding: '0.25rem' }}>
                              <input 
                                type="text"
                                style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', textAlign: 'center', fontSize: '0.8rem' }}
                                value={row.profundidad}
                                onChange={(e) => handleUpdateRowValue(row.id, 'profundidad', e.target.value)}
                                onBlur={() => handleFormatDecimalOnBlur(row.id, 'profundidad')}
                              />
                            </td>
                            <td style={{ padding: '0.25rem' }}>
                              <input 
                                type="text"
                                style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', textAlign: 'center', fontSize: '0.8rem' }}
                                value={row.taco}
                                onChange={(e) => handleUpdateRowValue(row.id, 'taco', e.target.value)}
                                onBlur={() => handleFormatDecimalOnBlur(row.id, 'taco')}
                              />
                            </td>
                            <td style={{ padding: '0.25rem' }}>
                              <input 
                                type="text"
                                style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', textAlign: 'center', fontSize: '0.8rem' }}
                                value={row.camaraAire}
                                onChange={(e) => handleUpdateRowValue(row.id, 'camaraAire', e.target.value)}
                                onBlur={() => handleFormatDecimalOnBlur(row.id, 'camaraAire')}
                              />
                            </td>
                            <td style={{ padding: '0.25rem' }}>
                              <input 
                                type="text"
                                style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', textAlign: 'center', fontSize: '0.8rem' }}
                                value={row.longitudCarga}
                                onChange={(e) => handleUpdateRowValue(row.id, 'longitudCarga', e.target.value)}
                                onBlur={() => handleFormatDecimalOnBlur(row.id, 'longitudCarga')}
                              />
                            </td>
                            <td style={{ padding: '0.25rem' }}>
                              <input 
                                type="text"
                                style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', fontSize: '0.8rem' }}
                                value={row.tipoExplosivo}
                                onChange={(e) => handleUpdateRowValue(row.id, 'tipoExplosivo', e.target.value)}
                              />
                            </td>
                            <td style={{ padding: '0.25rem' }}>
                              <input 
                                type="text"
                                style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', textAlign: 'center', fontSize: '0.8rem' }}
                                value={row.densidad}
                                onChange={(e) => handleUpdateRowValue(row.id, 'densidad', e.target.value)}
                                onBlur={() => handleFormatDecimalOnBlur(row.id, 'densidad')}
                              />
                            </td>
                            <td style={{ padding: '0.25rem' }}>
                              <input 
                                type="text"
                                style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', textAlign: 'center', fontSize: '0.8rem' }}
                                value={row.diametro}
                                onChange={(e) => handleUpdateRowValue(row.id, 'diametro', e.target.value)}
                              />
                            </td>
                            <td style={{ padding: '0.25rem' }}>
                              <input 
                                type="text"
                                style={{ width: '100%', padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'inherit', textAlign: 'center', fontSize: '0.8rem', fontWeight: 'bold' }}
                                value={row.kgPozo}
                                onChange={(e) => handleUpdateRowValue(row.id, 'kgPozo', e.target.value)}
                                onBlur={() => handleFormatDecimalOnBlur(row.id, 'kgPozo')}
                              />
                            </td>
                            <td style={{ padding: '0.25rem', textAlign: 'center' }}>
                              <button 
                                className="btn btn-secondary" 
                                style={{ padding: '0.35rem', minWidth: 'auto', borderColor: 'var(--danger)', color: 'var(--danger)', display: 'inline-flex', alignItems: 'center' }}
                                onClick={() => handleDeleteRow(row.id)}
                                title="Eliminar Fila"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      */}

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
              <th className="tooltip-container" style={{ cursor: 'help' }}>
                Long. Real<br />(m)
                <span className="tooltip-text">Longitud según lo ingresado en OpitBlast</span>
              </th>
              <th className="tooltip-container" style={{ cursor: 'help' }}>
                Taco Real<br />(m)
                <span className="tooltip-text">Taco según lo ingresado en OpitBlast</span>
              </th>
              <th className="tooltip-container" style={{ cursor: 'help' }}>
                Altura<br />Carga (m)
                <span className="tooltip-text">Long. Real - Taco Real</span>
              </th>
              <th className="tooltip-container" style={{ cursor: 'help' }}>
                Carga<br />Teórica (kg)
                <span className="tooltip-text">Altura de carga * Kilos x metro</span>
              </th>
              <th>Carga<br />Total (kg)</th>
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
                    <td className="tooltip-container">
                      {item.longitudReal !== null ? `${item.longitudReal.toFixed(2)} m` : '-'}
                      <span className="tooltip-text">Longitud según lo ingresado en OpitBlast</span>
                    </td>
                    <td className="tooltip-container" style={checkCriticalTaco(item.diametro, item.taco, tacoConfig) ? { backgroundColor: 'rgba(239, 68, 68, 0.15)' } : {}}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center', width: '100%' }}>
                        {checkCriticalTaco(item.diametro, item.taco, tacoConfig) && (
                          <AlertTriangle size={12} style={{ color: 'var(--danger)' }} title="¡Alerta de Taco Crítico!" />
                        )}
                        <span>{item.taco !== null ? `${item.taco.toFixed(2)} m` : '-'}</span>
                      </div>
                      <span className="tooltip-text">Taco según lo ingresado en OpitBlast</span>
                    </td>
                    <td className="tooltip-container">
                      {item.alturaCarga.toFixed(2)} m
                      <span className="tooltip-text">Long. Real - Taco Real</span>
                    </td>
                    <td className="tooltip-container">
                      {item.cargaTeorica.toLocaleString('es-CL')} kg
                      <span className="tooltip-text">Altura de carga * Kilos x metro</span>
                    </td>
                    <td style={{ fontWeight: '600' }}>
                      {item.cargaReal.toLocaleString('es-CL')} kg
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', fontWeight: '400', marginTop: '0.1rem' }}>
                        {item.explosivo} ({item.densidad} g/cc)
                      </span>
                    </td>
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
                                  <span style={{ fontWeight: '600' }}>{formatValue(item.associatedDesign.profundidad, 2)} m</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.2rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>Taco:</span>
                                  <span style={{ fontWeight: '600' }}>{formatValue(item.associatedDesign.taco, 2)} m</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.2rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>Cámara de Aire:</span>
                                  <span style={{ fontWeight: '600' }}>{formatValue(item.associatedDesign.camaraAire, 2)} m</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.2rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>Long. de Carga:</span>
                                  <span style={{ fontWeight: '600' }}>{formatValue(item.associatedDesign.longitudCarga, 2)} m</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.2rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>Kg por pozo:</span>
                                  <span style={{ fontWeight: '700', color: 'var(--primary)' }}>{formatValue(item.associatedDesign.kgPozo, 0)} kg</span>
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

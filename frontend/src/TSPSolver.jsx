import React, { useState, useRef, useEffect } from 'react';
import { FaCity, FaPlay, FaSync, FaBan, FaRoad, FaDna } from 'react-icons/fa';
import './TSP.css'; 

const API_URL = '/api/evolve'; // Ruta al endpoint TSP

const TSPSolver = () => {
    // ESTADOS CRÍTICOS
    const [ciudades, setCiudades] = useState([]);
    const [obstaculos, setObstaculos] = useState([]);
    const [modoDibujo, setModoDibujo] = useState('ciudad'); // 'ciudad' o 'obstaculo'
    
    // ESTADO DE LA SIMULACIÓN
    const [poblacionAct, setPoblacionAct] = useState(null); // Población para enviar al Backend
    const [mejorRuta, setMejorRuta] = useState(null); 
    const [distancia, setDistancia] = useState(0);
    const [generacion, setGeneracion] = useState(0);

    // PARÁMETROS GENÉTICOS
    const [params, setParams] = useState({ tam_pob: 100, tasa_mut: 0.01 });
    const [isEvolving, setIsEvolving] = useState(false);
    const canvasRef = useRef(null);

    // -----------------------------------------------------------
    // 1. MANEJO DE LA INTERACCIÓN CON CANVAS
    // -----------------------------------------------------------

    const handleCanvasClick = (event) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        
        // Normalizar coordenadas (0 a 1) para el Backend
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;

        if (modoDibujo === 'ciudad') {
            setCiudades(prev => [...prev, [x, y]]);
        } else if (modoDibujo === 'obstaculo') {
            setObstaculos(prev => [...prev, [x, y]]);
        }
        // Reiniciar el estado de simulación al cambiar las ciudades
        setPoblacionAct(null); 
        setGeneracion(0);
    };

    // -----------------------------------------------------------
    // 2. FUNCIÓN DE EVOLUCIÓN (Se ejecuta en bucle)
    // -----------------------------------------------------------

    const evolucionarSiguienteGeneracion = async () => {
        if (ciudades.length < 3) return;

        // Datos que se enviarán al Backend
        const payload = {
            ciudades: ciudades,
            obstaculos: obstaculos,
            tam_pob: params.tam_pob,
            tasa_mut: params.tasa_mut,
            poblacion_act: poblacionAct, // Envía la población de la generación anterior
        };
        
        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || `Error ${response.status}`);
            }

            const data = await response.json();
            
            // Actualizar estado para la próxima generación y visualización
            setPoblacionAct(data.poblacion_siguiente);
            setMejorRuta(data.mejor_ruta);
            setDistancia(data.distancia_final);
            setGeneracion(prev => prev + 1);

        } catch (error) {
            console.error("Error en la evolución:", error);
            setIsEvolving(false);
        }
    };

    // -----------------------------------------------------------
    // 3. BUCLE DE EVOLUCIÓN (Simula el paso de generaciones)
    // -----------------------------------------------------------

    useEffect(() => {
        if (!isEvolving || generacion >= 500) { // Límite de 500 para evitar bucle infinito
            return;
        }

        const timer = setTimeout(() => {
            // Llama a la API para calcular la siguiente generación
            evolucionarSiguienteGeneracion(); 
        }, 100); // Pequeño delay para visualización
        
        return () => clearTimeout(timer);
    }, [isEvolving, generacion, ciudades, obstaculos]);

    // -----------------------------------------------------------
    // 4. LÓGICA DE DIBUJO DEL CANVAS
    // -----------------------------------------------------------
    
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        ctx.clearRect(0, 0, W, H);
        
        // 4.1 Dibujar la mejor ruta
        if (mejorRuta && ciudades.length > 1) {
            ctx.strokeStyle = '#27ae60'; // Verde
            ctx.lineWidth = 2;
            ctx.beginPath();
            
            mejorRuta.forEach((ciudad_idx, i) => {
                const [x_norm, y_norm] = ciudades[ciudad_idx];
                const x = x_norm * W;
                const y = y_norm * H;

                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            });
            // Cerrar el circuito TSP
            const [x_start, y_start] = ciudades[mejorRuta[0]];
            ctx.lineTo(x_start * W, y_start * H);
            ctx.stroke();
        }

        // 4.2 Dibujar Ciudades
        ciudades.forEach(([x_norm, y_norm], i) => {
            const x = x_norm * W;
            const y = y_norm * H;
            ctx.fillStyle = '#3498db'; // Azul
            ctx.beginPath();
            ctx.arc(x, y, 7, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#fff';
            ctx.font = '10px Arial';
            ctx.fillText(i, x - 3, y + 3);
        });
        
        // 4.3 Dibujar Obstáculos
        obstaculos.forEach(([x_norm, y_norm]) => {
            const x = x_norm * W;
            const y = y_norm * H;
            ctx.fillStyle = '#e74c3c'; // Rojo (zona prohibida)
            ctx.beginPath();
            ctx.arc(x, y, 15, 0, Math.PI * 2); // Círculo de 15px de radio
            ctx.fill();
        });

    }, [ciudades, obstaculos, mejorRuta]);

    // -----------------------------------------------------------
    // 5. RENDERIZADO
    // -----------------------------------------------------------
    return (
        <div className="solver-container tsp-container">
            <h1><FaDna /> TSP: Algoritmos Genéticos</h1>

            <div className="main-layout">
                {/* --- Panel de Controles --- */}
                <div className="control-panel">
                    <h3><FaRoad /> Interacción y Parámetros</h3>
                    
                    {/* Botones de Modo */}
                    <div className="mode-controls">
                        <button 
                            onClick={() => setModoDibujo('ciudad')} 
                            className={modoDibujo === 'ciudad' ? 'active-mode' : ''}
                        >
                            <FaCity /> Añadir Ciudad
                        </button>
                        <button 
                            onClick={() => setModoDibujo('obstaculo')} 
                            className={modoDibujo === 'obstaculo' ? 'active-mode' : ''}
                        >
                            <FaBan /> Añadir Obstáculo
                        </button>
                    </div>

                    <div className="info-msg">
                        Modo actual: **{modoDibujo.toUpperCase()}**. Haz clic en el mapa para dibujar.
                    </div>
                    
                    {/* Botón de Inicio/Reset */}
                    <button 
                        onClick={() => setIsEvolving(prev => !prev)}
                        disabled={ciudades.length < 3}
                        className={isEvolving ? 'stop-btn' : 'play-btn'}
                    >
                        {isEvolving ? (
                            <>
                                <FaSync /> Detener Evolución (Gen {generacion})
                            </>
                        ) :(
                            <>
                                <FaPlay /> Iniciar Evolución
                            </>
                            
                        )}
                    </button>

                    <button 
                        onClick={() => { setCiudades([]); setObstaculos([]); setGeneracion(0); setMejorRuta(null); }}
                        className='reset-btn'
                    >
                        <FaSync /> Resetear Mapa
                    </button>
                    
                    {/* Parámetros Genéticos */}
                    <h3 style={{marginTop: '20px'}}><FaDna /> Parámetros AG</h3>
                    <div className="input-grid">
                        <label>Tamaño Población:</label>
                        <input type="number" value={params.tam_pob} onChange={(e) => setParams(p => ({...p, tam_pob: parseInt(e.target.value) || 0}))} min="10" max="500" />
                        
                        <label>Tasa Mutación:</label>
                        <input type="number" value={params.tasa_mut} onChange={(e) => setParams(p => ({...p, tasa_mut: parseFloat(e.target.value) || 0}))} min="0.001" max="1" step="0.001" />
                    </div>

                    {/* Resumen de Resultados */}
                    <div className="results-card">
                        <h4>Ciudades: {ciudades.length}</h4>
                        <h4>Distancia Actual: <strong>{distancia.toFixed(2)}</strong></h4>
                    </div>

                </div>

                {/* --- Área de Visualización (Canvas) --- */}
                <div className="visualization-area">
                    <canvas 
                        ref={canvasRef} 
                        width="800" 
                        height="600"
                        onClick={handleCanvasClick}
                        className="tsp-canvas"
                    />
                </div>
            </div>
        </div>
    );
};

export default TSPSolver;
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional

from .tsp_logica import ejec_alg_genetico 

app = FastAPI(title="TSP Algoritmo Genético")

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- MODELO DE DATOS para TSP ---
class ParamsTSP(BaseModel):
    ciudades: List[List[float]] = Field(..., min_items=3) # Coordenadas [x, y]
    obstaculos: List[List[float]] = Field(default_factory=list) # Centros de obstáculos
    tam_pob: int = Field(100, gt=0, le=500)
    tasa_mut: float = Field(0.01, ge=0, le=1)
    poblacion_act: Optional[List[List[int]]] = Field(None) # Población de la generación anterior


@app.get("/")
def estado_api():
    return {"msg": "API de TSP con Algoritmos Genéticos Activa"}

@app.post("/api/evolve")
def evolucionar_tsp(datos_entrada: ParamsTSP):
    """
    Ejecuta una generación del Algoritmo Genético para TSP y devuelve la siguiente población.
    """
    try:
        if len(datos_entrada.ciudades) < 3:
             raise HTTPException(status_code=400, detail="Se necesitan al menos 3 ciudades.")
             
        resultados = ejec_alg_genetico(
            ciudades=datos_entrada.ciudades,
            obstaculos=datos_entrada.obstaculos,
            Tam_Pob=datos_entrada.tam_pob,
            Mut_Tasa=datos_entrada.tasa_mut,
            poblacion_actual=datos_entrada.poblacion_act
        )
         
        return {
            "poblacion_siguiente": resultados["poblacion_siguiente"],
            "mejor_ruta": resultados["mejor_ruta_actual"],
            "distancia_final": resultados["mejor_distancia"],
            "mejor_aptitud": resultados["mejor_aptitud"],
        }
    except Exception as e:
        print(f"Error en Algoritmo Genético: {e}") 
        raise HTTPException(status_code=500, detail=f"Error en evolución: {str(e)}")
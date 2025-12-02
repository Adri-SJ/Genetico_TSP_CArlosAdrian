import numpy as np
import random
from typing import List, Dict, Any

# =================================================================
# 1. FUNCIONES AUXILIARES
# =================================================================

def calc_dist(ciudad_A: List[float], ciudad_B: List[float]) -> float:
    """Calcula la distancia euclidiana entre dos ciudades (coordenadas [x, y])."""
    return np.sqrt((ciudad_A[0] - ciudad_B[0])**2 + (ciudad_A[1] - ciudad_B[1])**2)

def calc_long_ruta(ruta: List[int], ciudades: List[List[float]], obstaculos: List[List[float]]) -> float:
    """Calcula la longitud total de la ruta y aplica penalización por obstáculos."""
    long_total = 0.0
    num_ciudades = len(ruta)
    
    mapa_ciudades = {i: ciudades[i] for i in range(len(ciudades))}
    
    for i in range(num_ciudades):
        ciudad_idx_A = ruta[i]
        ciudad_idx_B = ruta[(i + 1) % num_ciudades] # Vuelve a la ciudad inicial
        
        long_total += calc_dist(mapa_ciudades[ciudad_idx_A], mapa_ciudades[ciudad_idx_B])
        
        for obs_centro in obstaculos:
            # Si el punto medio de la ruta está cerca del obstáculo, penalizar
            punto_medio = [
                (mapa_ciudades[ciudad_idx_A][0] + mapa_ciudades[ciudad_idx_B][0]) / 2,
                (mapa_ciudades[ciudad_idx_A][1] + mapa_ciudades[ciudad_idx_B][1]) / 2
            ]
            if calc_dist(punto_medio, obs_centro) < 0.1: # Radio de penalización
                 long_total += 500.0 # Gran penalización
                 break
                 
    # La aptitud (fitness) es el inverso de la distancia total
    # Si la ruta es más corta, la aptitud es más alta.
    return 1.0 / long_total if long_total > 0 else 0.001


# =================================================================
# 2. OPERADORES GENÉTICOS
# =================================================================

def gen_pob_inicial(num_ciudades: int, Tam_Pob: int) -> List[List[int]]:
    """Genera la población inicial aleatoria."""
    ciudades_indices = list(range(num_ciudades))
    poblacion = []
    for _ in range(Tam_Pob):
        ruta = ciudades_indices[:]
        random.shuffle(ruta) # Mezcla aleatoriamente las ciudades
        poblacion.append(ruta)
    return poblacion

def seleccion(poblacion: List[List[int]], aptitudes: List[float], Tam_Pob: int) -> List[List[int]]:
    """Selección por torneo (torneo simple)."""
    seleccionados = []
    for _ in range(Tam_Pob):
        # Elegir dos individuos aleatorios
        padre1_idx = random.randint(0, Tam_Pob - 1)
        padre2_idx = random.randint(0, Tam_Pob - 1)
        
        # El individuo con mejor aptitud (mayor valor) gana el torneo
        if aptitudes[padre1_idx] >= aptitudes[padre2_idx]:
            seleccionados.append(poblacion[padre1_idx])
        else:
            seleccionados.append(poblacion[padre2_idx])
    return seleccionados

def cruce_orden(padre1: List[int], padre2: List[int]) -> List[int]:
    """Cruce de Orden (Order Crossover - OX1), ideal para TSP."""
    tam = len(padre1)
    hijo = [-1] * tam
    
    # Elegir puntos de corte aleatorios
    inicio = random.randint(0, tam - 1)
    fin = random.randint(0, tam - 1)
    if inicio > fin: inicio, fin = fin, inicio
    
    # Copiar el segmento central del padre 1
    hijo[inicio:fin + 1] = padre1[inicio:fin + 1]
    
    # Llenar el resto con el orden del padre 2
    puntero_hijo = (fin + 1) % tam
    for ciudad in padre2:
        if ciudad not in hijo:
            hijo[puntero_hijo] = ciudad
            puntero_hijo = (puntero_hijo + 1) % tam
            
    return hijo

def mutacion_intercambio(ruta: List[int], Mut_Tasa: float) -> List[int]:
    """Mutación por intercambio: intercambia dos ciudades aleatoriamente."""
    if random.random() < Mut_Tasa:
        idx1 = random.randint(0, len(ruta) - 1)
        idx2 = random.randint(0, len(ruta) - 1)
        ruta[idx1], ruta[idx2] = ruta[idx2], ruta[idx1]
    return ruta

# =================================================================
# 3. FUNCIÓN DE EVOLUCIÓN PRINCIPAL
# =================================================================

def ejec_alg_genetico(
    ciudades: List[List[float]],
    obstaculos: List[List[float]],
    Tam_Pob: int,
    Mut_Tasa: float,
    poblacion_actual: List[List[int]] = None # Recibe la población de la generación anterior
) -> Dict[str, Any]:
    
    num_ciudades = len(ciudades)
    
    if poblacion_actual is None:
        poblacion = gen_pob_inicial(num_ciudades, Tam_Pob)
    else:
        poblacion = poblacion_actual
        
    aptitudes = [
        calc_long_ruta(ruta, ciudades, obstaculos) 
        for ruta in poblacion
    ]
    
    seleccionados = seleccion(poblacion, aptitudes, Tam_Pob)
    nueva_poblacion = []
    
    mejor_ruta_idx = np.argmax(aptitudes)
    nueva_poblacion.append(poblacion[mejor_ruta_idx])
    
    for i in range(1, Tam_Pob):
        padre1 = random.choice(seleccionados)
        padre2 = random.choice(seleccionados)
        
        # Cruce
        hijo = cruce_orden(padre1, padre2)
        
        # Mutación
        hijo_mutado = mutacion_intercambio(hijo, Mut_Tasa)
        nueva_poblacion.append(hijo_mutado)
        
    
    aptitudes_nuevas = [
        calc_long_ruta(ruta, ciudades, obstaculos) 
        for ruta in nueva_poblacion
    ]
    
    mejor_hijo_idx = np.argmax(aptitudes_nuevas)
    mejor_ruta = nueva_poblacion[mejor_hijo_idx]
    
    # La distancia real es el inverso de la aptitud
    mejor_distancia = 1.0 / aptitudes_nuevas[mejor_hijo_idx]
    
    return {
        "poblacion_siguiente": nueva_poblacion, # CRÍTICO: Se devuelve para la siguiente llamada
        "mejor_ruta_actual": mejor_ruta,
        "mejor_distancia": round(mejor_distancia, 2),
        "mejor_aptitud": round(aptitudes_nuevas[mejor_hijo_idx], 4)
    }
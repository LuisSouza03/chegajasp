import type {
    Linha,
    Parada,
    PosicaoLinha,
    PrevisaoLinha
} from '../models/sptrans.type';

import { api } from './api';

// Buscar linhas pelo letreiro 
export async function buscarLinhas(termo: string): Promise<Linha[]> {
    const response = await api.get<Linha[]>(`/Linha/Buscar?termosBusca=${termo}`);
    return response.data;
}

// Posição em tempo real dos ônibus de uma linha
export async function buscarPosicaoLinha(codigoLinha: number): Promise<PosicaoLinha> {
    const response = await api.get<PosicaoLinha>(`/Posicao/Linha?codigoLinha=${codigoLinha}`);
    return response.data;
}

// Paradas de uma linha
export async function buscarParadasPorLinha(codigoLinha: number): Promise<Parada[]> {
    const response = await api.get<Parada[]>(`/Parada/BuscarParadasPorLinha?codigoLinha=${codigoLinha}`);
    return response.data;
}

// Previsão de chegada de uma linha
export async function buscarPrevisaoLinha(codigoLinha: number): Promise<PrevisaoLinha> {
    const response = await api.get<PrevisaoLinha>(`/Previsao/Linha?codigoLinha=${codigoLinha}`);
    return response.data;
}
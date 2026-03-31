// Retorno de /Linha/Buscar
export interface Linha {
    cl: number;                // código da linha
    lc: boolean;               // Circular
    lt: string;          // ex: "8000"
    sl: number;           // 1 = terminal principal, 2 = secundário
    tl: number;
    tp: string;   // ex: "Term. Lapa"
    ts: string;   // ex: "Term. Santana"
}


// Retorno de /Posicao/Linha
export interface PosicaoLinha {
    hr: string;                // horário da consulta
    vs: Veiculo[];             // veículos
}

export interface Veiculo {
    p: number;                 // prefixo do veículo
    a: boolean;                // acessível?
    ta: string;                // horário da última atualização
    py: number;                // latitude
    px: number;                // longitude
}

// Retorno de /Parada/BuscarParadasPorLinha
export interface Parada {
    cp: number;                // código da parada
    np: string;                // nome da parada
    ed: string;                // endereço
    py: number;                // latitude
    px: number;                // longitude
}

// Retorno de /Previsao/Linha
export interface PrevisaoLinha {
    hr: string;
    ps: PrevisaoParada[];
}

export interface PrevisaoParada {
    cp: number;                // código da parada
    np: string;                // nome da parada
    py: number;
    px: number;
    vs: PrevisaoVeiculo[];
}

export interface PrevisaoVeiculo {
    p: string;                 // prefixo
    t: string;                 // previsão de chegada (ex: "10 min")
    a: boolean;                // acessível?
}
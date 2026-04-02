import axios from 'axios';

const SPTRANS_BASE_URL = "http://api.olhovivo.sptrans.com.br/v2.1";
const LOGIN_PATH = "/Login/Autenticar";
const spTransToken = process.env.EXPO_PUBLIC_SPTRANS_TOKEN;
let autenticado = false;
let autenticacaoEmAndamento: Promise<void> | null = null;

type RequestConfigComRetry = {
    _retry?: boolean;
    url?: string;
};

export const api = axios.create({
    baseURL: SPTRANS_BASE_URL,
    withCredentials: true
});

const authApi = axios.create({
    baseURL: SPTRANS_BASE_URL,
    withCredentials: true
});

function isLoginRequest(url?: string): boolean {
    return url?.includes(LOGIN_PATH) ?? false;
}

api.interceptors.response.use(
    response => response,
    async error => {
        const config = error.config as RequestConfigComRetry | undefined;

        if (
            error.response?.status === 401 &&
            config &&
            !config._retry &&
            !isLoginRequest(config.url)
        ) {
            autenticado = false;
            config._retry = true;
            await autenticar(true);
            return api.request(error.config);
        }

        return Promise.reject(error);
    }
);

api.interceptors.request.use(async config => {
    if (!isLoginRequest(config.url)) {
        await autenticar();
    }

    return config;
});

export async function autenticar(forcar = false): Promise<void> {
    if (!spTransToken) {
        throw new Error('EXPO_PUBLIC_SPTRANS_TOKEN nao configurado no ambiente.');
    }

    if (autenticado && !forcar) {
        return;
    }

    if (!autenticacaoEmAndamento || forcar) {
        autenticacaoEmAndamento = (async () => {
            const response = await authApi.post<boolean>(`${LOGIN_PATH}?token=${spTransToken}`,
                {},
                { withCredentials: true }
            );

            if (response.data !== true) {
                throw new Error('A autenticacao na SPTrans retornou false.');
            }

            autenticado = true;
        })()
            .catch(error => {
                autenticado = false;
                throw error;
            })
            .finally(() => {
                autenticacaoEmAndamento = null;
            });
    }

    await autenticacaoEmAndamento;
}

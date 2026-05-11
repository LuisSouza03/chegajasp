import axios from 'axios';

// Use HTTPS to evitar problemas de rede em builds modernos (Android 9+ pode bloquear HTTP não-criptografado).
const SPTRANS_BASE_URL = "https://api.olhovivo.sptrans.com.br/v2.1";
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
            try {
                const response = await authApi.post<boolean>(`${LOGIN_PATH}?token=${spTransToken}`,
                    {},
                    { withCredentials: true }
                );

                if (response.data !== true) {
                    throw new Error('A autenticacao na SPTrans retornou false. Verifique o token.');
                }

                autenticado = true;
            } catch (error: any) {
                autenticado = false;
                const status = error?.response?.status;
                const data = error?.response?.data;
                const message = `Falha de autenticação SPTrans (status=${status}) ${data ?? error.message}`;
                console.error(message, error);
                throw new Error(message);
            }
        })()
            .finally(() => {
                autenticacaoEmAndamento = null;
            });
    }

    await autenticacaoEmAndamento;
}

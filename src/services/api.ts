import axios from 'axios';

const BASE_URL = "http://api.olhovivo.sptrans.com.br/v2.1";
const TOKEN = "6748bef31eb4105cee39e1d1a051c3c5e909927986379528b1377d7f9a8b0980";

export const api = axios.create({
    baseURL: BASE_URL,
    withCredentials: true
});

api.interceptors.request.use(response => response, async error => {
    if (error.response?.status === 401) {
        await autenticar();
        return api.request(error.config);
    }
    return Promise.reject(error);
})

export async function autenticar(): Promise<boolean> {
    const response = await api.post<boolean>(`${BASE_URL}/Login/Autenticar?token=${TOKEN}`,
        {},
        { withCredentials: true }
    );

    return response.data;
}
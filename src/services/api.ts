import { SPTRANS_BASE_URL, SPTRANS_TOKEN } from '@env';
import axios from 'axios';

if (!SPTRANS_BASE_URL) {
    throw new Error('SPTRANS_BASE_URL is not defined. Add it to your .env file.');
}

if (!SPTRANS_TOKEN) {
    throw new Error('SPTRANS_TOKEN is not defined. Add it to your .env file.');
}

export const api = axios.create({
    baseURL: SPTRANS_BASE_URL,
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
    const response = await api.post<boolean>(`/Login/Autenticar?token=${SPTRANS_TOKEN}`,
        {},
        { withCredentials: true }
    );

    return response.data;
}
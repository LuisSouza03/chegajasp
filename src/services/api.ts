
import axios from 'axios';


export const api = axios.create({
    baseURL: "http://api.olhovivo.sptrans.com.br/v2.1",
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
    const response = await api.post<boolean>(`/Login/Autenticar?token=9ed36f3189402d04455ce98ac41097e4d92af2ac01b581bd31f234ac260b30c4`,
        {},
        { withCredentials: true }
    );

    return response.data;
}
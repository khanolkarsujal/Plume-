import axios from 'axios';
import queryString from 'query-string';
import { API_BASE_URL } from './config';

const httpClient = axios.create({
    baseURL: API_BASE_URL,
    paramsSerializer: { serialize: params => queryString.stringify(params) }
});

httpClient.defaults.headers.common['Content-Type'] = 'application/json';

export const httpGet = ({
    url,
    ...params
}: {
    url: string;
} & Record<string, string>) => {
    return httpClient.get(url, { params }).then(res => res.data);
};

export default httpClient;

export const externalHttpGet = (url: string) => axios.get(url).then(res => res.data);

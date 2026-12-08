const envApiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || '').trim();

function resolveClientApiBase(): string {
    if (envApiBase.startsWith('https://') || envApiBase.startsWith('http://')) {
        try {
            const parsed = new URL(envApiBase);
            const cleanPath = parsed.pathname.replace(/\/+$/, '');
            const apiPath = cleanPath === '' ? '/api/v1' : cleanPath;
            if (typeof window !== 'undefined' && parsed.hostname.endsWith('.run.app')) {
                return `${window.location.origin}${apiPath}`;
            }
            return `${parsed.origin}${apiPath}`;
        } catch {
            // Fall through to local /api/v1 fallback
        }
    }

    const relPath = envApiBase.startsWith('/') ? envApiBase.replace(/\/+$/, '') || '/api/v1' : '/api/v1';
    if (typeof window !== 'undefined') {
        return `${window.location.origin}${relPath}`;
    }
    return relPath;
}

export const API_BASE_URL = resolveClientApiBase();
export const MS_ENTRA_CLIENT_ID = process.env.NEXT_PUBLIC_MS_ENTRA_CLIENT_ID;
export const MS_ENTRA_TENANT_ID = process.env.NEXT_PUBLIC_MS_ENTRA_TENANT_ID;
export const MS_ENTRA_REDIRECT_URL = process.env.NEXT_PUBLIC_MS_ENTRA_REDIRECT_URL;
export const MS_SESSION_STORAGE_KEY = `msal.token.keys.${MS_ENTRA_CLIENT_ID}`;

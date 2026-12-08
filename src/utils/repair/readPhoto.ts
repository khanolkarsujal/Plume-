import type { PhotoRecord } from '@/types/repair.types';

const MAX_EDGE_PX = 640;
const JPEG_QUALITY = 0.7;

/** Downscale an image file to a small JPEG data URL so several photos fit in sessionStorage. */
export const readPhoto = (file: File): Promise<PhotoRecord> =>
    new Promise((resolve, reject) => {
        if (!file.type.startsWith('image/')) {
            reject(new Error(`${file.name} is not an image.`));
            return;
        }
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const scale = Math.min(1, MAX_EDGE_PX / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                URL.revokeObjectURL(url);
                reject(new Error('Could not process the image.'));
                return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
            URL.revokeObjectURL(url);
            resolve({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                name: file.name,
                dataUrl,
            });
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error(`${file.name} could not be read as an image.`));
        };
        img.src = url;
    });

import { CH4_PRIMARY_COLOR, CO2_PRIMARY_COLOR } from '@/utils/globals';

type StyleImageInterface = {
    width: number;
    height: number;
    data: Uint8ClampedArray | Uint8Array;
    onAdd?: () => void;
    render: () => boolean;
    context?: CanvasRenderingContext2D | null;
};

type MapLike = {
    hasImage: (id: string) => boolean;
    addImage: (id: string, image: any) => void;
    triggerRepaint: () => void;
};

const size = 36;
const lineWidth = 3;
const duration = 5000;
const toRad = (d: number) => (Math.PI / 180) * d;

export const CH4_ACTIVE_SOURCE_MARKER_ID = 'ch4ActiveSourceMarker';
export const CO2_ACTIVE_SOURCE_MARKER_ID = 'co2ActiveSourceMarker';

function createCircleMarkerImageData(strokeColor: string): ImageData {
    const s = 20;
    const canvas = document.createElement('canvas');
    canvas.width = s;
    canvas.height = s;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, s, s);
    ctx.beginPath();
    ctx.arc(10, 10, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, 10, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
    return ctx.getImageData(0, 0, s, s);
}

function createActivePlumeImageData(): ImageData {
    const s = 20;
    const canvas = document.createElement('canvas');
    canvas.width = s;
    canvas.height = s;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, s, s);
    ctx.beginPath();
    ctx.arc(10, 10, 6.5, 0, Math.PI * 2);
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = '#D95F18';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(10, 10, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = '#D95F18';
    ctx.fill();
    return ctx.getImageData(0, 0, s, s);
}

export const addActiveSourceMarkers = (map: MapLike) => {
    if (!map.hasImage('ch4SourceMarker')) {
        map.addImage('ch4SourceMarker', createCircleMarkerImageData('#D95F18'));
    }
    if (!map.hasImage('co2SourceMarker')) {
        map.addImage('co2SourceMarker', createCircleMarkerImageData('#d00a75'));
    }
    if (!map.hasImage('activePlumeMarker')) {
        map.addImage('activePlumeMarker', createActivePlumeImageData());
    }

    const getActiveSourceMarker = (gas: 'ch4' | 'co2'): StyleImageInterface => {
        return {
            width: size,
            height: size,
            data: new Uint8Array(size * size * 4),
            onAdd: function () {
                const canvas = document.createElement('canvas');
                canvas.width = this.width;
                canvas.height = this.height;
                this.context = canvas.getContext('2d', { willReadFrequently: true });
            },
            render: function () {
                const t = (performance.now() % duration) / duration;
                const context = this.context;
                if (!context) return true;

                context.clearRect(0, 0, this.width, this.height);
                context.save();
                context.translate(this.width / 2, this.height / 2);
                context.rotate(t * Math.PI * 2);
                context.translate(-this.width / 2, -this.height / 2);

                const x = this.width / 2;
                const y = this.height / 2;
                const radius = this.width / 2 - lineWidth;

                context.lineWidth = lineWidth;

                context.beginPath();
                context.arc(x, y, radius, toRad(0), toRad(90));
                context.strokeStyle = 'white';
                context.stroke();

                context.beginPath();
                context.arc(x, y, radius, toRad(90), toRad(180));
                context.strokeStyle = gas === 'ch4' ? CH4_PRIMARY_COLOR : CO2_PRIMARY_COLOR;
                context.stroke();

                context.beginPath();
                context.arc(x, y, radius, toRad(180), toRad(270));
                context.strokeStyle = 'white';
                context.stroke();

                context.beginPath();
                context.arc(x, y, radius, toRad(270), toRad(360));
                context.strokeStyle = gas === 'ch4' ? CH4_PRIMARY_COLOR : CO2_PRIMARY_COLOR;
                context.stroke();

                context.restore();
                this.data = context.getImageData(0, 0, this.width, this.height).data;
                map.triggerRepaint();
                return true;
            }
        };
    };

    if (!map.hasImage(CH4_ACTIVE_SOURCE_MARKER_ID)) {
        map.addImage(CH4_ACTIVE_SOURCE_MARKER_ID, getActiveSourceMarker('ch4'));
    }
    if (!map.hasImage(CO2_ACTIVE_SOURCE_MARKER_ID)) {
        map.addImage(CO2_ACTIVE_SOURCE_MARKER_ID, getActiveSourceMarker('co2'));
    }
};

interface Window {
    gtag: (...args: any[]) => void;
    dataLayer: Record<string, any>;
}

declare module '*.svg' {
    import React from 'react';
    const SVG: React.FC<React.SVGProps<SVGSVGElement>>;
    export default SVG;
}

import { IBM_Plex_Sans, Inter } from 'next/font/google';
import localFont from 'next/font/local';

const inter = Inter({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    variable: '--font-primary',
    fallback: ['ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif']
});

const ibmPlexSans = IBM_Plex_Sans({
    subsets: ['latin'],
    weight: ['400', '500', '600'],
    variable: '--font-ibm-plex-sans',
    fallback: ['ui-sans-serif', 'system-ui', 'sans-serif']
});

const Graphik = localFont({
    src: [
        {
            path: '../assets/fonts/Graphik/Graphik400.woff2',
            weight: '400',
            style: 'normal'
        },
        {
            path: '../assets/fonts/Graphik/Graphik400.woff',
            weight: '400',
            style: 'normal'
        },
        {
            path: '../assets/fonts/Graphik/Graphik500.woff2',
            weight: '500',
            style: 'normal'
        },
        {
            path: '../assets/fonts/Graphik/Graphik500.woff',
            weight: '500',
            style: 'normal'
        },
        {
            path: '../assets/fonts/Graphik/Graphik600.woff2',
            weight: '600',
            style: 'normal'
        },
        {
            path: '../assets/fonts/Graphik/Graphik600.woff',
            weight: '600',
            style: 'normal'
        },
        {
            path: '../assets/fonts/Graphik/Graphik700.woff2',
            weight: '700',
            style: 'normal'
        },
        {
            path: '../assets/fonts/Graphik/Graphik700.woff',
            weight: '700',
            style: 'normal'
        }
    ],
    variable: '--font-primary',
    fallback: ['Helvetica', 'ui-sans-serif']
});

const fonts = {
    Graphik,
    Inter: inter,
    IbmPlexSans: ibmPlexSans
};

export default fonts;

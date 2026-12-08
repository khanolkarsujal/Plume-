import Head from 'next/head';
import NextAdapterPages from 'next-query-params/pages';
import { QueryParamProvider } from 'use-query-params';
import { ReactElement, ReactNode, useEffect } from 'react';
import { NextPage } from 'next';
import type { AppProps } from 'next/app';
import useGTM from '@/hooks/useGTM';
import fonts from '@/utils/fonts';
import '@/utils/plugins';
import '@/styles/globals.css';
import '@/styles/main.scss';

export type NextPageWithLayout<P = object, IP = P> = NextPage<P, IP> & {
    getLayout?: (page: ReactElement) => ReactNode;
};

type AppPropsWithLayout = AppProps & {
    Component: NextPageWithLayout;
};

export default function App({ Component, pageProps }: AppPropsWithLayout) {
    const getLayout = Component.getLayout ?? (page => page);

    useGTM();

    useEffect(() => {
        document.body.style.display = 'block';
        document.documentElement.classList.add(fonts.Inter.variable);
        document.body.classList.add(fonts.Inter.className);
    }, []);

    return (
        <QueryParamProvider adapter={NextAdapterPages}>
            <Head>
                <meta name='viewport' content='width=device-width, initial-scale=1' />
                <link rel='icon' href='/favicons/favicon.ico' />
                <link rel='apple-touch-icon' sizes='180x180' href='/favicons/apple-touch-icon.png' />
                <link rel='icon' type='image/png' sizes='32x32' href='/favicons/favicon-32x32.png' />
                <link rel='icon' type='image/png' sizes='16x16' href='/favicons/favicon-16x16.png' />
                <link rel='mask-icon' href='/favicons/safari-pinned-tab.svg' color='#5bbad5' />
                <meta name='msapplication-TileColor' content='#da532c' />
                <meta name='theme-color' content='#ffffff' />
            </Head>

            <div id='root' className={`${fonts.Inter.className} ${fonts.Inter.variable}`}>
                <main id='main'>{getLayout(<Component {...pageProps} />)}</main>
            </div>
        </QueryParamProvider>
    );
}

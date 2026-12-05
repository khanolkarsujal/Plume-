import Head from 'next/head';
import type { ReactElement } from 'react';
import ConfirmationDashboard from '@/components/organisms/ConfirmationDashboard/ConfirmationDashboard';
import EmptyStageLayout from '@/layouts/EmptyStageLayout/EmptyStageLayout';
import type { NextPageWithLayout } from './_app';

const ConfirmationPage: NextPageWithLayout = () => (
    <>
        <Head>
            <title>Confirmation | Methane Plume Explorer</title>
        </Head>
        <ConfirmationDashboard />
    </>
);

ConfirmationPage.getLayout = function getLayout(page: ReactElement) {
    return <EmptyStageLayout>{page}</EmptyStageLayout>;
};

export default ConfirmationPage;

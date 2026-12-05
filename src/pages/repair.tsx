import Head from 'next/head';
import type { ReactElement } from 'react';
import RepairDashboard from '@/components/organisms/RepairDashboard/RepairDashboard';
import EmptyStageLayout from '@/layouts/EmptyStageLayout/EmptyStageLayout';
import type { NextPageWithLayout } from './_app';

const RepairPage: NextPageWithLayout = () => (
    <>
        <Head>
            <title>Repair | Methane Plume Explorer</title>
        </Head>
        <RepairDashboard />
    </>
);

RepairPage.getLayout = function getLayout(page: ReactElement) {
    return <EmptyStageLayout>{page}</EmptyStageLayout>;
};

export default RepairPage;

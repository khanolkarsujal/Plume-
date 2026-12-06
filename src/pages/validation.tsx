import Head from "next/head";
import type { ReactElement } from "react";
import StageGuard from "@/components/organisms/StageGuard/StageGuard";
import ValidationDashboardV2 from "@/components/organisms/ValidationDashboard/ValidationDashboardV2";
import EmptyStageLayout from "@/layouts/EmptyStageLayout/EmptyStageLayout";
import type { NextPageWithLayout } from "./_app";

const ValidationPage: NextPageWithLayout = () => (
  <>
    <Head>
      <title>Validation | Methane Plume Explorer</title>
    </Head>
    <StageGuard requiredStage="Validation">
      <ValidationDashboardV2 />
    </StageGuard>
  </>
);

ValidationPage.getLayout = function getLayout(page: ReactElement) {
  return <EmptyStageLayout>{page}</EmptyStageLayout>;
};

export default ValidationPage;

import { useRouter } from 'next/router';
import { MouseEvent, useState } from 'react';
import type { SelectedPlumeContext } from '@/types/investigation.types';
import { useInvestigationStore } from '@/store/useInvestigationStore/useInvestigationStore';
import { useSetPopupMessage } from '@/store/usePopupMessageStore/usePopupMessageStore';
import ButtonBox from '@/components/atoms/ButtonBox/ButtonBox';
import ButtonUnderline from '@/components/atoms/ButtonUnderline/ButtonUnderline';
import Tooltip from '@/components/atoms/Tooltip/Tooltip';
import ReportPopup from '../ReportModal/ReportModal';
import styles from './SourceDetailsFooter.module.scss';

type SourceDetailsFooterProps = {
    selectedPlumeContext?: SelectedPlumeContext | null;
};

const SourceDetailsFooter = ({ selectedPlumeContext }: SourceDetailsFooterProps) => {
    const router = useRouter();
    const setMessage = useSetPopupMessage();
    const setSelectedPlume = useInvestigationStore(state => state.setSelectedPlume);

    const onInvestigateClickHandler = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        if (selectedPlumeContext) {
            setSelectedPlume(selectedPlumeContext);
            router.push({
                pathname: '/confirmation',
                query: {
                    source: selectedPlumeContext.sourceName,
                    plume: selectedPlumeContext.plumeId,
                },
            });
            return;
        }
        router.push('/confirmation');
    };

    const onShareClickHandler = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        navigator.clipboard.writeText(window.location.href);

        setMessage('Source URL copied to clipboard');
    };

    return (
        <section className={styles.container}>
            <ButtonBox
                className={styles.investigate}
                details
                disabled={!selectedPlumeContext}
                ariaLabel='Investigate Plume'
                onClick={onInvestigateClickHandler}
            >
                Investigate Plume
            </ButtonBox>
            <div className={styles.actions}>
                <ButtonUnderline bold ariaLabel='Share Source URL to clipboard' onClick={onShareClickHandler}>
                    Share
                    <Tooltip text='Copy Source URL' inline />
                </ButtonUnderline>
                <Report propClassName={styles.right} />
            </div>
        </section>
    );
};

export default SourceDetailsFooter;

const Report = ({ propClassName }: { propClassName: string }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <ButtonBox className={propClassName} details onClick={() => setIsOpen(true)} outline transparent>
                Comment/Report
            </ButtonBox>
            <ReportPopup portalId='popups' isOpen={isOpen} onClose={() => setIsOpen(false)} />
        </>
    );
};

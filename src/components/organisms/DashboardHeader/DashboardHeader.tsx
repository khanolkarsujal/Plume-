import { AOIControls } from '@/components/atoms/AOIControls/AOIControls';
import DashboardCounter from '@/components/atoms/DashboardCounter/DashboardCounter';
import DashboardLivesearch from '@/components/molecules/DashboardLivesearch/DashboardLivesearch';
import DashboardFilterTags from '../DashboardFilterTags/DashboardFilterTags';
import styles from './DashboardHeader.module.scss';

const DashboardHeader = () => {
    return (
        <div className={styles.header}>
            <DashboardLivesearch />
            <AOIControls />
            <DashboardFilterTags />
            <DashboardCounter />
        </div>
    );
};

export default DashboardHeader;

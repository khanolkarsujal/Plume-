import HeatmapLegend from '@/components/atoms/HeatmapLegend/HeatmapLegend';
import DashboardPanelItem from '@/components/molecules/DashboardPanelItem/DashboardPanelItem';
import SceneList from '@/components/molecules/SceneList/SceneList';
import Sources from '../Sources/Sources';
import SummaryStatistics from '../SummaryStatistics/SummaryStatistics';
import {
    SummaryStatisticsToggle,
    ResetCamera,
    ZoomIn,
    ZoomOut,
    SourceListToggle,
    LayersPanelToggle,
    AccessibilityToggle,
    MeasureToggle
} from './DashboardPanel.items';
import styles from './DashboardPanel.module.scss';

const DashboardPanel = () => {
    return (
        <div className={styles.panel}>
            {/** Bottom left  */}
            <DashboardPanelItem position='bottom-left' direction='row' gap='big'>
                <HeatmapLegend />
            </DashboardPanelItem>

            {/** Top right */}
            <DashboardPanelItem position='top-right'>
                <SourceListToggle tooltipPosition='left' />
            </DashboardPanelItem>

            {/** Right */}
            <DashboardPanelItem position='right' gap='small' direction='column' isOffsetInDetailsView>
                <ResetCamera tooltipPosition='left' />
                <ZoomIn tooltipPosition='left' />
                <ZoomOut tooltipPosition='left' />
                <LayersPanelToggle tooltipPosition='left' />
                <MeasureToggle tooltipPosition='left' />
            </DashboardPanelItem>

            {/** Bottom right  */}
            <DashboardPanelItem position='bottom-right' direction='row' gap='big' isHiddenInDetailsView>
                <SummaryStatisticsToggle />
                <AccessibilityToggle />
            </DashboardPanelItem>

            {/** Other elements  */}
            <SceneList />
            <Sources />
            <SummaryStatistics />
        </div>
    );
};

export default DashboardPanel;

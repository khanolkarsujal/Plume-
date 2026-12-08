import Icon from '../Icon/Icon';
import styles from './HeatmapLegend.module.scss';

const unit = 'ppm-m';

const HeatmapLegend = () => {
    const legendNumbers = {
        min: 0,
        max: Intl.NumberFormat('en-US', {
            notation: 'compact'
        }).format(6000)
    };

    return (
        <div className={styles.container}>
            <div className={styles.main}>
                <p>{legendNumbers.max}+</p>
                <Icon icon='legend-gradient' />
                <p>{legendNumbers.min}</p>
            </div>
            <div className={styles.unit}>
                <p>{unit}</p>
            </div>
        </div>
    );
};

export default HeatmapLegend;

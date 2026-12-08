import { MapProvider } from 'react-map-gl/maplibre';
import { NewMap } from '@/components/NewMap';
import MessagePopup from '@/components/atoms/MessagePopup/MessagePopup';
import WorkflowNav from '@/components/organisms/WorkflowNav/WorkflowNav';
import Loader from '@/components/scaffold/Loader/Loader';
import LocalStorageProvider from '@/components/utils/LocalStorageProvider/LocalStorageProvider';
import type { DashboardLayoutTypes } from './DashboardLayout.types';

const DashboardLayout = ({ children }: DashboardLayoutTypes.Props) => (
    <LocalStorageProvider>
        <MapProvider>
            <WorkflowNav />
            <div className='dashboard' style={{ top: '3rem', height: 'calc(100vh - 3rem)' }}>
                <div className='dashboard__inner'>{children}</div>
            </div>
            <NewMap />
            <div id='modals' />
            <div id='popups'>
                <MessagePopup />
            </div>
            <Loader />
        </MapProvider>
    </LocalStorageProvider>
);

export default DashboardLayout;

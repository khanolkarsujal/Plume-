import { AOIControls } from '@/components/atoms/AOIControls/AOIControls';
import DashboardCounter from '@/components/atoms/DashboardCounter/DashboardCounter';
import DashboardLivesearch from '@/components/molecules/DashboardLivesearch/DashboardLivesearch';
import DashboardFilterTags from '../DashboardFilterTags/DashboardFilterTags';

const DashboardHeader = () => {
    return (
        <div className='pointer-events-none fixed left-4 right-4 top-14 z-20 flex flex-wrap items-start justify-between gap-3'>
            {/* Left Floating Control Group: Search + Draw/Upload AOI */}
            <div className='pointer-events-auto inline-flex min-h-[54px] max-w-full flex-wrap items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-2 py-1.5 shadow-sm'>
                <DashboardLivesearch />
                <div className='flex items-center [&_button]:!h-[38px] [&_button]:!w-[38px]'>
                    <AOIControls />
                </div>
                <DashboardFilterTags />
            </div>

            {/* Right Floating Control Group: Plumes + Sources Counters */}
            <div className='pointer-events-auto inline-flex h-[54px] items-center rounded-xl border border-slate-200/90 bg-white px-2.5 shadow-sm'>
                <DashboardCounter />
            </div>
        </div>
    );
};

export default DashboardHeader;

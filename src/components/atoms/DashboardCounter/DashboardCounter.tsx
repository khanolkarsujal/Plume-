import { Badge } from '@/components/ui/badge';
import { useSourcesInView } from '@/hooks/useSourceData';
import { calculateSourceStatistics } from '@/components/organisms/Map/Map.utils';

const DashboardCounter = () => {
    const { data, isLoading } = useSourcesInView();

    if (isLoading) {
        return (
            <Badge variant='outline' className='h-[34px] rounded-lg border-slate-200 bg-[#F8FAFC] px-3 text-xs font-normal text-slate-500'>
                Loading...
            </Badge>
        );
    }

    const { totalPlumes, totalSources } = calculateSourceStatistics(data?.features ?? []);

    return (
        <div className='flex items-center gap-1.5'>
            <Badge
                variant='outline'
                className='h-[34px] gap-1.5 rounded-lg border-[#A9CDBD]/70 bg-[#F8FAFC] px-3 text-xs font-medium tabular-nums'
            >
                <span className='font-semibold text-[#374151]'>{totalPlumes}</span>
                <span className='text-slate-500'>Plumes</span>
            </Badge>
            <Badge
                variant='outline'
                className='h-[34px] gap-1.5 rounded-lg border-[#A9CDBD]/70 bg-[#F8FAFC] px-3 text-xs font-medium tabular-nums'
            >
                <span className='font-semibold text-[#374151]'>{totalSources}</span>
                <span className='text-slate-500'>Sources</span>
            </Badge>
        </div>
    );
};

export default DashboardCounter;

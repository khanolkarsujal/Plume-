import type { ReactNode, MouseEvent } from 'react';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/hooks/useGTM';
import { type Props as TooltipProps } from '@/components/atoms/Tooltip/Tooltip';
import { cn } from '@/lib/utils';
import Tooltip from '../Tooltip/Tooltip';

type Props = {
    children: ReactNode;
    bold?: boolean;
    tabs?: boolean;
    isActive?: boolean;
    color?: 'black';
    onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
    className?: string;
    gridArea?: string;
    ariaLabel?: string;
    trackingTitle?: string;
    noTracking?: boolean;
    tooltip?: TooltipProps;
};

const ButtonUnderline = ({
    children,
    bold,
    isActive,
    color,
    onClick,
    tooltip,
    className: propClassName,
    gridArea,
    ariaLabel,
    trackingTitle,
    noTracking = false
}: Props) => {
    const trackingTitleWithFallback =
        trackingTitle ||
        ariaLabel ||
        (typeof children === 'string'
            ? children
            : 'WARNING: The children prop provided is not suitable as a tracking title');

    function onClickTracked(event: MouseEvent<HTMLButtonElement>) {
        onClick?.(event);
        trackEvent({
            event: 'button_click',
            button_text: trackingTitleWithFallback,
            button_url: window.location.href
        });
    }

    return (
        <Button
            variant={isActive ? 'secondary' : 'ghost'}
            size='sm'
            className={cn(
                'relative',
                bold && 'font-semibold',
                color === 'black' ? 'text-slate-900' : 'text-[#374151]',
                propClassName
            )}
            aria-label={ariaLabel}
            onClick={noTracking ? onClick : onClickTracked}
            type='button'
            style={gridArea ? { gridArea } : undefined}
        >
            {children}
            {tooltip && <Tooltip text={tooltip.text} position={tooltip.position} inline />}
        </Button>
    );
};

export default ButtonUnderline;

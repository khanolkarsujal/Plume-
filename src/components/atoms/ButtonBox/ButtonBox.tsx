import type { ReactNode, MouseEvent } from 'react';
import type { IconName } from '@/components/atoms/Icon/Icon';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/hooks/useGTM';
import { type Props as TooltipProps } from '@/components/atoms/Tooltip/Tooltip';
import { cn } from '@/lib/utils';
import Icon from '../Icon/Icon';
import Tooltip from '../Tooltip/Tooltip';

type Props = {
    children?: string | ReactNode;
    onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
    details?: boolean;
    user?: boolean;
    small?: boolean;
    tiny?: boolean;
    transparent?: boolean;
    disabled?: boolean;
    success?: boolean;
    className?: string;
    outline?: boolean;
    filled?: boolean;
    icon?: IconName;
    stackChild?: boolean;
    type?: 'button' | 'submit' | 'reset';
    gridArea?: string;
    ariaLabel?: string;
    trackingTitle?: string;
    noTracking?: boolean;
    tooltip?: TooltipProps;
};

const ButtonBox = ({
    children,
    filled,
    small,
    tiny,
    tooltip,
    transparent,
    disabled,
    success,
    outline,
    icon,
    stackChild,
    onClick,
    type,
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

    const variant = transparent
        ? 'ghost'
        : outline
          ? 'outline'
          : filled
            ? 'default'
            : 'secondary';

    const size = tiny || small || stackChild ? 'sm' : 'default';

    return (
        <Button
            variant={variant}
            size={size}
            className={cn(
                'relative',
                success && 'border-[#A9CDBD] bg-[#DCEFE6] text-[#1E293B]',
                propClassName
            )}
            aria-label={ariaLabel}
            onClick={noTracking ? onClick : onClickTracked}
            disabled={disabled}
            type={type ?? 'button'}
            style={gridArea ? { gridArea } : undefined}
        >
            {icon && <Icon icon={icon} />}
            {children}
            {tooltip && <Tooltip text={tooltip.text} position='top' inline />}
        </Button>
    );
};

export default ButtonBox;

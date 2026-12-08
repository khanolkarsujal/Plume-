import type { MouseEvent } from 'react';
import { memo } from 'react';
import type { IconName } from '@/components/atoms/Icon/Icon';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/hooks/useGTM';
import { type Props as TooltipProps } from '@/components/atoms/Tooltip/Tooltip';
import { cn } from '@/lib/utils';
import Icon from '../Icon/Icon';
import Tooltip from '../Tooltip/Tooltip';

type Props = {
    icon: IconName;
    ariaLabel: string;
    onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
    disabled?: boolean;
    noTracking?: boolean;
    className?: string;
    options?: {
        blue?: boolean;
        active?: boolean;
        hidden?: boolean;
        blur?: boolean;
        transparent?: boolean;
        tiny?: boolean;
        opaque?: boolean;
        border?: boolean;
    };
    cyID?: string;
    tooltip?: TooltipProps;
};

const ButtonIcon = ({
    icon,
    ariaLabel,
    onClick,
    disabled = false,
    noTracking = false,
    options,
    tooltip,
    className: propClassName,
    cyID
}: Props) => {
    function onClickTracked(event: MouseEvent<HTMLButtonElement>) {
        onClick?.(event);
        trackEvent({
            event: 'button_click',
            button_text: ariaLabel,
            button_url: window.location.href
        });
    }

    const variant = options?.active
        ? 'secondary'
        : options?.transparent
          ? 'ghost'
          : 'outline';

    return (
        <Button
            type='button'
            variant={variant}
            size={options?.tiny ? 'icon-sm' : 'icon'}
            aria-label={ariaLabel}
            className={cn(
                'relative [&_svg]:h-4 [&_svg]:w-4',
                options?.hidden && 'hidden',
                propClassName
            )}
            onClick={noTracking ? onClick : onClickTracked}
            disabled={disabled}
            data-cy-id={cyID}
        >
            <span className='sr-only'>{ariaLabel}</span>
            <Icon icon={icon} />
            {tooltip && <Tooltip text={tooltip.text} position={tooltip.position} inline />}
        </Button>
    );
};

export default memo(ButtonIcon);

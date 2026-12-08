import React, { MouseEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/hooks/useGTM';
import { cn } from '@/lib/utils';

interface Props {
    children: string | ReactNode;
    color?: 'black';
    onClick: (event: MouseEvent<HTMLButtonElement>) => void;
    className?: string;
    trackingTitle?: string;
    noTracking?: boolean;
}

export default function ButtonBasic({
    children,
    color,
    onClick,
    trackingTitle,
    noTracking = false,
    className: propClassName
}: Props) {
    const trackingTitleWithFallback =
        trackingTitle ||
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
            variant='outline'
            size='sm'
            className={cn(
                color === 'black' ? 'text-slate-900' : 'text-[#374151]',
                propClassName
            )}
            onClick={noTracking ? onClick : onClickTracked}
            type='button'
        >
            {children}
        </Button>
    );
}

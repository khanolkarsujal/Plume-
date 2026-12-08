import { useEffect, memo } from 'react';

const Loader = () => {
    useEffect(() => {
        document.body.classList.add('is-loaded');
    }, []);

    return null;
};

export default memo(Loader);

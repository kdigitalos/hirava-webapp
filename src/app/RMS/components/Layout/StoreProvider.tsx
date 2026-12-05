'use client';

import React, { ReactNode, useRef } from 'react';
import { Provider } from 'react-redux';
import { AppStore, makeStore } from '@/redux/store';

type StoreProviderProps = {
    children: ReactNode;
};

function StoreProvider({ children }: StoreProviderProps) {

    const storeRef = useRef<AppStore | undefined>(undefined);;
    if (!storeRef.current) {
        // Create the store instance the first time this renders
        storeRef.current = makeStore();
    }

    return <Provider store={storeRef.current}>{children}</Provider>;
}

export default StoreProvider;

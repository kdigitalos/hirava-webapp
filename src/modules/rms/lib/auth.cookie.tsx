import { jwtDecode } from "jwt-decode";
import { useEffect, useState } from "react";

/** Set a cookie with expiration */
export const setCookie = (name: string, value: string, expires_at: number) => {
    if (typeof document !== "undefined") {
        const d = new Date();
        d.setTime((expires_at - 15) * 1000); // subtract 15s to avoid timing edge cases
        const expires = "expires=" + d.toUTCString();
        // const expires = "expires=" + d;
        document.cookie = `${name}=${value}; ${expires}; path=/`;
    }
};

/** Decode a JWT token */
export const decoded = (token: string | null): Record<string, any> | null => {
    if (!token) return null;
    try {
        return jwtDecode(token);
    } catch (error) {
        console.error("JWT Decode error:", error);
        return null;
    }
};

/** Decode JWT and store it in cookie */
export const decodeAndStoreJWT = (name: string, token: string) => {
    try {
        if (typeof document !== "undefined") {
            const decodedToken = decoded(token);
            if (decodedToken?.exp) {
                setCookie(name, token, decodedToken.exp);
            }
        }
    } catch (err) {
        console.error(err);
    }
};

/** Delete a cookie */
export const deleteCookie = (name: string) => {
    if (typeof document !== "undefined") {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
    }
};

/** Retrieve a cookie */
export const getCookie = (name: string): string | null => {
    if (typeof document !== "undefined") {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) return parts.pop()?.split(";").shift() || null;
    }
    return null;
};

/** Debounce hook */
export const useDebounce = (value: any, delay: number) => {
    const [debouncedValue, setDebouncedValue] = useState<any>(value);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedValue(value), delay);
        return () => clearTimeout(handler);
    }, [value, delay]);

    return debouncedValue;
};

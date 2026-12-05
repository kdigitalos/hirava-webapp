import { deleteCookie } from "./auth.cookie";

const localStore = {
    store_data: (key: string, data: any) => {
        if (typeof window !== 'undefined') {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        }
        return false;
    },

    get_data: (key: string) => {
        if (typeof window !== 'undefined') {
            const item = localStorage.getItem(key);
            if (!item) {
                return false;
            } else {
                return JSON.parse(item);
            }
        }
        return false;
    },

    remove_data: (key: string) => {
        if (typeof window !== 'undefined') {
            localStorage.removeItem(key);
            return true;
        }
        return false;
    },

    remove_all: () => {
        if (typeof window !== 'undefined') {
            localStorage.clear();
            return true;
        }
        return false;
    },
};

const STORAGEKEY = {
    userData: "userData",
    islogin: 'islogin',
};


export const getUserInfo = () => localStore.get_data(STORAGEKEY.userData);
export const setUserInfo = (data: any) => localStore.store_data(STORAGEKEY.userData, data);
export const getUserID = () => localStore.get_data(STORAGEKEY.userData)?.id;


export const getUserLogin = () => localStore.get_data(STORAGEKEY.islogin);
export const getUserRole = () => localStore.get_data(STORAGEKEY.islogin)?.roleId;
export const userLogin = (data: any) => localStore.store_data(STORAGEKEY.islogin, data);


export const logout = () => {
    // localStore.remove_data(STORAGEKEY.islogin);
    deleteCookie("token")
    localStore.remove_all()
    return true;
};

export const isLoggedIn = () => {
    const islogin = getUserLogin();
    return islogin ? true : false;
};

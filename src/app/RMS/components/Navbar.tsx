"use client";
import React, { useEffect, useRef, useState } from "react";
import { SlBell } from "react-icons/sl";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import Confetti from "react-confetti";
import { IoSearchSharp } from "react-icons/io5";
import { LayoutGrid } from "lucide-react";
import useWindowSize from "react-use/lib/useWindowSize";
import { IoIosSearch } from "react-icons/io";
import SearchCustomModel from "./SearchCustomModel";
import { navigation, useOnClickOutsideMultiple } from "./CommonData";
import { Avatar, AvatarImage } from './ui/avatar';
import { useAuth } from "@/hooks/useAuth";
import { getUserRole } from "@/lib/auth.util";

/**
 * Resolve the user's role from the Auth0 profile (custom claim) with a
 * fallback to the legacy localStorage value. Mirrors resolveRole in lib/auth.ts.
 * Set NEXT_PUBLIC_AUTH0_NAMESPACE to match the namespace used in your Auth0 Action.
 */
function resolveUserRole(user: any): string {
  const ns = process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || "";
  const candidates = [
    user?.[`${ns}userRole`],
    user?.[`${ns}role`],
    user?.[`${ns}roles`],
    user?.userRole,
    user?.role,
    user?.roles,
  ];
  for (const c of candidates) {
    if (Array.isArray(c) && c.length) return String(c[0]);
    if (typeof c === "string" && c) return c;
  }
  return getUserRole() || "";
}

function classNames(...classes: string[]) {
  return classes.filter(Boolean).join(" ");
}

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isLogout, setIsLogout] = useState<boolean>(false);
  const [isNotification, setIsNotification] = useState<boolean>(false);
  const [filter, setFilter] = useState<string>("");
  const [isNavbar, setIsNavbar] = useState(navigation);
  // const [isOpen, setIsOpen] = useState<boolean>(false);
  const [searchModel, setSearchModel] = useState<boolean>(false);
  const router = useRouter();
  const pathname = usePathname();
  const logoutbtn = useRef<HTMLDivElement>(null);
  const headerLeft = useRef<HTMLDivElement>(null);
  const notificationbtn = useRef<HTMLDivElement>(null);
  const filterbtn = useRef<HTMLDivElement>(null);
  const { width, height } = useWindowSize();
  // `useWindowSize` has no `window` on the server and reports Infinity, so the
  // SSR markup ships width="Infinity" and mismatches the hydrated canvas.
  // Confetti is decorative — mount it on the client only.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // const { Greeting } = useAppSelector((state) => state?.nav);
  const Greeting = false
  const { logout, user } = useAuth()
  const userRole = resolveUserRole(user)


  useEffect(() => {
    if (pathname !== "#") {
      const modifyPathname = pathname?.split("/").slice(0, 3).join("/")
      const data = navigation?.map((item) => {
        if (item?.href === (modifyPathname || pathname)) {
          return { ...item, current: true };
        } else {
          return { ...item, current: false };
        }
      });
      console.log("🚀 ~ data ~ data:", data)
      setIsNavbar(data);
    }
  }, [pathname]);

  const handleClickOutside = () => {
    setIsLogout(false);
    setIsNotification(false);
    // setIsOpen(false);
    setFilter("");
  };

  useOnClickOutsideMultiple(
    [logoutbtn, notificationbtn, filterbtn, headerLeft],
    handleClickOutside
  );

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handelOnTabChange = (name: string, href: string) => {
    if (href !== "#") {
      router.push(`${href}`);
      const data = navigation?.map((item) => {
        if (item?.name === name) {
          return { ...item, current: true };
        } else {
          return { ...item, current: false };
        }
      });
      setIsNavbar(data);
    }
  };

  const handleLogout = () => {
    logout()
  }

  const handelOnFilterData = (data: string) => {
    if (data === "Create Lead") {
      router.push("/leads");
      // dispatch(CreateLeadeStatus(true));
    } else if (data === "Create Opportunity") {
      router.push("/opportunities");
      // dispatch(CreateOpportunityStatus(true));
    } else if (data === filter) {
      setFilter("");
    }
    setFilter("");
  };

  return (
    <nav className="sticky top-0 z-10 bg-white">
      {mounted && (
        <Confetti
          numberOfPieces={Greeting ? 300 : 0}
          gravity={0.1}
          width={width - 18}
          height={height}
        />
      )}
      <div className="relative z-10 flex items-center justify-between px-2 py-2 mx-auto bg-white shadow-lg lg:py-0 lg:pt-4 lg:px-6 md:pr-4">
        <div className="flex items-center">
          {/* Mobile Menu Button */}
          <button data-ui="button"
            className="p-2 ml-auto lg:hidden focus:outline-none"
            onClick={toggleMenu}
          >
            <svg
              className="w-6 h-6 text-gray-600"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              {isMenuOpen ? (
                <path d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path d="M4 6h16M4 12h16m-7 6h7" />
              )}
            </svg>
          </button>

          {/* Company Logo */}
          <div
            /* className="pr-4 lg:pb-3" */ className="flex w-auto h-10 gap-3 align-middle lg:pb-1"

          >
            {/* <div ref={headerLeft} >
              <Image className="h-10 pt-0 cursor-pointer xl:pt-1" src={Menu_Icon} alt="Menu Icon" onClick={() => setIsOpen(!isOpen)} />
              //  <Image className="h-10 pt-1" src={Menu_Icon} alt="Menu Icon" />
              {isOpen && (
                <div
                  className="absolute w-56 mt-1 origin-top-left bg-white rounded-md shadow-lg left-2 ring-1 ring-black ring-opacity-5 focus:outline-none"
                  role="menu"
                  aria-orientation="vertical"
                  aria-labelledby="menu-button"
                // tabIndex="-1"
                >
                  <div className="py-1" role="none">
                    <div className="px-4 py-2 text-sm text-gray-900">
                      <div className="relative">
                        <IoIosSearch size={18} className='absolute top-2 left-2 text-[#969492]' />
                        <input type="search" className="block w-full h-8 rounded-md border border-[#969492] pl-8 p-1.5 text-gray-900 focus:outline-none" placeholder="Search" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 text-sm text-gray-900 cursor-pointer" onClick={() => {
                      router.push("/calendar");
                      setIsOpen(false);
                    }}><FaCalendarAlt />Calendar</div>
                    <div className="flex items-center gap-2 px-4 py-2 text-sm text-gray-900 cursor-pointer"> <MdLeaderboard />Cold Leads</div>
                  </div>
                </div>
              )}
            </div> */}
            <Image
              width={200}
              height={33}
              className="w-20 my-2 cursor-pointer h-14 lg:my-0 xl:pb-2"
              src="/hirava.svg"
              alt="Company Logo"
              layout="responsive"
              onClick={() => handelOnTabChange("Dashboard", "/RMS/dashboard")}
            />
          </div>
        </div>

        {/* Icons */}
        <div className="flex gap-4 xl:gap-7" ref={filterbtn}>
          {/* Desktop Navigation */}
          {/* <div className="hidden lg:flex">
            {isNavbar?.map((item) => (
              <div
                key={item.name}
                className={classNames(
                  item.current
                    ? "bg-red-100 relative border-b-2 border-b-red-500"
                    : "hover:border-b-2 hover:border-b-red-500",
                  "items-center relative text-black rounded-t pb-4 text-base font-normal cursor-pointer flex gap-2 px-2 py-1.5 mx-0 xl:mx-1 xl:py-3 xl:px-3 xl:gap-3 xl:text-lg "
                )}
                aria-current={item?.current ? "page" : undefined}
              >
                <span onClick={() => handelOnTabChange(item?.name, item?.href)}>
                  {item?.name}
                </span>
                {item?.name !== "Home" && item?.name !== "Ask AI" && (
                  <div className="w-full">
                    <Image
                      src={Down_Icon}
                      alt="down arrow"
                      onClick={() => setFilter(item?.name)}
                    />
                    {item?.children && item?.name === filter && (
                      <div className="absolute left-0 z-40 w-full bg-white border divide-y-4 shadow top-12 xl:top-14 divide-neutral-400 border-neutral-400">
                        <ul className="text-sm text-gray-700 cursor-pointer">
                          {item?.children?.map((childItem, index) => (
                            <li
                              key={index}
                              className={`border-b border-b-neutral-300 ${
                                childItem?.name === filter && "bg-neutral-200"
                              }`}
                              onClick={() =>
                                handelOnFilterData(childItem?.name)
                              }
                            >
                              <span className="block px-2 py-2 hover:bg-gray-100">
                                {childItem?.name}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div> */}
          <div className="hidden lg:flex">
            {isNavbar?.map((item: any) => (
              <div
                key={item.name}
                // className={classNames(
                //   item.current
                //     ? "relative border-b-4 border-b-[#5028CC]"
                //     : "hover:border-b-2 hover:border-b-[#5028CC]",
                //   "items-center relative text-black rounded-t pb-3 text-base font-normal cursor-pointer flex gap-2 px-1 py-1 mx-0 xl:mx-0.5 xl:py-3 xl:px-2 xl:gap-1.5 xl:text-lg"
                // )}
                className={`
                  ${item.current
                    ? "relative" //border-b-4 border-indigo-500
                    : ""}
                   items-center relative text-black rounded-t  text-base font-normal cursor-pointer flex gap-2 px-1 py-1 mx-0 xl:mx-0.5 xl:py-2 xl:px-2 xl:gap-1.5 xl:text-lg`
                }
                aria-current={item?.current ? "page" : undefined}
              >
                <div>
                  <span className="px-3 whitespace-pre" onClick={() => handelOnTabChange(item?.name, item?.href)}>
                    {item?.name}
                  </span>
                  {item.current ? <div className='w-auto h-[5px] mt-1' style={{ background: 'linear-gradient(to right, #FFFFFF 0%, #8286F4 50%, #FFFFFF 100%)' }} /> : <div className='w-auto h-[5px] mt-1' />}
                </div>

                {item?.name !== "Dashboard" && item?.name !== "Ask AI" && (
                  <div className="w-full">
                    {/* <Image
                      src={Down_Icon}
                      alt="down arrow"
                      onClick={() => setFilter(item?.name)}
                    /> */}
                    {item?.children && item?.name === filter && (
                      <div className="absolute left-0 z-40 w-full bg-white border divide-y-4 shadow top-12 xl:top-14 divide-neutral-400 border-neutral-400">
                        <ul className="text-sm text-gray-700 cursor-pointer">
                          {item?.children?.map((childItem: any, index: number) => (
                            <li
                              key={index}
                              className={`border-b border-b-neutral-300 ${childItem?.name === filter && "bg-neutral-200"
                                }`}
                              onClick={() =>
                                handelOnFilterData(childItem?.name)
                              }
                            >
                              <span className="block px-2 py-2 whitespace-pre hover:bg-gray-100">
                                {childItem?.name}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
        <div className="relative flex items-center gap-4 px-4 lg:pb-3 lg:px-0">
          <button data-ui="button"
            type="button"
            title="Switch Systems"
            aria-label="Switch Systems"
            onClick={() => router.push("/systems")}
            className="focus:outline-none"
          >
            <LayoutGrid
              size={24}
              className="cursor-pointer text-indigo-600 hover:text-indigo-800 transition"
            />
          </button>
          <IoSearchSharp size={26} className="cursor-pointer" onClick={() => setSearchModel(!searchModel)} />
          {/* <Image
            width={28}
            height={28}
            src="/icons/phone.png"
            alt="Phone"
            className="cursor-pointer w-7 h-7" // Add cursor-pointer for better UX
          // onClick={() => router.push("/message")} // Add onClick handler to navigate
          /> */}
          <Image
            width={28}
            height={32}
            src="/icons/message.png"
            alt="AI chat"
            className="w-8 cursor-pointer h-7" // Add cursor-pointer for better UX
          // onClick={() => router.push("/message")} // Add onClick handler to navigate
          />
          <Image
            width={40}
            height={36}
            src="/icons/AILogo1.gif"
            alt="AI chat"
            className="w-10 cursor-pointer h-9" // Add cursor-pointer for better UX
          // onClick={() => router.push("/ask_aI")} // Add onClick handler to navigate
          />
          <div ref={notificationbtn}>
            <SlBell
              size={25}
              // onClick={() => setIsNotification(!isNotification)}
              className="cursor-pointer"
            />
            {isNotification && (
              <div data-ui="surface" className="absolute px-4 py-2 z-50 w-auto text-sm bg-white border border-gray-100 rounded-lg shadow-md top-9 right-1.5">
                <h1 data-ui="title" className="text-xl border-b-2">Notifications</h1>
                <div className="p-2 pb-0 text-gray-900 md:pb-4">
                  <ul
                    className="space-y-3"
                    aria-labelledby="mega-menu-dropdown-button"
                  >
                    {/* <li>
                                            <p className="text-gray-500 cursor-pointer">
                                                Add Contact
                                            </p>
                                        </li> */}
                  </ul>
                </div>
              </div>
            )}
          </div>
          <div ref={logoutbtn}>
            {/* <Image
              src="/hirava.png"
              alt="Profile Logo"
              className="cursor-pointer w-9 h-9"
              onClick={() => setIsLogout(!isLogout)}
              width={36}
              height={20}
            /> */}

            <Avatar onClick={() => setIsLogout(!isLogout)} className='cursor-pointer'>
              <AvatarImage src="/icons/avatar.jpg" alt="avatar" />
            </Avatar>

            {isLogout && (
              <div data-ui="surface" className="absolute z-50 w-24 text-sm bg-white border border-gray-100 rounded shadow-[0_4px_6px_rgba(0,0,0,0.25)] top-10 right-0.5">
                <div className="w-full pb-0 text-gray-900">
                  <ul className="w-full">
                    <li className="border-b border-b-gray-300">
                      <p
                        onClick={() => {
                          router.push("/systems");
                          setIsLogout(false);
                        }}
                        className="px-3 py-2 text-base text-gray-500 cursor-pointer hover:bg-gray-50"
                      >
                        Systems
                      </p>
                    </li>
                    {userRole === "admin" && (
                      <li className="border-b border-b-gray-300">
                        <p
                          onClick={() => {
                            router.push("/user");
                            setIsLogout(false);
                          }}
                          className="px-3 py-2 text-base text-gray-500 cursor-pointer hover:bg-gray-50"
                        >
                          User
                        </p>
                      </li>
                    )}
                    <li>
                      <p
                        onClick={() => handleLogout()}
                        className="px-3 py-2 text-base text-gray-500 cursor-pointer"
                      >
                        Logout
                      </p>
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="w-full px-6 py-2 bg-white lg:hidden">
          {isNavbar?.map((item) => (
            <div
              key={item.name}
              //onClick={() => { handelOnTabChange(item?.name, item?.href); toggleMenu() }}
              className={classNames(
                item.current
                  ? "text-gray-900 "
                  : "text-gray-600 hover:text-gray-900",
                "flex justify-between w-full py-2 px-4 text-lg font-normal"
              )}
              aria-current={item.current ? "page" : undefined}
            >
              <div className="w-full">
                <span
                  onClick={() => {
                    handelOnTabChange(item?.name, item?.href);
                    toggleMenu();
                  }}
                >
                  {item.name}
                </span>
                {/* {item?.children && item?.name === filter && (
                                    <div className="w-full bg-white border divide-y-4 shadow divide-neutral-400 border-neutral-400" onClick={() => alert("test")}>
                                        <ul className="text-sm text-gray-700 cursor-pointer">
                                            {item?.children?.map((childItem, index) => (
                                                <li
                                                    key={index}
                                                    className={`border-b w-full border-b-neutral-300 ${childItem?.name === filter && 'bg-neutral-200'}`}
                                                    onClick={() => handelOnFilterData(childItem?.name)}
                                                >
                                                    <span className="block px-2 py-2 hover:bg-gray-100">{childItem?.name}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )} */}
              </div>
              {/* {item?.name !== "Home" && (
                                <div className='grid justify-end'>
                                    <Image src={Down_Icon} alt="down arrow" onClick={() => setFilter(item?.name)} />
                                </div>
                            )} */}
            </div>
          ))}
        </div>
      )}
      {searchModel && <SearchCustomModel onClose={() => setSearchModel(!searchModel)}>
        <div className="relative w-full mt-4">
          <IoIosSearch
            size={18}
            className="absolute top-3 left-2 text-[#969492]"
          />
          <input data-ui="field"
            // value={searchValue}
            // onChange={handelOnSearch}
            type="search"
            className="block w-full h-10 rounded-3xl border border-[#d3d2d2] shadow outline-none pl-8 p-1.5 text-gray-900"
            placeholder="Search"
          />
        </div>
      </SearchCustomModel>}
    </nav>
  );
};

export default Navbar;

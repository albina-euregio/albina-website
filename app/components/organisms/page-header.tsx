import React, { useRef, useEffect, useState } from "react";
import { useIntl } from "../../i18n";
import Menu, { getDesktopBreakpoint } from "../menu";
import { Tooltip } from "../tooltips/tooltip";

import { setLanguage } from "../../appStore";

function PageHeader() {
  const langButtonRef = useRef<HTMLAnchorElement>(null);
  const langItemRef = useRef<HTMLLIElement>(null);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [langHoverSuppressed, setLangHoverSuppressed] = useState(false);
  const [theme, setTheme] = useState(
    () =>
      document.documentElement.dataset.theme ??
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
  );
  const intl = useIntl();
  const lang = intl.locale.slice(0, 2);
  const openDropdownMenu = " ";
  const enterMenuItem = "Enter";
  const escapeMenu = "Escape";
  // Utility to determine tabIndex for focusable elements
  function getTabIndex(visible: boolean) {
    return visible ? 0 : -1;
  }
  // changing language on header language button click
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Escape closes dropdown
      if (langDropdownOpen && e.key === escapeMenu) {
        setLangDropdownOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [langDropdownOpen]);
  // close dropdown on click/tap outside or when the window loses focus
  useEffect(() => {
    if (!langDropdownOpen) return;
    const close = () => setLangDropdownOpen(false);
    const onPointerDown = (ev: PointerEvent) => {
      if (!langItemRef.current?.contains(ev.target as Node)) close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("blur", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("blur", close);
    };
  }, [langDropdownOpen]);
  const handleChangeLanguage = (
    newLanguage: keyof typeof languageNameInNativeLanguage
  ) => {
    setLangDropdownOpen(false);
    // CSS :hover would keep the list visible while the pointer is still on it
    setLangHoverSuppressed(true);
    if (langItemRef.current?.contains(document.activeElement)) {
      langButtonRef.current?.focus();
    }
    const newHost: string | undefined =
      config.languageHostSettings[
        newLanguage as keyof typeof config.languageHostSettings
      ];
    const shouldRedirect =
      // on localhost, don't redirect
      !import.meta.env.DEV &&
      newHost &&
      document.location.hostname !== newHost &&
      // in beta/dev, only redirect between beta.*/dev.* hosts; don't leave the environment
      (import.meta.env.APP_REGION !== "BETA" || newHost.startsWith("beta.")) &&
      (import.meta.env.APP_REGION !== "DEV" || newHost.startsWith("dev."));
    if (shouldRedirect) {
      console.info("Changing hostname to " + newHost);
      document.location.hostname = newHost;
    } else {
      setLanguage(newLanguage);
    }
  };

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    const apply = () => (document.documentElement.dataset.theme = newTheme);
    if (
      document.startViewTransition &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      document.startViewTransition(apply);
    } else {
      apply();
    }
    setTheme(newTheme);
    sessionStorage.setItem("theme", newTheme);
  };

  // CSS follows the OS by itself; keep the toggle icon in sync
  useEffect(() => {
    const query = matchMedia("(prefers-color-scheme: dark)");
    function handleChange() {
      if (document.documentElement.dataset.theme) return;
      setTheme(query.matches ? "dark" : "light");
    }
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  // Use state for navOpen to trigger re-render and accessibility updates
  const [navOpen, setNavOpen] = React.useState(false);

  const [isMobile, setIsMobile] = React.useState(
    window.innerWidth < getDesktopBreakpoint()
  );

  React.useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth < getDesktopBreakpoint());
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Ref for navigation menu
  const navRef = useRef(null);
  // Focus trap refs
  const firstTrapRef = useRef(null);
  const lastTrapRef = useRef(null);

  function toggleNavigation(focusMenu = false) {
    if (navOpen) {
      document.body.classList.remove("navigation-open");
      setNavOpen(false);
      return;
    }
    document.body.classList.add("navigation-open");
    setNavOpen(true);
    // Animate menu items
    setTimeout(() => {
      document.querySelectorAll(".navigation li").forEach(li => {
        li.animate(
          [
            { opacity: "0", marginTop: "-100px" },
            { opacity: "1", marginTop: "0", visibility: "visible" }
          ],
          {
            duration: window["scroll_duration"] / 2,
            easing: "ease-out"
          }
        );
      });
      // Focus first menu item if requested
      if (focusMenu && navRef.current) {
        const firstItem = navRef.current.querySelector(
          'li a,li button,li [tabindex="0"]'
        );
        if (firstItem) {
          firstItem.focus();
        }
      }
    }, 0);
  }

  // Focus trap effect for mobile nav
  useEffect(() => {
    if (!navOpen || !isMobile) return;
    function handleKeyDown(e) {
      if (e.key !== "Tab") return;
      const focusable = navRef.current
        ? Array.from(
            navRef.current.querySelectorAll(
              'a[href], button:not([disabled]), [tabindex="0"]'
            )
          ).filter(
            el =>
              !el.hasAttribute("disabled") && !el.getAttribute("aria-hidden")
          )
        : [];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [navOpen, isMobile]);

  const languageNameInNativeLanguage = {
    oc: "Aranés",
    ca: "Català",
    de: "Deutsch",
    en: "English",
    es: "Español",
    fr: "Français",
    it: "Italiano",
    sl: "Slovenščina"
  };

  return (
    <div id="page-header" className="page-header">
      <div className="page-header-logo">
        {config.headlessLogo?.length ? (
          config.headlessLogo.map((logo, i) => (
            <a href="/" key={i}>
              <img src={logo} style={{ margin: 0 }} />
            </a>
          ))
        ) : (
          <Tooltip
            label={intl.formatMessage({
              id: "header:logo:hover"
            })}
          >
            <a
              aria-label={intl.formatMessage({
                id: "header:logo:hover"
              })}
              href="/"
            >
              <span className="mark">
                <span
                  className={`mark-${lang}`}
                  data-app-region={import.meta.env.APP_REGION}
                />
                <span
                  className={`mark-en`}
                  data-app-region={import.meta.env.APP_REGION}
                />
              </span>
              <span className="url">
                <span
                  className={`url-${lang}`}
                  data-app-region={import.meta.env.APP_REGION}
                />
              </span>
            </a>
          </Tooltip>
        )}
      </div>
      <div
        id="navigation"
        className="page-header-navigation"
        ref={navRef}
        aria-hidden={!navOpen}
        role={isMobile ? "dialog" : undefined}
        aria-modal={isMobile ? "true" : undefined}
      >
        {/* Focus trap start */}
        {isMobile && navOpen && (
          <span
            tabIndex={0}
            ref={firstTrapRef}
            aria-hidden="true"
            style={{
              position: "absolute",
              width: 1,
              height: 1,
              overflow: "hidden",
              padding: 0,
              margin: 0,
              border: 0
            }}
          />
        )}
        {/* Hamburger/close button inside menu for focus trap */}
        {isMobile && navOpen && (
          <div
            className="page-header-hamburger"
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              zIndex: 1000,
              padding: "0.5em 1em"
            }}
          >
            <Tooltip
              label={intl.formatMessage({
                id: "header:hamburger:hover"
              })}
            >
              <button
                onClick={() => toggleNavigation(true)}
                onKeyDown={e => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleNavigation(true);
                  }
                }}
                aria-label={intl.formatMessage({
                  id: "header:hamburger:hover"
                })}
                className="pure-button pure-button-icon navigation-trigger"
                tabIndex={0}
                aria-expanded={navOpen}
                aria-controls="navigation"
              >
                <span className="icon-hamburger">
                  <span className="icon-close" />
                  &nbsp;
                </span>
              </button>
            </Tooltip>
          </div>
        )}
        <Menu
          className="list-plain navigation"
          entries={config.menu}
          childClassName="list-plain subnavigation"
          onSelect={() => {
            // close mobile menu on selection
            if (document.body.classList.contains("navigation-open")) {
              toggleNavigation();
            }
          }}
          onActiveMenuItem={() => {}}
          onActiveChildMenuItem={() => {}}
          navOpen={navOpen}
          isMobile={isMobile}
        />
        {/* Focus trap end */}
        {isMobile && navOpen && (
          <span
            tabIndex={0}
            ref={lastTrapRef}
            aria-hidden="true"
            style={{
              position: "absolute",
              width: 1,
              height: 1,
              overflow: "hidden",
              padding: 0,
              margin: 0,
              border: 0
            }}
          />
        )}
      </div>
      <div className="page-header-switches">
        <ul className="list-plain list-switches">
          <li>
            <Tooltip
              label={intl.formatMessage({
                id:
                  theme === "dark" ? "header:theme:light" : "header:theme:dark"
              })}
            >
              <button
                type="button"
                className={`theme-trigger icon-margin-no ${theme === "dark" ? "icon-sun-big" : "icon-moon-big"}`}
                onClick={toggleTheme}
                aria-label={intl.formatMessage({
                  id:
                    theme === "dark"
                      ? "header:theme:light"
                      : "header:theme:dark"
                })}
              />
            </Tooltip>
          </li>
          <li
            ref={langItemRef}
            onMouseEnter={() => setLangHoverSuppressed(false)}
            onMouseLeave={() => setLangHoverSuppressed(false)}
          >
            <a
              ref={langButtonRef}
              role="button"
              tabIndex={0}
              onClick={e => {
                e.preventDefault();
                setLangHoverSuppressed(false);
                setLangDropdownOpen(v => !v);
              }}
              onKeyDown={e => {
                if (e.key === openDropdownMenu) {
                  e.preventDefault();
                  setLangHoverSuppressed(false);
                  setLangDropdownOpen(true);
                }
              }}
              className={`language-trigger has-sub${langDropdownOpen ? " open" : ""}`}
              aria-expanded={langDropdownOpen}
              title={intl.formatMessage({
                id: "header:languages:title"
              })}
              name={intl.formatMessage({
                id: "header:languages:title"
              })}
              id="languages"
            >
              <span></span>
            </a>
            <ul
              className="list-plain subnavigation"
              style={{
                display: langDropdownOpen
                  ? "block"
                  : langHoverSuppressed
                    ? "none"
                    : undefined
              }}
            >
              {config.languages.map(l => (
                <li key={l}>
                  <a
                    role="button"
                    tabIndex={0}
                    // className used: language-trigger-oc language-trigger-ca language-trigger-de language-trigger-en language-trigger-es language-trigger-fr language-trigger-it language-trigger-sl
                    className={`language-trigger-${l}`}
                    onClick={() =>
                      handleChangeLanguage(
                        l as keyof typeof languageNameInNativeLanguage
                      )
                    }
                    onKeyDown={e => {
                      if (e.key === enterMenuItem) {
                        e.preventDefault();
                        handleChangeLanguage(
                          l as keyof typeof languageNameInNativeLanguage
                        );
                      }
                    }}
                  >
                    {
                      languageNameInNativeLanguage[
                        l as keyof typeof languageNameInNativeLanguage
                      ]
                    }
                  </a>
                </li>
              ))}
            </ul>
          </li>
        </ul>
      </div>
      {/* Hamburger button outside menu for desktop or when menu is closed */}
      {(!isMobile || !navOpen) && (
        <div className="page-header-hamburger">
          <Tooltip
            label={intl.formatMessage({
              id: "header:hamburger:hover"
            })}
          >
            <button
              onClick={() => toggleNavigation(true)}
              onKeyDown={e => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleNavigation(true);
                }
              }}
              aria-label={intl.formatMessage({
                id: "header:hamburger:hover"
              })}
              className="pure-button pure-button-icon navigation-trigger"
              tabIndex={getTabIndex(isMobile)}
              aria-expanded={navOpen}
              aria-controls="navigation"
            >
              <span className="icon-hamburger">
                <span className="icon-close" />
                &nbsp;
              </span>
            </button>
          </Tooltip>
        </div>
      )}
      {config.links.euregio && (
        <div className="page-header-logo-secondary">
          <Tooltip
            label={intl.formatMessage({
              id: "header:euregio:hover"
            })}
          >
            <a
              href={config.template(config.links.euregio, {
                lang: lang
              })}
              className="header-footer-logo-secondary"
              rel="noopener noreferrer"
              target="_blank"
              tabIndex={getTabIndex(!isMobile)}
            >
              <span>Euregio</span>
            </a>
          </Tooltip>
        </div>
      )}
    </div>
  );
}

export default PageHeader;

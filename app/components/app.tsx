import React, { Suspense, useEffect } from "react";
import { useStore } from "@nanostores/react";
import { redirectPage } from "@nanostores/router";
import { $router } from "./router";

window.iFrameResizer = {
  sizeSelector: "#page-all"
};
if (window.self !== window.top) import("@iframe-resizer/child");

import { $headless, $province, type Language, setLanguage } from "../appStore";
import Page from "./page";

import "../css/style.scss"; // CSS overrides

/**
 * React.lazy with a preload(): once loaded, the view renders without suspending.
 * Otherwise the Suspense fallback is committed, and React delays revealing the
 * view by its 300ms fallback throttle.
 */
function lazyWithPreload<T extends React.ComponentType>(
  load: () => Promise<{ default: T }>
) {
  let loaded: { default: T } | undefined;
  const preload = () => load().then(m => (loaded = m));
  const Component = React.lazy(() => {
    const m = loaded;
    // a synchronous thenable lets React.lazy resolve without suspending
    return m
      ? ({
          then: (resolve: (m: { default: T }) => void) => resolve(m)
        } as unknown as Promise<{ default: T }>)
      : preload();
  });
  return Object.assign(Component, { preload });
}

export const Bulletin = lazyWithPreload(() => import("../views/bulletin"));
const BlogPostList = React.lazy(() => import("../views/blogPostList"));
const BlogPost = React.lazy(() => import("../views/blogPost"));
const Weather = React.lazy(() => import("../views/weather"));
const IncidentDashboard = React.lazy(
  () => import("../views/incidentDashboard")
);
export const StationDashboard = lazyWithPreload(
  () => import("../views/stationDashboard")
);
const SnowProfileDashboard = React.lazy(
  () => import("../views/profileDashboard.js")
);
const StationArchive = React.lazy(() => import("../views/stationArchive"));
const StaticPageLinkbox = React.lazy(
  () => import("../views/staticPageLinkbox")
);
const Archive = React.lazy(() => import("../views/archive"));
const Linktree = React.lazy(() => import("../views/linkTree"));
const Glossary = React.lazy(() => import("../views/glossary"));
const StaticPage = React.lazy(() => import("../views/staticPage"));

const Redirect = ({ to }: { to: "home" | "weatherMap" | "moreArchive" }) => {
  useEffect(() => redirectPage($router, to), [to]);
  return null;
};

const RouteStaticPage = () => {
  const page = useStore($router);
  const languageName =
    (page?.route === "staticName" || page?.route === "staticSegmentName") &&
    /^([a-z]{2})$/.test(page?.params?.name ?? "")
      ? page.params.name
      : undefined;

  useEffect(() => {
    if (languageName) void setLanguage(languageName as Language);
  }, [languageName]);

  return languageName ? <Redirect to="home" /> : <StaticPage />;
};

const App = () => {
  const page = useStore($router);
  useEffect(() => {
    const onOrientationChange = () =>
      document.body.animate(
        [
          { opacity: "0", easing: "ease-out" },
          { opacity: "1", easing: "ease-out" }
        ],
        {
          duration: window["scroll_duration"]
        }
      );
    window.addEventListener("orientationchange", onOrientationChange);
    return () =>
      window.removeEventListener("orientationchange", onOrientationChange);
  }, []);

  // Follow the stores, not the URL: navigation drops the query params (#726).
  const province = useStore($province);
  const headless = useStore($headless);

  useEffect(() => {
    if (province) {
      document.body.parentElement?.setAttribute("data-province", province);
    } else {
      document.body.parentElement?.removeAttribute("data-province");
    }
  }, [province]);

  useEffect(() => {
    if (headless) {
      document.body.parentElement?.setAttribute("data-headless", "");
    } else {
      document.body.parentElement?.removeAttribute("data-headless");
    }
  }, [headless]);

  function component(): React.ReactNode {
    switch (page?.route) {
      case "home":
      case "homeDate":
      case "bulletin":
      case "bulletinDate":
      case "bulletinLatest":
        return <Bulletin />;
      case "incidents":
        return <IncidentDashboard />;
      case "snowProfiles":
        return <SnowProfileDashboard />;
      case "weather":
        return <Redirect to="weatherMap" />;
      case "weatherMap":
      case "weatherMapDomain":
      case "weatherMapDomainTimestamp":
        return <Weather />;
      case "weatherMeasurements":
      case "weatherStations":
        return <StationDashboard />;
      case "weatherArchive":
        return <StationArchive />;
      case "conditionsProfiles":
        return <BlogPostList isTechBlog={false} isProfileBlog={true} />;
      case "conditions":
      case "terrain":
      case "education":
      case "more":
        return <StaticPageLinkbox />;
      case "blogNamePost":
        return <BlogPost />;
      case "blogTech":
        return <BlogPostList isTechBlog={true} isProfileBlog={false} />;
      case "blog":
        return <BlogPostList isTechBlog={false} isProfileBlog={false} />;
      case "moreArchive":
        return <Archive />;
      case "moreLinkTree":
        return <Linktree />;
      case "archive":
        return <Redirect to="moreArchive" />;
      case "educationGlossary":
        return <Glossary />;
      case "educationStar":
      case "staticName":
      case "staticSegmentName":
        return <RouteStaticPage />;
    }
  }

  return (
    <Suspense fallback={"..."}>
      <Page>{component()}</Page>
    </Suspense>
  );
};

export default App;

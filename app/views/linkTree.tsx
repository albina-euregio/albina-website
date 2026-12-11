import React, { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import PageHeadline from "../components/organisms/page-headline";
import HTMLHeader from "../components/organisms/html-header";
import LinkTreeFeature from "../components/organisms/linktree-feature";
import { FormattedMessage, useIntl } from "../i18n";
import { $router } from "../components/router";
import * as BLOG_STORE from "../stores/blogStore";

const BASE_MAP_URL = "https://lawinen.report/content_files/base-map.webp";

/*
 * Component to be used for pages with content delivered by CMS API.
 */
export default function LinkTree() {
  const intl = useIntl();
  const lang = intl.locale.slice(0, 2);
  const regionParam = useStore($router)?.search?.region;
  const posts = useStore(BLOG_STORE.postsList);
  // thumbnail to try next: morning, afternoon, then the base map
  const [thumbnail, setThumbnail] = useState<"am" | "fd" | null>("am");

  useEffect(() => {
    BLOG_STORE.language.set(lang as "de" | "it" | "en");
    BLOG_STORE.region.set(regionParam ?? BLOG_STORE.defaultRegion);
    void BLOG_STORE.load();
  }, [lang, regionParam]);

  const bulletinImageUrl = thumbnail
    ? config.template(config.apis.bulletin.map, {
        date: Temporal.Now.plainDateISO().toString(),
        publication: ".",
        file: `${thumbnail}_EUREGIO_thumbnail`
      })
    : BASE_MAP_URL;

  const [firstEntry] = posts;
  const blogImageUrl = firstEntry?.image ?? BASE_MAP_URL;
  const blogUrl = firstEntry
    ? "/blog/" + firstEntry.blogName + "/" + firstEntry.postId
    : intl.formatMessage({ id: "more:linktree:blog:link" });
  const blogTitle = firstEntry?.title ?? null;

  return (
    <>
      <HTMLHeader title="Linktree" />
      <PageHeadline
        title={intl.formatMessage({ id: "more:linktree:title" })}
        subtitle={intl.formatMessage({ id: "more:linktree:subtitle" })}
        marginal={intl.formatMessage({ id: "more:linktree:marginal" })}
      />
      <section className="section-padding-height section-linktree-features">
        <div className="section-centered">
          <LinkTreeFeature
            url={"/bulletin" + (regionParam ? "?region=" + regionParam : "")}
            image={{
              url: bulletinImageUrl,
              title: "the image",
              alt: "the alt",
              onError: () => setThumbnail(t => (t === "am" ? "fd" : null))
            }}
            title={<FormattedMessage id="more:linktree:bulletin:title" />}
          />

          <LinkTreeFeature
            url={blogUrl}
            external={true}
            image={{
              url: blogImageUrl,
              title: blogTitle,
              alt: blogTitle
            }}
            title={<FormattedMessage id="more:linktree:blog:title" />}
          />

          <LinkTreeFeature
            external={true}
            url={intl.formatMessage({ id: "more:linktree:survey:link" })}
            image={{
              url: "https://lawinen.report/content_files/feature_community.webp",
              title: "Survey",
              alt: "Survey Image"
            }}
            title="Survey"
          />
        </div>
      </section>
      <div className="clearfix" />
    </>
  );
}

import React, { ReactNode, useEffect, useState } from "react";
import "@albina-euregio/linea";
import "@albina-euregio/linea/aws-stats";
import { useIntl } from "../i18n";
import PageHeadline from "../components/organisms/page-headline";
import HTMLPageLoadingScreen from "../components/organisms/html-page-loading-screen";
import HTMLHeader from "../components/organisms/html-header";
import CategoryList from "../components/blog/category-list";
import { DATE_TIME_FORMAT } from "../util/date";
import { preprocessContent } from "../util/htmlParser";
import { BlogPostPreviewItem, mappedCategoryName } from "../stores/blog";
import { useStore } from "@nanostores/react";
import { $headless } from "../appStore";
import { $router } from "../components/router";

const BlogPost = () => {
  const router = useStore($router);
  if (router?.route !== "blogNamePost") throw new Error();
  const params = router?.params;
  const intl = useIntl();
  const headless = useStore($headless);

  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<Date | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [lang, setLanguage] = useState<string>("");
  const [regions, setRegions] = useState<string[]>([]);
  const [languageLinks, setLanguageLinks] = useState<
    { lang: string; link: string }[]
  >([]);
  const [content, setContent] = useState<string | ReactNode>("");

  useEffect(() => {
    if (!params.blogName || !params.postId) return;
    let ignore = false;
    setLoading(true);
    BlogPostPreviewItem.loadBlogPost(params.blogName, params.postId).then(b => {
      if (ignore) return;
      setLoading(false);
      setTitle(b.title);
      setDate(b.date);
      setCategories(b.categories.map(mappedCategoryName));
      setLanguage(b.lang);
      setRegions(b.regions);
      setLanguageLinks(b.langLinks);
      setContent(preprocessContent(b.content, true));
    });
    return () => {
      ignore = true;
    };
  }, [params.blogName, params.postId]);

  const renderLinkToBlogOverview = () => {
    return (
      <section className="section-padding section-linkbar">
        <div className="section-centered">
          <div className="grid linkbar">
            <div className="normal-4 grid-item">
              <a
                key="toBlog"
                href={`/blog${params.blogName === "tech" ? "/tech" : ""}`}
                className="icon-link icon-arrow-left"
              >
                {intl.formatMessage({ id: "blog:all-blog-posts" })}
              </a>
            </div>
            {headless && (
              <div className="normal-8 grid-item">
                <a href="/headless/" className="back-link">
                  {intl.formatMessage({
                    id: "bulletin:linkbar:back-to-bulletin"
                  })}
                </a>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  };

  return (
    <>
      <HTMLHeader title={title} />
      <HTMLPageLoadingScreen loading={loading} />
      {renderLinkToBlogOverview()}
      <PageHeadline
        title={title}
        subtitle={intl.formatMessage({ id: "blog:subtitle" })}
      >
        <ul className="list-inline blog-feature-meta">
          <li className="blog-date">
            {date && (
              <time dateTime={new Date(date).toISOString()}>
                {intl.formatDate(date, DATE_TIME_FORMAT)} (
                {intl.formatRelativeTime(new Date(date))})
              </time>
            )}
          </li>

          <li className="blog-province">
            {regions.map(region => (
              <a
                key={region}
                href={`${headless ? "/headless" : ""}/blog?searchLang=${lang}&region=${region}`}
              >
                {intl.formatMessage({ id: `region:${region}` })}&nbsp;&nbsp;
              </a>
            ))}
          </li>

          <li className="blog-languages">
            <ul className="list-inline blog-feature-meta-languages">
              {languageLinks.map(({ lang, link }) => (
                <li className="blog-language" key={lang}>
                  <a href={link}>{lang.toUpperCase()}</a>
                </li>
              ))}
            </ul>
          </li>
        </ul>
        <CategoryList categories={categories} />
      </PageHeadline>
      <section className="section-centered ">
        <section className="panel blog-post">{content}</section>
      </section>
      {renderLinkToBlogOverview()}
    </>
  );
};
export default BlogPost;

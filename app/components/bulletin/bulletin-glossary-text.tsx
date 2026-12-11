import React, { ReactNode, useEffect, useState } from "react";
import { EnabledLanguages, findGlossaryStrings } from "./bulletin-glossary";

export default function BulletinGlossaryText({
  text,
  locale
}: {
  text: string;
  locale: EnabledLanguages;
}) {
  const [withGlossary, setWithGlossary] = useState<ReactNode>(text);
  useEffect(() => {
    let ignore = false;
    findGlossaryStrings(text, locale).then(
      g => {
        if (!ignore) setWithGlossary(g);
      },
      e => console.warn(e)
    );
    return () => {
      ignore = true;
    };
  }, [locale, text]);
  return <>{withGlossary}</>;
}

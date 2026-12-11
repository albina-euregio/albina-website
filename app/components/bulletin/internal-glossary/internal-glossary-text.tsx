import React, { ReactNode, useEffect, useState } from "react";
import { EnabledLanguages, findGlossaryStrings } from "./internal-glossary";

export default function BulletinInternalGlossaryText({
  text,
  locale,
  textKey,
  glossaryParams
}: {
  text: string;
  locale: EnabledLanguages;
  textKey: string;
  glossaryParams?: Record<string, string>;
}) {
  const [withGlossary, setWithGlossary] = useState<ReactNode>(text);
  useEffect(() => {
    let ignore = false;
    findGlossaryStrings(text, locale, textKey, glossaryParams).then(
      g => {
        if (!ignore) setWithGlossary(g);
      },
      e => console.warn(e)
    );
    return () => {
      ignore = true;
    };
  }, [locale, textKey, text, glossaryParams]);
  return <>{withGlossary}</>;
}

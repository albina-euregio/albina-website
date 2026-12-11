import React, { ReactNode } from "react";
import htmr from "htmr";
import { $locale, $messages } from "../appStore";
import { computed, StoreValue } from "nanostores";
import { useStore } from "@nanostores/react";
import reactStringReplace from "react-string-replace";
import {
  DATE_TIME_FORMAT,
  DATE_TIME_FORMAT_SHORT,
  DATE_TIME_ZONE_FORMAT,
  LONG_DATE_FORMAT
} from "../util/date";

const templateRe = /\{ *([\w_ -]+) *\}/g;
export type MessageId = keyof StoreValue<typeof $messages>;

const format = computed($locale, code => ({
  intlCache: new (class IntlCache {
    #numberFormatCache: Intl.NumberFormat[] = [];
    numberFormat(digits: number): Intl.NumberFormat {
      return (this.#numberFormatCache[digits] ??= new Intl.NumberFormat(code, {
        useGrouping: false,
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
      }));
    }
    #default: Intl.DateTimeFormat | undefined;
    #longDate: Intl.DateTimeFormat | undefined;
    #dateTime: Intl.DateTimeFormat | undefined;
    #dateTimeShort: Intl.DateTimeFormat | undefined;
    #dateTimeZone: Intl.DateTimeFormat | undefined;
    dateTimeFormat(opts?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
      switch (opts) {
        case undefined:
          return (this.#default ??= new Intl.DateTimeFormat(code, opts));
        case LONG_DATE_FORMAT:
          return (this.#longDate ??= new Intl.DateTimeFormat(code, opts));
        case DATE_TIME_FORMAT:
          return (this.#dateTime ??= new Intl.DateTimeFormat(code, opts));
        case DATE_TIME_FORMAT_SHORT:
          return (this.#dateTimeShort ??= new Intl.DateTimeFormat(code, opts));
        case DATE_TIME_ZONE_FORMAT:
          return (this.#dateTimeZone ??= new Intl.DateTimeFormat(code, opts));
        default:
          return new Intl.DateTimeFormat(code, opts);
      }
    }
  })(),
  number(num: number, digits?: number) {
    return this.intlCache.numberFormat(digits ?? 0).format(num);
  },
  relativeTime(date: Date, opts: Intl.RelativeTimeFormatOptions = {}) {
    const format = new Intl.RelativeTimeFormat(code, opts);
    const delta = +date - Date.now();
    const hour = 3600e3;
    if (delta > -48 * hour) {
      return format.format(Math.round(delta / hour), "hours");
    } else {
      return format.format(Math.round(delta / hour / 24), "days");
    }
  },
  time(
    date:
      | null
      | Date
      | number
      | string
      | Temporal.Instant
      | Temporal.PlainDate
      | Temporal.ZonedDateTime,
    opts?: Intl.DateTimeFormatOptions
  ) {
    if (
      date instanceof Temporal.Instant ||
      date instanceof Temporal.PlainDate ||
      date instanceof Temporal.ZonedDateTime
    ) {
      return this.intlCache.dateTimeFormat(opts).format(date);
    }
    if (typeof date === "string") date = Date.parse(date);
    if (date === null || !isFinite(+date)) return "";
    return this.intlCache.dateTimeFormat(opts).format(date);
  }
}));

/** One shared intl object per locale/messages, stable across renders. */
const $intl = computed([$locale, $messages, format], createIntl);

export function useIntl() {
  return useStore($intl);
}

function createIntl(
  locale: StoreValue<typeof $locale>,
  t: StoreValue<typeof $messages>,
  formatter: StoreValue<typeof format>
) {
  function formatNumberUnit(
    value: number | undefined | null,
    unit?: string,
    digits?: number
  ): string {
    return typeof value === "number"
      ? formatter.number(value, digits) + (unit ? "\u202F" + unit : "")
      : "–";
  }

  function formatMessage({ id }: { id: MessageId }): string;
  function formatMessage(
    { id }: { id: MessageId },
    values: Record<string, string>
  ): string;
  function formatMessage(
    { id }: { id: MessageId },
    values: Record<string, React.ReactElement>
  ): ReactNode[];
  function formatMessage(
    { id }: { id: MessageId },
    values:
      | Record<string, string>
      | Record<string, React.ReactElement>
      | undefined = undefined
  ): string | ReactNode[] {
    const message = t[id];
    return typeof values !== "object"
      ? message
      : Object.values(values).some(v => typeof v === "object")
        ? reactStringReplace(message, templateRe, match => values[match])
        : message.replace(templateRe, (_, match) => values[match]);
  }

  return {
    locale,
    formatDate: formatter.time.bind(formatter),
    formatRelativeTime: formatter.relativeTime.bind(formatter),
    formatNumber: formatter.number.bind(formatter),
    formatNumberUnit,
    formatMessage
  };
}
export type AlbinaIntl = ReturnType<typeof createIntl>;

type FormattedMessageProps =
  | {
      id: MessageId;
      values?: Record<string, string>;
      html?: undefined;
    }
  | {
      id: MessageId;
      values?: Record<
        string,
        | string
        | React.ReactElement
        | ((children: React.ReactElement) => React.ReactElement)
      >;
      html: true;
    };

export const FormattedMessage = ({
  id,
  values,
  html
}: FormattedMessageProps) => {
  const t = useStore($messages);
  let message = t[id];
  if (typeof values !== "object") {
    return <>{message}</>;
  } else if (html) {
    message = message.replace(templateRe, (str, match) => values[match]);
    return htmr(message, {
      transform: {
        _: (element, props, children) => {
          return values[element]?.(children) ?? element;
        }
      }
    });
  } else {
    return reactStringReplace(message, templateRe, match => values[match]);
  }
};

export const FormattedDate = ({
  date,
  options
}: {
  date:
    | null
    | Date
    | number
    | string
    | Temporal.Instant
    | Temporal.PlainDate
    | Temporal.ZonedDateTime;
  options: Intl.DateTimeFormatOptions;
}) => {
  const formatter = useStore(format);
  return <>{formatter.time(date, options)}</>;
};

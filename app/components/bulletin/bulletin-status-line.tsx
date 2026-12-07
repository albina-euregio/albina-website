import React from "react";
import { useIntl } from "../../i18n";
import type { Bulletin, Status } from "../../stores/bulletin";
import { DATE_TIME_FORMAT_SHORT } from "../../util/date";
import { useStore } from "@nanostores/react";
import { $focusRegions } from "../../appStore";
import { newRegionRegex } from "../../util/newRegionRegex";

interface Props {
  bulletins: [Bulletin, Bulletin?][];
  status: Status;
}

const BulletinStatusLine = ({ bulletins, status }: Props) => {
  const intl = useIntl();
  // with ?province=, only the province's bulletins determine the publication time
  const focusRegionsRegex = newRegionRegex(useStore($focusRegions));

  if (!status || status == "pending") {
    return (
      // reserve the validity and publication lines
      <p className="marginal" style={{ minHeight: "2lh" }}>
        {intl.formatMessage({ id: "bulletin:header:loading" }) + "\u2026"}
      </p>
    );
  }

  const bulletin = bulletins?.[0]?.[0];
  const publicationTimes = (bulletins ?? [])
    .filter(([b1]) =>
      b1.regions?.some(r => r.regionID?.match(focusRegionsRegex))
    )
    .flatMap(([b1, b2]) => (b2 ? [b1, b2] : [b1]))
    .map(b => b.publicationTime)
    .filter((time): time is string => !!time)
    // compare instants, not strings: sources format the same time differently
    // (e.g. "2026-12-06T16:00:00Z" vs. "2026-12-06T16:00:00+00:00")
    .filter(
      (time, index, self) =>
        self.findIndex(t => Date.parse(t) === Date.parse(time)) === index
    )
    .sort((a, b) => Date.parse(a) - Date.parse(b));

  const publicationTimes0 = publicationTimes?.[0];
  const publicationTimes1 =
    publicationTimes?.length > 1
      ? publicationTimes[publicationTimes.length - 1]
      : undefined;

  return (
    <p className="marginal">
      {bulletin?.validTime?.startTime && bulletin?.validTime?.endTime && (
        <span className="text-icon bulletin-datetime-validity">
          <span className="icon icon-validity"></span>
          <span className="text">
            {intl.formatMessage(
              { id: "bulletin:header:validity-time" },
              {
                start: intl.formatDate(
                  bulletin?.validTime?.startTime,
                  DATE_TIME_FORMAT_SHORT
                ),
                end: intl.formatDate(
                  bulletin?.validTime?.endTime,
                  DATE_TIME_FORMAT_SHORT
                )
              }
            )}
          </span>
        </span>
      )}

      {publicationTimes0 && (
        <span className="text-icon bulletin-datetime-release">
          <span className="icon icon-release"></span>
          <span className="text">
            {intl.formatMessage(
              { id: "bulletin:header:published-at" },
              {
                date: intl.formatDate(publicationTimes0, DATE_TIME_FORMAT_SHORT)
              }
            )}
          </span>
        </span>
      )}

      {publicationTimes1 && (
        <span className="text-icon bulletin-datetime-update">
          <span className="icon icon-update"></span>
          <span className="text">
            {intl.formatMessage(
              { id: "bulletin:header:updated-at" },
              {
                date: intl.formatDate(publicationTimes1, DATE_TIME_FORMAT_SHORT)
              }
            )}
          </span>
        </span>
      )}
    </p>
  );
};

export default BulletinStatusLine;

"use client";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import listPlugin from "@fullcalendar/list";
import koLocale from "@fullcalendar/core/locales/ko";
import { scheduleTypes, type Schedule } from "@/lib/types";

import { calendarRange } from "@/lib/calendar-events";

export default function Calendar({
  events,
  onSelect,
  onDate,
}: {
  events: (Schedule & { assignee?: { name: string } })[];
  onSelect: (id: string) => void;
  onDate: (date: string) => void;
}) {
  return (
    <FullCalendar
      plugins={[dayGridPlugin, interactionPlugin, listPlugin]}
      initialView="dayGridMonth"
      locale={koLocale}
      headerToolbar={{
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,listMonth",
      }}
      height="auto"
      dayMaxEvents={3}
      eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
      events={events.map((e) => ({
        id: e.id,
        title: `[${scheduleTypes[e.type] || e.type}] ${e.assignee?.name || "담당자 미등록"} · ${e.title}`,
        ...calendarRange(e.type, e.startsAt, e.endsAt),
        backgroundColor:
          e.type === "BALANCE"
            ? "#bd8941"
            : e.type === "CONTRACT"
              ? "#6d77ba"
              : e.type === "HOLIDAY"
                ? "#be6170"
                : e.type === "GENERAL"
                  ? "#547b9d"
                  : "#16705b",
        borderColor: "transparent",
      }))}
      dateClick={(info) => onDate(info.dateStr)}
      eventClick={(info) => onSelect(info.event.id)}
    />
  );
}

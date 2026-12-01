"use client";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import listPlugin from "@fullcalendar/list";
import koLocale from "@fullcalendar/core/locales/ko";
import type { Schedule } from "@/lib/types";
export default function Calendar({
  events,
  onSelect,
  onDate,
}: {
  events: Schedule[];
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
      events={events.map((e) => ({
        id: e.id,
        title: e.title,
        start: e.startsAt,
        end: e.endsAt,
        backgroundColor:
          e.type === "BALANCE"
            ? "#bd8941"
            : e.type === "CONTRACT"
              ? "#6d77ba"
              : "#16705b",
        borderColor: "transparent",
      }))}
      dateClick={(info) => onDate(info.dateStr)}
      eventClick={(info) => onSelect(info.event.id)}
    />
  );
}

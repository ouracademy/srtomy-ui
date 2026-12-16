"use client";

import { EventSpeakersField } from "@/app/(components)/EventPlaceAndSpeakers";
import { EventCard, type EventCardPlace } from "./EventCard";

// Who speaks at the event, from their chips in the side column, without
// opening the whole form: take someone off, or look for people to add.
export const EventSpeakersPopover = (place: EventCardPlace) => (
  <EventCard
    {...place}
    label="Cambiar los ponentes"
    seriesNote="Se repite: al guardar eliges a cuáles eventos aplica."
    isForThisCard={(change) => change.detailsChanged}
  >
    {() => <EventSpeakersField nodeId={place.nodeId} />}
  </EventCard>
);
